# NyaySahayak (A Nyayflow Partner Initiative)

An instant, plain-language legal information and paperwork preparation web application (PWA) for everyday legal situations in India (traffic challans, police stops, and legal notices).

> **Legal Notice:** This platform provides legal information and document preparation tools. It is **not** a law firm and does **not** provide legal advice or representation.

---

## Architecture Overview

- **Frontend (React + Vite + TypeScript + Tailwind CSS + Zustand + PWA):**
  - Entry Screen (`/`): Urgency toggle ("Is this happening right now?"), 4 tappable MVP situation cards, greyed "Coming soon" cards, and bilingual Voice + Free-text intake (`/api/understand`).
  - Question Flow (`/flow/:module`): One question per screen, Back button preserving answers, deterministic skipping of extracted answers, immediate RED severity gate.
  - Result Screen (`/result`): Color + icon + text Severity Banner (`GREEN` / `AMBER` / `RED`), rights, "Do in 30 mins", "Do NOT do", deadlines (`.ics` calendar export + WhatsApp reminder), SSE-streamed plain-language AI explanation, verified/unverified rule flags, and document list.
  - Document Preview & PDF (`/documents/:id`): Live editable fields, `"What this document does"` / `"What you must still do"`, tier enforcement (`SELF-SERVE`, `ADVOCATE REVIEW RECOMMENDED`, `ADVOCATE REQUIRED`), and browser-side `pdf-lib` PDF generation (with mandatory disclaimer on every page) + `"Case brief for advocate"` PDF.
  - Notice Explainer (`/notice`): Upload photo/PDF or paste text for in-memory OCR + structured breakdown.
  - Free Legal Aid & Callback (`/help`), Something Else (`/something-else`), Privacy (`/privacy`), Terms (`/terms`).
- **Backend Options (FastAPI Python Service + Express/Vite Web Gateway):**
  - **FastAPI Backend (`/backend/`):** Production Python backend implementing `flow`, `rules`, `proctor`, `retrieval` (`pgvector`), `llm` (`google-genai`), `documents` (Jinja2 + ReportLab PDF), and `notice` services; Redis TTL session store (`/backend/app/services/session_store.py`); PostgreSQL + `pgvector` schema (`/backend/db/schema.sql`); and `docker-compose.yml`.
  - **Express + Vite Web Server (`/server.ts`):** Serves the React PWA on port `3000`. When `FASTAPI_BACKEND_URL` is set (e.g., `http://api:8000` in Docker Compose or `http://localhost:8000` locally), `/api/*` proxies transparently to FastAPI. When `FASTAPI_BACKEND_URL` is empty (such as inside this AI Studio preview sandbox), `server.ts` runs matching built-in TypeScript handlers for zero-config live preview.
  - Ephemeral TTL session store (45-min expiry, instant wipe via `"Delete everything"`).
  - Deterministic **Rules Engine** & **AI Proctor** (Checkpoints A, B, C) with Gemini 4 Hydrogen (`gemini-4-hydrogen`) and full non-AI deterministic fallbacks when `LLM_PROVIDER=none` or no API key is present.

---

## Setup & Environment Variables

### Option A: Single-Command Local / Sandbox (Node + Vite + Built-in API)

```bash
npm install
npm run dev       # Starts Express + Vite on http://localhost:3000
npm run build     # Builds production frontend into dist/
npm start         # Runs production server (node server.ts)
npm run lint      # TypeScript check (tsc --noEmit)
npx --yes tsx --test lib/rules-engine.test.ts lib/proctor.test.ts
```

### Option B: Full FastAPI + Redis + PostgreSQL (pgvector) Stack

```bash
# Run with Docker Compose (Postgres + pgvector, Redis, FastAPI :8000, Web :3000)
docker compose up --build

# Or run FastAPI directly in a Python 3.10+ virtualenv:
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Run FastAPI unit tests:
python3 -m unittest discover -s backend/tests -v
```

To route the web frontend through FastAPI locally, set `FASTAPI_BACKEND_URL="http://localhost:8000"` in `.env` before `npm run dev`.

Environment variables (see `.env.example`):
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser).
- `LLM_PROVIDER`: Set to `"gemini"` (default) or `"none"` to run completely without AI (buttons-only + deterministic fallbacks).
- `FASTAPI_BACKEND_URL`: Optional URL of the FastAPI backend (`http://localhost:8000` or `http://api:8000`).
- `ADVOCATE_HANDOFF_WEBHOOK`: Optional webhook URL to receive "Talk to a lawyer" callback requests.
- `VITE_SITE_NAME`: Configurable site name (defaults to `NyaySahayak`).

---

## How to Add a New Module

Adding a new legal situation requires **no core engine or UI changes**:
1. Add verified/unverified statutory provisions in `/content/rules/<topic>-rules.ts` and register them in `/content/rules/index.ts`.
2. Add document templates (if needed) in `/content/templates/index.ts`.
3. Create `/content/modules/<new-module>.ts` implementing `LegalModule` (questions, `severityRules`, `resultTemplates`, `deadlines`, `documents`, `papersChecklist`, `reviewedBy`, `lastReviewedDate`, `version`).
4. Add the exported module to `REGISTERED_MODULES` in `/content/modules/index.ts`.

---

## How Advocates Review & Update Content

- Every rule in `/content/rules/*.ts` carries `verified: boolean`, `sourceUrl`, and `lastChecked`. Items with `verified: false` automatically render a visible **"Not yet verified — pending advocate review"** badge in the UI and Case Brief PDF.
- Every module and template carries `reviewedBy`, `lastReviewedDate`, and `version`.
- Advocates review a module's rules, result guidance, and templates, flip `verified: true` for confirmed provisions/state windows, update `reviewedBy` and `lastReviewedDate`, bump `version`, and run `npx --yes tsx --test lib/rules-engine.test.ts lib/proctor.test.ts`.

---

## Items a Licensed Advocate Must Verify Before Public Launch

1. **State-wise Motor Vehicles Act Compounding Slabs:** Confirm exact state gazette compounding fines for MV Act §§ 177, 183, 185 across Delhi, Maharashtra, Karnataka, UP, Tamil Nadu, etc. (currently `verified: false`).
2. **e-Challan / Virtual Court 60-Day Window:** Confirm Central Motor Vehicles Rules Rule 167 and state-specific Virtual Court transfer timelines (`verified: false`).
3. **BNSS Section Mappings & Police Inquiry Thresholds:** Verify BNSS § 35(3) (formerly CrPC § 41A) and BNSS § 179 (witness attendance exemptions for age/gender) against latest state notifications (`verified: false`).
4. **NALSA / DLSA Income Thresholds:** Confirm state-wise Section 12 Legal Services Authorities Act eligibility criteria (`verified: false`).
5. **Stamp Paper & Notarisation Requirements:** Verify local court-fee stamp and non-judicial stamp paper rules on `authority-letter-vehicle`, `vehicle-release-request`, and `undertaking-traffic` per state.
6. **Privacy Policy & Terms of Use:** Replace `[Draft Policy / Terms — Pending Final Legal Counsel Review]` placeholders in `/src/components/PrivacyTermsScreen.tsx` to ensure full compliance with the Digital Personal Data Protection (DPDP) Act.
