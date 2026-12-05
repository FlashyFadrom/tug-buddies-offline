// Questions built from small checked lists rather than written one by one.
// Review the LISTS in this file once (words, sounds, animals, capitals); every question made
// from them is then right by construction. Ids are stable so progress and reviews stick.

import type { AgeBand, QuizQuestion, SubjectId } from '../types'

/** Small deterministic random number generator, so the same question always gets the same wrong answers. */
function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

function pick<T>(from: T[], n: number, rand: () => number): T[] {
  const a = [...from]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, n)
}

function q(
  id: string,
  subject: SubjectId,
  band: AgeBand,
  topic: string,
  curriculum: string,
  prompt: string,
  options: string[],
  fact?: string,
  picture?: string,
): QuizQuestion {
  return {
    id: `gen-${id}`,
    subject,
    band,
    topic,
    curriculum,
    prompt,
    options,
    ...(fact ? { fact } : {}),
    ...(picture ? { picture } : {}),
    country: 'ALL',
    reviewed: false,
  }
}

// ---------------------------------------------------------------------------------------------
// Little Learners: counting
// ---------------------------------------------------------------------------------------------

export const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const COUNT_THINGS = ['🍎', '⭐', '🐟', '🚗', '🌸', '🐤', '🎈', '🍌', '🐞', '⚽']
const num = (n: number) => `${n} ${NUMBER_WORDS[n]}`

function countingOptions(n: number, rand: () => number): string[] {
  const near = [n - 2, n - 1, n + 1, n + 2].filter(x => x >= 1 && x <= 10)
  return [num(n), ...pick(near, 2, rand).map(num)]
}

const counting: QuizQuestion[] = COUNT_THINGS.flatMap((thing, t) =>
  Array.from({ length: 10 }, (_, i) => {
    const n = i + 1
    const id = `counting-eyfs-${t + 1}-${n}`
    return q(id, 'counting', 'eyfs', 'How many?', 'EYFS Mathematics: number', 'How many can you count?',
      countingOptions(n, seeded(id)), `You counted ${NUMBER_WORDS[n]}! Great counting.`, thing.repeat(n))
  }),
)

const nextNumber: QuizQuestion[] = Array.from({ length: 8 }, (_, i) => {
  const a = i + 1
  const answer = a + 3
  const id = `counting-eyfs-next-${a}`
  const wrong = pick([answer - 1, answer + 1, answer + 2].filter(x => x >= 1 && x <= 10 && x !== answer), 2, seeded(id))
  return q(id, 'counting', 'eyfs', 'What comes next?', 'EYFS Mathematics: number patterns',
    `What comes next? ${a}, ${a + 1}, ${a + 2} …`, [num(answer), ...wrong.map(num)], `${a + 2} and one more makes ${answer}.`)
})

// ---------------------------------------------------------------------------------------------
// Little Learners: first sounds (each word starts with the plain sound of its letter)
// ---------------------------------------------------------------------------------------------

export const SOUND_WORDS: [letter: string, emoji: string, word: string][] = [
  ['a', '🐜', 'ant'], ['b', '🐝', 'bee'], ['c', '🐮', 'cow'], ['d', '🦆', 'duck'], ['e', '🥚', 'egg'],
  ['f', '🐸', 'frog'], ['g', '🐐', 'goat'], ['h', '🎩', 'hat'], ['k', '🪁', 'kite'], ['l', '🍋', 'lemon'],
  ['m', '🐒', 'monkey'], ['n', '👃', 'nose'], ['o', '🐙', 'octopus'], ['p', '🐧', 'penguin'], ['q', '👸', 'queen'],
  ['r', '🌈', 'rainbow'], ['s', '🐍', 'snake'], ['t', '⛺', 'tent'], ['u', '☂️', 'umbrella'], ['v', '🚐', 'van'],
  ['w', '🪱', 'worm'], ['y', '🪀', 'yo-yo'], ['z', '🦓', 'zebra'],
]

const sounds: QuizQuestion[] = SOUND_WORDS.flatMap(([letter, emoji, word]) => {
  const others = SOUND_WORDS.filter(w => w[0] !== letter)
  const idA = `letters-eyfs-sound-${letter}`
  const idB = `letters-eyfs-picture-${letter}`
  const wrongLetters = pick(others, 2, seeded(idA)).map(w => w[0])
  const wrongPictures = pick(others, 2, seeded(idB)).map(w => `${w[1]} ${w[2]}`)
  return [
    q(idA, 'letters', 'eyfs', 'First sounds', 'EYFS Literacy: phonics', `What sound does "${word}" start with?`,
      [letter, ...wrongLetters], `${word[0].toUpperCase()}${word.slice(1)} starts with "${letter}".`, emoji),
    q(idB, 'letters', 'eyfs', 'First sounds', 'EYFS Literacy: phonics', `Which one starts with the sound "${letter}"?`,
      [`${emoji} ${word}`, ...wrongPictures], `"${letter}" is for ${word}.`),
  ]
})

