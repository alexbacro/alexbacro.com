import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react'
import {
  SQUARES,
  coordsToSquare,
  isLightSquare,
  needsPromotion,
  squareAtPoint,
  squareToCoords,
  type Color,
  type Dests,
  type PieceCode,
  type Pieces,
} from '../lib/chess'
import { Arrows, type BoardArrow, type ArrowColor } from './Arrows'
import './board.css'

export interface BoardProps {
  pieces: Pieces
  orientation?: Color
  /** Legal destinations per origin square, or 'any' (every piece may go to any other square). */
  dests: Dests | 'any'
  onMove: (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n', info?: { drag: boolean }) => void
  interactive?: boolean
  showDests?: boolean
  lastMove?: [string, string] | null
  check?: string
  arrows?: BoardArrow[]
  highlights?: string[]
  coordinates?: boolean
  /** Size clamp in CSS px (applied to min(available width, available height)). */
  minSize?: number
  maxSize?: number
  ariaLabel?: string
}

interface DragState {
  from: string
  code: PieceCode
  pointerId: number
  rect: DOMRect
  wasSelected: boolean
  moved: boolean
  startX: number
  startY: number
  x: number
  y: number
  touch: boolean
}

interface Promo {
  from: string
  to: string
  color: Color
}

interface Tracked {
  id: number
  sq: string
  code: PieceCode
}

const PROMO_ORDER = ['Q', 'N', 'R', 'B'] as const

let nextPieceId = 1
/**
 * Give pieces stable identities across positions so a moved piece keeps its React key and
 * its CSS transform transitions (slides) from the old square to the new one.
 */
function trackPieces(prev: Tracked[], pieces: Pieces): Tracked[] {
  const out: Tracked[] = []
  const used = new Set<number>()
  const pending: [string, PieceCode][] = []
  const prevBySq = new Map(prev.map((t) => [t.sq, t]))
  for (const [sq, code] of pieces) {
    const same = prevBySq.get(sq)
    if (same && same.code === code) {
      out.push(same)
      used.add(same.id)
    } else pending.push([sq, code])
  }
  for (const [sq, code] of pending) {
    let best: Tracked | null = null
    let bestD = Infinity
    for (const t of prev) {
      if (used.has(t.id) || t.code !== code || pieces.get(t.sq) === t.code) continue
      const d = Math.hypot(t.sq.charCodeAt(0) - sq.charCodeAt(0), Number(t.sq[1]) - Number(sq[1]))
      if (d < bestD) {
        bestD = d
        best = t
      }
    }
    if (best) {
      used.add(best.id)
      out.push({ id: best.id, sq, code })
    } else out.push({ id: nextPieceId++, sq, code })
  }
  return out
}

function translate(sq: string, orientation: Color) {
  const [c, r] = squareToCoords(sq, orientation)
  return `translate(${c * 100}%, ${r * 100}%)`
}

export function Board({
  pieces,
  orientation = 'w',
  dests,
  onMove,
  interactive = true,
  showDests = true,
  lastMove,
  check,
  arrows = [],
  highlights = [],
  coordinates = true,
  minSize = 200,
  maxSize = 1100,
  ariaLabel = 'Chess board',
}: BoardProps) {
  const fitRef = useRef<HTMLDivElement>(null)
  const boardRef = useRef<HTMLDivElement>(null)
  const dragElRef = useRef<HTMLDivElement>(null)
  const hoverElRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const rafRef = useRef(0)
  const rightRef = useRef<{ from: string; color: ArrowColor } | null>(null)
  const skipAnimSq = useRef<string | null>(null)

  const [layout, setLayout] = useState({ size: 0, left: 0, top: 0 })
  const [selected, setSelected] = useState<string | null>(null)
  const [dragFrom, setDragFrom] = useState<string | null>(null)
  const [promo, setPromo] = useState<Promo | null>(null)
  const [marks, setMarks] = useState<string[]>([])
  const [userArrows, setUserArrows] = useState<BoardArrow[]>([])
  const [cursor, setCursor] = useState<string | null>(null)

  // ---- sizing: square from min(width, height), clamped, snapped to whole device pixels per square
  useLayoutEffect(() => {
    const fit = fitRef.current
    if (!fit) return
    const measure = () => {
      const w = fit.clientWidth
      const h = fit.clientHeight
      const avail = Math.max(Math.min(w, h), 0)
      const target = Math.min(Math.max(avail, Math.min(minSize, w || minSize)), maxSize)
      const dpr = window.devicePixelRatio || 1
      const sqDev = Math.max(Math.floor((target * dpr) / 8), 8)
      const size = (sqDev * 8) / dpr
      const left = Math.round(((w - size) / 2) * dpr) / dpr
      const top = Math.round((Math.max(h - size, 0) / 2) * dpr) / dpr
      setLayout((l) => (l.size === size && l.left === left && l.top === top ? l : { size, left, top }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(fit)
    window.addEventListener('resize', measure)
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
    mq.addEventListener('change', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
      mq.removeEventListener('change', measure)
    }
  }, [minSize, maxSize])

  // ---- piece identity tracking for slide animations
  const trackedRef = useRef<Tracked[]>([])
  const tracked = useMemo(() => {
    const t = trackPieces(trackedRef.current, pieces)
    trackedRef.current = t
    return t
  }, [pieces])
  const prevOrientation = useRef(orientation)
  const flipped = prevOrientation.current !== orientation
  useEffect(() => {
    prevOrientation.current = orientation
  }, [orientation])
  const skipSq = skipAnimSq.current
  useEffect(() => {
    skipAnimSq.current = null
    // a new position clears transient UI (chess.com does the same)
    setSelected(null)
    setPromo(null)
    setMarks([])
    setUserArrows([])
  }, [pieces])

  const canMoveFrom = useCallback(
    (sq: string) => interactive && pieces.has(sq) && (dests === 'any' || (dests.get(sq)?.length ?? 0) > 0),
    [interactive, pieces, dests],
  )
  const isDest = useCallback(
    (from: string, to: string) => from !== to && (dests === 'any' || !!dests.get(from)?.includes(to)),
    [dests],
  )

  const commit = useCallback(
    (from: string, to: string, viaDrag: boolean) => {
      if (dests !== 'any' && needsPromotion(pieces, from, to)) {
        setPromo({ from, to, color: pieces.get(from)![0] as Color })
        return
      }
      if (viaDrag) skipAnimSq.current = to
      setSelected(null)
      onMove(from, to, undefined, { drag: viaDrag })
    },
    [dests, pieces, onMove],
  )

  const clickSquare = useCallback(
    (sq: string) => {
      if (promo) return
      if (selected && isDest(selected, sq)) commit(selected, sq, false)
      else if (canMoveFrom(sq)) setSelected(sq === selected ? null : sq)
      else setSelected(null)
    },
    [promo, selected, isDest, canMoveFrom, commit],
  )

  // ---- drag rendering, done straight on the DOM in rAF so React never re-renders per frame
  const paintDrag = useCallback(() => {
    rafRef.current = 0
    const d = dragRef.current
    const el = dragElRef.current
    const hover = hoverElRef.current
    if (!d || !el || !hover) return
    const sq = layout.size / 8
    const ghost = d.touch ? sq * 1.35 : sq
    el.style.transform = `translate3d(${d.x - ghost / 2}px, ${d.y - ghost / 2}px, 0)`
    const target = squareAtPoint(d.x, d.y, layout.size, orientation)
    if (target && d.moved) {
      hover.style.transform = translate(target, orientation)
      hover.style.display = 'block'
    } else hover.style.display = 'none'
  }, [layout.size, orientation])

  const endDrag = useCallback(() => {
    dragRef.current = null
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = 0
    if (hoverElRef.current) hoverElRef.current.style.display = 'none'
    setDragFrom(null)
  }, [])

  const local = (e: { clientX: number; clientY: number }, rect: DOMRect) => [e.clientX - rect.left, e.clientY - rect.top] as const

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const board = boardRef.current
    if (!board || promo) return
    const rect = board.getBoundingClientRect()
    const [x, y] = local(e, rect)
    const sq = squareAtPoint(x, y, layout.size, orientation)
    if (!sq) return
    setCursor(null)
    if (e.button === 2) {
      const color: ArrowColor = e.shiftKey ? 'green' : e.ctrlKey || e.metaKey ? 'red' : e.altKey ? 'blue' : 'orange'
      rightRef.current = { from: sq, color }
      return
    }
    if (e.button !== 0) return
    setMarks([])
    setUserArrows([])
    if (selected && isDest(selected, sq)) {
      commit(selected, sq, false)
      return
    }
    if (canMoveFrom(sq)) {
      e.preventDefault()
      board.setPointerCapture(e.pointerId)
      dragRef.current = {
        from: sq,
        code: pieces.get(sq)!,
        pointerId: e.pointerId,
        rect,
        wasSelected: selected === sq,
        moved: false,
        startX: x,
        startY: y,
        x,
        y,
        touch: e.pointerType === 'touch',
      }
      setSelected(sq)
      setDragFrom(sq)
    } else setSelected(null)
  }

  // position the ghost the moment it mounts (before paint) so it never flashes at 0,0
  useLayoutEffect(() => {
    if (dragFrom) paintDrag()
  }, [dragFrom, paintDrag])

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current
    if (!d || e.pointerId !== d.pointerId) return
    const [x, y] = local(e, d.rect)
    d.x = x
    d.y = y
    if (!d.moved && Math.hypot(x - d.startX, y - d.startY) > 3) d.moved = true
    if (!rafRef.current) rafRef.current = requestAnimationFrame(paintDrag)
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const right = rightRef.current
    if (right && e.button === 2) {
      rightRef.current = null
      const board = boardRef.current
      if (!board) return
      const [x, y] = local(e, board.getBoundingClientRect())
      const to = squareAtPoint(x, y, layout.size, orientation)
      if (!to) return
      if (to === right.from) {
        setMarks((m) => (m.includes(to) ? m.filter((s) => s !== to) : [...m, to]))
      } else {
        setUserArrows((list) => {
          const i = list.findIndex((a) => a.from === right.from && a.to === to)
          if (i >= 0 && list[i].color === right.color) return list.filter((_, j) => j !== i)
          const rest = i >= 0 ? list.filter((_, j) => j !== i) : list
          return [...rest, { from: right.from, to, color: right.color }]
        })
      }
      return
    }
    const d = dragRef.current
    if (!d || e.pointerId !== d.pointerId) return
    const [x, y] = local(e, d.rect)
    const to = squareAtPoint(x, y, layout.size, orientation)
    endDrag()
    if (to && to !== d.from && isDest(d.from, to)) commit(d.from, to, true)
    else if (to === d.from && d.wasSelected && !d.moved) setSelected(null)
  }

  const onPointerCancel = () => {
    rightRef.current = null
    if (dragRef.current) endDrag()
  }

  // ---- keyboard: arrows move a cursor, Enter/Space click, Escape clears
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    if (promo) return
    if (e.key in keys) {
      e.preventDefault()
      e.stopPropagation()
      const start = cursor ?? selected ?? (orientation === 'w' ? 'e2' : 'e7')
      const [c, r] = squareToCoords(start, orientation)
      const [dc, dr] = keys[e.key]
      const next = cursor ? coordsToSquare(Math.min(7, Math.max(0, c + dc)), Math.min(7, Math.max(0, r + dr)), orientation) : start
      setCursor(next)
    } else if ((e.key === 'Enter' || e.key === ' ') && cursor) {
      e.preventDefault()
      e.stopPropagation()
      clickSquare(cursor)
    } else if (e.key === 'Escape') {
      setSelected(null)
      setCursor(null)
    }
  }

  const choosePromotion = (piece: (typeof PROMO_ORDER)[number] | null) => {
    const p = promo
    setPromo(null)
    setSelected(null)
    if (p && piece) onMove(p.from, p.to, piece.toLowerCase() as 'q' | 'r' | 'b' | 'n', { drag: false })
  }

  // ---- render
  const squares = useMemo(
    () =>
      SQUARES.map((sq) => {
        const [c, r] = squareToCoords(sq, orientation)
        const light = isLightSquare(sq)
        return (
          <div key={sq} className={`sq ${light ? 'light' : 'dark'}`} style={{ gridColumn: c + 1, gridRow: r + 1 }}>
            {coordinates && c === 0 && <span className="coord rank">{sq[1]}</span>}
            {coordinates && r === 7 && <span className="coord file">{sq[0]}</span>}
          </div>
        )
      }),
    [orientation, coordinates],
  )

  const tints: { sq: string; cls: string }[] = []
  if (lastMove) {
    tints.push({ sq: lastMove[0], cls: 'last' }, { sq: lastMove[1], cls: 'last' })
  }
  if (selected && selected !== lastMove?.[0] && selected !== lastMove?.[1]) tints.push({ sq: selected, cls: 'select' })
  for (const h of highlights) tints.push({ sq: h, cls: 'lesson' })
  for (const m of marks) tints.push({ sq: m, cls: 'mark' })
  if (check) tints.push({ sq: check, cls: 'check' })

  const selDests = selected && showDests && dests !== 'any' ? (dests.get(selected) ?? []) : []
  const sqPx = layout.size / 8
  const ghostPx = dragRef.current?.touch ? sqPx * 1.35 : sqPx
  const dragCode = dragFrom ? pieces.get(dragFrom) : undefined

  let promoEl = null
  if (promo) {
    const [c, r] = squareToCoords(promo.to, orientation)
    const down = r === 0
    promoEl = (
      <div className="promo-scrim" onPointerDown={(e) => e.target === e.currentTarget && choosePromotion(null)}>
        <div
          className={`promo ${down ? 'down' : 'up'}`}
          role="dialog"
          aria-label="Promote to"
          style={{ left: `${c * 12.5}%`, top: down ? 0 : undefined, bottom: down ? undefined : 0 }}
          onKeyDown={(e) => e.key === 'Escape' && choosePromotion(null)}
        >
          {PROMO_ORDER.map((p, i) => (
            <button
              key={p}
              type="button"
              className={`promo-piece piece ${promo.color}${p}`}
              aria-label={{ Q: 'Queen', N: 'Knight', R: 'Rook', B: 'Bishop' }[p]}
              autoFocus={i === 0}
              onClick={() => choosePromotion(p)}
            />
          ))}
          <button type="button" className="promo-cancel" aria-label="Cancel promotion" onClick={() => choosePromotion(null)}>
            ×
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={fitRef} className="board-fit">
      <div
        ref={boardRef}
        className={`board${flipped ? ' no-anim' : ''}`}
        role="application"
        aria-label={ariaLabel}
        tabIndex={0}
        style={{
          width: layout.size,
          height: layout.size,
          transform: `translate(${layout.left}px, ${layout.top}px)`,
          ['--sq' as string]: `${sqPx}px`,
          visibility: layout.size ? 'visible' : 'hidden',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onLostPointerCapture={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={onKeyDown}
        onBlur={() => setCursor(null)}
      >
        <div className="squares">{squares}</div>
        {tints.map((t, i) => (
          <div key={`${t.cls}-${t.sq}-${i}`} className={`tint ${t.cls}`} style={{ transform: translate(t.sq, orientation) }} />
        ))}
        {selDests.map((sq) => (
          <div
            key={`d-${sq}`}
            className={`hint ${pieces.has(sq) || (selected && pieces.get(selected)?.[1] === 'P' && sq[0] !== selected[0]) ? 'capture' : 'dot'}`}
            style={{ transform: translate(sq, orientation) }}
          />
        ))}
        <div ref={hoverElRef} className="hover-sq" style={{ display: 'none' }} />
        {tracked.map((t) => (
          <div
            key={t.id}
            className={`piece ${t.code}${t.sq === dragFrom ? ' lifted' : ''}${t.sq === skipSq ? ' no-anim' : ''}`}
            style={{ transform: translate(t.sq, orientation) }}
          />
        ))}
        {cursor && <div className="cursor-sq" style={{ transform: translate(cursor, orientation) }} aria-hidden />}
        <Arrows arrows={[...arrows, ...userArrows]} orientation={orientation} />
        {dragCode && (
          <div ref={dragElRef} className={`drag-piece piece ${dragCode}`} style={{ width: ghostPx, height: ghostPx }} />
        )}
        {promoEl}
        {cursor && (
          <span className="sr-only" aria-live="polite">
            {cursor}
            {pieces.get(cursor) ? ` ${pieces.get(cursor)}` : ''}
            {selected === cursor ? ' selected' : ''}
          </span>
        )}
      </div>
    </div>
  )
}
