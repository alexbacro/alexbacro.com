import type { Move } from 'chess.js'

export type SoundEvent = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'checkmate' | 'end' | 'place'

export interface AfterMoveState {
  inCheck: boolean
  gameOver: boolean
}

/**
 * Which sound a move should make. One sound per move, highest priority first
 * (chess.com and Lichess both do this): checkmate > other game end > check > promotion > castle > capture > move.
 */
export function selectSound(move: Pick<Move, 'flags'>, after: AfterMoveState): SoundEvent {
  if (after.gameOver) return after.inCheck ? 'checkmate' : 'end'
  if (after.inCheck) return 'check'
  const f = move.flags
  if (f.includes('p')) return 'promote'
  if (f.includes('k') || f.includes('q')) return 'castle'
  if (f.includes('c') || f.includes('e')) return 'capture'
  return 'move'
}

/** One layer of a sound: a sample, when to start it, and how to play it. */
export interface Layer {
  file: SampleName
  delay?: number // seconds
  rate?: number // playbackRate
  gain?: number
}

/**
 * Samples in public/sound/, each one hit cut from a single recording of wooden pieces
 * on a board (simone_ds on Freesound, CC0; see ATTRIBUTION.md for which hit is which).
 */
export type SampleName = 'move' | 'capture' | 'check' | 'checkmate' | 'end' | 'promote' | 'place'
export const SAMPLES: SampleName[] = ['move', 'capture', 'check', 'checkmate', 'end', 'promote', 'place']

/** Castling has no sample of its own: the move sound twice, king then rook. */
export const SOUND_RECIPES: Record<SoundEvent, Layer[]> = {
  move: [{ file: 'move' }],
  capture: [{ file: 'capture' }],
  check: [{ file: 'check' }],
  castle: [{ file: 'move' }, { file: 'move', delay: 0.09, rate: 0.94, gain: 0.8 }],
  promote: [{ file: 'promote' }],
  checkmate: [{ file: 'checkmate' }],
  end: [{ file: 'end' }],
  place: [{ file: 'place', gain: 0.8 }],
}
