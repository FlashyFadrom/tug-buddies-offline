'use client'

import { Suspense, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import { AIGameClient } from '@/components/game/ai-game-client'
import { generateQuestion } from '@/lib/game/maths-engine'
import { generateTableQuestion } from '@/lib/game/times-tables'
import type { Difficulty, GameRoom, MathsType, RoomPlayer } from '@/lib/game/types'

// Maths vs the computer runs entirely in the browser — no database or game room needed.
function MathsGamePage() {
  const params = useSearchParams()

  const { room, player, table } = useMemo(() => {
    const pick = <T,>(value: string | null, allowed: readonly T[], fallback: T): T =>
      allowed.find(a => String(a) === value) ?? fallback
    const mathsType = pick<MathsType>(
      params.get('type'),
      ['addition', 'subtraction', 'multiplication', 'division', 'mixed'],
      'mixed',
    )
    const difficulty = pick<Difficulty>(params.get('difficulty'), ['easy', 'medium', 'hard'], 'easy')
    const requestedTable = params.get('table')
    const numericTable = Number(requestedTable)
    const table: number | 'mixed' | null =
      (mathsType === 'multiplication' || mathsType === 'division') &&
      (requestedTable === 'mixed' || (requestedTable !== null && Number.isInteger(numericTable) && numericTable >= 2 && numericTable <= 12))
        ? requestedTable === 'mixed' ? 'mixed' : numericTable
        : null
    const distance = Number(params.get('distance'))
    const now = new Date().toISOString()
    const room: GameRoom = {
      id: 'local',
      roomCode: 'LOCAL',
      mode: 'ai',
      status: 'playing',
      mathsType,
      mathsDifficulty: difficulty,
      winningDistance: Number.isInteger(distance) && distance >= (table ? 2 : 3) && distance <= (table ? 8 : 10) ? distance : 5,
      ropePosition: 0,
      roundNumber: 1,
      currentQuestion: table ? generateTableQuestion(table, mathsType === 'division') : generateQuestion(mathsType, difficulty),
      lastAnsweredBy: null,
      winnerPlayerId: null,
      createdAt: now,
      updatedAt: now,
    }
    const player: RoomPlayer = {
      id: 'local-player',
      roomId: 'local',
      playerId: 'local-player',
      playerName: (params.get('name') || 'Player').slice(0, 20),
      playerSlot: 1,
      avatar: (params.get('avatar') || '🦁').slice(0, 8),
      score: 0,
      wrongAnswers: 0,
      isConnected: true,
      joinedAt: now,
      lastSeenAt: now,
    }
    return { room, player, table }
  }, [params])

  return <AIGameClient initialRoom={room} initialPlayer={player} table={table ?? undefined} />
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <MathsGamePage />
    </Suspense>
  )
}
