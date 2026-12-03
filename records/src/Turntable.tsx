import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import {
  CENTER, DRAG_MAX, DRAG_MIN, LEAD_IN_ANGLE, PIVOT, R, REST_ANGLE, RPM, RUNOUT_ANGLE, VIEW,
  angleForFraction, overGrooves, songFraction,
} from './geometry'

export interface TurntableHandle {
  /** Lift the needle and put the arm back on its rest (used when a side runs out). */
  returnToRest(): void
}

interface Props {
  art?: string
  artShown: boolean
  reduceMotion: boolean
  /** The arm left its rest: start the motor, get a record ready. */
  onLeaveRest(): void
  /** The stylus touched down `fraction` (0..1) of the way into the side. */
  onNeedleDown(fraction: number): void
  onNeedleUp(): void
  /** How far into the song we are, or null before it starts. `ended` once it has run out. */
  getProgress(): { f: number; ended: boolean } | null
}

type Phase = 'rest' | 'held' | 'moving' | 'lowering' | 'playing' | 'landing'

const RPM_DEG = RPM * 6 // degrees per second
const LIFT_UP_S = 0.12 // finger lift: quick
const CUE_DOWN_S = 0.2 // the cue lowers fast and eases onto the vinyl
// The cue starts down once the arm is this close to where it's going; the spring finishes the
// last fraction of a degree while the stylus lands. Waiting for a full settle read as lag.
const LOWER_WITHIN_DEG = 1.5
const LOWER_BELOW_DEG_S = 30
const MAX_DROP_FRACTION = 0.9

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of progress 0..1. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const bx = (t: number) => ((1 - 3 * x2 + 3 * x1) * t + (3 * x2 - 6 * x1)) * t * t + 3 * x1 * t
  const by = (t: number) => ((1 - 3 * y2 + 3 * y1) * t + (3 * y2 - 6 * y1)) * t * t + 3 * y1 * t
  const dx = (t: number) => (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let t = x
    for (let i = 0; i < 8; i++) {
      const d = dx(t)
      if (Math.abs(d) < 1e-6) break
      t = Math.min(1, Math.max(0, t - (bx(t) - x) / d))
    }
    return by(t)
  }
}
const easeOut = cubicBezier(0.23, 1, 0.32, 1) // --ease-out in site/theme.css

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Past the end stops the arm moves a fifth as far: resistance, not a wall. */
const rubber = (v: number) => (v < DRAG_MIN ? DRAG_MIN - (DRAG_MIN - v) * 0.2 : v > DRAG_MAX ? DRAG_MAX + (v - DRAG_MAX) * 0.2 : v)

