'use client'

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { RopeVisualization } from '@/components/game/rope-visualization'
import { GameExitNavigation } from '@/components/game/game-exit-navigation'
import { SoloPauseButton } from '@/components/game/solo-pause-button'
import { useSoloPause } from '@/lib/game/use-solo-pause'
import { Button } from '@/components/ui/button'
import { SessionSummary } from '@/components/game/session-summary'
import { WordReview, MeaningText, SpeakButton, useMeanings, type ReviewTag } from '@/components/word/word-review'
import { recordSession, type AnswerRecord, type PersonalBests } from '@/lib/stats'
import {
  loadDictionary,
  checkMove,
  possibleMoves,
  pickStartWord,
  decideAIMove,
  changedPositions,
  MISTAKE_TEXT,
  type Dictionary,
  type MistakeReason,
  type Side,
  type WordSettings,
} from '@/lib/word/engine'
import { GameRating } from '@/components/feedback/game-rating'
import { logPlay, useLogStart } from '@/lib/usage'

interface WordGameClientProps {
  settings: WordSettings
  playerName: string
  playerAvatar: string
}

const AI = { name: 'Robo Words', avatar: '🤖' }
const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

type Phase = 'loading' | 'countdown' | 'turn' | 'point' | 'game_over'

interface ChainLink {
  word: string
  by: Side | 'start'
}

interface Mistake {
  by: Side
  reason: MistakeReason
  attempt: string | null
  /** The word the mistake was made on, for suggestions. */
  from: string
  used: string[]
}

interface State {
  phase: Phase
  countdown: number
  chain: ChainLink[]
  turn: Side
  deadline: number
  rope: number
  words: Record<Side, number>
  mistake: Mistake | null
  winner: Side | null
  /** Chains from earlier rounds, for the end-of-game word review. */
  history: ChainLink[][]
  /** The player's answers with timings, for progress tracking. */
  answers: AnswerRecord[]
  /** Correct words the player missed (one suggestion per mistake). */
  missed: string[]
}

type Action =
  | { type: 'new_round'; word: string; starter: Side }
  | { type: 'countdown_tick'; now: number }
  | { type: 'play'; by: Side; word: string; now: number }
  | { type: 'mistake'; by: Side; reason: MistakeReason; attempt: string | null; now: number; suggestion?: string }

const wordCount = (n: number) => `${n} ${n === 1 ? 'word' : 'words'}`

const other = (s: Side): Side => (s === 'player' ? 'ai' : 'player')

function makeReducer(settings: WordSettings) {
  return function reducer(state: State, action: Action): State {
    switch (action.type) {
      case 'new_round':
        return {
          ...state,
          history: state.chain.length ? [...state.history, state.chain] : state.history,
          phase: 'countdown',
          countdown: 3,
          chain: [{ word: action.word, by: 'start' }],
          turn: action.starter,
          mistake: null,
        }
      case 'countdown_tick': {
        if (state.phase !== 'countdown') return state
        if (state.countdown > 1) return { ...state, countdown: state.countdown - 1 }
        return { ...state, phase: 'turn', deadline: action.now + settings.turnSeconds * 1000 }
      }
      case 'play': {
        if (state.phase !== 'turn' || state.turn !== action.by) return state
        const turnStart = state.deadline - settings.turnSeconds * 1000
        return {
          ...state,
          answers:
            action.by === 'player'
              ? [...state.answers, { item: action.word, correct: true, ms: action.now - turnStart }]
              : state.answers,
          chain: [...state.chain, { word: action.word, by: action.by }],
          words: { ...state.words, [action.by]: state.words[action.by] + 1 },
          turn: other(action.by),
          deadline: action.now + settings.turnSeconds * 1000,
        }
      }
      case 'mistake': {
        if (state.phase !== 'turn' || state.turn !== action.by) return state
        const mistake: Mistake = {
          by: action.by,
          reason: action.reason,
          attempt: action.attempt,
          from: state.chain[state.chain.length - 1].word,
          used: state.chain.map(c => c.word),
        }
        const winner = other(action.by)
        const tracked =
          action.by === 'player'
            ? {
                answers: [
                  ...state.answers,
                  {
                    item: action.attempt ?? '(no word)',
                    correct: false,
                    ms: Math.min(action.now, state.deadline) - (state.deadline - settings.turnSeconds * 1000),
                    ...(action.suggestion ? { answer: action.suggestion } : {}),
                  },
                ],
                missed: action.suggestion ? [...state.missed, action.suggestion] : state.missed,
              }
            : {}
        if (settings.winMode === 'sudden-death') {
          return { ...state, ...tracked, phase: 'game_over', mistake, winner }
        }
        // The player pulls left (negative), the computer pulls right (positive).
        const rope = state.rope + (winner === 'player' ? -1 : 1)
        if (Math.abs(rope) >= settings.winningDistance) {
          return { ...state, ...tracked, phase: 'game_over', rope, mistake, winner }
        }
        return { ...state, ...tracked, phase: 'point', rope, mistake }
      }
    }
  }
}

