import type { Metadata } from "next"
import { Inter, Inter_Tight, JetBrains_Mono, Noto_Nastaliq_Urdu, Playfair_Display } from "next/font/google"
import "./globals.css"

// Playfair is the door gate's face; the site itself is set in Inter Tight and Inter.
const display = Playfair_Display({ variable: "--font-display-face", subsets: ["latin"], weight: ["400", "700"] })
const cover = Inter_Tight({ variable: "--font-cover-face", subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"] })
const sans = Inter({ variable: "--font-sans-face", subsets: ["latin"] })
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"] })
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu-face", subsets: ["arabic"], weight: ["400", "700"] })

export const metadata: Metadata = {
  title: "Pasbaan · پاسبان",
  description: "Check your electricity bill for overcharges and your contracts for unfair terms, explained in English, Urdu and Roman Urdu.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${cover.variable} ${sans.variable} ${mono.variable} ${urdu.variable} antialiased`}>
      <body>{children}</body>
    </html>
  )
}
