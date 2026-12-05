'use client'

import { Button } from '@/components/ui/button'

export function SoloPauseButton({ paused, onPause, onResume, finished }: {
  paused: boolean
  onPause: () => void
  onResume: () => void
  finished: boolean
}) {
  if (finished) return null
  return (
    <>
      <Button type="button" variant="outline" size="sm"
        onClick={paused ? onResume : onPause} aria-pressed={paused}
        className="font-bold">
        {paused ? '▶ Resume' : '⏸ Pause'}
      </Button>
      {paused && (
        <div role="dialog" aria-modal="true" aria-label="Game paused"
          className="fixed inset-0 z-40 flex items-center justify-center bg-background/90 backdrop-blur-sm p-5">
          <div className="w-full max-w-sm space-y-5 rounded-2xl border-2 bg-card px-6 py-8 text-center shadow-lg">
            <p aria-hidden className="text-6xl">⏸</p>
            <h2 className="text-3xl font-extrabold">Game paused</h2>
            <p className="text-sm text-muted-foreground">
              Your clock and Robo's timer are frozen. Continue when you're ready.
            </p>
            <Button size="lg" className="w-full" onClick={onResume}>▶ Resume game</Button>
          </div>
        </div>
      )}
    </>
  )
}
