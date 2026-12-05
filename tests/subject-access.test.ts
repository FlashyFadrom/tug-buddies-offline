import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ADULT_FREE_SUBJECTS, subjectAvailable, type SubjectAccessSettings } from '@/lib/account/subject-access'
import { SUBJECTS } from '@/lib/quiz/types'

vi.mock('@/lib/challenge/api', () => ({ isConfigured: () => false }))

const settings: SubjectAccessSettings = {
  pass_required: true,
  free_subjects: {
    eyfs: ['animals', 'counting'],
    ks1: ['geography', 'general'],
    ks2: ['geography', 'general'],
  },
}

const adultSubjects = SUBJECTS.filter(s => s.bands.includes('adult')).map(s => s.id)

describe('12+ Buddies Pass subject access', () => {
  it('offers exactly three free subjects and seven locked subjects without a Pass', () => {
    expect(adultSubjects).toHaveLength(10)
    expect(ADULT_FREE_SUBJECTS).toEqual(['geography', 'science', 'general'])
    const free = adultSubjects.filter(s => subjectAvailable(settings, false, 'adult', s))
    const locked = adultSubjects.filter(s => !subjectAvailable(settings, false, 'adult', s))
    expect(free).toEqual(['geography', 'science', 'general'])
    expect(locked).toEqual(['history', 'sport', 'music', 'film-tv', 'fashion', 'food-drink', 'arts-words'])
  })

  it('unlocks every subject when the global paid-access switch is off', () => {
    for (const subject of adultSubjects) {
      expect(subjectAvailable({ ...settings, pass_required: false }, false, 'adult', subject)).toBe(true)
    }
  })

  it('unlocks every subject for paid or complimentary Pass holders', () => {
    for (const subject of adultSubjects) {
      expect(subjectAvailable(settings, true, 'adult', subject)).toBe(true)
    }
  })

  it('honours an explicit 12+ admin override but keeps the default if no 12+ setting exists', () => {
    expect(subjectAvailable(settings, false, 'adult', 'geography')).toBe(true)
    expect(subjectAvailable({
      pass_required: true,
      free_subjects: { adult: ['music'] },
    }, false, 'adult', 'music')).toBe(true)
    expect(subjectAvailable({
      pass_required: true,
      free_subjects: { adult: ['music'] },
    }, false, 'adult', 'science')).toBe(false)
  })

  it('does not change free subject choices for younger age bands', () => {
    expect(subjectAvailable(settings, false, 'eyfs', 'animals')).toBe(true)
    expect(subjectAvailable(settings, false, 'eyfs', 'letters')).toBe(false)
    expect(subjectAvailable(settings, false, 'ks1', 'geography')).toBe(true)
    expect(subjectAvailable(settings, false, 'ks1', 'science')).toBe(false)
    expect(subjectAvailable(settings, false, 'ks2', 'general')).toBe(true)
    expect(subjectAvailable(settings, false, 'ks2', 'history')).toBe(false)
  })
})

describe('free Quiz Tug access after the computer-game trial expires', () => {
  beforeEach(() => {
    vi.stubGlobal('window', { localStorage: { getItem: () => null } })
  })

  it('keeps the three free 12+ subjects accessible after the trial', async () => {
    const { access } = await import('@/lib/account/pass')
    const result = access({
      pass_required: true,
      price_label: '£5 a year (founding families)',
      free_trial_days: 0,
      free_history_days: 7,
      free_subjects: {},
      family_max_people: 6,
    }, null)
    expect(result.canPlayComputer).toBe(false)
    expect(result.subjectOpen('adult', 'geography')).toBe(true)
    expect(result.subjectOpen('adult', 'science')).toBe(true)
    expect(result.subjectOpen('adult', 'general')).toBe(true)
    expect(result.subjectOpen('adult', 'history')).toBe(false)
  })
})