export const Turntable = forwardRef<TurntableHandle, Props>(function Turntable(props, ref) {
  const svgRef = useRef<SVGSVGElement>(null)
  const armRef = useRef<SVGGElement>(null)
  const shadowRef = useRef<SVGGElement>(null)
  const spinRef = useRef<HTMLDivElement>(null)
  const strobeRef = useRef<HTMLDivElement>(null)
  const sheenRef = useRef<HTMLDivElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props

  // everything that changes per frame lives here, outside React state
  const m = useRef({
    phase: 'rest' as Phase,
    angle: REST_ANGLE, vel: 0, target: REST_ANGLE, bounce: false,
    lift: 0, liftGoal: 0, liftFrom: 0, liftT: 0,
    settling: false,
    platter: 0, omega: 0, motor: false,
    grab: null as null | { id: number; a0: number; p0: number; x: number; y: number; t: number; moved: boolean; from: Phase },
    samples: [] as { a: number; t: number }[],
    endedAt: 0,
    raf: 0, last: 0,
  }).current

  const pointerAngle = (e: { clientX: number; clientY: number }) => {
    const svg = svgRef.current!
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse())
    return (Math.atan2(p.y - PIVOT.y, p.x - PIVOT.x) * 180) / Math.PI
  }

  const draw = () => {
    const s = 1 + 0.028 * m.lift
    const off = 4 + 15 * m.lift // the flat shadow slides out as the arm rises toward you
    armRef.current?.setAttribute('transform', `translate(${PIVOT.x} ${PIVOT.y}) rotate(${m.angle.toFixed(3)}) scale(${s.toFixed(4)})`)
    shadowRef.current?.setAttribute('transform', `translate(${(PIVOT.x + off * 0.55).toFixed(2)} ${(PIVOT.y + off).toFixed(2)}) rotate(${m.angle.toFixed(3)}) scale(${s.toFixed(4)})`)
    if (!propsRef.current.reduceMotion) {
      const rot = `rotate(${m.platter.toFixed(2)}deg)`
      if (spinRef.current) spinRef.current.style.transform = rot
      if (strobeRef.current) strobeRef.current.style.transform = rot
      // a slightly warped disc: the highlight breathes a couple of degrees once per turn
      if (sheenRef.current) sheenRef.current.style.transform = `rotate(${(Math.sin((m.platter * Math.PI) / 180) * 2.2 * Math.min(1, m.omega / RPM_DEG)).toFixed(2)}deg)`
    }
  }

  const setLift = (goal: number) => {
    if (goal === m.liftGoal) return
    m.liftGoal = goal
    m.liftFrom = m.lift
    m.liftT = 0
  }

  const goTo = (target: number, { bounce = false, velocity = m.vel } = {}) => {
    m.phase = 'moving'
    m.target = target
    m.bounce = bounce
    m.vel = velocity
    m.settling = true
    setLift(1)
    kick()
  }

  const toRecord = () => goTo(LEAD_IN_ANGLE)
  const toRest = () => goTo(REST_ANGLE)

  const step = (now: number) => {
    const dt = Math.min(0.05, (now - (m.last || now)) / 1000)
    m.last = now
    const p = propsRef.current
    const reduce = p.reduceMotion

    // ---- the platter: inertia up, a longer coast down ----
    const goal = m.motor ? RPM_DEG : 0
    m.omega += (goal - m.omega) * (1 - Math.exp(-dt / (m.motor ? 0.55 : 1.1)))
    if (!m.motor && m.omega < 2) m.omega = 0
    m.platter = (m.platter + m.omega * dt) % 360

    // ---- the lift (finger lift / cue), ease-out both ways ----
    if (m.lift !== m.liftGoal) {
      m.liftT += dt / (m.liftGoal > m.liftFrom ? LIFT_UP_S : CUE_DOWN_S)
      m.lift = m.liftT >= 1 ? m.liftGoal : m.liftFrom + (m.liftGoal - m.liftFrom) * easeOut(m.liftT)
    }

    // ---- the arm ----
    if (m.settling) {
      if (reduce) { m.angle = m.target; m.vel = 0 }
      else if (m.phase === 'moving' && m.lift < 0.85) { /* clear the groove before swinging */ }
      else {
        // release phase: a spring seeded with the gesture's velocity. Bounce only after a drag.
        const k = 160, c = 2 * Math.sqrt(k) * (m.bounce ? 0.78 : 1)
        const acc = -k * (m.angle - m.target) - c * m.vel
        m.vel += acc * dt
        m.angle += m.vel * dt
      }
      if (Math.abs(m.angle - m.target) < 0.05 && Math.abs(m.vel) < 0.6) {
        m.angle = m.target
        m.vel = 0
        m.settling = false
      }
    }
    if (m.phase === 'moving') {
      if (!m.settling || (Math.abs(m.angle - m.target) < LOWER_WITHIN_DEG && Math.abs(m.vel) < LOWER_BELOW_DEG_S)) {
        setLift(0)
        m.phase = m.target === REST_ANGLE ? 'landing' : 'lowering'
      }
    } else if (m.phase === 'lowering' && m.lift === 0) {
      m.phase = 'playing'
      m.endedAt = 0
      p.onNeedleDown(songFraction(m.target))
    } else if (m.phase === 'landing' && m.lift === 0 && !m.settling) {
      m.phase = 'rest'
      m.motor = false
    } else if (m.phase === 'playing' && !m.settling) {
      const pr = p.getProgress()
      if (pr && !pr.ended) m.angle = Math.max(m.angle, angleForFraction(pr.f)) // the groove only pulls inward
      if (pr?.ended) {
        m.endedAt ||= now
        const k = Math.min(1, (now - m.endedAt) / 2500)
        m.angle += (RUNOUT_ANGLE - m.angle) * k * 0.1
      }
    }

    draw()
    const busy = m.omega > 0 || m.phase !== 'rest' || m.lift !== m.liftGoal || m.settling
    m.raf = busy && !document.hidden ? requestAnimationFrame(step) : 0
    if (!m.raf) m.last = 0
  }
  const kick = () => { if (!m.raf) m.raf = requestAnimationFrame(step) }

  useImperativeHandle(ref, () => ({
    returnToRest() {
      if (m.phase === 'playing' || m.phase === 'lowering') propsRef.current.onNeedleUp()
      toRest()
    },
  }))

  useEffect(() => {
    draw()
    const vis = () => { if (!document.hidden) kick() }
    document.addEventListener('visibilitychange', vis)
    return () => { cancelAnimationFrame(m.raf); m.raf = 0; document.removeEventListener('visibilitychange', vis) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- input ----
  const pickUp = (from: Phase) => {
    if (from === 'playing') propsRef.current.onNeedleUp()
    if (from === 'rest' || from === 'landing') { m.motor = true; propsRef.current.onLeaveRest() }
    else if (!m.motor) m.motor = true
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || m.grab) return
    e.preventDefault()
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    const from = m.phase
    pickUp(from)
    m.phase = 'held'
    setLift(1)
    m.vel = 0
    m.settling = false
    m.grab = { id: e.pointerId, a0: m.angle, p0: pointerAngle(e), x: e.clientX, y: e.clientY, t: performance.now(), moved: false, from }
    m.samples = [{ a: m.angle, t: performance.now() }]
    kick()
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const g = m.grab
    if (!g || e.pointerId !== g.id) return
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 4) g.moved = true
    let d = pointerAngle(e) - g.p0
    if (d > 180) d -= 360
    if (d < -180) d += 360
    // track phase: the arm is the finger. No easing, no spring.
    m.angle = rubber(g.a0 + d)
    const t = performance.now()
    m.samples.push({ a: m.angle, t })
    while (m.samples.length > 2 && t - m.samples[0].t > 90) m.samples.shift()
    draw()
  }

  const release = (e: React.PointerEvent) => {
    const g = m.grab
    if (!g || e.pointerId !== g.id) return
    m.grab = null
    const s0 = m.samples[0], s1 = m.samples[m.samples.length - 1]
    const v = s1.t - s0.t > 8 ? ((s1.a - s0.a) / (s1.t - s0.t)) * 1000 : 0
    const tap = !g.moved && performance.now() - g.t < 400
    if (tap) {
      // a tap toggles: from the rest it cues to the lead-in, from the record it goes home
      const headingHome = g.from === 'playing' || g.from === 'lowering' || (g.from === 'moving' && m.target !== REST_ANGLE)
      if (headingHome) toRest(); else toRecord()
      return
    }
    // distance or velocity: a flick back toward the rest goes home even from over the record
    if (overGrooves(m.angle) && v > -160) {
      const limit = angleForFraction(MAX_DROP_FRACTION)
      goTo(clamp(m.angle, LEAD_IN_ANGLE, limit), { bounce: true, velocity: v })
    } else goTo(REST_ANGLE, { bounce: true, velocity: v })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    const from = m.phase
    if (from === 'held') return
    pickUp(from)
    const headingHome = from === 'playing' || from === 'lowering' || (from === 'moving' && m.target !== REST_ANGLE)
    if (headingHome) toRest(); else toRecord()
  }

  const { art, artShown } = props
  return (
    <div className="deck">
      <Plinth />

      <div className="platter" aria-hidden="true">
        <div className="strobe" ref={strobeRef} />
        <div className="record">
          <div className="sheen" ref={sheenRef} />
          <div className="spin" ref={spinRef}>
            <i className="speck" style={{ left: '71%', top: '30%' }} />
            <i className="speck" style={{ left: '24%', top: '62%', opacity: 0.18 }} />
            <i className="speck" style={{ left: '58%', top: '83%', opacity: 0.12 }} />
            <div className="label">
              {art && <img className={artShown ? 'art on' : 'art'} src={art} alt="" draggable={false} />}
            </div>
          </div>
          <div className="spindle" />
        </div>
      </div>

      <svg ref={svgRef} className="arm-layer" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="false">
        <g ref={shadowRef} className="arm-shadow" aria-hidden="true"><ArmShape shadow /></g>
        <g
          ref={armRef}
          className="arm"
          role="button"
          tabIndex={0}
          aria-label="Tonearm. Press to lower the needle onto the record, or to lift it."
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={onKeyDown}
        >
          <ArmShape />
        </g>
      </svg>
    </div>
  )
})

