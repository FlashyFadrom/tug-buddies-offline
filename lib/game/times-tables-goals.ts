import type { TableAttempt } from './times-tables-progress'

/** A seven-day assignment. "target" is the number of attempts PER selected table. */
export interface TimesTablesGoal {
  tables: number[]
  target: number
  assigned_at: string
  due_at: string
}

export const GOAL_TABLES = Array.from({ length: 11 }, (_, index) => index + 2)

function isTable(table: unknown): table is number {
  return typeof table === 'number' && Number.isInteger(table) && table >= 2 && table <= 12
}

/** Read either new multi-table goals or the older single-table records already in accounts. */
export function goalFromProgress(progress: unknown): TimesTablesGoal | null {
  if (!progress || typeof progress !== 'object') return null
  const raw = (progress as { times_tables_goal?: unknown }).times_tables_goal
  if (!raw || typeof raw !== 'object') return null
  const goal = raw as {
    tables?: unknown
    table?: unknown
    target?: unknown
    assigned_at?: unknown
    due_at?: unknown
  }
  const candidates = Array.isArray(goal.tables) ? goal.tables : [goal.table]
  if (candidates.length < 1 || candidates.length > 11 || !candidates.every(isTable)) return null
  const tables = [...new Set(candidates)].sort((a, b) => a - b)
  if (tables.length !== candidates.length) return null
  if (![10, 20, 30, 50].includes(goal.target as number)) return null
  if (typeof goal.assigned_at !== 'string' || typeof goal.due_at !== 'string') return null
  const start = Date.parse(goal.assigned_at)
  const end = Date.parse(goal.due_at)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null
  return { tables, target: goal.target as number, assigned_at: goal.assigned_at, due_at: goal.due_at }
}

/** Attempts count as practice even when incorrect, matching the existing parent goal rules. */
export function goalTableProgress(goal: TimesTablesGoal, history: readonly TableAttempt[]): Record<number, number> {
  const start = Date.parse(goal.assigned_at)
  const end = Date.parse(goal.due_at)
  const counts: Record<number, number> = {}
  for (const table of goal.tables) counts[table] = 0
  if (!Number.isFinite(start) || !Number.isFinite(end)) return counts
  for (const attempt of history) {
    if (Object.prototype.hasOwnProperty.call(counts, attempt.table)
      && Number.isFinite(attempt.at) && attempt.at >= start && attempt.at < end) {
      counts[attempt.table]++
    }
  }
  return counts
}

/** Total completed attempts, capped per table so one table can't mask missed ones. */
export function goalProgress(goal: TimesTablesGoal, history: readonly TableAttempt[]): number {
  const counts = goalTableProgress(goal, history)
  return goal.tables.reduce((total, table) => total + Math.min(goal.target, counts[table]), 0)
}

export function nextAssignedTable(tables: readonly number[], currentTable: number): number {
  if (!tables.length) throw new Error('no_assigned_tables')
  const index = tables.indexOf(currentTable)
  return tables[(index + 1) % tables.length]
}
