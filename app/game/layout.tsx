import type { ReactNode } from 'react'

/** Offline edition: no family locks or time allowances, so games open straight away. */
export default function GameLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
