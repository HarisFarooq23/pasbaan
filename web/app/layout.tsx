import type { Metadata } from "next"
import { Barlow_Condensed, Cedarville_Cursive, Courier_Prime, Noto_Nastaliq_Urdu, Playfair_Display } from "next/font/google"
import Providers from "@/components/Providers"
import "./globals.css"

// Playfair is the door gate's face. Behind the gate the site uses the sky scene's three faces:
// Barlow Condensed for headlines and labels, Courier Prime for text, Cedarville Cursive for handwriting.
const display = Playfair_Display({ variable: "--font-display-face", subsets: ["latin"], weight: ["400", "700"] })
const barlow = Barlow_Condensed({ variable: "--font-barlow-face", subsets: ["latin"], weight: ["500", "600"] })
const courier = Courier_Prime({ variable: "--font-courier-face", subsets: ["latin"], weight: ["400", "700"] })
const hand = Cedarville_Cursive({ variable: "--font-hand-face", subsets: ["latin"], weight: "400" })
const urdu = Noto_Nastaliq_Urdu({ variable: "--font-urdu-face", subsets: ["arabic"], weight: ["400", "700"] })

export const metadata: Metadata = {
  title: "Pasbaan · پاسبان",
  description: "Check your electricity bill for overcharges and your contracts for unfair terms, explained in English, Urdu and Roman Urdu.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${barlow.variable} ${courier.variable} ${hand.variable} ${urdu.variable} antialiased`}>
      <body><Providers>{children}</Providers></body>
    </html>
  )
}
