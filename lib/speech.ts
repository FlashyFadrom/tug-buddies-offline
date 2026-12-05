/**
 * Text-to-speech preparation for words actually visible in the game.
 *
 * Quiz choices often start with decorative emoji and keycap icons. Passing
 * those symbols to platform speech synthesis can cause seemingly random extra
 * words or sounds between choices.
 */
export function cleanSpeechText(value: string): string {
  return value
    // Flags displayed via a custom flag image in Quiz Tug.
    .replace(/flag:[a-z]{2,3}\b/gi, 'flag')
    // Strip emoji keycap sequences (including the digit) before punctuation cleanup.
    .replace(/[0-9#*]\uFE0F?\u20E3/gu, ' ')
    // Strip national flags (pairs of regional indicator symbols).
    .replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, ' ')
    // Strip emoji and their modifiers, joiners and variation selectors.
    .replace(/[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}\u{FE0E}\u{FE0F}\u{200D}\u{200B}\u{20E3}]/gu, ' ')
    // Other non-verbal decorative marks can be read out as symbol names.
    .replace(/[\u2026\u25AA-\u25FF\u2600-\u27BF]/gu, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Read the visible question, then each visible answer choice with a clear pause. */
export function quizSpeech(prompt: string, options: readonly string[]): string {
  const question = cleanSpeechText(prompt)
  const choices = options.map(cleanSpeechText).filter(Boolean)
  const spokenQuestion = /[.!?]$/.test(question) ? question : question ? `${question}.` : ''
  return [spokenQuestion, choices.length ? `Your choices are: ${choices.map(choice =>
    /[.!?]$/.test(choice) ? choice : `${choice}.`
  ).join(' ')}` : ''].filter(Boolean).join(' ')
}
