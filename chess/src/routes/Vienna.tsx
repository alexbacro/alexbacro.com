import { Chess, type Move } from 'chess.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { BoardArrow } from '../components/Arrows'
import { Board } from '../components/Board'
import { MoveList } from '../components/MoveList'
import { PageName } from '../components/PageName'
import { SoundToggle } from '../components/SoundToggle'
import { course, usingPlaceholder } from '../lessons'
import type { Line, Side, Step } from '../lessons/types'
import { checkSquare, legalDests, piecesFromFen, tryMove } from '../lib/chess'
import { isStepMove, replayLine, wrongFeedback } from '../lib/lesson'
import { soundForMove } from '../lib/playMove'
import { href, linkTo } from '../lib/router'
import { isDue, loadJson, nextDue, review, saveJson, type SrsState } from '../lib/srs'

type Mode = 'learn' | 'drill'
type Phase = 'user' | 'auto' | 'done'

const USER: Side = 'w'
const AUTO_DELAY = { learn: 750, drill: 450 }
const SNAP_BACK_MS = 650
const DRILL_MAX_TRIES = 2

const LEARNED_KEY = `chess:learned:${course.id}`
const SRS_KEY = `chess:srs:${course.id}`
const LAST_KEY = `chess:last:${course.id}`

interface Ply {
  san: string
  from: string
  to: string
  fen: string // after the move
}
type FeedItem = { kind: 'summary' | 'prompt' | 'explain' | 'wrong' | 'done'; label?: string; text: string; side?: Side }

interface Session {
  id: number
  line: Line
  mode: Mode
  initialFen: string
  plies: Ply[]
  startCount: number // plies that came from startMoves
  stepIdx: number
  phase: Phase
  feed: FeedItem[]
  arrows: BoardArrow[]
  highlights: string[]
  tries: number // wrong attempts on the current user step
  userMoves: number
  firstTry: number
  wrong: { fen: string; from: string; to: string } | null
}

// validate every line once; broken lines are listed but disabled
const lineErrors = new Map<string, string>()
for (const line of course.lines) {
  try {
    replayLine(line)
  } catch (e) {
    lineErrors.set(line.id, (e as Error).message)
  }
}
const playable = course.lines.filter((l) => !lineErrors.has(l.id))
const chapters = [...new Set(course.lines.map((l) => l.chapter))]

function moveLabel(plyIndex: number, san: string) {
  const n = Math.floor(plyIndex / 2) + 1
  return plyIndex % 2 === 0 ? `${n}. ${san}` : `${n}... ${san}`
}

const currentFen = (s: Session) => (s.plies.length ? s.plies[s.plies.length - 1].fen : s.initialFen)

function phaseFor(line: Line, stepIdx: number): Phase {
  if (stepIdx >= line.steps.length) return 'done'
  return line.steps[stepIdx].side === USER ? 'user' : 'auto'
}

let sessionSeq = 0
function startSession(line: Line, mode: Mode): Session {
  const g = new Chess()
  const plies: Ply[] = []
  for (const san of line.startMoves) {
    const m = g.move(san)
    plies.push({ san: m.san, from: m.from, to: m.to, fen: g.fen() })
  }
  const s: Session = {
    id: ++sessionSeq,
    line,
    mode,
    initialFen: new Chess().fen(),
    plies,
    startCount: plies.length,
    stepIdx: 0,
    phase: phaseFor(line, 0),
    feed: mode === 'learn' ? [{ kind: 'summary', text: line.summary }] : [],
    arrows: [],
    highlights: [],
    tries: 0,
    userMoves: 0,
    firstTry: 0,
    wrong: null,
  }
  return withPrompt(s)
}

function withPrompt(s: Session): Session {
  if (s.mode !== 'learn' || s.phase !== 'user') return s
  const step = s.line.steps[s.stepIdx]
  return step.prompt ? { ...s, feed: [...s.feed, { kind: 'prompt', text: step.prompt }] } : s
}

