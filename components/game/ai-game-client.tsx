'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { RopeVisualization } from '@/components/game/rope-visualization'
import { QuestionDisplay } from '@/components/game/question-display'
import { GameExitNavigation } from '@/components/game/game-exit-navigation'
import { SoloPauseButton } from '@/components/game/solo-pause-button'
import { useSoloPause } from '@/lib/game/use-solo-pause'
import { Button } from '@/components/ui/button'
import type { Question, GameRoom, RoomPlayer, Difficulty } from '@/lib/game/types'
import { generateQuestion, simulateAIAnswer } from '@/lib/game/maths-engine'
import { generateTableQuestion, tableFactFromExpression } from '@/lib/game/times-tables'
import { recordTimesTableGameAttempt } from '@/lib/account/times-tables'
import { SessionSummary } from '@/components/game/session-summary'
import { recordSession, type AnswerRecord, type PersonalBests } from '@/lib/stats'
import { GameRating } from '@/components/feedback/game-rating'
import { logPlay, useLogStart } from '@/lib/usage'

interface AIGameClientProps {
  initialRoom: GameRoom
  initialPlayer: RoomPlayer
  /** Set for fixed 2–12 times-table rounds. */
  table?: number | 'mixed'
}

type GamePhase = 'countdown' | 'playing' | 'round_result' | 'game_over'

