import { describe, expect, it } from 'vitest'
import { LEAD_IN_ANGLE, MUSIC_END_ANGLE, R, REST_ANGLE, RUNOUT_ANGLE, angleFor, angleForFraction, overGrooves, radiusAt, songFraction } from './geometry'

describe('tonearm geometry', () => {
  it('puts the stylus where angleFor says', () => {
    for (const r of [R.leadIn, 220, R.musicEnd, R.runout]) expect(radiusAt(angleFor(r))).toBeCloseTo(r, 6)
  })
  it('swings inward from the rest: rest < lead-in < end of music < run-out', () => {
    expect(REST_ANGLE).toBeLessThan(LEAD_IN_ANGLE)
    expect(LEAD_IN_ANGLE).toBeLessThan(MUSIC_END_ANGLE)
    expect(MUSIC_END_ANGLE).toBeLessThan(RUNOUT_ANGLE)
  })
  it('keeps the rest off the record and the lead-in on it', () => {
    expect(overGrooves(REST_ANGLE)).toBe(false)
    expect(radiusAt(REST_ANGLE)).toBeGreaterThan(R.platter)
    expect(overGrooves(LEAD_IN_ANGLE)).toBe(true)
  })
  it('maps song position to arm angle and back', () => {
    expect(songFraction(LEAD_IN_ANGLE)).toBe(0)
    expect(songFraction(angleForFraction(0.5))).toBeCloseTo(0.5, 6)
    expect(songFraction(MUSIC_END_ANGLE)).toBeCloseTo(1, 6)
  })
})
