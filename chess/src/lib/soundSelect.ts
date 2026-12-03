import type { Move } from 'chess.js'

export type SoundEvent = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'place'

export interface AfterMoveState {
  inCheck: boolean
  gameOver: boolean
}

/**
 * Which sound a move should make. One sound per move, highest priority first
 * (chess.com and Lichess both do this): game end > check > promotion > castle > capture > move.
 */
export function selectSound(move: Pick<Move, 'flags'>, after: AfterMoveState): SoundEvent {
  if (after.gameOver) return 'end'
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
export type SampleName = 'Move' | 'Capture' | 'Check' | 'GenericNotify'
export const SAMPLES: SampleName[] = ['Move', 'Capture', 'Check', 'GenericNotify']

/**
 * The sample set has no castle/promote/place files, so those are built from
 * the Move/Capture samples: castle is a quick double click (king, then rook),
 * promote is a brighter click with a soft chime, place is a softer, lower click.
 */
export const SOUND_RECIPES: Record<SoundEvent, Layer[]> = {
  move: [{ file: 'Move' }],
  capture: [{ file: 'Capture' }],
  check: [{ file: 'Check' }],
  castle: [{ file: 'Move' }, { file: 'Move', delay: 0.085, rate: 0.92, gain: 0.8 }],
  promote: [{ file: 'Move', rate: 1.12 }, { file: 'GenericNotify', delay: 0.04, gain: 0.45 }],
  end: [{ file: 'GenericNotify' }],
  place: [{ file: 'Move', rate: 0.9, gain: 0.7 }],
}
