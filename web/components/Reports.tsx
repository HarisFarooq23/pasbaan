"use client"

import * as React from "react"
import { api, type Bill, type Complaint, type Explained, type Extracted, type OcrResult, type Risk, type RiskResult, type Verification, type Weather } from "@/lib/api"
import PaperReport from "./PaperReport"
import { Button, Card, Collapse, Metric, Segmented, SevCard, SevChip, Urdu, cx, rs } from "./ui"

export interface BillResult { kind: "bill"; ocr?: OcrResult; bill?: Bill; verification?: Verification; complaint?: Complaint }
export interface ContractResult { kind: "contract"; ocr?: OcrResult; extracted?: Extracted; risk?: RiskResult; explained?: Explained }
export type ScanResult = BillResult | ContractResult

export function Report({ result }: { result: ScanResult }) {
  return result.kind === "bill" ? <BillReport r={result} /> : <ContractReport r={result} />
}

// ====================================================================== bill
const SEV_ORDER = { high: 0, medium: 1, low: 2 } as const

function BillReport({ r }: { r: BillResult }) {
  const { bill, verification: ver, complaint: comp, ocr } = r
  if (!bill || !ver) return null
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Provider" value={bill.disco ?? "-"} sub={bill.billing_month} />
        <Metric label="Units billed" value={bill.units_billed ?? "-"} sub={`${bill.previous_reading ?? "?"} → ${bill.present_reading ?? "?"}`} />
        <Metric label="Payable" value={rs(bill.payable_within_due_date)} sub={bill.due_date ? `due ${bill.due_date}` : undefined} />
        <Metric label="Possible overcharge" value={rs(ver.total_estimated_overcharge_rs)} sub={`${ver.issues.length} issues found`} tone="accent" />
      </div>
      <p className="rounded-xl bg-neel/20 px-4 py-3 text-sm text-neel-deep">{ver.verdict}</p>
      {bill.disco && bill.billing_month && <WeatherNote key={bill.disco + bill.billing_month} disco={bill.disco} month={bill.billing_month} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h3 className="font-display text-xl">Discrepancies found</h3>
          {[...ver.issues].sort((a, b) => (SEV_ORDER[a.severity] ?? 3) - (SEV_ORDER[b.severity] ?? 3)).map((i, n) => (
            <SevCard key={n} risk={i.severity}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-ink">{i.title}</p>
                <div className="flex shrink-0 items-center gap-2">
                  {i.estimated_overcharge_rs ? <span className="font-mono text-xs text-accent">~{rs(i.estimated_overcharge_rs)}</span> : null}
                  <SevChip risk={i.severity} />
                </div>
              </div>
              <p className="mt-1 text-sm text-ink/80">{i.explanation}</p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[.18em] text-muted">NEPRA · {i.rule}</p>
            </SevCard>
          ))}
          {ocr && ocr.method !== "Pasted text" && <Collapse title="Text read from your bill"><pre className="max-h-80 overflow-auto whitespace-pre-wrap font-sans text-xs text-ink/80">{ocr.text}</pre></Collapse>}
          <Collapse title="Bill details"><BillDetails bill={bill} /></Collapse>
        </div>
        <div className="space-y-6">
          {comp ? <><BillSummary comp={comp} bill={bill} ver={ver} /><ComplaintEditor comp={comp} disco={bill.disco} /></> : <Card title="Writing your report…"><p className="text-sm text-muted">This takes a few seconds.</p></Card>}
        </div>
      </div>
    </div>
  )
}

/** What the weather is usually like that month, to judge the units against. Stays hidden if it can't load. */
function WeatherNote({ disco, month }: { disco: string; month: string }) {
  const [w, setW] = React.useState<Weather | null>(null)
  React.useEffect(() => {
    let on = true
    api.weather(disco, month).then((r) => { if (on) setW(r.weather) }).catch(() => {})
    return () => { on = false }
  }, [disco, month])
  if (!w) return null
  return (
    <p className="text-sm text-muted">
      <b className="text-ink">Usual {w.month} weather in {w.city}: highs around {w.high_c}°C.</b> Do your units look right for that?
      <span className="block text-xs">NOAA weather records, from open data on Amazon S3.</span>
    </p>
  )
}

