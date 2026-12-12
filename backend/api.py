"""Pasbaan API: one endpoint per agent step, so the dashboard shows real progress.

Flow: /api/scan/read (OCR + detect bill vs contract)
  bill     -> /api/bill/extract -> /api/bill/verify -> /api/bill/complaint
  contract -> /api/contract/clauses -> /api/contract/risk -> /api/contract/explain

Auth: if FIREBASE_PROJECT_ID is set, every /api/scan, /api/bill and /api/contract call needs a valid
Firebase ID token (Authorization: Bearer <token>). Without it the API runs open, for local dev.

Run:  uvicorn api:app --reload --port 8000
"""
import json
import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

from fastapi import Body, Depends, FastAPI, File, Form, Header, HTTPException, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from core import bijli, legal, weather  # noqa: E402
from core.classify import classify  # noqa: E402
from core.ocr import ocr_bill  # noqa: E402

app = FastAPI(title="Pasbaan API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

MIME = {"pdf": "application/pdf", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp"}
PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID")


def user(authorization: str | None = Header(None)) -> str | None:
    """Verify the Firebase ID token (Google's public keys, no service account needed)."""
    if not PROJECT_ID:
        if os.getenv("VERCEL"):  # never run open to the internet: scans would spend our Gemini quota
            raise HTTPException(503, "Sign-in isn't set up on this deployment (FIREBASE_PROJECT_ID is missing).")
        return None
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please sign in to scan documents.")
    from google.auth.transport import requests as greq
    from google.oauth2 import id_token
    try:
        claims = id_token.verify_firebase_token(authorization[7:], greq.Request(), audience=PROJECT_ID)
        return claims["sub"]
    except Exception:
        raise HTTPException(401, "Your session expired. Please sign in again.")


def _mime(f: UploadFile) -> str:
    ext = (f.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in MIME:
        raise HTTPException(400, "Upload a PDF, PNG, JPG or WEBP file.")
    return MIME[ext]


def _run(fn, *args, **kw):
    try:
        return fn(*args, **kw)
    except HTTPException:
        raise
    except Exception as e:  # surface agent errors (quota, bad key, parse) to the UI
        raise HTTPException(502, f"{type(e).__name__}: {e}")


@app.get("/api/health")
def health():
    return {"ok": True, "gemini_key": bool(os.getenv("GEMINI_API_KEY")), "auth": bool(PROJECT_ID)}


# ------------------------------------------------------------------ one entry point
@app.post("/api/scan/read")
async def scan_read(file: UploadFile | None = File(None), text: str | None = Form(None), uid=Depends(user)):
    """OCR the upload (or take pasted text) and detect whether it's a bill or a contract."""
    if file:
        ocr = _run(ocr_bill, await file.read(), _mime(file))
    elif text and text.strip():
        ocr = {"text": text, "method": "Pasted text", "confidence": 1.0, "pages": 1}
    else:
        raise HTTPException(400, "Upload a document or paste its text.")
    if len(ocr["text"].strip()) < 40:
        raise HTTPException(422, "Couldn't read any text. Try a sharper, well-lit photo.")
    return {"ocr": ocr, "kind": _run(classify, ocr["text"])}


@app.get("/api/samples/{kind}")
def sample(kind: str):
    if kind == "bill":
        return {"name": "sample_bill.jpg"}
    if kind == "contract":
        return {"text": (ROOT / "samples/sample_contract.txt").read_text(encoding="utf-8")}
    raise HTTPException(404)


# ------------------------------------------------------------------ bill agents
@app.post("/api/bill/extract")
async def bill_extract(ocr: str = Form(...), file: UploadFile | None = File(None), uid=Depends(user)):
    data, mime = (await file.read(), _mime(file)) if file else (None, None)
    return _run(bijli.extract_bill, json.loads(ocr), data, mime)


@app.post("/api/bill/verify")
def bill_verify(bill: dict = Body(...), uid=Depends(user)):
    return _run(bijli.verify_bill, bill)


@app.post("/api/bill/complaint")
def bill_complaint(payload: dict = Body(...), uid=Depends(user)):
    return _run(bijli.write_complaint, payload["bill"], payload["verification"])


# ------------------------------------------------------------------ contract agents
@app.post("/api/contract/clauses")
def contract_clauses(payload: dict = Body(...), uid=Depends(user)):
    return _run(legal.extract_clauses, text=payload["text"])


@app.post("/api/contract/risk")
def contract_risk(extracted: dict = Body(...), uid=Depends(user)):
    return _run(legal.analyse_risk, extracted)


@app.post("/api/contract/explain")
def contract_explain(payload: dict = Body(...), uid=Depends(user)):
    return _run(legal.explain, payload["extracted"], payload["risk"])


# ------------------------------------------------------------------ weather context (public data on Amazon S3, no key)
@app.get("/api/weather")
def bill_weather(disco: str, month: str, uid=Depends(user)):
    return {"weather": _run(weather.usual_high, disco, month)}
