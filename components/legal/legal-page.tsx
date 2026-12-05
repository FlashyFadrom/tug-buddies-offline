import Link from 'next/link'
import type { ReactNode } from 'react'
import { LEGAL } from '@/lib/legal'

/** Shared layout for the privacy notice and terms: readable column, plain headings. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-screen px-5 py-8">
      <article className="mx-auto max-w-2xl space-y-6 text-[15px] leading-relaxed [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:mt-8 [&_h3]:font-bold [&_h3]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_a]:text-primary [&_a]:underline [&_table]:w-full [&_table]:text-sm [&_td]:align-top [&_td]:py-2 [&_td]:pr-3 [&_th]:text-left [&_th]:pr-3 [&_th]:pb-1 [&_tr]:border-b [&_tr]:border-border">
        <Link href="/" className="text-sm text-muted-foreground no-underline hover:underline">
          ← Back to Tug Buddies
        </Link>
        <header className="space-y-1">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="text-sm text-muted-foreground">Last updated {LEGAL.updated}</p>
        </header>
        {children}
        <footer className="pt-6 text-sm text-muted-foreground">
          <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link> · © {new Date().getFullYear()} {LEGAL.company}
        </footer>
      </article>
    </main>
  )
}
