'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { lookupMeanings, type WordMeaning } from '@/lib/word/engine'
import { cleanSpeechText } from '@/lib/speech'

/** Loads meanings for a set of words (only the word lengths needed). */
export function useMeanings(words: string[]): Record<string, WordMeaning> {
  const [meanings, setMeanings] = useState<Record<string, WordMeaning>>({})
  const key = words.join(' ')
  useEffect(() => {
    let cancelled = false
    if (!key) return
    lookupMeanings(key.split(' ')).then(m => {
      if (!cancelled) setMeanings(prev => ({ ...prev, ...m }))
    })
    return () => {
      cancelled = true
    }
  }, [key])
  return meanings
}

/** Reads a word aloud using the browser's built-in voice, if available. */
export function speak(text: string) {
  try {
    const synth = window.speechSynthesis
    if (!synth) return
    const spoken = cleanSpeechText(text)
    if (!spoken) return
    synth.cancel()
    const u = new SpeechSynthesisUtterance(spoken)
    u.lang = 'en-GB'
    u.rate = 0.85
    synth.speak(u)
  } catch {
    // Speech not supported — ignore.
  }
}

export function SpeakButton({ text, className = '' }: { text: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation()
        speak(text)
      }}
      aria-label={`Hear "${text}"`}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full bg-secondary hover:bg-primary/20 transition ${className}`}
    >
      🔊
    </button>
  )
}

export function MeaningText({ meaning }: { meaning?: WordMeaning }) {
  if (!meaning) return <span className="text-muted-foreground">No meaning available</span>
  return (
    <span>
      {meaning.base && (
        <span className="text-muted-foreground">
          {meaning.form} <span className="font-semibold uppercase">{meaning.base}</span> —{' '}
        </span>
      )}
      {meaning.partOfSpeech && <em className="text-muted-foreground">{meaning.partOfSpeech}: </em>}
      {meaning.definition}
      {meaning.example && <span className="block text-muted-foreground italic mt-0.5">“{meaning.example}”</span>}
    </span>
  )
}

export type ReviewTag = 'you' | 'computer' | 'start' | 'missed'

const TAG_STYLE: Record<ReviewTag, { label: string; className: string }> = {
  you: { label: 'You', className: 'bg-primary/15 text-primary' },
  computer: { label: 'Robo', className: 'bg-red-500/15 text-red-600' },
  start: { label: 'Start', className: 'bg-secondary text-secondary-foreground' },
  missed: { label: 'Learn this', className: 'bg-amber-100 text-amber-800' },
}

/** A list of words with meanings, to look back over after a game. */
export function WordReview({ title, items }: { title: string; items: { word: string; tag?: ReviewTag }[] }) {
  const meanings = useMeanings(items.map(i => i.word))
  if (items.length === 0) return null
  return (
    <div className="w-full max-w-lg mx-auto text-left">
      <h3 className="text-lg font-bold mb-2 text-center">{title}</h3>
      <ul className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {items.map(({ word, tag }, i) => (
          <motion.li
            key={`${word}-${i}`}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.04, 0.6) }}
            className="flex gap-3 items-start bg-card border-2 border-border rounded-xl p-3"
          >
            <SpeakButton text={word} className="shrink-0 mt-0.5" />
            <div className="text-sm leading-snug">
              <span className="font-extrabold uppercase tracking-wide mr-2 text-base">{word}</span>
              {tag && (
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full mr-1 ${TAG_STYLE[tag].className}`}>
                  {TAG_STYLE[tag].label}
                </span>
              )}
              <div className="mt-1">
                <MeaningText meaning={meanings[word]} />
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}
