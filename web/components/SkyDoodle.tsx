"use client"

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from "react"

/**
 * SkyDoodle
 *
 * A blue-sky scene: a big condensed line, a handwritten sub-line, a figure on a grass
 * ridge looking up, and a cream tab of links that rises out of the bottom edge. The bold
 * idea is in the sky: whatever link cell you point at, a chalk-line doodle draws itself up
 * where they are looking (a pencil loop, a paper plane, a hot-air balloon, a moon), and
 * rubs itself out when you move on.
 *
 * - Builds in once when it scrolls into view (and `active` is on): headline, sub-line,
 *   the tab, then the cells.
 * - Hover or keyboard focus on a cell redraws its line icon, nudges its arrow and swaps the
 *   sky doodle. The old doodle is erased before the new one starts, so they never overlap.
 * - Reduced motion: everything is in place at once and doodles swap without drawing.
 *
 * Pasbaan changes: Pasbaan's copy and illustration, fonts from next/font (CSS variables),
 * `active` holds the build-in until the door gate has opened, and `end` sets the legal
 * row's right-hand link (it is the top of the page here, so not "Back to top").
 */

export interface SkyDoodleCell {
  label: string
  /** Two short lines of copy. */
  lines: [string, string]
  link: { label: string; href: string }
  /** Which line icon and sky doodle the cell uses. */
  icon: "pencil" | "plane" | "balloon"
}

export interface SkyDoodleProps {
  /** The big line, two lines. */
  headline?: [string, string]
  /** The handwritten sub-line, two lines. */
  note?: [string, string]
  /** The one call to action under the sub-line. */
  cta?: { label: string; href: string }
  /** The three link cells of the tab. */
  cells?: SkyDoodleCell[]
  /** The quote cell: two lines and a handwritten sign-off. */
  quote?: { lines: [string, string]; signoff: string }
  /** Small legal row: left, middle. */
  legal?: [string, string]
  /** The legal row's right-hand link; the arrow points down when `down` is set. */
  end?: { label: string; href: string; down?: boolean }
  /** The illustration (a 3:2 plate on the flat sky colour, figures right of centre). */
  art?: { src: string; srcSmall?: string; alt: string }
  /** The build-in waits until this is true. */
  active?: boolean
  /** Height, a definite length (used as min-height). */
  height?: string
  className?: string
  style?: CSSProperties
}

const DEFAULT_CELLS: SkyDoodleCell[] = [
  { label: "Bills", lines: ["Units, dates, late fees,", "taxes: every rupee checked."], link: { label: "Audit a bill", href: "#scan" }, icon: "pencil" },
  { label: "Contracts", lines: ["Rent, jobs, freelance work.", "Unfair clauses, flagged."], link: { label: "Check a contract", href: "#scan" }, icon: "plane" },
  { label: "Pricing", lines: ["Five scans free, then", "Rs 299 a month."], link: { label: "See plans", href: "#pricing" }, icon: "balloon" },
]

// #region doodle
/** Index of the sky doodle that rests when no cell is pointed at (two birds and a cloud). */
export const REST = 4
/** The quote cell's doodle (a moon and stars). */
export const QUOTE = 3

/** Which doodle the sky shows: keyboard focus wins over the pointer, else the idle one (resting, or the touch cycle). */
export function activeDoodle(hover: number | null, focus: number | null, idle: number = REST): number {
  if (focus != null) return focus
  if (hover != null) return hover
  return idle
}

/** Touch screens cannot hover, so the sky cycles: rest, then each cell's doodle, every CYCLE seconds. */
export const CYCLE = 3.4
export function nextIdle(i: number): number {
  return (i + 1) % (REST + 1)
}

/** Seconds: the outgoing doodle is erased in ERASE, the incoming one starts after it. */
export const ERASE = 0.32
export const DRAW = 1.05
/** Per-stroke stagger inside a doodle, seconds. */
export const STROKE_GAP = 0.09
// #endregion

