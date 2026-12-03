import { Chess, type Move, type Square } from 'chess.js'

export type Color = 'w' | 'b'
/** Piece code like 'wK', 'bP'. */
export type PieceCode = `${Color}${'K' | 'Q' | 'R' | 'B' | 'N' | 'P'}`
export type Pieces = Map<string, PieceCode>
export type Dests = Map<string, string[]>

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const SQUARES: string[] = []
for (let r = 8; r >= 1; r--) for (const f of FILES) SQUARES.push(`${f}${r}`)

/** Column/row (0..7, top-left origin) of a square for the given orientation. */
export function squareToCoords(sq: string, orientation: Color): [number, number] {
  const f = sq.charCodeAt(0) - 97
  const r = Number(sq[1]) - 1
  return orientation === 'w' ? [f, 7 - r] : [7 - f, r]
}

export function coordsToSquare(col: number, row: number, orientation: Color): string | null {
  if (col < 0 || col > 7 || row < 0 || row > 7) return null
  const f = orientation === 'w' ? col : 7 - col
  const r = orientation === 'w' ? 7 - row : row
  return `${FILES[f]}${r + 1}`
}

/** Square under a point given in board-local pixels. */
export function squareAtPoint(x: number, y: number, boardSize: number, orientation: Color): string | null {
  const sq = boardSize / 8
  return coordsToSquare(Math.floor(x / sq), Math.floor(y / sq), orientation)
}

export function isLightSquare(sq: string): boolean {
  const f = sq.charCodeAt(0) - 97
  const r = Number(sq[1]) - 1
  return (f + r) % 2 === 1
}

export function piecesFromGame(game: Chess): Pieces {
  const out: Pieces = new Map()
  for (const row of game.board()) {
    for (const p of row) {
      if (p) out.set(p.square, `${p.color}${p.type.toUpperCase()}` as PieceCode)
    }
  }
  return out
}

export function piecesFromFen(fen: string): Pieces {
  return piecesFromGame(new Chess(fen))
}

export function legalDests(game: Chess): Dests {
  const dests: Dests = new Map()
  for (const m of game.moves({ verbose: true })) {
    const list = dests.get(m.from)
    if (list) {
      if (!list.includes(m.to)) list.push(m.to)
    } else dests.set(m.from, [m.to])
  }
  return dests
}

/** Square of the side-to-move's king when in check. */
export function checkSquare(game: Chess): string | undefined {
  if (!game.inCheck()) return undefined
  const turn = game.turn()
  for (const row of game.board()) for (const p of row) if (p && p.type === 'k' && p.color === turn) return p.square
  return undefined
}

/** Does moving the piece on `from` to `to` need a promotion choice? */
export function needsPromotion(pieces: Pieces, from: string, to: string): boolean {
  const p = pieces.get(from)
  if (!p || p[1] !== 'P') return false
  return (p[0] === 'w' && to[1] === '8') || (p[0] === 'b' && to[1] === '1')
}

/** Try a move; returns the chess.js Move or null if illegal (chess.js 1.x throws). */
export function tryMove(game: Chess, from: string, to: string, promotion?: string): Move | null {
  try {
    return game.move({ from: from as Square, to: to as Square, promotion })
  } catch {
    return null
  }
}

export function trySan(game: Chess, san: string): Move | null {
  try {
    return game.move(san)
  } catch {
    return null
  }
}

/** Game-over description, or null. */
export function gameResult(game: Chess): string | null {
  if (game.isCheckmate()) return `Checkmate. ${game.turn() === 'w' ? 'Black' : 'White'} wins.`
  if (game.isStalemate()) return 'Stalemate. Draw.'
  if (game.isInsufficientMaterial()) return 'Draw by insufficient material.'
  if (game.isThreefoldRepetition()) return 'Draw by threefold repetition.'
  if (game.isDraw()) return 'Draw by the 50-move rule.'
  return null
}

/** Squares a lone king can step to: the (up to 8) neighbours on the board. */
export function kingDests(sq: string): string[] {
  const f = sq.charCodeAt(0) - 97
  const r = Number(sq[1]) - 1
  const out: string[] = []
  for (let df = -1; df <= 1; df++)
    for (let dr = -1; dr <= 1; dr++) {
      if (!df && !dr) continue
      const nf = f + df
      const nr = r + dr
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) out.push(`${FILES[nf]}${nr + 1}`)
    }
  return out
}
