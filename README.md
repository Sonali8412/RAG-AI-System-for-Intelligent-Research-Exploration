# RAISE — AI Retrieval-Augmented Intelligent Research Exploration

RAISE is a full-stack AI research assistant that helps students and researchers discover authentic academic papers, understand long PDFs faster, and ask evidence-grounded questions with verifiable citations.

Built with a Retrieval-Augmented Generation (RAG) pipeline, RAISE retrieves information from real research sources and uploaded documents before generating answers—reducing hallucinations and making research workflows traceable.

## Why RAISE

Academic research is slow and fragmented: papers are scattered across platforms, PDFs are long, and AI tools often produce unverified summaries. RAISE addresses this by combining:

- **Authentic discovery** from academic sources (Semantic Scholar, OpenAlex, arXiv, Crossref)
- **Document-grounded AI** using retrieval over your uploaded papers
- **Evidence traceability** with page/section/chunk citations and abstention when evidence is insufficient
- **A single workspace** for search, reading, summarization, comparison, and notes

## Key Features

### Research Discovery
- Search academic papers across Semantic Scholar, OpenAlex, and arXiv.
- Verify paper metadata/DOIs via Crossref.
- View paper details (title, authors, abstract, year, venue, DOI, links).
- Save papers and organize them into custom collections.

### Document Ingestion & Processing
- Upload research PDFs for private, user-scoped analysis.
- Text extraction with PyMuPDF, section-aware chunking, and metadata preservation.
- OCR fallback for scanned/low-text pages (Tesseract via `pytesseract`).
- Embedding generation with Sentence Transformers and vector indexing in ChromaDB.
- Document status tracking (`uploaded` → `processing` → `processed`/`failed`).

### AI Summarization
- Gemini-powered structured summaries (problem, method, findings, limitations, etc.).
- Summary output grounded in extracted document content with citation references.

### Semantic Search & RAG Chat
- Semantic search over indexed document chunks.
- RAG-based research assistant that answers using retrieved evidence only.
- Citation-aware responses (document/page/section/chunk references).
- Safe abstention when the retrieved context does not support an answer.
- Persistent conversations with per-user ownership checks.

### Research Workspace
- Personal library for uploaded documents and saved papers.
- Custom collections and collection-paper management.
- Multi-paper comparison view (backend-backed).
- Dashboard and research insights pages for workflow navigation.

### Platform & Engineering
- Modular FastAPI backend + Next.js frontend architecture.
- JWT auth for local development; Supabase Auth/Storage support with safe local fallback.
- SQLite for local dev; PostgreSQL/Supabase Postgres compatible configuration.
- Curated RAG evaluation harness (deterministic metrics + optional RAGAS/DeepEval adapters).
- CI workflow (pytest, typecheck, lint, build) and deployment configs (Vercel + Render).

## How It Works (RAG Pipeline)

1. **Ingest**: User uploads a PDF (or saves a paper for reference).
2. **Extract**: Backend extracts text (and runs OCR when page text is too sparse).
3. **Chunk**: Text is cleaned, sectioned, and chunked with overlap.
4. **Embed & Index**: Chunks are embedded (`sentence-transformers/all-MiniLM-L6-v2`) and stored in ChromaDB with metadata.
5. **Retrieve**: User query is embedded; top relevant chunks are retrieved (user-scoped).
6. **Generate**: Gemini generates an answer/summary constrained to retrieved context.
7. **Cite**: Response includes traceable citations; the system abstains when evidence is missing.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 15, React 19, TypeScript, Tailwind CSS, shadcn/ui (Radix-style components), Lucide Icons |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy |
| Database | SQLite (local dev), PostgreSQL / Supabase Postgres |
| Auth | Local JWT auth, Supabase Auth (optional) |
| Storage | Local uploads, Supabase Storage (optional) |
| AI / RAG | Google Gemini, Sentence Transformers, ChromaDB |
| PDF / OCR | PyMuPDF, pytesseract, Pillow, Tesseract (system binary) |
| Academic APIs | Semantic Scholar, OpenAlex, arXiv, Crossref |
| Testing / Quality | Pytest, ESLint, TypeScript typecheck, Next.js build |
| Deployment | Vercel (frontend), Render (backend), GitHub Actions (CI) |

## Project Structure

```text
.
├── frontend/                     # Next.js app (UI, pages, services, context)
│   ├── src/
│   │   ├── app/                  # Routes: discover, library, assistant, compare, dashboard, papers, auth
│   │   ├── components/           # UI and shared components
│   │   ├── context/              # Auth/context providers
│   │   ├── hooks/                # Reusable hooks
│   │   ├── lib/                  # Client utilities
│   │   ├── services/             # API service layer
│   │   ├── styles/               # Global styles
│   │   └── types/                # TypeScript types
│   ├── .env.example
│   └── vercel.json
├── backend/                      # FastAPI app (API, RAG, integrations, models)
│   ├── app/
│   │   ├── api/routes/           # auth, papers, documents, chat, collections, conversations, health
│   │   ├── core/                 # Config/settings
│   │   ├── database/             # DB session/base
│   │   ├── integrations/         # External API clients
│   │   ├── models/               # SQLAlchemy models
│   │   ├── rag/                  # Retrieval/generation pipeline components
│   │   ├── schemas/              # Pydantic schemas
│   │   ├── services/             # Business logic (auth, RAG, search, storage, processing)
│   │   └── utils/                # Shared utilities
│   ├── evals/                    # RAG evaluation harness and sample dataset
│   ├── migrations/               # Migration assets
│   ├── tests/                    # Pytest test suite
│   ├── requirements.txt
│   └── .env.example
├── design-preferences/           # UI/UX reference screens and design system notes
├── .github/workflows/ci.yml      # CI pipeline
├── PRD.md                        # Product Requirements Document
├── implementation.md             # Implementation roadmap
└── render.yaml                   # Render deployment config
```

