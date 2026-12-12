# 🛡️ Pasbaan · پاسبان
**Your AI guardian against unfair electricity bills and one-sided contracts.**

Visitors enter through an animated Jaipur doorway (the Darwaza gate) onto a SaaS landing page, with one **Scan a document** workspace below it. Upload anything: Pasbaan detects whether it's an electricity bill or a contract and runs the right agents. Google sign-in (Firebase) keeps a private history of every scan. The first 5 scans are free, then Pro is Rs 299/month.

| Tool | Agent 1 | Agent 2 | Agent 3 |
|---|---|---|---|
| ⚡ **Electricity bill** | **OCR + extraction**: RapidOCR reads photos and scans, PyMuPDF reads digital PDFs, then Gemini structures the text into JSON | **Verification**: deterministic rule engine (units math, billing days, protected-slab loss, LPS, 7-day delivery, removed fees, totals) + LLM cross-check against the NEPRA knowledge base | **Complaint**: formal email to the DISCO/NEPRA + Roman Urdu and Urdu summary |
| ⚖️ **Contract** | **Clause extraction** | **Risk analysis (RAG)**: BM25 retrieves relevant Pakistani law per clause (Contract Act 1872 s.23/27/28/73/74, Standing Orders, rent laws…) | **Explainer**: English, Urdu and Roman Urdu, fairer wording, questions for a lawyer |

## 100% free stack
| Layer | Tool |
|---|---|
| Dashboard | Next.js 16 + TypeScript + Tailwind v4, Darwaza preloader gate |
| API | FastAPI: one endpoint per agent step, so the UI shows real progress |
| OCR | RapidOCR (ONNX, offline, pip-only) + PyMuPDF |
| LLM | Google Gemini free tier (`gemini-flash-lite-latest`, about 10 s per tool; set `GEMINI_MODEL=gemini-flash-latest` for the bigger model) |
| RAG | Pure-Python BM25 over `knowledge/*.md`, no vector DB |
| Weather context | Amazon S3 open data (NOAA GHCN): the usual temperature for the bill's month and city. Public bucket, no AWS account or key |
| Accounts | Firebase (free Spark plan): Google sign-in + Firestore scan history, quota enforced by `firestore.rules` |
| Hosting | Vercel: site and API in one project |

## Run locally
1. Get a free key at https://aistudio.google.com/apikey and put it in `pasbaan/backend/.env`:
   ```
   GEMINI_API_KEY=your-key
   ```
2. Start the API (from `pasbaan/backend/`):
   ```powershell
   pip install -r requirements.txt
   ```
   ```powershell
   uvicorn api:app --port 8000
   ```
3. Start the dashboard (from `pasbaan/web/`, in a second terminal):
   ```powershell
   npm install
   ```
   ```powershell
   npm run dev
   ```
4. Open http://localhost:3000, scroll through the doors, and use **Scan a document**. You can also click **Try a sample bill** or **Try a sample contract**. Samples aren't saved and don't use up free scans.

## Turn on Google sign-in (Firebase, about 5 minutes, free)
Without Firebase the app runs in **demo mode**: a fake sign-in, with history saved in the browser.
1. https://console.firebase.google.com → **Add project** (Analytics optional).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable**, pick a support email, Save.
3. **Build → Firestore Database → Create database** (production mode, pick a region near Pakistan, e.g. `asia-south1`).
4. **Firestore → Rules**: paste the contents of `firestore.rules`, then **Publish**.
5. **Project settings (⚙) → General → Your apps → Web (</>)**: register an app and copy the config values into `web/.env.local` (template: `web/.env.local.example`).
6. Optional: add `FIREBASE_PROJECT_ID=your-project` to `pasbaan/backend/.env` so the API rejects requests without a signed-in user.
7. Restart `npm run dev`. When you deploy, add your Vercel domain under **Authentication → Settings → Authorized domains**.

**Payments:** the upgrade flow is a beta checkout that switches the plan without charging. To charge for real, connect JazzCash, Easypaisa or Stripe, and have the payment webhook set `plan` with the Firebase Admin SDK. Then remove the `planSource == 'demo'` branch from `firestore.rules`.

## Deploy on Vercel
One project hosts both parts: `vercel.json` declares the site (`web/`) and the API (`backend/`) as Vercel Services, and sends `/api/*` to the API.
1. https://vercel.com/new → import this repo. Keep **Root Directory** at the repository root and the **Services** preset.
2. Add the environment variables: `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`. Leave `NEXT_PUBLIC_API_URL` unset.
3. Deploy, then add the `*.vercel.app` domain in Firebase → **Authentication → Settings → Authorized domains**.

`backend/pyproject.toml` and `uv.lock` are what Vercel installs; `requirements.txt` is for running locally. After changing a dependency, run `uv lock` in `backend/` and keep the bundle under 500 MB.

## Project layout
```
backend/api.py                        FastAPI: /api/scan/read (OCR + detect), /api/bill/*, /api/contract/*
backend/core/ocr.py                   OCR: RapidOCR + PyMuPDF, layout-preserving lines
backend/core/llm.py                   Gemini wrapper (text + PDF/image, JSON mode)
backend/core/rag.py                   BM25 retriever over knowledge/*.md
backend/core/bijli.py                 Bill agents + rule engine + offline fallback
backend/core/legal.py                 Contract agents
backend/knowledge/*.md                NEPRA rules and Pakistani contract law
backend/samples/                      Sample bill (JSON + photo with planted errors), unfair employment contract
web/components/DarwazaPreloader.tsx   Entrance gate
web/components/Site.tsx               Landing page: nav, hero, how it works, features, pricing, FAQ, upgrade modal
web/components/Scanner.tsx            Scan workspace: upload, live agent pipeline, history sidebar, usage
web/components/Reports.tsx            Bill and contract reports
web/lib/account.tsx                   Google sign-in, plan, quota and history (Firebase or local demo)
web/lib/api.ts                        Typed API client (sends the Firebase ID token)
firestore.rules                       Per-user data + 5 free scans, enforced server-side
backend/core/classify.py              Bill vs contract detection
```

## 3-minute pitch script
1. **Open:** the doorway draws itself, fills with colour and opens: "Aap Ka Pasbaan".
2. **Problem:** millions of Pakistanis overpay because of late meter readings that cost them protected status, surcharges and removed fees. They also sign one-sided rent and job contracts they can't read.
3. **Bill demo:** sign in with Google and upload the bill photo. The agent pipeline lights up step by step and finds 8 issues and about Rs 1,282 possible overcharge, then drafts the complaint email and a Roman Urdu summary.
4. **Contract demo:** drop the job contract into the same box. Pasbaan detects it's a contract and scores 95/100 risk. It flags the non-compete under s.27, the resignation penalty under s.74 and the "no court" clause under s.28, all explained in Urdu.
5. **Tech:** six agents, a hybrid rule engine plus LLM verifier (no invented arithmetic), RAG that cites the law for each flag, all on free tools.

> ⚠️ Before the demo, check `backend/knowledge/nepra_rules.md` against the latest NEPRA notifications. Pasbaan gives general information, not legal advice.
