'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { RopeVisualization } from '@/components/game/rope-visualization'
import { GameExitNavigation } from '@/components/game/game-exit-navigation'
import { SoloPauseButton } from '@/components/game/solo-pause-button'
import { useSoloPause } from '@/lib/game/use-solo-pause'
import { SessionSummary } from '@/components/game/session-summary'
import { Button } from '@/components/ui/button'
import { SpeakButton, speak } from '@/components/word/word-review'
import { quizSpeech } from '@/lib/speech'
import { Picture } from '@/components/quiz/flag'
import { buildQueue, decideRobo, loadQuestions, serve, type ServedQuestion } from '@/lib/quiz/engine'
import { loadMemory, orderByMemory, remember } from '@/lib/quiz/memory'
import { AGE_BANDS, SUBJECTS, type QuizQuestion } from '@/lib/quiz/types'
import { recordSession, type AnswerRecord, type PersonalBests } from '@/lib/stats'
import { playSound } from '@/lib/sound'
import type { QuizSettings } from './quiz-settings'
import { ReportQuestion } from '@/components/feedback/report-question'
import { GameRating } from '@/components/feedback/game-rating'
import { reportQuestion } from '@/lib/feedback'
import { logPlay, useLogStart } from '@/lib/usage'

const ROBO = { name: 'Robo', avatar: '🤖' }
type Phase = 'loading' | 'countdown' | 'question' | 'result' | 'game_over'

interface Round {
  winner: 'player' | 'ai' | null
  playerAnswer: string | null
}

interface Props {
  settings: QuizSettings
  playerName: string
  playerAvatar: string
}

