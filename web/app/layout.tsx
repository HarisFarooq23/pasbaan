import type { Metadata } from "next"
import { Inter, JetBrains_Mono, Noto_Nastaliq_Urdu, Playfair_Display } from "next/font/google"
import "./globals.css"

const display = Playfair_Display({ variable: "--font-display-face", subsets: ["latin"], weight: ["400", "700"] })
const sans = Inter({ variable: "--font-sans-face", subsets: ["latin"] })
const mono = JetBrains_Mono({ variable: "--font-mono-face", subsets: ["latin"] })
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu-face", subsets: ["arabic"], weight: ["400", "700"] })

export const metadata: Metadata = {
  title: "Pasbaan · پاسبان",
  description: "Check your electricity bill for overcharges and your contracts for unfair terms, explained in English, Urdu and Roman Urdu.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} ${urdu.variable} antialiased`}>
      <body>{children}</body>
    </html>
  )
}
