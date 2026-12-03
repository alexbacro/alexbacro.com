import { Chess, type Move } from 'chess.js'
import type { Line, Step } from '../lessons/types'

export class LineError extends Error {}

export interface ReplayResult {
  /** FEN after startMoves (where the steps begin). */
  startFen: string
  /** chess.js moves for startMoves. */
  startPlayed: Move[]
  /** chess.js moves, one per step. */
  stepPlayed: Move[]
}

/** Play a line from the initial position with chess.js; throws LineError on any problem. */
export function replayLine(line: Line): ReplayResult {
  const game = new Chess()
  const startPlayed: Move[] = []
  line.startMoves.forEach((san, i) => {
    const m = safeSan(game, san)
    if (!m) throw new LineError(`${line.id}: startMoves[${i}] "${san}" is illegal in ${game.fen()}`)
    startPlayed.push(m)
  })
  const startFen = game.fen()
  const stepPlayed: Move[] = []
  line.steps.forEach((step, i) => {
    if (game.turn() !== step.side) {
      throw new LineError(`${line.id}: steps[${i}] "${step.san}" is marked side '${step.side}' but it is '${game.turn()}' to move`)
    }
    const before = game.fen()
    if (step.wrong) {
      for (const san of Object.keys(step.wrong)) {
        const probe = new Chess(before)
        if (!safeSan(probe, san)) throw new LineError(`${line.id}: steps[${i}].wrong "${san}" is illegal in ${before}`)
        if (sameMove(new Chess(before), san, step.san)) {
          throw new LineError(`${line.id}: steps[${i}].wrong "${san}" is the correct move`)
        }
      }
    }
    const m = safeSan(game, step.san)
    if (!m) throw new LineError(`${line.id}: steps[${i}] "${step.san}" is illegal in ${before}`)
    stepPlayed.push(m)
  })
  return { startFen, startPlayed, stepPlayed }
}

function safeSan(game: Chess, san: string): Move | null {
  try {
    return game.move(san)
  } catch {
    return null
  }
}

function sameMove(game: Chess, a: string, b: string): boolean {
  const fen = game.fen()
  const ma = safeSan(new Chess(fen), a)
  const mb = safeSan(new Chess(fen), b)
  return !!ma && !!mb && ma.from === mb.from && ma.to === mb.to && ma.promotion === mb.promotion
}

/** Is the move just played (from the position `fenBefore`) the step's move? */
export function isStepMove(fenBefore: string, played: Pick<Move, 'from' | 'to' | 'promotion'>, step: Step): boolean {
  const expected = safeSan(new Chess(fenBefore), step.san)
  if (!expected) return false
  return expected.from === played.from && expected.to === played.to && (expected.promotion ?? null) === (played.promotion ?? null)
}

const stripSan = (s: string) => s.replace(/[+#?!]+$/g, '')

/** Feedback text for a wrong user move: the step's `wrong` entry if any (tolerant of +/#), else a generic nudge. */
export function wrongFeedback(step: Step, playedSan: string): string {
  if (step.wrong) {
    const key = Object.keys(step.wrong).find((k) => stripSan(k) === stripSan(playedSan))
    if (key) return step.wrong[key]
  }
  return step.prompt ? `Not this one. ${step.prompt}` : 'Not the move here. Try again, or press Show me.'
}
