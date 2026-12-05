// Grown-up (12+) questions for the planned family mode. Not yet shown in the game:
// they are reviewed first, then wired into Quiz Tug as a "Grown-ups" level.
import type { GrownUpQuestion } from './build'
import { GENERAL_ADULT } from './general'
import { SPORT_ADULT } from './sport'
import { MUSIC_ADULT } from './music'
import { FILM_TV_ADULT } from './film-tv'
import { FASHION_ADULT } from './fashion'
import { FOOD_DRINK_ADULT } from './food-drink'
import { GEOGRAPHY_ADULT } from './geography'
import { HISTORY_ADULT } from './history'
import { SCIENCE_ADULT } from './science'
import { ARTS_WORDS_ADULT } from './arts-words'

export { GROWN_UP_SECTIONS, type GrownUpQuestion } from './build'

export const GROWN_UP_QUESTIONS: GrownUpQuestion[] = [
  ...GENERAL_ADULT,
  ...SPORT_ADULT,
  ...MUSIC_ADULT,
  ...FILM_TV_ADULT,
  ...FASHION_ADULT,
  ...FOOD_DRINK_ADULT,
  ...GEOGRAPHY_ADULT,
  ...HISTORY_ADULT,
  ...SCIENCE_ADULT,
  ...ARTS_WORDS_ADULT,
]
