import type { Metadata } from 'next'
import { LegalPage } from '@/components/legal/legal-page'

export const metadata: Metadata = { title: 'Privacy – Tug Buddies' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy notice">
      <section className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-5 space-y-2">
        <h2 className="!mt-0">For children 🧒</h2>
        <ul>
          <li>Tug Buddies only needs a first name (or a fun name) and an animal picture.</li>
          <li>Never type your surname, address, school or phone number.</li>
          <li>Nobody else can see your name. It stays on this device.</li>
        </ul>
      </section>
      <section className="space-y-3">
        <h2>For grown-ups</h2>
        <ul>
          <li>This is the offline edition. There is no sign-in, no account and no server.</li>
          <li>Player names, avatars and game progress are stored only in this browser&apos;s local storage.</li>
          <li>Nothing is sent anywhere: no analytics, no adverts, no trackers, no payments.</li>
          <li>To delete everything, clear this site&apos;s data in your browser settings.</li>
        </ul>
      </section>
    </LegalPage>
  )
}
