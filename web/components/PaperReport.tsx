"use client"

import * as React from "react"

/**
 * PaperReport
 *
 * The plain-language summary, written out on a sheet of ruled paper: folder tabs on top
 * switch the language, the lines write themselves in, money and units get a marker
 * stroke, and the sheet is signed and rubber-stamped by Pasbaan. Urdu flips the sheet:
 * right-to-left, margin and punch holes on the right, Nastaliq on wider rules.
 */

export interface PaperTab {
  key: string
  /** Tab label. */
  label: string
  rtl?: boolean
  /** Heading written at the top of the sheet. */
  title: string
  /** "Dear …" line. */
  greeting: string
  /** The report; one paragraph per line, "- " lines become numbered points. */
  text: string
  signoff: string
}

export interface PaperReportProps {
  tabs: PaperTab[]
  value: string
  onChange: (key: string) => void
  /** Right side of the letterhead, e.g. "PESCO · NOV 2025". */
  reference?: string
  /** The rubber stamp: a big figure and the word under it. */
  stamp: { big: string; small: string; ring: string }
}

const CSS = `
.ppr{position:relative;margin-top:38px;--paper:#fffbf2;--rule:rgba(60,142,177,.30);--margin:rgba(201,72,72,.5);--sky:#3c8eb1;--ink:#22201b;--muted:#6f6656}
.ppr-tabs{position:absolute;top:-34px;right:22px;display:flex;gap:4px;z-index:3}
.ppr-tab{height:36px;padding:0 16px 2px;border-radius:10px 10px 0 0;background:#efe1c2;color:var(--muted);border:1px solid rgba(34,32,27,.13);border-bottom:0;
  font-family:var(--font-barlow-face),'Barlow Condensed',sans-serif;font-weight:600;font-size:12px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;
  transform:translateY(5px);transition:transform .25s ease,background-color .25s ease,color .25s ease}
.ppr-tab:hover{transform:translateY(2px);color:var(--ink)}
.ppr-tab[aria-selected=true]{background:var(--paper);color:var(--ink);transform:translateY(1px)}
.ppr-tab:focus-visible{outline:2px solid var(--sky);outline-offset:2px}
.ppr-tab.is-ur{font-family:var(--font-urdu-face),serif;font-weight:400;letter-spacing:0;text-transform:none;font-size:15px;line-height:1}
.ppr-stack{position:relative}
.ppr-under{position:absolute;inset:8px -5px -7px 6px;background:#f6eedb;border-radius:3px;transform:rotate(1.6deg);box-shadow:0 10px 24px -16px rgba(34,32,27,.5)}
.ppr-sheet{position:relative;z-index:1;background-color:var(--paper);border-radius:3px;transform:rotate(-.35deg);transition:transform .5s cubic-bezier(.22,.8,.24,1);
  box-shadow:0 1px 0 rgba(34,32,27,.05),0 22px 40px -24px rgba(34,32,27,.6);padding:26px 28px 30px 70px;
  background-image:linear-gradient(90deg,transparent 52px,var(--margin) 52px,var(--margin) 54px,transparent 54px)}
.ppr-sheet:hover{transform:rotate(0deg)}
.ppr-sheet[dir=rtl]{padding:26px 70px 30px 28px;background-image:linear-gradient(270deg,transparent 52px,var(--margin) 52px,var(--margin) 54px,transparent 54px)}
.ppr-hole{position:absolute;left:20px;width:16px;height:16px;border-radius:50%;background:var(--color-background,#f4ead3);box-shadow:inset 1px 2px 3px rgba(34,32,27,.35)}
.ppr-sheet[dir=rtl] .ppr-hole{left:auto;right:20px}
.ppr-tape{position:absolute;top:-13px;left:calc(50% - 60px);width:120px;height:28px;z-index:2;background:rgba(60,142,177,.38);transform:rotate(-2.5deg);
  clip-path:polygon(0 8%,4% 0,8% 10%,12% 0,16% 8%,84% 0,88% 10%,92% 0,96% 8%,100% 0,100% 92%,96% 100%,92% 90%,88% 100%,84% 92%,16% 100%,12% 90%,8% 100%,4% 92%,0 100%)}
.ppr-head{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;padding-bottom:10px;border-bottom:3px double rgba(34,32,27,.35);
  font-family:var(--font-barlow-face),'Barlow Condensed',sans-serif;font-weight:600;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted)}
.ppr-brand{color:var(--ink);font-size:15px;letter-spacing:.24em}
.ppr-brand span{font-family:var(--font-urdu-face),serif;font-weight:400;letter-spacing:0;font-size:15px;margin-inline-start:8px;color:var(--sky)}
.ppr-title{margin:18px 0 2px;font-family:var(--font-barlow-face),'Barlow Condensed',sans-serif;font-weight:500;font-size:30px;line-height:1.05;letter-spacing:-.01em;text-transform:lowercase;color:var(--ink)}
.ppr-greet{margin:6px 0 4px;font-family:var(--font-hand-face),'Cedarville Cursive',cursive;font-size:22px;color:var(--sky)}
.ppr-body{--lh:32px;font-family:var(--font-courier-face),'Courier Prime',monospace;font-size:15px;line-height:var(--lh);color:#2c2922;
  background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--lh) - 1px),var(--rule) calc(var(--lh) - 1px),var(--rule) var(--lh));
  background-position:0 6px;padding-bottom:4px}
.ppr-body p{margin:0}
.ppr-point{display:grid;grid-template-columns:30px 1fr;align-items:start}
.ppr-num{font-family:var(--font-hand-face),'Cedarville Cursive',cursive;font-size:21px;color:var(--sky);line-height:var(--lh)}
.ppr-mark{background:linear-gradient(transparent 52%,rgba(60,142,177,.30) 52%,rgba(60,142,177,.30) 88%,transparent 88%);padding:0 2px;border-radius:2px;font-weight:700}
.ppr-sheet[dir=rtl] .ppr-title,.ppr-sheet[dir=rtl] .ppr-greet{font-family:var(--font-urdu-face),serif;text-transform:none;letter-spacing:0}
.ppr-sheet[dir=rtl] .ppr-title{font-size:26px;line-height:1.9}
.ppr-sheet[dir=rtl] .ppr-greet{font-size:19px;line-height:2.2}
.ppr-sheet[dir=rtl] .ppr-body{--lh:50px;font-family:var(--font-urdu-face),serif;font-size:19px;background-position:0 10px}
.ppr-sheet[dir=rtl] .ppr-num{font-family:var(--font-urdu-face),serif;font-size:18px}
.ppr-line{animation:ppr-write .75s cubic-bezier(.4,.1,.3,1) both;animation-delay:calc(var(--i) * 140ms + 120ms)}
.ppr-sheet[dir=rtl] .ppr-line{animation-name:ppr-write-rtl}
@keyframes ppr-write{from{clip-path:inset(0 100% 0 0);opacity:.2}to{clip-path:inset(0 0 0 0);opacity:1}}
@keyframes ppr-write-rtl{from{clip-path:inset(0 0 0 100%);opacity:.2}to{clip-path:inset(0 0 0 0);opacity:1}}
.ppr-foot{position:relative;display:flex;justify-content:flex-end;align-items:flex-end;min-height:116px;margin-top:10px}
.ppr-sheet[dir=rtl] .ppr-foot{justify-content:flex-start}
.ppr-sign{text-align:end;font-family:var(--font-hand-face),'Cedarville Cursive',cursive;font-size:26px;color:var(--ink);line-height:1.1}
.ppr-sheet[dir=rtl] .ppr-sign{font-family:var(--font-urdu-face),serif;font-size:22px;line-height:2}
.ppr-sign svg{display:block;margin-inline-start:auto;width:150px;height:30px;overflow:visible}
.ppr-sign path{fill:none;stroke:var(--sky);stroke-width:2;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:ppr-ink 1s ease forwards;animation-delay:var(--after)}
@keyframes ppr-ink{to{stroke-dashoffset:0}}
.ppr-stamp{position:absolute;left:-6px;bottom:-8px;width:128px;height:128px;color:var(--sky);mix-blend-mode:multiply;opacity:0;
  animation:ppr-thump .45s cubic-bezier(.3,1.6,.5,1) forwards;animation-delay:var(--after)}
.ppr-sheet[dir=rtl] .ppr-stamp{left:auto;right:-6px}
@keyframes ppr-thump{0%{opacity:0;transform:scale(1.7) rotate(-4deg)}60%{opacity:.9}100%{opacity:.95;transform:scale(1) rotate(-13deg)}}
.ppr-actions{position:relative;z-index:2;display:flex;flex-wrap:wrap;gap:18px;justify-content:flex-end;margin-top:22px;padding-inline-end:6px}
.ppr-act{display:inline-flex;align-items:center;gap:7px;color:var(--ink);background:none;border:0;padding:4px 0;cursor:pointer;text-decoration:none;
  font-family:var(--font-barlow-face),'Barlow Condensed',sans-serif;font-weight:600;font-size:13px;letter-spacing:.16em;text-transform:uppercase;border-bottom:1px solid rgba(34,32,27,.35)}
.ppr-act:hover{border-color:var(--ink)}
.ppr-act:focus-visible{outline:2px solid var(--sky);outline-offset:3px}
@media (max-width:560px){.ppr-sheet{padding:22px 18px 26px 52px;background-image:linear-gradient(90deg,transparent 38px,var(--margin) 38px,var(--margin) 40px,transparent 40px)}
  .ppr-sheet[dir=rtl]{padding:22px 52px 26px 18px;background-image:linear-gradient(270deg,transparent 38px,var(--margin) 38px,var(--margin) 40px,transparent 40px)}
  .ppr-hole{left:12px}.ppr-sheet[dir=rtl] .ppr-hole{right:12px}.ppr-tabs{right:10px}.ppr-tab{padding:0 11px 2px}.ppr-stamp{width:104px;height:104px}}
@media (prefers-reduced-motion:reduce){.ppr-line,.ppr-stamp,.ppr-sign path{animation:none;opacity:1;clip-path:none;stroke-dashoffset:0}.ppr-stamp{opacity:.86;transform:rotate(-13deg)}}
`