function BillDetails({ bill }: { bill: Bill }) {
  const units = (n?: number) => (n == null ? null : `${n.toLocaleString("en-PK")} units`)
  const rows: [string, React.ReactNode][] = [
    ["Company", bill.disco], ["Consumer", bill.consumer_name], ["Reference no.", bill.reference_no],
    ["Tariff", bill.tariff_category], ["Bill month", bill.billing_month],
    ["Meter read", bill.previous_reading_date && bill.reading_date ? `${bill.previous_reading_date} to ${bill.reading_date}` : bill.reading_date],
    ["Readings", bill.previous_reading != null && bill.present_reading != null ? `${bill.previous_reading} to ${bill.present_reading}` : null],
    ["Units billed", units(bill.units_billed)], ["Issued", bill.issue_date], ["Due", bill.due_date],
    ...[...(bill.charges ?? []), ...(bill.taxes ?? [])].map((c) => [c.name, rs(c.amount)] as [string, React.ReactNode]),
    ["Late payment surcharge", bill.late_payment_surcharge ? rs(bill.late_payment_surcharge) : null],
    ["Arrears", bill.arrears ? rs(bill.arrears) : null],
    ["Payable by due date", bill.payable_within_due_date != null ? rs(bill.payable_within_due_date) : null],
    ["Payable after due date", bill.payable_after_due_date != null ? rs(bill.payable_after_due_date) : null],
  ]
  return (
    <dl className="divide-y divide-line text-sm">
      {rows.filter(([, v]) => v != null && v !== "").map(([k, v], i) => (
        <div key={i} className="flex justify-between gap-4 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium text-ink">{v}</dd></div>
      ))}
    </dl>
  )
}

function BillSummary({ comp, bill, ver }: { comp: Complaint; bill: Bill; ver: Verification }) {
  const [lang, setLang] = React.useState("ru")
  const name = bill.consumer_name || "Sahib"
  const english = [ver.verdict, ...ver.issues.map((i) => `- ${i.title}${i.estimated_overcharge_rs ? ` (about ${rs(i.estimated_overcharge_rs)})` : ""}`)].join("\n")
  return (
    <PaperReport
      value={lang}
      onChange={setLang}
      reference={[bill.disco, bill.billing_month].filter(Boolean).join(" · ")}
      stamp={{ big: rs(ver.total_estimated_overcharge_rs), small: `${ver.issues.length} ISSUES FOUND`, ring: "PASBAAN · CHECKED AGAINST NEPRA RULES · " }}
      tabs={[
        { key: "ru", label: "Roman Urdu", title: "Aap ke bill ka khulasa", greeting: `Janab ${name},`, text: comp.roman_urdu_summary, signoff: "aap ka pasbaan." },
        { key: "ur", label: "اردو", rtl: true, title: "آپ کے بل کا خلاصہ", greeting: `جناب ${name}،`, text: comp.urdu_summary, signoff: "آپ کا پاسبان" },
        { key: "en", label: "English", title: "Your bill, in short", greeting: `Dear ${name},`, text: english, signoff: "your pasbaan." },
      ]}
    />
  )
}

function ComplaintEditor({ comp, disco }: { comp: Complaint; disco?: string }) {
  const [subject, setSubject] = React.useState(comp.email_subject)
  const [body, setBody] = React.useState(comp.email_body)
  const [copied, setCopied] = React.useState(false)
  const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  const download = () => {
    const url = URL.createObjectURL(new Blob([`Subject: ${subject}\n\n${body}`], { type: "text/plain" }))
    Object.assign(document.createElement("a"), { href: url, download: "pasbaan_complaint.txt" }).click()
    URL.revokeObjectURL(url)
  }
  return (
    <Card kicker={`To ${disco ?? "your provider"} · CC NEPRA`} title="Complaint, ready to send">
      <label className="font-mono text-[10px] uppercase tracking-[.2em] text-muted">Subject</label>
      <input value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 mb-3 w-full rounded-lg border border-line bg-sand/30 px-3 py-2 text-sm text-ink outline-none focus:border-accent" />
      <label className="font-mono text-[10px] uppercase tracking-[.2em] text-muted">Body</label>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} className="mt-1 w-full rounded-lg border border-line bg-sand/30 px-3 py-2 font-sans text-xs leading-relaxed text-ink outline-none focus:border-accent" />
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={mailto}><Button>Open in email app</Button></a>
        <Button variant="ghost" onClick={() => { navigator.clipboard.writeText(`${subject}\n\n${body}`); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? "✓ Copied" : "Copy"}</Button>
        <Button variant="ghost" onClick={download}>Download .txt</Button>
      </div>
      <p className="mt-3 text-xs text-muted">Send it to your provider first. If it isn&apos;t resolved, file on NEPRA&apos;s Consumer Complaint Management System (nepra.org.pk).</p>
    </Card>
  )
}

// ====================================================================== contract
const RISK_ORDER: Record<Risk, number> = { high: 0, medium: 1, low: 2, none: 3 }
type Lang = "en" | "ru" | "ur"

