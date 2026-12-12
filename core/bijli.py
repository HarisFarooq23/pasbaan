"""Bijli AI: three agents that audit a Pakistani electricity bill.

1. Extraction agent   - OCR (core/ocr.py: RapidOCR / PDF text layer) -> structured JSON via Gemini
2. Verification agent - deterministic rule checks + LLM cross-check against the NEPRA knowledge base
3. Complaint agent    - email-ready complaint (English) + Roman Urdu summary for the shop owner
"""
import json
from datetime import date

from core.llm import ask
from core.rag import all_context

# ---------------------------------------------------------------- Agent 1: extraction
EXTRACT_PROMPT = """You are the EXTRACTION AGENT of Bijli AI. Read this Pakistani electricity bill
(any DISCO: LESCO, IESCO, PESCO, FESCO, GEPCO, MEPCO, HESCO, SEPCO, QESCO, TESCO, K-Electric) and
return ONLY JSON with exactly these keys. Use null when a value is missing. Dates as YYYY-MM-DD.
Amounts as plain numbers in rupees (no commas).

{
 "disco": str, "consumer_name": str, "reference_no": str, "address": str,
 "tariff_category": str, "sanctioned_load_kw": number,
 "billing_month": str, "previous_reading_date": str, "reading_date": str,
 "issue_date": str, "due_date": str,
 "previous_reading": number, "present_reading": number, "multiplier": number,
 "units_billed": number, "is_estimated_or_average": bool,
 "history": [{"month": str, "units": number}],
 "charges": [{"name": str, "amount": number}],
 "taxes": [{"name": str, "amount": number}],
 "arrears": number, "late_payment_surcharge": number,
 "payable_within_due_date": number, "payable_after_due_date": number
}

"charges" = energy cost, fixed charges, FCA (fuel charges adjustment), QTA, TV fee, meter rent, etc.
"taxes" = GST, electricity duty, income tax, extra tax, further tax, etc.
Read the units history table carefully (usually the last 12 months)."""


def extract_bill(ocr: dict, file_bytes: bytes | None = None, mime_type: str | None = None) -> dict:
    """Structure the OCR text into JSON. If OCR was weak (blurry photo), also attach the image
    so the model can fix misread digits."""
    prompt = EXTRACT_PROMPT + "\n\nOCR TEXT OF THE BILL (lines kept in layout order):\n" + ocr["text"]
    weak = len(ocr["text"].strip()) < 300 or (ocr.get("confidence") or 1) < 0.75
    if weak and file_bytes:
        prompt += "\n\nThe OCR may contain errors; use the attached image to correct them."
        return ask(prompt, file_bytes, mime_type, as_json=True)
    return ask(prompt, as_json=True)


# ---------------------------------------------------------------- Agent 2: verification
def _d(s):
    try:
        return date.fromisoformat(str(s)[:10])
    except (TypeError, ValueError):
        return None


