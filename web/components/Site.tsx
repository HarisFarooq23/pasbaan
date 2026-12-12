"use client"

import * as React from "react"
import { API } from "@/lib/api"
import { FREE_LIMIT, useAccount, type Plan } from "@/lib/account"
import Scanner, { GoogleG } from "./Scanner"
import { Button, cx } from "./ui"
import { UpgradeCtx, useUpgrade } from "./upgrade"


const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

export default function Site() {
  const [upgradeOpen, setUpgradeOpen] = React.useState(false)
  return (
    <UpgradeCtx.Provider value={() => setUpgradeOpen(true)}>
      <div className="pasbaan-bg min-h-svh text-ink">
        <Nav />
        <Hero />
        <Trust />
        <How />
        <Features />
        <section id="scan" className="scroll-mt-20 border-y border-line bg-[linear-gradient(180deg,#f6ece0,#fbf6ef)] py-20">
          <div className="mx-auto max-w-7xl px-5">
            <SectionHead kicker="Workspace" title={<>Scan a document. <em className="text-gulabi">Know where you stand.</em></>} sub="Upload a bill or a contract. Every scan is saved privately to your account." />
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
function Wordmark() {
  return (
    <span className="flex items-baseline gap-2">
      <span className="font-display text-2xl font-bold tracking-tight text-ink">Pasbaan</span>
      <span lang="ur" className="font-urdu text-lg text-gulabi">پاسبان</span>
    </span>
  )
}

function Nav() {
  const acct = useAccount()
  const [menu, setMenu] = React.useState(false)
  const [api, setApi] = React.useState<"ok" | "down" | "checking">("checking")
  React.useEffect(() => {
    fetch(API + "/api/health").then((r) => setApi(r.ok ? "ok" : "down")).catch(() => setApi("down"))
  }, [])
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
        <button onClick={() => window.scrollTo({ top: 0 })} className="shrink-0"><Wordmark /></button>
        <nav className="hidden items-center gap-7 text-sm text-ink/70 md:flex">
          {[["how", "How it works"], ["features", "Features"], ["pricing", "Pricing"], ["faq", "FAQ"]].map(([id, l]) => (
            <button key={id} onClick={() => go(id)} className="transition hover:text-ink">{l}</button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          {api === "down" && <span title="Start the Python API on port 8000" className="hidden font-mono text-[10px] uppercase tracking-[.16em] text-red-600 sm:inline">API offline</span>}
          {acct.profile ? (
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2 rounded-full border border-line bg-paper py-1 pr-3 pl-1 text-sm">
                {acct.profile.photo ? <img src={acct.profile.photo} alt="" className="size-7 rounded-full" referrerPolicy="no-referrer" /> : <span className="grid size-7 place-items-center rounded-full bg-gulabi text-xs font-bold text-white">{acct.profile.name[0] ?? "U"}</span>}
                <span className="hidden max-w-28 truncate sm:inline">{acct.profile.name.split(" ")[0]}</span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-line bg-paper p-2 shadow-xl" onMouseLeave={() => setMenu(false)}>
                  <p className="px-3 pt-2 text-sm font-semibold">{acct.profile.name}</p>
                  <p className="truncate px-3 pb-2 text-xs text-muted">{acct.profile.email}</p>
                  <p className="border-t border-line px-3 py-2 text-xs text-muted">
                    {acct.profile.plan === "free" ? `${acct.remaining} of ${FREE_LIMIT} free scans left` : `${acct.profile.plan} plan · unlimited`}
                  </p>
                  <button onClick={() => { setMenu(false); go("scan") }} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sand/60">My documents</button>
                  <button onClick={() => { setMenu(false); acct.signOut() }} className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50">Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button onClick={acct.signIn} className="hidden text-sm font-semibold text-ink/80 hover:text-ink sm:block">Sign in</button>
              <Button onClick={() => go("scan")} className="py-2">Start free</Button>
            </>
          )}
        </div>
      </div>
      {acct.mode === "demo" && (
        <p className="bg-ink py-1 text-center font-mono text-[10px] uppercase tracking-[.18em] text-white/80">
          Demo mode: add your Firebase keys to web/.env.local to turn on Google sign-in and cloud history
        </p>
      )}
    </header>
  )
}

// ---------------------------------------------------------------- hero
function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(224,34,109,.14),transparent)]" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-16 pb-20 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-gulabi/25 bg-gulabi/5 px-3 py-1 text-xs font-semibold text-gulabi">
            <span className="size-1.5 rounded-full bg-gulabi" /> AI document guardian for Pakistan
          </span>
          <h1 className="mt-6 font-display text-5xl leading-[1.04] tracking-tight text-ink md:text-6xl lg:text-7xl">
            Stop overpaying.<br />Stop signing <em className="text-gulabi">blind.</em>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/70">
            Pasbaan reads your electricity bills and contracts, checks them against <b className="font-semibold text-ink">NEPRA rules</b> and{" "}
            <b className="font-semibold text-ink">Pakistani law</b>, and tells you what&apos;s wrong in English, اردو or Roman Urdu. Then it writes the complaint for you.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Button onClick={() => go("scan")} className="px-7 py-3.5 text-base">Scan your first document, free</Button>
            <button onClick={() => go("how")} className="text-sm font-semibold text-ink/70 hover:text-ink">See how it works →</button>
          </div>
          <p className="mt-5 text-sm text-muted">{FREE_LIMIT} free scans · Sign in with Google · No card needed</p>
        </div>
        <HeroPreview />
      </div>
    </section>
  )
}

