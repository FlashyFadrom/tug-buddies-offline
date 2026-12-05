// Tiny sound effects made with the Web Audio API — no audio files needed.

export type SoundName = 'pull' | 'correct' | 'wrong' | 'splash' | 'win' | 'pop'

const KEY = 'tug-of-sums:sound'
let ctx: AudioContext | null = null
const listeners = new Set<(on: boolean) => void>()

export function isSoundOn(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // ignore
  }
  listeners.forEach(l => l(on))
}

export function onSoundChange(cb: (on: boolean) => void) {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      ctx = new AC()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(ac: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.15) {
  const o = ac.createOscillator()
  const g = ac.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, ac.currentTime + start)
  g.gain.setValueAtTime(0, ac.currentTime + start)
  g.gain.linearRampToValueAtTime(vol, ac.currentTime + start + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur)
  o.connect(g).connect(ac.destination)
  o.start(ac.currentTime + start)
  o.stop(ac.currentTime + start + dur + 0.05)
}

function noise(ac: AudioContext, start: number, dur: number, from: number, to: number, vol = 0.25) {
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ac.createBufferSource()
  src.buffer = buffer
  const filter = ac.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(from, ac.currentTime + start)
  filter.frequency.exponentialRampToValueAtTime(to, ac.currentTime + start + dur)
  const g = ac.createGain()
  g.gain.setValueAtTime(vol, ac.currentTime + start)
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur)
  src.connect(filter).connect(g).connect(ac.destination)
  src.start(ac.currentTime + start)
}

export function playSound(name: SoundName) {
  if (typeof window === 'undefined' || !isSoundOn()) return
  const ac = audio()
  if (!ac) return
  switch (name) {
    case 'pull':
      noise(ac, 0, 0.35, 2500, 300, 0.18)
      tone(ac, 180, 0, 0.18, 'triangle', 0.1)
      break
    case 'correct':
      tone(ac, 660, 0, 0.15)
      tone(ac, 990, 0.1, 0.25)
      break
    case 'wrong':
      tone(ac, 220, 0, 0.25, 'square', 0.06)
      tone(ac, 165, 0.12, 0.3, 'square', 0.06)
      break
    case 'splash':
      noise(ac, 0, 0.7, 1200, 120, 0.35)
      tone(ac, 120, 0, 0.3, 'sine', 0.2)
      break
    case 'win':
      ;[523, 659, 784, 1047].forEach((f, i) => tone(ac, f, 0.35 + i * 0.12, 0.3, 'triangle', 0.12))
      break
    case 'pop':
      tone(ac, 880, 0, 0.08, 'sine', 0.1)
      break
  }
}
