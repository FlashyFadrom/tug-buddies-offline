// Grown-up (12+) questions for family games. Same compact rows as the children's banks:
// [topic, prompt, options (CORRECT FIRST), fact?, extras?]. Four options each.
// Written to stay true over time: no "current champion" style questions.
import type { Row } from '../../build'
import type { QuizQuestion, SubjectId } from '../../types'

export type { Row }

export type GrownUpQuestion = Omit<QuizQuestion, 'band' | 'curriculum'> & { band: 'adult' }

export const GROWN_UP_SECTIONS: { id: SubjectId; name: string; emoji: string; blurb: string }[] = [
  { id: 'general', name: 'General Knowledge', emoji: '💡', blurb: 'A bit of everything' },
  { id: 'sport', name: 'Sport', emoji: '⚽', blurb: 'Football, cricket, Olympics and more' },
  { id: 'music', name: 'Music', emoji: '🎵', blurb: 'Pop, classics and instruments' },
  { id: 'film-tv', name: 'Film & TV', emoji: '🎬', blurb: 'Movies, shows and famous faces' },
  { id: 'fashion', name: 'Fashion & Style', emoji: '👗', blurb: 'Designers, fabrics and famous looks' },
  { id: 'food-drink', name: 'Food & Drink', emoji: '🍲', blurb: 'Dishes, ingredients and cooking' },
  { id: 'geography', name: 'UK & World', emoji: '🌍', blurb: 'Places, capitals and landmarks' },
  { id: 'history', name: 'History', emoji: '🏛️', blurb: 'People and events that shaped the world' },
  { id: 'science', name: 'Science & Nature', emoji: '🔬', blurb: 'Space, the body, animals and inventions' },
  { id: 'arts-words', name: 'Arts & Words', emoji: '📚', blurb: 'Books, art and the English language' },
]

export function grownUpBank(subject: SubjectId, rows: Row[]): GrownUpQuestion[] {
  return rows.map(([topic, prompt, options, fact, extras], i) => ({
    id: `adult-${subject}-${String(i + 1).padStart(3, '0')}`,
    subject,
    band: 'adult',
    topic,
    prompt,
    options,
    ...(fact ? { fact } : {}),
    ...(extras?.picture ? { picture: extras.picture } : {}),
    country: extras?.country ?? 'ALL',
    reviewed: false,
  }))
}
