import { describe, expect, it } from 'vitest'
import { GROWN_UP_QUESTIONS, GROWN_UP_SECTIONS } from '@/lib/quiz/banks/grown-ups'

describe('grown-up questions', () => {
  it('has about 1,000 questions across the 10 sections', () => {
    expect(GROWN_UP_QUESTIONS.length).toBeGreaterThanOrEqual(1000)
    for (const s of GROWN_UP_SECTIONS) {
      expect(GROWN_UP_QUESTIONS.filter(q => q.subject === s.id).length, s.id).toBeGreaterThanOrEqual(90)
    }
  })

  it('every question has four different options and a unique id', () => {
    const ids = new Set<string>()
    for (const q of GROWN_UP_QUESTIONS) {
      expect(q.options, q.id).toHaveLength(4)
      expect(new Set(q.options.map(o => o.toLowerCase())).size, q.id).toBe(4)
      expect(ids.has(q.id), q.id).toBe(false)
      ids.add(q.id)
    }
  })

  it('has no repeated questions and no drafting notes left in', () => {
    const seen = new Map<string, string>()
    for (const q of GROWN_UP_QUESTIONS) {
      const key = `${q.prompt.toLowerCase()}|${q.picture ?? ''}`
      expect(seen.get(key), `${q.id} repeats ${seen.get(key)}`).toBeUndefined()
      seen.set(key, q.id)
      expect(`${q.prompt} ${q.options.join(' ')} ${q.fact ?? ''}`, q.id).not.toMatch(/\bwait\b|actually:|trick question|\(trick\)|TODO/i)
    }
  })

  it('the correct answer is not given away in the question', () => {
    // Checked by hand: the answer appears only as one of two named choices, or by coincidence.
    const ok = new Set(['adult-science-024', 'adult-science-025', 'adult-science-086'])
    for (const q of GROWN_UP_QUESTIONS) {
      if (ok.has(q.id)) continue
      const answer = q.options[0].toLowerCase()
      if (answer.length < 5) continue
      expect(q.prompt.toLowerCase().includes(answer), q.id).toBe(false)
    }
  })
})
