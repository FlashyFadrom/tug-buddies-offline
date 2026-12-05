import type { QuizQuestion } from '../types'
import { EARLY_YEARS } from './early-years'
import { EARLY_YEARS_B } from './early-years-b'
import { GEOGRAPHY } from './geography'
import { GEOGRAPHY_B } from './geography-b'
import { HISTORY } from './history'
import { HISTORY_B } from './history-b'
import { SCIENCE } from './science'
import { SCIENCE_B } from './science-b'
import { FESTIVALS_AND_GENERAL } from './festivals-general'
import { FESTIVALS_AND_GENERAL_B } from './festivals-general-b'
import { GENERATED } from './generated'
import { GROWN_UP_QUESTIONS } from './grown-ups'

const WRITTEN: QuizQuestion[] = [
  ...EARLY_YEARS,
  ...EARLY_YEARS_B,
  ...GEOGRAPHY,
  ...GEOGRAPHY_B,
  ...HISTORY,
  ...HISTORY_B,
  ...SCIENCE,
  ...SCIENCE_B,
  ...FESTIVALS_AND_GENERAL,
  ...FESTIVALS_AND_GENERAL_B,
]

// Generated questions that repeat a written one (same subject, age band, prompt and picture) are left out.
const key = (q: QuizQuestion) => `${q.subject}|${q.band}|${q.prompt.toLowerCase()}|${q.picture ?? ''}`
const written = new Set(WRITTEN.map(key))

/** Every question in the UK pack: written ones plus those generated from checked lists. */
export const UK_QUESTIONS: QuizQuestion[] = [...WRITTEN, ...GENERATED.filter(q => !written.has(key(q))), ...GROWN_UP_QUESTIONS]