/** A product preview: what a finished report looks like. */
function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[linear-gradient(135deg,rgba(141,179,220,.35),rgba(235,169,180,.35))] blur-2xl" />
      <div className="rounded-3xl border border-line bg-paper p-5 shadow-[0_30px_80px_-30px_rgba(34,22,26,.45)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Bill audit · PESCO · Nov 2025</p>
            <p className="font-display text-2xl text-ink">8 problems found</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Overcharged</p>
            <p className="font-display text-2xl text-gulabi">Rs 1,282</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {[
            ["high", "Meter read after 36 days", "Pushed you past 200 units: protected rates lost"],
            ["high", "Late fee charged before due date", "Rs 1,097 added to the on-time amount"],
            ["low", "PTV fee still billed", "Removed from bills since July 2025"],
          ].map(([sev, t, d]) => (
            <div key={t} className={cx("rounded-xl border border-line border-l-4 bg-background/60 px-3 py-2.5", sev === "high" ? "border-l-red-600" : "border-l-neel-deep")}>
              <p className="text-sm font-semibold text-ink">{t}</p>
              <p className="text-xs text-muted">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-sand/60 px-3 py-2.5">
          <p className="text-xs text-ink/80">✉ Complaint to PESCO, CC NEPRA, ready to send</p>
          <span className="rounded-full bg-gulabi px-3 py-1 text-[11px] font-semibold text-white">Send</span>
        </div>
      </div>
      <div className="absolute -bottom-8 -left-6 hidden w-64 rotate-[-3deg] rounded-2xl border border-line bg-paper p-4 shadow-[0_20px_50px_-20px_rgba(34,22,26,.4)] sm:block">
        <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Job contract · Risk 95/100</p>
        <p className="mt-1 text-sm font-semibold text-ink">3-year non-compete</p>
        <p className="text-xs text-muted">Likely void: Contract Act 1872, s.27</p>
        <p lang="ur" dir="rtl" className="mt-1 font-urdu text-sm leading-loose text-ink/80">یہ شق قانونی طور پر کمزور ہے</p>
      </div>
    </div>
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
      <p className="font-mono text-[11px] uppercase tracking-[.26em] text-gulabi">{kicker}</p>
      <h2 className="mt-3 font-display text-4xl leading-tight tracking-tight text-ink md:text-5xl">{title}</h2>
      {sub && <p className="mt-4 text-ink/65">{sub}</p>}
    </div>
  )
}

function How() {
  const steps = [
    ["01", "Upload", "Snap a photo of your bill or drop in a contract PDF. Pasbaan reads it with OCR and works out what kind of document it is."],
    ["02", "AI agents check it", "Specialised agents pull out every number and clause, then check them against NEPRA billing rules and Pakistani contract law. Arithmetic is done by a rule engine, so nothing is guessed."],
    ["03", "Act on it", "Get a clear report in English, Urdu or Roman Urdu, a complaint email ready for your DISCO and NEPRA, or fairer wording to negotiate and questions for your lawyer."],
  ]
  return (
    <section id="how" className="scroll-mt-20 py-24">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHead kicker="How it works" title={<>From paper to <em className="text-gulabi">proof</em> in seconds</>} />
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map(([n, t, d]) => (
            <div key={n} className="relative rounded-3xl border border-line bg-paper p-7">
              <span className="font-display text-5xl text-gulabi/25">{n}</span>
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
    ["eye", "Reads any photo", "OCR handles phone photos, scans and PDFs. Digital PDFs are read exactly from their text layer."],
    ["lock", "Private history", "Every scan is saved to your own account so you can track disputes month to month. Only you can see it."],
  ]
  return (
    <section id="features" className="scroll-mt-20 pb-24">
      <div className="mx-auto max-w-7xl px-5">
        <SectionHead kicker="Features" title={<>One guardian for the papers <em className="text-gulabi">that cost you</em></>} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(([icon, t, d]) => (
            <div key={t} className="rounded-3xl border border-line bg-paper p-6 transition hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-25px_rgba(34,22,26,.4)]">
              <span className="grid size-11 place-items-center rounded-2xl bg-gulabi/10 text-gulabi">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[icon]} /></svg>
              </span>
              <h3 className="mt-4 text-lg font-semibold text-ink">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/65">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 grid grid-cols-2 gap-4 rounded-3xl bg-ink p-8 text-center text-white md:grid-cols-4">
          {[["8", "automatic bill checks"], ["6", "specialised AI agents"], ["3", "languages"], ["~10s", "per document"]].map(([n, l]) => (
            <div key={l}><p className="font-display text-4xl text-rose">{n}</p><p className="mt-1 font-mono text-[10px] uppercase tracking-[.2em] text-white/60">{l}</p></div>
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
        <SectionHead kicker="Pricing" title={<>Less than one <em className="text-gulabi">wrong late fee</em></>} sub="Start free. Upgrade when Pasbaan has already paid for itself." />
        <div className="grid gap-6 md:grid-cols-3">
          {PLANS.map((p) => {
            const current = acct.profile?.plan === p.id
            return (
              <div key={p.id} className={cx("relative flex flex-col rounded-3xl border p-7", p.hot ? "border-gulabi bg-paper shadow-[0_30px_60px_-30px_rgba(224,34,109,.5)]" : "border-line bg-paper/70")}>
                {p.hot && <span className="absolute -top-3 left-7 rounded-full bg-gulabi px-3 py-1 text-[11px] font-semibold text-white">Most popular</span>}
                <h3 className="font-display text-2xl text-ink">{p.name}</h3>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                <p className="mt-5"><span className="font-display text-5xl text-ink">{p.price}</span> <span className="text-sm text-muted">{p.per}</span></p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm text-ink/80">
                  {p.features.map((f) => <li key={f} className="flex gap-2"><span className="text-gulabi">✓</span>{f}</li>)}
                </ul>
                <Button variant={p.hot ? "primary" : "ghost"} className="mt-7 w-full" disabled={current} onClick={() => choose(p.id)}>{current ? "Current plan" : p.cta}</Button>
              </div>
            )
          })}
        </div>
        <p className="mt-6 text-center text-xs text-muted">Pay with JazzCash, Easypaisa or card. Cancel anytime.</p>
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
                <button key={p.id} onClick={() => setPlan(p.id as "pro" | "business")} className={cx("flex w-full items-center justify-between rounded-2xl border p-4 text-left transition", plan === p.id ? "border-gulabi bg-gulabi/5" : "border-line hover:border-ink/30")}>
                  <div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{p.blurb}</p></div>
                  <p className="font-display text-xl">{p.price}<span className="text-xs text-muted">/mo</span></p>
                </button>
              ))}
            </div>
            <p className="mt-5 rounded-xl bg-sand/60 px-4 py-3 text-xs leading-relaxed text-ink/75">
              <b>Beta:</b> JazzCash, Easypaisa and card payments are being connected. During the beta, plans activate instantly with no charge.
            </p>
            <div className="mt-5 flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={onClose}>Not now</Button>
              <Button className="flex-1" disabled={busy} onClick={activate}>{acct.uid ? "Activate (beta, free)" : <><GoogleG /> Sign in first</>}</Button>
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
    ["What kinds of contracts?", "Rent and tenancy agreements, job offers and employment contracts, freelance and service agreements, NDAs and more. Pasbaan detects the type automatically."],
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
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold text-ink">{q}<span className="text-xl text-gulabi transition group-open:rotate-45">+</span></summary>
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
    <footer className="border-t border-line bg-paper/60">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <Wordmark />
          <p className="mt-1 text-sm text-muted">Your guardian against unfair bills and one-sided contracts.</p>
        </div>
        <p className="max-w-md text-xs text-muted md:text-right">General information, not legal advice. Check findings against the latest NEPRA notifications and consult a qualified lawyer before acting. © 2026 Pasbaan</p>
      </div>
    </footer>
  )
}
