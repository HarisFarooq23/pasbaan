"use client"

import * as React from "react"
import Link from "next/link"
import { FREE_LIMIT, useAccount, type ScanRecord } from "@/lib/account"
import type { Risk } from "@/lib/api"
import { Report, type ScanResult } from "./Reports"
import { SevChip, cx, rs } from "./ui"

/**
 * The account page, in the sky scene's palette: a sky band with the plate's hills, a cream
 * tab with the three numbers that matter (documents, unfair clauses, money), then where the
 * money came from, the clauses that were caught, and every document as a sheet of paper.
 */

const LABEL = "font-mono text-[13px] font-semibold uppercase tracking-[.16em]"
/** Coming back from here skips the door gate (read by Pasbaan.tsx). */
export const SKIP_GATE = "pasbaan-skip-gate"

interface Caught { scanId: string; doc: string; heading: string; risk: Risk; category: string; why: string }
interface Found { scanId: string; title: string; amount: number; issues: number; createdAt: number }

function parse(rec: ScanRecord): ScanResult | null {
  try { return JSON.parse(rec.payload) as ScanResult } catch { return null }
}

function useStats(scans: ScanRecord[]) {
  return React.useMemo(() => {
    const found: Found[] = []
    const caught: Caught[] = []
    let bills = 0, contracts = 0
    for (const s of scans) {
      const r = parse(s)
      if (s.kind === "bill") bills++; else contracts++
      if (r?.kind === "bill" && r.verification) {
        found.push({ scanId: s.id, title: s.title, amount: r.verification.total_estimated_overcharge_rs ?? 0, issues: r.verification.issues.length, createdAt: s.createdAt })
      }
      if (r?.kind === "contract" && r.risk && r.extracted) {
        const heads = new Map(r.extracted.clauses.map((c) => [c.id, c.heading]))
        for (const a of r.risk.assessments) {
          if (a.risk === "high" || a.risk === "medium") {
            caught.push({ scanId: s.id, doc: s.title, heading: heads.get(a.id) ?? "Clause " + a.id, risk: a.risk, category: a.category, why: a.why })
          }
        }
      }
    }
    caught.sort((a, b) => (a.risk === b.risk ? 0 : a.risk === "high" ? -1 : 1))
    const saved = found.reduce((t, f) => t + f.amount, 0)
    return { found, caught, saved, bills, contracts }
  }, [scans])
}

/** Counts a number up when it first appears. */
function CountUp({ to, format = (n: number) => n.toLocaleString("en-PK") }: { to: number; format?: (n: number) => string }) {
  const [n, setN] = React.useState(0)
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1200)
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return <>{format(n)}</>
}

// ---------------------------------------------------------------- doodle icons (same hand as the sky cells)
const ico = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const
const IconDocs = () => (
  <svg viewBox="0 0 40 40" className="size-10" aria-hidden="true" {...ico}>
    <path d="M12 7h12l6 6v19a1 1 0 0 1-1 1H12a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z" /><path d="M24 7v6h6" /><path d="M15 19h10M15 23h10M15 27h6" /><path d="M8 11v23a1 1 0 0 0 1 1h17" />
  </svg>
)
const IconFlag = () => (
  <svg viewBox="0 0 40 40" className="size-10" aria-hidden="true" {...ico}>
    <path d="M10 35V6" /><path d="M10 7c5-3 9 3 14 0s7-1 8 0v14c-1-1-3-3-8 0s-9-3-14 0" /><path d="M17 12l4 4m0-4l-4 4" />
  </svg>
)
const IconCoin = () => (
  <svg viewBox="0 0 40 40" className="size-10" aria-hidden="true" {...ico}>
    <ellipse cx="20" cy="27" rx="12" ry="5" /><path d="M8 27v-6c0-2.8 5.4-5 12-5s12 2.2 12 5v6" /><ellipse cx="20" cy="15" rx="12" ry="5" /><path d="M16 13.5h8M16 13.5c2 0 3.5.6 3.5 1.8S18 17 16 17l5 3" />
  </svg>
)

function Wordmark() {
  return (
    <span className="flex items-baseline gap-2 text-paper">
      <span className="font-display text-[26px] leading-none font-semibold tracking-tight lowercase">pasbaan</span>
      <span lang="ur" className="font-urdu text-lg leading-none text-paper/80">پاسبان</span>
    </span>
  )
}