/** Money, unit counts and scores get the marker stroke. */
const MARK = /(Rs\.?\s?[\d,]+(?:\.\d+)?|[\d,]+\s?(?:units?|din|days?)|\d{1,3}\s?\/\s?100|\d+%)/gi

function marked(text: string): React.ReactNode[] {
  return text.split(MARK).map((part, i) => (i % 2 ? <span key={i} className="ppr-mark">{part}</span> : part))
}

/** Report number from the text, so the same report keeps the same number. */
function reportNo(text: string) {
  let h = 7
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 9000
  return "PSB-" + (1000 + h)
}

function Stamp({ big, small, ring }: { big: string; small: string; ring: string }) {
  const id = React.useId().replace(/:/g, "")
  return (
    <svg viewBox="0 0 140 140" className="ppr-stamp" aria-hidden="true">
      <defs>
        <path id={id + "c"} d="M70 70 m-50 0 a50 50 0 1 1 100 0 a50 50 0 1 1 -100 0" />
        {/* worn rubber: speckles knocked out of the ink */}
        <filter id={id + "w"}>
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.45" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id}w)`} fill="currentColor" stroke="currentColor">
        <circle cx="70" cy="70" r="66" fill="none" strokeWidth="3.5" />
        <circle cx="70" cy="70" r="38" fill="none" strokeWidth="1.6" />
        <text fontFamily="var(--font-barlow-face), 'Barlow Condensed', sans-serif" fontWeight="600" fontSize="11.5" letterSpacing="2.6" stroke="none">
          <textPath href={`#${id}c`}>{ring}</textPath>
        </text>
        <text x="70" y="74" textAnchor="middle" fontFamily="var(--font-barlow-face), 'Barlow Condensed', sans-serif" fontWeight="600" fontSize={big.length > 7 ? 17 : 21} stroke="none">{big}</text>
        <text x="70" y="90" textAnchor="middle" fontFamily="var(--font-barlow-face), 'Barlow Condensed', sans-serif" fontWeight="600" fontSize="8.5" letterSpacing="1.6" stroke="none">{small}</text>
      </g>
    </svg>
  )
}

