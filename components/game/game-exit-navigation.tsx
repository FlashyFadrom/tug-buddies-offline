'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { BackButton } from '@/components/ui/nav'
import { Button } from '@/components/ui/button'

/** An always-visible escape route for solo games. Never abandon a timed round accidentally. */
export function GameExitNavigation({ finished = false }: { finished?: boolean }) {
  const router = useRouter()
  const [confirm, setConfirm] = useState(false)

  const leave = () => {
    // Stop any ongoing browser narration before returning to game selection.
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
    router.push('/')
  }

  return (
    <>
      <nav className="game-nav-row w-full flex items-center justify-start mb-2" aria-label="Game navigation">
        <BackButton
          label={finished ? 'Back to games' : 'Leave game'}
          onClick={() => finished ? leave() : setConfirm(true)}
          className="!h-9 !pl-2 !pr-3 !text-sm"
        />
      </nav>
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog" aria-modal="true" aria-label="Leave this game?">
          <div className="w-full max-w-sm bg-background rounded-2xl border-2 border-border p-6 shadow-xl space-y-4">
            <h2 className="text-xl font-extrabold">Leave this game?</h2>
            <p className="text-sm text-muted-foreground">
              Your game will end and this unfinished match will not count towards your completed games.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={() => setConfirm(false)}>Keep playing</Button>
              <Button type="button" variant="outline" onClick={leave}>Leave game</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
