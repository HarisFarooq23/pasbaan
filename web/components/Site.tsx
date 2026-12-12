"use client"

import * as React from "react"
import { FREE_LIMIT, useAccount, type Plan } from "@/lib/account"
import Scanner, { GoogleG } from "./Scanner"
import SkyDoodle from "./SkyDoodle"
import { Button, cx } from "./ui"
import { UpgradeCtx, useUpgrade } from "./upgrade"

const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

/** Everything behind the doors. `opened` turns true once the gate has fully opened. */
export default function Site({ opened }: { opened: boolean }) {
  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  // the nav sits on the sky while the hero is in view, then turns cream
  const heroRef = React.useRef<HTMLDivElement>(null)
  const [pastHero, setPastHero] = React.useState(false)
  React.useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <UpgradeCtx.Provider value={() => setUpgradeOpen(true)}>
      <div className="pasbaan-bg min-h-svh text-ink">
        <Nav show={opened} onSky={!pastHero} />
        <div ref={heroRef} id="top">
          <SkyDoodle active={opened} className="pasbaan-hero" />
        </div>
        <Trust />
        <How />
        <Features />
        <section id="scan" className="scroll-mt-20 border-y border-line bg-sand/50 py-20">
          <div className="mx-auto max-w-7xl px-5">
            <SectionHead kicker="Workspace" title={<>Scan a document. <em>Know where you stand.</em></>} sub="Upload a bill or a contract. Every scan is saved privately to your account." />
            <Scanner />
          </div>
        </section>
        <Pricing />
        <Faq />
        <Footer />
      </div>
      {upgradeOpen && <UpgradeModal onClose={() => setUpgradeOpen(false)} />}
    </UpgradeCtx.Provider>
  )
}

// ---------------------------------------------------------------- nav
function Wordmark({ onSky = false }: { onSky?: boolean }) {
  return (
    <span className="flex items-baseline gap-2">
      <span className={cx("font-display text-2xl font-semibold lowercase", onSky ? "text-paper" : "text-ink")}>pasbaan</span>
      <span lang="ur" className={cx("font-urdu text-base", onSky ? "text-paper/75" : "text-muted")}>پاسبان</span>
    </span>
  )
}

const LABEL = "font-mono text-[13px] font-semibold uppercase tracking-[.16em]"

/** Sign in, or the signed-in user's menu. */
function AccountMenu({ onSky = false }: { onSky?: boolean }) {
  const acct = useAccount()
  const [menu, setMenu] = React.useState(false)
  if (!acct.profile) {
    return (
      <div className="flex items-center gap-5">
        <button onClick={acct.signIn} className={cx(LABEL, "hidden sm:block", onSky ? "text-paper/85 hover:text-paper" : "text-ink/70 hover:text-ink")}>Sign in</button>
        <button onClick={() => go("scan")} className={cx(LABEL, "h-9 rounded-full px-4 transition", onSky ? "bg-paper text-ink hover:bg-sand" : "bg-sky text-paper hover:bg-accent-deep")}>Start free</button>
      </div>
    )
  }
  return (
    <div className="relative">
      <button onClick={() => setMenu((m) => !m)} className={cx("flex items-center gap-2 rounded-full border py-1 pr-3 pl-1", LABEL, onSky ? "border-paper/40 bg-paper/10 text-paper" : "border-line bg-paper text-ink")}>
        {acct.profile.photo ? <img src={acct.profile.photo} alt="" className="size-7 rounded-full" referrerPolicy="no-referrer" /> : <span className="grid size-7 place-items-center rounded-full bg-ink text-xs font-bold text-paper">{acct.profile.name[0] ?? "U"}</span>}
        <span className="hidden max-w-28 truncate sm:inline">{acct.profile.name.split(" ")[0]}</span>
      </button>
      {menu && (
        <div className="absolute right-0 z-10 mt-2 w-64 rounded-2xl border border-line bg-paper p-2 text-left text-ink shadow-xl" onMouseLeave={() => setMenu(false)}>
          <p className="px-3 pt-2 text-sm font-bold">{acct.profile.name}</p>
          <p className="truncate px-3 pb-2 text-xs text-muted">{acct.profile.email}</p>
          <p className="border-t border-dashed border-line px-3 py-2 text-xs text-muted">
            {acct.profile.plan === "free" ? `${acct.remaining} of ${FREE_LIMIT} free scans left` : `${acct.profile.plan} plan · unlimited`}
          </p>
          <button onClick={() => { setMenu(false); go("scan") }} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sand">My documents</button>
          <button onClick={() => { setMenu(false); acct.signOut() }} className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50">Sign out</button>
        </div>
      )}
    </div>
  )
}