function ContractReport({ r }: { r: ContractResult }) {
  const { extracted: ex, risk, explained: exp } = r
  const [lang, setLang] = React.useState<Lang>("en")
  if (!ex || !risk) return null
  const assess = new Map(risk.assessments.map((a) => [a.id, a]))
  const expl = new Map(exp?.explanations.map((e) => [e.id, e]))
  const count = (k: Risk) => risk.assessments.filter((a) => a.risk === k).length
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Metric label="Document" value={<span className="capitalize">{ex.document_type}</span>} sub={ex.parties.slice(0, 2).join(" · ")} />
        <RiskGauge score={risk.overall_risk_score} />
        <Metric label="High risk" value={count("high")} sub="clauses" tone="accent" />
        <Metric label="Medium risk" value={count("medium")} sub={`${count("none") + count("low")} look fine`} />
      </div>
      <p className="rounded-xl bg-accent/10 px-4 py-3 text-sm text-accent-deep">{risk.verdict}</p>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-xl">Clause-by-clause review</h3>
        <Segmented value={lang} onChange={setLang} options={[{ value: "en", label: "English" }, { value: "ru", label: "Roman Urdu" }, { value: "ur", label: "اردو" }]} />
      </div>
      {exp && (
        <div className="mx-auto max-w-3xl">
          <PaperReport
            value={lang}
            onChange={(k) => setLang(k as Lang)}
            reference={ex.document_type}
            stamp={{ big: `${risk.overall_risk_score}/100`, small: "RISK SCORE", ring: "PASBAAN · CHECKED AGAINST PAKISTANI LAW · " }}
            tabs={[
              { key: "en", label: "English", title: "Your contract, in short", greeting: "Before you sign,", text: exp.summary_english, signoff: "your pasbaan." },
              { key: "ru", label: "Roman Urdu", title: "Aap ke muahiday ka khulasa", greeting: "Sign karne se pehle,", text: exp.summary_roman_urdu, signoff: "aap ka pasbaan." },
              { key: "ur", label: "اردو", rtl: true, title: "آپ کے معاہدے کا خلاصہ", greeting: "دستخط سے پہلے،", text: exp.summary_urdu, signoff: "آپ کا پاسبان" },
            ]}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          {[...ex.clauses].sort((a, b) => RISK_ORDER[assess.get(a.id)?.risk ?? "none"] - RISK_ORDER[assess.get(b.id)?.risk ?? "none"]).map((c) => {
            const a = assess.get(c.id)
            const e = expl.get(c.id)
            const rk = a?.risk ?? "none"
            return (
              <SevCard key={c.id} risk={rk}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{c.heading}</p>
                    {a?.category && <p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted">{a.category}</p>}
                  </div>
                  <SevChip risk={rk} />
                </div>
                <blockquote className="mt-2 border-l-2 border-line pl-3 text-sm italic text-ink/60">“{c.text}”</blockquote>
                {rk !== "none" && a?.why && <p className="mt-2 text-sm text-ink/85">{a.why}</p>}
                {a?.law_reference && rk !== "none" && <p className="mt-1 font-mono text-[10px] uppercase tracking-[.16em] text-neel-deep">{a.law_reference}</p>}
                {e && (
                  <div className="mt-3 space-y-2 rounded-lg bg-sand/50 p-3">
                    {lang === "ur" ? <Urdu className="text-base">{e.urdu}</Urdu> : <p className="text-sm text-ink">{lang === "en" ? e.plain_english : e.roman_urdu}</p>}
                    <p className="text-sm text-ink"><b>Negotiate:</b> {e.suggested_change}</p>
                  </div>
                )}
              </SevCard>
            )
          })}
        </div>
        <div className="space-y-6">
          <Card kicker="Before you sign" title="Questions for your lawyer">
            {exp ? <ol className="list-decimal space-y-2 pl-5 text-sm text-ink/85">{exp.lawyer_questions.map((q, i) => <li key={i}>{q}</li>)}</ol> : <p className="text-sm text-muted">Preparing your questions…</p>}
          </Card>
          <Card kicker="Grounding" title="Laws consulted">
            <div className="flex flex-wrap gap-2">{risk.retrieved_laws.map((l) => <span key={l} className="rounded-full bg-neel/25 px-3 py-1 text-xs text-neel-deep">{l}</span>)}</div>
          </Card>
        </div>
      </div>
    </div>
  )
}

function RiskGauge({ score }: { score: number }) {
  const s = Math.max(0, Math.min(100, score))
  const tone = s >= 70 ? "bg-red-600" : s >= 40 ? "bg-amber-500" : "bg-emerald-600"
  return (
    <div className="rounded-2xl border border-line bg-paper px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">Risk score</p>
      <p className="mt-1 font-display text-3xl leading-tight text-ink">{s}<span className="text-base text-muted">/100</span></p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand"><div className={cx("h-full rounded-full transition-all duration-700", tone)} style={{ width: `${s}%` }} /></div>
    </div>
  )
}
