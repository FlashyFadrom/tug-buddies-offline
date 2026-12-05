'use client'

// Offline edition: no subscription, no payments and no sign-in. Everything is open.

import { useEffect, useState } from 'react'
import type { AgeBand, SubjectId } from '@/lib/quiz/types'
import { subjectAvailable } from './subject-access'

export interface AppSettings {
  pass_required: boolean
  price_label: string
  free_trial_days: number
  free_history_days: number
  free_subjects: Partial<Record<AgeBand, SubjectId[]>>
  /** People per family, including the grown-up: 6 = you + 5 children. */
  family_max_people: number
}

export interface PassState {
  required: boolean
  signed_in: boolean
  active: boolean
  status: string
  renews_on: string | null
  cancel_at_period_end: boolean
  pass_type?: 'lifetime' | 'temporary' | 'paid'
}

const DEFAULTS: AppSettings = {
  pass_required: false,
  price_label: '£10 a year',
  free_trial_days: 14,
  free_history_days: 7,
  free_subjects: {},
  family_max_people: 6,
}

export function loadSettings(): Promise<AppSettings> {
  return Promise.resolve(DEFAULTS)
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  useEffect(() => {
    loadSettings().then(setSettings)
  }, [])
  return settings
}

const NO_PASS: PassState = { required: false, signed_in: false, active: false, status: 'none', renews_on: null, cancel_at_period_end: false }

/** No Pass is needed offline. */
export function usePass() {
  return { pass: NO_PASS as PassState | null, refresh: () => Promise.resolve() }
}

// ---------------------------------------------------------------------------------------------
// Free trial: counted from the first game played on this device.
// ---------------------------------------------------------------------------------------------

const FIRST_PLAYED_KEY = 'tug-of-sums:first-played'
const DAY = 24 * 60 * 60 * 1000

export function markPlayed() {
  try {
    if (!window.localStorage.getItem(FIRST_PLAYED_KEY)) window.localStorage.setItem(FIRST_PLAYED_KEY, String(Date.now()))
  } catch {
    // ignore
  }
}

export function trialDaysLeft(settings: AppSettings, now = Date.now()): number {
  let first = now
  try {
    first = Number(window.localStorage.getItem(FIRST_PLAYED_KEY)) || now
  } catch {
    // ignore
  }
  return Math.max(0, Math.ceil((first + settings.free_trial_days * DAY - now) / DAY))
}

/** What this family can do right now. Everything is open while charging is switched off. */
export function access(settings: AppSettings | null, pass: PassState | null) {
  const charging = Boolean(settings?.pass_required)
  const hasPass = Boolean(pass?.active)
  const open = !charging || hasPass
  const daysLeft = settings ? trialDaysLeft(settings) : 0
  return {
    charging,
    hasPass,
    /** Games against the computer: during the trial or with a Pass. */
    canPlayComputer: open || daysLeft > 0,
    /** Making a friend game (joining one is always free). */
    canHostFriends: open,
    trialDaysLeft: daysLeft,
    subjectOpen: (band: AgeBand, subject: SubjectId) => subjectAvailable({
      pass_required: charging,
      free_subjects: settings?.free_subjects,
    }, hasPass, band, subject),
    historyDays: open ? null : (settings?.free_history_days ?? 7),
  }
}