/** The tonearm, drawn pointing along +x from its pivot. The stylus is at (430, 0). */
function ArmShape({ shadow = false }: { shadow?: boolean }) {
  const f = (c: string) => (shadow ? 'var(--arm-shadow)' : c)
  return (
    <>
      {/* counterweight and its stub */}
      <rect x={-66} y={-6.5} width={52} height={13} fill={f('var(--stone-shadow)')} />
      <rect x={-130} y={-28} width={64} height={56} rx={5} fill={f('var(--stone-shadow)')} />
      {!shadow && (
        <g fill="none" stroke="var(--wall-ink-soft)" strokeWidth={1.4} opacity={0.6}>
          <path d="M-118 -28V28M-112 -28V28M-80 -28V28" />
        </g>
      )}
      {!shadow && <rect x={-130} y={-28} width={64} height={9} rx={4} fill="var(--stone)" opacity={0.55} />}
      {/* gimbal */}
      <circle r={24} fill={f('var(--stone)')} />
      {!shadow && <circle r={11} fill="var(--stone-shadow)" />}
      {/* the tube, with a J-bend into the offset headshell */}
      <path d="M14 0 L318 0 C350 0 360 10 374.4 22.5" fill="none" stroke={f('var(--stone)')} strokeWidth={12} strokeLinecap="round" />
      {!shadow && <path d="M20 -3 L316 -3 C346 -3 358 6 370 16" fill="none" stroke="var(--stone-light)" strokeWidth={2.5} strokeLinecap="round" />}
      {/* headshell, finger lift, cartridge */}
      <g transform="translate(430 0) rotate(-22)">
        <path d="M-30 -14 L-30 -44" stroke={f('var(--stone)')} strokeWidth={7} strokeLinecap="round" />
        <rect x={-66} y={-15} width={80} height={30} rx={3} fill={f('var(--stone-light)')} />
        {!shadow && <rect x={-44} y={-10} width={46} height={20} rx={1.5} fill="var(--wall-ink)" />}
        {!shadow && <rect x={-2} y={-3} width={5} height={6} fill="var(--stone-shadow)" />}
      </g>
      {/* a generous invisible grip: the whole arm plus the headshell, at least 44px on a phone */}
      {!shadow && (
        <g className="grip">
          <path d="M-40 0 L318 0 C350 0 360 10 374.4 22.5 L430 0" fill="none" stroke="transparent" strokeWidth={70} strokeLinecap="round" />
          <circle cx={405} cy={8} r={72} fill="transparent" />
          <circle className="focus-ring" cx={405} cy={8} r={64} fill="none" />
        </g>
      )}
    </>
  )
}

