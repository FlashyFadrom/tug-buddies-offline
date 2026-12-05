// Progress tracking for each child, saved in this browser (no account needed).
// Every answer is recorded with how long it took, so we can show best/average
// response times, accuracy and which words were learned or need practice.

import { gameKey } from '@/lib/game/game-catalog'

/** Any newly recorded game ID is reportable without a new union member. */
export type GameKind = string

export interface AnswerRecord {
  /** The question or word, e.g. "7 × 8" or "wall". */
  item: string
  correct: boolean
  /** Time from the question appearing to the answer, in milliseconds. */
  ms: number
  /** For words: the correct word when the child missed it. */
  answer?: string
}

export interface SessionRecord {
  id: string
  game: GameKind
  /** Short human summary of the settings, e.g. "4 letters · Easy". */
  settings: string
  startedAt: number
  endedAt: number
  result: 'win' | 'loss'
  answers: AnswerRecord[]
  /** Quiz subject name, e.g. "Geography". */
  subject?: string
}

export interface PlayerRecord {
  name: string
  avatar: string
  sessions: SessionRecord[]
}

interface Store {
  version: 1
  players: Record<string, PlayerRecord>
}

const KEY = 'tug-of-sums:progress:v1'
const MAX_SESSIONS_PER_PLAYER = 300

const playerKey = (name: string) => name.trim().toLowerCase()

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Store
      if (parsed && parsed.version === 1 && parsed.players) return parsed
    }
  } catch {
    // Storage unavailable (private mode etc.) — progress just isn't kept.
  }
  return { version: 1, players: {} }
}

/** Fired whenever progress changes, so a signed-in family's progress can be saved to their account. */
export const PROGRESS_EVENT = 'tug:progress-changed'

function writeStore(store: Store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store))
    window.dispatchEvent(new Event(PROGRESS_EVENT))
  } catch {
    // Ignore: storage full or blocked.
  }
}

/** Replaces a child's saved games on this device (used when syncing with their account). */
export function setPlayerSessions(player: { name: string; avatar: string }, sessions: SessionRecord[], notify = true) {
  const store = readStore()
  store.players[playerKey(player.name)] = { name: player.name, avatar: player.avatar, sessions: sessions.slice(-MAX_SESSIONS_PER_PLAYER) }
  if (notify) writeStore(store)
  else {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store))
    } catch {
      // Ignore.
    }
  }
}

/** Joins two lists of saved games (from this device and the account), without duplicates. */
export function mergeSessions(a: SessionRecord[], b: SessionRecord[]): SessionRecord[] {
  const byId = new Map<string, SessionRecord>()
  for (const s of [...a, ...b]) if (s && s.id) byId.set(s.id, s)
  return [...byId.values()].sort((x, y) => x.startedAt - y.startedAt).slice(-MAX_SESSIONS_PER_PLAYER)
}

export function getPlayers(): PlayerRecord[] {
  return Object.values(readStore().players).sort(
    (a, b) => (b.sessions.at(-1)?.endedAt ?? 0) - (a.sessions.at(-1)?.endedAt ?? 0),
  )
}

export function getPlayer(name: string): PlayerRecord | null {
  return readStore().players[playerKey(name)] ?? null
}

export interface PersonalBests {
  newFastest: boolean
  newBestStreak: boolean
  newBestAccuracy: boolean
}

/** Saves a finished game and reports any new personal bests for that game type. */
export function recordSession(
  player: { name: string; avatar: string },
  session: Omit<SessionRecord, 'id'>,
): PersonalBests {
  const store = readStore()
  const key = playerKey(player.name)
  const existing = store.players[key] ?? { name: player.name, avatar: player.avatar, sessions: [] }
  const before = summarise(existing.sessions.filter(s => gameKey(s) === gameKey(session)))

  const full: SessionRecord = { ...session, id: `${session.startedAt}-${Math.random().toString(36).slice(2, 8)}` }
  existing.name = player.name
  existing.avatar = player.avatar
  existing.sessions = [...existing.sessions, full].slice(-MAX_SESSIONS_PER_PLAYER)
  store.players[key] = existing
  writeStore(store)

  const now = summarise([full])
  const hadHistory = before.answered > 0
  return {
    newFastest: hadHistory && now.fastestMs !== null && (before.fastestMs === null || now.fastestMs < before.fastestMs),
    newBestStreak: hadHistory && now.bestStreak > before.bestStreak,
    newBestAccuracy: hadHistory && now.answered >= 5 && now.accuracy > before.bestSessionAccuracy,
  }
}

