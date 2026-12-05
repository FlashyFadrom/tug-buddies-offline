'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TopBar } from '@/components/ui/nav'
import { RopeVisualization } from '@/components/game/rope-visualization'
import { GameSettings } from '@/components/game/game-settings'
import { PlayerSetup } from '@/components/game/player-setup'
import type { MathsType, Difficulty } from '@/lib/game/types'
import { WordSettingsForm } from '@/components/word/word-settings'
import type { WordSettings } from '@/lib/word/engine'
import { ScrambleSettingsForm } from '@/components/scramble/scramble-settings'
import type { ScrambleSettings } from '@/lib/word/scramble'
import Link from 'next/link'
import { QuizSettingsForm, type QuizSettings } from '@/components/quiz/quiz-settings'
import { TimesTablesSettingsForm, type TimesTablesSettings } from '@/components/times-tables/times-tables-settings'
import { SiteFooter } from '@/components/legal/site-footer'
import { access, markPlayed, usePass, useSettings } from '@/lib/account/pass'

type Screen = 'home' | 'game-type' | 'mode-select' | 'player-setup' | 'settings'

interface PlayerInfo {
  name: string
  avatar: string
  id: string
  grownUp?: boolean
}

export default function HomePage() {
  const router = useRouter()
  const [screen, setScreen] = useState<Screen>('home')
  const [selectedMode, setSelectedMode] = useState<'ai' | 'friend' | null>(null)
  const [gameType, setGameType] = useState<'maths' | 'words' | 'scramble' | 'quiz' | 'tables'>('maths')
  const [playerInfo, setPlayerInfo] = useState<PlayerInfo | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [demoPosition, setDemoPosition] = useState(0)
  const appSettings = useSettings()
  const { pass } = usePass()
  const can = access(appSettings, pass)

  // Animate the demo rope while the home screen is showing
  useEffect(() => {
    if (screen !== 'home') return
    const interval = setInterval(() => {
      setDemoPosition(prev => {
        const next = prev + (Math.random() > 0.5 ? 1 : -1)
        if (Math.abs(next) > 3) return prev * -1
        return next
      })
    }, 2000)
    return () => clearInterval(interval)
  }, [screen])
  
  const handleModeSelect = (mode: 'ai' | 'friend') => {
    setSelectedMode(mode)
    setScreen('player-setup')
  }
  
  const handlePlayerComplete = (name: string, avatar: string, grownUp = false) => {
    const playerId = crypto.randomUUID()
    setPlayerInfo({ name, avatar, id: playerId, grownUp })
    
    if (selectedMode === 'ai') {
      setScreen('settings')
    } else {
      // Friend mode - show create/join options
      setScreen('settings')
    }
  }
  
  // Offline edition: there are no friend games, only games against the computer.
  const startFriendChallenge = (_game: 'quiz' | 'scramble' | 'maths' | 'words', _settings: Record<string, string>) => {}

  const handleStartGame = (settings: {
    mathsType: MathsType
    difficulty: Difficulty
    winningDistance: number
  }) => {
    if (!playerInfo) return
    if (selectedMode === 'friend') {
      startFriendChallenge('maths', { type: settings.mathsType, difficulty: settings.difficulty, distance: String(settings.winningDistance) })
      return
    }
    // Games against the computer run in the browser.
    const query = new URLSearchParams({
      name: playerInfo.name,
      avatar: playerInfo.avatar,
      type: settings.mathsType,
      difficulty: settings.difficulty,
      distance: String(settings.winningDistance),
    })
    markPlayed()
    router.push(`/game/maths?${query}`)
  }

  const handleStartTimesTables = (settings: TimesTablesSettings) => {
    if (!playerInfo) return
    const type = settings.division ? 'division' : 'multiplication'
    if (selectedMode === 'friend') {
      startFriendChallenge('maths', {
        type,
        table: String(settings.table),
        difficulty: settings.difficulty,
        distance: String(settings.winningDistance),
      })
      return
    }
    const query = new URLSearchParams({
      name: playerInfo.name,
      avatar: playerInfo.avatar,
      type,
      table: String(settings.table),
      difficulty: settings.difficulty,
      distance: String(settings.winningDistance),
    })
    markPlayed()
    router.push(`/game/maths?${query}`)
  }

  const handleStartWordGame = (settings: WordSettings) => {
    if (!playerInfo) return
    if (selectedMode === 'friend') {
      startFriendChallenge('words', {
        length: String(settings.wordLength),
        mode: settings.winMode,
        turn: String(settings.turnSeconds),
        distance: String(settings.winningDistance),
      })
      return
    }
    const query = new URLSearchParams({
      name: playerInfo.name,
      avatar: playerInfo.avatar,
      length: String(settings.wordLength),
      win: settings.winMode,
      distance: String(settings.winningDistance),
      timer: String(settings.turnSeconds),
      difficulty: settings.difficulty,
    })
    markPlayed()
    router.push(`/game/words?${query}`)
  }

  const handleStartScramble = (settings: ScrambleSettings) => {
    if (!playerInfo) return
    if (selectedMode === 'friend') {
      startFriendChallenge('scramble', { level: String(settings.level), difficulty: settings.difficulty, distance: String(settings.winningDistance) })
      return
    }
    const query = new URLSearchParams({
      name: playerInfo.name,
      avatar: playerInfo.avatar,
      level: String(settings.level),
      difficulty: settings.difficulty,
      distance: String(settings.winningDistance),
    })
    markPlayed()
    router.push(`/game/scramble?${query}`)
  }

  const handleStartQuiz = (settings: QuizSettings) => {
    if (!playerInfo) return
    if (!can.subjectOpen(settings.band, settings.subject)) {
      return
    }
    if (selectedMode === 'friend') {
      startFriendChallenge('quiz', { band: settings.band, subject: settings.subject, distance: String(settings.winningDistance) })
      return
    }
    const query = new URLSearchParams({
      name: playerInfo.name,
      avatar: playerInfo.avatar,
      band: settings.band,
      subject: settings.subject,
      difficulty: settings.difficulty,
      distance: String(settings.winningDistance),
    })
    markPlayed()
    router.push(`/game/quiz?${query}`)
  }

  
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center p-4 pt-16 md:p-8">
      <AnimatePresence mode="wait">
        {screen === 'home' && (
          <motion.div
            key="home"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-2xl text-center space-y-8"
          >
            {/* Logo and title */}
            <div className="space-y-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/icon.svg" alt="" width={96} height={96} className="mx-auto w-20 h-20 md:w-24 md:h-24 rounded-3xl shadow-lg shadow-primary/30" />
              <motion.h1
                className="text-5xl md:text-7xl font-extrabold bg-gradient-to-r from-primary via-purple-500 to-primary bg-clip-text text-transparent"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                Tug Buddies
              </motion.h1>
              <p className="text-2xl font-bold text-foreground">Learn together, pull together</p>
              <p className="text-lg text-muted-foreground">
                Pull the rope by answering questions — maths, words, geography and more!
              </p>
            </div>
            
            {/* Demo rope visualization */}
            <div className="py-8">
              <RopeVisualization
                position={demoPosition}
                maxDistance={5}
                silent
                player1Name="You"
                player2Name="Friend"
              />
            </div>
            
            {/* Play button */}
            <motion.div whileHover={{ scale: 1.01 }} className="flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" onClick={() => setScreen('game-type')}
                className="text-xl px-7 py-7 rounded-2xl shadow-lg shadow-primary/30">
                🎮 Play Now
              </Button>
            </motion.div>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Offline edition: no sign-in, no accounts. Progress is saved in this browser only.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <Link href="/help" className="text-muted-foreground font-semibold hover:underline underline-offset-4">
                ❓ How to play
              </Link>
              <Link href="/progress" className="text-primary font-semibold hover:underline underline-offset-4">
                📈 See my progress
              </Link>
            </div>
            
            {/* Quick instructions */}
            <div className="grid grid-cols-3 gap-4 pt-8 text-sm text-muted-foreground">
              <div className="p-4 bg-card rounded-xl">
                <div className="text-2xl mb-2">1</div>
                <p>Answer sums or make words</p>
              </div>
              <div className="p-4 bg-card rounded-xl">
                <div className="text-2xl mb-2">2</div>
                <p>Pull the rope to your side</p>
              </div>
              <div className="p-4 bg-card rounded-xl">
                <div className="text-2xl mb-2">3</div>
                <p>First to the end wins!</p>
              </div>
            </div>
          </motion.div>
        )}
        
        {screen === 'game-type' && (
          <motion.div
            key="game-type"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md text-center space-y-8"
          >
            <TopBar
              label="Home"
              onBack={() => setScreen('home')}
            />
            <h2 className="text-3xl font-bold !mt-0">Choose a Game</h2>
            <div className="space-y-4">
              {([
                { type: 'quiz', icon: '🌍', title: 'Quiz Tug', text: 'Geography, history, science and more · Ages 3 to 12+' },
                { type: 'tables', icon: '×', title: 'Times Tables Tug', text: '2–12 or Mixed Tables · Race Robo' },
                { type: 'maths', icon: '➕', title: 'Tug of Sums', text: 'Answer sums faster than your opponent' },
                { type: 'words', icon: '🔤', title: 'Word Tug', text: 'Change one letter to make a new word' },
                { type: 'scramble', icon: '🧩', title: 'Word Scramble', text: 'Unjumble the letters before Robo does' },
              ] as const).map(option => (
                <motion.button
                  key={option.type}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setGameType(option.type)
                    setScreen('mode-select')
                  }}
                  className="w-full p-6 bg-card rounded-2xl border-2 border-border hover:border-primary/50 transition-all text-left disabled:opacity-40 disabled:pointer-events-none"
                >
                  <div className="flex items-center gap-4">
                    <div className={`text-4xl ${option.type === 'tables' ? 'text-green-600 font-black' : ''}`}>{option.icon}</div>
                    <div>
                      <h3 className="text-xl font-bold">{option.title}</h3>
                      <p className="text-muted-foreground">{option.text}</p>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
            <Link href="/times-tables" className="inline-block text-sm underline text-primary font-semibold">Learn and practise times tables without a race →</Link>
          </motion.div>
        )}

        {screen === 'mode-select' && (
          <motion.div
            key="mode-select"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md text-center space-y-8"
          >
            <TopBar onBack={() => setScreen('game-type')} />
            <h2 className="text-3xl font-bold !mt-0">Choose Game Mode</h2>
            {can.charging && !can.hasPass && can.trialDaysLeft > 0 && (
              <p className="text-sm font-semibold text-primary bg-primary/10 rounded-full px-4 py-2 inline-block">
                ⭐ {can.trialDaysLeft} free {can.trialDaysLeft === 1 ? 'day' : 'days'} left
              </p>
            )}
            
            <div className="space-y-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleModeSelect('ai')}
                className="w-full p-6 bg-card rounded-2xl border-2 border-border hover:border-primary/50 transition-all text-left"
              >
                <div className="flex items-center gap-4">
                  <div className="text-4xl">🤖</div>
                  <div>
                    <h3 className="text-xl font-bold">vs Computer</h3>
                    <p className="text-muted-foreground">Practice against an AI opponent</p>
                  </div>
                </div>
              </motion.button>
              
            </div>
            
            
          </motion.div>
        )}
        
        {screen === 'player-setup' && (
          <motion.div
            key="player-setup"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md mx-auto"
          >
            <TopBar onBack={() => setScreen('mode-select')} />
            <PlayerSetup
              onComplete={handlePlayerComplete}
              title="Who are you?"
              subtitle={selectedMode === 'ai' ? 'Get ready to challenge the computer!' : 'Set up your player before creating or joining a game'}
            />
          </motion.div>
        )}
        
        {screen === 'settings' && playerInfo && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full"
          >
            {/* Player preview */}
            <div className="text-center mb-6">
              <div className="inline-flex items-center gap-3 bg-card px-6 py-3 rounded-full border-2 border-border">
                <span className="text-2xl">{playerInfo.avatar}</span>
                <span className="font-bold">{playerInfo.name}</span>
              </div>
            </div>
            
            {gameType === 'words' ? (
              <WordSettingsForm
                onStart={handleStartWordGame}
                friend={selectedMode === 'friend'}
                onBack={() => setScreen('player-setup')}
              />
            ) : gameType === 'tables' ? (
              <TimesTablesSettingsForm
                onStart={handleStartTimesTables}
                friend={selectedMode === 'friend'}
                onBack={() => setScreen('player-setup')}
              />
            ) : gameType === 'quiz' ? (
              <QuizSettingsForm
                onStart={handleStartQuiz}
                initialBand={playerInfo.grownUp ? 'adult' : undefined}
                onBack={() => setScreen('player-setup')}
                isOpen={can.subjectOpen}
              />
            ) : gameType === 'scramble' ? (
              <ScrambleSettingsForm
                onStart={handleStartScramble}
                onBack={() => setScreen('player-setup')}
              />
            ) : (
              <GameSettings
                onStart={handleStartGame}
                onBack={() => setScreen('player-setup')}
              />
            )}
            
            

            {isLoading && (
              <div className="fixed inset-0 bg-background/80 flex items-center justify-center z-50">
                <div className="text-center">
                  <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p className="text-lg">Creating game...</p>
                </div>
              </div>
            )}
          </motion.div>
        )}
        
      </AnimatePresence>
      {screen === 'home' && <SiteFooter />}
    </main>
  )
}
