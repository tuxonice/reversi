import { evaluatePosition, evaluatePositionAndMobility } from './evaluate'
import type { Board, Move, Player } from './reversi'
import { applyMove, countDiscs, getLegalMoves } from './reversi'
import { findBestMoves } from './search'

export type Difficulty = 'easy' | 'medium' | 'hard'

const MEDIUM_DEPTH = 2
const HARD_DEPTH = 5
// With this many empty squares or fewer, Hard searches to the end of the game.
const HARD_ENDGAME_EMPTIES = 10

export function chooseBotMove(board: Board, player: Player, difficulty: Difficulty = 'easy'): Move | null {
  const legal = getLegalMoves(board, player)
  if (legal.length === 0) return null

  switch (difficulty) {
    case 'medium':
      return pickRandom(findBestMoves(board, player, MEDIUM_DEPTH, evaluatePosition))
    case 'hard':
      return pickRandom(findHardMoves(board, player))
    case 'easy':
    default:
      return pickRandom(findGreedyMoves(board, player, legal))
  }
}

function findHardMoves(board: Board, player: Player): Move[] {
  const { black, white } = countDiscs(board)
  const empties = 64 - black - white
  const depth = empties <= HARD_ENDGAME_EMPTIES ? empties : HARD_DEPTH

  return findBestMoves(board, player, depth, evaluatePositionAndMobility)
}

function findGreedyMoves(board: Board, player: Player, legal: Move[]): Move[] {
  let bestMoves: Move[] = []
  let bestScore = -1

  for (const m of legal) {
    const result = applyMove(board, player, m)
    const score = result.flipped.length

    if (score > bestScore) {
      bestScore = score
      bestMoves = [m]
    } else if (score === bestScore) {
      bestMoves.push(m)
    }
  }

  return bestMoves
}

function pickRandom(moves: Move[]): Move {
  return moves[Math.floor(Math.random() * moves.length)]
}
