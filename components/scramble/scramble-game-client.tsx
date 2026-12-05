'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { RopeVisualization } from '@/components/game/rope-visualization'
import { GameExitNavigation } from '@/components/game/game-exit-navigation'
import { SoloPauseButton } from '@/components/game/solo-pause-button'
import { useSoloPause } from '@/lib/game/use-solo-pause'
import { SessionSummary } from '@/components/game/session-summary'
import { Button } from '@/components/ui/button'
import { WordReview, MeaningText, SpeakButton, speak, useMeanings, type ReviewTag } from '@/components/word/word-review'
import { loadDictionary, type Dictionary } from '@/lib/word/engine'
import {
  isValidAnswer,
  lengthFor,
  pickScrambleWord,
  roboSolveTime,
  scrambleLetters,
  type ScrambleSettings,
} from '@/lib/word/scramble'
import { recordSession, type AnswerRecord, type PersonalBests } from '@/lib/stats'
import { GameRating } from '@/components/feedback/game-rating'
import { logPlay, useLogStart } from '@/lib/usage'

const ROBO = { name: 'Robo Words', avatar: '🤖' }
type Phase = 'loading' | 'countdown' | 'playing' | 'result' | 'game_over'

interface RoundResult {
  winner: 'player' | 'ai'
  word: string
  /** What the player made, if it was a different valid word (e.g. "pots" for "stop"). */
  guess?: string
}

interface Props {
  settings: ScrambleSettings
  playerName: string
  playerAvatar: string
}

