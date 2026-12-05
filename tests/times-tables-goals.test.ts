import { describe, expect, it } from 'vitest'
import {
  goalFromProgress, goalProgress, goalTableProgress, nextAssignedTable, type TimesTablesGoal,
} from '@/lib/game/times-tables-goals'
import type { TableAttempt } from '@/lib/game/times-tables-progress'

const assigned_at = '2026-10-15T10:00:00.000Z'
const due_at = '2026-10-22T10:00:00.000Z'
const start = Date.parse(assigned_at)
const attempt = (table: number, at = start + 1000, correct = true): TableAttempt =>
  ({ table, multiplier: 4, correct, at, ms: 2500 })

describe('multiple times tables in a weekly parent challenge', () => {
  const goal: TimesTablesGoal = { tables: [2, 3, 6], target: 10, assigned_at, due_at }

  it('loads and sorts multiple selected tables', () => {
    expect(goalFromProgress({ times_tables_goal: { tables: [6, 2, 3], target: 10, assigned_at, due_at } }))
      .toEqual(goal)
  })

  it('continues to recognise historical single-table parent goals', () => {
    expect(goalFromProgress({ times_tables_goal: { table: 7, target: 20, assigned_at, due_at } }))
      .toEqual({ tables: [7], target: 20, assigned_at, due_at })
  })

  it('rejects invalid, duplicate, or missing tables without counting them twice', () => {
    for (const tables of [[], [2, 2], [1, 2], [2, 13], ['2', 3], [null, 3], Array(12).fill(2)]) {
      expect(goalFromProgress({ times_tables_goal: { tables, target: 10, assigned_at, due_at } })).toBeNull()
    }
    expect(goalFromProgress({ times_tables_goal: { tables: [2, 3], target: -5, assigned_at, due_at } })).toBeNull()
    expect(goalFromProgress({ times_tables_goal: { tables: [2], target: 10, assigned_at: due_at, due_at: assigned_at } })).toBeNull()
  })

  it('reports per-table counts for assigned questions within the seven-day window', () => {
    const history = [
      attempt(2), attempt(2, start + 2_000, false), attempt(3),
      attempt(6), attempt(8), attempt(2, start - 1), attempt(3, Date.parse(due_at)),
    ]
    expect(goalTableProgress(goal, history)).toEqual({ 2: 2, 3: 1, 6: 1 })
    expect(goalProgress(goal, history)).toBe(4)
  })

  it('requires practice in EACH table rather than letting one table fill the entire goal', () => {
    const history = [
      ...Array.from({ length: 40 }, (_, i) => attempt(2, start + i)),
      ...Array.from({ length: 6 }, (_, i) => attempt(3, start + i)),
      ...Array.from({ length: 10 }, (_, i) => attempt(6, start + i)),
    ]
    expect(goalTableProgress(goal, history)).toEqual({ 2: 40, 3: 6, 6: 10 })
    expect(goalProgress(goal, history)).toBe(26)
    expect(goal.tables.length * goal.target).toBe(30)
  })

  it('cycles fairly through selected tables, including old single-table goals', () => {
    const tables = [2, 3, 6]
    let current = 6
    const next = Array.from({ length: 7 }, () => {
      current = nextAssignedTable(tables, current)
      return current
    })
    expect(next).toEqual([2, 3, 6, 2, 3, 6, 2])
    expect(nextAssignedTable([7], 7)).toBe(7)
    expect(nextAssignedTable([2, 3, 6], 9)).toBe(2)
    expect(() => nextAssignedTable([], 2)).toThrow('no_assigned_tables')
  })
})
