import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/legal/legal-page'

export const metadata: Metadata = { title: 'Terms – Tug Buddies' }

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <section className="space-y-3">
        <ul>
          <li>This offline edition of Tug Buddies is free to play and has no accounts or payments.</li>
          <li>It supports learning; it does not replace school or a teacher.</li>
          <li>We check the questions carefully, but if one looks wrong, tap &quot;🚩 Something wrong with this question?&quot;.</li>
          <li>See the <Link href="/privacy">privacy notice</Link> for how data is kept on your device.</li>
        </ul>
      </section>
    </LegalPage>
  )
}
