"use client"

import * as React from "react"
import { api, type Kind } from "@/lib/api"
import { FREE_LIMIT, useAccount, type ScanRecord } from "@/lib/account"
import { Report, type ScanResult } from "./Reports"
import { useUpgrade } from "./upgrade"
import { shrink } from "@/lib/shrink"
import { Button, Dropzone, ErrorBox, Pipeline, cx, rs, type Step } from "./ui"

const BASE: Step[] = [
  { key: "read", label: "Reading document", state: "idle" },
  { key: "extract", label: "Finding the details", state: "idle" },
  { key: "verify", label: "Check against law", state: "idle" },
  { key: "write", label: "Write it up", state: "idle" },
]
const LABELS: Record<Kind, string[]> = {
  bill: ["Reading document", "Reading your bill", "Checking NEPRA rules", "Writing your complaint"],
  contract: ["Reading document", "Finding every clause", "Checking Pakistani law", "Explaining it simply"],
}

export default function Scanner() {
  const acct = useAccount()
  const openUpgrade = useUpgrade()
  const [file, setFile] = React.useState<File | null>(null)
  const [text, setText] = React.useState("")
  const [steps, setSteps] = React.useState(BASE)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const [result, setResult] = React.useState<ScanResult | null>(null)
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [isSample, setIsSample] = React.useState(false)

  const set = (key: string, state: Step["state"], detail?: string) =>
    setSteps((s) => s.map((x) => (x.key === key ? { ...x, state, detail } : x)))
  const label = (kind: Kind) => setSteps((s) => s.map((x, i) => ({ ...x, label: LABELS[kind][i] })))

  async function run(input: { file?: File; text?: string }, sample = false) {
    if (!acct.uid) return acct.signIn()
    if (!sample && acct.remaining <= 0) return openUpgrade()
    setBusy(true); setError(""); setResult(null); setOpenId(null); setIsSample(sample); setSteps(BASE)
    let current = "read"
    try {
      set("read", "running", "Reading your document…")
      const file = input.file && (await shrink(input.file))
      const { ocr, kind } = await api.read({ ...input, file })
      label(kind)
      set("read", "done", kind === "bill" ? "Electricity bill" : "Contract")
      let final: ScanResult
      if (kind === "bill") {
        current = "extract"; set("extract", "running")
        const bill = await api.bill.extract(ocr, file)
        setResult({ kind, ocr, bill }); set("extract", "done", `${bill.disco ?? "Bill"} · ${bill.units_billed ?? "?"} units`)
        current = "verify"; set("verify", "running", "Checking every charge…")
        const verification = await api.bill.verify(bill)
        setResult({ kind, ocr, bill, verification }); set("verify", "done", `${verification.issues.length} issues · ${rs(verification.total_estimated_overcharge_rs)}`)
        current = "write"; set("write", "running")
        const complaint = await api.bill.complaint(bill, verification)
        final = { kind, ocr, bill, verification, complaint }
        set("write", "done", "Complaint + Urdu summary")
      } else {
        current = "extract"; set("extract", "running")
        const extracted = await api.contract.clauses(ocr.text)
        setResult({ kind, ocr, extracted }); set("extract", "done", `${extracted.document_type} · ${extracted.clauses.length} clauses`)
        current = "verify"; set("verify", "running", "Checking every clause…")
        const risk = await api.contract.risk(extracted)
        setResult({ kind, ocr, extracted, risk }); set("verify", "done", `Risk ${risk.overall_risk_score}/100`)
        current = "write"; set("write", "running")
        const explained = await api.contract.explain(extracted, risk)
        final = { kind, ocr, extracted, risk, explained }
        set("write", "done", "English · اردو · Roman Urdu")
      }
      setResult(final)
      if (!sample) setOpenId(await acct.recordScan(toRecord(final)))
    } catch (e) {
      set(current, "error", "failed")
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function sampleBill() {
    const blob = await (await fetch("/sample_bill.jpg")).blob()
    run({ file: new File([blob], "sample_bill.jpg", { type: "image/jpeg" }) }, true)
  }
  async function sampleContract() {
    run({ text: (await api.sampleContract()).text }, true)
  }
  function open(rec: ScanRecord) {
    setResult(JSON.parse(rec.payload)); setOpenId(rec.id); setError(""); setIsSample(false); setSteps(BASE)
  }
  function reset() {
    setResult(null); setOpenId(null); setFile(null); setText(""); setError(""); setSteps(BASE)
  }

  const signedIn = Boolean(acct.uid)
  const fresh = !result && !busy

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      {/* ------------------------------------------------ sidebar */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Usage />
        <div className="rounded-2xl border border-line bg-paper p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Your documents</p>
            {(result || openId) && <button onClick={reset} className="text-xs font-semibold text-accent hover:underline">+ New scan</button>}
          </div>
          {!signedIn ? (
            <p className="text-sm text-muted">Sign in to keep a private record of every document you scan.</p>
          ) : acct.scans.length === 0 ? (
            <p className="text-sm text-muted">No scans yet. Your history appears here.</p>
          ) : (
            <ul className="-mx-1 max-h-[420px] space-y-1 overflow-auto">
              {acct.scans.map((s) => (
                <li key={s.id} className="group relative">
                  <button onClick={() => open(s)} className={cx("w-full rounded-xl px-3 py-2.5 text-left transition", openId === s.id ? "bg-accent/10" : "hover:bg-sand/60")}>
                    <div className="flex items-center gap-2">
                      <span className={cx("size-2 shrink-0 rounded-full", s.kind === "bill" ? "bg-brass" : "bg-neel-deep")} />
                      <p className="truncate text-sm font-semibold text-ink">{s.title}</p>
                    </div>
                    <p className="truncate pl-4 text-xs text-muted">{s.headline}</p>
                    <p className="pl-4 font-mono text-[10px] text-muted/80">{new Date(s.createdAt).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </button>
                  <button onClick={() => { acct.deleteScan(s.id); if (openId === s.id) reset() }} title="Delete" className="absolute top-2 right-2 hidden rounded px-1.5 text-muted hover:text-red-600 group-hover:block">×</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* ------------------------------------------------ main */}
      <div className="min-w-0 space-y-6">
        {fresh && (
          <div className="rounded-3xl border border-line bg-paper p-6 shadow-[0_20px_50px_-30px_rgba(34,22,26,.35)] md:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl text-ink">Scan a document</h3>
                <p className="text-sm text-muted">Upload an electricity bill or a contract.</p>
              </div>
              {signedIn && acct.remaining <= 0 && <Button onClick={openUpgrade}>Upgrade to keep scanning</Button>}
            </div>
            <Dropzone file={file} onFile={(f) => { setFile(f); if (f) setText("") }} hint="PDF, JPG, PNG or WEBP · bills from any DISCO · rent, job, freelance or service contracts" />
            <div className="my-4 flex items-center gap-3 text-muted"><span className="h-px flex-1 bg-line" /><span className="font-mono text-[10px] uppercase tracking-[.24em]">or paste text</span><span className="h-px flex-1 bg-line" /></div>
            <textarea value={text} onChange={(e) => { setText(e.target.value); if (e.target.value) setFile(null) }} rows={4} placeholder="Paste a contract or bill text…" className="w-full rounded-xl border border-line bg-sand/30 px-3 py-2 text-sm text-ink outline-none focus:border-accent" />
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {signedIn ? (
                <Button disabled={!file && !text.trim()} onClick={() => run(file ? { file } : { text })}>Scan document</Button>
              ) : (
                <Button onClick={acct.signIn}><GoogleG /> Sign in with Google to scan</Button>
              )}
              <span className="text-xs text-muted">No document handy?</span>
              <button onClick={signedIn ? sampleBill : acct.signIn} className="text-sm font-semibold text-neel-deep hover:underline">Try a sample bill</button>
              <span className="text-muted">·</span>
              <button onClick={signedIn ? sampleContract : acct.signIn} className="text-sm font-semibold text-neel-deep hover:underline">Try a sample contract</button>
            </div>
          </div>
        )}

        {(busy || (result && !openId) || error) && steps.some((s) => s.state !== "idle") && <Pipeline steps={steps} />}
        {error && <ErrorBox message={error} />}
        {result && (
          <>
            {isSample && !busy && <p className="rounded-xl border border-dashed border-line px-4 py-2 text-xs text-muted">Sample scan: it isn&apos;t saved and doesn&apos;t count toward your free scans.</p>}
            <Report result={result} />
          </>
        )}
      </div>
    </div>
  )
}

function toRecord(r: ScanResult) {
  if (r.kind === "bill") {
    const b = r.bill!, v = r.verification!
    return {
      kind: r.kind, title: `${b.disco ?? "Electricity"} bill${b.billing_month ? ` · ${b.billing_month}` : ""}`,
      headline: `${v.issues.length} issues · ${rs(v.total_estimated_overcharge_rs)} possible overcharge`,
      score: v.total_estimated_overcharge_rs, payload: JSON.stringify({ ...r, ocr: undefined }),
    }
  }
  const e = r.extracted!, k = r.risk!
  return {
    kind: r.kind, title: `${e.document_type.replace(/^\w/, (c) => c.toUpperCase())} contract${e.parties[0] ? ` · ${e.parties[0]}` : ""}`,
    headline: `Risk ${k.overall_risk_score}/100 · ${k.assessments.filter((a) => a.risk === "high").length} high-risk clauses`,
    score: k.overall_risk_score, payload: JSON.stringify({ ...r, ocr: undefined }),
  }
}

function Usage() {
  const acct = useAccount()
  const openUpgrade = useUpgrade()
  if (!acct.profile) {
    return (
      <div className="rounded-2xl border border-line bg-paper p-4">
        <p className="font-display text-lg text-ink">{FREE_LIMIT} free scans</p>
        <p className="mb-3 text-sm text-muted">Sign in with Google. No card needed.</p>
        <Button className="w-full" onClick={acct.signIn}><GoogleG /> Continue with Google</Button>
      </div>
    )
  }
  const p = acct.profile
  const paid = p.plan !== "free"
  const used = Math.min(p.scansUsed, FREE_LIMIT)
  return (
    <div className="rounded-2xl border border-line bg-paper p-4">
      <div className="flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Plan</p>
        <span className={cx("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[.14em]", paid ? "bg-brass/20 text-[#7a5a1f]" : "bg-sand text-muted")}>{p.plan}</span>
      </div>
      {paid ? (
        <p className="mt-2 text-sm text-ink"><b>Unlimited scans.</b> {p.scansUsed} so far.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-ink"><b>{acct.remaining}</b> of {FREE_LIMIT} free scans left</p>
          <div className="mt-2 flex gap-1">{Array.from({ length: FREE_LIMIT }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full", i < used ? "bg-accent" : "bg-sand")} />)}</div>
          <button onClick={openUpgrade} className="mt-3 text-xs font-semibold text-accent hover:underline">Go unlimited for Rs 299/month →</button>
        </>
      )}
    </div>
  )
}

export function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true" className="rounded-full bg-white p-[1px]">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
      <path fill="#FBBC05" d="M10.6 28.6A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.6l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.7 10.7l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
    </svg>
  )
}
