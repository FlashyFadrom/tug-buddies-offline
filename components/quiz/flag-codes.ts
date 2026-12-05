/** Countries with a drawn flag (see flag.tsx, which must draw every one of these). */
export const FLAG_CODES = [
  'fr', 'it', 'ie', 'ng', 'be', 'de', 'nl', 'ru', 'ua', 'pl', 'at', 'jp', 'ca', 'in', 'cn', 'jm', 'gh', 'br',
  'se', 'dk', 'no', 'ch', 'us', 'england', 'scotland', 'wales', 'gb',
] as const

export type FlagCode = (typeof FLAG_CODES)[number]
