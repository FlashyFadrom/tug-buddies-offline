import Link from 'next/link'
import { LEGAL } from '@/lib/legal'

/** Small footer with the privacy notice and terms. */
export function SiteFooter() {
  return (
    <footer className="w-full text-center text-xs text-muted-foreground py-6 space-x-2">
      <Link href="/privacy" className="hover:underline">Privacy</Link>
      <span aria-hidden>·</span>
      <Link href="/terms" className="hover:underline">Terms</Link>
      <span aria-hidden>·</span>
      <span>© {new Date().getFullYear()} {LEGAL.company}</span>
    </footer>
  )
}