/** The static parts: plinth, platter well, arm base and rest. */
function Plinth() {
  return (
    <svg className="plinth" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
      <defs>
        {/* long, low-frequency streaks read as stained wood or a dragged brush, not vector */}
        <filter id="wood" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.005 0.32" numOctaves={3} seed={4} />
          <feColorMatrix values="0 0 0 0 0.02  0 0 0 0 0.09  0 0 0 0 0.08  0 0 0 -1.6 1.05" />
        </filter>
        <filter id="mottle" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={2} seed={11} />
          <feColorMatrix values="0 0 0 0 0.2  0 0 0 0 0.33  0 0 0 0 0.3  0 0 0 -1.2 0.62" />
        </filter>
        <clipPath id="top"><rect width={VIEW.w} height={VIEW.top} rx={5} /></clipPath>
      </defs>
      {/* front edge, seen just past the top: the one hint of three-quarter view */}
      <rect y={VIEW.top - 20} width={VIEW.w} height={VIEW.h - VIEW.top + 20} rx={5} fill="var(--plinth-edge)" />
      <rect y={VIEW.h - 7} width={VIEW.w} height={7} rx={3} fill="var(--night-deep)" opacity={0.6} />
      <g clipPath="url(#top)">
        <rect width={VIEW.w} height={VIEW.top} fill="var(--foliage)" />
        <rect width={VIEW.w} height={VIEW.top} filter="url(#wood)" opacity={0.4} />
        <rect width={VIEW.w} height={VIEW.top} filter="url(#mottle)" opacity={0.16} />
        {/* lit back and left edges, shadowed front edge */}
        <rect width={VIEW.w} height={3} fill="var(--foliage-far)" />
        <rect width={3} height={VIEW.top} fill="var(--foliage-far)" />
        <rect y={VIEW.top - 3} width={VIEW.w} height={3} fill="var(--plinth-edge)" />
      </g>
      {/* dust-cover hinges on the back edge */}
      <rect x={150} y={0} width={74} height={13} fill="var(--haze)" />
      <rect x={776} y={0} width={74} height={13} fill="var(--haze)" />
      {/* the well the platter turns in */}
      <circle cx={CENTER.x} cy={CENTER.y} r={R.platter + 9} fill="var(--plinth-well)" />
      {/* tonearm base */}
      <circle cx={PIVOT.x} cy={PIVOT.y} r={60} fill="var(--plinth-well)" />
      <circle cx={PIVOT.x} cy={PIVOT.y} r={50} fill="var(--haze)" />
      <circle cx={PIVOT.x} cy={PIVOT.y} r={50} fill="none" stroke="var(--foliage-far)" strokeWidth={2} />
      {/* arm rest: a post and a cradle the tube lies in */}
      <rect x={PIVOT.x - 19} y={PIVOT.y + 268} width={38} height={22} rx={3} fill="var(--haze)" />
      <rect x={PIVOT.x - 8} y={PIVOT.y + 268} width={16} height={22} fill="var(--plinth-well)" />
    </svg>
  )
}
