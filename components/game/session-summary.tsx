'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { summarise, formatSeconds, type AnswerRecord, type PersonalBests } from '@/lib/stats'

interface SessionSummaryProps {
  answers: AnswerRecord[]
  bests: PersonalBests | null
  playerName: string
}

/** End-of-game stats card: how fast and accurate this game was, plus any new personal bests. */
export function SessionSummary({ answers, bests, playerName }: SessionSummaryProps) {
  const s = summarise([{ id: '', game: 'maths', settings: '', startedAt: 0, endedAt: 0, result: 'win', answers }])
  const badges = [
    bests?.newFastest && '⚡ New fastest answer!',
    bests?.newBestStreak && '🔥 New best streak!',
    bests?.newBestAccuracy && '🎯 Your most accurate game yet!',
  ].filter(Boolean) as string[]

  const tiles = [
    { label: 'Correct', value: `${s.correct}/${s.answered}` },
    { label: 'Accuracy', value: s.answered ? `${Math.round(s.accuracy * 100)}%` : '—' },
    { label: 'Average time', value: formatSeconds(s.averageMs) },
    { label: 'Fastest', value: formatSeconds(s.fastestMs) },
    { label: 'Best streak', value: String(s.bestStreak) },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
      className="w-full max-w-lg mx-auto"
    >
      {badges.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 mb-4">
          {badges.map(b => (
            <motion.span
              key={b}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.8 }}
              className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold text-sm border border-amber-300"
            >
              {b}
            </motion.span>
          ))}
        </div>
      )}
      <div className="grid grid-cols-5 gap-2">
        {tiles.map(t => (
          <div key={t.label} className="bg-card border-2 border-border rounded-xl p-2 text-center">
            <p className="text-lg md:text-xl font-bold">{t.value}</p>
            <p className="text-[11px] md:text-xs text-muted-foreground leading-tight">{t.label}</p>
          </div>
        ))}
      </div>
      <p className="text-center mt-3">
        <Link href={`/progress?player=${encodeURIComponent(playerName)}`} className="text-primary font-semibold underline-offset-4 hover:underline">
          See {playerName}&apos;s progress →
        </Link>
      </p>
    </motion.div>
  )
}
