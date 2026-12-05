import { describe, expect, it } from 'vitest'
import { loadDictionary } from '@/lib/word/engine'
import { isValidAnswer, lengthFor, pickScrambleWord, roboSolveTime, scrambleLetters } from '@/lib/word/scramble'
import { generateQuestion, simulateAIAnswer } from '@/lib/game/maths-engine'
import type { Difficulty, MathsType } from '@/lib/game/types'

describe('Word Scramble rules', async () => {
  const dict = await loadDictionary()

  it('jumbles letters without spelling the word', () => {
    for (const len of [3, 4, 5, 6] as const) {
      for (let i = 0; i < 50; i++) {
        const w = pickScrambleWord(dict, len, 'easy', new Set())
        const letters = scrambleLetters(w, dict)
        expect(letters.join('')).not.toBe(w)
        expect([...letters].sort().join('')).toBe([...w].sort().join(''))
      }
    }
  })

  it('accepts other real anagrams but not nonsense', () => {
    expect(isValidAnswer('stop', 'stop', dict)).toBe(true)
    expect(isValidAnswer('pots', 'stop', dict)).toBe(true)
    expect(isValidAnswer('spto', 'stop', dict)).toBe(false)
    expect(isValidAnswer('stops', 'stop', dict)).toBe(false)
  })

  it('grows words as the player solves them', () => {
    expect(lengthFor('grow', 0)).toBe(3)
    expect(lengthFor('grow', 2)).toBe(4)
    expect(lengthFor('grow', 99)).toBe(6)
    expect(lengthFor(5, 10)).toBe(5)
  })

  it('makes Robo faster on harder levels', () => {
    const avg = (d: Difficulty) => Array.from({ length: 200 }, () => roboSolveTime(4, d)).reduce((a, b) => a + b) / 200
    expect(avg('easy')).toBeGreaterThan(avg('medium'))
    expect(avg('medium')).toBeGreaterThan(avg('hard'))
  })
})

describe('Maths questions', () => {
  const types: MathsType[] = ['addition', 'subtraction', 'multiplication', 'division', 'mixed']
  const levels: Difficulty[] = ['easy', 'medium', 'hard']

  it('always includes the right answer once among four options', () => {
    for (const t of types)
      for (const l of levels)
        for (let i = 0; i < 100; i++) {
          const q = generateQuestion(t, l)
          expect(q.options).toHaveLength(4)
          expect(q.options.filter(o => o === q.correctAnswer)).toHaveLength(1)
          expect(new Set(q.options).size).toBe(4)
        }
  })

  it('computes the right answer, with no negatives or fractions', () => {
    for (let i = 0; i < 500; i++) {
      const q = generateQuestion('mixed', 'hard')
      const expr = q.expression.replace('×', '*').replace('÷', '/')
      // eslint-disable-next-line no-new-func
      const value = Function(`return ${expr}`)() as number
      expect(value).toBe(q.correctAnswer)
      expect(Number.isInteger(q.correctAnswer)).toBe(true)
      expect(q.correctAnswer).toBeGreaterThanOrEqual(0)
    }
  })

  it('computer answers come from the options', () => {
    const q = generateQuestion('addition', 'easy')
    for (let i = 0; i < 50; i++) expect(q.options).toContain(simulateAIAnswer(q, 'medium').answer)
  })
})
