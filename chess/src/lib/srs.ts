// Leitner-style spaced repetition per line, stored in localStorage.
// A clean run (100%) moves the line up a box; >= 75% keeps it; below that resets it.

export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30, 60]
const DAY = 86_400_000

export interface LineRecord {
  box: number
  due: number // epoch ms
  reps: number
  lapses: number
  lastAccuracy: number // 0..1
  bestAccuracy: number
}
export type SrsState = Record<string, LineRecord>

export function review(prev: LineRecord | undefined, accuracy: number, now: number): LineRecord {
  const box0 = prev?.box ?? 0
  let box: number
  if (accuracy >= 1) box = Math.min(box0 + 1, INTERVAL_DAYS.length - 1)
  else if (accuracy >= 0.75) box = Math.max(box0, 1)
  else box = 0
  const lapse = accuracy < 0.75 && (prev?.reps ?? 0) > 0
  return {
    box,
    due: now + INTERVAL_DAYS[box] * DAY,
    reps: (prev?.reps ?? 0) + 1,
    lapses: (prev?.lapses ?? 0) + (lapse ? 1 : 0),
    lastAccuracy: accuracy,
    bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, accuracy),
  }
}

/** Next line to drill: never-drilled first (in course order), then the most overdue. Null if nothing is due. */
export function nextDue(lineIds: string[], state: SrsState, now: number): string | null {
  const fresh = lineIds.find((id) => !state[id])
  if (fresh) return fresh
  let best: string | null = null
  let bestDue = Infinity
  for (const id of lineIds) {
    const r = state[id]
    if (r.due <= now && r.due < bestDue) {
      best = id
      bestDue = r.due
    }
  }
  return best
}

export function isDue(r: LineRecord | undefined, now: number) {
  return !r || r.due <= now
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function saveJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota/private mode
  }
}
