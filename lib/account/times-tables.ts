'use client'
import type { TableAttempt } from '@/lib/game/times-tables-progress'

export {
  goalFromProgress, goalProgress, goalTableProgress, nextAssignedTable,
  type TimesTablesGoal,
} from '@/lib/game/times-tables-goals'

const tableProgressPrefix = 'tugbuddies:times-tables:v2:'

function readTableAttempts(key: string): TableAttempt[] {
  try {
    const data = JSON.parse(window.localStorage.getItem(tableProgressPrefix + key) || '[]') as TableAttempt[]
    return Array.isArray(data) ? data : []
  } catch { return [] }
}
function combineTableAttempts(...groups: TableAttempt[][]): TableAttempt[] {
  const merged = new Map<string, TableAttempt>()
  for (const attempt of groups.flat()) {
    if (!Number.isInteger(attempt.table) || attempt.table < 2 || attempt.table > 12
        || !Number.isInteger(attempt.multiplier) || attempt.multiplier < 1 || attempt.multiplier > 12
        || !Number.isFinite(attempt.ms) || !Number.isFinite(attempt.at)) continue
    const id = [attempt.at, attempt.table, attempt.multiplier, Boolean(attempt.division), attempt.ms, attempt.correct].join(':')
    merged.set(id, attempt)
  }
  return [...merged.values()].sort((a, b) => a.at - b.at).slice(-1000)
}

/** Records a times-tables attempt for a player on this device. */
export function recordTimesTableGameAttempt(nickname: string, attempt: TableAttempt): void {
  if (typeof window === 'undefined' || !nickname.trim()) return
  const localName = 'games:' + nickname.trim().toLowerCase()
  const local = combineTableAttempts(readTableAttempts(localName), [attempt])
  try { window.localStorage.setItem(tableProgressPrefix + localName, JSON.stringify(local)) } catch { /* private storage */ }
}

/** Offline edition: there is no family account to save to. Never called, because nobody signs in. */
export async function saveChildTimesTables(_childId: string, _attempts: TableAttempt[]): Promise<void> {}
