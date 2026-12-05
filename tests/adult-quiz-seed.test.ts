import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GROWN_UP_QUESTIONS } from '@/lib/quiz/banks/grown-ups'

// Friend-game questions are served from Supabase rather than the browser.
// The deployment seed must exactly match the React gameplay question bank.
const seed = [
  ...JSON.parse(readFileSync('public/seed/quiz-adult-a.json', 'utf8')),
  ...JSON.parse(readFileSync('public/seed/quiz-adult-b.json', 'utf8')),
] as typeof GROWN_UP_QUESTIONS

describe('12+ question seed parity', () => {
  it('contains exactly the 12+ questions available for solo play', () => {
    expect(seed).toHaveLength(GROWN_UP_QUESTIONS.length)
    expect(new Set(seed.map(q => q.id)).size).toBe(seed.length)
    expect(seed.map(q => q.id).sort()).toEqual(GROWN_UP_QUESTIONS.map(q => q.id).sort())
  })
  it('preserves the correct options, prompts, flags and facts', () => {
    const byId = new Map(seed.map(q => [q.id, q]))
    for (const source of GROWN_UP_QUESTIONS) {
      const target = byId.get(source.id)
      expect(target?.subject, source.id).toBe(source.subject)
      expect(target?.band, source.id).toBe('adult')
      expect(target?.prompt, source.id).toBe(source.prompt)
      expect(target?.options, source.id).toEqual(source.options)
      expect(target?.fact ?? null, source.id).toBe(source.fact ?? null)
      expect(target?.picture ?? null, source.id).toBe(source.picture ?? null)
      expect(target?.country, source.id).toBe(source.country)
    }
  })
})