export function AIGameClient({ initialRoom, initialPlayer, table }: AIGameClientProps) {
  useLogStart(table ? 'times-tables' : 'maths', 'computer')
  const router = useRouter()
  const [room] = useState(initialRoom)
  const [player] = useState(initialPlayer)
  const [phase, setPhase] = useState<GamePhase>('countdown')
  const { paused, pausedRef, gameNow, pause, resume, scheduleRobo, clearRobo } = useSoloPause()
  const [countdown, setCountdown] = useState(3)
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(initialRoom.currentQuestion)
  const [ropePosition, setRopePosition] = useState(initialRoom.ropePosition)
  const [roundNumber, setRoundNumber] = useState(initialRoom.roundNumber)
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [playerScore, setPlayerScore] = useState(0)
  const [aiScore, setAiScore] = useState(0)
  const [winner, setWinner] = useState<'player' | 'ai' | null>(null)
  const [roundWinner, setRoundWinner] = useState<'player' | 'ai' | null>(null)
  
  // Answer times for the progress page.
  const answersRef = useRef<AnswerRecord[]>([])
  const startedAtRef = useRef(Date.now())
  const questionStartRef = useRef(0)
  const [bests, setBests] = useState<PersonalBests | null>(null)
  
  // AI player info
  const aiPlayer = {
    name: table ? 'Robo Tables' : 'Robo Math',
    avatar: '🤖',
  }
  
  // Refs hold the live round state so the AI's timer never reads stale values.
  const roundOverRef = useRef(false)
  const playerWrongRef = useRef(false)
  const aiWrongRef = useRef(false)
  const ropeRef = useRef(initialRoom.ropePosition)
  const playerScoreRef = useRef(0)
  const [aiWrong, setAiWrong] = useState(false)

  const clearAITimer = () => clearRobo()

  // Start countdown, then start the round
  useEffect(() => {
    if (paused) return
    if (phase === 'countdown' && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
    if (phase === 'countdown' && countdown === 0) {
      roundOverRef.current = false
      playerWrongRef.current = false
      aiWrongRef.current = false
      setAiWrong(false)
      setPhase('playing')
      questionStartRef.current = gameNow()
      if (currentQuestion) startAITimer(currentQuestion)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, countdown, paused])

  const startAITimer = (question: Question) => {
    clearAITimer()
    const { answer, delayMs, isCorrect } = simulateAIAnswer(
      question,
      room.mathsDifficulty as Difficulty
    )
    scheduleRobo(() => handleAIAnswer(answer, isCorrect), delayMs)
  }

  // Clean up AI timer on unmount
  useEffect(() => clearAITimer, [])

  // A round ends when someone answers correctly, or both answer wrong.
  const endRound = (roundWin: 'player' | 'ai' | null) => {
    if (roundOverRef.current) return
    roundOverRef.current = true
    clearAITimer()
    setRoundWinner(roundWin)
    setShowResult(true)

    if (roundWin) {
      // Player pulls left (negative), AI pulls right (positive)
      const newPosition = ropeRef.current + (roundWin === 'player' ? -1 : 1)
      ropeRef.current = newPosition
      setRopePosition(newPosition)
      if (roundWin === 'player') {
        playerScoreRef.current += 1
        setPlayerScore(playerScoreRef.current)
      } else {
        setAiScore(prev => prev + 1)
      }
      if (Math.abs(newPosition) >= room.winningDistance) {
        setWinner(roundWin)
        setPhase('game_over')
        saveProgress(roundWin)
        return
      }
    }
    setPhase('round_result')
  }

  const handleAIAnswer = (_answer: number, isCorrect: boolean) => {
    if (pausedRef.current || roundOverRef.current || aiWrongRef.current) return
    if (isCorrect) {
      endRound('ai')
    } else {
      aiWrongRef.current = true
      setAiWrong(true)
      if (playerWrongRef.current) endRound(null)
    }
  }

  const handlePlayerAnswer = (answer: number) => {
    if (pausedRef.current || roundOverRef.current || playerWrongRef.current || phase !== 'playing') return
    const isCorrect = answer === currentQuestion?.correctAnswer
    setSelectedAnswer(answer)
    if (currentQuestion) {
      const duration = gameNow() - questionStartRef.current
      answersRef.current.push({
        item: currentQuestion.expression,
        correct: isCorrect,
        ms: duration,
        ...(isCorrect ? {} : { answer: String(currentQuestion.correctAnswer) }),
      })
      if (table) {
        const fact = tableFactFromExpression(currentQuestion.expression, room.mathsType === 'division')
        if (fact) recordTimesTableGameAttempt(player.playerName, {
          table: fact.table, multiplier: fact.multiplier, division: room.mathsType === 'division',
          correct: isCorrect, ms: duration, at: Date.now(),
        })
      }
    }
    if (isCorrect) {
      endRound('player')
    } else {
      // Wrong: the player is out for this round, but the AI can still win it.
      playerWrongRef.current = true
      setShowResult(true)
      if (aiWrongRef.current) endRound(null)
    }
  }

  const saveProgress = (gameWinner: 'player' | 'ai') => {
    const typeLabel = room.mathsType[0].toUpperCase() + room.mathsType.slice(1)
    const levelLabel = room.mathsDifficulty[0].toUpperCase() + room.mathsDifficulty.slice(1)
    logPlay(table ? 'times-tables' : 'maths', 'computer', 'finish')
    setBests(
      recordSession(
        { name: player.playerName, avatar: player.avatar || '🦁' },
        {
          game: table ? 'times-tables' : 'maths',
          settings: table ? `Times Tables Tug · ${table === 'mixed' ? 'Mixed tables 2–12' : `${table}×`} · ${typeLabel} · ${levelLabel}` : `${typeLabel} · ${levelLabel}`,
          startedAt: startedAtRef.current,
          endedAt: Date.now(),
          result: gameWinner === 'player' ? 'win' : 'loss',
          answers: answersRef.current,
        },
      ),
    )
  }

  const nextRound = () => {
    const newQuestion = table ? generateTableQuestion(table, room.mathsType === 'division') : generateQuestion(room.mathsType, room.mathsDifficulty as Difficulty)
    setCurrentQuestion(newQuestion)
    setSelectedAnswer(null)
    setShowResult(false)
    setRoundWinner(null)
    setAiWrong(false)
    setRoundNumber(prev => prev + 1)
    setPhase('countdown')
    setCountdown(3)
  }
  
  const playAgain = () => {
    router.push('/')
  }
  
  return (
    <main className="game-screen min-h-dvh flex flex-col px-3 py-3 sm:px-5 md:px-6 md:py-4">
      <GameExitNavigation finished={phase === 'game_over'} />
      <div className="mb-2 flex justify-end"><SoloPauseButton paused={paused} onPause={pause} onResume={resume} finished={phase === 'game_over'} /></div>
      {table && (
        <div className="text-center mb-2">
          <h1 className="text-xl sm:text-2xl font-extrabold"><span className="text-green-600" aria-hidden="true">×</span> Times Tables Tug</h1>
          <p className="text-sm text-muted-foreground">{table === 'mixed' ? 'Mixed tables 2–12' : `${table}× table`} · {room.mathsType === 'division' ? 'Division' : 'Multiplication'} · vs Robo</p>
        </div>
      )}
      {/* Header with scores */}
      <div className="game-header flex justify-between items-center mb-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{player.avatar}</span>
          <div>
            <p className="font-bold">{player.playerName}</p>
            <p className="text-2xl font-bold text-primary">{playerScore}</p>
          </div>
        </div>
        
        <div className="text-center">
          <p className="text-sm text-muted-foreground">Round</p>
          <p className="text-2xl font-bold">{roundNumber}</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="font-bold">{aiPlayer.name}</p>
            <p className="text-2xl font-bold text-primary">{aiScore}</p>
          </div>
          <span className="text-3xl">{aiPlayer.avatar}</span>
        </div>
      </div>
      
      {/* Rope visualization */}
      <div className="game-rope my-2 sm:my-3">
        <RopeVisualization
          position={ropePosition}
          maxDistance={room.winningDistance}
          player1Avatar={player.avatar || '🦁'}
          player2Avatar={aiPlayer.avatar}
          player1Name={player.playerName}
          player2Name={aiPlayer.name}
          isAnimating={showResult && roundWinner !== null}
        />
      </div>
      
      {/* Game content */}
      <div className="game-play-area flex-1 flex flex-col items-center justify-start w-full max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {phase === 'countdown' && (
            <motion.div
              key="countdown"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="text-center"
            >
              <p className="text-2xl text-muted-foreground mb-4">Get Ready!</p>
              <motion.div
                key={countdown}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.5, opacity: 0 }}
                className="text-8xl font-bold text-primary"
              >
                {countdown || 'GO!'}
              </motion.div>
            </motion.div>
          )}
          
          {phase === 'playing' && currentQuestion && (
            <motion.div
              key="playing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              <QuestionDisplay
                question={currentQuestion}
                onAnswer={handlePlayerAnswer}
                disabled={selectedAnswer !== null}
                selectedAnswer={selectedAnswer}
                showResult={showResult}
              />
              {aiWrong && selectedAnswer === null && (
                <p className="mt-6 text-center text-lg font-semibold text-green-600">
                  {aiPlayer.name} got it wrong — your chance!
                </p>
              )}
              {selectedAnswer !== null && !aiWrong && (
                <p className="mt-6 text-center text-lg font-semibold text-muted-foreground">
                  Wrong! Waiting to see if {aiPlayer.name} gets it...
                </p>
              )}
            </motion.div>
          )}
          
          {phase === 'round_result' && currentQuestion && (
            <motion.div
              key="round_result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full text-center"
            >
              <QuestionDisplay
                question={currentQuestion}
                onAnswer={() => {}}
                disabled={true}
                selectedAnswer={selectedAnswer}
                showResult={true}
              />
              
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="mt-3 sm:mt-4"
              >
                {roundWinner === 'player' && (
                  <div className="text-2xl font-bold text-green-600 mb-4">
                    Correct! You pull the rope!
                  </div>
                )}
                {roundWinner === 'ai' && (
                  <div className="text-2xl font-bold text-red-600 mb-4">
                    {aiPlayer.name} got it right!
                  </div>
                )}
                {roundWinner === null && (
                  <div className="text-2xl font-bold text-muted-foreground mb-4">
                    Nobody got it right. The rope stays still.
                  </div>
                )}
                
                <Button size="lg" onClick={nextRound}>
                  Next Question
                </Button>
              </motion.div>
            </motion.div>
          )}
          
          {phase === 'game_over' && (
            <motion.div
              key="game_over"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 10 }}
                className="mb-3 sm:mb-4"
              >
                {winner === 'player' ? (
                  <>
                    <div className="text-6xl mb-4">🎉</div>
                    <h2 className="text-4xl font-bold text-green-600 mb-2">You Win!</h2>
                    <p className="text-xl text-muted-foreground">
                      Great job, {player.playerName}!
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-6xl mb-4">🤖</div>
                    <h2 className="text-4xl font-bold text-red-600 mb-2">{aiPlayer.name} Wins!</h2>
                    <p className="text-xl text-muted-foreground">
                      Better luck next time!
                    </p>
                  </>
                )}
              </motion.div>
              
              <div className="mb-8">
                <SessionSummary answers={answersRef.current} bests={bests} playerName={player.playerName} />
                <div className="mt-6"><GameRating game="maths" mode="computer" /></div>
              </div>

              <div className="flex gap-4 justify-center">
                <Button size="lg" onClick={playAgain}>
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
