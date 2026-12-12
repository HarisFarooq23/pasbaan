"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Cover Bleed section
 * A magazine-cover layout: giant two-line type on warm paper (line one flush left, line two
 * pushed to the right edge), one edge-to-edge picture across the lower half, and a tilted
 * cut-out that crosses the seam between type and picture. The cut-out is the shutter:
 * click it and the frame flashes and develops the next picture. The pointer gives the
 * cut-out and the picture different depths.
 *
 * Pasbaan changes: no nav of its own (the site nav covers it), fonts come from next/font,
 * and the entrance plays when the section scrolls into view rather than on mount.
 */

export type CoverBleedProps = {
  line1?: string
  line2?: string
  body?: string
  ctaLabel?: string
  ctaHref?: string
  /** Transparent cut-out that crosses the seam. */
  product?: string
  productAlt?: string
  /** Wide pictures (about 3:2). Clicking the cut-out steps through them. */
  photos?: { src: string; alt: string }[]
  paper?: string
  ink?: string
  height?: string | number
  id?: string
  className?: string
}

const CSS =
  ".cbh-root{position:relative;width:100%;overflow:hidden;container-type:size;background:var(--cbh-paper);color:var(--cbh-ink);font-family:var(--font-sans-face),Inter,ui-sans-serif,system-ui,sans-serif;isolation:isolate}" +
  ".cbh-root *{box-sizing:border-box}" +
  ".cbh-root img{max-width:none;display:block}" +
  ".cbh-h{margin:0;font-family:var(--font-cover-face),'Inter Tight',Inter,sans-serif;font-weight:500;letter-spacing:-.045em;line-height:.92;font-size:var(--cbh-fs)}" +
  ".cbh-l1{position:absolute;left:calc(var(--cbh-g) - .04em);top:calc(var(--cbh-nav) + 4cqh);z-index:2}" +
  ".cbh-l2{position:absolute;right:calc(var(--cbh-g) - .02em);top:calc(var(--cbh-nav) + 4cqh + var(--cbh-fs) * 1.24);z-index:2;text-align:right}" +
  ".cbh-side{position:absolute;left:var(--cbh-g);top:calc(var(--cbh-nav) + 4cqh + var(--cbh-fs) * 1.08);width:min(290px,26cqw);z-index:2;display:flex;flex-direction:column;align-items:flex-start;gap:14px}" +
  ".cbh-side p{margin:0;font-size:clamp(12px,1.6cqh,14px);line-height:1.5;color:var(--cbh-muted)}" +
  ".cbh-cta{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 16px;border-radius:999px;background:var(--cbh-ink);color:var(--cbh-paper);font-size:13px;font-weight:500;text-decoration:none;transition:transform .25s cubic-bezier(.2,.7,.2,1)}" +
  ".cbh-cta:hover{transform:translateY(-2px)}" +
  ".cbh-photo{position:absolute;left:0;right:0;bottom:0;top:var(--cbh-seam);overflow:hidden;z-index:1;background:#1b1712}" +
  ".cbh-shift{position:absolute;inset:-14px -24px;transform:translate(calc(var(--cbh-px) * -14px),calc(var(--cbh-py) * -8px))}" +
  ".cbh-shift img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;opacity:0;transition:opacity .01s linear .12s}" +
  ".cbh-shift img[data-on=true]{opacity:1}" +
  ".cbh-flash{position:absolute;inset:0;background:#fffdf6;opacity:0;pointer-events:none;z-index:2}" +
  ".cbh-flash[data-k]{animation:cbh-flash .75s ease-out both}" +
  ".cbh-count{position:absolute;right:var(--cbh-g);bottom:clamp(12px,2.4cqh,22px);z-index:3;font-size:11px;letter-spacing:.08em;color:#fff;mix-blend-mode:difference;font-variant-numeric:tabular-nums}" +
  ".cbh-cam{position:absolute;z-index:4;width:var(--cbh-cw);aspect-ratio:720/565;left:var(--cbh-cx);top:calc(var(--cbh-seam) - var(--cbh-cw) * .5);border:0;padding:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
  ".cbh-cam:focus-visible{outline:2px solid var(--cbh-ink);outline-offset:6px;border-radius:12px}" +
  ".cbh-cam-move{position:absolute;inset:0;transform:translate(calc(var(--cbh-px) * 16px),calc(var(--cbh-py) * 10px)) rotate(calc(-14deg + var(--cbh-px) * 4deg))}" +
  ".cbh-cam-bob{position:absolute;inset:0;animation:cbh-bob 7s ease-in-out infinite}" +
  ".cbh-cam-kick{position:absolute;inset:0;transition:transform .18s cubic-bezier(.3,.6,.3,1.4)}" +
  ".cbh-cam:active .cbh-cam-kick{transform:scale(.95) rotate(-2deg)}" +
  ".cbh-cam img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(22px 30px 18px rgba(10,8,4,.36)) drop-shadow(4px 6px 4px rgba(10,8,4,.25))}" +
  ".cbh-in{animation:cbh-rise .95s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}" +
  ".cbh-drop{animation:cbh-drop 1.2s cubic-bezier(.2,.8,.25,1.12) both;animation-delay:var(--d,0s)}" +
  ".cbh-reveal{animation:cbh-reveal 1.25s cubic-bezier(.7,0,.2,1) both;animation-delay:var(--d,0s)}" +
  // hold the entrance until the section is on screen
  ".cbh-root:not([data-seen]) :is(.cbh-in,.cbh-drop,.cbh-reveal){animation-play-state:paused}" +
  "@keyframes cbh-rise{from{opacity:0;transform:translateY(.35em)}to{opacity:1;transform:none}}" +
  "@keyframes cbh-drop{0%{opacity:0;transform:translateY(-60%) rotate(-22deg)}55%{opacity:1}100%{opacity:1;transform:none}}" +
  "@keyframes cbh-reveal{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0 0 0 0)}}" +
  "@keyframes cbh-flash{0%{opacity:0}12%{opacity:.96}100%{opacity:0}}" +
  "@keyframes cbh-bob{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-1.6%) rotate(1.2deg)}}" +
  "@container (max-width:700px){" +
  ".cbh-cam{left:4cqw}" +
  ".cbh-side{top:auto;bottom:calc(100cqh - var(--cbh-seam) + 2cqh);width:auto;right:var(--cbh-g);left:auto;align-items:flex-end;text-align:right}" +
  ".cbh-side p{display:none}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.cbh-in,.cbh-drop,.cbh-reveal,.cbh-cam-bob{animation:none}.cbh-flash[data-k]{animation:none}.cbh-cam-kick{transition:none}}"