def _num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def rule_checks(b: dict) -> list[dict]:
    """Arithmetic + procedural checks that don't need an LLM (reliable, explainable)."""
    out = []
    add = lambda title, sev, rule, why, rs=None: out.append(
        {"title": title, "severity": sev, "rule": rule, "explanation": why, "estimated_overcharge_rs": rs})

    prev, pres = _num(b.get("previous_reading")), _num(b.get("present_reading"))
    mf, units = _num(b.get("multiplier")) or 1, _num(b.get("units_billed"))

    if prev is not None and pres is not None and units is not None:
        expected = (pres - prev) * mf
        if abs(expected - units) > 1:
            add("Billed units don't match the meter readings", "high", "Units calculation",
                f"({pres:g} - {prev:g}) x {mf:g} = {expected:g} units, but the bill charges {units:g} units.")

    if b.get("is_estimated_or_average"):
        add("Estimated / average billing", "medium", "Units calculation",
            "The bill is marked as estimated or average, not an actual meter reading. You can ask for an actual reading.")

    r0, r1 = _d(b.get("previous_reading_date")), _d(b.get("reading_date"))
    days = (r1 - r0).days if r0 and r1 else None
    if days and days > 31:
        prorated = round(units * 30 / days) if units else None
        add(f"Billing period is {days} days (more than 30)", "high", "Billing period and meter reading",
            f"The meter was read after {days} days. At 30 days you would have used about {prorated} units, "
            "which may put you in a lower slab.")
        hist = [_num(h.get("units")) for h in (b.get("history") or [])][:6]
        hist = [h for h in hist if h is not None]
        if units and units > 200 and prorated and prorated <= 200 and hist and all(h <= 200 for h in hist):
            add("Protected status probably lost because of the late reading", "high", "Protected domestic consumers",
                f"Your last {len(hist)} months were all 200 units or less. The late reading pushed this month to "
                f"{units:g} units, so you lose protected rates for 6 months. Prorated, it is about {prorated} units.")

    iss, due = _d(b.get("issue_date")), _d(b.get("due_date"))
    if iss and due and (due - iss).days < 7:
        add("Bill issued less than 7 days before the due date", "medium", "Bill delivery before due date",
            f"Issued {iss}, due {due} ({(due - iss).days} days). NEPRA requires delivery at least 7 days before the due date.")

    lps = _num(b.get("late_payment_surcharge")) or 0
    within = _num(b.get("payable_within_due_date"))
    after = _num(b.get("payable_after_due_date"))
    if lps > 0 and within is not None and after is not None and abs(after - within) < 1:
        add("Late payment surcharge included in the on-time amount", "high", "Late payment surcharge (LPS)",
            f"A surcharge of Rs {lps:g} seems to be added even if you pay by the due date.", lps)

    items = (b.get("charges") or []) + (b.get("taxes") or [])
    if iss and iss >= date(2025, 7, 1):
        for it in items:
            n = str(it.get("name", "")).lower()
            if ("tv" in n or "ptv" in n) and (_num(it.get("amount")) or 0) > 0:
                add("PTV fee still charged", "low", "TV fee and electricity duty",
                    "The PTV fee was announced to be removed from electricity bills from July 2025.", _num(it.get("amount")))
            if "duty" in n and (_num(it.get("amount")) or 0) > 0:
                add("Electricity duty still charged", "low", "TV fee and electricity duty",
                    "Collection of electricity duty through bills was ordered to stop from July 2025.", _num(it.get("amount")))

    total_items = sum(_num(i.get("amount")) or 0 for i in items) + (_num(b.get("arrears")) or 0)
    if within and total_items and abs(total_items - within) > max(10, within * 0.01):
        add("Bill total doesn't add up", "medium", "Arrears and previous payments",
            f"The charges, taxes and arrears add up to Rs {total_items:,.0f}, but the bill asks for Rs {within:,.0f}.",
            round(within - total_items) if within > total_items else None)
    return out


VERIFY_PROMPT = """You are the VERIFICATION AGENT of Bijli AI, an expert in NEPRA regulations.

NEPRA KNOWLEDGE BASE:
{kb}

EXTRACTED BILL (JSON):
{bill}

FINDINGS FROM DETERMINISTIC RULE ENGINE (already verified arithmetic - keep them):
{rules}

Cross-check every charge and tax against the knowledge base. Keep the rule-engine findings, and add any
other discrepancies or suspicious items: wrong tax for the category, FCA/QTA that looks off, detection charges,
arrears that may be double-counted, wrong tariff category, and so on. Don't invent problems: if a charge looks
normal, leave it out. Mark uncertain items severity "low" and say what to verify.

Return ONLY JSON:
{{"issues": [{{"title": str, "severity": "high"|"medium"|"low", "rule": str (knowledge base section name),
  "explanation": str (plain English, 1-3 sentences), "estimated_overcharge_rs": number|null}}],
 "verdict": str (one sentence overall), "total_estimated_overcharge_rs": number}}"""


