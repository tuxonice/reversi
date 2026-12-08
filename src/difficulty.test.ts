import { afterEach, describe, expect, it, vi } from 'vitest'

import { loadDifficulty, saveDifficulty } from './difficulty'

function stubStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial))
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
  })
}

describe('difficulty preference', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaults to easy when nothing is stored', () => {
    stubStorage()
    expect(loadDifficulty()).toBe('easy')
  })

  it('remembers the saved choice', () => {
    stubStorage()
    saveDifficulty('hard')
    expect(loadDifficulty()).toBe('hard')
  })

  it.each(['impossible', 'toString', ''])('ignores the invalid stored value "%s"', (value) => {
    stubStorage({ 'reversi.difficulty': value })
    expect(loadDifficulty()).toBe('easy')
  })

  it('does not throw when storage is blocked', () => {
    const blocked = () => {
      throw new Error('SecurityError')
    }
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked })

    expect(loadDifficulty()).toBe('easy')
    expect(() => saveDifficulty('medium')).not.toThrow()
  })
})
