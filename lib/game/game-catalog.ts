/**
 * One source of truth for game names across progress reports and settings.
 *
 * The progress page discovers keys from saved sessions. New games therefore get
 * their own tab automatically once they record a game ID, even when a friendly
 * label has not yet been added to this catalog.
 */
export const GAME_CATALOG: Record<string, { label: string; icon: string }> = {
  quiz: { label: 'Quiz Tug', icon: '🌍' },
  'times-tables': { label: 'Times Tables Tug', icon: '✖️' },
  maths: { label: 'Tug of Sums', icon: '➕' },
  'word-tug': { label: 'Word Tug', icon: '🔤' },
  scramble: { label: 'Word Scramble', icon: '🧩' },
}

export interface GameSessionIdentity { game: string; settings?: string }

export function gameKey(session: GameSessionIdentity): string {
  // Old Times Tables sessions were recorded under "maths", so recategorise
  // them at read time. No history deletion or destructive migration.
  if (session.game === 'maths' && /Times Tables Tug|(?:^| · )(?:Mixed tables 2–12|(?:[2-9]|1[0-2]) times table)\b/i.test(session.settings ?? ''))
    return 'times-tables'
  return session.game
}

function titleFromSlug(id: string): string {
  return id.replace(/[-_]+/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase())
}

export function gameLabel(id: string): string {
  const def = GAME_CATALOG[id]
  return def ? `${def.icon} ${def.label}` : titleFromSlug(id)
}

export function reportGameTabs(sessions: readonly GameSessionIdentity[]): { value: string; label: string }[] {
  const keys = new Set(Object.keys(GAME_CATALOG))
  for (const session of sessions) if (session.game) keys.add(gameKey(session))
  return [
    { value: 'all', label: 'All games' },
    ...[...keys].map(value => ({ value, label: gameLabel(value) })),
  ]
}
