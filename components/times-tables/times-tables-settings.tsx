'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { StepFooter, StepProgress } from '@/components/ui/nav'
import { Slider } from '@/components/ui/slider'
import type { Difficulty } from '@/lib/game/types'

export interface TimesTablesSettings {
  table: number | 'mixed'
  division: boolean
  difficulty: Difficulty
  winningDistance: number
}

type Step = 'table' | 'operation' | 'difficulty' | 'distance'

export function TimesTablesSettingsForm({
  onStart,
  onBack,
  friend = false,
}: {
  onStart: (settings: TimesTablesSettings) => void
  onBack?: () => void
  friend?: boolean
}) {
  const [table, setTable] = useState<number | 'mixed'>('mixed')
  const [division, setDivision] = useState(false)
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [winningDistance, setWinningDistance] = useState(4)
  const [step, setStep] = useState<Step>('table')
  const steps: Step[] = friend ? ['table', 'operation', 'distance'] : ['table', 'operation', 'difficulty', 'distance']
  const index = steps.indexOf(step)
  const next = () => {
    if (index === steps.length - 1) onStart({ table, division, difficulty, winningDistance })
    else setStep(steps[index + 1])
  }
  const back = () => index === 0 ? onBack?.() : setStep(steps[index - 1])

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h2 className="text-3xl font-bold"><span className="text-green-600" aria-hidden="true">×</span> Times Tables Tug</h2>
        <p className="text-sm text-muted-foreground">Pull the rope by answering times-table questions faster than {friend ? 'your friend' : 'Robo'}.</p>
        <StepProgress count={steps.length} index={index} />
      </div>

      {step === 'table' && (
        <section className="space-y-4">
          <h3 className="text-lg text-center font-semibold">Which times table?</h3>
          <div className="grid grid-cols-4 gap-3">
            <button
              type="button"
              aria-pressed={table === 'mixed'}
              onClick={() => setTable('mixed')}
              className={`col-span-4 rounded-xl border-2 p-3 font-extrabold text-base transition ${table === 'mixed' ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/50'}`}
            >
              🎲 Mixed Tables (2–12)
              <span className="block text-xs font-medium">Random questions from every times table</span>
            </button>
            {Array.from({ length: 11 }, (_, i) => i + 2).map(n => (
              <button key={n} type="button" aria-pressed={n === table} onClick={() => setTable(n)}
                className={`p-3 sm:p-4 rounded-xl border-2 font-extrabold text-lg transition ${n === table ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/50'}`}>
                {n}×
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">{table === 'mixed' ? 'Every round picks a random times table between 2 and 12.' : 'Cover all facts from 1 to 12 for your chosen table.'}</p>
        </section>
      )}

      {step === 'operation' && (
        <section className="space-y-4">
          <h3 className="text-lg text-center font-semibold">What would you like to practise?</h3>
          {([
            { division: false, title: 'Multiplication', example: `${table === 'mixed' ? 7 : table} × 6 = ?`, emoji: '✖️' },
            { division: true, title: 'Division', example: `${(table === 'mixed' ? 7 : table) * 6} ÷ ${table === 'mixed' ? 7 : table} = ?`, emoji: '➗' },
          ] as const).map(o => (
            <button key={o.title} type="button" aria-pressed={division === o.division} onClick={() => setDivision(o.division)}
              className={`w-full text-left rounded-2xl border-2 p-4 flex items-center gap-4 ${division === o.division ? 'border-primary bg-primary/10' : 'border-border bg-card hover:border-primary/50'}`}>
              <span className="text-3xl">{o.emoji}</span>
              <span><strong className="block">{o.title}</strong><span className="text-sm text-muted-foreground">{o.example}</span></span>
            </button>
          ))}
        </section>
      )}

      {step === 'difficulty' && (
        <section className="space-y-4">
          <h3 className="text-lg text-center font-semibold">How fast should Robo be?</h3>
          <div className="grid grid-cols-3 gap-3">
            {(['easy', 'medium', 'hard'] as const).map(d => (
              <button type="button" key={d} aria-pressed={d === difficulty} onClick={() => setDifficulty(d)}
                className={`rounded-xl p-4 font-bold capitalize border-2 ${difficulty === d ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary/50'}`}>
                {d}
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 'distance' && (
        <section className="space-y-4">
          <h3 className="text-lg text-center font-semibold">How many rope pulls to win?</h3>
          <p className="text-6xl font-extrabold text-primary text-center">{winningDistance}</p>
          <Slider value={[winningDistance]} onValueChange={([value]) => setWinningDistance(value)} min={2} max={8} step={1} />
          <div className="flex justify-between text-xs text-muted-foreground"><span>Quick (2)</span><span>Long (8)</span></div>
          <p className="text-center text-sm text-muted-foreground">{table === 'mixed' ? 'Mixed tables (2–12)' : `${table}×`} · {division ? 'Division' : 'Multiplication'} · {friend ? 'vs Friend' : 'vs Robo'}</p>
        </section>
      )}

      <StepFooter onBack={back} onNext={next} last={index === steps.length - 1} nextLabel={index === steps.length - 1 ? 'Start Tug!' : 'Next'} />
      <p className="text-sm text-center text-muted-foreground">
        Want to practise first? <Link href={table === 'mixed' ? '/times-tables' : `/times-tables?table=${table}`} className="underline text-primary font-semibold">Learn and practise first →</Link>
      </p>
    </motion.div>
  )
}