## Getting Started (Local Development)

### Prerequisites
- Python 3.11+ (recommended)
- Node.js 20+ and npm
- Git
- (Optional) Tesseract OCR binary (for scanned PDF OCR fallback)
- (Optional) Google Gemini API key (for summarization/chat generation)
- (Optional) Supabase project (for hosted auth/storage/postgres)

### 1. Clone the repository
```bash
git clone https://github.com/Sonali8412/RAG-AI-System-for-Intelligent-Research-Exploration.git
cd RAG-AI-System-for-Intelligent-Research-Exploration
```

### 2. Run the backend (FastAPI)
```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Backend URLs:
- API: `http://localhost:8000`
- Health check: `http://localhost:8000/api/health`
- OpenAPI docs (FastAPI): `http://localhost:8000/docs`

### 3. Run the frontend (Next.js)
```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Frontend URL:
- App: `http://localhost:3000`

## Configuration

The project uses environment variables for both services. Start from the examples:

- `backend/.env.example` → `backend/.env`
- `frontend/.env.example` → `frontend/.env.local`

### Important Backend Settings
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Database connection (defaults to local SQLite) |
| `AUTH_PROVIDER` | `auto`, local JWT mode, or `supabase` |
| `AUTH_JWT_SECRET` | JWT secret for local/backend auth (set a strong value in production) |
| `GEMINI_API_KEY` | Enables Gemini-powered summarization/chat |
| `GEMINI_MODEL` | Gemini model name (default: `gemini-2.5-flash`) |
| `SUPABASE_*` | Supabase Auth/Postgres/Storage configuration |
| `STORAGE_PROVIDER` | `auto`, local file storage, or `supabase` |
| `UPLOAD_DIRECTORY` | Local upload path (fallback/local mode) |
| `CHROMA_PERSIST_DIRECTORY` | ChromaDB persistence path |
| `EMBEDDING_MODEL_NAME` | Sentence Transformer embedding model |
| `OCR_ENABLED` / `TESSERACT_CMD` / `OCR_*` | OCR fallback configuration |

### Important Frontend Settings
| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend API base URL (default local: `http://localhost:8000`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (optional) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key (optional) |

> Note: Placeholder Supabase values are treated as unconfigured so local JWT + local storage fallback continues to work.

## API Overview

Base backend routes are mounted under `/api` (and selected top-level endpoints):

- `GET /api/health` — service health
- `/api/auth/*` — register/login/profile (local JWT or Supabase-backed mode)
- `/api/papers/*` — search, DOI verify, paper details, save/unsave, compare
- `/api/documents/*` — upload/list/status/delete/summarize documents
- `/api/search/semantic` — semantic chunk retrieval
- `/api/chat` — RAG chat with citations
- `/api/collections/*` — collections and collection-paper management
- `/api/conversations/*` — conversation history and management
- `/api/notes/*` — personal research notes CRUD

For the full contract, run the backend and open `http://localhost:8000/docs`.

## Verification

### Backend tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
```

### Frontend checks
```powershell
cd frontend
npm run -s typecheck
npm run -s lint
npm run -s build
```

## RAG Evaluation

RAISE includes a curated evaluation harness for RAG quality checks.

Run the deterministic evaluation:

```powershell
cd backend
.\.venv\Scripts\python.exe -m evals.evaluate_rag --dataset evals/sample_dataset.json --out evals/latest_report.json --with-optional
```

Notes:
- `evals/sample_dataset.json` is a format/example dataset; replace with manually verified domain data for meaningful results.
- Optional RAGAS/DeepEval adapters can be enabled after installing:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-eval.txt
```

- Use `--fail-on-target` in CI once your curated dataset meets target thresholds.

## Deployment

### Frontend (Vercel)
- Import the repo in Vercel (frontend project).
- Set:
  - `NEXT_PUBLIC_API_BASE_URL`
  - `NEXT_PUBLIC_SUPABASE_URL` (if using Supabase)
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (if using Supabase)

### Backend (Render)
- Deploy using `render.yaml`.
- Configure required secret/env values in the Render dashboard (do not commit secrets).
- Set `CORS_ORIGINS` to your deployed frontend URL.
- Render disk is configured for ChromaDB/local upload persistence; prefer Supabase Storage for production file durability.

## Security & Privacy Notes

- Never commit `.env` files or API keys.
- Uploaded documents are processed in a user-scoped flow; queries and conversations are protected by auth checks.
- The assistant is designed to answer from retrieved evidence and abstain when support is insufficient.
- For production, use strong `AUTH_JWT_SECRET`, HTTPS, and managed secrets.

## Project Status

The MVP foundation is implemented locally (discovery, ingestion, RAG chat, summaries, collections, comparison, auth modes, CI/deploy configs). Production readiness depends on configuring real environment credentials (Gemini/Supabase), OCR runtime availability, and deployment environment setup.

## Documentation

- [PRD.md](./PRD.md) — Product requirements and scope
- [implementation.md](./implementation.md) — Phased implementation roadmap
- [design-preferences/](./design-preferences/) — UI/UX references and design system notes

## License

No license file is currently included in this repository. Add a `LICENSE` file before distributing or open-sourcing the project.