/** Sky doodles, viewBox 0 0 400 260. Content stays above y 190 so it clears the figure. */
const DOODLES: string[][] = [
  // 0 pencil writing a loop that ends in a star
  [
    "M84 150 L128 106 L142 120 L98 164 Z",
    "M84 150 L76 172 L98 164",
    "M120 114 L134 128",
    "M150 104 C170 70 214 56 236 80 C258 104 226 132 206 112 C186 92 222 58 262 62 C296 66 304 92 292 108",
    "M318 58 L324 74 L340 76 L328 86 L332 102 L318 94 L304 102 L308 86 L296 76 L312 74 Z",
  ],
  // 1 paper plane with a looping dashed trail
  [
    "M244 52 L340 26 L284 104 L272 76 Z",
    "M272 76 L340 26",
    "M272 76 L268 98 L284 104",
    "M236 64 C200 78 168 70 160 50 C152 28 186 22 192 46 C200 76 150 120 96 112",
    "M86 112 L70 110 M60 108 L46 104",
  ],
  // 2 hot-air balloon
  [
    "M200 22 C150 22 128 58 132 92 C136 120 168 142 186 156 L214 156 C232 142 264 120 268 92 C272 58 250 22 200 22 Z",
    "M200 22 C176 52 172 112 186 156 M200 22 C224 52 228 112 214 156",
    "M186 156 L188 172 M214 156 L212 172",
    "M184 172 L216 172 L212 190 L188 190 Z",
    "M92 70 C100 60 116 60 122 70 M290 120 C298 110 314 110 320 120",
  ],
  // 3 crescent moon and stars
  [
    "M226 32 C186 40 168 82 182 118 C196 154 240 166 270 146 C236 148 208 126 204 92 C200 62 214 42 226 32 Z",
    "M116 60 L120 72 L132 74 L122 82 L126 94 L116 86 L106 94 L110 82 L100 74 L112 72 Z",
    "M300 70 L303 78 L311 79 L305 84 L307 92 L300 88 L293 92 L295 84 L289 79 L297 78 Z",
    "M148 150 L150 156 L156 157 L151 160 L153 166 L148 163 L143 166 L145 160 L140 157 L146 156 Z",
  ],
  // 4 resting: a cloud and two birds
  [
    "M120 120 C104 120 98 100 114 94 C112 74 140 68 150 84 C160 64 196 68 196 92 C214 92 216 120 198 120 Z",
    "M238 70 C246 60 256 60 262 70 C268 60 278 60 286 70",
    "M300 104 C305 98 311 98 315 104 C319 98 325 98 330 104",
  ],
]

// Families come from next/font (app/layout.tsx) through these variables, with the named faces as fallbacks.
const BARLOW = "var(--font-barlow-face),'Barlow Condensed','Arial Narrow',sans-serif"
const CURSIVE = "var(--font-hand-face),'Cedarville Cursive','Segoe Script',cursive"
const COURIER = "var(--font-courier-face),'Courier Prime','Courier New',monospace"

