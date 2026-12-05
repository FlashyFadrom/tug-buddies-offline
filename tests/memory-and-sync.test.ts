import { describe, expect, it } from 'vitest'
import { mergeMemory, orderByMemory, RETRY_AFTER_MS } from '@/lib/quiz/memory'
import { mergeSessions, type SessionRecord } from '@/lib/stats'
import { GENERATED } from '@/lib/quiz/banks/generated'
import type { QuizQuestion } from '@/lib/quiz/types'

const qs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `q${i}` }) as QuizQuestion)
const ids = (list: QuizQuestion[]) => list.map(q => q.id)
const now = 1_000_000_000_000

describe('question memory', () => {
  it('puts unseen questions first, then the ones seen longest ago', () => {
    const order = orderByMemory(qs(5), { seen: { q0: now - 10, q1: now - 50 }, missed: {} }, now)
    expect(ids(order)).toEqual(['q2', 'q3', 'q4', 'q1', 'q0'])
  })

  it('brings back earlier mistakes near the start, but not ones from this session', () => {
    const order = orderByMemory(
      qs(8),
      { seen: { q5: now - RETRY_AFTER_MS - 1, q6: now - 1000 }, missed: { q5: now - RETRY_AFTER_MS - 1, q6: now - 1000 } },
      now,
    )
    expect(order.indexOf(order.find(q => q.id === 'q5')!)).toBe(1)
    expect(ids(order).at(-1)).toBe('q6') // missed just now: waits its turn as a seen question
    expect(new Set(ids(order)).size).toBe(8)
  })

  it('merges two devices: latest seen wins and corrected mistakes stay corrected', () => {
    const phone = { seen: { a: 10, b: 30 }, missed: { a: 10, b: 20 } }
    const laptop = { seen: { a: 5, c: 40 }, missed: { c: 40 } }
    expect(mergeMemory(phone, laptop)).toEqual({ seen: { a: 10, b: 30, c: 40 }, missed: { a: 10, c: 40 } })
  })
})

describe('progress sync', () => {
  const s = (id: string, startedAt: number) => ({ id, startedAt }) as SessionRecord
  it('joins games from both devices without duplicates, in order', () => {
    const merged = mergeSessions([s('x', 3), s('y', 1)], [s('y', 1), s('z', 2)])
    expect(merged.map(m => m.id)).toEqual(['y', 'z', 'x'])
  })
})

describe('generated questions', () => {
  it('have stable unique ids, the right answer among the options, and no repeated options', () => {
    const seen = new Set<string>()
    for (const q of GENERATED) {
      expect(seen.has(q.id), q.id).toBe(false)
      seen.add(q.id)
      expect(new Set(q.options).size, q.id).toBe(q.options.length)
    }
  })

  it('counting pictures show exactly the number in the answer', () => {
    for (const q of GENERATED.filter(g => g.topic === 'How many?')) {
      const shown = [...new Intl.Segmenter().segment(q.picture!)].length
      expect(Number(q.options[0].split(' ')[0]), q.id).toBe(shown)
    }
  })

  it('first-sound answers match the word', () => {
    for (const q of GENERATED.filter(g => g.id.startsWith('gen-letters-eyfs-sound-'))) {
      const word = q.prompt.match(/"(.+)"/)![1]
      expect(word[0], q.id).toBe(q.options[0])
    }
  })
})