export default function PaperReport({ tabs, value, onChange, reference, stamp }: PaperReportProps) {
  const tab = tabs.find((t) => t.key === value) ?? tabs[0]
  const [today] = React.useState(() => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }))
  const [copied, setCopied] = React.useState(false)

  // one entry per paragraph; "- " lines become numbered points
  const lines = tab.text.split("\n").map((l) => l.trim()).filter(Boolean)
  let n = 0
  const rows = lines.map((l) => {
    const point = /^[-•*]\s*/.test(l)
    return { point, num: point ? ++n : 0, text: l.replace(/^[-•*]\s*/, "") }
  })
  // the signature and stamp land once the writing is done
  const after = `${rows.length * 140 + 650}ms`
  const plain = `${tab.title}\n\n${tab.greeting}\n\n${lines.join("\n")}\n\n${tab.signoff}`
  const urduDigits = (k: number) => (tab.rtl ? k.toLocaleString("ur-PK") : String(k))

  return (
    <div className="ppr">
      <style>{CSS}</style>
      <div className="ppr-tabs" role="tablist" aria-label="Report language">
        {tabs.map((t) => (
          <button key={t.key} role="tab" aria-selected={t.key === tab.key} className={"ppr-tab" + (t.rtl ? " is-ur" : "")} onClick={() => onChange(t.key)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="ppr-stack">
      <div className="ppr-under" aria-hidden="true" />
      <article className="ppr-sheet" dir={tab.rtl ? "rtl" : "ltr"} lang={tab.rtl ? "ur" : undefined} role="tabpanel">
        <span className="ppr-tape" aria-hidden="true" />
        <span className="ppr-hole" style={{ top: 84 }} aria-hidden="true" />
        <span className="ppr-hole" style={{ bottom: 84 }} aria-hidden="true" />

        <header className="ppr-head" dir="ltr">
          <span className="ppr-brand">Pasbaan<span lang="ur">پاسبان</span></span>
          <span>{reference ? reference + " · " : ""}{reportNo(tabs[0].text)} · {today}</span>
        </header>

        {/* keyed by language so switching tabs writes the sheet out again */}
        <div key={tab.key}>
          <h4 className="ppr-title">{tab.title}</h4>
          <p className="ppr-greet ppr-line" style={{ "--i": 0 } as React.CSSProperties}>{tab.greeting}</p>
          <div className="ppr-body">
            {rows.map((r, i) =>
              r.point ? (
                <p key={i} className="ppr-point ppr-line" style={{ "--i": i + 1 } as React.CSSProperties}>
                  <span className="ppr-num">{urduDigits(r.num)}.</span>
                  <span>{marked(r.text)}</span>
                </p>
              ) : (
                <p key={i} className="ppr-line" style={{ "--i": i + 1 } as React.CSSProperties}>{marked(r.text)}</p>
              ),
            )}
          </div>
          <div className="ppr-foot" style={{ "--after": after } as React.CSSProperties}>
            <Stamp {...stamp} />
            <div className="ppr-sign">
              {tab.signoff}
              <svg viewBox="0 0 150 30" aria-hidden="true">
                <path pathLength={1} d="M4 20 C24 4 34 30 52 16 C64 7 70 24 84 15 C96 8 104 22 118 14 C128 9 138 12 146 10" />
              </svg>
            </div>
          </div>
        </div>
      </article>
      </div>
      <div className="ppr-actions">
        <button className="ppr-act" onClick={() => { navigator.clipboard.writeText(plain); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>
          {copied ? "Copied ✓" : "Copy report"}
        </button>
        <a className="ppr-act" href={`https://wa.me/?text=${encodeURIComponent(plain)}`} target="_blank" rel="noreferrer">Share on WhatsApp →</a>
      </div>
    </div>
  )
}
