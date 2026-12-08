import { afterEach, describe, expect, it, vi } from 'vitest'

import { chooseBotMove } from './bot'
import type { Difficulty } from './bot'
import {
  applyMove,
  countDiscs,
  createInitialBoard,
  getLegalMoves,
  getOpponent,
  hasAnyLegalMove,
} from './reversi'
import type { Board, Cell, Player } from './reversi'

function emptyBoard(): Board {
  return Array.from({ length: 8 }, () => Array<Cell>(8).fill(null))
}

describe('chooseBotMove (easy)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns null when the player has no legal moves', () => {
    expect(chooseBotMove(emptyBoard(), 'white')).toBeNull()
  })

  it('picks the move that flips the most discs', () => {
    const board = emptyBoard()
    // White at (0,3) would flip 2 discs; white at (5,5) would flip only 1.
    board[0][0] = 'white'
    board[0][1] = 'black'
    board[0][2] = 'black'
    board[3][5] = 'white'
    board[4][5] = 'black'

    expect(getLegalMoves(board, 'white')).toHaveLength(2)

    for (const r of [0, 0.5, 0.99]) {
      vi.spyOn(Math, 'random').mockReturnValue(r)
      expect(chooseBotMove(board, 'white')).toEqual({ row: 0, col: 3 })
      vi.restoreAllMocks()
    }
  })

  it('chooses among tied best moves using randomness', () => {
    const board = createInitialBoard()
    const legal = getLegalMoves(board, 'black')
    expect(legal).toHaveLength(4)

    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(chooseBotMove(board, 'black')).toEqual(legal[0])

    vi.spyOn(Math, 'random').mockReturnValue(0.99)
    expect(chooseBotMove(board, 'black')).toEqual(legal[3])
  })

  it('does not mutate the input board', () => {
    const board = createInitialBoard()
    const before = JSON.stringify(board)
    chooseBotMove(board, 'black')
    expect(JSON.stringify(board)).toBe(before)
  })

  it('always returns a legal move across a full bot-vs-bot game', () => {
    let board = createInitialBoard()
    let player: 'black' | 'white' = 'black'
    let passes = 0

    while (passes < 2) {
      const move = chooseBotMove(board, player)
      if (!move) {
        passes++
      } else {
        passes = 0
        const legal = getLegalMoves(board, player)
        expect(legal).toContainEqual(move)
        board = applyMove(board, player, move).board
      }
      player = player === 'black' ? 'white' : 'black'
    }
  })

  it('falls back to easy for an unknown difficulty', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const board = createInitialBoard()
    const move = chooseBotMove(board, 'black', 'unknown' as never)
    expect(move).toEqual(chooseBotMove(board, 'black', 'easy'))
  })
})

describe.each<Difficulty>(['medium', 'hard'])('chooseBotMove (%s)', (difficulty) => {
  it('returns null when the player has no legal moves', () => {
    expect(chooseBotMove(emptyBoard(), 'white', difficulty)).toBeNull()
  })

  it('takes a corner even when another move flips more discs', () => {
    // A mid-game position: white can take (0,0) for 1 disc, or flip more elsewhere.
    const rows = [
      '.BW.....',
      '........',
      '..WWBW..',
      '.WBBB...',
      '..BWBB..',
      '..WBWW..',
      '........',
      '........',
    ]
    const board: Board = rows.map((row) =>
      [...row].map((cell) => (cell === 'B' ? 'black' : cell === 'W' ? 'white' : null)),
    )

    const greedy = chooseBotMove(board, 'white', 'easy')!
    expect(greedy).not.toEqual({ row: 0, col: 0 })
    expect(applyMove(board, 'white', greedy).flipped.length).toBeGreaterThan(1)

    expect(chooseBotMove(board, 'white', difficulty)).toEqual({ row: 0, col: 0 })
  })

  it('does not mutate the input board', () => {
    const board = createInitialBoard()
    const before = JSON.stringify(board)
    chooseBotMove(board, 'black', difficulty)
    expect(JSON.stringify(board)).toBe(before)
  })
})

describe('difficulty levels', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  function seedRandom(seed: number) {
    let state = seed
    vi.spyOn(Math, 'random').mockImplementation(() => {
      state = (state * 16807) % 2147483647
      return state / 2147483647
    })
  }

  /** Plays a full game and returns the final disc difference for `stronger`. */
  function playGame(stronger: Difficulty, weaker: Difficulty, strongerColor: Player): number {
    let board = createInitialBoard()
    let player: Player = 'black'
    let ply = 0

    while (hasAnyLegalMove(board, 'black') || hasAnyLegalMove(board, 'white')) {
      const legal = getLegalMoves(board, player)
      if (legal.length > 0) {
        // A few random opening moves make each seeded game different.
        const move =
          ply < 4
            ? legal[Math.floor(Math.random() * legal.length)]
            : chooseBotMove(board, player, player === strongerColor ? stronger : weaker)!
        expect(legal).toContainEqual(move)
        board = applyMove(board, player, move).board
        ply++
      }
      player = getOpponent(player)
    }

    const discs = countDiscs(board)
    return discs[strongerColor] - discs[getOpponent(strongerColor)]
  }

  /** Best final disc difference for `player`, found by trying every line. */
  function solve(board: Board, player: Player): number {
    const legal = getLegalMoves(board, player)
    const opponent = getOpponent(player)

    if (legal.length === 0) {
      if (hasAnyLegalMove(board, opponent)) return -solve(board, opponent)
      const discs = countDiscs(board)
      return discs[player] - discs[opponent]
    }

    return Math.max(...legal.map((m) => -solve(applyMove(board, player, m).board, opponent)))
  }

  it('hard plays the endgame perfectly', () => {
    let checked = 0

    for (let seed = 1; checked < 10; seed++) {
      seedRandom(seed)
      let board = createInitialBoard()
      let player: Player = 'black'

      // Play random moves until 7 squares are empty.
      while (countDiscs(board).black + countDiscs(board).white < 57) {
        if (!hasAnyLegalMove(board, player)) player = getOpponent(player)
        const legal = getLegalMoves(board, player)
        if (legal.length === 0) break
        board = applyMove(board, player, legal[Math.floor(Math.random() * legal.length)]).board
        player = getOpponent(player)
      }
      if (!hasAnyLegalMove(board, player)) continue

      const move = chooseBotMove(board, player, 'hard')!
      const after = applyMove(board, player, move).board
      expect(-solve(after, getOpponent(player))).toBe(solve(board, player))
      checked++
    }
  })

  it.each<[Difficulty, Difficulty]>([
    ['medium', 'easy'],
    ['hard', 'medium'],
  ])(
    '%s beats %s more often than not',
    (stronger, weaker) => {
      let wins = 0
      for (const seed of [11, 23, 37]) {
        for (const color of ['black', 'white'] as const) {
          seedRandom(seed)
          if (playGame(stronger, weaker, color) > 0) wins++
        }
      }
      expect(wins).toBeGreaterThan(3)
    },
    60_000,
  )
})