function Nav({ show, onSky }: { show: boolean; onSky: boolean }) {
  const acct = useAccount()
  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-40 transition duration-300",
        onSky ? "bg-sky/90 backdrop-blur-md" : "border-b border-dashed border-line bg-background/90 backdrop-blur-md",
        show ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-full opacity-0",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
        <button onClick={() => go("top")} className="shrink-0"><Wordmark onSky={onSky} /></button>
        <nav className={cx("hidden items-center gap-7 md:flex", LABEL)}>
          {[["how", "How it works"], ["features", "Features"], ["scan", "Scan"], ["pricing", "Pricing"], ["faq", "FAQ"]].map(([id, l]) => (
            <button key={id} onClick={() => go(id)} className={cx("transition", onSky ? "text-paper/80 hover:text-paper" : "text-ink/65 hover:text-ink")}>{l}</button>
          ))}
        </nav>
        <AccountMenu onSky={onSky} />
      </div>
      {acct.mode === "demo" && (
        <p className="bg-ink py-1 text-center font-mono text-[11px] uppercase tracking-[.16em] text-paper/80">
          Preview mode · your account and history are kept on this device
        </p>
      )}
    </header>
  )
}

function Trust() {
  return (
    <section className="border-y border-line bg-paper/60">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-5 py-6 font-mono text-[11px] uppercase tracking-[.22em] text-muted">
        <span className="text-ink/50">Works with</span>
        {["LESCO", "IESCO", "PESCO", "K-Electric", "MEPCO", "FESCO", "GEPCO", "HESCO"].map((d) => <span key={d}>{d}</span>)}
        <span className="text-ink/50">· Grounded in NEPRA CSM &amp; Contract Act 1872</span>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- how / features
function SectionHead({ kicker, title, sub }: { kicker: string; title: React.ReactNode; sub?: string }) {
  return (
    <div className="mx-auto mb-12 max-w-2xl text-center">
      <p className="font-mono text-[11px] uppercase tracking-[.26em] text-accent">{kicker}</p>
      <h2 className="mt-3 font-display text-4xl leading-tight tracking-tight text-ink md:text-5xl">{title}</h2>
      {sub && <p className="mt-4 text-ink/65">{sub}</p>}
    </div>
  )
}

function How() {
  const steps = [
    ["01", "Upload", "Snap a photo of your electricity bill or drop in a contract. A phone photo, a scan or a PDF all work."],
    ["02", "We check every line", "Every unit, charge, tax and clause is checked against NEPRA billing rules and Pakistani contract law, and every figure is recalculated."],
    ["03", "Act on it", "Get a clear report in English, Urdu or Roman Urdu, a complaint email ready for your DISCO and NEPRA, or fairer wording to negotiate and questions for your lawyer."],
  ]
  return (
    <section id="how" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHead kicker="How it works" title={<>From paper to <em>proof</em> in seconds</>} />
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <div key={n} className="relative rounded-3xl border border-line bg-paper p-7">
              <span className="font-display text-5xl text-accent/25">{n}</span>
              <h3 className="mt-3 font-display text-2xl text-ink">{t}</h3>
              <p className="mt-2 leading-relaxed text-ink/65">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const ICONS: Record<string, string> = {
  bolt: "M13 2 4 14h7l-1 8 9-12h-7z",
  scale: "M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z",
  lang: "M4 5h9M8.5 3v2M6 5c0 4 3 7 6 8M11 5c0 4-3 7-6 8M13 21l4-9 4 9M14.5 18h5",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
}

function Features() {
  const items = [
    ["bolt", "Electricity bill audit", "Checks units against meter readings, billing days, lost protected status, late fees, removed charges, taxes and totals."],
    ["scale", "Contract risk scan", "Flags one-sided terms such as non-competes, penalties, deposit traps, no-court clauses and unilateral changes, each with the section of law cited."],
    ["lang", "Speaks your language", "Every finding is explained in plain English, Urdu script and Roman Urdu, written for a shopkeeper, not a lawyer."],
    ["mail", "Complaints written for you", "A formal, firm complaint addressed to your DISCO with NEPRA copied, citing the rule for each problem. Edit, copy or send."],
    ["eye", "Works with any photo", "Crumpled bill, blurry phone photo, scanned contract or PDF. Upload it as it is."],
    ["lock", "Private history", "Every scan is saved to your own account so you can track disputes month to month. Only you can see it."],
  ]
  return (
    <section id="features" className="scroll-mt-20 pb-24">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHead kicker="Features" title={<>One guardian for the papers <em>that cost you</em></>} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([icon, t, d]) => (
            <div key={t} className="rounded-3xl border border-line bg-paper p-6 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-25px_rgba(34,22,26,.4)]">
              <span className="grid size-11 place-items-center rounded-2xl bg-accent/10 text-accent">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[icon]} /></svg>
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 grid grid-cols-2 gap-4 rounded-3xl bg-sky p-8 text-center text-paper md:grid-cols-4">
          {[["8", "automatic bill checks"], ["11", "DISCOs covered"], ["3", "languages"], ["~10s", "per document"]].map(([n, l]) => (
            <div key={l}><p className="font-display text-5xl text-paper">{n}</p><p className="mt-1 font-mono text-[11px] uppercase tracking-[.16em] text-paper/80">{l}</p></div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- pricing
const PLANS: { id: Plan; name: string; price: string; per: string; blurb: string; features: string[]; cta: string; hot?: boolean }[] = [
  { id: "free", name: "Free", price: "Rs 0", per: "forever", blurb: "Try it on your next bill.", cta: "Start free",
    features: [`${FREE_LIMIT} document scans`, "Bills and contracts", "Urdu and Roman Urdu reports", "Complaint emails", "Private scan history"] },
  { id: "pro", name: "Pro", price: "Rs 299", per: "per month", blurb: "For households that check every bill.", cta: "Go Pro", hot: true,
    features: ["Unlimited scans", "Everything in Free", "Month-to-month bill tracking", "Priority processing", "Email support"] },
  { id: "business", name: "Business", price: "Rs 999", per: "per month", blurb: "For shops, landlords and small offices.", cta: "Choose Business",
    features: ["Unlimited scans", "Everything in Pro", "Multiple meters and properties", "Team seats (coming soon)", "Bulk bill audit (coming soon)"] },
]

function Pricing() {
  const acct = useAccount()
  const openUpgrade = useUpgrade()
  const choose = (id: Plan) => {
    if (!acct.uid) return acct.signIn()
    if (id === "free") return go("scan")
    openUpgrade()
  }
  return (
    <section id="pricing" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead kicker="Pricing" title={<>Less than one <em>wrong late fee</em></>} sub="Start free. Upgrade when Pasbaan has already paid for itself." />
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => {
            const current = acct.profile?.plan === p.id
            return (
              <div key={p.id} className={cx("relative flex flex-col rounded-3xl border p-7", p.hot ? "border-accent bg-paper shadow-[0_30px_60px_-30px_rgba(60,142,177,.45)]" : "border-line bg-paper/70")}>
                {p.hot && <span className="absolute -top-3 left-7 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-paper">Most popular</span>}
                <h3 className="font-display text-2xl text-ink">{p.name}</h3>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                <p className="mt-5"><span className="font-display text-5xl text-ink">{p.price}</span> <span className="text-sm text-muted">{p.per}</span></p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink/80">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-accent">✓</span>{f}</li>)}
                </ul>
                <Button variant={p.hot ? "primary" : "ghost"} className="mt-7 w-full" disabled={current} onClick={() => choose(p.id)}>{current ? "Current plan" : p.cta}</Button>
              </div>
            )
          })}
        </div>
        <p className="mt-6 text-center text-xs text-muted">JazzCash, Easypaisa and card payments coming soon. Cancel anytime.</p>
      </div>
    </section>
  )
}

function UpgradeModal({ onClose }: { onClose: () => void }) {
  const acct = useAccount()
  const [plan, setPlan] = React.useState<Exclude<Plan, "free">>("pro")
  const [done, setDone] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const activate = async () => {
    if (!acct.uid) return acct.signIn()
    setBusy(true)
    try { await acct.upgrade(plan); setDone(true) } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md rounded-3xl border border-line bg-paper p-7 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <div className="text-center">
            <p className="text-4xl">🎉</p>
            <h3 className="mt-3 font-display text-2xl">You&apos;re on {plan === "pro" ? "Pro" : "Business"}</h3>
            <p className="mt-2 text-sm text-muted">Unlimited scans are on. Thank you for supporting Pasbaan.</p>
            <Button className="mt-6 w-full" onClick={() => { onClose(); go("scan") }}>Back to scanning</Button>
          </div>
        ) : (
          <>
            <h3 className="font-display text-2xl">Keep Pasbaan on guard</h3>
            <p className="mt-1 text-sm text-muted">
              {acct.profile?.plan === "free" && acct.remaining <= 0 ? `You've used all ${FREE_LIMIT} free scans.` : "Unlimited scans for every bill and contract."}
            </p>
            <div className="mt-5 space-y-3">
              {PLANS.filter((p) => p.id !== "free").map((p) => (
                <button key={p.id} onClick={() => setPlan(p.id as "pro" | "business")} className={cx("flex w-full items-center justify-between rounded-2xl border p-4 text-left transition", plan === p.id ? "border-accent bg-accent/5" : "border-line hover:border-ink/30")}>
                  <div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{p.blurb}</p></div>
                  <p className="font-display text-xl">{p.price}<span className="text-xs text-muted">/mo</span></p>
                </button>
              ))}
            </div>
            <p className="mt-5 rounded-xl bg-sand/60 px-4 py-3 text-xs leading-relaxed text-ink/75">
              <b>Early access:</b> JazzCash, Easypaisa and card payments open soon. Until then, your plan starts today at no charge.
            </p>
            <div className="mt-5 flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={onClose}>Not now</Button>
              <Button className="flex-1" disabled={busy} onClick={activate}>{acct.uid ? "Start my plan" : <><GoogleG /> Sign in first</>}</Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- faq / footer
function Faq() {
  const qs = [
    ["Is this legal advice?", "No. Pasbaan gives general information based on NEPRA's Consumer Service Manual and Pakistani statutes, so you know what to question and what to ask. For a binding opinion, speak to a qualified lawyer. Pasbaan gives you the questions to ask."],
    ["Which bills does it work with?", "Bills from every DISCO: LESCO, IESCO, PESCO, FESCO, GEPCO, MEPCO, HESCO, SEPCO, QESCO, TESCO and K-Electric. Photos, scans and PDFs all work."],
    ["What kinds of contracts?", "Rent and tenancy agreements, job offers and employment contracts, freelance and service agreements, NDAs and more. Just upload it and Pasbaan recognises what it is."],
    ["Where are my documents stored?", "Pasbaan saves the findings of each scan to your private account so you can see your history. Only you can read it, and you can delete any scan."],
    ["What happens after 5 free scans?", "You can keep viewing your history for free. To scan more documents, upgrade to Pro for Rs 299 a month and cancel anytime."],
  ]
  return (
    <section id="faq" className="scroll-mt-20 pb-24">
      <div className="mx-auto max-w-3xl px-5">
        <SectionHead kicker="FAQ" title="Questions, answered" />
        <div className="divide-y divide-line rounded-3xl border border-line bg-paper">
          {qs.map(([q, a]) => (
            <details key={q} className="group px-6 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink">{q}<span className="text-xl text-accent transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-ink/70">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="mx-auto max-w-7xl px-5">
      <div className="flex flex-col gap-4 border-t border-dashed border-line py-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-6">
          <Wordmark />
          <span className="font-hand text-xl text-ink">aap ka pasbaan.</span>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted md:text-center">General information, not legal advice. Check findings against the latest NEPRA notifications and consult a qualified lawyer before acting.</p>
        <div className={cx(LABEL, "flex items-center gap-6 text-muted")}>
          <span>© 2026 Pasbaan</span>
          <button onClick={() => go("top")} className="text-ink hover:underline hover:underline-offset-4">Back to top ↑</button>
        </div>
      </div>
    </footer>
  )
}
