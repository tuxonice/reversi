import type { Board, Move, Player } from './reversi'
import { getLegalMoves, getOpponent } from './reversi'

// Corners can never be flipped. Squares next to a corner tend to give it away.
const WEIGHTS = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [10, -2, -1, -1, -1, -1, -2, 10],
  [5, -2, -1, -1, -1, -1, -2, 5],
  [5, -2, -1, -1, -1, -1, -2, 5],
  [10, -2, -1, -1, -1, -1, -2, 10],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
]

const MOBILITY_WEIGHT = 5

export function squareWeight(move: Move): number {
  return WEIGHTS[move.row][move.col]
}

/** Value of the square weights held by `player`, minus those held by the opponent. */
export function evaluatePosition(board: Board, player: Player): number {
  let score = 0

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c]
      if (cell === null) continue

      // Once the nearest corner is taken, its neighbours are no longer a liability.
      const cornerTaken = board[r < 4 ? 0 : 7][c < 4 ? 0 : 7] !== null
      const weight = cornerTaken && WEIGHTS[r][c] < 0 ? 0 : WEIGHTS[r][c]

      score += cell === player ? weight : -weight
    }
  }

  return score
}

/** Square weights plus mobility: having more moves than the opponent is an advantage. */
export function evaluatePositionAndMobility(board: Board, player: Player): number {
  const mobility = getLegalMoves(board, player).length - getLegalMoves(board, getOpponent(player)).length
  return evaluatePosition(board, player) + MOBILITY_WEIGHT * mobility
}
