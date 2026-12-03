import { useCallback, useEffect, useRef } from 'react'
import { ignoreKey, navSound, navTarget } from './nav'
import { playSound } from './sound'

/**
 * chess.com-style move navigation shared by the free board and the lessons.
 * Arrow keys work anywhere on the page: ← → step, ↑ start, ↓ latest. Holding a key
 * repeats through the browser's key repeat, one sound per step. Returns `jump(to)`
 * for buttons and clickable moves. `onOtherKey` may claim other keys (return true).
 */
export function useMoveNav({
  sans,
  ply,
  onShow,
  enabled = true,
  onOtherKey,
}: {
  sans: string[]
  ply: number
  onShow: (ply: number) => void
  enabled?: boolean
  onOtherKey?: (e: KeyboardEvent) => boolean
}) {
  const jump = useCallback(
    (to: number) => {
      if (!enabled) return
      const target = Math.max(0, Math.min(sans.length, to))
      const sound = navSound(sans, ply, target)
      if (!sound) return
      playSound(sound)
      onShow(target)
    },
    [enabled, sans, ply, onShow],
  )

  const otherRef = useRef(onOtherKey)
  otherRef.current = onOtherKey

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoreKey(e)) return
      const target = enabled ? navTarget(e.key, ply, sans.length) : null
      if (target !== null) jump(target)
      else if (!otherRef.current?.(e)) return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled, jump, ply, sans.length])

  return jump
}
