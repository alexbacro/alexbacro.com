import { Chess, type Move } from 'chess.js'
import type { BoardArrow } from '../components/Arrows'
import type { Line, Side, Step } from '../lessons/types'

// The lesson engine behind /chess/vienna: a session walks one line step by step.
// Pure functions only, so resuming and reviewing can be tested without a browser.

export type Mode = 'learn' | 'drill'
export type Phase = 'user' | 'auto' | 'done'

export const USER: Side = 'w'

export interface Ply {
  san: string
  from: string
  to: string
  fen: string // after the move
  arrows: BoardArrow[] // what the board shows after this move
  highlights: string[]
}

/** `ply` is how many plies were on the board when the item appeared (review shows items up to the viewed ply). */
export type FeedItem = { kind: 'summary' | 'prompt' | 'explain' | 'wrong'; label?: string; text: string; side?: Side; ply: number }

export interface Session {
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
  /** Rebuilt from storage, not played: its result was already recorded. */
  resumed: boolean
}

export function moveLabel(plyIndex: number, san: string) {
  const n = Math.floor(plyIndex / 2) + 1
  return plyIndex % 2 === 0 ? `${n}. ${san}` : `${n}... ${san}`
}

export const currentFen = (s: Session) => (s.plies.length ? s.plies[s.plies.length - 1].fen : s.initialFen)

export function phaseFor(line: Line, stepIdx: number): Phase {
  if (stepIdx >= line.steps.length) return 'done'
  return line.steps[stepIdx].side === USER ? 'user' : 'auto'
}

let sessionSeq = 0
export function startSession(line: Line, mode: Mode): Session {
  const g = new Chess()
  const plies: Ply[] = []
  for (const san of line.startMoves) {
    const m = g.move(san)
    plies.push({ san: m.san, from: m.from, to: m.to, fen: g.fen(), arrows: [], highlights: [] })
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
    feed: mode === 'learn' ? [{ kind: 'summary', text: line.summary, ply: 0 }] : [],
    arrows: [],
    highlights: [],
    tries: 0,
    userMoves: 0,
    firstTry: 0,
    wrong: null,
    resumed: false,
  }
  return withPrompt(s)
}

function withPrompt(s: Session): Session {
  if (s.mode !== 'learn' || s.phase !== 'user') return s
  const step = s.line.steps[s.stepIdx]
  return step.prompt ? { ...s, feed: [...s.feed, { kind: 'prompt', text: step.prompt, ply: s.plies.length }] } : s
}

/** Apply the current step's move (already validated) and advance. */
export function applyStep(s: Session, m: Move, fenAfter: string, opts: { clean: boolean }): Session {
  const step: Step = s.line.steps[s.stepIdx]
  const hasVisuals = !!(step.arrows?.length || step.highlights?.length)
  // a reply without its own visuals keeps the previous step's, so they don't vanish mid-read
  const keep = !hasVisuals && step.side !== USER
  const arrows = keep ? s.arrows : (step.arrows ?? []).map((a) => ({ ...a, color: a.color ?? 'green' }))
  const highlights = keep ? s.highlights : (step.highlights ?? [])
  const plies = [...s.plies, { san: m.san, from: m.from, to: m.to, fen: fenAfter, arrows, highlights }]
  const feed =
    s.mode === 'learn'
      ? [
          ...s.feed.filter((f) => f.kind !== 'wrong'),
          { kind: 'explain' as const, label: moveLabel(plies.length - 1, m.san), text: step.explain, side: step.side, ply: plies.length },
        ]
      : s.feed
  const stepIdx = s.stepIdx + 1
  const next: Session = {
    ...s,
    plies,
    stepIdx,
    phase: phaseFor(s.line, stepIdx),
    feed,
    arrows,
    highlights,
    tries: 0,
    userMoves: s.userMoves + (step.side === USER ? 1 : 0),
    firstTry: s.firstTry + (step.side === USER && opts.clean ? 1 : 0),
    wrong: null,
  }
  return withPrompt(next)
}

/** The step's own move from the session's live position (for Show me and the auto replies). */
export function playCurrentStep(s: Session, opts: { clean: boolean }): { session: Session; game: Chess; move: Move } {
  const game = new Chess(currentFen(s))
  const move = game.move(s.line.steps[s.stepIdx].san)
  return { session: applyStep({ ...s, wrong: null }, move, game.fen(), opts), game, move }
}

/** A session with the first `steps` steps already played (all of them if `steps` is past the end). */
export function resumeSession(line: Line, mode: Mode, steps: number): Session {
  let s = startSession(line, mode)
  const n = Math.max(0, Math.min(line.steps.length, Math.floor(steps)))
  for (let i = 0; i < n; i++) s = playCurrentStep(s, { clean: true }).session
  return { ...s, resumed: s.phase === 'done' }
}

// ---- where to pick up on return

export interface LastVisit {
  id: string
  mode: Mode
  step: number // steps reached
  done: boolean
}

/** Read the stored last visit. Older builds stored only the line id as a string. */
export function parseLast(raw: unknown): LastVisit | null {
  if (typeof raw === 'string') return { id: raw, mode: 'learn', step: 0, done: false }
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<LastVisit>
  if (typeof r.id !== 'string') return null
  return {
    id: r.id,
    mode: r.mode === 'drill' ? 'drill' : 'learn',
    step: typeof r.step === 'number' && r.step > 0 ? r.step : 0,
    done: r.done === true,
  }
}

export function lastVisit(s: Session): LastVisit {
  return { id: s.line.id, mode: s.mode, step: s.stepIdx, done: s.phase === 'done' }
}

/**
 * The session to open for a stored visit. A finished line opens at its end, ready to review.
 * A Learn line in progress picks up at the step reached; a Drill run in progress starts over
 * (a half-run would skew its accuracy).
 */
export function restoreSession(line: Line, last: LastVisit | null): Session {
  if (!last || last.id !== line.id) return startSession(line, 'learn')
  if (last.done) return resumeSession(line, last.mode, line.steps.length)
  if (last.mode === 'learn') return resumeSession(line, 'learn', last.step)
  return startSession(line, 'drill')
}

// ---- review: looking back at an earlier position of the line

/** Moves can be reviewed in Learn, and in Drill once the run is over (earlier text would spoil it). */
export function canReview(s: Session): boolean {
  return s.mode === 'learn' || s.phase === 'done'
}

export interface ReviewView {
  fen: string
  lastMove: [string, string] | null
  arrows: BoardArrow[]
  highlights: string[]
  feed: FeedItem[]
}

/** What the board and the lesson text show at ply `view` (0 is the start, plies.length the live position). */
export function reviewView(s: Session, view: number): ReviewView {
  const v = Math.max(0, Math.min(s.plies.length, view))
  const ply = v ? s.plies[v - 1] : null
  let feed: FeedItem[]
  if (s.mode === 'learn') {
    feed = s.feed.filter((f) => f.kind !== 'wrong' && f.ply <= v)
  } else {
    // a drill has no running text; show the viewed move's explanation on its own
    const stepIdx = v - s.startCount - 1
    const step = stepIdx >= 0 ? s.line.steps[stepIdx] : undefined
    feed = step && ply ? [{ kind: 'explain', label: moveLabel(v - 1, ply.san), text: step.explain, side: step.side, ply: v }] : []
  }
  return {
    fen: ply ? ply.fen : s.initialFen,
    lastMove: ply ? [ply.from, ply.to] : null,
    arrows: ply ? ply.arrows : [],
    highlights: ply ? ply.highlights : [],
    feed,
  }
}
