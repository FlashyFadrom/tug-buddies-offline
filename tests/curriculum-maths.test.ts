import { describe, expect, it } from 'vitest'
import { generateCurriculumQuestion, SUPPORTED_TOPICS_BY_YEAR } from '../lib/game/curriculum-maths-engine'
import { objectivesForYear, PRIMARY_MATHS_OBJECTIVES } from '../lib/game/primary-curriculum'
import type { PrimaryYear } from '../lib/game/primary-curriculum'

const years: PrimaryYear[] = [1, 2, 3, 4, 5, 6]
describe('curriculum maths bank', () => {
  it('has unique, year-associated learning objective ids', () => {
    const ids = PRIMARY_MATHS_OBJECTIVES.map(o => o.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const year of years) expect(objectivesForYear(year).length).toBeGreaterThan(0)
  })
  it('provides valid four-option questions for every supported year/topic', () => {
    for (const year of years) {
      for (const topic of SUPPORTED_TOPICS_BY_YEAR[year]) {
        for (let sample = 0; sample < 20; sample++) {
          let seed = (sample + 1) / 23
          const rng = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
          const q = generateCurriculumQuestion(year, topic, rng)
          expect(q.year).toBe(year)
          expect(q.topic).toBe(topic)
          expect(q.objectiveId).toBeTruthy()
          expect(q.correctAnswer).toBeGreaterThanOrEqual(0)
          expect(Number.isInteger(q.correctAnswer)).toBe(true)
          expect(q.options).toHaveLength(4)
          expect(new Set(q.options).size).toBe(4)
          expect(q.options).toContain(q.correctAnswer)
          expect(q.explanation.length).toBeGreaterThan(8)
        }
      }
    }
  })
  it('blocks later-primary topics for younger children', () => {
    expect(() => generateCurriculumQuestion(2, 'algebra')).toThrow('topic_not_available_for_year')
    expect(() => generateCurriculumQuestion(4, 'percentages')).toThrow('topic_not_available_for_year')
    expect(() => generateCurriculumQuestion(3, 'ratio')).toThrow('topic_not_available_for_year')
  })
})