/** Apply the current step's move (already validated) and advance. */
function applyStep(s: Session, m: Move, fenAfter: string, opts: { clean: boolean }): Session {
  const step: Step = s.line.steps[s.stepIdx]
  const plies = [...s.plies, { san: m.san, from: m.from, to: m.to, fen: fenAfter }]
  const hasVisuals = !!(step.arrows?.length || step.highlights?.length)
  // a reply without its own visuals keeps the previous step's, so they don't vanish mid-read
  const keep = !hasVisuals && step.side !== USER
  const feed =
    s.mode === 'learn'
      ? [...s.feed.filter((f) => f.kind !== 'wrong'), { kind: 'explain' as const, label: moveLabel(plies.length - 1, m.san), text: step.explain, side: step.side }]
      : s.feed
  const stepIdx = s.stepIdx + 1
  const next: Session = {
    ...s,
    plies,
    stepIdx,
    phase: phaseFor(s.line, stepIdx),
    feed,
    arrows: keep ? s.arrows : (step.arrows ?? []).map((a) => ({ ...a, color: a.color ?? 'green' })),
    highlights: keep ? s.highlights : (step.highlights ?? []),
    tries: 0,
    userMoves: s.userMoves + (step.side === USER ? 1 : 0),
    firstTry: s.firstTry + (step.side === USER && opts.clean ? 1 : 0),
    wrong: null,
  }
  return withPrompt(next)
}

