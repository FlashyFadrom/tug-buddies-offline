// Rules for Word Tug: change exactly one letter to make a new word,
// and no word can be used twice in the same chain.

import type { Difficulty } from '@/lib/game/types'

export type WordLength = 3 | 4 | 5
/** Scramble also uses 6-letter words. */
export type AnyLength = 3 | 4 | 5 | 6
export type WinMode = 'tug' | 'sudden-death'
export type TurnSeconds = 10 | 15 | 20
export type Side = 'player' | 'ai'

export interface WordSettings {
  wordLength: WordLength
  winMode: WinMode
  winningDistance: number
  turnSeconds: TurnSeconds
  difficulty: Difficulty
}

export interface LengthDictionary {
  words: Set<string>
  /** Index into the SCOWL tiers list: 0 = most common. */
  tier: Map<string, number>
  starts: string[]
  /** Common base words suitable for unscrambling. */
  scramble: string[]
}

export type Dictionary = Record<AnyLength, LengthDictionary>

export type MistakeReason = 'not-a-word' | 'used' | 'unchanged' | 'timeout' | 'stuck'

export type MoveCheck = { ok: true } | { ok: false; reason: MistakeReason }

interface RawLength {
  words: string
  tiers: string
  starts: string
  scramble: string
}

let dictionaryPromise: Promise<Dictionary> | null = null

/** Loads the word list on demand so it stays out of the main bundle. */
export function loadDictionary(): Promise<Dictionary> {
  if (!dictionaryPromise) {
    dictionaryPromise = import('./words.json').then(mod => {
      const raw = (mod.default ?? mod) as unknown as Record<string, RawLength>
      const split = (s: string) => (s ? s.split(' ') : [])
      const build = (len: AnyLength): LengthDictionary => {
        const list = split(raw[len].words)
        const tier = new Map<string, number>()
        list.forEach((w, i) => tier.set(w, Number(raw[len].tiers[i])))
        return { words: new Set(list), tier, starts: split(raw[len].starts), scramble: split(raw[len].scramble) }
      }
      return { 3: build(3), 4: build(4), 5: build(5), 6: build(6) }
    })
  }
  return dictionaryPromise
}

/** Positions where two same-length words differ. */
export function changedPositions(a: string, b: string): number[] {
  const out: number[] = []
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) out.push(i)
  return out
}

export function checkMove(
  current: string,
  next: string,
  used: ReadonlySet<string>,
  dict: LengthDictionary,
): MoveCheck {
  const word = next.toLowerCase()
  const changes = word.length === current.length ? changedPositions(current, word) : []
  if (changes.length !== 1) return { ok: false, reason: 'unchanged' }
  if (used.has(word)) return { ok: false, reason: 'used' }
  if (!dict.words.has(word)) return { ok: false, reason: 'not-a-word' }
  return { ok: true }
}

/** Every valid, unused word one letter away from `current`. */
export function possibleMoves(
  current: string,
  used: ReadonlySet<string>,
  dict: LengthDictionary,
  maxTier = Infinity,
): string[] {
  const out: string[] = []
  for (let i = 0; i < current.length; i++) {
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c)
      if (ch === current[i]) continue
      const next = current.slice(0, i) + ch + current.slice(i + 1)
      if (!used.has(next) && dict.words.has(next) && (dict.tier.get(next) ?? 99) <= maxTier) {
        out.push(next)
      }
    }
  }
  return out
}

export function pickStartWord(dict: LengthDictionary, avoid: ReadonlySet<string> = new Set()): string {
  const pool = dict.starts.filter(w => !avoid.has(w))
  const list = pool.length ? pool : dict.starts
  return list[Math.floor(Math.random() * list.length)]
}

// How the computer plays at each level.
const AI_CONFIG: Record<
  Difficulty,
  { maxTier: number; stumpChance: number; minDelay: number; maxDelay: number; trap: boolean }
> = {
  // Knows only common words, sometimes gets stumped, slower.
  easy: { maxTier: 1, stumpChance: 0.12, minDelay: 3000, maxDelay: 6000, trap: false },
  medium: { maxTier: 2, stumpChance: 0.08, minDelay: 2000, maxDelay: 4500, trap: false },
  // Knows every word and picks moves that leave you the fewest options.
  hard: { maxTier: Infinity, stumpChance: 0.02, minDelay: 1200, maxDelay: 3000, trap: true },
}

export interface AIDecision {
  word: string | null
  delayMs: number
}

export function decideAIMove(
  current: string,
  used: ReadonlySet<string>,
  dict: LengthDictionary,
  difficulty: Difficulty,
  turnSeconds: number,
): AIDecision {
  const cfg = AI_CONFIG[difficulty]
  // Always answer with at least 1.5s of the turn to spare.
  const maxDelay = Math.min(cfg.maxDelay, turnSeconds * 1000 - 1500)
  const minDelay = Math.min(cfg.minDelay, maxDelay)
  const delayMs = minDelay + Math.random() * (maxDelay - minDelay)

  const options = possibleMoves(current, used, dict, cfg.maxTier)
  if (options.length === 0 || Math.random() < cfg.stumpChance) {
    return { word: null, delayMs }
  }

  if (cfg.trap) {
    const scored = options.map(w => {
      const after = new Set(used).add(w)
      return { w, left: possibleMoves(w, after, dict).length }
    })
    const fewest = Math.min(...scored.map(s => s.left))
    const best = scored.filter(s => s.left === fewest)
    return { word: best[Math.floor(Math.random() * best.length)].w, delayMs }
  }

  return { word: options[Math.floor(Math.random() * options.length)], delayMs }
}

export const MISTAKE_TEXT: Record<MistakeReason, string> = {
  'not-a-word': "isn't in the dictionary",
  used: 'has already been used',
  unchanged: 'must change exactly one letter',
  timeout: 'ran out of time',
  stuck: 'got stumped',
}

// ---------- Meanings ----------

export interface WordMeaning {
  word: string
  partOfSpeech: string
  definition: string
  example?: string
  /** For forms like "cats", the base word ("cat") and how they relate. */
  base?: string
  form?: string
}

type MeaningRow = [string, string, string?, string?, string?]
const meaningFiles: Record<AnyLength, () => Promise<{ default: unknown }>> = {
  3: () => import('./meanings-3.json'),
  4: () => import('./meanings-4.json'),
  5: () => import('./meanings-5.json'),
  6: () => import('./meanings-6.json'),
}
const meaningCache = new Map<number, Promise<Record<string, MeaningRow>>>()

function meaningsFor(len: number): Promise<Record<string, MeaningRow>> {
  if (!(len in meaningFiles)) return Promise.resolve({})
  if (!meaningCache.has(len)) {
    meaningCache.set(
      len,
      meaningFiles[len as AnyLength]().then(m => (m.default ?? m) as Record<string, MeaningRow>),
    )
  }
  return meaningCache.get(len)!
}

/** Looks up meanings for a list of words (loads only the lengths needed). */
export async function lookupMeanings(words: string[]): Promise<Record<string, WordMeaning>> {
  const out: Record<string, WordMeaning> = {}
  const lengths = [...new Set(words.map(w => w.length))]
  const tables = await Promise.all(lengths.map(meaningsFor))
  const byLength = new Map(lengths.map((len, i) => [len, tables[i]]))
  for (const word of words) {
    const row = byLength.get(word.length)?.[word]
    if (!row) continue
    const [partOfSpeech, definition, example, base, form] = row
    out[word] = {
      word,
      partOfSpeech,
      definition,
      ...(example ? { example } : {}),
      ...(base ? { base, form } : {}),
    }
  }
  return out
}
