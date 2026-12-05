import { describe, expect, it } from 'vitest'
import { checkMove, decideAIMove, loadDictionary, lookupMeanings, pickStartWord, possibleMoves } from '@/lib/word/engine'

describe('Word Tug rules', async () => {
  const dict = await loadDictionary()
  const d4 = dict[4]

  it('accepts a real word that changes exactly one letter', () => {
    expect(checkMove('walk', 'wall', new Set(['walk']), d4)).toEqual({ ok: true })
    expect(checkMove('walk', 'WALL', new Set(['walk']), d4)).toEqual({ ok: true })
  })

  it('rejects unchanged words and words with two changes', () => {
    expect(checkMove('walk', 'walk', new Set(), d4)).toEqual({ ok: false, reason: 'unchanged' })
    expect(checkMove('walk', 'tall', new Set(), d4)).toEqual({ ok: false, reason: 'unchanged' })
  })

  it('rejects made-up and repeated words', () => {
    expect(checkMove('walk', 'walx', new Set(), d4)).toEqual({ ok: false, reason: 'not-a-word' })
    expect(checkMove('wall', 'walk', new Set(['walk']), d4)).toEqual({ ok: false, reason: 'used' })
  })

  it('keeps words without a real meaning and insults out of the dictionary', () => {
    expect(dict[3].words.has('hes')).toBe(false)
    expect(dict[3].words.has('yob')).toBe(false)
    expect(dict[4].words.has('dork')).toBe(false)
    for (const w of ['wog', 'yid', 'gyp', 'squaw', 'nonce', 'turd']) expect(dict[w.length as 3 | 4 | 5].words.has(w), w).toBe(false)
  })

  it('always starts on a word with everyday moves', () => {
    for (const len of [3, 4, 5] as const) {
      for (let i = 0; i < 100; i++) {
        const s = pickStartWord(dict[len])
        expect(s).toHaveLength(len)
        expect(possibleMoves(s, new Set([s]), dict[len], 1).length).toBeGreaterThan(0)
      }
    }
  })

  it('computer only plays valid words, within the turn time', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (let i = 0; i < 50; i++) {
        const s = pickStartWord(d4)
        const used = new Set([s])
        const move = decideAIMove(s, used, d4, difficulty, 10)
        expect(move.delayMs).toBeLessThanOrEqual(8500)
        if (move.word) expect(checkMove(s, move.word, used, d4)).toEqual({ ok: true })
      }
    }
  })

  it('has a meaning for every playable word', async () => {
    const sample = [...d4.words].slice(0, 300)
    const meanings = await lookupMeanings(sample)
    expect(Object.keys(meanings)).toHaveLength(sample.length)
  })
})
