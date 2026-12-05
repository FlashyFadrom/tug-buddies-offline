'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/** Virtual gameplay clock: elapsed real time while paused is never counted. */
export function useSoloPause() {
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  const pausedAt = useRef(0)
  const elapsed = useRef(0)
  const scheduled = useRef<{ due: number; callback: () => void } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const gameNow = useCallback(() => (
    (pausedRef.current ? pausedAt.current : Date.now()) - elapsed.current
  ), [])

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }, [])

  const arm = useCallback(() => {
    clearTimer()
    if (pausedRef.current || !scheduled.current) return
    const delay = Math.max(0, scheduled.current.due - gameNow())
    timer.current = setTimeout(() => {
      if (pausedRef.current) return
      const pending = scheduled.current
      scheduled.current = null
      timer.current = null
      pending?.callback()
    }, delay)
  }, [clearTimer, gameNow])

  const scheduleRobo = useCallback((callback: () => void, ms: number) => {
    scheduled.current = { due: gameNow() + ms, callback }
    arm()
  }, [arm, gameNow])

  const clearRobo = useCallback(() => {
    scheduled.current = null
    clearTimer()
  }, [clearTimer])

  const pause = useCallback(() => {
    if (pausedRef.current) return
    pausedAt.current = Date.now()
    pausedRef.current = true
    clearTimer()
    setPaused(true)
    window.dispatchEvent(new CustomEvent('tugbuddies:game-paused', {detail:{paused:true}}))
  }, [clearTimer])

  const resume = useCallback(() => {
    if (!pausedRef.current) return
    elapsed.current += Date.now() - pausedAt.current
    pausedRef.current = false
    setPaused(false)
    window.dispatchEvent(new CustomEvent('tugbuddies:game-paused', {detail:{paused:false}}))
    arm()
  }, [arm])

  useEffect(() => () => {
    clearTimer()
    if (pausedRef.current) window.dispatchEvent(new CustomEvent('tugbuddies:game-paused', {detail:{paused:false}}))
  }, [clearTimer])

  return { paused, pausedRef, gameNow, pause, resume, scheduleRobo, clearRobo }
}
