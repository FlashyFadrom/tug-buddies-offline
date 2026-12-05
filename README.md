# Tug Buddies (offline edition)

A tug-of-war learning game for children aged 3 to 11, following the UK primary curriculum.
Every correct answer pulls the rope towards your side. First to the end wins.

This edition has **no sign-in, no accounts, no payments and no server**. It never makes a
network request: player names and progress stay in the browser's local storage on that device.

## Games

- **Tug of Sums**: addition, subtraction, multiplication and division by age band
- **Times Tables Tug**: 2 to 12 or mixed tables, plus a learn and practise page
- **Word Tug**: change one letter to make a new word
- **Word Scramble**: unjumble the letters before Robo does
- **Quiz Tug**: geography, history, science, festivals and general knowledge, EYFS to KS2, plus a 12+ level

All games are played against Robo, a rule-based computer opponent (no AI models).

## Run

```bash
pnpm install
pnpm dev         # http://localhost:3000
pnpm test        # unit tests (Vitest)
pnpm typecheck
pnpm build       # static site in out/, serve it with any static file server
```

Fonts are bundled from npm, so it builds and runs with no internet connection.

## Layout

- `app/` pages (Next.js App Router, static export)
- `components/` rope, game, quiz and word UI
- `lib/game`, `lib/quiz`, `lib/word` game engines, curriculum maths and question banks
- `tests/` Vitest unit tests

## Privacy

No personal data is collected. Use first names or fun names only.

## Licence

MIT. See `LICENSE`.