const CSS =
  ".sdf-root{position:relative;box-sizing:border-box;width:100%;display:flex;flex-direction:column;overflow:hidden;container-type:inline-size;" +
  "-webkit-font-smoothing:antialiased;--g:clamp(20px,4.4cqw,64px);--pw:clamp(540px,54cqw,860px);--cream:#f4ead3;--ink:#22201b;--muted:#6f6656}" +
  ".sdf-root *,.sdf-root *::before,.sdf-root *::after{box-sizing:border-box}" +
  ".sdf-top{position:relative;flex:1 0 auto;display:flex;flex-direction:column;min-height:calc(var(--pw) * .62)}" +
  ".sdf-copy{position:relative;z-index:2;padding:56px var(--g) 40px;display:flex;flex-direction:column;align-items:flex-start}" +
  ".sdf-h{margin:0;font-family:" + BARLOW + ";font-weight:500;font-size:clamp(56px,9.4cqw,168px);line-height:.9;" +
  "letter-spacing:-0.015em;color:var(--cream);text-transform:lowercase}" +
  ".sdf-h>span{display:block;overflow:hidden;padding:0 .04em .1em 0;margin-bottom:-.1em}" +
  ".sdf-h>span>span{display:block;transition:transform .9s cubic-bezier(.22,.8,.24,1);transition-delay:calc(var(--i) * 120ms)}" +
  ".sdf-note{margin:26px 0 0;max-width:30em;font-family:" + CURSIVE + ";font-size:clamp(17px,1.5cqw,22px);line-height:1.55;color:#1d2a30}" +
  ".sdf-note span{display:block}" +
  ".sdf-cta{margin-top:30px;display:inline-flex;align-items:center;gap:12px;padding:4px 0 6px;color:var(--cream);text-decoration:none;" +
  "font-family:" + BARLOW + ";font-weight:600;font-size:13px;line-height:16px;letter-spacing:.2em;text-transform:uppercase;" +
  "border-bottom:1px solid rgba(244,234,211,.7);outline:none;border-radius:1px}" +
  ".sdf-cta i,.sdf-link i{font-style:normal;display:inline-block;transition:transform .45s cubic-bezier(.22,.8,.24,1)}" +
  ".sdf-cta:hover i,.sdf-cta:focus-visible i{transform:translateX(5px)}" +
  ".sdf-cta:focus-visible{outline:2px solid var(--cream);outline-offset:4px}" +
  ".sdf-note,.sdf-cta{transition:opacity .8s ease,transform .8s cubic-bezier(.22,.8,.24,1)}" +
  ".sdf-note{transition-delay:.3s}.sdf-cta{transition-delay:.42s}" +
  ".sdf-root:not(.is-in) .sdf-h>span>span{transform:translateY(112%)}" +
  ".sdf-root:not(.is-in) .sdf-note,.sdf-root:not(.is-in) .sdf-cta{opacity:0;transform:translateY(10px)}" +
  ".sdf-scene{position:absolute;right:0;bottom:0;width:var(--pw);height:calc(var(--pw) / 1.5 * .9);z-index:1;pointer-events:none;transition:opacity .9s ease .55s,transform 1.1s cubic-bezier(.22,.8,.24,1) .55s}" +
  ".sdf-root:not(.is-in) .sdf-scene{opacity:0;transform:translateY(18px)}" +
  ".sdf-art{position:absolute;right:0;top:0;width:var(--pw);height:calc(var(--pw) / 1.5);max-width:none;display:block;user-select:none;" +
  "-webkit-mask-image:linear-gradient(to right,transparent,#000 22%),linear-gradient(to bottom,transparent,#000 14%);-webkit-mask-composite:source-in;" +
  "mask-image:linear-gradient(to right,transparent,#000 22%),linear-gradient(to bottom,transparent,#000 14%);mask-composite:intersect}" +
  ".sdf-sky{position:absolute;left:27%;top:-4%;width:42%;height:auto;max-width:none;overflow:visible}" +
  ".sdf-dd path{fill:none;stroke:var(--cream);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;" +
  "stroke-dasharray:1 2;stroke-dashoffset:1;transition:stroke-dashoffset 0.32s cubic-bezier(.5,0,.75,0)}" +
  ".sdf-dd.is-on path{stroke-dashoffset:0;transition:stroke-dashoffset 1.05s cubic-bezier(.3,.6,.25,1);transition-delay:calc(0.32s + var(--k) * 90ms)}" +
  ".sdf-root:not(.is-in) .sdf-dd.is-on path{stroke-dashoffset:1}" +
  ".sdf-root.is-intro .sdf-dd.is-on path{transition-delay:calc(1.3s + var(--k) * 90ms)}" +
  ".sdf-tab{position:relative;z-index:3;margin:0 clamp(8px,.8cqw,14px);background:var(--cream);color:var(--ink);border-radius:14px 14px 0 0;" +
  "box-shadow:0 -1px 0 rgba(255,255,255,.35) inset,0 -10px 30px -18px rgba(20,40,50,.5);transition:transform 1s cubic-bezier(.22,.8,.24,1)}" +
  ".sdf-root:not(.is-in) .sdf-tab{transform:translateY(105%)}" +
  ".sdf-cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) minmax(0,1.22fr)}" +
  ".sdf-cell{position:relative;display:grid;grid-template-columns:46px minmax(0,1fr);column-gap:18px;align-items:start;padding:24px clamp(16px,1.9cqw,30px) 22px;" +
  "transition:background-color .4s ease,opacity .7s ease,transform .7s cubic-bezier(.22,.8,.24,1);transition-delay:0s,calc(var(--i) * 80ms + .7s),calc(var(--i) * 80ms + .7s)}" +
  ".sdf-cell+.sdf-cell::before{content:'';position:absolute;left:0;top:14px;bottom:14px;border-left:1px solid rgba(34,32,27,.16)}" +
  ".sdf-cell.is-hot{background:#efe1c2}" +
  ".sdf-root:not(.is-in) .sdf-cell{opacity:0;transform:translateY(12px)}" +
  ".sdf-ico{display:block;width:46px;height:46px;max-width:none;overflow:visible}" +
  ".sdf-ico path,.sdf-ico circle{fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 0;stroke-dashoffset:0}" +
  ".sdf-quote .sdf-ico path{fill:var(--ink)}" +
  ".sdf-cell.is-hot .sdf-ico path,.sdf-cell.is-hot .sdf-ico circle{stroke-dasharray:1 2;animation:sdf-draw .9s cubic-bezier(.3,.6,.25,1)}" +
  "@keyframes sdf-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}" +
  ".sdf-lab{margin:0 0 8px;font-family:" + BARLOW + ";font-weight:600;font-size:13px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink)}" +
  ".sdf-txt{margin:0;font-family:" + COURIER + ";font-size:13.5px;line-height:1.45;color:#3b362d}" +
  ".sdf-txt span{display:block;white-space:nowrap}" +
  ".sdf-link{margin-top:12px;display:inline-flex;align-items:center;gap:9px;color:var(--ink);text-decoration:none;font-family:" + BARLOW + ";" +
  "font-weight:600;font-size:13px;line-height:16px;letter-spacing:.16em;text-transform:uppercase;outline:none;border-radius:1px}" +
  ".sdf-link::after{content:'';position:absolute;inset:0}" +
  ".sdf-cell.is-hot .sdf-link i{transform:translateX(5px)}" +
  ".sdf-link:focus-visible{outline:2px solid var(--ink);outline-offset:4px}" +
  ".sdf-quote{display:grid;grid-template-columns:46px minmax(0,1fr);column-gap:18px;align-items:start}" +
  ".sdf-quote{outline:none}.sdf-quote:focus-visible{box-shadow:inset 0 0 0 2px var(--ink)}" +
  ".sdf-sign{display:block;margin-top:8px;text-align:right;font-family:" + CURSIVE + ";font-size:clamp(17px,1.5cqw,22px);line-height:1.3;color:var(--ink)}" +
  ".sdf-legal{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:0 clamp(16px,1.9cqw,30px);padding:13px 0 15px;" +
  "border-top:1px dashed rgba(34,32,27,.28);font-family:" + BARLOW + ";font-weight:600;font-size:13px;line-height:16px;" +
  "letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}" +
  ".sdf-legal p{margin:0}" +
  ".sdf-up{display:inline-block;width:9px;height:11px;max-width:none;margin-left:3px;vertical-align:-1px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}" +
  ".sdf-legal a{color:var(--ink);text-decoration:none;outline:none;border-radius:1px}" +
  ".sdf-legal a:hover{text-decoration:underline;text-underline-offset:3px}" +
  ".sdf-legal a:focus-visible{outline:2px solid var(--ink);outline-offset:3px}" +
  "@container (max-width: 1340px){.sdf-cell{grid-template-columns:1fr;row-gap:12px;padding:22px 18px 20px}.sdf-legal{margin:0 18px}.sdf-quote{grid-template-columns:1fr;row-gap:10px}.sdf-ico{width:38px;height:38px}}" +
  "@container (max-width: 899px){.sdf-root{--pw:max(100cqw,560px)}.sdf-top{min-height:0}.sdf-copy{padding:60px var(--g) 28px}" +
  ".sdf-scene{position:relative;right:auto;bottom:auto;width:100%;align-self:stretch}" +
  ".sdf-cells{grid-template-columns:repeat(2,minmax(0,1fr))}.sdf-cell:nth-child(odd)::before{display:none}" +
  ".sdf-cell:nth-child(n+3){border-top:1px solid rgba(34,32,27,.16)}" +
  ".sdf-cell{grid-template-columns:38px minmax(0,1fr);column-gap:14px}.sdf-quote{grid-template-columns:38px minmax(0,1fr);column-gap:14px}" +
  ".sdf-legal{flex-wrap:wrap;justify-content:flex-start;column-gap:22px;row-gap:6px;padding-bottom:60px}}" +
  "@container (max-width: 520px){.sdf-note span{display:inline}.sdf-cells{grid-template-columns:1fr}.sdf-cell+.sdf-cell{border-top:1px solid rgba(34,32,27,.16)}" +
  ".sdf-cell+.sdf-cell::before{display:none}}" +
  "@media (prefers-reduced-motion: reduce){.sdf-scene,.sdf-h>span>span,.sdf-note,.sdf-cta,.sdf-tab,.sdf-cell,.sdf-dd path,.sdf-cta i,.sdf-link i{transition:none!important}" +
  ".sdf-cell.is-hot .sdf-ico path,.sdf-cell.is-hot .sdf-ico circle{animation:none}}"

