'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StepFooter, StepProgress } from '@/components/ui/nav'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import type { Difficulty } from '@/lib/game/types'
import type { WordLength, WinMode, TurnSeconds, WordSettings } from '@/lib/word/engine'

interface WordSettingsProps {
  onStart: (settings: WordSettings) => void
  onBack?: () => void
  /** Playing a friend: there is no computer, so skip the difficulty step. */
  friend?: boolean
}

type Step = 'length' | 'win' | 'timer' | 'difficulty'
const STEPS: Step[] = ['length', 'win', 'timer', 'difficulty']

const LENGTH_OPTIONS: { value: WordLength; label: string; example: string }[] = [
  { value: 3, label: '3 letters', example: 'cat → cot → dot' },
  { value: 4, label: '4 letters', example: 'walk → wall → tall' },
  { value: 5, label: '5 letters', example: 'shell → spell → spill' },
]

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; color: string; hint: string }[] = [
  { value: 'easy', label: 'Easy', color: 'text-green-600', hint: 'The computer knows everyday words and is a bit slow' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-600', hint: 'The computer knows more words and answers faster' },
  { value: 'hard', label: 'Hard', color: 'text-red-600', hint: 'The computer knows every word and tries to trap you' },
]

const optionClass = (selected: boolean) =>
  `p-4 rounded-xl text-left transition-all w-full ${
    selected
      ? 'bg-primary/10 border-2 border-primary'
      : 'bg-card border-2 border-border hover:border-primary/50'
  }`

export function WordSettingsForm({ onStart, onBack, friend = false }: WordSettingsProps) {
  const [wordLength, setWordLength] = useState<WordLength>(4)
  const [winMode, setWinMode] = useState<WinMode>('tug')
  const [winningDistance, setWinningDistance] = useState(3)
  const [turnSeconds, setTurnSeconds] = useState<TurnSeconds>(15)
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [step, setStep] = useState<Step>('length')
  const steps = friend ? STEPS.filter(s => s !== 'difficulty') : STEPS
  const stepIndex = steps.indexOf(step)
  const lastStep = stepIndex === steps.length - 1

  const handleNext = () => {
    if (!lastStep) setStep(steps[stepIndex + 1])
    else onStart({ wordLength, winMode, winningDistance, turnSeconds, difficulty })
  }

  const handleBack = () => {
    if (stepIndex > 0) setStep(steps[stepIndex - 1])
    else onBack?.()
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Word Tug Settings</h2>
        <StepProgress count={steps.length} index={stepIndex} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-4"
        >
          {step === 'length' && (
            <>
              <Label className="text-lg block text-center mb-4">How long are the words?</Label>
              {LENGTH_OPTIONS.map(o => (
                <button key={o.value} onClick={() => setWordLength(o.value)} className={optionClass(wordLength === o.value)}>
                  <span className="font-semibold">{o.label}</span>
                  <p className="text-sm text-muted-foreground">{o.example}</p>
                </button>
              ))}
            </>
          )}

          {step === 'win' && (
            <>
              <Label className="text-lg block text-center mb-4">How do you win?</Label>
              <button onClick={() => setWinMode('tug')} className={optionClass(winMode === 'tug')}>
                <span className="font-semibold">Tug of war</span>
                <p className="text-sm text-muted-foreground">
                  Every mistake lets your opponent pull the rope. Pull them over the line to win.
                </p>
              </button>
              <button onClick={() => setWinMode('sudden-death')} className={optionClass(winMode === 'sudden-death')}>
                <span className="font-semibold">Sudden death</span>
                <p className="text-sm text-muted-foreground">One word chain. The first player to make a mistake loses.</p>
              </button>
              {winMode === 'tug' && (
                <div className="pt-4 px-2">
                  <p className="text-center mb-3">
                    <span className="text-4xl font-bold text-primary">{winningDistance}</span>
                    <span className="text-muted-foreground"> pulls to win</span>
                  </p>
                  <Slider value={[winningDistance]} onValueChange={([v]) => setWinningDistance(v)} min={2} max={7} step={1} />
                  <div className="flex justify-between text-sm text-muted-foreground mt-2">
                    <span>Quick (2)</span>
                    <span>Long (7)</span>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'timer' && (
            <>
              <Label className="text-lg block text-center mb-4">Time for each turn?</Label>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {([10, 15, 20] as TurnSeconds[]).map(s => (
                  <motion.button
                    key={s}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setTurnSeconds(s)}
                    className={`px-2 py-5 sm:p-6 rounded-xl text-center min-w-0 transition-all ${
                      turnSeconds === s
                        ? 'bg-primary text-primary-foreground shadow-lg'
                        : 'bg-card border-2 border-border hover:border-primary/50'
                    }`}
                  >
                    <span className="text-3xl font-bold">{s}</span>
                    <span className="block text-sm">seconds</span>
                  </motion.button>
                ))}
              </div>
            </>
          )}

          {step === 'difficulty' && (
            <>
              <Label className="text-lg block text-center mb-4">How good is the computer?</Label>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {DIFFICULTY_OPTIONS.map(o => (
                  <motion.button
                    key={o.value}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setDifficulty(o.value)}
                    className={`px-2 py-5 sm:p-6 rounded-xl text-center min-w-0 transition-all ${
                      difficulty === o.value
                        ? 'bg-primary text-primary-foreground shadow-lg'
                        : 'bg-card border-2 border-border hover:border-primary/50'
                    }`}
                  >
                    <span className={`text-lg sm:text-2xl font-bold ${difficulty !== o.value ? o.color : ''}`}>{o.label}</span>
                  </motion.button>
                ))}
              </div>
              <p className="text-center text-sm text-muted-foreground">
                {DIFFICULTY_OPTIONS.find(o => o.value === difficulty)?.hint}
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <StepFooter onBack={handleBack} onNext={handleNext} last={lastStep} nextLabel={lastStep ? (friend ? 'Make the game' : 'Start Game') : 'Next'} />
    </motion.div>
  )
}
