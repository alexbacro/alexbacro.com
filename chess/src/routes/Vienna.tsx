import { Chess } from 'chess.js'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Board } from '../components/Board'
import { MoveList } from '../components/MoveList'
import { PageName } from '../components/PageName'
import { SoundToggle } from '../components/SoundToggle'
import { course, usingPlaceholder } from '../lessons'
import type { Line } from '../lessons/types'
import { checkSquare, legalDests, piecesFromFen, tryMove } from '../lib/chess'
import { isStepMove, replayLine, wrongFeedback } from '../lib/lesson'
import {
  applyStep,
  canReview,
  currentFen,
  lastVisit,
  moveLabel,
  parseLast,
  playCurrentStep,
  restoreSession,
  resumeSession,
  reviewView,
  startSession,
  USER,
  type Mode,
  type Session,
} from '../lib/lessonSession'
import { soundForMove } from '../lib/playMove'
import { href, linkTo } from '../lib/router'
import { isDue, loadJson, nextDue, review, saveJson, type SrsState } from '../lib/srs'
import { useMoveNav } from '../lib/useMoveNav'

const AUTO_DELAY = { learn: 750, drill: 450 }
const SNAP_BACK_MS = 650
const DRILL_MAX_TRIES = 2

const LEARNED_KEY = `chess:learned:${course.id}`
const SRS_KEY = `chess:srs:${course.id}`
const LAST_KEY = `chess:last:${course.id}`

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

/** Reopen the last line: at its end if it was finished, at the step reached if a Learn run was in progress. */
function initialSession(): Session | null {
  const last = parseLast(loadJson<unknown>(LAST_KEY, null))
  const line = playable.find((l) => l.id === last?.id) ?? playable[0]
  return line ? restoreSession(line, last) : null
}