export default function CoverBleed({
  line1 = "Every bill deserves",
  line2 = "a second look",
  body = "Pasbaan checks every unit, charge and clause, then tells you what is wrong and what to do about it, in English, Urdu or Roman Urdu. Tap the bill.",
  ctaLabel = "Scan your first document free",
  ctaHref = "#scan",
  product = "/art/bill-cutout.webp",
  productAlt = "A PESCO bill with the units line highlighted and a note saying Rs 1,282 overcharged",
  photos = [
    { src: "/art/panel-1.webp", alt: "Rs 1,282 overcharged on one PESCO bill" },
    { src: "/art/panel-2.webp", alt: "A non-compete clause highlighted, marked likely void under the Contract Act 1872, section 27" },
    { src: "/art/panel-3.webp", alt: "A complaint email to PESCO with NEPRA copied, ready to send" },
  ],
  paper = "#e7e3d9",
  ink = "#121212",
  height = "100svh",
  id,
  className = "",
}: CoverBleedProps) {
  const rootRef = useRef(null as HTMLElement | null)
  const [shot, setShot] = useState(0)
  const [flash, setFlash] = useState(0)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const once = new IntersectionObserver(([en]) => { if (en.isIntersecting) { setSeen(true); once.disconnect() } }, { threshold: 0.35 })
    once.observe(root)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => once.disconnect()
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, visible = true
    const tick = () => {
      raf = 0
      x += (tx - x) * 0.06
      y += (ty - y) * 0.06
      root.style.setProperty("--cbh-px", x.toFixed(4))
      root.style.setProperty("--cbh-py", y.toFixed(4))
      if (visible && (Math.abs(tx - x) > 0.0005 || Math.abs(ty - y) > 0.0005)) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick) }
    const move = (e: PointerEvent) => {
      const r = root.getBoundingClientRect()
      tx = ((e.clientX - r.left) / r.width) * 2 - 1
      ty = ((e.clientY - r.top) / r.height) * 2 - 1
      kick()
    }
    const leave = () => { tx = 0; ty = 0; kick() }
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick() })
    io.observe(root)
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    return () => {
      once.disconnect()
      io.disconnect()
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(raf)
    }
  }, [])

  const snap = () => {
    setFlash((f) => f + 1)
    setShot((s) => (s + 1) % Math.max(1, photos.length))
  }

  const vars = {
    height: typeof height === "number" ? height + "px" : height,
    "--cbh-paper": paper,
    "--cbh-ink": ink,
    "--cbh-muted": "color-mix(in oklab, " + ink + " 68%, " + paper + ")",
    "--cbh-g": "clamp(16px, 4cqw, 64px)",
    "--cbh-nav": "clamp(44px, 7cqh, 64px)",
    "--cbh-fs": "clamp(40px, min(9.4cqw, 15cqh), 190px)",
    "--cbh-seam": "max(54cqh, calc(var(--cbh-nav) + 4cqh + var(--cbh-fs) * 2.4))",
    "--cbh-cw": "clamp(150px, min(23cqw, 34cqh), 380px)",
    "--cbh-cx": "clamp(16px, 31cqw, 9999px)",
    "--cbh-px": "0",
    "--cbh-py": "0",
  } as React.CSSProperties

  return (
    <section ref={rootRef} id={id} data-seen={seen ? "" : undefined} className={"cbh-root " + className} style={vars} aria-label={line1 + " " + line2}>
      <style>{CSS}</style>

      <h2 className="cbh-h" style={{ margin: 0 }}>
        <span className="cbh-l1 cbh-in" style={{ ["--d" as string]: "0.15s" }}>{line1}</span>
        <span className="cbh-l2 cbh-in" style={{ ["--d" as string]: "0.75s" }}>{line2}</span>
      </h2>

      <div className="cbh-side">
        <p className="cbh-in" style={{ ["--d" as string]: "0.45s" }}>{body}</p>
        <a className="cbh-cta cbh-in" style={{ ["--d" as string]: "1.8s" }} href={ctaHref}>{ctaLabel} <span aria-hidden>→</span></a>
      </div>

      <div className="cbh-photo cbh-reveal" style={{ ["--d" as string]: "1.45s" }}>
        <div className="cbh-shift">
          {photos.map((p, i) => (
            <img key={p.src} src={p.src} alt={i === shot ? p.alt : ""} aria-hidden={i !== shot} data-on={i === shot} width={1600} height={1067} draggable={false} />
          ))}
        </div>
        <span className="cbh-flash" key={flash} data-k={flash ? flash : undefined} aria-hidden />
        <span className="cbh-count" aria-live="polite">{String(shot + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
      </div>

      <button type="button" className="cbh-cam cbh-drop" style={{ ["--d" as string]: "1.1s" }} onClick={snap} aria-label="Show the next finding">
        <span className="cbh-cam-move">
          <span className="cbh-cam-bob">
            <span className="cbh-cam-kick">
              <img src={product} alt={productAlt} width={720} height={565} draggable={false} />
            </span>
          </span>
        </span>
      </button>
    </section>
  )
}
