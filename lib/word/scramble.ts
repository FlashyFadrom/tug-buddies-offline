// Rules for Word Scramble: rebuild the word from its jumbled letters
// before Robo does. Any real word that uses all the letters counts.

import type { Difficulty } from '@/lib/game/types'
import type { AnyLength, Dictionary } from './engine'

export type ScrambleLevel = 3 | 4 | 5 | 6 | 'grow'

export interface ScrambleSettings {
  level: ScrambleLevel
  difficulty: Difficulty
  winningDistance: number
}

/** In "grow" mode, words get one letter longer after every two you solve. */
export function lengthFor(level: ScrambleLevel, solvedByPlayer: number): AnyLength {
  if (level !== 'grow') return level
  return Math.min(6, 3 + Math.floor(solvedByPlayer / 2)) as AnyLength
}

export function pickScrambleWord(
  dict: Dictionary,
  length: AnyLength,
  difficulty: Difficulty,
  avoid: ReadonlySet<string>,
): string {
  const lists = dict[length]
  // Easy mode sticks to the most everyday words.
  const maxTier = difficulty === 'easy' ? 1 : 2
  let pool = lists.scramble.filter(w => (lists.tier.get(w) ?? 9) <= maxTier && !avoid.has(w))
  if (pool.length === 0) pool = lists.scramble.filter(w => !avoid.has(w))
  if (pool.length === 0) pool = lists.scramble
  return pool[Math.floor(Math.random() * pool.length)]
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Jumbles the letters so they don't spell the word (or any other real word, if possible). */
export function scrambleLetters(word: string, dict: Dictionary): string[] {
  const words = dict[word.length as AnyLength]?.words
  let best = shuffle(word.split(''))
  for (let i = 0; i < 40; i++) {
    const attempt = shuffle(word.split(''))
    const joined = attempt.join('')
    if (joined === word) continue
    best = attempt
    if (!words?.has(joined)) break
  }
  return best
}

const sortLetters = (w: string) => w.split('').sort().join('')

/** True if `guess` is a real word made from exactly the same letters as `word`. */
export function isValidAnswer(guess: string, word: string, dict: Dictionary): boolean {
  if (guess === word) return true
  if (guess.length !== word.length || sortLetters(guess) !== sortLetters(word)) return false
  return dict[word.length as AnyLength]?.words.has(guess) ?? false
}

/** How long Robo takes to solve a word, in milliseconds. */
export function roboSolveTime(length: number, difficulty: Difficulty): number {
  const cfg = {
    easy: { base: 7000, perLetter: 3500 },
    medium: { base: 4500, perLetter: 2500 },
    hard: { base: 2500, perLetter: 1700 },
  }[difficulty]
  const jitter = 0.8 + Math.random() * 0.4
  return Math.round((cfg.base + cfg.perLetter * length) * jitter)
}
