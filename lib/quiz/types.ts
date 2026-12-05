// Quiz content model. Questions are tagged by UK age band and curriculum area so
// other countries' packs can be added later alongside the UK one.

/** UK stages: Early Years (3–5), Key Stage 1 (5–7), Key Stage 2 (7–11). */
export type AgeBand = 'eyfs' | 'ks1' | 'ks2' | 'adult'

export type SubjectId =
  | 'colours-shapes'
  | 'animals'
  | 'counting'
  | 'letters'
  | 'my-world'
  | 'geography'
  | 'history'
  | 'science'
  | 'festivals'
  | 'general'
  | 'sport'
  | 'music'
  | 'film-tv'
  | 'fashion'
  | 'food-drink'
  | 'arts-words'

export type FestivalId =
  | 'christmas'
  | 'easter'
  | 'diwali'
  | 'eid'
  | 'hanukkah'
  | 'chinese-new-year'
  | 'bonfire-night'
  | 'pancake-day'
  | 'remembrance'
  | 'holi'
  | 'vaisakhi'
  | 'harvest'
  | 'saints-days'

/** Where a question applies: 'GB' for UK-specific facts, 'ALL' for anywhere. */
export type Country = 'GB' | 'ALL'

export interface QuizQuestion {
  id: string
  subject: SubjectId
  band: AgeBand
  /** Short topic name, e.g. "Capital cities". */
  topic: string
  /** UK national curriculum / EYFS area this supports. */
  curriculum?: string
  prompt: string
  /** Big picture shown with the question: an emoji, or "flag:fr" for a drawn flag. */
  picture?: string
  /** Answer choices. In the source banks the correct answer is always written first. */
  options: string[]
  /** A one-line "Did you know?" shown after answering. */
  fact?: string
  festival?: FestivalId
  country: Country
  /** False until a person has checked the question. */
  reviewed: boolean
}

export interface Subject {
  id: SubjectId
  name: string
  emoji: string
  bands: AgeBand[]
  blurb: string
}

export const AGE_BANDS: { id: AgeBand; label: string; ages: string; blurb: string }[] = [
  { id: 'eyfs', label: 'Little Learners', ages: '3–5', blurb: 'Pictures, read aloud, no timer' },
  { id: 'ks1', label: 'Key Stage 1', ages: '5–7', blurb: 'Years 1–2' },
  { id: 'ks2', label: 'Key Stage 2', ages: '7–11', blurb: 'Years 3–6' },
  { id: 'adult', label: 'Grown-ups & Teens', ages: '12+', blurb: '10 quiz categories for families and older players' },
]

export const SUBJECTS: Subject[] = [
  { id: 'colours-shapes', name: 'Colours & Shapes', emoji: '🎨', bands: ['eyfs'], blurb: 'Red, blue, circles and stars' },
  { id: 'animals', name: 'Animals', emoji: '🐾', bands: ['eyfs'], blurb: 'Who says moo? Where do fish live?' },
  { id: 'counting', name: 'Counting', emoji: '🔢', bands: ['eyfs'], blurb: 'How many can you see?' },
  { id: 'letters', name: 'Letters & Sounds', emoji: '🔤', bands: ['eyfs'], blurb: 'First sounds and phonics' },
  { id: 'my-world', name: 'My World', emoji: '🏡', bands: ['eyfs'], blurb: 'Weather, food, my body and home' },
  { id: 'geography', name: 'Geography', emoji: '🌍', bands: ['ks1', 'ks2', 'adult'], blurb: 'Countries, capitals, flags and oceans' },
  { id: 'history', name: 'History', emoji: '🏰', bands: ['ks1', 'ks2', 'adult'], blurb: 'Romans, Vikings, Victorians and famous people' },
  { id: 'science', name: 'Science & Nature', emoji: '🔬', bands: ['ks1', 'ks2', 'adult'], blurb: 'Space, plants, the body and materials' },
  { id: 'festivals', name: 'Festivals', emoji: '🎉', bands: ['eyfs', 'ks1', 'ks2'], blurb: 'Celebrations around the year' },
  { id: 'general', name: 'General Knowledge', emoji: '💡', bands: ['ks1', 'ks2', 'adult'], blurb: 'Fun facts about everything' },
  { id: 'sport', name: 'Sport', emoji: '⚽', bands: ['adult'], blurb: 'Football, cricket, Olympics and more' },
  { id: 'music', name: 'Music', emoji: '🎵', bands: ['adult'], blurb: 'Popular music, classics and instruments' },
  { id: 'film-tv', name: 'Film & TV', emoji: '🎬', bands: ['adult'], blurb: 'Movies, shows and famous faces' },
  { id: 'fashion', name: 'Fashion & Style', emoji: '👗', bands: ['adult'], blurb: 'Designers, fabrics and famous looks' },
  { id: 'food-drink', name: 'Food & Drink', emoji: '🍲', bands: ['adult'], blurb: 'Dishes, ingredients and cooking' },
  { id: 'arts-words', name: 'Arts & Words', emoji: '📚', bands: ['adult'], blurb: 'Books, art and the English language' },
]

export const FESTIVALS: Record<FestivalId, { name: string; emoji: string; months: number[] }> = {
  // months are 1–12. Moveable festivals use the months they usually fall in;
  // check these each year (Eid moves about 11 days earlier every year).
  christmas: { name: 'Christmas', emoji: '🎄', months: [11, 12] },
  easter: { name: 'Easter', emoji: '🐣', months: [3, 4] },
  diwali: { name: 'Diwali', emoji: '🪔', months: [10, 11] },
  eid: { name: 'Eid', emoji: '🌙', months: [2, 3, 5, 6] },
  hanukkah: { name: 'Hanukkah', emoji: '🕎', months: [12] },
  'chinese-new-year': { name: 'Chinese New Year', emoji: '🐉', months: [1, 2] },
  'bonfire-night': { name: 'Bonfire Night', emoji: '🎆', months: [10, 11] },
  'pancake-day': { name: 'Pancake Day', emoji: '🥞', months: [2, 3] },
  remembrance: { name: 'Remembrance Day', emoji: '🕊️', months: [11] },
  holi: { name: 'Holi', emoji: '🎨', months: [3] },
  vaisakhi: { name: 'Vaisakhi', emoji: '🌾', months: [4] },
  harvest: { name: 'Harvest Festival', emoji: '🍎', months: [9, 10] },
  'saints-days': { name: "Saints' Days", emoji: '🏴', months: [3, 4, 11] },
}
