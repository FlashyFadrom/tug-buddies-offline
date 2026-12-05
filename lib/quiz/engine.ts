import type { Difficulty } from '@/lib/game/types'
import { FESTIVALS, type AgeBand, type FestivalId, type QuizQuestion, type SubjectId } from './types'

/** Loads the question bank on demand (kept out of the home page bundle). */
export async function loadQuestions(): Promise<QuizQuestion[]> {
  const mod = await import('./banks')
  return mod.UK_QUESTIONS
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Festivals happening around this month, for the seasonal pack. */
export function festivalsInSeason(date = new Date()): FestivalId[] {
  const month = date.getMonth() + 1
  return (Object.keys(FESTIVALS) as FestivalId[]).filter(f => FESTIVALS[f].months.includes(month))
}

/**
 * Builds a shuffled queue of questions for a subject and age band.
 * For Festivals, festivals in season come first.
 */
export function buildQueue(all: QuizQuestion[], subject: SubjectId, band: AgeBand): QuizQuestion[] {
  const pool = all.filter(q => q.subject === subject && q.band === band)
  if (subject !== 'festivals') return shuffle(pool)
  const inSeason = new Set(festivalsInSeason())
  const seasonal = pool.filter(q => q.festival && inSeason.has(q.festival))
  const rest = pool.filter(q => !(q.festival && inSeason.has(q.festival)))
  return [...shuffle(seasonal), ...shuffle(rest)]
}

export interface ServedQuestion {
  question: QuizQuestion
  options: string[]
  correct: string
}

/** Shuffles the answers (the bank stores the correct one first). */
export function serve(question: QuizQuestion): ServedQuestion {
  return { question, options: shuffle(question.options), correct: question.options[0] }
}

/** Robo's speed and accuracy, by age band and chosen difficulty. */
export function roboFor(band: AgeBand, difficulty: Difficulty) {
  const base = {
    eyfs: { accuracy: 0.5, minDelay: 9000, maxDelay: 15000 },
    ks1: { accuracy: 0.65, minDelay: 5000, maxDelay: 10000 },
    ks2: { accuracy: 0.75, minDelay: 3500, maxDelay: 8000 },
    adult: { accuracy: 0.8, minDelay: 3000, maxDelay: 7500 },
  }[band]
  const mod = { easy: { speed: 1.35, acc: -0.12 }, medium: { speed: 1, acc: 0 }, hard: { speed: 0.7, acc: 0.12 } }[difficulty]
  return {
    accuracy: Math.min(0.95, Math.max(0.3, base.accuracy + mod.acc)),
    minDelay: base.minDelay * mod.speed,
    maxDelay: base.maxDelay * mod.speed,
  }
}

export function decideRobo(served: ServedQuestion, band: AgeBand, difficulty: Difficulty) {
  const cfg = roboFor(band, difficulty)
  const delayMs = cfg.minDelay + Math.random() * (cfg.maxDelay - cfg.minDelay)
  const correct = Math.random() < cfg.accuracy
  return { delayMs, correct }
}
