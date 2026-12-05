'use client'

import Link from 'next/link'
import { useSettings } from '@/lib/account/pass'

function Item({ q, children, open = false }: { q: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-2xl border-2 border-border bg-card px-4 py-3 [&_p]:leading-relaxed">
      <summary className="cursor-pointer list-none font-bold flex items-center justify-between gap-3">
        {q}
        <span className="text-primary text-xl transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <div className="mt-2 space-y-2 text-sm text-foreground/90">{children}</div>
    </details>
  )
}

const GAMES = [
  {
    icon: '➕',
    name: 'Tug of Sums',
    how: 'A sum appears with four answers. Tap the right one before the other player does. Choose adding, taking away, times tables, dividing or a mix, and how hard the numbers are.',
  },
  {
    icon: '🌍',
    name: 'Quiz Tug',
    how: 'Questions about geography, history, science, festivals and more, for ages 3 to 11. Pick your age group and a subject. A wrong answer means you sit out that question, so think first! Little Learners (ages 3–5) get pictures and questions read aloud, with no rush. Choose 12+ for grown-up questions on sport, music, film, food and more, so the whole family can play.',
  },
  {
    icon: '×',
    name: 'Times Tables Tug',
    how: 'Pick one table from 2 to 12, or Mixed Tables, and race Robo.',
  },
  {
    icon: '🔤',
    name: 'Word Tug',
    how: 'Take turns changing one letter to make a new word: CAT → COT → DOT. Tap a letter, then pick a new one. Made-up words, words already used, or running out of time let the other player pull. In Sudden Death, the first mistake loses.',
  },
  {
    icon: '🧩',
    name: 'Word Scramble',
    how: 'The letters of a word are jumbled up. Tap them in the right order to find the word first. "Growing words" starts with 3 letters and gets longer as you win.',
  },
]

export default function HelpPage() {
  const settings = useSettings()
  const maxPeople = settings?.family_max_people ?? 6
  const charging = settings?.pass_required ?? false
  const price = settings?.price_label ?? '£10 a year'
  const trial = settings?.free_trial_days ?? 14

  return (
    <main className="min-h-screen p-5 md:p-8">
      <div className="max-w-2xl mx-auto space-y-10">
        <Link href="/" className="text-sm text-muted-foreground hover:underline">← Back to games</Link>

        <header className="text-center space-y-2">
          <h1 className="text-4xl font-extrabold">How to play</h1>
          <p className="text-muted-foreground">Answer right, pull the rope. Pull it all the way to your side to win!</p>
        </header>

        <section className="space-y-4">
          <ol className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              ['1', 'Tap Play Now and pick a game'],
              ['2', 'Play against Robo, the computer'],
              ['3', 'Every right answer pulls the rope your way'],
            ].map(([n, t]) => (
              <li key={n} className="rounded-2xl bg-card border-2 border-border p-3 sm:p-4 text-center">
                <p className="text-3xl font-extrabold text-primary">{n}</p>
                <p className="text-xs sm:text-sm font-semibold">{t}</p>
              </li>
            ))}
          </ol>
          <div className="grid gap-3">
            {GAMES.map(g => (
              <div key={g.name} className="flex gap-4 rounded-2xl border-2 border-border bg-card p-4">
                <span className="text-4xl" aria-hidden>{g.icon}</span>
                <div>
                  <h2 className="text-lg font-bold">{g.name}</h2>
                  <p className="text-sm leading-relaxed">{g.how}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-extrabold">For grown-ups</h2>
          <Item q="Do children need an email or account to play?" open>
            <p>No. This is the offline edition: there is no sign-in and no account. Children pick a name and an animal picture and play.</p>
          </Item>
          <Item q="Where is progress saved?">
            <p>Only in this browser on this device. Nothing is sent anywhere. Clearing the browser&apos;s site data removes it.</p>
          </Item>
          <Item q="Which ages is it for?">
            <p>Ages 3 to 11, following the UK Early Years (EYFS), Key Stage 1 and Key Stage 2 curriculum. Quiz Tug also has a <b>12+</b> level with grown-up questions, so older children and adults can join in.</p>
          </Item>
          <Item q="How do I see my child&apos;s progress?">
            <p>Tap <b>See my progress</b> on the home page. You&apos;ll see games played, how many answers were right, and what to practise.</p>
          </Item>
        </section>

        <p className="text-center pb-6">
          <Link href="/" className="inline-block rounded-2xl bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-lg">
            Let&apos;s play!
          </Link>
        </p>
      </div>
    </main>
  )
}