export function Vienna() {
  const [mode, setMode] = useState<Mode>('learn')
  const [learned, setLearned] = useState<string[]>(() => loadJson(LEARNED_KEY, []))
  const [srs, setSrs] = useState<SrsState>(() => loadJson(SRS_KEY, {}))
  const [session, setSession] = useState<Session | null>(() => {
    const lastId = loadJson<string | null>(LAST_KEY, null)
    const line = playable.find((l) => l.id === lastId) ?? playable[0]
    return line ? startSession(line, 'learn') : null
  })
  const feedRef = useRef<HTMLDivElement>(null)
  const finishedRef = useRef(0)

  const open = useCallback((line: Line, m: Mode) => {
    saveJson(LAST_KEY, line.id)
    setMode(m)
    setSession(startSession(line, m))
  }, [])

  const sessionRef = useRef(session)
  sessionRef.current = session

  /** Play the current step's move for the user (Show me, or after too many drill misses). */
  const playStepFor = useCallback((s: Session, opts: { clean: boolean }) => {
    const g = new Chess(currentFen(s))
    const m = g.move(s.line.steps[s.stepIdx].san)
    soundForMove(g, m)
    setSession(applyStep({ ...s, wrong: null }, m, g.fen(), opts))
  }, [])

  // auto-play the side the user isn't playing
  useEffect(() => {
    if (!session || session.phase !== 'auto' || session.wrong) return
    const t = setTimeout(() => playStepFor(session, { clean: true }), AUTO_DELAY[session.mode])
    return () => clearTimeout(t)
  }, [session, playStepFor])

  // snap a wrong move back; in drill, after too many misses, play the right move
  useEffect(() => {
    if (!session?.wrong) return
    const t = setTimeout(() => setSession({ ...session, wrong: null }), SNAP_BACK_MS)
    return () => clearTimeout(t)
  }, [session])
  useEffect(() => {
    if (!session || session.mode !== 'drill' || session.phase !== 'user' || session.tries < DRILL_MAX_TRIES || session.wrong) return
    const t = setTimeout(() => {
      const s = sessionRef.current
      if (s && s.id === session.id && s.stepIdx === session.stepIdx) playStepFor(s, { clean: false })
    }, 250)
    return () => clearTimeout(t)
  }, [session, playStepFor])

  // record results when a line finishes
  useEffect(() => {
    if (!session || session.phase !== 'done' || finishedRef.current === session.id) return
    finishedRef.current = session.id
    const id = session.line.id
    if (session.mode === 'learn') {
      setLearned((prev) => {
        if (prev.includes(id)) return prev
        const next = [...prev, id]
        saveJson(LEARNED_KEY, next)
        return next
      })
    } else {
      const acc = session.userMoves ? session.firstTry / session.userMoves : 1
      setSrs((prev) => {
        const next = { ...prev, [id]: review(prev[id], acc, Date.now()) }
        saveJson(SRS_KEY, next)
        return next
      })
    }
  }, [session])

  useEffect(() => {
    const el = feedRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [session?.feed.length])

  const showMe = useCallback(() => {
    const s = sessionRef.current
    if (s && s.phase === 'user') playStepFor(s, { clean: false })
  }, [playStepFor])

  const onMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      if (!session || session.phase !== 'user' || session.wrong) return
      const fen = currentFen(session)
      const g = new Chess(fen)
      const m = tryMove(g, from, to, promotion)
      if (!m) return
      const step = session.line.steps[session.stepIdx]
      soundForMove(g, m)
      if (isStepMove(fen, m, step)) {
        setSession(applyStep(session, m, g.fen(), { clean: session.tries === 0 }))
        return
      }
      const tries = session.tries + 1
      const text = session.mode === 'learn' ? wrongFeedback(step, m.san) : tries >= DRILL_MAX_TRIES ? 'Here is the move.' : 'Not the move. Try again.'
      const feed =
        session.mode === 'learn'
          ? [...session.feed.filter((f) => f.kind !== 'wrong'), { kind: 'wrong' as const, label: m.san, text }]
          : session.feed
      setSession({ ...session, tries, feed, wrong: { fen: g.fen(), from: m.from, to: m.to } })
    },
    [session],
  )

  const fen = session ? (session.wrong?.fen ?? currentFen(session)) : new Chess().fen()
  const pieces = useMemo(() => piecesFromFen(fen), [fen])
  const game = useMemo(() => new Chess(fen), [fen])
  const canMove = !!session && session.phase === 'user' && !session.wrong && !(session.mode === 'drill' && session.tries >= DRILL_MAX_TRIES)
  const dests = useMemo(() => (canMove ? legalDests(game) : new Map<string, string[]>()), [canMove, game])
  const lastPly = session?.plies[session.plies.length - 1]
  const lastMove: [string, string] | null = session?.wrong
    ? [session.wrong.from, session.wrong.to]
    : lastPly
      ? [lastPly.from, lastPly.to]
      : null

  const now = Date.now()
  const dueId = nextDue(
    playable.map((l) => l.id),
    srs,
    now,
  )
  const dueCount = playable.filter((l) => isDue(srs[l.id], now)).length
  const accuracy = session && session.userMoves ? Math.round((session.firstTry / session.userMoves) * 100) : null

  const userStepsTotal = session ? session.line.steps.filter((s) => s.side === USER).length : 0
  const userStepsDone = session ? session.line.steps.slice(0, session.stepIdx).filter((s) => s.side === USER).length : 0

  let status = ''
  if (session) {
    if (session.phase === 'done') status = 'Line complete.'
    else if (session.wrong) status = session.mode === 'drill' ? 'Not the move.' : 'Try again.'
    else if (session.phase === 'user') status = 'Your move (White).'
    else status = 'Black is replying…'
  }

  const nextLine = session ? playable[(playable.indexOf(session.line) + 1) % playable.length] : undefined

  return (
    <div className="layout">
      <PageName />
      <div className="board-area">
        <Board
          pieces={pieces}
          orientation="w"
          dests={dests}
          onMove={onMove}
          interactive={canMove}
          lastMove={lastMove}
          check={checkSquare(game)}
          arrows={session && !session.wrong && session.mode === 'learn' ? session.arrows : []}
          highlights={session && !session.wrong && session.mode === 'learn' ? session.highlights : []}
          ariaLabel="Lesson board"
          align="center"
        />
      </div>
      <aside className="sidebar lesson">
        <header className="side-head">
          <h1>{course.title}</h1>
          <nav className="links">
            <a href={href('')} onClick={linkTo('')}>
              Back to the board
            </a>
          </nav>
        </header>
        {usingPlaceholder && <p className="note">Placeholder course: the real Vienna lessons haven't been added yet.</p>}

        <div className="mode-switch" role="tablist" aria-label="Mode">
          {(['learn', 'drill'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              className={`tab${mode === m ? ' active' : ''}`}
              onClick={() => session && open(session.line, m)}
            >
              {m === 'learn' ? 'Learn' : 'Drill'}
            </button>
          ))}
        </div>

        {session && (
          <section className="current" aria-live="polite">
            <div className="line-head">
              <span className="chapter">{session.line.chapter}</span>
              <h2>{session.line.title}</h2>
            </div>
            <div className="progress" aria-label={`Progress ${userStepsDone} of ${userStepsTotal}`}>
              <div className="bar" style={{ width: `${userStepsTotal ? (userStepsDone / userStepsTotal) * 100 : 0}%` }} />
            </div>
            <p className={`status${session.wrong ? ' bad' : ''}`}>{status}</p>

            <div className="feed" ref={feedRef}>
              {session.feed.map((f, i) => (
                <div key={i} className={`feed-item ${f.kind}`}>
                  {f.label && <span className="feed-label">{f.label}</span>}
                  <span>{f.text}</span>
                </div>
              ))}
              {session.phase === 'done' && (
                <div className="feed-item done">
                  {session.mode === 'drill' && (
                    <p className="score">
                      Accuracy: {accuracy ?? 100}% ({session.firstTry}/{session.userMoves} first try)
                    </p>
                  )}
                  {session.line.takeaways.length > 0 && (
                    <>
                      <p className="feed-label">Takeaways</p>
                      <ul>
                        {session.line.takeaways.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="toolbar">
              {session.phase !== 'done' && (
                <button type="button" className="btn" onClick={showMe} disabled={session.phase !== 'user' || !!session.wrong}>
                  Show me
                </button>
              )}
              <button type="button" className="btn" onClick={() => open(session.line, mode)}>
                Restart
              </button>
              {session.phase === 'done' && mode === 'learn' && nextLine && (
                <button type="button" className="btn primary" onClick={() => open(nextLine, 'learn')}>
                  Next line
                </button>
              )}
              {mode === 'drill' && dueId && (session.phase === 'done' || dueId !== session.line.id) && (
                <button type="button" className="btn primary" onClick={() => open(playable.find((l) => l.id === dueId)!, 'drill')}>
                  Next due
                </button>
              )}
              <span className="spacer" />
              <SoundToggle />
            </div>
            <MoveList sans={session.plies.map((p) => p.san)} current={session.plies.length} />
          </section>
        )}

        <section className="lines">
          <div className="lines-head">
            <h3>Lines</h3>
            <span className="dim">
              {mode === 'learn' ? `${learned.filter((id) => playable.some((l) => l.id === id)).length}/${playable.length} learned` : `${dueCount} due`}
            </span>
          </div>
          {chapters.map((ch) => (
            <div key={ch} className="chapter-group">
              <h4>{ch}</h4>
              <ul>
                {course.lines
                  .filter((l) => l.chapter === ch)
                  .map((l) => {
                    const err = lineErrors.get(l.id)
                    const rec = srs[l.id]
                    const active = session?.line.id === l.id
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          className={`line-btn${active ? ' active' : ''}`}
                          disabled={!!err}
                          title={err}
                          aria-current={active}
                          onClick={() => open(l, mode)}
                        >
                          <span className="mark" aria-hidden>
                            {err ? '!' : learned.includes(l.id) ? '✓' : ''}
                          </span>
                          <span className="line-title">{l.title}</span>
                          {rec && <span className="dim small">{Math.round(rec.lastAccuracy * 100)}%</span>}
                          {mode === 'drill' && isDue(rec, now) && !err && <span className="due">due</span>}
                        </button>
                      </li>
                    )
                  })}
              </ul>
            </div>
          ))}
          {course.intro && <p className="dim small intro">{course.intro}</p>}
        </section>
      </aside>
    </div>
  )
}
