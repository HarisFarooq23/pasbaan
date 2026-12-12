// Typed client for the Pasbaan Python API (FastAPI, see ../api.py).
// On Vercel the API is served from the same domain (see vercel.json); locally it runs on port 8000.
export const API = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "production" ? "" : "http://localhost:8000")

export type Severity = "high" | "medium" | "low"
export type Risk = Severity | "none"

export interface OcrResult { text: string; method: string; confidence: number | null; pages: number }
export interface Bill {
  disco?: string; consumer_name?: string; reference_no?: string; address?: string; tariff_category?: string
  billing_month?: string; reading_date?: string; previous_reading_date?: string; issue_date?: string; due_date?: string
  previous_reading?: number; present_reading?: number; multiplier?: number; units_billed?: number
  history?: { month: string; units: number }[]
  charges?: { name: string; amount: number }[]; taxes?: { name: string; amount: number }[]
  arrears?: number; late_payment_surcharge?: number; payable_within_due_date?: number; payable_after_due_date?: number
  [k: string]: unknown
}
export interface Issue { title: string; severity: Severity; rule: string; explanation: string; estimated_overcharge_rs: number | null }
export interface Verification { issues: Issue[]; verdict: string; total_estimated_overcharge_rs: number; rule_engine_findings: number }
export interface Complaint { email_subject: string; email_body: string; roman_urdu_summary: string; urdu_summary: string }

export interface Weather { city: string; month: string; high_c: number }

export interface Clause { id: number; heading: string; text: string }
export interface Extracted { document_type: string; parties: string[]; governing_law: string | null; clauses: Clause[] }
export interface Assessment { id: number; risk: Risk; category: string; why: string; law_reference: string | null }
export interface RiskResult { assessments: Assessment[]; overall_risk_score: number; verdict: string; retrieved_laws: string[] }
export interface Explanation { id: number; plain_english: string; roman_urdu: string; urdu: string; suggested_change: string }
export interface Explained {
  explanations: Explanation[]; summary_english: string; summary_roman_urdu: string; summary_urdu: string; lawyer_questions: string[]
}

// The account layer registers a token getter so every call carries the Firebase ID token.
let tokenGetter: () => Promise<string | null> = async () => null
export const setTokenGetter = (f: () => Promise<string | null>) => { tokenGetter = f }

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenGetter()
  const headers = new Headers(init.headers)
  if (token) headers.set("Authorization", `Bearer ${token}`)
  let res: Response
  try {
    res = await fetch(API + path, { ...init, headers })
  } catch {
    throw new Error("Can't reach Pasbaan right now. Check your connection and try again.")
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail ?? `Request failed (${res.status})`)
  }
  return res.json()
}

const json = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
})
const form = (fields: Record<string, string | Blob | undefined>): RequestInit => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.append(k, v)
  return { method: "POST", body: fd }
}

export type Kind = "bill" | "contract"

export const api = {
  read: (input: { file?: File; text?: string }) => call<{ ocr: OcrResult; kind: Kind }>("/api/scan/read", form(input)),
  weather: (disco: string, month: string) => call<{ weather: Weather | null }>(`/api/weather?${new URLSearchParams({ disco, month })}`),
  sampleContract: () => call<{ text: string }>("/api/samples/contract"),
  bill: {
    extract: (ocr: OcrResult, file?: File) => call<Bill>("/api/bill/extract", form({ ocr: JSON.stringify(ocr), file })),
    verify: (bill: Bill) => call<Verification>("/api/bill/verify", json(bill)),
    complaint: (bill: Bill, verification: Verification) => call<Complaint>("/api/bill/complaint", json({ bill, verification })),
  },
  contract: {
    clauses: (text: string) => call<Extracted>("/api/contract/clauses", json({ text })),
    risk: (extracted: Extracted) => call<RiskResult>("/api/contract/risk", json(extracted)),
    explain: (extracted: Extracted, risk: RiskResult) => call<Explained>("/api/contract/explain", json({ extracted, risk })),
  },
}
