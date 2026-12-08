import type { Difficulty } from './engine/bot'

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}

const STORAGE_KEY = 'reversi.difficulty'

export function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && Object.hasOwn(DIFFICULTY_LABELS, value)
}

// Reading `localStorage` can throw, for example when the browser blocks site data.
export function loadDifficulty(): Difficulty {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return isDifficulty(stored) ? stored : 'easy'
  } catch {
    return 'easy'
  }
}

export function saveDifficulty(difficulty: Difficulty): void {
  try {
    localStorage.setItem(STORAGE_KEY, difficulty)
  } catch {
    // The choice still applies until the page is closed.
  }
}
