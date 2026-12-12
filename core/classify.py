"""Decide whether a document is an electricity bill or a contract, so users get one upload box.

Keyword scoring first (instant, free). The LLM is asked only when the keywords are inconclusive.
"""
import re

from core.llm import ask

BILL_WORDS = ["electricity", "electric supply", "units", "unit consumed", "reading", "meter", "tariff", "kwh",
              "fuel charges", "fca", "fpa", "gst", "electricity duty", "reference no", "due date", "arrears",
              "lesco", "iesco", "pesco", "fesco", "gepco", "mepco", "hesco", "sepco", "qesco", "tesco",
              "k-electric", "disco", "sanctioned load", "late payment", "bill month"]
CONTRACT_WORDS = ["agreement", "contract", "party", "parties", "hereby", "whereas", "clause", "terminate",
                  "termination", "tenant", "landlord", "employee", "employer", "indemnify", "jurisdiction",
                  "shall", "witness", "signed", "liability", "confidential", "notice period", "rent", "salary"]


def _score(text: str, words):
    t = text.lower()
    return sum(len(re.findall(r"\b" + re.escape(w) + r"\b", t)) for w in words)


def classify(text: str) -> str:
    """Returns 'bill' or 'contract'."""
    b, c = _score(text, BILL_WORDS), _score(text, CONTRACT_WORDS)
    if b >= 4 and b >= 1.5 * c:
        return "bill"
    if c >= 4 and c >= 1.5 * b:
        return "contract"
    try:
        r = ask('Is this document a Pakistani electricity bill or a legal contract/agreement? '
                'Reply ONLY JSON {"kind": "bill"} or {"kind": "contract"}.\n\n' + text[:4000], as_json=True)
        return "bill" if r.get("kind") == "bill" else "contract"
    except Exception:
        return "bill" if b > c else "contract"
