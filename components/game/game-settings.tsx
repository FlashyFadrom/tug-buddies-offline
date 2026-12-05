'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StepFooter, StepProgress } from '@/components/ui/nav'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Slider } from '@/components/ui/slider'
import type { MathsType, Difficulty } from '@/lib/game/types'

interface GameSettingsProps {
  onStart: (settings: {
    mathsType: MathsType
    difficulty: Difficulty
    winningDistance: number
  }) => void
  onBack?: () => void
  showBack?: boolean
}

const MATHS_OPTIONS: { value: MathsType; label: string; description: string }[] = [
  { value: 'addition', label: 'Addition', description: 'Practice adding numbers' },
  { value: 'subtraction', label: 'Subtraction', description: 'Practice taking away' },
  { value: 'multiplication', label: 'Multiplication', description: 'Practice times tables' },
  { value: 'division', label: 'Division', description: 'Practice dividing' },
  { value: 'mixed', label: 'Mixed', description: 'All types of maths' },
]

const DIFFICULTY_OPTIONS: { value: Difficulty; label: string; color: string }[] = [
  { value: 'easy', label: 'Easy', color: 'text-green-600' },
  { value: 'medium', label: 'Medium', color: 'text-yellow-600' },
  { value: 'hard', label: 'Hard', color: 'text-red-600' },
]

export function GameSettings({ onStart, onBack, showBack = true }: GameSettingsProps) {
  const [mathsType, setMathsType] = useState<MathsType>('mixed')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [winningDistance, setWinningDistance] = useState(5)
  const [step, setStep] = useState<'maths' | 'difficulty' | 'distance'>('maths')
  
  const handleNext = () => {
    if (step === 'maths') setStep('difficulty')
    else if (step === 'difficulty') setStep('distance')
    else onStart({ mathsType, difficulty, winningDistance })
  }
  
  const handleBack = () => {
    if (step === 'difficulty') setStep('maths')
    else if (step === 'distance') setStep('difficulty')
    else onBack?.()
  }
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md mx-auto"
    >
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-foreground mb-2">Tug of Sums Settings</h2>
        <StepProgress count={['maths', 'difficulty', 'distance'].length} index={['maths', 'difficulty', 'distance'].indexOf(step)} />
      </div>
      
      <AnimatePresence mode="wait">
        {step === 'maths' && (
          <motion.div
            key="maths"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            <Label className="text-lg block text-center mb-4">
              What type of maths?
            </Label>
            <RadioGroup
              value={mathsType}
              onValueChange={(v) => setMathsType(v as MathsType)}
              className="space-y-3"
            >
              {MATHS_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`
                    flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all
                    ${mathsType === option.value 
                      ? 'bg-primary/10 border-2 border-primary' 
                      : 'bg-card border-2 border-border hover:border-primary/50'}
                  `}
                >
                  <RadioGroupItem value={option.value} id={option.value} />
                  <div className="flex-1">
                    <span className="font-semibold">{option.label}</span>
                    <p className="text-sm text-muted-foreground">{option.description}</p>
                  </div>
                </label>
              ))}
            </RadioGroup>
          </motion.div>
        )}
        
        {step === 'difficulty' && (
          <motion.div
            key="difficulty"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Label className="text-lg block text-center mb-4">
              How hard should it be?
            </Label>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {DIFFICULTY_OPTIONS.map((option) => (
                <motion.button
                  key={option.value}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setDifficulty(option.value)}
                  className={`
                    px-2 py-5 sm:p-6 rounded-xl text-center min-w-0 transition-all
                    ${difficulty === option.value 
                      ? 'bg-primary text-primary-foreground shadow-lg' 
                      : 'bg-card border-2 border-border hover:border-primary/50'}
                  `}
                >
                  <span className={`text-lg sm:text-2xl font-bold ${difficulty !== option.value ? option.color : ''}`}>
                    {option.label}
                  </span>
                </motion.button>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground">
              {difficulty === 'easy' && 'Numbers 1-10, perfect for beginners'}
              {difficulty === 'medium' && 'Numbers 10-50, a good challenge'}
              {difficulty === 'hard' && 'Numbers 50-100, for maths champions'}
            </p>
          </motion.div>
        )}
        
        {step === 'distance' && (
          <motion.div
            key="distance"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <Label className="text-lg block text-center mb-4">
              How many points to win?
            </Label>
            <div className="text-center">
              <span className="text-6xl font-bold text-primary">{winningDistance}</span>
              <p className="text-muted-foreground mt-2">points to victory</p>
            </div>
            <div className="px-4">
              <Slider
                value={[winningDistance]}
                onValueChange={([v]) => setWinningDistance(v)}
                min={3}
                max={10}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-muted-foreground mt-2">
                <span>Quick (3)</span>
                <span>Long (10)</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <StepFooter onBack={showBack || step !== 'maths' ? handleBack : undefined} onNext={handleNext} last={step === 'distance'} nextLabel={step === 'distance' ? 'Start Game' : 'Next'} />
    </motion.div>
  )
}
