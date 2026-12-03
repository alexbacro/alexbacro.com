import { describe, expect, it } from 'vitest'
import { ignoreKey, navSound, navTarget } from '../lib/nav'

describe('navTarget', () => {
  it('left/right step one move and clamp', () => {
    expect(navTarget('ArrowLeft', 3, 5)).toBe(2)
    expect(navTarget('ArrowLeft', 0, 5)).toBe(0)
    expect(navTarget('ArrowRight', 3, 5)).toBe(4)
    expect(navTarget('ArrowRight', 5, 5)).toBe(5)
  })
  it('up jumps to the start, down to the latest move', () => {
    expect(navTarget('ArrowUp', 3, 5)).toBe(0)
    expect(navTarget('ArrowDown', 1, 5)).toBe(5)
    expect(navTarget('Home', 3, 5)).toBe(0)
    expect(navTarget('End', 3, 5)).toBe(5)
  })
  it('other keys are not navigation', () => expect(navTarget('a', 3, 5)).toBeNull())
})

describe('navSound', () => {
  const sans = ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qe5+']
  it('no sound without a change', () => expect(navSound(sans, 2, 2)).toBeNull())
  it('stepping forward plays the move’s own sound', () => {
    expect(navSound(sans, 0, 1)).toBe('move')
    expect(navSound(sans, 2, 3)).toBe('capture')
    expect(navSound(sans, 5, 6)).toBe('check')
  })
  it('stepping back plays one move sound', () => expect(navSound(sans, 3, 2)).toBe('move'))
  it('jumps play exactly one move sound', () => {
    expect(navSound(sans, 6, 0)).toBe('move')
    expect(navSound(sans, 0, 6)).toBe('move')
  })
})

describe('ignoreKey', () => {
  const el = (sel: string | null, editable = false) => ({ closest: (s: string) => (sel && s.includes(sel) ? {} : null), isContentEditable: editable })
  it('ignores modifiers', () => expect(ignoreKey({ metaKey: true, ctrlKey: false, altKey: false, target: null })).toBe(true))
  it('ignores typing in inputs', () =>
    expect(ignoreKey({ metaKey: false, ctrlKey: false, altKey: false, target: el('input') as unknown as EventTarget })).toBe(true))
  it('ignores keys inside the promotion dialog', () =>
    expect(ignoreKey({ metaKey: false, ctrlKey: false, altKey: false, target: el('[role="dialog"]') as unknown as EventTarget })).toBe(true))
  it('handles keys anywhere else', () =>
    expect(ignoreKey({ metaKey: false, ctrlKey: false, altKey: false, target: el(null) as unknown as EventTarget })).toBe(false))
})