function Icon({ kind }: { kind: SkyDoodleCell["icon"] | "quote" }) {
  const p = { pathLength: 1 } as const
  return (
    <svg className="sdf-ico" viewBox="0 0 46 46" aria-hidden="true">
      {kind === "pencil" ? (
        <>
          <path {...p} d="M10 36 L31 15 L37 21 L16 42 Z" />
          <path {...p} d="M10 36 L7 45 L16 42" />
          <path {...p} d="M28 18 L34 24" />
          <path {...p} d="M30 8 C34 4 40 6 38 11" />
        </>
      ) : null}
      {kind === "plane" ? (
        <>
          <path {...p} d="M5 22 L42 8 L30 40 L23 28 Z" />
          <path {...p} d="M23 28 L42 8" />
          <path {...p} d="M23 28 L22 38 L28 34" />
        </>
      ) : null}
      {kind === "balloon" ? (
        <>
          <path {...p} d="M23 4 C12 4 8 12 9 19 C10 26 17 30 20 33 L26 33 C29 30 36 26 37 19 C38 12 34 4 23 4 Z" />
          <path {...p} d="M23 4 C18 11 18 25 20 33 M23 4 C28 11 28 25 26 33" />
          <path {...p} d="M20 33 L20.5 37 M26 33 L25.5 37 M19 37 L27 37 L26 43 L20 43 Z" />
        </>
      ) : null}
      {kind === "quote" ? (
        <>
          <path {...p} d="M17 20 C13 20 10 23 10 27 C10 31 13 33 16 33 C19 33 21 31 21 28 C21 25 19 23 16 23 C15 18 18 13 23 11" />
          <path {...p} d="M34 20 C30 20 27 23 27 27 C27 31 30 33 33 33 C36 33 38 31 38 28 C38 25 36 23 33 23 C32 18 35 13 40 11" />
        </>
      ) : null}
    </svg>
  )
}

