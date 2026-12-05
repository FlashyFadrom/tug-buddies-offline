import type { Question, MathsType, Difficulty } from './types'

interface DifficultyRange {
  min: number
  max: number
  divisorMax?: number
}

const DIFFICULTY_RANGES: Record<Difficulty, Record<MathsType, DifficultyRange>> = {
  easy: {
    addition: { min: 1, max: 10 },
    subtraction: { min: 1, max: 10 },
    multiplication: { min: 1, max: 5 },
    division: { min: 1, max: 5, divisorMax: 5 },
    mixed: { min: 1, max: 10 },
  },
  medium: {
    addition: { min: 10, max: 50 },
    subtraction: { min: 10, max: 50 },
    multiplication: { min: 2, max: 12 },
    division: { min: 2, max: 12, divisorMax: 12 },
    mixed: { min: 10, max: 50 },
  },
  hard: {
    addition: { min: 50, max: 100 },
    subtraction: { min: 50, max: 100 },
    multiplication: { min: 5, max: 15 },
    division: { min: 5, max: 15, divisorMax: 15 },
    mixed: { min: 50, max: 100 },
  },
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generateAddition(range: DifficultyRange): { expression: string; answer: number } {
  const a = randomInt(range.min, range.max)
  const b = randomInt(range.min, range.max)
  return { expression: `${a} + ${b}`, answer: a + b }
}

function generateSubtraction(range: DifficultyRange): { expression: string; answer: number } {
  let a = randomInt(range.min, range.max)
  let b = randomInt(range.min, range.max)
  // Ensure positive result
  if (b > a) [a, b] = [b, a]
  return { expression: `${a} - ${b}`, answer: a - b }
}

function generateMultiplication(range: DifficultyRange): { expression: string; answer: number } {
  const a = randomInt(range.min, range.max)
  const b = randomInt(range.min, range.max)
  return { expression: `${a} × ${b}`, answer: a * b }
}

function generateDivision(range: DifficultyRange): { expression: string; answer: number } {
  // Dividing by 1 is too easy beyond the first level.
  const divisor = randomInt(range.min > 1 ? Math.max(2, range.min) : 1, range.divisorMax || range.max)
  const answer = randomInt(range.min, range.max)
  const dividend = divisor * answer
  return { expression: `${dividend} ÷ ${divisor}`, answer }
}

function generateWrongOptions(correctAnswer: number, count: number): number[] {
  const options = new Set<number>([correctAnswer])
  const spread = Math.max(5, Math.ceil(correctAnswer * 0.3))
  
  while (options.size < count + 1) {
    let wrong: number
    const strategy = Math.random()
    
    if (strategy < 0.3) {
      // Close to correct answer
      wrong = correctAnswer + randomInt(-3, 3)
    } else if (strategy < 0.6) {
      // Within a reasonable range
      wrong = correctAnswer + randomInt(-spread, spread)
    } else {
      // Common mistake patterns
      const patterns = [
        correctAnswer + 1,
        correctAnswer - 1,
        correctAnswer + 10,
        correctAnswer - 10,
        Math.abs(correctAnswer * 2),
        Math.floor(correctAnswer / 2),
      ]
      wrong = patterns[randomInt(0, patterns.length - 1)]
    }
    
    // Ensure positive and different from correct
    if (wrong > 0 && wrong !== correctAnswer) {
      options.add(wrong)
    }
  }
  
  const wrongOptions = Array.from(options).filter(o => o !== correctAnswer)
  return wrongOptions.slice(0, count)
}

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function generateQuestion(type: MathsType, difficulty: Difficulty): Question {
  let actualType = type
  if (type === 'mixed') {
    const types: MathsType[] = ['addition', 'subtraction', 'multiplication', 'division']
    actualType = types[randomInt(0, types.length - 1)]
  }
  
  const range = DIFFICULTY_RANGES[difficulty][actualType]
  let result: { expression: string; answer: number }
  
  switch (actualType) {
    case 'addition':
      result = generateAddition(range)
      break
    case 'subtraction':
      result = generateSubtraction(range)
      break
    case 'multiplication':
      result = generateMultiplication(range)
      break
    case 'division':
      result = generateDivision(range)
      break
    default:
      result = generateAddition(range)
  }
  
  const wrongOptions = generateWrongOptions(result.answer, 3)
  const allOptions = shuffleArray([result.answer, ...wrongOptions])
  
  return {
    id: crypto.randomUUID(),
    expression: result.expression,
    correctAnswer: result.answer,
    options: allOptions,
    type: actualType,
  }
}

// AI opponent logic
export function simulateAIAnswer(
  question: Question,
  difficulty: Difficulty
): { answer: number; delayMs: number; isCorrect: boolean } {
  // AI accuracy and speed based on difficulty
  const config = {
    easy: { accuracy: 0.6, minDelay: 3000, maxDelay: 6000 },
    medium: { accuracy: 0.75, minDelay: 2000, maxDelay: 4500 },
    hard: { accuracy: 0.9, minDelay: 1000, maxDelay: 3000 },
  }
  
  const { accuracy, minDelay, maxDelay } = config[difficulty]
  const isCorrect = Math.random() < accuracy
  const delayMs = randomInt(minDelay, maxDelay)
  
  let answer: number
  if (isCorrect) {
    answer = question.correctAnswer
  } else {
    const wrongOptions = question.options.filter(o => o !== question.correctAnswer)
    answer = wrongOptions[randomInt(0, wrongOptions.length - 1)]
  }
  
  return { answer, delayMs, isCorrect }
}
