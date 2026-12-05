'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { rateGame } from '@/lib/feedback'
import type { GameKind } from '@/lib/stats'

const FACES = [
  { rating: 3, face: '😀', label: 'Loved it' },
  { rating: 2, face: '😐', label: 'It was OK' },
  { rating: 1, face: '😞', label: 'Not for me' },
] as const

/** One tap at the end of a game: did you like it? No typing, nothing personal. */
export function GameRating({ game, mode }: { game: GameKind; mode: 'computer' | 'friend' }) {
  const [picked, setPicked] = useState<number | null>(null)
  return (
    <div className="w-full max-w-sm mx-auto rounded-2xl border-2 border-border bg-card p-4 text-center">
      {picked === null ? (
        <>
          <p className="font-bold mb-3">Did you like this game?</p>
          <div className="flex justify-center gap-4">
            {FACES.map(f => (
              <motion.button
                key={f.rating}
                type="button"
                whileTap={{ scale: 0.85 }}
                whileHover={{ scale: 1.1 }}
                aria-label={f.label}
                title={f.label}
                onClick={() => {
                  setPicked(f.rating)
                  void rateGame(game, mode, f.rating)
                }}
                className="text-5xl leading-none rounded-full p-1 hover:bg-secondary"
              >
                {f.face}
              </motion.button>
            ))}
          </div>
        </>
      ) : (
        <p className="font-semibold">Thanks for telling us! {FACES.find(f => f.rating === picked)?.face}</p>
      )}
    </div>
  )
}
