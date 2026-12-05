// Generates the dictionary for the word games:
//   lib/word/words.json     — valid words, how common each is, and start words (loaded by the games)
//   lib/word/meanings-N.json — a short meaning for every word, per length (loaded for the word review)
//
// Only words with a real meaning are accepted, so odd entries like "hes" are left out.
//
// To regenerate:
//   npm install --no-save wordlist-english naughty-words wordnet-db
//   node scripts/build-word-list.mjs
//
// Sources (both free to use with notice):
//   SCOWL word lists via wordlist-english — © Kevin Atkinson
//   WordNet 3.1 via wordnet-db — © Princeton University

import { createRequire } from 'module'
import { readFileSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const require = createRequire(import.meta.url)

// SCOWL size levels: lower = more common. 55 still excludes most obscure words.
const TIERS = [10, 20, 35, 40, 50, 55]
const LENGTHS = [3, 4, 5, 6]
// Start words must be common and have plenty of possible moves...
const START_MAX_TIER = 20
const START_MIN_NEIGHBOURS = 5
// ...and at least this many of those moves must be everyday words.
const COMMON_MAX_TIER = 20
const START_MIN_COMMON_NEIGHBOURS = 3
// Scramble words: common words (tier index <= 2, i.e. SCOWL 35).
const SCRAMBLE_MAX_TIER = 2

// Child-friendly filter: naughty-words plus extra words it misses.
const EXTRA_BLOCKED = [
  'arse', 'piss', 'crap', 'damn', 'hell', 'bugger', 'sod', 'slag', 'tart', 'bum', 'bums',
  'homo', 'gook', 'wop', 'paki', 'jap', 'chink', 'dyke', 'dago', 'kill', 'drug', 'drugs',
  'booze', 'nazi', 'gun', 'guns', 'bomb', 'bombs', 'thong', 'bra', 'bras', 'pimp', 'hump',
  'stab', 'shag', 'snog', 'knob', 'tosh', 'git', 'twit', 'prat', 'boob', 'pee', 'poo',
  'wee', 'puke', 'vomit', 'bong', 'weed', 'crack', 'cocky', 'balls', 'nob', 'tramp',
  'lesbo', 'queer', 'tranny', 'retard', 'spaz', 'cripple', 'midget', 'loser', 'idiot',
  'moron', 'dumb', 'stupid', 'fatso', 'ugly', 'hooker', 'beer', 'wine', 'vodka', 'gin', 'rum',
  'whisky', 'cigar', 'opium', 'heroin', 'meth', 'coke', 'lsd', 'sperm', 'ovary', 'womb', 'pubic',
  'naked', 'lust', 'bosom', 'breast', 'nipple', 'loins', 'groin', 'rapist',
  'slave', 'dork', 'nerd',
  // slurs and adult/drug words found in a later scan
  'wog', 'yid', 'gyp', 'gypsy', 'gypsies', 'squaw', 'coolie', 'honky', 'limey', 'pom', 'pommy', 'nonce', 'bender',
  'cretin', 'psycho', 'loony', 'nutter', 'hussy', 'harlot', 'wench', 'floozy', 'berk', 'bloody', 'crappy', 'turd',
  'boozer', 'dope', 'spliff', 'junkie', 'condom', 'bonk', 'randy', 'sleazy', 'sleaze', 'molest', 'hanged', 'jihad', 'yob', 'thug', 'scum', 'slob', 'freak', 'twerp', 'wimp', 'swine', 'jerk', 'creep', 'bitchy', 'tramp', 'drunk', 'pervert', 'perv', 'fanny', 'tosser', 'wanker', 'sod', 'fart', 'farts', 'lynch', 'noose', 'gore', 'gory', 'corpse', 'murder', 'suicide',
]
const blocked = new Set()
for (const w of [...require('naughty-words').en, ...EXTRA_BLOCKED]) {
  const lower = w.toLowerCase()
  if (!/^[a-z]+$/.test(lower)) continue
  for (const form of [lower, lower + 's', lower + 'es', lower + 'y', lower + 'ed', lower + 'er']) blocked.add(form)
}

// ---------- WordNet meanings ----------
const wnDir = join(dirname(require.resolve('wordnet-db/package.json')), 'dict')
const POS = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' }
const glossByOffset = {}
const senses = new Map() // lemma -> [{pos, tagCount, offset}]

for (const pos of Object.keys(POS)) {
  const glosses = new Map()
  for (const line of readFileSync(join(wnDir, `data.${pos}`), 'utf8').split('\n')) {
    if (!/^\d{8} /.test(line)) continue
    const bar = line.indexOf(' | ')
    if (bar > 0) glosses.set(line.slice(0, 8), line.slice(bar + 3).trim())
  }
  glossByOffset[pos] = glosses
  for (const line of readFileSync(join(wnDir, `index.${pos}`), 'utf8').split('\n')) {
    if (!line || line.startsWith(' ')) continue
    const parts = line.trim().split(/\s+/)
    const lemma = parts[0]
    if (!/^[a-z]+$/.test(lemma)) continue
    const synsetCount = Number(parts[2])
    const offsets = parts.slice(parts.length - synsetCount)
    const tagCount = Number(parts[parts.length - synsetCount - 1])
    if (!senses.has(lemma)) senses.set(lemma, [])
    senses.get(lemma).push({ pos, tagCount, offset: offsets[0] })
  }
}

// Picks the most frequent sense; returns { pos, def, example? }.
function meaningOf(lemma) {
  const list = senses.get(lemma)
  if (!list) return null
  const best = [...list].sort((a, b) => b.tagCount - a.tagCount)[0]
  const gloss = glossByOffset[best.pos].get(best.offset)
  if (!gloss) return null
  // Keep a short example sentence only if it actually uses the word.
  const example = (gloss.match(/"([^"]{4,90})"/g) || [])
    .map(q => q.slice(1, -1))
    .find(q => new RegExp(`\\b${lemma}`, 'i').test(q))
  let def = gloss.split(/;\s*"/)[0].replace(/"[^"]*"/g, '').split(';')[0]
  def = def.replace(/:\s.*$/, '').replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  def = def.replace(/[;,:]$/, '')
  if (def.length > 110) def = def.slice(0, def.lastIndexOf(' ', 107)) + '…'
  if (!def) return null
  const m = { pos: POS[best.pos], def, tagCount: best.tagCount }
  if (example) m.example = example
  return m
}

// Small words WordNet doesn't define (pronouns, joining words), with child-friendly meanings.
const FUNCTION_WORDS = {
  the: 'used before a noun to point to a particular thing', and: 'joins words or ideas together',
  you: 'the person someone is talking to', are: 'a form of "be", as in "we are happy"',
  was: 'a form of "be" for the past, as in "it was sunny"', were: 'a form of "be" for the past, as in "they were late"',
  his: 'belonging to him', her: 'belonging to her, or a word for a girl or woman', its: 'belonging to it',
  our: 'belonging to us', for: 'meant to be given to, or because of', but: 'used to add something different',
  with: 'together with someone or something', from: 'showing where something started',
  they: 'the people or things being talked about', them: 'the people or things being talked about',
  this: 'the thing here or near', that: 'the thing there or further away', what: 'asks about a thing',
  when: 'asks about time', who: 'asks about a person', why: 'asks for a reason', how: 'asks about the way something happens',
  she: 'a girl or woman already talked about', him: 'a boy or man already talked about',
  has: 'a form of "have", as in "she has a cat"', had: 'a form of "have" for the past',
  into: 'to the inside of', onto: 'to a position on top of', your: 'belonging to you', mine: 'belonging to me',
  yours: 'belonging to you', theirs: 'belonging to them', ours: 'belonging to us', hers: 'belonging to her',
  their: 'belonging to them', these: 'the things here', those: 'the things there', than: 'used to compare',
  then: 'at that time, or next', there: 'in that place', where: 'asks about a place', which: 'asks which one',
  whom: 'which person', whose: 'asks who something belongs to', been: 'a form of "be", as in "I have been there"',
  does: 'a form of "do", as in "he does his homework"', did: 'a form of "do" for the past', done: 'finished',
  got: 'past of "get"', off: 'away from, or not switched on', any: 'one or some, it does not matter which',
  some: 'a few, or an amount of', each: 'every single one', both: 'the two together', many: 'a large number of',
  much: 'a large amount of', more: 'a bigger amount', most: 'the biggest amount', very: 'really, a lot',
  also: 'as well, too', just: 'only, or a moment ago', too: 'as well, or more than is wanted', not: 'used to say no',
  nor: 'and not', yet: 'until now, or but', our_: '',
  can: 'to be able to', could: 'was able to, or might', would: 'used to talk about something imagined',
  should: 'ought to', shall: 'will, used to talk about the future', will: 'used to talk about the future',
  may: 'might, or to be allowed to', might: 'perhaps will', must: 'have to', ago: 'in the past',
  upon: 'on', unto: 'to', till: 'until', until: 'up to the time when', since: 'from that time until now',
  among: 'in the middle of a group', about: 'on the subject of, or nearly', above: 'higher than',
  below: 'lower than', under: 'beneath', after: 'later than', again: 'one more time', ever: 'at any time',
  never: 'not at any time', often: 'many times', today: 'this day', okay: 'all right', hello: 'a greeting',
}
delete FUNCTION_WORDS.our_

// Base word for plurals and verb forms, e.g. cats -> cat, baked -> bake, stopped -> stop.
const IRREGULAR = {
  men: 'man', mice: 'mouse', feet: 'foot', teeth: 'tooth', geese: 'goose', ran: 'run', ate: 'eat',
  sat: 'sit', sang: 'sing', sung: 'sing', swam: 'swim', drank: 'drink', drove: 'drive', rode: 'ride',
  wrote: 'write', broke: 'break', spoke: 'speak', woke: 'wake', froze: 'freeze', chose: 'choose',
  stole: 'steal', bit: 'bite', hid: 'hide', fed: 'feed', led: 'lead', met: 'meet', fell: 'fall',
  felt: 'feel', kept: 'keep', slept: 'sleep', wept: 'weep', swept: 'sweep', left: 'leave', lent: 'lend',
  sent: 'send', spent: 'spend', built: 'build', made: 'make', paid: 'pay', said: 'say', laid: 'lay',
  sold: 'sell', told: 'tell', held: 'hold', stood: 'stand', took: 'take', shook: 'shake', came: 'come',
  gave: 'give', went: 'go', knew: 'know', grew: 'grow', blew: 'blow', flew: 'fly', drew: 'draw',
  threw: 'throw', saw: 'see', wore: 'wear', tore: 'tear', bore: 'bear', swore: 'swear', won: 'win',
  dug: 'dig', hung: 'hang', stung: 'sting', swung: 'swing', clung: 'cling', lost: 'lose', shot: 'shoot',
  found: 'find', bound: 'bind', wound: 'wind', ground: 'grind', fought: 'fight', bought: 'buy',
  brought: 'bring', caught: 'catch', taught: 'teach', thought: 'think', sought: 'seek', began: 'begin',
  begun: 'begin', rang: 'ring', rung: 'ring', sank: 'sink', sunk: 'sink', shrank: 'shrink', spun: 'spin',
  rose: 'rise', risen: 'rise', given: 'give', taken: 'take', eaten: 'eat', fallen: 'fall', hidden: 'hide',
  ridden: 'ride', written: 'write', bitten: 'bite', beaten: 'beat', woven: 'weave', frozen: 'freeze',
  stolen: 'steal', chosen: 'choose', spoken: 'speak', broken: 'break', worn: 'wear', torn: 'tear',
  born: 'bear', sworn: 'swear', shown: 'show', grown: 'grow', known: 'know', blown: 'blow', drawn: 'draw',
  flown: 'fly', thrown: 'throw', seen: 'see', better: 'good', best: 'good', worse: 'bad', worst: 'bad',
  children: 'child', women: 'woman', wives: 'wife', lives: 'life', knives: 'knife', wolves: 'wolf',
  leaves: 'leaf', loaves: 'loaf', halves: 'half', calves: 'calf', elves: 'elf', shelves: 'shelf',
}
const FORM_LABEL = { s: 'plural or form of', ed: 'past of', ing: 'form of', er: 'more', est: 'most' }

function baseCandidates(w) {
  const out = []
  if (IRREGULAR[w]) out.push([IRREGULAR[w], 'form of'])
  const add = (b, label) => b.length >= 3 && b !== w && out.push([b, label])
  if (w.endsWith('ies')) add(w.slice(0, -3) + 'y', FORM_LABEL.s)
  if (w.endsWith('es')) add(w.slice(0, -2), FORM_LABEL.s)
  if (w.endsWith('s') && !w.endsWith('ss')) add(w.slice(0, -1), FORM_LABEL.s)
  if (w.endsWith('ied')) add(w.slice(0, -3) + 'y', FORM_LABEL.ed)
  if (w.endsWith('ed')) {
    add(w.slice(0, -2), FORM_LABEL.ed)
    add(w.slice(0, -1), FORM_LABEL.ed)
    if (w.length > 4 && w[w.length - 3] === w[w.length - 4]) add(w.slice(0, -3), FORM_LABEL.ed)
  }
  if (w.endsWith('ing')) {
    add(w.slice(0, -3), FORM_LABEL.ing)
    add(w.slice(0, -3) + 'e', FORM_LABEL.ing)
    if (w.length > 5 && w[w.length - 4] === w[w.length - 5]) add(w.slice(0, -4), FORM_LABEL.ing)
  }
  if (w.endsWith('er')) { add(w.slice(0, -2), FORM_LABEL.er); add(w.slice(0, -1), FORM_LABEL.er) }
  if (w.endsWith('est')) { add(w.slice(0, -3), FORM_LABEL.est); add(w.slice(0, -2), FORM_LABEL.est) }
  return out
}

// word -> { tier, meaning }
const entries = new Map()
TIERS.forEach((tier, i) => {
  for (const variant of ['english', 'british']) {
    for (const w of require(`wordlist-english/${variant}-words-${tier}.json`)) {
      if (!/^[a-z]+$/.test(w) || !LENGTHS.includes(w.length) || blocked.has(w) || entries.has(w)) continue
      let meaning = FUNCTION_WORDS[w] ? { pos: '', def: FUNCTION_WORDS[w], tagCount: 99 } : meaningOf(w)
      // Use the base word's meaning when the word has none of its own, or only a rare sense
      // (so "baked" means "cook in an oven", not "dried out by heat").
      if (!meaning || meaning.tagCount < 2) {
        for (const [base, label] of baseCandidates(w)) {
          if (blocked.has(base)) continue
          const m = FUNCTION_WORDS[base] ? { pos: '', def: FUNCTION_WORDS[base], tagCount: 99 } : meaningOf(base)
          if (m && (!meaning || m.tagCount > meaning.tagCount)) {
            meaning = { ...m, base, form: label }
            break
          }
        }
      }
      if (!meaning) continue // no real meaning → not a playable word
      entries.set(w, { tier: i, meaning })
    }
  }
})

function neighbours(word, set) {
  const out = []
  for (let i = 0; i < word.length; i++) {
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c)
      if (ch === word[i]) continue
      const next = word.slice(0, i) + ch + word.slice(i + 1)
      if (set.has(next)) out.push(next)
    }
  }
  return out
}

