'use client'

// Offline edition: nothing is sent anywhere. Kept so game code can stay unchanged.
export type PlayMode = 'computer' | 'friend'

export function logPlay(_game: string, _mode: PlayMode, _event: 'start' | 'finish') {}

export function useLogStart(_game: string | null, _mode: PlayMode) {}
