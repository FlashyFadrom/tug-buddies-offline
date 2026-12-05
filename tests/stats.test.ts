import { beforeEach, describe, expect, it } from 'vitest'
import { getPlayer, recordSession, subjectBreakdown, summarise, wordsLearned, wordsToPractise, type SessionRecord } from '@/lib/stats'

// Minimal browser storage for the tests.
beforeEach(() => {
  const store = new Map<string, string>()
  ;(globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    },
  }
})

const session = (overrides: Partial<SessionRecord> = {}): Omit<SessionRecord, 'id'> => ({
  game: 'word-tug',
  settings: '4 letters · Easy',
  startedAt: 1_000,
  endedAt: 61_000,
  result: 'win',
  answers: [
    { item: 'wall', correct: true, ms: 2000 },
    { item: 'tall', correct: true, ms: 1000 },
    { item: 'xx', correct: false, ms: 5000, answer: 'talk' },
  ],
  ...overrides,
})

describe('Progress tracking', () => {
  it('summarises accuracy, average time, fastest answer and streaks', () => {
    const s = summarise([{ id: '1', ...session() }])
    expect(s.answered).toBe(3)
    expect(s.correct).toBe(2)
    expect(s.averageMs).toBe(1500)
    expect(s.fastestMs).toBe(1000)
    expect(s.fastestItem).toBe('tall')
    expect(s.bestStreak).toBe(2)
    expect(s.totalPlayMs).toBe(60_000)
  })

  it('saves games per child and reports new personal bests', () => {
    expect(recordSession({ name: 'Ada', avatar: '🦊' }, session()).newFastest).toBe(false) // first game: nothing to beat
    const bests = recordSession(
      { name: 'ada', avatar: '🦊' },
      session({ answers: [{ item: 'cat', correct: true, ms: 500 }, { item: 'cot', correct: true, ms: 600 }, { item: 'dot', correct: true, ms: 700 }] }),
    )
    expect(bests.newFastest).toBe(true)
    expect(bests.newBestStreak).toBe(true)
    expect(getPlayer('ADA')?.sessions).toHaveLength(2)
  })

  it('lists words learned and words to practise', () => {
    const sessions = [{ id: '1', ...session() }]
    expect(wordsLearned(sessions)).toEqual(['tall', 'wall'])
    expect(wordsToPractise(sessions)).toEqual(['talk'])
  })

  it('breaks quiz accuracy down by subject', () => {
    const rows = subjectBreakdown([
      { id: '1', ...session({ game: 'quiz', subject: 'History' }) },
      { id: '2', ...session({ game: 'quiz', subject: 'Geography', answers: [{ item: 'q', correct: true, ms: 1 }] }) },
    ])
    expect(rows.map(r => r.subject)).toEqual(['Geography', 'History'])
    expect(rows[1].accuracy).toBeCloseTo(2 / 3)
  })
})

import { firstNameOnly } from '@/lib/game/types'

describe('first names', () => {
  it('keeps just the first name, so surnames are never shown to friends', () => {
    expect(firstNameOnly('john smith')).toEqual({ name: 'John', trimmed: true })
    expect(firstNameOnly('  Pooja ')).toEqual({ name: 'Pooja', trimmed: false })
    expect(firstNameOnly('MathMaster')).toEqual({ name: 'MathMaster', trimmed: false })
    expect(firstNameOnly('   ')).toEqual({ name: '', trimmed: false })
  })
})
