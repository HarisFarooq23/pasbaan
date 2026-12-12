"use client"

import * as React from "react"
import { AccountProvider } from "@/lib/account"
import DarwazaPreloader from "./DarwazaPreloader"
import Site from "./Site"

/** The mark above the doorway: the name in Nastaliq. */
function GateLogo() {
  return (
    <span lang="ur" className="whitespace-nowrap pt-4 font-urdu text-[72px] leading-[1.25] text-white drop-shadow-[0_2px_3px_rgba(70,8,32,.35)]">
      پاسبان
    </span>
  )
}

export default function Pasbaan() {
  const [display, setDisplay] = React.useState<string>()
  const [opened, setOpened] = React.useState(false)
  // Hand the gate the real font family name next/font generated, so it can measure the arched title.
  React.useEffect(() => {
    setDisplay(getComputedStyle(document.documentElement).getPropertyValue("--font-display-face").trim() || undefined)
  }, [])

  return (
    <AccountProvider>
      <DarwazaPreloader
        preset="gulabi"
        title="Aap Ka Pasbaan"
        logo={<GateLogo />}
        meta="Pasbaan · Your document guardian"
        cue="Scroll to enter"
        label="Loading"
        durationMs={4200}
        scrollDistance={1.4}
        displayFamily={display ? `${display}, Georgia, serif` : undefined}
        onComplete={() => setOpened(true)}
      >
        <Site opened={opened} />
      </DarwazaPreloader>
    </AccountProvider>
  )
}
