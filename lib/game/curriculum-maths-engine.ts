import type { Question } from './types'
import type { MathsTopic, PrimaryYear } from './primary-curriculum'
import { objectivesForYear } from './primary-curriculum'

/** First-stage, whole-number-answer generator. Fraction, decimal and visual
 * responses need an extended Question model before enabling them in gameplay.
 */
export type SupportedTopic = Extract<MathsTopic,
  'place-value' | 'addition-subtraction' | 'multiplication-division' |
  'fractions' | 'measurement' | 'time-money' | 'geometry' | 'statistics' |
  'percentages' | 'ratio' | 'algebra'
>
export type CurriculumQuestion = Question & {
  year: PrimaryYear
  topic: SupportedTopic
  objectiveId: string
  explanation: string
}
type Problem = { expression: string; answer: number; explanation: string }
const integer = (min: number, max: number, rng: () => number) =>
  min + Math.floor(Math.min(0.999999999, Math.max(0, rng())) * (max - min + 1))
const optionsFor = (answer: number, rng: () => number): number[] => {
  const choices = new Set([answer])
  for (let offset = 1; choices.size < 4; offset++) {
    const proposed = answer + (offset % 2 ? offset : -offset)
    if (proposed >= 0) choices.add(proposed)
  }
  const options = [...choices]
  for (let i = options.length - 1; i > 0; i--) {
    const j = integer(0, i, rng)
    ;[options[i], options[j]] = [options[j], options[i]]
  }
  return options
}
export const SUPPORTED_TOPICS_BY_YEAR: Record<PrimaryYear, readonly SupportedTopic[]> = {
  1: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'time-money', 'geometry'],
  2: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'time-money', 'geometry', 'statistics'],
  3: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'time-money', 'geometry', 'statistics'],
  4: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'time-money', 'geometry', 'statistics'],
  // Years 5 and 6 have no separate time and money objective in the curriculum map.
  5: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'geometry', 'statistics', 'percentages'],
  6: ['place-value', 'addition-subtraction', 'multiplication-division', 'fractions', 'measurement', 'geometry', 'statistics', 'percentages', 'ratio', 'algebra'],
}
export function generateCurriculumQuestion(
  year: PrimaryYear, topic: SupportedTopic, rng: () => number = Math.random,
): CurriculumQuestion {
  if (!SUPPORTED_TOPICS_BY_YEAR[year]?.includes(topic)) throw new Error('topic_not_available_for_year')
  const limit = year === 1 ? 10 : year === 2 ? 50 : year === 3 ? 100 : year === 4 ? 1000 : 10000
  const small = integer(2, year < 3 ? 5 : 12, rng)
  let problem: Problem
  switch (topic) {
    case 'place-value': {
      const number = integer(2, limit, rng)
      problem = { expression: `What is 1 more than ${number}?`, answer: number + 1, explanation: 'Count one step forwards.' }
      break
    }
    case 'addition-subtraction': {
      const a = integer(1, limit, rng), b = integer(1, Math.min(20, limit), rng)
      problem = { expression: `${a} + ${b}`, answer: a + b, explanation: `Adding ${b} to ${a} gives ${a + b}.` }
      break
    }
    case 'multiplication-division': {
      const groups = integer(2, year === 1 ? 5 : 12, rng)
      const size = integer(2, year < 3 ? 5 : 12, rng)
      problem = { expression: `${groups} groups of ${size} = ?`, answer: groups * size, explanation: `${groups} × ${size} = ${groups * size}.` }
      break
    }
    case 'fractions': {
      const divisor = [2, 4, ...(year >= 2 ? [3] : []), ...(year >= 3 ? [5, 8] : [])][integer(0, year === 1 ? 1 : year === 2 ? 2 : 4, rng)]
      const parts = integer(1, 6, rng)
      problem = { expression: `What is 1/${divisor} of ${divisor * parts}?`, answer: parts, explanation: `Divide ${divisor * parts} into ${divisor} equal groups.` }
      break
    }
    case 'measurement': {
      const metres = integer(1, year === 1 ? 5 : 20, rng)
      problem = { expression: `How many centimetres are in ${metres} metre(s)?`, answer: metres * 100, explanation: 'One metre is 100 centimetres.' }
      break
    }
    case 'time-money': {
      const coins = integer(2, year === 1 ? 5 : 10, rng)
      problem = { expression: `You have ${coins} coins worth 10p each. How many pence?`, answer: coins * 10, explanation: `${coins} × 10p = ${coins * 10}p.` }
      break
    }
    case 'geometry': {
      const sides = [3, 4, 5, 6][integer(0, year === 1 ? 1 : 3, rng)]
      const name = ({ 3: 'triangle', 4: 'square', 5: 'pentagon', 6: 'hexagon' } as Record<number, string>)[sides]
      problem = { expression: `How many sides does a ${name} have?`, answer: sides, explanation: `A ${name} has ${sides} sides.` }
      break
    }
    case 'statistics': {
      const a = integer(1, 10, rng), b = integer(1, 10, rng)
      problem = { expression: `A class has ${a} red votes and ${b} blue votes. How many votes altogether?`, answer: a + b, explanation: `Add ${a} and ${b} votes.` }
      break
    }
    case 'percentages': {
      const tens = integer(1, 10, rng)
      problem = { expression: `What is 10% of ${tens * 10}?`, answer: tens, explanation: '10% means divide by 10.' }
      break
    }
    case 'ratio': {
      const a = integer(2, 5, rng)
      problem = { expression: `The ratio is 2 red to 1 blue. If there are ${2 * a} red, how many blue?`, answer: a, explanation: 'There is one blue for every two red.' }
      break
    }
    case 'algebra': {
      const x = integer(2, 15, rng), added = integer(2, 10, rng)
      problem = { expression: `If x + ${added} = ${x + added}, what is x?`, answer: x, explanation: `Subtract ${added} from ${x + added}.` }
      break
    }
  }
  const objective = objectivesForYear(year).find(o => o.topic === topic)
  if (!objective) throw new Error('missing_curriculum_objective')
  return {
    id: crypto.randomUUID(), expression: problem.expression, correctAnswer: problem.answer,
    options: optionsFor(problem.answer, rng), type: 'mixed',
    year, topic, objectiveId: objective.id, explanation: problem.explanation,
  }
}
