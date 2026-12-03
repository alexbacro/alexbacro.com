import { describe, expect, it } from 'vitest'
import { course } from '../lessons'
import { placeholder } from '../lessons/placeholder'
import { isStepMove, replayLine, wrongFeedback } from '../lib/lesson'
import { nextDue, review } from '../lib/srs'
import type { Course } from '../lessons/types'

// Validates whichever course is present (vienna.ts if it exists, else the placeholder).
function validateCourse(c: Course) {
  describe(`course "${c.id}"`, () => {
    it('has lines with unique ids', () => {
      expect(c.lines.length).toBeGreaterThan(0)
      expect(new Set(c.lines.map((l) => l.id)).size).toBe(c.lines.length)
    })
    for (const line of c.lines) {
      it(`line ${line.id} replays legally with chess.js`, () => {
        const r = replayLine(line) // throws with a precise message on any illegal move, wrong side or bad `wrong` key
        expect(r.stepPlayed.length).toBe(line.steps.length)
        expect(line.steps.length).toBeGreaterThan(0)
      })
      it(`line ${line.id} has the required text`, () => {
        expect(line.title.trim()).not.toBe('')
        expect(line.chapter.trim()).not.toBe('')
        expect(line.summary.trim()).not.toBe('')
        for (const s of line.steps) expect(s.explain.trim(), `${line.id} ${s.san}`).not.toBe('')
        for (const s of line.steps)
          for (const a of s.arrows ?? []) {
            expect(a.from, `${line.id} ${s.san} arrow`).toMatch(/^[a-h][1-8]$/)
            expect(a.to, `${line.id} ${s.san} arrow`).toMatch(/^[a-h][1-8]$/)
          }
        for (const s of line.steps) for (const h of s.highlights ?? []) expect(h, `${line.id} ${s.san}`).toMatch(/^[a-h][1-8]$/)
      })
    }
  })
}
validateCourse(course)
if (course !== placeholder) validateCourse(placeholder)

describe('lesson engine', () => {
  const line = placeholder.lines[0]
  it('rejects illegal lines with a clear error', () => {
    expect(() => replayLine({ ...line, steps: [{ san: 'Ke3', side: 'w', explain: 'x' }] })).toThrow(/illegal/)
    expect(() => replayLine({ ...line, steps: [{ san: 'Nf6', side: 'b', explain: 'x' }] })).toThrow(/side/)
    expect(() =>
      replayLine({ ...line, steps: [{ san: 'Nc3', side: 'w', explain: 'x', wrong: { Nc3: 'same' } }] }),
    ).toThrow(/correct move/)
  })
  it('matches user moves to the step', () => {
    const { startFen } = replayLine(line)
    expect(isStepMove(startFen, { from: 'b1', to: 'c3' }, line.steps[0])).toBe(true)
    expect(isStepMove(startFen, { from: 'g1', to: 'f3' }, line.steps[0])).toBe(false)
  })
  it('gives wrong-move feedback, tolerant of check marks', () => {
    expect(wrongFeedback(line.steps[0], 'Nf3')).toMatch(/blocks the f-pawn/)
    expect(wrongFeedback({ san: 'x', side: 'w', explain: '', wrong: { 'Bb5+': 'pin' } }, 'Bb5')).toBe('pin')
    expect(wrongFeedback({ san: 'x', side: 'w', explain: '' }, 'a3')).toMatch(/Show me/)
  })
})

describe('spaced repetition', () => {
  const DAY = 86_400_000
  it('promotes clean runs and resets poor ones', () => {
    const a = review(undefined, 1, 0)
    expect(a.box).toBe(1)
    expect(a.due).toBe(DAY)
    const b = review(a, 1, DAY)
    expect(b.box).toBe(2)
    expect(b.due).toBe(DAY + 3 * DAY)
    const c = review(b, 0.5, 5 * DAY)
    expect(c.box).toBe(0)
    expect(c.lapses).toBe(1)
    expect(review(b, 0.8, 0).box).toBe(2)
  })
  it('picks new lines first, then the most overdue', () => {
    expect(nextDue(['a', 'b'], {}, 0)).toBe('a')
    const s = { a: review(undefined, 1, 0), b: review(undefined, 1, -0.5 * DAY) }
    expect(nextDue(['a', 'b'], s, 0)).toBeNull()
    expect(nextDue(['a', 'b'], s, 2 * DAY)).toBe('b')
  })
})
