# RAISE — AI Retrieval-Augmented Intelligent Research Exploration

Modular full-stack AI research application built according to [PRD.md](./PRD.md) and [implementation.md](./implementation.md).

## Project Structure

```text
Research Project/
├── frontend/                  # Next.js, React, TypeScript, Tailwind CSS, Shadcn UI
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   ├── components/ui/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   ├── styles/
│   │   └── types/
│   └── .env.example
├── backend/                   # Python, FastAPI, SQLAlchemy, Pytest
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── database/
│   │   ├── integrations/
│   │   ├── models/
│   │   ├── rag/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   ├── evals/
│   ├── migrations/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── design-preferences/        # Google Stitch UI/UX reference screens & design system
├── PRD.md                     # Product Requirements Document v1.0
└── implementation.md          # Technical Implementation Roadmap v1.0
```

## Current Implementation Status

Implemented locally:

- JWT authentication and SQLite development database with SQLAlchemy models.
- Academic paper search and DOI verification through Semantic Scholar, OpenAlex, arXiv, and Crossref integrations.
- PDF upload, PyMuPDF text extraction, sectioning, chunking, Sentence Transformers embeddings, and ChromaDB indexing.
- Gemini-backed document summaries with structured sections and citations.
- Semantic search and RAG chat with user-scoped retrieval, validated chunk IDs, page/section citations, and abstention when evidence is insufficient.
- Persistent AI conversations with user ownership checks.
- Saved papers, custom collections, collection paper listings, and backend-backed comparison.
- Frontend pages for discover, library, assistant, compare, dashboard, and paper details wired to the FastAPI services.

Also implemented:

- Placeholder-safe Supabase Auth (frontend REST) and Supabase Storage (backend service role) with local JWT/file fallback.
- OCR fallback for low-text PDF pages using PyMuPDF rendering and Tesseract via `pytesseract`.
- Curated RAG evaluation harness with deterministic metrics plus optional RAGAS/DeepEval adapters.
- Vercel frontend config, Render backend config, and GitHub Actions CI workflow.

Live deployment and real Supabase/OCR operation still require environment values, credentials, and the Tesseract binary on the host.

## Local Quickstart

### 1. Backend (FastAPI)

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

- Health endpoint: `GET http://localhost:8000/api/health`
- Run tests: `.\.venv\Scripts\python.exe -m pytest`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

- App URL: `http://localhost:3000`

## Verification

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```

```powershell
cd frontend
npm run -s typecheck
npm run -s lint
npm run -s build
```

## Supabase Mode

Local development continues to work with SQLite, backend JWT auth, and `./uploads`.

To enable Supabase Auth:

1. Set real `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `frontend/.env.local`.
2. Set real `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_JWT_SECRET` in `backend/.env`.
3. Set `AUTH_PROVIDER=supabase` and `STORAGE_PROVIDER=supabase`.

Placeholder values are ignored so the local fallback remains usable. Supabase Auth users are provisioned into the public `users` table on first verified `/api/auth/me` request. Supabase Storage files are referenced as `supabase://<bucket>/<object-key>` and are downloaded only when a document is processed.

## OCR

The OCR fallback runs when a PDF page contains fewer than `OCR_MIN_TEXT_CHARS` extracted characters. Install Tesseract on the host and either add it to `PATH` or set `TESSERACT_CMD` in `backend/.env`.

Set `OCR_ENABLED=false` to skip OCR entirely. If every page is empty and OCR fails, document processing fails with a clear error instead of indexing blank chunks.

## RAG Evaluation

Run the deterministic harness against a curated JSON dataset:

```powershell
cd backend
.\.venv\Scripts\python.exe -m evals.evaluate_rag --dataset evals/sample_dataset.json --out evals/latest_report.json --with-optional
```

`evals/sample_dataset.json` is only a format example. Replace it with manually verified questions, answers, contexts, ground truths, and chunk IDs. Optional adapters run when `requirements-eval.txt` dependencies are installed:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-eval.txt
```

Use `--fail-on-target` in CI once the curated dataset meets the roadmap targets.

## Deployment

- Frontend: import the repository into Vercel and set `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Backend: deploy with `render.yaml` on Render and set the sync-false environment values in the Render dashboard. Do not commit real secrets.
- CORS: set backend `CORS_ORIGINS` to the deployed frontend origin.
- Persistence: `render.yaml` mounts `raise-data` for ChromaDB and local upload fallback. Prefer Supabase Storage in production.
