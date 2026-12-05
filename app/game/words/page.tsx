'use client'

import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { WordGameClient } from '@/components/word/word-game-client'
import type { Difficulty } from '@/lib/game/types'
import type { TurnSeconds, WinMode, WordLength, WordSettings } from '@/lib/word/engine'

// Word Tug vs the computer runs entirely in the browser — no game room needed.
function WordGamePage() {
  const params = useSearchParams()

  const { settings, name, avatar } = useMemo(() => {
    const pick = <T,>(value: string | null, allowed: readonly T[], fallback: T): T =>
      allowed.find(a => String(a) === value) ?? fallback
    const distance = Number(params.get('distance'))
    const settings: WordSettings = {
      wordLength: pick<WordLength>(params.get('length'), [3, 4, 5], 4),
      winMode: pick<WinMode>(params.get('win'), ['tug', 'sudden-death'], 'tug'),
      winningDistance: Number.isInteger(distance) && distance >= 2 && distance <= 7 ? distance : 3,
      turnSeconds: pick<TurnSeconds>(params.get('timer'), [10, 15, 20], 15),
      difficulty: pick<Difficulty>(params.get('difficulty'), ['easy', 'medium', 'hard'], 'easy'),
    }
    return {
      settings,
      name: (params.get('name') || 'Player').slice(0, 20),
      avatar: (params.get('avatar') || '🦁').slice(0, 8),
    }
  }, [params])

  return <WordGameClient settings={settings} playerName={name} playerAvatar={avatar} />
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <WordGamePage />
    </Suspense>
  )
}
