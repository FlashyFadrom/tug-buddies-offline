import { describe, expect, it } from 'vitest'
import { UK_QUESTIONS } from '@/lib/quiz/banks'
import { SUBJECTS } from '@/lib/quiz/types'
import { buildQueue, decideRobo, serve } from '@/lib/quiz/engine'
import { FLAG_CODES } from '@/components/quiz/flag-codes'

describe('Quiz question bank', () => {
  it('has unique, stable ids', () => {
    const ids = UK_QUESTIONS.map(q => q.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('every question has distinct answers and a known flag', () => {
    for (const q of UK_QUESTIONS) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(2)
      expect(new Set(q.options.map(o => o.toLowerCase())).size, q.id).toBe(q.options.length)
      if (q.picture?.startsWith('flag:')) expect(FLAG_CODES, q.id).toContain(q.picture.slice(5))
      if (q.band === 'eyfs') expect(q.options.length, q.id).toBeLessThanOrEqual(3)
    }
  })

  it('has no repeated questions within a subject and age band', () => {
    const seen = new Set<string>()
    for (const q of UK_QUESTIONS) {
      const key = `${q.subject}|${q.band}|${q.prompt}|${q.picture ?? ''}`
      expect(seen.has(key), q.id).toBe(false)
      seen.add(key)
    }
  })

  it('offers enough questions for every subject and age band shown in the menu', () => {
    for (const s of SUBJECTS) for (const b of s.bands) expect(buildQueue(UK_QUESTIONS, s.id, b).length, `${s.id}/${b}`).toBeGreaterThanOrEqual(20)
  })

  it('shuffles answers but keeps the right one', () => {
    for (const q of UK_QUESTIONS.slice(0, 200)) {
      const served = serve(q)
      expect(served.options.sort()).toEqual([...q.options].sort())
      expect(served.correct).toBe(q.options[0])
    }
  })

  it('Robo races slower for younger children', () => {
    const q = serve(UK_QUESTIONS[0])
    const avg = (band: 'eyfs' | 'ks1' | 'ks2') =>
      Array.from({ length: 200 }, () => decideRobo(q, band, 'medium').delayMs).reduce((a, b) => a + b) / 200
    expect(avg('eyfs')).toBeGreaterThan(avg('ks1'))
    expect(avg('ks1')).toBeGreaterThan(avg('ks2'))
  })
})