// ---------------------------------------------------------------------------------------------
// Key Stage 1: days, months and seasons
// ---------------------------------------------------------------------------------------------

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const days: QuizQuestion[] = DAYS.map((d, i) => {
  const answer = DAYS[(i + 1) % 7]
  const id = `general-ks1-day-after-${d.toLowerCase()}`
  const wrong = pick(DAYS.filter(x => x !== answer && x !== d), 2, seeded(id))
  return q(id, 'general', 'ks1', 'Days of the week', 'KS1 Mathematics: time', `Which day comes after ${d}?`, [answer, ...wrong],
    `There are seven days in a week. ${answer} comes after ${d}.`)
})

const months: QuizQuestion[] = MONTHS.map((m, i) => {
  const answer = MONTHS[(i + 1) % 12]
  const id = `general-ks1-month-after-${m.toLowerCase()}`
  const wrong = pick(MONTHS.filter(x => x !== answer && x !== m), 2, seeded(id))
  return q(id, 'general', 'ks1', 'Months of the year', 'KS1 Mathematics: time', `Which month comes after ${m}?`, [answer, ...wrong],
    `There are twelve months in a year. ${answer} comes after ${m}.`)
})

/** UK seasons. Only months clearly inside a season (no March, June, September or December). */
export const SEASON_MONTHS: [month: string, season: string][] = [
  ['January', 'Winter'], ['February', 'Winter'], ['April', 'Spring'], ['May', 'Spring'],
  ['July', 'Summer'], ['August', 'Summer'], ['October', 'Autumn'], ['November', 'Autumn'],
]
const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter']

const seasons: QuizQuestion[] = SEASON_MONTHS.map(([month, season]) => {
  const id = `general-ks1-season-${month.toLowerCase()}`
  const wrong = pick(SEASONS.filter(s => s !== season), 2, seeded(id))
  return q(id, 'general', 'ks1', 'Seasons', 'KS1 Science: seasonal changes', `In the UK, which season is ${month} in?`, [season, ...wrong],
    `In the UK, ${month} is in ${season.toLowerCase()}.`)
})

// ---------------------------------------------------------------------------------------------
// Key Stage 1: fruit or vegetable (no tricky ones like tomatoes)
// ---------------------------------------------------------------------------------------------

export const FRUITS: [emoji: string, name: string][] = [
  ['🍎', 'apple'], ['🍌', 'banana'], ['🍊', 'orange'], ['🍐', 'pear'], ['🍇', 'grapes'], ['🍓', 'strawberries'], ['🍒', 'cherries'], ['🍍', 'pineapple'],
]
export const VEGETABLES: [emoji: string, name: string][] = [
  ['🥕', 'carrot'], ['🥔', 'potato'], ['🥦', 'broccoli'], ['🧅', 'onion'], ['🥬', 'cabbage'], ['🌽', 'sweetcorn'],
]

const title = (name: string) => `${name[0].toUpperCase()}${name.slice(1)}`
const isPlural = (name: string) => name.endsWith('s')

const fruitVeg: QuizQuestion[] = [
  ...FRUITS.map(([emoji, name]) =>
    q(`science-ks1-fruit-${name}`, 'science', 'ks1', 'Fruit and vegetables', 'KS1 Science: plants',
      `${title(name)}: fruit or vegetable?`, ['Fruit', 'Vegetable'],
      `${title(name)} ${isPlural(name) ? 'are' : 'is a'} fruit: ${isPlural(name) ? 'they hold' : 'it holds'} the plant's seeds.`, emoji)),
  ...VEGETABLES.map(([emoji, name]) =>
    q(`science-ks1-veg-${name}`, 'science', 'ks1', 'Fruit and vegetables', 'KS1 Science: plants',
      `${title(name)}: fruit or vegetable?`, ['Vegetable', 'Fruit'], `${title(name)} is a vegetable.`, emoji)),
]

// ---------------------------------------------------------------------------------------------
// Key Stage 2: animal groups
// ---------------------------------------------------------------------------------------------