const initialState: State = {
  phase: 'loading',
  countdown: 3,
  chain: [],
  turn: 'player',
  deadline: 0,
  rope: 0,
  words: { player: 0, ai: 0 },
  mistake: null,
  winner: null,
  history: [],
  answers: [],
  missed: [],
}

export function WordGameClient({ settings, playerName, playerAvatar }: WordGameClientProps) {
  useLogStart('word-tug', 'computer')
  const router = useRouter()
  const reducer = useMemo(() => makeReducer(settings), [settings])
  const [state, dispatch] = useReducer(reducer, initialState)
  const { paused, gameNow, pause, resume } = useSoloPause()
  const [dictionary, setDictionary] = useState<Dictionary | null>(null)
  const [now, setNow] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [draft, setDraft] = useState('')
  const [startWordsSeen] = useState(() => new Set<string>())

  const dict = dictionary?.[settings.wordLength]
  const currentWord = state.chain.length ? state.chain[state.chain.length - 1].word : ''
  const used = useMemo(() => new Set(state.chain.map(c => c.word)), [state.chain])
  const isPlayerTurn = !paused && state.phase === 'turn' && state.turn === 'player'
  const [focusWord, setFocusWord] = useState<string | null>(null)
  const [bests, setBests] = useState<PersonalBests | null>(null)
  const savedRef = useRef(false)
  const startedAtRef = useRef(Date.now())
  const roboPlan = useRef<{key: string; word: string | null; due: number} | null>(null)

  // Words the player could have played from a given word (everyday words first).
  const suggestFor = useCallback(
    (from: string, usedWords: Iterable<string>) => {
      if (!dict) return []
      const usedSet = new Set(usedWords)
      const common = possibleMoves(from, usedSet, dict, 2)
      return (common.length ? common : possibleMoves(from, usedSet, dict)).slice(0, 3)
    },
    [dict],
  )

  const startRound = useCallback(
    (starter: Side) => {
      if (!dict) return
      const word = pickStartWord(dict, startWordsSeen)
      startWordsSeen.add(word)
      dispatch({ type: 'new_round', word, starter })
    },
    [dict, startWordsSeen],
  )

  // Load the word list, then start the first round with the player going first.
  useEffect(() => {
    let cancelled = false
    loadDictionary().then(d => {
      if (!cancelled) setDictionary(d)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (dict && state.phase === 'loading') startRound('player')
  }, [dict, state.phase, startRound])

  // Countdown before each word.
  useEffect(() => {
    if (paused || state.phase !== 'countdown') return
    const t = setTimeout(() => dispatch({ type: 'countdown_tick', now: gameNow() }), 800)
    return () => clearTimeout(t)
  }, [state.phase, state.countdown, paused, gameNow])

  // Turn clock: whoever's turn it is loses the point when time runs out.
  useEffect(() => {
    if (paused || state.phase !== 'turn') return
    const tick = () => {
      const t = gameNow()
      setNow(t)
      if (t >= state.deadline) {
        dispatch({
          type: 'mistake',
          by: state.turn,
          reason: 'timeout',
          attempt: null,
          now: t,
          suggestion: state.turn === 'player' ? suggestFor(currentWord, used)[0] : undefined,
        })
      }
    }
    tick()
    const i = setInterval(tick, 200)
    return () => clearInterval(i)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.turn, state.deadline, paused, gameNow])

  // Computer's turn.
  useEffect(() => {
    if (paused || state.phase !== 'turn' || state.turn !== 'ai' || !dict) return
    const key = state.chain.map(item => item.word).join('/') + ':' + state.rope
    if (roboPlan.current?.key !== key) {
      const decision = decideAIMove(currentWord, used, dict, settings.difficulty, settings.turnSeconds)
      roboPlan.current = { key, word: decision.word, due: gameNow() + decision.delayMs }
    }
    const plan = roboPlan.current
    const t = setTimeout(() => {
      if (plan.word) dispatch({ type: 'play', by: 'ai', word: plan.word, now: gameNow() })
      else dispatch({ type: 'mistake', by: 'ai', reason: 'stuck', attempt: null, now: gameNow() })
    }, Math.max(0, plan.due - gameNow()))
    return () => clearTimeout(t)
    // Re-run only when a new turn starts (chain grows or a new round begins).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.turn, state.chain.length, dict, paused, gameNow])

  // Reset the letter editor whenever the word on the table changes.
  useEffect(() => {
    setDraft(currentWord)
    setSelected(null)
  }, [currentWord, state.phase])

  const changes = draft && currentWord ? changedPositions(currentWord, draft) : []
  const canSubmit = isPlayerTurn && changes.length === 1

  const selectTile = useCallback(
    (index: number) => {
      if (!isPlayerTurn) return
      // Only one letter may change: picking a new tile undoes the previous edit.
      setDraft(currentWord)
      setSelected(index)
    },
    [isPlayerTurn, currentWord],
  )

  const typeLetter = useCallback(
    (letter: string) => {
      if (!isPlayerTurn || selected === null) return
      setDraft(currentWord.slice(0, selected) + letter + currentWord.slice(selected + 1))
    },
    [isPlayerTurn, selected, currentWord],
  )

  const submit = useCallback(() => {
    if (!canSubmit || !dict) return
    const result = checkMove(currentWord, draft, used, dict)
    if (result.ok) dispatch({ type: 'play', by: 'player', word: draft, now: gameNow() })
    else
      dispatch({
        type: 'mistake',
        by: 'player',
        reason: result.reason,
        attempt: draft,
        now: gameNow(),
        suggestion: suggestFor(currentWord, used)[0],
      })
  }, [canSubmit, dict, currentWord, draft, used, suggestFor])

  // Physical keyboard support.
  useEffect(() => {
    if (!isPlayerTurn) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (/^[a-z]$/.test(key)) typeLetter(key)
      else if (key === 'enter') submit()
      else if (key === 'arrowleft') selectTile(Math.max(0, (selected ?? 1) - 1))
      else if (key === 'arrowright') selectTile(Math.min(currentWord.length - 1, (selected ?? -1) + 1))
      else if (key === 'backspace' || key === 'escape') setDraft(currentWord)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isPlayerTurn, typeLetter, submit, selectTile, selected, currentWord])

  const timeLeft = Math.max(0, state.deadline - (paused ? gameNow() : now))
  const timeFraction = timeLeft / (settings.turnSeconds * 1000)

  // Words the player could have used, shown after their mistake.
  const suggestions = useMemo(() => {
    const m = state.mistake
    if (!m || m.by !== 'player') return []
    return suggestFor(m.from, m.used)
  }, [state.mistake, suggestFor])

  // Meaning of the latest word (or one the child tapped) during play.
  const latestPlayed = [...state.chain].reverse().find(c => c.by !== 'start')?.word ?? null
  const shownWord = focusWord && used.has(focusWord) ? focusWord : latestPlayed
  const liveMeanings = useMeanings(shownWord ? [shownWord] : [])

  // Save progress once when the game ends.
  useEffect(() => {
    if (state.phase !== 'game_over' || savedRef.current) return
    savedRef.current = true
    const levelLabel = settings.difficulty[0].toUpperCase() + settings.difficulty.slice(1)
    logPlay('word-tug', 'computer', 'finish')
    setBests(
      recordSession(
        { name: playerName, avatar: playerAvatar },
        {
          game: 'word-tug',
          settings: `${settings.wordLength} letters · ${levelLabel}`,
          startedAt: startedAtRef.current,
          endedAt: Date.now(),
          result: state.winner === 'player' ? 'win' : 'loss',
          answers: state.answers,
        },
      ),
    )
  }, [state.phase, state.answers, state.winner, settings, playerName, playerAvatar])

  // Every word from the game, for the review at the end.
  const reviewItems = useMemo(() => {
    if (state.phase !== 'game_over') return []
    const seen = new Set<string>()
    const items: { word: string; tag: ReviewTag }[] = []
    const tagOf: Record<ChainLink['by'], ReviewTag> = { player: 'you', ai: 'computer', start: 'start' }
    for (const link of [...state.history.flat(), ...state.chain]) {
      if (seen.has(link.word)) continue
      seen.add(link.word)
      items.push({ word: link.word, tag: tagOf[link.by] })
    }
    return items
  }, [state.phase, state.history, state.chain])
  const missedItems = useMemo(
    () => [...new Set([...state.missed, ...suggestions.slice(0, 1)])].map(word => ({ word, tag: 'missed' as ReviewTag })),
    [state.missed, suggestions],
  )

  const nameOf = (s: Side) => (s === 'player' ? 'You' : AI.name)

  return (
    <main className="game-screen min-h-dvh flex flex-col px-3 py-3 sm:px-5 md:px-6 md:py-4">
      <GameExitNavigation finished={state.phase === 'game_over'} />
      <div className="mb-2 flex justify-end"><SoloPauseButton paused={paused} onPause={pause} onResume={resume} finished={state.phase === 'game_over'} /></div>
      {/* Header */}
      <div className="game-header flex justify-between items-center mb-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{playerAvatar}</span>
          <div>
            <p className="font-bold">{playerName}</p>
            <p className="text-sm text-muted-foreground">{wordCount(state.words.player)}</p>
          </div>
        </div>
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Word Tug</p>
          <p className="text-sm font-semibold">
            {settings.winMode === 'tug' ? `${settings.winningDistance} pulls to win` : 'Sudden death'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-bold">{AI.name}</p>
            <p className="text-sm text-muted-foreground">{wordCount(state.words.ai)}</p>
          </div>
          <span className="text-3xl">{AI.avatar}</span>
        </div>
      </div>

      {settings.winMode === 'tug' && (
        <div className="game-rope my-2 sm:my-3">
          <RopeVisualization
            position={state.rope}
            maxDistance={settings.winningDistance}
            player1Avatar={playerAvatar}
            player2Avatar={AI.avatar}
            player1Name={playerName}
            player2Name={AI.name}
            isAnimating={state.phase === 'point'}
          />
        </div>
      )}

      <div className="game-play-area flex-1 flex flex-col items-center justify-start w-full max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {state.phase === 'loading' && (
            <motion.p key="loading" className="text-lg text-muted-foreground" exit={{ opacity: 0 }}>
              Loading words...
            </motion.p>
          )}

          {state.phase === 'countdown' && (
            <motion.div
              key={`countdown-${state.chain[0]?.word}`}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="text-center"
            >
              <p className="text-2xl text-muted-foreground mb-2">
                {state.turn === 'player' ? 'You start!' : `${AI.name} starts!`}
              </p>
              <motion.div key={state.countdown} initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-8xl font-bold text-primary">
                {state.countdown}
              </motion.div>
            </motion.div>
          )}

          {(state.phase === 'turn' || state.phase === 'point') && (
            <motion.div
              key="board"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full flex flex-col items-center"
            >
              {/* Word chain so far */}
              <div className="flex flex-wrap justify-center gap-2 mb-3 max-h-24 overflow-y-auto p-1">
                {state.chain.map((link, i) => (
                  <button
                    type="button"
                    key={link.word}
                    onClick={() => setFocusWord(link.word)}
                    title="See what this word means"
                    className={`px-3 py-1 rounded-full text-sm font-semibold uppercase tracking-wide ${
                      link.by === 'start'
                        ? 'bg-secondary text-secondary-foreground'
                        : link.by === 'player'
                          ? 'bg-primary/15 text-primary'
                          : 'bg-red-500/15 text-red-600'
                    } ${i === state.chain.length - 1 ? 'ring-2 ring-offset-1 ring-current' : ''}`}
                  >
                    {link.word}
                  </button>
                ))}
              </div>

              {/* What the latest word means */}
              {shownWord && (
                <motion.div
                  key={shownWord}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-md flex gap-2 items-start bg-card border-2 border-border rounded-xl px-3 py-2 mb-4 text-sm"
                >
                  <SpeakButton text={shownWord} className="shrink-0" />
                  <p className="leading-snug">
                    <span className="font-extrabold uppercase mr-1">{shownWord}</span>
                    <MeaningText meaning={liveMeanings[shownWord]} />
                  </p>
                </motion.div>
              )}

              {state.phase === 'turn' && (
                <>
                  {/* Whose turn + timer */}
                  <p className="text-xl font-bold mb-2">
                    {isPlayerTurn ? 'Your turn — change one letter' : `${AI.name} is thinking...`}
                  </p>
                  <div className="w-full max-w-sm h-3 bg-secondary rounded-full overflow-hidden mb-3">
                    <div
                      className={`h-full transition-[width] duration-200 ease-linear ${
                        timeFraction < 0.3 ? 'bg-red-500' : isPlayerTurn ? 'bg-primary' : 'bg-muted-foreground'
                      }`}
                      style={{ width: `${timeFraction * 100}%` }}
                    />
                  </div>

                  {/* Letter tiles */}
                  <div className="game-answer-slots flex gap-2 md:gap-3 mb-3">
                    {(isPlayerTurn ? draft : currentWord).split('').map((ch, i) => {
                      const isSelected = isPlayerTurn && selected === i
                      const isChanged = isPlayerTurn && changes.includes(i)
                      return (
                        <motion.button
                          key={i}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => selectTile(i)}
                          disabled={!isPlayerTurn}
                          aria-label={`Letter ${i + 1}: ${ch}`}
                          className={`w-14 h-16 md:w-16 md:h-20 rounded-xl text-3xl md:text-4xl font-extrabold uppercase border-4 transition-colors ${
                            isChanged
                              ? 'bg-primary text-primary-foreground border-primary'
                              : isSelected
                                ? 'bg-primary/10 border-primary'
                                : 'bg-card border-border'
                          } ${isPlayerTurn ? 'cursor-pointer hover:border-primary/60' : 'opacity-80'}`}
                        >
                          {ch}
                        </motion.button>
                      )
                    })}
                  </div>

                  {isPlayerTurn && (
                    <>
                      <p className="text-sm text-muted-foreground mb-3 h-5">
                        {selected === null
                          ? 'Tap the letter you want to change'
                          : changes.length === 0
                            ? 'Now pick a new letter'
                            : `Play "${draft.toUpperCase()}"?`}
                      </p>
                      {/* On-screen keyboard */}
                      <div className="space-y-1.5 mb-3 w-full max-w-md">
                        {KEY_ROWS.map(row => (
                          <div key={row} className="flex justify-center gap-1">
                            {row.split('').map(letter => (
                              <button
                                key={letter}
                                onClick={() => typeLetter(letter)}
                                disabled={selected === null || letter === currentWord[selected]}
                                className="game-keyboard-key flex-1 max-w-10 h-10 rounded-lg bg-secondary font-bold uppercase disabled:opacity-40 hover:bg-primary/20 active:scale-95 transition"
                              >
                                {letter}
                              </button>
                            ))}
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-3">
                        <Button variant="outline" size="lg" onClick={() => setDraft(currentWord)} disabled={changes.length === 0}>
                          Undo
                        </Button>
                        <Button size="lg" onClick={submit} disabled={!canSubmit} className="min-w-36">
                          Play word
                        </Button>
                      </div>
                    </>
                  )}
                </>
              )}

              {state.phase === 'point' && state.mistake && (
                <MistakeMessage mistake={state.mistake} nameOf={nameOf} suggestions={suggestions}>
                  <p className="text-muted-foreground mb-4">
                    {state.mistake.by === 'player' ? AI.name : 'You'} pull{state.mistake.by === 'player' ? 's' : ''} the rope!
                  </p>
                  <Button size="lg" onClick={() => startRound(state.mistake!.by)}>
                    Next word
                  </Button>
                </MistakeMessage>
              )}
            </motion.div>
          )}

          {state.phase === 'game_over' && (
            <motion.div key="game_over" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              {state.mistake && <MistakeMessage mistake={state.mistake} nameOf={nameOf} suggestions={suggestions} />}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 10, delay: 0.3 }}
                className="my-8"
              >
                {state.winner === 'player' ? (
                  <>
                    <div className="text-6xl mb-4">🎉</div>
                    <h2 className="text-4xl font-bold text-green-600 mb-2">You Win!</h2>
                    <p className="text-xl text-muted-foreground">Brilliant word work, {playerName}!</p>
                  </>
                ) : (
                  <>
                    <div className="text-6xl mb-4">🤖</div>
                    <h2 className="text-4xl font-bold text-red-600 mb-2">{AI.name} Wins!</h2>
                    <p className="text-xl text-muted-foreground">Better luck next time!</p>
                  </>
                )}
              </motion.div>
              <div className="space-y-8 mb-8">
                <SessionSummary answers={state.answers} bests={bests} playerName={playerName} />
                <GameRating game="word-tug" mode="computer" />
                <WordReview title="Words you could learn" items={missedItems} />
                <WordReview title="Words from this game" items={reviewItems} />
              </div>

              <div className="flex gap-4 justify-center">
                <Button size="lg" onClick={() => router.push('/')}>
                  Play Again
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}

function MistakeMessage({
  mistake,
  nameOf,
  suggestions,
  children,
}: {
  mistake: Mistake
  nameOf: (s: Side) => string
  suggestions: string[]
  children?: React.ReactNode
}) {
  const who = nameOf(mistake.by)
  const subject = mistake.attempt ? `"${mistake.attempt.toUpperCase()}"` : who
  return (
    <div className="text-center">
      <p className={`text-2xl font-bold mb-2 ${mistake.by === 'player' ? 'text-red-600' : 'text-green-600'}`}>
        {subject} {MISTAKE_TEXT[mistake.reason]}!
      </p>
      {suggestions.length > 0 && (
        <p className="text-muted-foreground mb-2">
          You could have played:{' '}
          <span className="font-semibold uppercase">{suggestions.join(', ')}</span>
        </p>
      )}
      {mistake.by === 'player' && suggestions.length === 0 && (
        <p className="text-muted-foreground mb-2">There were no words left to make — you were trapped!</p>
      )}
      {children}
    </div>
  )
}
