import { describe, expect, it } from 'vitest'
import { cleanSpeechText, quizSpeech } from '@/lib/speech'

describe('game speech preparation', () => {
  it('strips visible icon glyphs without saying their symbol names', () => {
    expect(cleanSpeechText('🍎 Apple')).toBe('Apple')
    expect(cleanSpeechText('❤️ Red heart')).toBe('Red heart')
    expect(cleanSpeechText('👩🏽‍🚀 Astronaut')).toBe('Astronaut')
    expect(cleanSpeechText('🇬🇧 United Kingdom')).toBe('United Kingdom')
    expect(cleanSpeechText('3️⃣ Three')).toBe('Three')
    expect(cleanSpeechText('⚪ Circle')).toBe('Circle')
    expect(cleanSpeechText('💙 Blue heart')).toBe('Blue heart')
  })

  it('cleans punctuation artifacts and keeps genuine spoken content', () => {
    expect(cleanSpeechText('Which animal says "moo"?')).toBe('Which animal says "moo"?')
    expect(cleanSpeechText('Which picture starts with "o"?')).toBe('Which picture starts with "o"?')
    expect(cleanSpeechText('What comes next? ⭐ ⭐ ❤️ ⭐ ⭐ …')).toBe('What comes next?')
    expect(cleanSpeechText('flag:gb')).toBe('flag')
    expect(cleanSpeechText('⭐ 🟦')).toBe('')
  })

  it('reads only the question and choices, with pauses rather than repeated or-comma sounds', () => {
    expect(quizSpeech('Which one is red?', ['🍎 Apple', '🍌 Banana', '🥦 Broccoli']))
      .toBe('Which one is red? Your choices are: Apple. Banana. Broccoli.')
  })

  it('does not read blank visual options or append awkward punctuation', () => {
    expect(quizSpeech('Pick a shape', ['⭐ Star', ' ', '⚪ Circle']))
      .toBe('Pick a shape. Your choices are: Star. Circle.')
    expect(quizSpeech('What comes next?', ['⭐', '❤️ Heart', '⚪ Circle']))
      .toBe('What comes next? Your choices are: Heart. Circle.')
  })
})
