import { useEffect, useEffectEvent, useState } from 'react'
import './App.css'

import type { Move, Player } from './engine/reversi'
import {
  applyMove,
  computeGameResult,
  countDiscs,
  createInitialBoard,
  getLegalMoves,
  getOpponent,
  hasAnyLegalMove,
} from './engine/reversi'
import { chooseBotMove } from './engine/bot'
import { DIFFICULTY_LABELS, isDifficulty, loadDifficulty, saveDifficulty } from './difficulty'

function App() {
  const [board, setBoard] = useState(createInitialBoard)
  const [currentPlayer, setCurrentPlayer] = useState<Player>('black')
  const [status, setStatus] = useState<'playing' | 'finished'>('playing')
  const [message, setMessage] = useState<React.ReactNode>('')
  const [difficulty, setDifficulty] = useState(loadDifficulty)

  const botPlayer: Player = 'white'
  const botThinkMs = 900

  const legalMoves = status === 'playing' ? getLegalMoves(board, currentPlayer) : []
  const legalKey = new Set(legalMoves.map((m) => `${m.row},${m.col}`))
  const score = countDiscs(board)
  const botThinking = status === 'playing' && currentPlayer === botPlayer

  function resetGame() {
    setBoard(createInitialBoard())
    setCurrentPlayer('black')
    setStatus('playing')
    setMessage('')
  }

  function onDifficultyChange(value: string) {
    if (!isDifficulty(value)) return
    setDifficulty(value)
    saveDifficulty(value)
  }

  function advanceTurn(nextBoard: typeof board, nextPlayer: Player) {
    if (!hasAnyLegalMove(nextBoard, nextPlayer)) {
      const other = getOpponent(nextPlayer)
      if (!hasAnyLegalMove(nextBoard, other)) {
        const result = computeGameResult(nextBoard)
        setStatus('finished')
        setMessage(
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <strong style={{ color: '#ffd700' }}>Game over. Winner:</strong>
            {result.winner !== 'draw' ? (
              <span className={`disc ${result.winner}`} style={{ width: 24, height: 24 }}>
                <span className="disc-face disc-face-black" />
                <span className="disc-face disc-face-white" />
              </span>
            ) : (
              <strong style={{ color: '#ffd700' }}>Draw</strong>
            )}
          </div>
        )
        return
      }

      setCurrentPlayer(other)
      setMessage(`${nextPlayer} has no legal moves. Turn passes to ${other}.`)
      return
    }

    setCurrentPlayer(nextPlayer)
    setMessage('')
  }

  const playBotTurn = useEffectEvent(() => {
    const botMove = chooseBotMove(board, botPlayer, difficulty)
    if (!botMove) return

    const { board: next } = applyMove(board, botPlayer, botMove)
    setBoard(next)
    advanceTurn(next, getOpponent(botPlayer))
  })

  // `board` is a dependency so the bot moves again when its opponent has to pass.
  // The cleanup cancels a pending move on reset or unmount.
  useEffect(() => {
    if (!botThinking) return

    const timeout = window.setTimeout(() => playBotTurn(), botThinkMs)
    return () => window.clearTimeout(timeout)
  }, [board, botThinking])

  function onCellClick(row: number, col: number) {
    if (status !== 'playing') return
    if (botThinking) return

    const move: Move = { row, col }
    try {
      const { board: next } = applyMove(board, currentPlayer, move)
      setBoard(next)
      advanceTurn(next, getOpponent(currentPlayer))
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Illegal move')
    }
  }

  return (
    <>
      <h1>Reversi</h1>
      <div className="card" style={{ display: 'grid', gap: 12, justifyItems: 'center' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: 400 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            Turn:
            {status === 'playing' ? (
              <span className={`disc ${currentPlayer}`} style={{ width: 24, height: 24 }}>
                <span className="disc-face disc-face-black" />
                <span className="disc-face disc-face-white" />
              </span>
            ) : (
              '—'
            )}
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="disc black" style={{ width: 40, height: 40 }}>
                <span className="disc-face disc-face-black" />
                <span className="disc-face disc-face-white" />
              </span>
              <span style={{ position: 'absolute', color: 'white', fontWeight: 'bold', fontSize: '14px' }}>
                {score.black}
              </span>
            </div>
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="disc white" style={{ width: 40, height: 40 }}>
                <span className="disc-face disc-face-black" />
                <span className="disc-face disc-face-white" />
              </span>
              <span style={{ position: 'absolute', color: 'black', fontWeight: 'bold', fontSize: '14px' }}>
                {score.white}
              </span>
            </div>
          </div>
          <button onClick={resetGame}>Reset</button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          Difficulty
          <select
            name="difficulty"
            value={difficulty}
            onChange={(e) => onDifficultyChange(e.target.value)}
            style={{ font: 'inherit', padding: '4px 8px', borderRadius: 8 }}
          >
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 44px)',
            gridTemplateRows: 'repeat(8, 44px)',
            gap: 6,
            padding: 12,
            borderRadius: 12,
            background: '#0b5d1e',
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isLegal = legalKey.has(`${r},${c}`)
              const isEmpty = cell === null
              const disabled = status !== 'playing' || botThinking || !isLegal
              return (
                <button
                  key={`${r},${c}`}
                  onClick={() => onCellClick(r, c)}
                  disabled={disabled}
                  aria-label={`cell ${r},${c}`}
                  style={{
                    width: 44,
                    height: 44,
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 10,
                    border: '1px solid rgba(0,0,0,0.4)',
                    background: 'rgba(255,255,255,0.08)',
                    position: 'relative',
                    opacity: disabled && isEmpty ? 0.55 : 1,
                    outline: isLegal ? '2px solid rgba(255, 255, 0, 0.45)' : undefined,
                  }}
                >
                  {cell && (
                    <span className={`disc ${cell}`}>
                      <span className="disc-face disc-face-black" />
                      <span className="disc-face disc-face-white" />
                    </span>
                  )}
                </button>
              )
            }),
          )}
        </div>

        <div style={{ minHeight: 24 }}>
          {message}
          {botThinking && <div>Bot is thinking...</div>}
        </div>
      </div>
    </>
  )
}

export default App
