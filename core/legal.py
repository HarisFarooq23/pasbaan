"""Legal Lens: three agents that find risky clauses in a contract.

1. Clause agent    - reads the PDF/image/text and splits it into clauses
2. Risk agent      - RAG: retrieves the relevant Pakistani law for each clause and rates the risk
3. Explainer agent - explains the risky clauses in simple English, Urdu and Roman Urdu, plus questions for a lawyer
"""
import json

from core.llm import ask
from core.rag import format_context, retrieve

KB = "contract_law.md"

# ---------------------------------------------------------------- Agent 1: clause extraction
CLAUSE_PROMPT = """You are the CLAUSE EXTRACTION AGENT. Read this contract and return ONLY JSON:
{"document_type": str (e.g. employment, rent/tenancy, freelance, NDA, loan, sale, service),
 "parties": [str], "governing_law": str|null,
 "clauses": [{"id": int, "heading": str, "text": str (verbatim or near-verbatim, max ~80 words)}]}
Split into meaningful clauses (payment, term, termination, penalty, non-compete, deposit, liability,
jurisdiction, etc.). Skip signature blocks and boilerplate headers."""


def extract_clauses(file_bytes: bytes | None = None, mime_type: str | None = None, text: str | None = None) -> dict:
    prompt = CLAUSE_PROMPT + (f"\n\nCONTRACT TEXT:\n{text}" if text else "")
    return ask(prompt, file_bytes, mime_type, as_json=True)


# ---------------------------------------------------------------- Agent 2: risk analysis (RAG)
RISK_PROMPT = """You are the RISK ANALYSIS AGENT, a Pakistani contract-law expert protecting the weaker party
(employee, tenant, freelancer, small business). Document type: {doc_type}.

RETRIEVED LAW (use these and cite section names; don't invent statutes):
{law}

CLAUSES:
{clauses}

For EVERY clause return a risk rating. Return ONLY JSON:
{{"assessments": [{{"id": int, "risk": "high"|"medium"|"low"|"none",
   "category": str (e.g. non-compete, penalty, unilateral termination, deposit, indemnity, jurisdiction),
   "why": str (1-2 sentences), "law_reference": str|null}}],
 "overall_risk_score": int (0 = safe, 100 = extremely one-sided),
 "verdict": str (one sentence)}}"""


def analyse_risk(extracted: dict) -> dict:
    clauses = extracted.get("clauses", [])
    seen, chunks = set(), []
    for c in clauses:  # retrieve law per clause, de-duplicate
        for ch in retrieve(KB, f"{c.get('heading', '')} {c.get('text', '')}", k=2):
            if ch["title"] not in seen:
                seen.add(ch["title"])
                chunks.append(ch)
    result = ask(RISK_PROMPT.format(doc_type=extracted.get("document_type", "unknown"),
                                    law=format_context(chunks),
                                    clauses=json.dumps(clauses, ensure_ascii=False, indent=1)), as_json=True)
    result["retrieved_laws"] = [c["title"] for c in chunks]
    return result


# ---------------------------------------------------------------- Agent 3: explainer
EXPLAIN_PROMPT = """You are the EXPLAINER AGENT. A non-lawyer in Pakistan is about to sign a {doc_type} contract.
These are the risky clauses with the risk agent's analysis:
{risky}

Return ONLY JSON:
{{"explanations": [{{"id": int,
   "plain_english": str (what it really means for them, simple words, 1-2 sentences),
   "roman_urdu": str (same in Roman Urdu), "urdu": str (same in Urdu script),
   "suggested_change": str (a fairer wording or a change to negotiate)}}],
 "summary_english": str (3-4 sentences), "summary_roman_urdu": str, "summary_urdu": str,
 "lawyer_questions": [str] (5-7 specific questions to ask a lawyer before signing)}}"""


def explain(extracted: dict, risk: dict) -> dict:
    by_id = {c["id"]: c for c in extracted.get("clauses", [])}
    risky = [{**by_id.get(a["id"], {}), **a} for a in risk.get("assessments", [])
             if a.get("risk") in ("high", "medium")]
    if not risky:
        risky = [{**by_id.get(a["id"], {}), **a} for a in risk.get("assessments", []) if a.get("risk") == "low"][:5]
    return ask(EXPLAIN_PROMPT.format(doc_type=extracted.get("document_type", "unknown"),
                                     risky=json.dumps(risky, ensure_ascii=False, indent=1)),
               as_json=True, temperature=0.3)
