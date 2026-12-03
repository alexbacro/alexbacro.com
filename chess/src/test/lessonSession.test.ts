import { describe, expect, it } from 'vitest'
import type { Line } from '../lessons/types'
import {
  canReview,
  lastVisit,
  parseLast,
  playCurrentStep,
  restoreSession,
  resumeSession,
  reviewView,
  startSession,
} from '../lib/lessonSession'

// A small line with startMoves, a user step with visuals, and a reply without its own (which keeps them).
const line: Line = {
  id: 't',
  chapter: 'Test',
  title: 'Test line',
  summary: 'The point.',
  startMoves: ['e4', 'e5'],
  steps: [
    { san: 'Nc3', side: 'w', prompt: 'Develop.', explain: 'Knight out.', arrows: [{ from: 'f2', to: 'f4' }], highlights: ['c3'] },
    { san: 'Nf6', side: 'b', explain: 'Black develops.' },
    { san: 'f4', side: 'w', prompt: 'Push.', explain: 'The f-pawn goes.', highlights: ['f4'] },
  ],
  takeaways: ['Push f4.'],
}

describe('resuming a line', () => {
  it('replays the steps reached, rebuilding the Learn text', () => {
    const s = resumeSession(line, 'learn', 2)
    expect(s.plies.map((p) => p.san)).toEqual(['e4', 'e5', 'Nc3', 'Nf6'])
    expect(s.phase).toBe('user')
    expect(s.resumed).toBe(false)
    expect(s.feed.map((f) => f.kind)).toEqual(['summary', 'prompt', 'explain', 'explain', 'prompt'])
  })
  it('a finished line opens at its end, marked so it is not recorded again', () => {
    const s = resumeSession(line, 'learn', 99)
    expect(s.phase).toBe('done')
    expect(s.plies).toHaveLength(5)
    expect(s.resumed).toBe(true)
  })
  it('restores from the stored visit', () => {
    expect(restoreSession(line, { id: 't', mode: 'learn', step: 3, done: true }).phase).toBe('done')
    expect(restoreSession(line, { id: 't', mode: 'learn', step: 1, done: false }).stepIdx).toBe(1)
    const drill = restoreSession(line, { id: 't', mode: 'drill', step: 2, done: false })
    expect([drill.mode, drill.stepIdx]).toEqual(['drill', 0]) // a half drill run starts over
    const drillDone = restoreSession(line, { id: 't', mode: 'drill', step: 3, done: true })
    expect([drillDone.mode, drillDone.phase]).toEqual(['drill', 'done'])
    expect(restoreSession(line, { id: 'other', mode: 'learn', step: 3, done: true }).stepIdx).toBe(0)
    expect(restoreSession(line, null).stepIdx).toBe(0)
  })
  it('reads old and broken stored values', () => {
    expect(parseLast('t')).toEqual({ id: 't', mode: 'learn', step: 0, done: false })
    expect(parseLast(null)).toBeNull()
    expect(parseLast({ mode: 'drill' })).toBeNull()
    expect(parseLast({ id: 't', mode: 'x', step: -2 })).toEqual({ id: 't', mode: 'learn', step: 0, done: false })
    const s = resumeSession(line, 'learn', 3)
    expect(parseLast(JSON.parse(JSON.stringify(lastVisit(s))))).toEqual({ id: 't', mode: 'learn', step: 3, done: true })
  })
})

describe('reviewing earlier moves', () => {
  const done = resumeSession(line, 'learn', 3)
  it('shows the position, last move and that step’s arrows and highlights', () => {
    const v = reviewView(done, 3) // after 2.Nc3
    expect(v.lastMove).toEqual(['b1', 'c3'])
    expect(v.arrows).toEqual([{ from: 'f2', to: 'f4', color: 'green' }])
    expect(v.highlights).toEqual(['c3'])
    expect(v.fen).toBe(done.plies[2].fen)
    // the reply without visuals keeps the previous step's, as it did live
    expect(reviewView(done, 4).highlights).toEqual(['c3'])
    expect(reviewView(done, 5).highlights).toEqual(['f4'])
  })
  it('the start and the startMoves have no visuals', () => {
    const v = reviewView(done, 0)
    expect(v.lastMove).toBeNull()
    expect(v.fen).toBe(done.initialFen)
    expect(reviewView(done, 2).arrows).toEqual([])
  })
  it('Learn text reads as it did at that ply, ending on its explanation', () => {
    const feed = reviewView(done, 3).feed
    expect(feed.map((f) => f.text)).toEqual(['The point.', 'Develop.', 'Knight out.'])
    expect(feed[2].label).toBe('2. Nc3')
    expect(reviewView(done, 1).feed.map((f) => f.kind)).toEqual(['summary'])
  })
  it('a finished drill shows only the viewed move’s explanation', () => {
    const drill = resumeSession(line, 'drill', 3)
    expect(reviewView(drill, 4).feed).toEqual([{ kind: 'explain', label: '2... Nf6', text: 'Black develops.', side: 'b', ply: 4 }])
    expect(reviewView(drill, 2).feed).toEqual([])
  })
  it('a drill can only be reviewed once it is done', () => {
    const drill = startSession(line, 'drill')
    expect(canReview(drill)).toBe(false)
    expect(canReview(playCurrentStep(drill, { clean: true }).session)).toBe(false)
    expect(canReview(resumeSession(line, 'drill', 3))).toBe(true)
    expect(canReview(startSession(line, 'learn'))).toBe(true)
  })
})