export function ScrambleGameClient({ settings, playerName, playerAvatar }: Props) {
  useLogStart('scramble', 'computer')
  const router = useRouter()
  const [dict, setDict] = useState<Dictionary | null>(null)
  const [phase, setPhase] = useState<Phase>('loading')
  const { paused, gameNow, pause, resume } = useSoloPause()
  const [countdown, setCountdown] = useState(3)
  const [word, setWord] = useState('')
  const [letters, setLetters] = useState<string[]>([])
  /** Indexes into `letters`, in the order placed in the answer slots. */
  const [picked, setPicked] = useState<number[]>([])
  const [revealed, setRevealed] = useState(0)
  const [clueShown, setClueShown] = useState(false)
  const [shake, setShake] = useState(0)
  const [rope, setRope] = useState(0)
  const [solved, setSolved] = useState(0)
  const [roboSolved, setRoboSolved] = useState(0)
  const [streak, setStreak] = useState(0)
  const [result, setResult] = useState<RoundResult | null>(null)
  const [now, setNow] = useState(0)
  const [answers, setAnswers] = useState<AnswerRecord[]>([])
  const [history, setHistory] = useState<{ word: string; tag: ReviewTag }[]>([])
  const [bests, setBests] = useState<PersonalBests | null>(null)

  const roundStartRef = useRef(0)
  const roboTimeRef = useRef(0)
  const usedRef = useRef(new Set<string>())
  const resolvedRef = useRef(false)
  const startedAtRef = useRef(Date.now())
  const savedRef = useRef(false)

  const meanings = useMeanings(word ? [word, ...(result?.guess ? [result.guess] : [])] : [])

  const newRound = useCallback(
    (d: Dictionary, solvedSoFar: number) => {
      const length = lengthFor(settings.level, solvedSoFar)
      const w = pickScrambleWord(d, length, settings.difficulty, usedRef.current)
      usedRef.current.add(w)
      setWord(w)
      setLetters(scrambleLetters(w, d))
      setPicked([])
      setRevealed(0)
      setClueShown(false)
      setResult(null)
      resolvedRef.current = false
      setCountdown(3)
      setPhase('countdown')
    },
    [settings.level, settings.difficulty],
  )

  useEffect(() => {
    loadDictionary().then(d => {
      setDict(d)
      newRound(d, 0)
    })
  }, [newRound])

  // Countdown, then start the clocks.
  useEffect(() => {
    if (paused || phase !== 'countdown') return
    const t = setTimeout(() => {
      if (countdown > 1) setCountdown(countdown - 1)
      else {
        roundStartRef.current = gameNow()
        roboTimeRef.current = roboSolveTime(word.length, settings.difficulty)
        setNow(gameNow())
        setPhase('playing')
      }
    }, 700)
    return () => clearTimeout(t)
  }, [phase, countdown, word, settings.difficulty, paused, gameNow])

  const finishRound = useCallback(
    (winner: 'player' | 'ai', guess?: string) => {
      if (resolvedRef.current) return
      resolvedRef.current = true
      const ms = gameNow() - roundStartRef.current
      setResult({ winner, word, ...(guess && guess !== word ? { guess } : {}) })
      setAnswers(a => [...a, winner === 'player' ? { item: word, correct: true, ms } : { item: word, correct: false, ms, answer: word }])
      setHistory(h => [...h, { word, tag: winner === 'player' ? 'you' : 'missed' }])
      if (winner === 'player') {
        setSolved(s => s + 1)
        setStreak(s => s + 1)
        speak(guess ?? word)
      } else {
        setRoboSolved(s => s + 1)
        setStreak(0)
      }
      const newRope = rope + (winner === 'player' ? -1 : 1)
      setRope(newRope)
      setPhase(Math.abs(newRope) >= settings.winningDistance ? 'game_over' : 'result')
    },
    [word, rope, settings.winningDistance],
  )

  // Robo's clock: when it runs out, Robo solves the word.
  useEffect(() => {
    if (paused || phase !== 'playing') return
    const tick = () => {
      const t = gameNow()
      setNow(t)
      if (t - roundStartRef.current >= roboTimeRef.current) finishRound('ai')
    }
    const i = setInterval(tick, 150)
    return () => clearInterval(i)
  }, [phase, finishRound, paused, gameNow])

  // Check the answer once every slot is filled.
  useEffect(() => {
    if (paused || phase !== 'playing' || !dict || picked.length !== word.length) return
    const guess = picked.map(i => letters[i]).join('')
    if (isValidAnswer(guess, word, dict)) {
      finishRound('player', guess)
    } else {
      setShake(s => s + 1)
      const t = setTimeout(() => setPicked(p => p.slice(0, revealed)), 450)
      return () => clearTimeout(t)
    }
  }, [picked, phase, dict, word, letters, revealed, finishRound, paused])

  const pickTile = useCallback(
    (index: number) => {
      if (paused || phase !== 'playing' || picked.includes(index) || picked.length >= word.length) return
      setPicked(p => [...p, index])
    },
    [phase, picked, word.length, paused],
  )

  const unpickLast = useCallback(() => {
    if (paused || phase !== 'playing') return
    setPicked(p => (p.length > revealed ? p.slice(0, -1) : p))
  }, [phase, revealed, paused])

  const unpickSlot = (slot: number) => {
    if (paused || phase !== 'playing' || slot < revealed) return
    setPicked(p => p.slice(0, slot))
  }

  const shuffleTiles = () => {
    if (paused || phase !== 'playing') return
    // Keep tiles already in the answer where they are; shuffle only the rest visually.
    const order = letters.map((_, i) => i)
    const free = order.filter(i => !picked.includes(i))
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[free[i], free[j]] = [free[j], free[i]]
    }
    const newLetters = [...letters]
    const freeSorted = [...free].sort((a, b) => a - b)
    freeSorted.forEach((pos, k) => {
      newLetters[pos] = letters[free[k]]
    })
    setLetters(newLetters)
  }

  // Reveal the next letter of the word in its place.
  const revealLetter = () => {
    if (paused || phase !== 'playing' || revealed >= word.length - 1) return
    const r = revealed + 1
    const usedIdx = new Set<number>()
    const lockedPicks: number[] = []
    for (let k = 0; k < r; k++) {
      const idx = letters.findIndex((ch, i) => ch === word[k] && !usedIdx.has(i))
      usedIdx.add(idx)
      lockedPicks.push(idx)
    }
    setRevealed(r)
    setPicked(lockedPicks)
  }

  // Physical keyboard: type letters, Backspace to undo.
  useEffect(() => {
    if (paused || phase !== 'playing') return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (/^[a-z]$/.test(key)) {
        const idx = letters.findIndex((ch, i) => ch === key && !picked.includes(i))
        if (idx >= 0) pickTile(idx)
      } else if (key === 'backspace') unpickLast()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, letters, picked, pickTile, unpickLast, paused])

  // Save progress when the game ends.
  useEffect(() => {
    if (phase !== 'game_over' || savedRef.current) return
    savedRef.current = true
    const levelLabel = settings.level === 'grow' ? 'Growing words' : `${settings.level} letters`
    const diff = settings.difficulty[0].toUpperCase() + settings.difficulty.slice(1)
    logPlay('scramble', 'computer', 'finish')
    setBests(
      recordSession(
        { name: playerName, avatar: playerAvatar },
        {
          game: 'scramble',
          settings: `${levelLabel} · ${diff}`,
          startedAt: startedAtRef.current,
          endedAt: Date.now(),
          result: rope < 0 ? 'win' : 'loss',
          answers,
        },
      ),
    )
  }, [phase, answers, rope, settings, playerName, playerAvatar])

  const roboFraction = phase === 'playing' && roboTimeRef.current ? Math.min(1, ((paused ? gameNow() : now) - roundStartRef.current) / roboTimeRef.current) : 0
  const clue = meanings[word]
  // Hide the answer if the meaning happens to contain it.
  const clueText = useMemo(() => {
    if (!clue) return null
    const hide = (t?: string) => t?.replace(new RegExp(word, 'gi'), '____')
    return { ...clue, definition: hide(clue.definition)!, example: hide(clue.example), base: undefined }
  }, [clue, word])

  const slots = Array.from({ length: word.length }, (_, k) => (picked[k] !== undefined ? letters[picked[k]] : ''))

  return (
    <main className="game-screen min-h-dvh flex flex-col px-3 py-3 sm:px-5 md:px-6 md:py-4">
      <GameExitNavigation finished={phase === 'game_over'} />
      <div className="mb-2 flex justify-end"><SoloPauseButton paused={paused} onPause={pause} onResume={resume} finished={phase === 'game_over'} /></div>
      <div className="game-header flex justify-between items-center mb-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{playerAvatar}</span>
          <div>
            <p className="font-bold">{playerName}</p>
            <p className="text-sm text-muted-foreground">{solved} solved</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Word Scramble</p>
          {streak >= 2 ? (
            <motion.p key={streak} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="text-lg font-extrabold text-orange-500">
              🔥 {streak} in a row!
            </motion.p>
          ) : (
            <p className="text-sm font-semibold">{settings.winningDistance} pulls to win</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-bold">{ROBO.name}</p>
            <p className="text-sm text-muted-foreground">{roboSolved} solved</p>
          </div>
          <span className="text-3xl">{ROBO.avatar}</span>
        </div>
      </div>

      <div className="game-rope my-2 sm:my-3">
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
            <motion.p key="loading" exit={{ opacity: 0 }} className="text-lg text-muted-foreground">
              Mixing up letters...
            </motion.p>
          )}

          {phase === 'countdown' && (
            <motion.div key={`cd-${word}`} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.5, opacity: 0 }} className="text-center">
              <p className="text-2xl text-muted-foreground mb-2">{word.length}-letter word coming up!</p>
              <motion.div key={countdown} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-8xl font-bold text-primary">
                {countdown}
              </motion.div>
            </motion.div>
          )}

          {phase === 'playing' && (
            <motion.div key={`play-${word}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="w-full flex flex-col items-center">
              {/* Robo's progress */}
              <div className="w-full max-w-sm mb-3">
                <div className="flex justify-between text-sm text-muted-foreground mb-1">
                  <span>{ROBO.avatar} Robo is solving...</span>
                  <span>{roboFraction > 0.75 ? 'Hurry!' : ''}</span>
                </div>
                <div className="h-3 bg-secondary rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-[width] duration-150 ease-linear ${roboFraction > 0.75 ? 'bg-red-500' : 'bg-orange-400'}`}
                    style={{ width: `${roboFraction * 100}%` }}
                  />
                </div>
              </div>

              {/* Answer slots */}
              <motion.div key={shake} animate={shake ? { x: [0, -12, 12, -8, 8, 0] } : {}} transition={{ duration: 0.4 }} className="game-answer-slots flex gap-2 md:gap-3 mb-3 sm:mb-4">
                {slots.map((ch, k) => (
                  <button
                    key={k}
                    onClick={() => unpickSlot(k)}
                    aria-label={`Answer slot ${k + 1}${ch ? `: ${ch}` : ''}`}
                    className={`game-letter-slot w-11 h-12 sm:w-14 sm:h-16 rounded-xl text-3xl md:text-4xl font-extrabold uppercase border-4 border-dashed flex items-center justify-center ${
                      k < revealed
                        ? 'bg-amber-100 border-amber-400 text-amber-800 border-solid'
                        : ch
                          ? 'bg-primary text-primary-foreground border-primary border-solid'
                          : 'bg-card border-border'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </motion.div>

              {/* Jumbled letter tiles */}
              <div className="flex flex-wrap justify-center gap-2 md:gap-3 mb-3 sm:mb-4">
                {letters.map((ch, i) => {
                  const used = picked.includes(i)
                  return (
                    <motion.button
                      key={`${i}-${ch}`}
                      layout
                      initial={{ y: -30, opacity: 0, rotate: -10 + Math.random() * 20 }}
                      animate={{ y: 0, opacity: used ? 0.15 : 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 15, delay: i * 0.05 }}
                      whileTap={{ scale: 0.85 }}
                      onClick={() => pickTile(i)}
                      disabled={used}
                      aria-label={`Letter ${ch}`}
                      className="game-letter-tile w-12 h-12 sm:w-14 sm:h-14 rounded-2xl text-3xl font-extrabold uppercase bg-gradient-to-b from-violet-400 to-violet-600 text-white shadow-lg shadow-violet-500/30 border-b-4 border-violet-800"
                    >
                      {ch}
                    </motion.button>
                  )
                })}
              </div>

              {/* Helpers */}
              <div className="flex flex-wrap justify-center gap-2 mb-2 sm:mb-3">
                <Button variant="outline" onClick={unpickLast} disabled={picked.length <= revealed}>
                  ⌫ Undo
                </Button>
                <Button variant="outline" onClick={shuffleTiles}>
                  🔀 Shuffle
                </Button>
                <Button variant="outline" onClick={() => setClueShown(true)} disabled={clueShown}>
                  💡 Clue
                </Button>
                <Button variant="outline" onClick={revealLetter} disabled={revealed >= word.length - 1}>
                  ✨ Reveal a letter
                </Button>
              </div>

              {clueShown && clueText && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md bg-amber-50 border-2 border-amber-300 rounded-xl px-4 py-3 text-sm text-amber-900">
                  <span className="font-bold mr-1">💡 Clue:</span>
                  <MeaningText meaning={clueText} />
                </motion.div>
              )}
            </motion.div>
          )}

          {(phase === 'result' || phase === 'game_over') && result && (
            <motion.div key={`result-${word}`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full flex flex-col items-center text-center">
              {result.winner === 'player' && <Celebration />}
              <p className={`text-2xl font-bold mb-3 ${result.winner === 'player' ? 'text-green-600' : 'text-red-600'}`}>
                {result.winner === 'player'
                  ? ['Brilliant!', 'You got it!', 'Super speller!', 'Amazing!'][solved % 4]
                  : `${ROBO.name} got there first!`}
              </p>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex gap-1">
                  {(result.guess ?? result.word).split('').map((ch, k) => (
                    <motion.span
                      key={k}
                      initial={{ rotateY: 90 }}
                      animate={{ rotateY: 0 }}
                      transition={{ delay: k * 0.08 }}
                      className="w-11 h-12 md:w-14 md:h-16 rounded-xl bg-green-500 text-white text-2xl md:text-3xl font-extrabold uppercase flex items-center justify-center"
                    >
                      {ch}
                    </motion.span>
                  ))}
                </div>
                <SpeakButton text={result.guess ?? result.word} />
              </div>
              {result.guess && (
                <p className="text-sm text-muted-foreground mb-2">
                  Nice! Robo&apos;s word was <span className="font-bold uppercase">{result.word}</span> — yours works too.
                </p>
              )}
              <p className="max-w-md text-sm leading-snug mb-6 bg-card border-2 border-border rounded-xl px-4 py-3">
                <MeaningText meaning={meanings[result.guess ?? result.word]} />
              </p>
              {phase === 'result' && dict && (
                <Button size="lg" onClick={() => newRound(dict, solved)}>
                  Next word
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {phase === 'game_over' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="text-center w-full mt-6">
            {rope < 0 ? (
              <>
                <div className="text-6xl mb-2">🏆</div>
                <h2 className="text-4xl font-bold text-green-600 mb-2">You Win!</h2>
                <p className="text-xl text-muted-foreground mb-6">Fantastic unscrambling, {playerName}!</p>
              </>
            ) : (
              <>
                <div className="text-6xl mb-2">🤖</div>
                <h2 className="text-4xl font-bold text-red-600 mb-2">{ROBO.name} Wins!</h2>
                <p className="text-xl text-muted-foreground mb-6">So close — try again!</p>
              </>
            )}
            <div className="space-y-8 mb-8">
              <SessionSummary answers={answers} bests={bests} playerName={playerName} />
              <GameRating game="scramble" mode="computer" />
              <WordReview title="Words from this game" items={history} />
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

/** A quick burst of stars when the child solves a word. */
function Celebration() {
  const pieces = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ i, x: (Math.random() - 0.5) * 320, y: -80 - Math.random() * 160, emoji: ['⭐', '✨', '🎉', '🌟'][i % 4] })),
    [],
  )
  return (
    <div className="relative h-0 w-full pointer-events-none" aria-hidden>
      {pieces.map(p => (
        <motion.span
          key={p.i}
          className="absolute left-1/2 top-0 text-2xl"
          initial={{ x: 0, y: 40, opacity: 1, scale: 0.5 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 1.3 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
        >
          {p.emoji}
        </motion.span>
      ))}
    </div>
  )
}
