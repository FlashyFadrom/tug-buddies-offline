'use client'

// Remembers which players on this device are grown-ups (for devices with nobody signed in).
// Names only, kept in this browser. Family profiles store this on the account instead.

const KEY = 'tug-of-sums:grown-up-players'

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function isLocalGrownUp(name: string): boolean {
  return read().includes(name.trim().toLowerCase())
}

export function setLocalGrownUp(name: string, grownUp: boolean) {
  const key = name.trim().toLowerCase()
  if (!key) return
  const next = read().filter(n => n !== key)
  if (grownUp) next.push(key)
  try {
    localStorage.setItem(KEY, JSON.stringify(next.slice(-50)))
  } catch {
    /* storage unavailable: nothing to remember */
  }
}
