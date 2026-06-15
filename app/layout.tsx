import type { Metadata } from 'next'
import { Noto_Sans_Thai, Geist_Mono } from 'next/font/google'
import './globals.css'

const noto = Noto_Sans_Thai({
  variable: '--font-sans',
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
})

const mono = Geist_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Event Timer | มหาวิทยาลัยวลัยลักษณ์',
  description: 'ระบบจัดการไทม์เมอร์กิจกรรมมหาวิทยาลัยวลัยลักษณ์',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${noto.variable} ${mono.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