export function Vienna() {
  const [initial] = useState(initialSession)
  const [mode, setMode] = useState<Mode>(initial?.mode ?? 'learn')
  const [learned, setLearned] = useState<string[]>(() => loadJson(LEARNED_KEY, []))
  const [srs, setSrs] = useState<SrsState>(() => loadJson(SRS_KEY, {}))
  const [session, setSession] = useState<Session | null>(initial)
  // the ply being looked back at, for one session; null (or another session's) means the live position
  const [nav, setNav] = useState<{ id: number; ply: number } | null>(null)
  const feedRef = useRef<HTMLDivElement>(null)
  const finishedRef = useRef(0)

  // a line already learned opens at its end in Learn, ready to review with the arrows or by
  // clicking moves; Restart (fresh) replays it from the top. Drill always runs fresh.
  const open = useCallback((line: Line, m: Mode, fresh = false) => {
    setMode(m)
    setSession(!fresh && m === 'learn' && learned.includes(line.id) ? resumeSession(line, 'learn', line.steps.length) : startSession(line, m))
  }, [learned])

  const sessionRef = useRef(session)
  sessionRef.current = session

  const liveLen = session?.plies.length ?? 0
  const reviewOk = !!session && canReview(session) // Learn, or a finished drill
  const navLive = reviewOk && !session?.wrong // held during a wrong move's snap-back
  const reviewing = !!session && reviewOk && !!nav && nav.id === session.id && nav.ply < liveLen
  const viewPly = reviewing ? nav!.ply : liveLen

  /** Play the current step's move for the user (Show me, or after too many drill misses). */
  const playStepFor = useCallback((s: Session, opts: { clean: boolean }) => {
    const { session: next, game, move } = playCurrentStep(s, opts)
    soundForMove(game, move)
    setSession(next)
  }, [])

  // auto-play the side the user isn't playing (held while looking back)
  useEffect(() => {
    if (!session || session.phase !== 'auto' || session.wrong || reviewing) return
    const t = setTimeout(() => playStepFor(session, { clean: true }), AUTO_DELAY[session.mode])
    return () => clearTimeout(t)
  }, [session, reviewing, playStepFor])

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

  // remember where we are, so a return opens the same line at the same point
  const visit = session ? JSON.stringify(lastVisit(session)) : null
  useEffect(() => {
    if (visit) saveJson(LAST_KEY, JSON.parse(visit))
  }, [visit])

  // record results when a line finishes (not when a finished line is reopened)
  useEffect(() => {
    if (!session || session.phase !== 'done' || session.resumed || finishedRef.current === session.id) return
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

  // review: arrow keys, the move list and the lesson text all jump the board to a ply
  const sans = useMemo(() => session?.plies.map((p) => p.san) ?? [], [session?.plies])
  const sessionId = session?.id
  const show = useCallback(
    (ply: number) => setNav(sessionId === undefined || ply >= liveLen ? null : { id: sessionId, ply }),
    [sessionId, liveLen],
  )
  const jump = useMoveNav({ sans, ply: viewPly, onShow: show, enabled: navLive })

  const view = session && reviewing ? reviewView(session, viewPly) : null
  const feed = view ? view.feed : (session?.feed ?? [])

  useEffect(() => {
    const el = feedRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [feed.length, viewPly])

  const showMe = useCallback(() => {
    const s = sessionRef.current
    if (s && s.phase === 'user') playStepFor(s, { clean: false })
  }, [playStepFor])

  const onMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      if (!session || session.phase !== 'user' || session.wrong || reviewing) return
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
          ? [...session.feed.filter((f) => f.kind !== 'wrong'), { kind: 'wrong' as const, label: m.san, text, ply: session.plies.length }]
          : session.feed
      setSession({ ...session, tries, feed, wrong: { fen: g.fen(), from: m.from, to: m.to } })
    },
    [session, reviewing],
  )

  const fen = view ? view.fen : session ? (session.wrong?.fen ?? currentFen(session)) : new Chess().fen()
  const pieces = useMemo(() => piecesFromFen(fen), [fen])
  const game = useMemo(() => new Chess(fen), [fen])
  const canMove =
    !!session && !reviewing && session.phase === 'user' && !session.wrong && !(session.mode === 'drill' && session.tries >= DRILL_MAX_TRIES)
  const dests = useMemo(() => (canMove ? legalDests(game) : new Map<string, string[]>()), [canMove, game])
  const lastPly = session?.plies[session.plies.length - 1]
  const lastMove: [string, string] | null = view
    ? view.lastMove
    : session?.wrong
      ? [session.wrong.from, session.wrong.to]
      : lastPly
        ? [lastPly.from, lastPly.to]
        : null
  const liveVisuals = !!session && !session.wrong && session.mode === 'learn'
  const arrows = view ? view.arrows : liveVisuals ? session!.arrows : []
  const highlights = view ? view.highlights : liveVisuals ? session!.highlights : []

  const now = Date.now()
  const dueId = nextDue(
    playable.map((l) => l.id),
    srs,
    now,
  )
  const dueCount = playable.filter((l) => isDue(srs[l.id], now)).length
  // a reopened drill wasn't replayed here, so its score comes from the stored record
  const resumedAcc = session?.resumed && session.mode === 'drill' ? srs[session.line.id]?.lastAccuracy : undefined
  const accuracy = session && session.userMoves ? Math.round((session.firstTry / session.userMoves) * 100) : null

  const userStepsTotal = session ? session.line.steps.filter((s) => s.side === USER).length : 0
  const userStepsDone = session ? session.line.steps.slice(0, session.stepIdx).filter((s) => s.side === USER).length : 0

  let status = ''
  if (session) {
    if (reviewing) {
      const at = viewPly ? `Looking back at ${moveLabel(viewPly - 1, session.plies[viewPly - 1].san)}.` : 'Looking back at the start.'
      status = session.phase === 'done' ? at : `${at} Go to the last move to carry on.`
    } else if (session.phase === 'done') status = 'Line complete.'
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
          arrows={arrows}
          highlights={highlights}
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
              {feed.map((f, i) => {
                const viewing = reviewing && f.kind === 'explain' && f.ply === viewPly
                const cls = `feed-item ${f.kind}${viewing ? ' viewing' : ''}`
                const body = (
                  <>
                    {f.label && <span className="feed-label">{f.label}</span>}
                    <span>{f.text}</span>
                  </>
                )
                return f.kind === 'explain' && reviewOk ? (
                  <button key={i} type="button" className={cls} onClick={() => jump(f.ply)} aria-current={viewing || undefined}>
                    {body}
                  </button>
                ) : (
                  <div key={i} className={cls}>
                    {body}
                  </div>
                )
              })}
              {session.phase === 'done' && !reviewing && (
                <div className="feed-item done">
                  {session.mode === 'drill' && (resumedAcc !== undefined || !session.resumed) && (
                    <p className="score">
                      {resumedAcc !== undefined
                        ? `Accuracy: ${Math.round(resumedAcc * 100)}% first try`
                        : `Accuracy: ${accuracy ?? 100}% (${session.firstTry}/${session.userMoves} first try)`}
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
                <button type="button" className="btn" onClick={showMe} disabled={session.phase !== 'user' || !!session.wrong || reviewing}>
                  Show me
                </button>
              )}
              <button type="button" className="btn" onClick={() => open(session.line, mode, true)}>
                Restart
              </button>
              {mode === 'learn' && session.phase !== 'done' && learned.includes(session.line.id) && (
                // unlocked once a line is learned: back to its end without re-picking it from the list
                <button type="button" className="btn" onClick={() => open(session.line, 'learn')}>
                  Skip to end
                </button>
              )}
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
            <MoveList sans={sans} current={viewPly} onJump={reviewOk ? jump : undefined} />
            {reviewOk ? (
              <div className="toolbar nav-row">
                <button type="button" className="btn" onClick={() => jump(0)} disabled={viewPly === 0} aria-label="Start position" title="Start (↑)">
                  «
                </button>
                <button type="button" className="btn" onClick={() => jump(viewPly - 1)} disabled={viewPly === 0} aria-label="Previous move" title="Back (←)">
                  ‹
                </button>
                <button type="button" className="btn" onClick={() => jump(viewPly + 1)} disabled={viewPly >= liveLen} aria-label="Next move" title="Forward (→)">
                  ›
                </button>
                <button type="button" className="btn" onClick={() => jump(liveLen)} disabled={viewPly >= liveLen} aria-label="Latest move" title="Latest (↓)">
                  »
                </button>
              </div>
            ) : null}
            {reviewOk ? (
              <p className="hint-text">
                <span className="keys">Click a move or use the arrow keys to look back. ↑ goes to the start, ↓ to the latest move.</span>
                <span className="touch">Tap a move or use the buttons to look back.</span>
              </p>
            ) : (
              <p className="hint-text">Looking back through the moves opens once the drill is done.</p>
            )}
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
                          {mode === 'drill' && rec && (
                            <span className="dim small" title="First-try accuracy on your last drill of this line">
                              last {Math.round(rec.lastAccuracy * 100)}%
                            </span>
                          )}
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