def verify_bill(bill: dict) -> dict:
    rules = rule_checks(bill)
    prompt = VERIFY_PROMPT.format(kb=all_context("nepra_rules.md"),
                                  bill=json.dumps(bill, ensure_ascii=False, indent=1),
                                  rules=json.dumps(rules, ensure_ascii=False, indent=1))
    try:
        result = ask(prompt, as_json=True)
    except Exception as e:  # offline / no key / quota: rule engine alone still gives a real audit
        total = sum(r["estimated_overcharge_rs"] or 0 for r in rules if r["title"] != "Bill total doesn't add up")
        result = {"issues": rules, "total_estimated_overcharge_rs": total,
                  "verdict": f"Rule engine found {len(rules)} issue(s) (AI cross-check unavailable: {type(e).__name__})."}
    result["rule_engine_findings"] = len(rules)
    return result


# ---------------------------------------------------------------- Agent 3: complaint
COMPLAINT_PROMPT = """You are the COMPLAINT AGENT of Bijli AI.

BILL: {bill}
VERIFIED ISSUES: {issues}

Write:
1. "email_subject": a short formal subject line including the reference number.
2. "email_body": a formal, polite, firm complaint email in English addressed to the {disco} Complaint Cell
   (CC: NEPRA Consumer Affairs). Include consumer name, reference no, billing month, a numbered list of the issues
   citing the NEPRA rule for each, the relief requested (corrected bill, refund/adjustment, deferment of the disputed
   amount while the complaint is pending), and a closing with placeholders [Phone] and [CNIC]. No markdown.
3. "roman_urdu_summary": a short, friendly summary in Roman Urdu for a small shop owner. Say what's wrong,
   roughly how many rupees, and what to do next (3-5 bullet points starting with "- ").
4. "urdu_summary": the same summary in Urdu script.

Return ONLY JSON with keys email_subject, email_body, roman_urdu_summary, urdu_summary."""


def write_complaint(bill: dict, verification: dict) -> dict:
    prompt = COMPLAINT_PROMPT.format(bill=json.dumps(bill, ensure_ascii=False),
                                     issues=json.dumps(verification.get("issues", []), ensure_ascii=False),
                                     disco=bill.get("disco") or "DISCO")
    try:
        return ask(prompt, as_json=True, temperature=0.4)
    except Exception:
        return _template_complaint(bill, verification)


def _template_complaint(b: dict, v: dict) -> dict:
    """Offline fallback so the demo never dies."""
    issues = v.get("issues", [])
    lines = "\n".join(f"{n}. {i['title']}: {i['explanation']} (NEPRA: {i.get('rule', '')})"
                      for n, i in enumerate(issues, 1))
    disco = b.get("disco") or "DISCO"
    body = (f"To,\nThe Complaint Cell, {disco}\nCC: Consumer Affairs Department, NEPRA\n\n"
            f"Subject: Billing complaint, Ref No. {b.get('reference_no')}, {b.get('billing_month')}\n\n"
            f"Respected Sir/Madam,\n\nI, {b.get('consumer_name')}, consumer of reference number {b.get('reference_no')}, "
            f"wish to dispute my electricity bill for {b.get('billing_month')} on the following grounds:\n\n{lines}\n\n"
            "I request a corrected bill, adjustment/refund of the excess amount, and deferment of the disputed "
            "amount while this complaint is pending, as provided in the NEPRA Consumer Service Manual.\n\n"
            f"Regards,\n{b.get('consumer_name')}\nPhone: [Phone]\nCNIC: [CNIC]")
    total = v.get("total_estimated_overcharge_rs") or 0
    ru = "\n".join(f"- {i['title']}" for i in issues)
    return {"email_subject": f"Billing complaint, Ref No. {b.get('reference_no')}, {b.get('billing_month')}",
            "email_body": body,
            "roman_urdu_summary": f"Aap ke bill mein {len(issues)} masail mile, taqreeban Rs {total:,.0f} zyada:\n{ru}\n"
                                  f"- Yeh complaint {disco} complaint cell ko bhejein, hal na ho to NEPRA par shikayat karein.",
            "urdu_summary": f"آپ کے بل میں {len(issues)} مسائل ملے ہیں، تقریباً {total:,.0f} روپے زیادہ۔ "
                            f"یہ شکایت {disco} کے شکایت سیل کو بھیجیں، حل نہ ہو تو نیپرا میں شکایت کریں۔"}
