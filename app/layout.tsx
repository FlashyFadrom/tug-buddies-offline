import type { Metadata, Viewport } from 'next'
// Fonts are bundled from npm so the game works with no internet connection.
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './globals.css'

export const metadata: Metadata = {
  title: 'Tug Buddies – Learn together, pull together',
  description: 'Tug-of-war learning games for children aged 3–11: maths, words, geography, history and more. Play against the computer.',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-light-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
  applicationName: 'Tug Buddies',
  appleWebApp: { capable: true, title: 'Tug Buddies', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: '#6b46f2',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased min-h-screen">
        {children}
      </body>
    </html>
  )
}
