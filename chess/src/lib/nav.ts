import { Chess } from 'chess.js'
import { selectSound, type SoundEvent } from './soundSelect'

/**
 * chess.com-style move navigation from the keyboard:
 * Left/Right step one move, Up jumps to the starting position, Down to the latest move.
 * These only change which position is shown; no moves are erased.
 */
export function navTarget(key: string, ply: number, length: number): number | null {
  switch (key) {
    case 'ArrowLeft':
      return Math.max(0, ply - 1)
    case 'ArrowRight':
      return Math.min(length, ply + 1)
    case 'ArrowUp':
    case 'Home':
      return 0
    case 'ArrowDown':
    case 'End':
      return length
    default:
      return null
  }
}

/**
 * The single sound for showing position `to` after position `from`.
 * Stepping forward one move plays that move's own sound (capture, check, ...);
 * stepping back or jumping plays one plain move sound. No change, no sound.
 */
export function navSound(sans: string[], from: number, to: number): SoundEvent | null {
  if (to === from) return null
  if (to === from + 1) {
    const g = new Chess()
    for (let i = 0; i < from; i++) g.move(sans[i])
    const m = g.move(sans[from])
    return selectSound(m, { inCheck: g.inCheck(), gameOver: g.isGameOver() })
  }
  return 'move'
}

/** Whether a global keydown should be left alone (typing, shortcuts, an open dialog). */
export function ignoreKey(e: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey' | 'target'>): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true
  const t = e.target as { closest?: (s: string) => unknown; isContentEditable?: boolean } | null
  if (!t || typeof t.closest !== 'function') return false
  if (t.isContentEditable) return true
  return !!t.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')
}
