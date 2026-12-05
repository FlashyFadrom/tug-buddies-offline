import { describe, expect, it } from 'vitest'
import { GAME_CATALOG, gameKey, gameLabel, reportGameTabs } from '@/lib/game/game-catalog'

describe('automatic reporting for every Tug Buddies game', () => {
  it('exposes existing games and Times Tables Tug in the shared catalog', () => {
    expect(GAME_CATALOG['times-tables'].label).toBe('Times Tables Tug')
    expect(reportGameTabs([]).map(t => t.value)).toContain('times-tables')
  })

  it('classifies historical Robo Times Tables scores without deleting Maths Tug sessions', () => {
    expect(gameKey({ game: 'maths', settings: 'Times Tables Tug · Mixed tables 2–12 · Multiplication' }))
      .toBe('times-tables')
    expect(gameKey({ game: 'maths', settings: 'vs friend · 6 times table · Division' }))
      .toBe('times-tables')
    expect(gameKey({ game: 'maths', settings: 'Addition · Easy' })).toBe('maths')
    expect(gameKey({ game: 'maths', settings: 'Mixed · Hard' })).toBe('maths')
  })

  it('adds any future game found in completed session history without a manual report tab', () => {
    const tabs = reportGameTabs([
      { game: 'times-tables', settings: '7×' },
      { game: 'brain-battle', settings: 'Practice' },
      { game: 'brain-battle', settings: 'Hard' },
    ])
    expect(tabs.filter(t => t.value === 'brain-battle')).toHaveLength(1)
    expect(tabs.find(t => t.value === 'brain-battle')?.label).toBe('Brain Battle')
    expect(gameLabel('times-tables')).toContain('Times Tables Tug')
  })
})
