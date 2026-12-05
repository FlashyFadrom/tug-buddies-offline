import type { AgeBand, Country, FestivalId, QuizQuestion, SubjectId } from './types'

/**
 * Compact authoring row. The CORRECT answer is always the first option;
 * options are shuffled when a question is shown.
 * [topic, prompt, options, fact?, extras?]
 */
export type Row = [
  topic: string,
  prompt: string,
  options: string[],
  fact?: string,
  extras?: { picture?: string; festival?: FestivalId; country?: Country },
]

export function bank(subject: SubjectId, band: AgeBand, curriculum: string, rows: Row[], batch = ''): QuizQuestion[] {
  return rows.map(([topic, prompt, options, fact, extras], i) => ({
    // batch keeps ids stable when more questions are added later (e.g. "b" → geography-ks1b-001)
    id: `${subject}-${band}${batch}-${String(i + 1).padStart(3, '0')}`,
    subject,
    band,
    topic,
    curriculum,
    prompt,
    options,
    ...(fact ? { fact } : {}),
    ...(extras?.picture ? { picture: extras.picture } : {}),
    ...(extras?.festival ? { festival: extras.festival } : {}),
    country: extras?.country ?? 'ALL',
    reviewed: false,
  }))
}
