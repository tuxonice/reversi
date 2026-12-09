import { squareWeight } from './evaluate'
import type { Board, Move, Player } from './reversi'
import { applyMove, countDiscs, getLegalMoves, getOpponent, hasAnyLegalMove } from './reversi'

export type Evaluate = (board: Board, player: Player) => number

// Large enough that any real win or loss outweighs any heuristic score.
const GAME_OVER_SCALE = 10_000

/**
 * Returns every move that shares the best score after looking `depth` moves ahead.
 * Passes do not count towards the depth. Scores must be integers.
 */
export function findBestMoves(
  board: Board,
  player: Player,
  depth: number,
  evaluate: Evaluate,
): Move[] {
  let bestMoves: Move[] = []
  let bestScore = -Infinity

  for (const move of orderMoves(getLegalMoves(board, player))) {
    const next = applyMove(board, player, move).board
    // The window starts one below the best score so that ties are scored exactly.
    const score = -negamax(next, getOpponent(player), depth - 1, -Infinity, -(bestScore - 1), evaluate)

    if (score > bestScore) {
      bestScore = score
      bestMoves = [move]
    } else if (score === bestScore) {
      bestMoves.push(move)
    }
  }

  return bestMoves
}

/** Minimax with alpha-beta pruning, scored from the point of view of `player`. */
function negamax(
  board: Board,
  player: Player,
  depth: number,
  alpha: number,
  beta: number,
  evaluate: Evaluate,
): number {
  const moves = getLegalMoves(board, player)
  const opponent = getOpponent(player)

  if (moves.length === 0) {
    if (!hasAnyLegalMove(board, opponent)) return scoreFinishedGame(board, player)
    return -negamax(board, opponent, depth, -beta, -alpha, evaluate)
  }

  if (depth <= 0) return evaluate(board, player)

  let best = -Infinity

  for (const move of orderMoves(moves)) {
    const next = applyMove(board, player, move).board
    const score = -negamax(next, opponent, depth - 1, -beta, -alpha, evaluate)

    best = Math.max(best, score)
    alpha = Math.max(alpha, score)
    if (alpha >= beta) break
  }

  return best
}

function scoreFinishedGame(board: Board, player: Player): number {
  const discs = countDiscs(board)
  return (discs[player] - discs[getOpponent(player)]) * GAME_OVER_SCALE
}

// Trying the likely best moves first lets alpha-beta skip more of the tree.
function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => squareWeight(b) - squareWeight(a))
}
