'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StepFooter, StepProgress } from '@/components/ui/nav'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import type { Difficulty } from '@/lib/game/types'
import type { ScrambleLevel, ScrambleSettings } from '@/lib/word/scramble'

type Step = 'level' | 'difficulty' | 'distance'
const STEPS: Step[] = ['level', 'difficulty', 'distance']

const LEVELS: { value: ScrambleLevel; label: string; example: string }[] = [
  { value: 'grow', label: '🌱 Growing words', example: 'Start with 3 letters — words get longer as you win' },
  { value: 3, label: '3 letters', example: 'TCA → CAT' },
  { value: 4, label: '4 letters', example: 'KROF → FORK' },
  { value: 5, label: '5 letters', example: 'NAPLT → PLANT' },
  { value: 6, label: '6 letters', example: 'DRANEG → GARDEN' },
]

const DIFFICULTIES: { value: Difficulty; label: string; color: string; hint: string }[] = [
  { value: 'easy', label: 'Easy', color: 'text-green-600', hint: 'Everyday words, and Robo takes its time' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-600', hint: 'Robo is quicker — think fast!' },
  { value: 'hard', label: 'Hard', color: 'text-red-600', hint: 'Robo is speedy. Use your clues wisely!' },
]

const optionClass = (selected: boolean) =>
  `p-4 rounded-xl text-left transition-all w-full ${
    selected ? 'bg-primary/10 border-2 border-primary' : 'bg-card border-2 border-border hover:border-primary/50'
  }`

export function ScrambleSettingsForm({
  onStart,
  onBack,
}: {
  onStart: (s: ScrambleSettings) => void
  onBack?: () => void
}) {
  const [level, setLevel] = useState<ScrambleLevel>('grow')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [winningDistance, setWinningDistance] = useState(4)
  const [step, setStep] = useState<Step>('level')
  const i = STEPS.indexOf(step)

  const next = () => (i < STEPS.length - 1 ? setStep(STEPS[i + 1]) : onStart({ level, difficulty, winningDistance }))
  const back = () => (i > 0 ? setStep(STEPS[i - 1]) : onBack?.())

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Word Scramble Settings</h2>
        <StepProgress count={STEPS.length} index={i} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
          {step === 'level' && (
            <>
              <Label className="text-lg block text-center mb-4">Which words?</Label>
              {LEVELS.map(o => (
                <button key={String(o.value)} onClick={() => setLevel(o.value)} className={optionClass(level === o.value)}>
                  <span className="font-semibold">{o.label}</span>
                  <p className="text-sm text-muted-foreground">{o.example}</p>
                </button>
              ))}
            </>
          )}
          {step === 'difficulty' && (
            <>
              <Label className="text-lg block text-center mb-4">How fast is Robo?</Label>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {DIFFICULTIES.map(o => (
                  <motion.button
                    key={o.value}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setDifficulty(o.value)}
                    className={`px-2 py-5 sm:p-6 rounded-xl text-center min-w-0 ${
                      difficulty === o.value ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-card border-2 border-border hover:border-primary/50'
                    }`}
                  >
                    <span className={`text-lg sm:text-2xl font-bold ${difficulty !== o.value ? o.color : ''}`}>{o.label}</span>
                  </motion.button>
                ))}
              </div>
              <p className="text-center text-sm text-muted-foreground">{DIFFICULTIES.find(o => o.value === difficulty)?.hint}</p>
            </>
          )}
          {step === 'distance' && (
            <>
              <Label className="text-lg block text-center mb-4">How many words to win?</Label>
              <p className="text-center">
                <span className="text-6xl font-bold text-primary">{winningDistance}</span>
                <span className="block text-muted-foreground mt-2">pulls to victory</span>
              </p>
              <div className="px-4 pt-4">
                <Slider value={[winningDistance]} onValueChange={([v]) => setWinningDistance(v)} min={2} max={8} step={1} />
                <div className="flex justify-between text-sm text-muted-foreground mt-2">
                  <span>Quick (2)</span>
                  <span>Long (8)</span>
                </div>
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <StepFooter onBack={back} onNext={next} last={step === 'distance'} nextLabel={step === 'distance' ? 'Start Game' : 'Next'} />
    </motion.div>
  )
}
