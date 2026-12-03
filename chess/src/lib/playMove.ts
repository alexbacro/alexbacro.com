import type { Chess, Move } from 'chess.js'
import { playSound } from './sound'
import { selectSound } from './soundSelect'

/** Play the sound for a move that has just been made on `game`. */
export function soundForMove(game: Chess, move: Move) {
  playSound(selectSound(move, { inCheck: game.inCheck(), gameOver: game.isGameOver() }))
}