export function clearPlayer(name: string) {
  const store = readStore()
  delete store.players[playerKey(name)]
  writeStore(store)
}

export interface Summary {
  games: number
  wins: number
  answered: number
  correct: number
  /** 0–1 */
  accuracy: number
  /** Average time for correct answers. */
  averageMs: number | null
  /** Fastest correct answer. */
  fastestMs: number | null
  fastestItem: string | null
  /** Longest run of correct answers in a row within one game. */
  bestStreak: number
  bestSessionAccuracy: number
  totalPlayMs: number
}

export function summarise(sessions: SessionRecord[]): Summary {
  let answered = 0
  let correct = 0
  let correctMsTotal = 0
  let fastestMs: number | null = null
  let fastestItem: string | null = null
  let bestStreak = 0
  let bestSessionAccuracy = 0
  let totalPlayMs = 0
  for (const s of sessions) {
    let streak = 0
    let sessionCorrect = 0
    totalPlayMs += Math.max(0, s.endedAt - s.startedAt)
    for (const a of s.answers) {
      answered++
      if (a.correct) {
        correct++
        sessionCorrect++
        correctMsTotal += a.ms
        streak++
        bestStreak = Math.max(bestStreak, streak)
        if (fastestMs === null || a.ms < fastestMs) {
          fastestMs = a.ms
          fastestItem = a.item
        }
      } else {
        streak = 0
      }
    }
    if (s.answers.length >= 5) bestSessionAccuracy = Math.max(bestSessionAccuracy, sessionCorrect / s.answers.length)
  }
  return {
    games: sessions.length,
    wins: sessions.filter(s => s.result === 'win').length,
    answered,
    correct,
    accuracy: answered ? correct / answered : 0,
    averageMs: correct ? correctMsTotal / correct : null,
    fastestMs,
    fastestItem,
    bestStreak,
    bestSessionAccuracy,
    totalPlayMs,
  }
}

/** Words the child played correctly, most recent first (word games only). */
export function wordsLearned(sessions: SessionRecord[]): string[] {
  const seen = new Set<string>()
  for (const s of [...sessions].reverse()) {
    if (s.game !== 'word-tug' && s.game !== 'scramble') continue
    for (const a of [...s.answers].reverse()) if (a.correct) seen.add(a.item)
  }
  return [...seen]
}

/** Words the child missed (the right answer they didn't find), most recent first. */
export function wordsToPractise(sessions: SessionRecord[]): string[] {
  const learned = new Set(wordsLearned(sessions))
  const seen = new Set<string>()
  for (const s of [...sessions].reverse()) {
    if (s.game !== 'word-tug' && s.game !== 'scramble') continue
    for (const a of [...s.answers].reverse()) {
      if (!a.correct && a.answer && !learned.has(a.answer)) seen.add(a.answer)
    }
  }
  return [...seen]
}

/** Per-game trend: one point per session (oldest first). */
export function trend(sessions: SessionRecord[]) {
  return sessions.map((s, i) => {
    const sum = summarise([s])
    return {
      label: `#${i + 1}`,
      date: s.endedAt,
      averageSeconds: sum.averageMs === null ? null : Math.round(sum.averageMs / 100) / 10,
      accuracy: Math.round(sum.accuracy * 100),
    }
  })
}

export function formatSeconds(ms: number | null): string {
  if (ms === null) return '—'
  return `${(ms / 1000).toFixed(1)}s`
}

/** Accuracy per quiz subject, best first — for "strong in / practise" on the progress page. */
export function subjectBreakdown(sessions: SessionRecord[]) {
  const by = new Map<string, { answered: number; correct: number }>()
  for (const s of sessions) {
    if (s.game !== 'quiz' || !s.subject) continue
    const row = by.get(s.subject) ?? { answered: 0, correct: 0 }
    for (const a of s.answers) {
      row.answered++
      if (a.correct) row.correct++
    }
    by.set(s.subject, row)
  }
  return [...by.entries()]
    .map(([subject, r]) => ({ subject, ...r, accuracy: r.answered ? r.correct / r.answered : 0 }))
    .sort((a, b) => b.accuracy - a.accuracy)
}