export function QuizGameClient({ settings, playerName, playerAvatar }: Props) {
  const router = useRouter()
  const usageGame = settings.band === 'adult' ? 'quiz-12plus' : 'quiz'
  useLogStart(usageGame, 'computer')
  const little = settings.band === 'eyfs'
  const subject = SUBJECTS.find(s => s.id === settings.subject)!

  const [phase, setPhase] = useState<Phase>('loading')
  const { paused, pausedRef, gameNow, pause, resume, scheduleRobo, clearRobo } = useSoloPause()
  const [countdown, setCountdown] = useState(3)
  const [served, setServed] = useState<ServedQuestion | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [playerOut, setPlayerOut] = useState(false)
  const [roboWrong, setRoboWrong] = useState(false)
  const [round, setRound] = useState<Round | null>(null)
  const [rope, setRope] = useState(0)
  const [score, setScore] = useState({ player: 0, ai: 0 })
  const [answers, setAnswers] = useState<AnswerRecord[]>([])
  const [missed, setMissed] = useState<QuizQuestion[]>([])
  const [bests, setBests] = useState<PersonalBests | null>(null)

  const queueRef = useRef<QuizQuestion[]>([])
  const posRef = useRef(0)
  const startRef = useRef(0)
  const roundOverRef = useRef(false)
  const playerOutRef = useRef(false)
  const roboWrongRef = useRef(false)
  const ropeRef = useRef(0)
  const startedAtRef = useRef(Date.now())
  const savedRef = useRef(false)

  const nextQuestion = useCallback(() => {
    const queue = queueRef.current
    if (posRef.current >= queue.length) {
      // Ran through the whole bank in one game: go round again, oldest first.
      posRef.current = 0
    }
    const q = queueRef.current[posRef.current++]
    remember(playerName, q.id, null)
    setServed(serve(q))
    setPicked(null)
    setPlayerOut(false)
    setRoboWrong(false)
    setRound(null)
    playerOutRef.current = false
    roboWrongRef.current = false
    roundOverRef.current = false
    setCountdown(little ? 1 : 3)
    setPhase('countdown')
  }, [little, playerName])

  useEffect(() => {
    loadQuestions().then(all => {
      // Unseen questions first, then the oldest; earlier mistakes come back for another go.
      queueRef.current = orderByMemory(buildQueue(all, settings.subject, settings.band), loadMemory(playerName))
      nextQuestion()
    })
  }, [settings.subject, settings.band, nextQuestion, playerName])

  const finishRound = useCallback(
    (winner: 'player' | 'ai' | null, playerAnswer: string | null) => {
      if (roundOverRef.current || !served) return
      roundOverRef.current = true
      clearRobo()
      setRound({ winner, playerAnswer })
      if (winner) {
        const newRope = ropeRef.current + (winner === 'player' ? -1 : 1)
        ropeRef.current = newRope
        setRope(newRope)
        setScore(s => ({ ...s, [winner]: s[winner] + 1 }))
        if (Math.abs(newRope) >= settings.winningDistance) {
          setPhase('game_over')
          return
        }
      }
      setPhase('result')
    },
    [served, settings.winningDistance],
  )

  // Countdown, then show the question (and read it aloud for Little Learners).
  useEffect(() => {
    if (paused || phase !== 'countdown' || !served) return
    const t = setTimeout(() => {
      if (countdown > 1) {
        setCountdown(countdown - 1)
        return
      }
      startRef.current = gameNow()
      setPhase('question')
      if (little) {
        speak(quizSpeech(served.question.prompt, served.options))
      }
      // Robo races older children; Little Learners just answer at their own pace.
      if (!little) {
        const { delayMs, correct } = decideRobo(served, settings.band, settings.difficulty)
        scheduleRobo(() => {
          if (roundOverRef.current) return
          if (correct) finishRound('ai', null)
          else {
            roboWrongRef.current = true
            setRoboWrong(true)
            if (playerOutRef.current) finishRound(null, null)
          }
        }, delayMs)
      }
    }, 750)
    return () => clearTimeout(t)
  }, [phase, countdown, served, little, settings.band, settings.difficulty, finishRound, paused])



  const answer = (option: string) => {
    if (pausedRef.current || phase !== 'question' || !served || playerOutRef.current || roundOverRef.current) return
    const correct = option === served.correct
    remember(playerName, served.question.id, correct)
    setPicked(option)
    setAnswers(a => [
      ...a,
      { item: served.question.prompt + (served.question.picture?.startsWith('flag:') ? ` (${served.question.picture.slice(5)})` : ''), correct, ms: gameNow() - startRef.current, ...(correct ? {} : { answer: served.correct }) },
    ])
    if (correct) {
      playSound('correct')
      finishRound('player', option)
    } else {
      playSound('wrong')
      setMissed(m => (m.some(q => q.id === served.question.id) ? m : [...m, served.question]))
      if (little) {
        // Gentle: Robo gets the pull, and we show the right answer.
        finishRound('ai', option)
      } else {
        playerOutRef.current = true
        setPlayerOut(true)
        if (roboWrongRef.current) finishRound(null, option)
      }
    }
  }

  // Save progress at the end.
  useEffect(() => {
    if (phase !== 'game_over' || savedRef.current) return
    savedRef.current = true
    const bandLabel = AGE_BANDS.find(b => b.id === settings.band)!
    logPlay(usageGame, 'computer', 'finish')
    setBests(
      recordSession(
        { name: playerName, avatar: playerAvatar },
        {
          game: 'quiz',
          subject: subject.name,
          settings: `${subject.name} · ${bandLabel.label} (${bandLabel.ages})`,
          startedAt: startedAtRef.current,
          endedAt: Date.now(),
          result: rope < 0 ? 'win' : 'loss',
          answers,
        },
      ),
    )
  }, [phase, answers, rope, settings.band, subject.name, playerName, playerAvatar])

  const q = served?.question
  const optionGrid = little ? 'grid-cols-3' : served && served.options.length > 3 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'

  return (
    <main className="game-screen min-h-dvh flex flex-col px-3 py-3 sm:px-5 md:px-6 md:py-4">
      <GameExitNavigation finished={phase === 'game_over'} />
      <div className="mb-2 flex justify-end"><SoloPauseButton paused={paused} onPause={pause} onResume={resume} finished={phase === 'game_over'} /></div>
      <div className="game-header flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <span className="text-3xl">{playerAvatar}</span>
          <div>
            <p className="font-bold leading-tight">{playerName}</p>
            <p className="text-sm text-muted-foreground">{score.player} pulls</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-2xl leading-none">{subject.emoji}</p>
          <p className="text-sm font-semibold">{subject.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="font-bold leading-tight">{ROBO.name}</p>
            <p className="text-sm text-muted-foreground">{score.ai} pulls</p>
          </div>
          <span className="text-3xl">{ROBO.avatar}</span>
        </div>
      </div>

      <div className="game-rope mb-2 sm:mb-3">
        <RopeVisualization
          position={rope}
          maxDistance={settings.winningDistance}
          player1Avatar={playerAvatar}
          player2Avatar={ROBO.avatar}
          player1Name={playerName}
          player2Name={ROBO.name}
          isAnimating={phase === 'result'}
        />
      </div>

      <div className="game-play-area flex-1 flex flex-col items-center justify-start w-full max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {phase === 'loading' && (
            <motion.p key="loading" exit={{ opacity: 0 }} className="text-lg text-muted-foreground mt-10">
              Getting questions ready...
            </motion.p>
          )}

          {phase === 'countdown' && (
            <motion.div key={`cd-${q?.id}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.4, opacity: 0 }} className="text-center mt-10">
              <p className="text-2xl text-muted-foreground mb-2">{little ? 'Ready?' : 'Next question!'}</p>
              {!little && (
                <motion.div key={countdown} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-8xl font-bold text-primary">
                  {countdown}
                </motion.div>
              )}
            </motion.div>
          )}

          {(phase === 'question' || phase === 'result' || phase === 'game_over') && served && q && (
            <motion.div key={`q-${q.id}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="w-full flex flex-col items-center">
              <p className="text-xs text-muted-foreground mb-2">{q.topic}</p>
              {q.picture && (
                <div className={`game-picture mb-2 text-center ${q.picture.startsWith('flag:') ? '' : little ? 'text-5xl md:text-6xl leading-tight break-all max-w-md' : 'text-5xl'}`}>
                  <Picture value={q.picture} flagClass="w-28 md:w-36 h-auto" />
                </div>
              )}
              <div className="game-question-heading flex items-start gap-2 mb-3 max-w-xl">
                <h2 className={`font-extrabold text-center ${little ? 'text-3xl' : 'text-2xl md:text-3xl'}`}>{q.prompt}</h2>
                <SpeakButton text={quizSpeech(q.prompt, served.options)} className="shrink-0 mt-1" />
              </div>

              <div className={`grid gap-2 sm:gap-3 w-full ${optionGrid}`}>
                {served.options.map(option => {
                  const showResult = phase !== 'question'
                  const isCorrect = option === served.correct
                  const isPicked = option === picked
                  const [emoji, ...rest] = option.split(' ')
                  const hasEmoji = little && /\p{Extended_Pictographic}|\d\u{FE0F}?\u{20E3}/u.test(emoji)
                  return (
                    <motion.button
                      key={option}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => answer(option)}
                      disabled={phase !== 'question' || playerOut}
                      className={`relative rounded-2xl border-4 font-bold transition-colors ${little ? 'game-choice-button px-2 py-2 sm:p-3' : 'game-choice-button px-3 py-2.5 sm:p-3 text-lg'} ${
                        showResult && isCorrect
                          ? 'bg-green-500 border-green-600 text-white'
                          : isPicked && !isCorrect
                            ? 'bg-red-500 border-red-600 text-white'
                            : 'bg-card border-border hover:border-primary/60'
                      } ${playerOut && !isPicked && phase === 'question' ? 'opacity-50' : ''}`}
                    >
                      {option.startsWith('flag:') ? (
                        <Picture value={option} flagClass="w-24 h-auto mx-auto" />
                      ) : hasEmoji ? (
                        <span className="flex flex-col items-center gap-1">
                          <span className="text-5xl md:text-6xl leading-none">{emoji}</span>
                          <span className="text-base md:text-lg">{rest.join(' ')}</span>
                        </span>
                      ) : (
                        <span className={little ? 'text-3xl' : ''}>{option}</span>
                      )}
                    </motion.button>
                  )
                })}
              </div>

              {phase === 'question' && !little && (
                <p className="mt-4 text-sm font-semibold h-5">
                  {roboWrong && !playerOut && <span className="text-green-600">Robo got it wrong — your chance!</span>}
                  {playerOut && !roboWrong && <span className="text-muted-foreground">Not that one! Will Robo get it?</span>}
                </p>
              )}

              {phase !== 'question' && round && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5 w-full text-center">
                  <p className={`text-2xl font-extrabold mb-2 ${round.winner === 'player' ? 'text-green-600' : round.winner === 'ai' ? 'text-red-500' : 'text-muted-foreground'}`}>
                    {round.winner === 'player'
                      ? little
                        ? ['Well done!', 'Brilliant!', 'Super star!'][score.player % 3]
                        : 'Correct! You pull the rope!'
                      : round.winner === 'ai'
                        ? round.playerAnswer
                          ? little
                            ? 'Good try! Here is the answer.'
                            : 'Not quite — Robo pulls!'
                          : 'Robo was faster!'
                        : 'Nobody got it — the rope stays still.'}
                  </p>
                  {q.fact && (
                    <div className="inline-flex items-start gap-2 text-left max-w-xl bg-amber-50 border-2 border-amber-300 text-amber-950 rounded-xl px-4 py-3 mb-4">
                      <span className="text-xl">💡</span>
                      <p className="text-sm md:text-base">
                        <span className="font-bold">Did you know? </span>
                        {q.fact}
                      </p>
                      <SpeakButton text={q.fact} className="shrink-0" />
                    </div>
                  )}
                  <div className="mb-3">
                    <ReportQuestion key={q.id} onReport={r => void reportQuestion(q.id, r)} />
                  </div>
                  {phase === 'result' && (
                    <div>
                      <Button size="lg" onClick={nextQuestion}>
                        Next question
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'game_over' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="text-center w-full mt-8">
            {rope < 0 ? (
              <>
                <div className="text-6xl mb-2">🏆</div>
                <h2 className="text-4xl font-bold text-green-600 mb-1">You Win!</h2>
                <p className="text-xl text-muted-foreground mb-6">{little ? `Amazing, ${playerName}!` : `Brilliant ${subject.name.toLowerCase()} skills, ${playerName}!`}</p>
              </>
            ) : (
              <>
                <div className="text-6xl mb-2">🤖</div>
                <h2 className="text-4xl font-bold text-red-500 mb-1">Robo Wins!</h2>
                <p className="text-xl text-muted-foreground mb-6">Have another go — you are learning lots!</p>
              </>
            )}
            <div className="space-y-6 mb-8">
              <SessionSummary answers={answers} bests={bests} playerName={playerName} />
              <GameRating game="quiz" mode="computer" />
              {missed.length > 0 && (
                <div className="w-full max-w-lg mx-auto text-left">
                  <h3 className="text-lg font-bold mb-2 text-center">Questions to look at again</h3>
                  <ul className="space-y-2">
                    {missed.map(m => (
                      <li key={m.id} className="bg-card border-2 border-border rounded-xl p-3 text-sm">
                        <p className="font-semibold">
                          {m.prompt} {m.picture?.startsWith('flag:') && <Picture value={m.picture} flagClass="inline-block w-8 h-auto align-middle ml-1" />}
                        </p>
                        <p className="text-green-700 font-bold mt-1">✓ {m.options[0]}</p>
                        {m.fact && <p className="text-muted-foreground mt-1">{m.fact}</p>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <Button size="lg" onClick={() => router.push('/')}>
              Play Again
            </Button>
          </motion.div>
        )}
      </div>
    </main>
  )
}
