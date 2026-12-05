'use client'

import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { StepFooter, StepProgress } from '@/components/ui/nav'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import type { Difficulty } from '@/lib/game/types'
import { AGE_BANDS, FESTIVALS, SUBJECTS, type AgeBand, type SubjectId } from '@/lib/quiz/types'
import { festivalsInSeason } from '@/lib/quiz/engine'

export interface QuizSettings {
  band: AgeBand
  subject: SubjectId
  difficulty: Difficulty
  winningDistance: number
}

type Step = 'age' | 'subject' | 'difficulty' | 'distance'

export function QuizSettingsForm({
  onStart,
  onBack,
  isOpen = () => true,
  initialBand,
}: {
  onStart: (s: QuizSettings) => void
  onBack?: () => void
  /** Whether a subject is free, or unlocked by Buddies Pass. */
  isOpen?: (band: AgeBand, subject: SubjectId) => boolean
  /** Start on this age group, e.g. 12+ for a grown-up profile. */
  initialBand?: AgeBand
}) {
  const [lockedNote, setLockedNote] = useState(false)
  const [band, setBand] = useState<AgeBand>(initialBand ?? 'ks1')
  const [subject, setSubject] = useState<SubjectId>('geography')
  const [difficulty, setDifficulty] = useState<Difficulty>('easy')
  const [winningDistance, setWinningDistance] = useState(4)
  const [step, setStep] = useState<Step>('age')

  // Little Learners skip the Robo-speed step: Robo doesn't race them.
  const steps: Step[] = band === 'eyfs' ? ['age', 'subject', 'distance'] : ['age', 'subject', 'difficulty', 'distance']
  const i = steps.indexOf(step)
  const subjects = SUBJECTS.filter(s => s.bands.includes(band))
  const seasonal = useMemo(() => festivalsInSeason().map(f => FESTIVALS[f]), [])

  const chooseBand = (b: AgeBand) => {
    setBand(b)
    const available = SUBJECTS.filter(s => s.bands.includes(b))
    if (!available.some(s => s.id === subject && isOpen(b, s.id))) setSubject((available.find(s => isOpen(b, s.id)) ?? available[0]).id)
    if (b === 'eyfs') setWinningDistance(3)
  }

  const next = () => {
    if (!isOpen(band, subject)) {
      setStep('subject')
      setLockedNote(true)
      return
    }
    if (i < steps.length - 1) setStep(steps[i + 1])
    else onStart({ band, subject, difficulty, winningDistance })
  }
  const back = () => (i > 0 ? setStep(steps[i - 1]) : onBack?.())

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Quiz Tug Settings</h2>
        <StepProgress count={steps.length} index={i} />
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
          {step === 'age' && (
            <>
              <Label className="text-lg block text-center mb-4">How old is the player?</Label>
              {AGE_BANDS.map(b => (
                <button
                  key={b.id}
                  onClick={() => chooseBand(b.id)}
                  className={`w-full p-4 rounded-xl text-left flex items-center gap-4 ${
                    band === b.id ? 'bg-primary/10 border-2 border-primary' : 'bg-card border-2 border-border hover:border-primary/50'
                  }`}
                >
                  <span className="text-2xl font-extrabold text-primary w-16 shrink-0">{b.ages}</span>
                  <span>
                    <span className="font-semibold block">{b.label}</span>
                    <span className="text-sm text-muted-foreground">{b.blurb}</span>
                  </span>
                </button>
              ))}
            </>
          )}

          {step === 'subject' && (
            <>
              <Label className="text-lg block text-center mb-2">Pick a subject</Label>
              <div className="grid grid-cols-2 gap-3">
                {subjects.map(s => {
                  const isSeasonal = s.id === 'festivals' && seasonal.length > 0
                  const open = isOpen(band, s.id)
                  return (
                    <motion.button
                      key={s.id}
                      whileTap={{ scale: 0.96 }}
                      onClick={() => {
                        setLockedNote(!open)
                        if (open) setSubject(s.id)
                      }}
                      aria-label={open ? undefined : `${s.name} (needs Buddies Pass)`}
                      className={`relative p-4 rounded-2xl text-left ${
                        subject === s.id && open ? 'bg-primary/10 border-2 border-primary' : 'bg-card border-2 border-border hover:border-primary/50'
                      } ${open ? '' : 'opacity-60'}`}
                    >
                      {!open && <span className="absolute top-2 right-2 text-lg" aria-hidden>🔒</span>}
                      <span className="text-3xl block mb-1">{s.emoji}</span>
                      <span className="font-semibold block leading-tight">{s.name}</span>
                      <span className="text-xs text-muted-foreground">{s.blurb}</span>
                      {isSeasonal && (
                        <span className="absolute -top-2 -right-2 bg-amber-400 text-amber-950 text-[11px] font-bold px-2 py-0.5 rounded-full shadow">
                          {seasonal[0].emoji} {seasonal[0].name}
                        </span>
                      )}
                    </motion.button>
                  )
                })}
              </div>
              {lockedNote && (
                <p className="text-center text-sm font-semibold text-primary">🔒 That one needs Buddies Pass. Ask a grown-up, or pick another subject.</p>
              )}
            </>
          )}

          {step === 'difficulty' && (
            <>
              <Label className="text-lg block text-center mb-4">How fast is Robo?</Label>
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                  <motion.button
                    key={d}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setDifficulty(d)}
                    className={`px-2 py-5 sm:p-6 rounded-xl text-center min-w-0 capitalize text-lg sm:text-2xl font-bold ${
                      difficulty === d ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-card border-2 border-border hover:border-primary/50'
                    }`}
                  >
                    {d}
                  </motion.button>
                ))}
              </div>
              <p className="text-center text-sm text-muted-foreground">
                Answer correctly before Robo does to pull the rope.
              </p>
            </>
          )}

          {step === 'distance' && (
            <>
              <Label className="text-lg block text-center mb-4">How many pulls to win?</Label>
              <p className="text-center">
                <span className="text-6xl font-bold text-primary">{winningDistance}</span>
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

      <StepFooter onBack={back} onNext={next} last={i === steps.length - 1} nextLabel={i === steps.length - 1 ? 'Start Game' : 'Next'} />
    </motion.div>
  )
}
