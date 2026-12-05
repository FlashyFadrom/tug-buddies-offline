'use client'

import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { ScrambleGameClient } from '@/components/scramble/scramble-game-client'
import type { Difficulty } from '@/lib/game/types'
import type { ScrambleLevel, ScrambleSettings } from '@/lib/word/scramble'

// Word Scramble vs the computer runs entirely in the browser.
function ScramblePage() {
  const params = useSearchParams()
  const { settings, name, avatar } = useMemo(() => {
    const levelParam = params.get('level')
    const level: ScrambleLevel = (['3', '4', '5', '6'].includes(levelParam ?? '') ? Number(levelParam) : 'grow') as ScrambleLevel
    const diffParam = params.get('difficulty')
    const difficulty: Difficulty = diffParam === 'medium' || diffParam === 'hard' ? diffParam : 'easy'
    const distance = Number(params.get('distance'))
    const settings: ScrambleSettings = {
      level,
      difficulty,
      winningDistance: Number.isInteger(distance) && distance >= 2 && distance <= 8 ? distance : 4,
    }
    return {
      settings,
      name: (params.get('name') || 'Player').slice(0, 20),
      avatar: (params.get('avatar') || '🦁').slice(0, 8),
    }
  }, [params])

  return <ScrambleGameClient settings={settings} playerName={name} playerAvatar={avatar} />
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ScramblePage />
    </Suspense>
  )
}
