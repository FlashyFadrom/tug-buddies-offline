import type { AgeBand, SubjectId } from '@/lib/quiz/types'

/** The three permanently free 12+ subjects, including before the admin setting is migrated. */
export const ADULT_FREE_SUBJECTS: SubjectId[] = ['geography', 'science', 'general']

export interface SubjectAccessSettings {
  pass_required: boolean
  free_subjects?: Partial<Record<AgeBand, SubjectId[]>>
}

/** One rule for the subject picker and direct quiz URLs. */
export function subjectAvailable(
  settings: SubjectAccessSettings,
  hasPass: boolean,
  band: AgeBand,
  subject: SubjectId,
): boolean {
  if (!settings.pass_required || hasPass) return true
  const free = settings.free_subjects?.[band] ?? (band === 'adult' ? ADULT_FREE_SUBJECTS : [])
  return free.includes(subject)
}
