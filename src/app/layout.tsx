import type { Metadata } from 'next'
import { Inter, Orbitron } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-sans'
})

const orbitron = Orbitron({ 
  subsets: ['latin'],
  variable: '--font-heading'
})

export const metadata: Metadata = {
  title: 'EcoQuest RPG - Save Energy, Save the World',
  description: 'An immersive RPG experience where energy management becomes an epic adventure. Build your character, complete quests, and become the ultimate eco-warrior!',
  keywords: ['RPG', 'Energy Management', 'Sustainability', 'Gaming', 'Smart Home', 'Environmental'],
  authors: [{ name: 'EcoQuest Team' }],
  creator: 'EcoQuest Team',
  publisher: 'EcoQuest Team',
}

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: [
      { media: '(prefers-color-scheme: light)', color: '#22c55e' },
      { media: '(prefers-color-scheme: dark)', color: '#16a34a' },
    ],
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#22c55e" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="EcoQuest RPG" />
      </head>
      <body 
        className={`
          ${inter.variable} 
          ${orbitron.variable} 
          font-sans 
          antialiased 
          bg-gradient-to-br 
          from-green-50 
          via-blue-50 
          to-emerald-50 
          min-h-screen
          overflow-x-hidden
        `}
        suppressHydrationWarning
      >
        <div id="root">
          {children}
        </div>
        
        {/* Global background elements for RPG atmosphere */}
        <div className="fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-green-100/20 via-transparent to-transparent" />
          <div className="absolute top-0 left-0 w-96 h-96 bg-green-200/10 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-200/10 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute -bottom-8 left-20 w-96 h-96 bg-yellow-200/10 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-pulse" style={{ animationDelay: '4s' }} />
        </div>
      </body>
    </html>
  )
}
