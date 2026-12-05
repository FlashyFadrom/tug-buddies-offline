// Remembers which quiz questions each child has seen, so they work through the whole
// bank before anything repeats, and questions they got wrong come back a little later.

import type { QuizQuestion } from './types'

const KEY = 'tug-of-sums:quiz-memory:v1'
/** A missed question comes back once it is at least this old (a later session, not the same game). */
export const RETRY_AFTER_MS = 12 * 60 * 60 * 1000
const MAX_RETRIES_PER_GAME = 3

export interface QuizMemory {
  /** Question id → when it was last shown (ms). */
  seen: Record<string, number>
  /** Question id → when it was last answered wrongly (ms). Cleared once answered right. */
  missed: Record<string, number>
}

type Store = Record<string, QuizMemory>

const empty = (): QuizMemory => ({ seen: {}, missed: {} })
const playerKey = (name: string) => name.trim().toLowerCase() || 'player'

function readStore(): Store {
  try {
    const raw = window.localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Store) : {}
  } catch {
    return {}
  }
}

function writeStore(store: Store, notify = true) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store))
    if (notify) window.dispatchEvent(new Event('tug:progress-changed'))
  } catch {
    // Storage full or blocked: the game still works, it just forgets.
  }
}

export function loadMemory(player: string): QuizMemory {
  return readStore()[playerKey(player)] ?? empty()
}

/** Replaces a child's question memory on this device (used when syncing with their account). */
export function setMemory(player: string, mem: QuizMemory) {
  const store = readStore()
  store[playerKey(player)] = mem
  writeStore(store, false)
}

/**
 * Joins memories from two devices: the latest "seen" time wins, and a mistake only stays
 * on the list if it is not older than the last time the question was seen (answered right since).
 */
export function mergeMemory(a: QuizMemory, b: QuizMemory): QuizMemory {
  const seen: Record<string, number> = { ...a.seen }
  for (const [id, t] of Object.entries(b.seen ?? {})) seen[id] = Math.max(seen[id] ?? 0, t)
  const missed: Record<string, number> = {}
  for (const src of [a.missed ?? {}, b.missed ?? {}])
    for (const [id, t] of Object.entries(src)) missed[id] = Math.max(missed[id] ?? 0, t)
  for (const id of Object.keys(missed)) if ((seen[id] ?? 0) > missed[id]) delete missed[id]
  return { seen, missed }
}

/** Records that a question was shown, and whether it was answered right. */
export function remember(player: string, id: string, correct: boolean | null, now = Date.now()) {
  const store = readStore()
  const mem = store[playerKey(player)] ?? empty()
  mem.seen[id] = now
  if (correct === false) mem.missed[id] = now
  if (correct === true) delete mem.missed[id]
  store[playerKey(player)] = mem
  writeStore(store)
}

/**
 * Orders a game's questions: questions never seen first (in the order given, so seasonal
 * festival questions still lead), then the ones seen longest ago. Up to three questions the
 * child got wrong in an earlier session are slotted in near the start for another go.
 */
export function orderByMemory(queue: QuizQuestion[], mem: QuizMemory, now = Date.now()): QuizQuestion[] {
  const due = queue
    .filter(q => mem.missed[q.id] !== undefined && now - mem.missed[q.id] >= RETRY_AFTER_MS)
    .sort((a, b) => mem.missed[a.id] - mem.missed[b.id])
    .slice(0, MAX_RETRIES_PER_GAME)
  const dueIds = new Set(due.map(q => q.id))
  const unseen = queue.filter(q => mem.seen[q.id] === undefined && !dueIds.has(q.id))
  const seen = queue
    .filter(q => mem.seen[q.id] !== undefined && !dueIds.has(q.id))
    .sort((a, b) => mem.seen[a.id] - mem.seen[b.id])
  const fresh = [...unseen, ...seen]
  // Put a retry at positions 1, 3 and 5 so they are mixed in, not bunched together.
  const out: QuizQuestion[] = []
  let d = 0
  for (const q of fresh) {
    if (d < due.length && out.length % 2 === 1) out.push(due[d++])
    out.push(q)
  }
  while (d < due.length) out.push(due[d++])
  return out
}
