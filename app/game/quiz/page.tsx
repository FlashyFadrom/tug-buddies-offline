'use client'

import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { QuizGameClient } from '@/components/quiz/quiz-game-client'
import type { QuizSettings } from '@/components/quiz/quiz-settings'
import type { Difficulty } from '@/lib/game/types'
import { SUBJECTS, type AgeBand } from '@/lib/quiz/types'

// Offline edition: every subject is open and the quiz runs entirely in the browser.
function QuizPage() {
  const params = useSearchParams()
  const { settings, name, avatar } = useMemo(() => {
    const bandParam = params.get('band')
    const band: AgeBand = bandParam === 'eyfs' || bandParam === 'ks2' || bandParam === 'adult' ? bandParam : 'ks1'
    const subject = SUBJECTS.find(s => s.id === params.get('subject') && s.bands.includes(band))?.id ??
      SUBJECTS.find(s => s.bands.includes(band))!.id
    const d = params.get('difficulty')
    const difficulty: Difficulty = d === 'medium' || d === 'hard' ? d : 'easy'
    const distance = Number(params.get('distance'))
    const settings: QuizSettings = {
      band,
      subject,
      difficulty,
      winningDistance: Number.isInteger(distance) && distance >= 2 && distance <= 8 ? distance : 4,
    }
    return {
      settings,
      name: (params.get('name') || 'Player').slice(0, 20),
      avatar: (params.get('avatar') || '🦁').slice(0, 8),
    }
  }, [params])

  return <QuizGameClient settings={settings} playerName={name} playerAvatar={avatar} />
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <QuizPage />
    </Suspense>
  )
}
