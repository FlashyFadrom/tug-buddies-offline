'use client'

// Offline edition: feedback is not sent anywhere.
import type { GameKind } from '@/lib/stats'

export type ReportReason = 'wrong' | 'confusing' | 'too-hard'

export const rateGame = async (_game: GameKind, _mode: 'computer' | 'friend', _rating: 1 | 2 | 3) => false
export const reportQuestion = async (_questionId: string, _reason: ReportReason) => false
