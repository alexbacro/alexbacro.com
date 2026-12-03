import { Chess } from 'chess.js'
import { describe, expect, it } from 'vitest'
import {
  checkSquare,
  coordsToSquare,
  gameResult,
  kingDests,
  legalDests,
  needsPromotion,
  piecesFromFen,
  squareAtPoint,
  squareToCoords,
  tryMove,
} from '../lib/chess'

describe('board geometry', () => {
  it('maps squares to screen coords for both orientations', () => {
    expect(squareToCoords('a8', 'w')).toEqual([0, 0])
    expect(squareToCoords('h1', 'w')).toEqual([7, 7])
    expect(squareToCoords('a8', 'b')).toEqual([7, 7])
    expect(squareToCoords('h1', 'b')).toEqual([0, 0])
  })
  it('round-trips every square', () => {
    for (const o of ['w', 'b'] as const)
      for (let c = 0; c < 8; c++)
        for (let r = 0; r < 8; r++) expect(squareToCoords(coordsToSquare(c, r, o)!, o)).toEqual([c, r])
  })
  it('finds the square under a point', () => {
    expect(squareAtPoint(1, 1, 800, 'w')).toBe('a8')
    expect(squareAtPoint(799, 799, 800, 'w')).toBe('h1')
    expect(squareAtPoint(450, 650, 800, 'w')).toBe('e2')
    expect(squareAtPoint(450, 650, 800, 'b')).toBe('d7')
    expect(squareAtPoint(-1, 10, 800, 'w')).toBeNull()
    expect(squareAtPoint(10, 800, 800, 'w')).toBeNull()
  })
})

describe('move logic', () => {
  it('lists legal destinations', () => {
    const d = legalDests(new Chess())
    expect(d.get('e2')?.sort()).toEqual(['e3', 'e4'])
    expect(d.get('g1')?.sort()).toEqual(['f3', 'h3'])
    expect(d.has('e1')).toBe(false)
    expect([...d.values()].flat().length).toBe(20)
  })
  it('dedupes promotion destinations', () => {
    const d = legalDests(new Chess('8/4P3/8/8/8/k7/8/K7 w - - 0 1'))
    expect(d.get('e7')).toEqual(['e8'])
  })
  it('detects promotions', () => {
    const p = piecesFromFen('8/4P3/8/8/8/k7/3p4/K7 w - - 0 1')
    expect(needsPromotion(p, 'e7', 'e8')).toBe(true)
    expect(needsPromotion(p, 'd2', 'd1')).toBe(true)
    expect(needsPromotion(p, 'a1', 'a2')).toBe(false)
  })
  it('tryMove returns null for illegal moves instead of throwing', () => {
    const g = new Chess()
    expect(tryMove(g, 'e2', 'e5')).toBeNull()
    expect(tryMove(g, 'e2', 'e4')?.san).toBe('e4')
  })
  it('reports check square and results', () => {
    const g = new Chess()
    for (const s of ['f3', 'e5', 'g4', 'Qh4#']) g.move(s)
    expect(checkSquare(g)).toBe('e1')
    expect(gameResult(g)).toMatch(/Black wins/)
    expect(gameResult(new Chess())).toBeNull()
  })
})

describe('kingDests (chill board)', () => {
  it('a centre king has 8 neighbours', () => expect(kingDests('e4').sort()).toEqual(['d3', 'd4', 'd5', 'e3', 'e5', 'f3', 'f4', 'f5']))
  it('a corner king has 3', () => expect(kingDests('a1').sort()).toEqual(['a2', 'b1', 'b2']))
  it('an edge king has 5 and never leaves the board', () => expect(kingDests('h5').sort()).toEqual(['g4', 'g5', 'g6', 'h4', 'h6']))
  it('matches chess.js king moves on an otherwise empty board', () => {
    for (const sq of ['e1', 'a8', 'd4', 'h3']) {
      // chess.js needs a black king; park it far away so it never touches the white king's squares
      const far = sq === 'a8' ? 'h1' : sq[0] < 'e' ? 'h8' : 'a8'
      const g = new Chess()
      g.clear()
      g.put({ type: 'k', color: 'w' }, sq as never)
      g.put({ type: 'k', color: 'b' }, far as never)
      const moves = g.moves({ square: sq as never, verbose: true }).map((m) => m.to).sort()
      expect(kingDests(sq).sort()).toEqual(moves)
    }
  })
})
