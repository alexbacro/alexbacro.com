import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import { SAMPLES, SOUND_RECIPES, selectSound, type SoundEvent } from '../lib/soundSelect'

function soundAfter(sans: string[]): SoundEvent {
  const g = new Chess()
  let last = null
  for (const s of sans) last = g.move(s)
  return selectSound(last!, { inCheck: g.inCheck(), gameOver: g.isGameOver() })
}

describe('selectSound', () => {
  it('plain move', () => expect(soundAfter(['e4'])).toBe('move'))
  it('capture', () => expect(soundAfter(['e4', 'd5', 'exd5'])).toBe('capture'))
  it('en passant counts as capture', () => expect(soundAfter(['e4', 'a6', 'e5', 'd5', 'exd6'])).toBe('capture'))
  it('kingside castle', () => expect(soundAfter(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O'])).toBe('castle'))
  it('queenside castle', () =>
    expect(soundAfter(['d4', 'd5', 'Nc3', 'Nc6', 'Bf4', 'Bf5', 'Qd2', 'Qd7', 'O-O-O'])).toBe('castle'))
  it('check beats capture', () => {
    const g = new Chess('4k2r/8/8/8/8/8/8/4K2R w - - 0 1')
    const m = g.move('Rxh8+')
    expect(selectSound(m, { inCheck: g.inCheck(), gameOver: g.isGameOver() })).toBe('check')
  })
  it('checkmate has its own sound', () => expect(soundAfter(['f3', 'e5', 'g4', 'Qh4#'])).toBe('checkmate'))
  it('promotion', () => {
    const g = new Chess('8/4P3/8/8/8/k7/7p/K7 w - - 0 1')
    const m = g.move('e8=N')
    expect(selectSound(m, { inCheck: g.inCheck(), gameOver: g.isGameOver() })).toBe('promote')
  })
  it('promotion with check is check', () => {
    const g = new Chess('8/4P3/8/8/k7/8/7p/K7 w - - 0 1')
    const m = g.move('e8=Q+')
    expect(selectSound(m, { inCheck: g.inCheck(), gameOver: g.isGameOver() })).toBe('check')
  })
  it('stalemate is game end', () => {
    const g = new Chess('k7/8/8/1Q6/8/8/8/7K w - - 0 1')
    const m = g.move('Qb6')
    expect(g.isStalemate()).toBe(true)
    expect(selectSound(m, { inCheck: g.inCheck(), gameOver: g.isGameOver() })).toBe('end')
  })
  it('every sound event has a recipe', () => {
    const events: SoundEvent[] = ['move', 'capture', 'check', 'castle', 'promote', 'checkmate', 'end', 'place']
    for (const e of events) expect(SOUND_RECIPES[e]).toBeDefined()
  })
  it('castle is two clicks about 90ms apart', () => {
    const [a, b] = SOUND_RECIPES.castle
    expect((b.delay ?? 0) - (a.delay ?? 0)).toBeCloseTo(0.09, 2)
  })
  it('every recipe uses a known sample', () => {
    for (const layers of Object.values(SOUND_RECIPES)) {
      expect(layers.length).toBeGreaterThan(0)
      for (const l of layers) expect(SAMPLES).toContain(l.file)
    }
  })
})
