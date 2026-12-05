'use client'

// Offline edition: there are no grown-up accounts and no sign-in.
// Players are local names on this device; progress is kept in this browser only.

export type ProfileKind = 'child' | 'adult'

export interface Child {
  id: string
  nickname: string
  avatar: string
  kind: ProfileKind
  progress: { sessions: unknown[] }
  quiz_memory: { seen: Record<string, number>; missed: Record<string, number> }
  kid_key: string
  updated_at: string
}

export class AccountError extends Error {}

/** Nobody is ever signed in in the offline edition. */
export function useAccount(): { user: null; loading: boolean } {
  return { user: null, loading: false }
}

/** There are no family profiles offline: every player is a local name. */
export async function listChildren(): Promise<Child[]> {
  return []
}
