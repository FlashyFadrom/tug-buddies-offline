export type MathsType = 'addition' | 'subtraction' | 'multiplication' | 'division' | 'mixed'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type GameMode = 'ai' | 'friend'
export type GameStatus = 'waiting' | 'countdown' | 'playing' | 'round_result' | 'finished'

export interface Question {
  id: string
  expression: string
  correctAnswer: number
  options: number[]
  type: MathsType
}

export interface Player {
  id: string
  name: string
  avatar: string
  slot: 1 | 2
  score: number
  wrongAnswers: number
  isConnected: boolean
}

export interface GameRoom {
  id: string
  roomCode: string
  mode: GameMode
  status: GameStatus
  mathsType: MathsType
  mathsDifficulty: Difficulty
  winningDistance: number
  ropePosition: number
  roundNumber: number
  currentQuestion: Question | null
  lastAnsweredBy: string | null
  winnerPlayerId: string | null
  createdAt: string
  updatedAt: string
}

export interface RoomPlayer {
  id: string
  roomId: string
  playerId: string
  playerName: string
  playerSlot: 1 | 2
  avatar: string | null
  score: number
  wrongAnswers: number
  isConnected: boolean
  joinedAt: string
  lastSeenAt: string
}

export interface RoundAnswer {
  id: string
  roomId: string
  roundNumber: number
  playerId: string
  playerSlot: 1 | 2
  selectedAnswer: number
  isCorrect: boolean
  responseTimeMs: number | null
  createdAt: string
}

export interface GameState {
  room: GameRoom | null
  players: Player[]
  currentPlayer: Player | null
  isHost: boolean
}

// Avatar options for players
export const AVATARS = [
  '🦁', '🐯', '🐻', '🐼', '🐨', '🐰',
  '🦊', '🐱', '🐶', '🐸', '🐵', '🦄',
  '🐲', '🦋', '🐝', '🐢', '🦉', '🐙'
]

// Fun player name suggestions
export const NAME_SUGGESTIONS = [
  'MathWizard', 'NumberNinja', 'SumChamp', 'BrainBox',
  'MathStar', 'CalcKing', 'PlusHero', 'MathMaster'
]

/**
 * Keeps just a first name: friends see this name, so no surnames.
 * "john smith" → { name: "John", trimmed: true }.
 */
export function firstNameOnly(input: string): { name: string; trimmed: boolean } {
  const words = input.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return { name: '', trimmed: false }
  const first = words[0].slice(0, 16)
  const name = first === first.toLowerCase() ? first[0].toUpperCase() + first.slice(1) : first
  return { name, trimmed: words.length > 1 }
}
