"use client"

import * as React from "react"
import type { Risk } from "@/lib/api"

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ")
}

export const rs = (n?: number | null) => "Rs " + Math.round(n ?? 0).toLocaleString("en-PK")

// ---------------------------------------------------------------- layout
export function Card({ title, kicker, action, children, className }: {
  title?: React.ReactNode; kicker?: string; action?: React.ReactNode; children: React.ReactNode; className?: string
}) {
  return (
    <section className={cx("rounded-2xl border border-line bg-paper p-5 shadow-[0_1px_0_rgba(34,22,26,.04),0_8px_24px_-12px_rgba(34,22,26,.12)]", className)}>
      {(title || kicker || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {kicker && <p className="font-mono text-[10px] uppercase tracking-[.24em] text-muted">{kicker}</p>}
            {title && <h3 className="font-display text-xl text-ink">{title}</h3>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function Metric({ label, value, sub, tone = "ink" }: { label: string; value: React.ReactNode; sub?: string; tone?: "ink" | "gulabi" | "neel" }) {
  const color = { ink: "text-ink", gulabi: "text-gulabi", neel: "text-neel-deep" }[tone]
  return (
    <div className="rounded-2xl border border-line bg-paper px-5 py-4">
      <p className="font-mono text-[10px] uppercase tracking-[.22em] text-muted">{label}</p>
      <p className={cx("mt-1 font-display text-3xl leading-tight", color)}>{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  )
}

// ---------------------------------------------------------------- agent pipeline
export type StepState = "idle" | "running" | "done" | "error" | "skipped"
export interface Step { key: string; label: string; detail?: string; state: StepState }

export function Pipeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => (
        <li
          key={s.key}
          className={cx(
            "relative flex items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
            s.state === "running" && "border-gulabi/40 bg-gulabi/5",
            s.state === "done" && "border-emerald-600/25 bg-emerald-600/5",
            s.state === "error" && "border-red-600/40 bg-red-600/5",
            (s.state === "idle" || s.state === "skipped") && "border-line bg-paper",
          )}
        >
          <span
            className={cx(
              "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px]",
              s.state === "done" ? "bg-emerald-600 text-white" : s.state === "error" ? "bg-red-600 text-white" : s.state === "running" ? "bg-gulabi text-white" : "bg-sand text-muted",
            )}
          >
            {s.state === "done" ? "✓" : s.state === "error" ? "!" : s.state === "running" ? <span className="size-2 animate-ping rounded-full bg-white" /> : i + 1}
          </span>
          <div className="min-w-0">
            <p className={cx("text-sm font-semibold", s.state === "skipped" ? "text-muted line-through" : "text-ink")}>{s.label}</p>
            <p className="truncate text-xs text-muted">{s.detail ?? (s.state === "running" ? "working…" : s.state === "idle" ? "waiting" : "")}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

// ---------------------------------------------------------------- severity
const SEV: Record<Risk, { bar: string; chip: string; label: string }> = {
  high: { bar: "border-l-red-600", chip: "bg-red-600/10 text-red-700", label: "High" },
  medium: { bar: "border-l-amber-500", chip: "bg-amber-500/15 text-amber-800", label: "Medium" },
  low: { bar: "border-l-neel-deep", chip: "bg-neel/25 text-neel-deep", label: "Low" },
  none: { bar: "border-l-emerald-600", chip: "bg-emerald-600/10 text-emerald-700", label: "OK" },
}

export function SevChip({ risk }: { risk: Risk }) {
  return <span className={cx("rounded-full px-2 py-0.5 font-mono text-[10px] uppercase tracking-[.14em]", SEV[risk].chip)}>{SEV[risk].label}</span>
}

export function SevCard({ risk, children }: { risk: Risk; children: React.ReactNode }) {
  return <div className={cx("rounded-xl border border-line border-l-4 bg-paper p-4", SEV[risk].bar)}>{children}</div>
}

// ---------------------------------------------------------------- inputs
export function Button({ variant = "primary", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft" }) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-gulabi text-white shadow-[0_6px_18px_-6px_rgba(224,34,109,.6)] hover:bg-gulabi-deep",
        variant === "ghost" && "border border-line bg-paper text-ink hover:border-ink/30",
        variant === "soft" && "bg-neel/30 text-neel-deep hover:bg-neel/45",
        className,
      )}
    />
  )
}

export function Dropzone({ file, onFile, hint }: { file: File | null; onFile: (f: File | null) => void; hint: string }) {
  const [over, setOver] = React.useState(false)
  const input = React.useRef<HTMLInputElement>(null)
  return (
    <div
      onClick={() => input.current?.click()}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0] ?? null) }}
      className={cx(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition",
        over ? "border-gulabi bg-gulabi/5" : "border-line bg-sand/40 hover:border-gulabi/50",
      )}
    >
      <input ref={input} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      <span className="grid size-11 place-items-center rounded-full bg-paper text-gulabi shadow-sm">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4M6 10l6-6 6 6M4 20h16" /></svg>
      </span>
      {file ? (
        <p className="text-sm font-semibold text-ink">{file.name} <span className="font-normal text-muted">· {(file.size / 1024).toFixed(0)} KB</span></p>
      ) : (
        <p className="text-sm font-semibold text-ink">Drop a file here or click to upload</p>
      )}
      <p className="text-xs text-muted">{hint}</p>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-full border border-line bg-sand/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx("rounded-full px-4 py-1.5 text-sm transition", value === o.value ? "bg-paper font-semibold text-ink shadow-sm" : "text-muted hover:text-ink")}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Urdu({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div dir="rtl" lang="ur" className={cx("font-urdu text-lg leading-[2.4] text-ink", className)}>{children}</div>
}

export function Collapse({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-line bg-paper">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-ink">
        {title}
        <span className="text-muted transition group-open:rotate-180">⌄</span>
      </summary>
      <div className="border-t border-line px-4 py-3">{children}</div>
    </details>
  )
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-xl border border-red-600/30 bg-red-600/5 px-4 py-3 text-sm text-red-800">⚠ {message}</div>
}

/** Renders "- item" lines as a list, anything else as paragraphs. */
export function Bullets({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  return (
    <div className="space-y-1.5 text-[15px] leading-relaxed text-ink">
      {lines.map((l, i) =>
        /^[-•*]\s/.test(l) ? (
          <p key={i} className="flex gap-2"><span className="text-gulabi">◆</span><span>{l.replace(/^[-•*]\s/, "")}</span></p>
        ) : (
          <p key={i}>{l}</p>
        ),
      )}
    </div>
  )
}