const isBaseForm = w =>
  !(w.endsWith('s') && !w.endsWith('ss')) && !w.endsWith('ed') && !w.endsWith('ing')

const output = { source: 'SCOWL (c) Kevin Atkinson; WordNet (c) Princeton University', tiers: TIERS }
for (const len of LENGTHS) {
  const words = [...entries.keys()].filter(w => w.length === len).sort()
  const set = new Set(words)
  const commonSet = new Set(words.filter(w => entries.get(w).tier <= TIERS.indexOf(COMMON_MAX_TIER)))
  const starts = len > 5 ? [] : words.filter(w =>
    entries.get(w).tier <= TIERS.indexOf(START_MAX_TIER) &&
    isBaseForm(w) &&
    neighbours(w, set).length >= START_MIN_NEIGHBOURS &&
    neighbours(w, commonSet).length >= START_MIN_COMMON_NEIGHBOURS,
  )
  // Scramble words: common base words whose letters aren't already in order.
  const scramble = words.filter(w =>
    entries.get(w).tier <= SCRAMBLE_MAX_TIER && isBaseForm(w) && !entries.get(w).meaning.base &&
    !FUNCTION_WORDS[w] &&
    new Set(w).size > 1,
  )
  output[len] = {
    // Space-separated words, and one digit per word giving its tier index.
    words: words.join(' '),
    tiers: words.map(w => entries.get(w).tier).join(''),
    starts: starts.join(' '),
    scramble: scramble.join(' '),
  }
  console.log(`${len} letters: ${words.length} words, ${starts.length} start words, ${scramble.length} scramble words`)
}

// Meanings, one file per word length: word -> [partOfSpeech, definition, example, baseWord, formLabel]
// 6-letter words are only used as scramble answers, so only those get meanings.
const here = dirname(fileURLToPath(import.meta.url))
const scrambleSix = new Set(output[6].scramble.split(' '))
for (const len of LENGTHS) {
  const meanings = {}
  for (const [w, { meaning: m }] of entries) {
    if (w.length !== len || (len === 6 && !scrambleSix.has(w))) continue
    const row = [m.pos, m.def, m.example ?? '', m.base ?? '', m.form ?? '']
    while (row.length > 2 && row[row.length - 1] === '') row.pop()
    meanings[w] = row
  }
  writeFileSync(join(here, `../lib/word/meanings-${len}.json`), JSON.stringify(meanings))
}
writeFileSync(join(here, '../lib/word/words.json'), JSON.stringify(output))
console.log('Wrote lib/word/words.json and lib/word/meanings-*.json')