export default function SkyDoodle({
  headline = ["stop overpaying.", "stop signing blind."],
  note = ["Pasbaan reads your electricity bills and contracts,", "checks them against the law, and explains it in Urdu too."],
  cta = { label: "Scan your first document free", href: "#scan" },
  cells = DEFAULT_CELLS,
  quote = { lines: ["Read it before you pay.", "Read it before you sign."], signoff: "aap ka pasbaan." },
  legal = ["5 free scans · no card needed", "Every DISCO, LESCO to K-Electric"],
  end = { label: "Start scanning", href: "#scan", down: true },
  art = {
    src: "/art/sky-plate.svg",
    alt: "A shopkeeper sits on a grassy ridge beside an electricity pole, his bill on the grass, looking up at the sky",
  },
  active = true,
  height = "100svh",
  className,
  style,
}: SkyDoodleProps) {
  const root = useRef(null as HTMLElement | null)
  const [inView, setInView] = useState(false)
  const [intro, setIntro] = useState(true)
  const [hover, setHover] = useState(null as number | null)
  const [focus, setFocus] = useState(null as number | null)
  const [idle, setIdle] = useState(REST)

  // build in once a fifth of the scene is on screen, and only after `active` turns on
  useEffect(() => {
    const el = root.current
    if (!el || !active) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce || typeof IntersectionObserver === "undefined") {
      setInView(true)
      setIntro(false)
      return
    }
    let t = 0
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setInView(true)
          io.disconnect()
          t = window.setTimeout(() => setIntro(false), 2600)
        }
      },
      { threshold: 0.2 }
    )
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearTimeout(t)
    }
  }, [active])

  // touch only: cycle the doodles while the scene is on screen
  useEffect(() => {
    const el = root.current
    if (!el || !inView || typeof IntersectionObserver === "undefined") return
    if (!window.matchMedia("(hover: none)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let t = 0
    const io = new IntersectionObserver((es) => {
      window.clearInterval(t)
      if (es.some((e) => e.isIntersecting)) t = window.setInterval(() => setIdle(nextIdle), CYCLE * 1000)
    })
    io.observe(el)
    return () => {
      io.disconnect()
      window.clearInterval(t)
    }
  }, [inView])

  const on = activeDoodle(hover, focus, idle)
  const hot = focus ?? hover
  const enter = (i: number) => (e: RPointerEvent) => {
    if (e.pointerType === "mouse") setHover(i)
  }
  const leave = (i: number) => (e: RPointerEvent) => {
    if (e.pointerType === "mouse") setHover((h) => (h === i ? null : h))
  }
  const focusProps = (i: number) => ({
    onFocus: () => setFocus(i),
    onBlur: () => setFocus((f) => (f === i ? null : f)),
  })
  const rootCls = ["sdf-root", inView ? "is-in" : "", inView && intro ? "is-intro" : "", className || ""].filter(Boolean).join(" ")

  return (
    <section ref={root} className={rootCls} style={{ minHeight: height, background: "#3c8eb1", color: "#f4ead3", ...style }} aria-label="Pasbaan">
      <style>{CSS}</style>

      <div className="sdf-top">
        <div className="sdf-copy">
          <h1 className="sdf-h">
            {headline.map((l, i) => (
              <span key={i}>
                <span style={{ "--i": i } as CSSProperties}>{l}</span>
              </span>
            ))}
          </h1>
          <p className="sdf-note">
            <span>{note[0]}</span> <span>{note[1]}</span>
          </p>
          <a className="sdf-cta" href={cta.href}>
            {cta.label} <i aria-hidden="true">&#8594;</i>
          </a>
        </div>

        <div className="sdf-scene">
          <img
            className="sdf-art"
            src={art.src}
            srcSet={art.srcSmall ? art.srcSmall + " 960w, " + art.src + " 1536w" : undefined}
            sizes="(max-width: 899px) 560px, 54vw"
            alt={art.alt}
            width={1536}
            height={1024}
            decoding="async"
            draggable={false}
            style={{ maxWidth: "none" }}
          />
          <svg className="sdf-sky" viewBox="0 0 400 260" aria-hidden="true">
            {DOODLES.map((d, i) => (
              <g key={i} className={"sdf-dd" + (on === i ? " is-on" : "")} data-doodle={i}>
                {d.map((path, k) => (
                  <path key={k} d={path} pathLength={1} style={{ "--k": k } as CSSProperties} />
                ))}
              </g>
            ))}
          </svg>
        </div>
      </div>

      <div className="sdf-tab">
        <div className="sdf-cells">
          {cells.map((c, i) => (
            <div
              key={c.label}
              className={"sdf-cell" + (hot === i ? " is-hot" : "")}
              style={{ "--i": i } as CSSProperties}
              onPointerEnter={enter(i)}
              onPointerLeave={leave(i)}
              {...focusProps(i)}
            >
              <Icon kind={c.icon} />
              <div>
                <p className="sdf-lab">{c.label}</p>
                <p className="sdf-txt">
                  <span>{c.lines[0]}</span>
                  <span>{c.lines[1]}</span>
                </p>
                <a className="sdf-link" href={c.link.href}>
                  {c.link.label} <i aria-hidden="true">&#8594;</i>
                </a>
              </div>
            </div>
          ))}
          <figure
            className={"sdf-cell sdf-quote" + (hot === QUOTE ? " is-hot" : "")}
            style={{ "--i": 3, margin: 0 } as CSSProperties}
            tabIndex={0}
            onPointerEnter={enter(QUOTE)}
            onPointerLeave={leave(QUOTE)}
            {...focusProps(QUOTE)}
          >
            <Icon kind="quote" />
            <div>
              <blockquote className="sdf-txt" style={{ margin: 0 }}>
                <span>{quote.lines[0]}</span>
                <span>{quote.lines[1]}</span>
              </blockquote>
              <figcaption className="sdf-sign">{quote.signoff}</figcaption>
            </div>
          </figure>
        </div>
        <div className="sdf-legal">
          <p>{legal[0]}</p>
          <p>{legal[1]}</p>
          <a href={end.href}>
            {end.label}{" "}
            <svg className="sdf-up" viewBox="0 0 10 12" aria-hidden="true" style={end.down ? { transform: "rotate(180deg)" } : undefined}>
              <path d="M5 11 V1.5 M1.5 5 L5 1.5 L8.5 5" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
