'use client'

import type { ReactNode } from 'react'

/** Offline edition: there are no parent time limits, so games always open. */
export function GamePlayGate({ children }: { playerName: string; children: ReactNode }) {
  return <>{children}</>
}
