"use client"

import * as React from "react"
import DarwazaPreloader from "./DarwazaPreloader"
import { SKIP_GATE } from "./Profile"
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
  // coming back from the profile page goes straight to the site, without the doors again
  const [skip, setSkip] = React.useState(false)
  React.useLayoutEffect(() => {
    if (sessionStorage.getItem(SKIP_GATE)) { sessionStorage.removeItem(SKIP_GATE); setSkip(true); setOpened(true) }
  }, [])
  React.useEffect(() => {
    if (skip && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [skip])
  // Hand the gate the real font family name next/font generated, so it can measure the arched title.
  React.useEffect(() => {
    setDisplay(getComputedStyle(document.documentElement).getPropertyValue("--font-display-face").trim() || undefined)
  }, [])

  if (skip) return <Site opened />
  return (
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
  )
}