export const ANIMAL_GROUPS: Record<string, { fact: string; members: [emoji: string, name: string][] }> = {
  Mammal: { fact: 'Mammals breathe air, have hair or fur, and feed their babies milk.', members: [['🐋', 'whale'], ['🦇', 'bat'], ['🐬', 'dolphin'], ['🐘', 'elephant'], ['🐇', 'rabbit'], ['🐴', 'horse']] },
  Bird: { fact: 'Birds have feathers and lay eggs, even the ones that cannot fly.', members: [['🐧', 'penguin'], ['🦉', 'owl'], ['🦢', 'swan'], ['🦅', 'eagle'], ['🐦', 'robin']] },
  Fish: { fact: 'Fish live in water and breathe through gills.', members: [['🦈', 'shark'], ['🐟', 'salmon'], ['🐡', 'pufferfish']] },
  Reptile: { fact: 'Reptiles have dry, scaly skin and most lay eggs.', members: [['🐊', 'crocodile'], ['🐍', 'snake'], ['🦎', 'lizard'], ['🐢', 'tortoise']] },
  Amphibian: { fact: 'Amphibians start life in water and can live on land when grown.', members: [['🐸', 'frog']] },
  Insect: { fact: 'Insects have six legs and three body parts.', members: [['🐜', 'ant'], ['🐝', 'bee'], ['🦋', 'butterfly'], ['🐞', 'ladybird'], ['🪲', 'beetle']] },
}

const animalGroups: QuizQuestion[] = Object.entries(ANIMAL_GROUPS).flatMap(([group, { fact, members }]) =>
  members.map(([emoji, name]) => {
    const id = `science-ks2-group-${name}`
    const wrong = pick(Object.keys(ANIMAL_GROUPS).filter(g => g !== group), 3, seeded(id))
    return q(id, 'science', 'ks2', 'Animal groups', 'KS2 Science: classification',
      `What kind of animal is a${name.match(/^[aeiou]/) ? 'n' : ''} ${name}?`, [group, ...wrong], `A${name.match(/^[aeiou]/) ? 'n' : ''} ${name} is a ${group.toLowerCase()}. ${fact}`, emoji)
  }),
)

// ---------------------------------------------------------------------------------------------
// Key Stage 2: capital cities, asked the other way round
// ---------------------------------------------------------------------------------------------

export const CAPITALS: [country: string, capital: string][] = [
  ['France', 'Paris'], ['Italy', 'Rome'], ['Spain', 'Madrid'], ['Germany', 'Berlin'], ['Ireland', 'Dublin'], ['Japan', 'Tokyo'],
  ['Nigeria', 'Abuja'], ['the USA', 'Washington, D.C.'], ['Australia', 'Canberra'], ['Canada', 'Ottawa'], ['India', 'New Delhi'],
  ['Egypt', 'Cairo'], ['Kenya', 'Nairobi'], ['Brazil', 'Brasília'], ['China', 'Beijing'], ['Portugal', 'Lisbon'], ['Greece', 'Athens'],
  ['the Netherlands', 'Amsterdam'], ['Belgium', 'Brussels'], ['Norway', 'Oslo'], ['Sweden', 'Stockholm'], ['Denmark', 'Copenhagen'],
  ['Poland', 'Warsaw'], ['Ghana', 'Accra'], ['Jamaica', 'Kingston'], ['Mexico', 'Mexico City'], ['Argentina', 'Buenos Aires'],
  ['Russia', 'Moscow'], ['Ukraine', 'Kyiv'],
]
const cap = (c: string) => c.replace(/^the /, 'The ')

const capitalsReverse: QuizQuestion[] = CAPITALS.map(([country, capital]) => {
  const id = `geography-ks2-capital-of-${capital.toLowerCase().replace(/[^a-z]+/g, '-')}`
  const wrong = pick(CAPITALS.filter(c => c[0] !== country), 3, seeded(id)).map(c => cap(c[0]))
  return q(id, 'geography', 'ks2', 'Capital cities', 'KS2 Geography: locational knowledge',
    `${capital} is the capital city of which country?`, [cap(country), ...wrong], `${capital} is the capital of ${country}.`)
})

/** Every generated question. */
export const GENERATED: QuizQuestion[] = [
  ...counting,
  ...nextNumber,
  ...sounds,
  ...days,
  ...months,
  ...seasons,
  ...fruitVeg,
  ...animalGroups,
  ...capitalsReverse,
]