const home = () => sessionStorage.setItem(SKIP_GATE, "1")

export default function Profile() {
  const acct = useAccount()
  const { found, caught, saved, bills, contracts } = useStats(acct.scans)
  const [open, setOpen] = React.useState<ScanRecord | null>(null)
  const p = acct.profile
  const first = p?.name.split(" ")[0]?.toLowerCase() || "friend"

  return (
    <div className="min-h-svh bg-background text-ink">
      {/* ------------------------------------------------ sky band */}
      <section className="relative overflow-hidden bg-sky pb-36 text-paper" style={{ backgroundImage: "url(/art/sky-plate.svg)", backgroundSize: "cover", backgroundPosition: "62% 100%" }}>
        <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" onClick={home}><Wordmark /></Link>
          <div className={cx("flex items-center gap-6", LABEL)}>
            <Link href="/#scan" onClick={home} className="text-paper/85 hover:text-paper">← Back to scanning</Link>
            {p && <button onClick={async () => { await acct.signOut(); home(); location.href = "/" }} className={cx(LABEL, "hidden text-paper/85 hover:text-paper sm:block")}>Sign out</button>}
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 pt-10 pb-10 sm:pt-16 lg:max-w-6xl"><div className="max-w-2xl">
          {!acct.ready ? (
            <p className={cx(LABEL, "text-paper/80")}>Opening your account…</p>
          ) : !p ? (
            <div className="max-w-xl">
              <h1 className="font-display text-6xl leading-[.95] lowercase sm:text-7xl">your pasbaan.</h1>
              <p className="mt-4 font-hand text-2xl text-accent-deep">Sign in to see your documents, the clauses we caught and the money we found.</p>
              <button onClick={acct.signIn} className={cx(LABEL, "mt-8 h-11 rounded-full bg-paper px-6 text-ink hover:bg-sand")}>Sign in with Google</button>
            </div>
          ) : (
            <div className="flex flex-col gap-7 sm:flex-row sm:items-end">
              <div className="relative size-28 shrink-0 sm:size-32">
                {p.photo
                  ? <img src={p.photo} alt="" referrerPolicy="no-referrer" className="size-full rounded-full border-4 border-paper object-cover shadow-[0_10px_30px_-12px_rgba(29,42,48,.7)]" />
                  : <span className="grid size-full place-items-center rounded-full border-4 border-paper bg-accent-deep font-display text-5xl">{p.name[0] ?? "U"}</span>}
                <span className={cx(LABEL, "absolute -right-3 bottom-1 rotate-[-8deg] rounded-full bg-paper px-3 py-1 text-[11px] text-ink shadow")}>{p.plan}</span>
              </div>
              <div>
                <p className={cx(LABEL, "text-paper/75")}>Your pasbaan</p>
                <h1 className="font-display text-6xl leading-[.95] lowercase sm:text-7xl lg:text-8xl">salaam, {first}.</h1>
                <p className="mt-3 font-hand text-2xl text-accent-deep">
                  {p.plan === "free" ? `${acct.remaining} of ${FREE_LIMIT} free scans left.` : `${p.plan} plan, unlimited scans.`}
                </p>
                <p className="mt-1 font-mono text-xs text-paper/75">{p.email}</p>
              </div>
            </div>
          )}
        </div></div>
      </section>

      {p && (
        <>
          {/* ------------------------------------------------ the cream tab with the three numbers */}
          <div className="relative z-10 mx-auto -mt-28 max-w-6xl px-5">
            <div className="grid rounded-t-[22px] bg-background lg:grid-cols-3 lg:divide-x lg:divide-line">
              <Stat icon={<IconDocs />} label="Documents scanned" value={<CountUp to={acct.scans.length} />}
                sub={`${bills} ${bills === 1 ? "bill" : "bills"} · ${contracts} ${contracts === 1 ? "contract" : "contracts"}`} />
              <Stat icon={<IconFlag />} label="Unfair clauses caught" value={<CountUp to={caught.length} />}
                sub={`${caught.filter((c) => c.risk === "high").length} high risk, before you signed`} />
              <Stat icon={<IconCoin />} label="Money saved" value={<CountUp to={saved} format={rs} />}
                sub={`overcharges found on ${found.length} ${found.length === 1 ? "bill" : "bills"}`} highlight />
            </div>
          </div>

          <main className="mx-auto max-w-6xl space-y-20 px-5 pt-14 pb-24">
            {acct.scans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
                <p className="font-display text-4xl lowercase">nothing scanned yet.</p>
                <p className="mt-2 font-hand text-2xl text-sky">Your first bill or contract shows up here.</p>
                <Link href="/#scan" onClick={home} className={cx(LABEL, "mt-6 inline-block border-b border-ink pb-1")}>Scan your first document →</Link>
              </div>
            ) : (
              <>
                <div className="grid gap-12 lg:grid-cols-2">
                  <MoneyFound found={found} saved={saved} onOpen={(id) => setOpen(acct.scans.find((s) => s.id === id) ?? null)} />
                  <ClausesCaught caught={caught} onOpen={(id) => setOpen(acct.scans.find((s) => s.id === id) ?? null)} />
                </div>
                <Documents scans={acct.scans} onOpen={setOpen} />
              </>
            )}
          </main>
        </>
      )}

      <footer className="border-t border-dashed border-line">
        <div className={cx("mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-6 text-muted", LABEL, "text-[12px]")}>
          <span>© 2026 Pasbaan</span>
          <span className="font-hand text-xl tracking-normal normal-case text-ink">aap ka pasbaan.</span>
        </div>
      </footer>

      {open && <ReportDrawer rec={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function Stat({ icon, label, value, sub, highlight }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub: string; highlight?: boolean }) {
  return (
    <div className={cx("flex gap-5 border-b border-dashed border-line px-6 py-7 first:rounded-t-[22px] last:border-b-0 lg:border-b-0 lg:px-8 lg:py-8", highlight && "bg-sand/70 lg:rounded-tr-[22px]")}>
      <span className="text-ink">{icon}</span>
      <div className="min-w-0">
        <p className={cx(LABEL, "text-ink")}>{label}</p>
        <p className={cx("mt-1 font-display text-5xl leading-none tabular-nums", highlight ? "text-sky" : "text-ink")}>{value}</p>
        <p className="mt-2 text-sm text-muted">{sub}</p>
      </div>
    </div>
  )
}

function Heading({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <p className={cx(LABEL, "text-sky")}>{kicker}</p>
      <h2 className="font-display mt-1 text-4xl">{children}</h2>
    </div>
  )
}

function MoneyFound({ found, saved, onOpen }: { found: Found[]; saved: number; onOpen: (id: string) => void }) {
  const max = Math.max(1, ...found.map((f) => f.amount))
  return (
    <section>
      <Heading kicker="Money saved">where it <em>came from</em></Heading>
      {found.length === 0 ? (
        <p className="text-sm text-muted">Scan an electricity bill and every overcharge Pasbaan finds is counted here.</p>
      ) : (
        <>
          <ul className="space-y-4">
            {found.map((f) => (
              <li key={f.scanId}>
                <button onClick={() => onOpen(f.scanId)} className="group w-full text-left">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="truncate font-semibold text-ink group-hover:underline">{f.title}</span>
                    <span className="shrink-0 font-display text-2xl text-ink tabular-nums">{rs(f.amount)}</span>
                  </div>
                  <div className="mt-2 h-3 rounded-full bg-sand">
                    <div className="h-full rounded-full bg-sky transition-[width] duration-1000" style={{ width: `${Math.max(4, (f.amount / max) * 100)}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-muted">{f.issues} {f.issues === 1 ? "issue" : "issues"} · {new Date(f.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</p>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-dashed border-line pt-4 font-hand text-2xl text-sky">that&apos;s {rs(saved)} back in your pocket.</p>
        </>
      )}
    </section>
  )
}

function ClausesCaught({ caught, onOpen }: { caught: Caught[]; onOpen: (id: string) => void }) {
  const [all, setAll] = React.useState(false)
  const shown = all ? caught : caught.slice(0, 5)
  return (
    <section>
      <Heading kicker="Unfair clauses caught">read <em>before</em> you signed</Heading>
      {caught.length === 0 ? (
        <p className="text-sm text-muted">Scan a rent agreement, job offer or freelance contract and every risky clause is listed here.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {shown.map((c, i) => (
              <li key={i}>
                <button onClick={() => onOpen(c.scanId)} className={cx("w-full rounded-xl border border-line border-l-4 bg-paper p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md", c.risk === "high" ? "border-l-ink" : "border-l-sky")}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-ink">{c.heading}</p>
                    <SevChip risk={c.risk} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-ink/80">{c.why}</p>
                  <p className={cx(LABEL, "mt-2 text-[11px] text-muted")}>{c.doc}{c.category ? " · " + c.category : ""}</p>
                </button>
              </li>
            ))}
          </ul>
          {caught.length > 5 && (
            <button onClick={() => setAll((a) => !a)} className={cx(LABEL, "mt-4 border-b border-ink pb-1 text-ink")}>{all ? "Show fewer" : `Show all ${caught.length}`}</button>
          )}
        </>
      )}
    </section>
  )
}

/** Every scan as a little sheet of paper, pinned to the page. */
function Documents({ scans, onOpen }: { scans: ScanRecord[]; onOpen: (s: ScanRecord) => void }) {
  return (
    <section>
      <Heading kicker="Your documents">every <em>sheet</em> we read</Heading>
      <ul className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {scans.map((s, i) => {
          const r = parse(s)
          const tag = r?.kind === "bill" && r.verification ? rs(r.verification.total_estimated_overcharge_rs)
            : r?.kind === "contract" && r.risk ? `${r.risk.overall_risk_score}/100` : null
          return (
            <li key={s.id}>
              <button
                onClick={() => onOpen(s)}
                style={{ transform: `rotate(${[-1.2, 0.8, -0.4, 1.1, -0.9][i % 5]}deg)` }}
                className="group relative block w-full rounded-[3px] bg-[#fffbf2] p-5 pl-12 text-left shadow-[0_16px_30px_-20px_rgba(34,32,27,.6)] transition duration-300 hover:!rotate-0 hover:-translate-y-1"
              >
                <span aria-hidden="true" className="absolute inset-y-0 left-8 w-px bg-[rgba(201,72,72,.45)]" />
                <span aria-hidden="true" className="absolute top-6 left-3 size-3 rounded-full bg-background shadow-[inset_1px_2px_3px_rgba(34,32,27,.35)]" />
                <span aria-hidden="true" className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-[-3deg] bg-sky/35" />
                <p className={cx(LABEL, "text-[11px]", s.kind === "bill" ? "text-sky" : "text-ink/60")}>{s.kind === "bill" ? "Electricity bill" : "Contract"}</p>
                <p className="mt-1 truncate font-display text-2xl text-ink">{s.title}</p>
                <p className="mt-2 line-clamp-2 min-h-[2.6em] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_calc(1.3em-1px),rgba(60,142,177,.25)_calc(1.3em-1px),rgba(60,142,177,.25)_1.3em)] text-sm leading-[1.3em] text-ink/80">{s.headline}</p>
                <div className="mt-4 flex items-end justify-between">
                  <span className="font-mono text-[11px] text-muted">{new Date(s.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</span>
                  {tag && <span className="rotate-[-8deg] rounded-full border-2 border-sky px-2.5 py-0.5 font-mono text-xs font-semibold text-sky">{tag}</span>}
                </div>
                <span className={cx(LABEL, "mt-3 block text-[11px] text-ink opacity-0 transition group-hover:opacity-100")}>Open report →</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function ReportDrawer({ rec, onClose }: { rec: ScanRecord; onClose: () => void }) {
  const result = React.useMemo(() => parse(rec), [rec])
  React.useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", key)
    document.body.style.overflow = "hidden"
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = "" }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-accent-deep/50 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={rec.title} onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-5xl overflow-y-auto bg-background shadow-2xl [animation:ppr-slide_.35s_cubic-bezier(.22,.8,.24,1)]">
        <style>{"@keyframes ppr-slide{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}"}</style>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-dashed border-line bg-background/95 px-6 py-4 backdrop-blur">
          <div className="min-w-0">
            <p className={cx(LABEL, "text-[11px] text-sky")}>{rec.kind === "bill" ? "Electricity bill" : "Contract"}</p>
            <p className="truncate font-display text-2xl">{rec.title}</p>
          </div>
          <button onClick={onClose} className={cx(LABEL, "shrink-0 border-b border-ink pb-0.5")}>Close ✕</button>
        </div>
        <div className="p-6">{result ? <Report result={result} /> : <p className="text-sm text-muted">This report could not be opened.</p>}</div>
      </div>
    </div>
  )
}
