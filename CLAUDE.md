# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MapMyCareer is a geo-spatial tech job discovery platform for India. It maps ~39,000 verified real job postings (39,228 in `web/public/data/jobs.json` at time of writing) from ATS boards (Greenhouse, Lever, Ashby) and remote-job APIs (Remotive, Jobicy, RemoteOK) to exact office campus coordinates across Indian tech corridors (Bengaluru, Gurugram, Noida, Hyderabad, Pune, Mumbai, Chennai). Production: https://mapmycareer.online, served from the OCI VM (`mapmycareer.service` behind Caddy) via `.github/workflows/deploy-oci.yml`. Production is not on Vercel; `web/vercel.json` only matters if the app is deployed on Vercel.

## Repository Structure

```
mapmycareer-ncr/
├── web/                    # Next.js 16 App Router frontend (main app)
│   ├── src/
│   │   ├── app/            # App Router pages + API routes
│   │   ├── components/     # React components (MapView, FilterBar, modals, etc.)
│   │   ├── lib/            # Core logic (atsAuditor, emailValidator, filterUtils, latexTemplates, corridors)
│   │   └── types/          # TypeScript interfaces (Job, FilterState)
│   └── public/data/        # Static jobs.json served to client (map-points.json is generated at build)
├── utils/                  # Python data pipeline scripts
│   ├── job_ingestion_engine.py   # Multi-source ingestion (Greenhouse/Lever/Ashby boards, Remotive/Jobicy APIs)
│   ├── free_feed_ingestor.py     # RemoteOK feed
│   ├── career_portal_scraper.py  # Direct career-portal scraping
│   ├── robots_check.py           # robots.txt gate used by scrapers
│   ├── keyword_matcher.py        # Skill/keyword extraction for job records
│   ├── job_liveness_validator.py # Prunes stale job listings
│   ├── geocoder.py               # Nominatim geocoding with SQLite cache + fallback hubs
│   ├── update_exact_locations.py # Exact office tower coordinates database
│   ├── build_sqlite.py           # Builds the SQLite DB the web app reads (needs python3)
│   └── verify_resume.py          # Resume verification helper
├── data/                   # Master job dataset (sample_jobs.json, ~47MB)
└── content/                # SEO strategy docs, LinkedIn post templates
```

## Development Commands

All commands run from the `web/` directory unless noted otherwise.

```bash
# From repo root
cd web

# Development
npm run dev          # Next.js dev server on http://localhost:3000

# Build & Production
npm run build        # build-map-points.mjs → ../utils/build_sqlite.py → next build (needs python3; writes web/data/jobs.db; TypeScript errors ignored in next.config.ts)
npm run start        # Start production server

# Linting & Typecheck
npm run lint         # ESLint (next/core-web-vitals + typescript configs)
npx tsc --noEmit     # TypeScript typecheck (run from web/)

# Testing
npm run test         # Vitest single run (happy-dom environment)
npm run test:watch   # Vitest in watch mode
npm run test:coverage # Vitest with coverage (needs a coverage provider such as @vitest/coverage-v8; not in devDependencies or package-lock.json)

# Running a single test file
npx vitest run src/lib/__tests__/emailValidator.test.ts

# Python data pipeline (from repo root, requires python 3.10+ with requests + geopy; CI installs exactly these)
python3 utils/job_ingestion_engine.py    # Ingest fresh jobs from ATS APIs
python3 utils/job_liveness_validator.py  # Validate and prune stale jobs

# Python tests (unittest-style, not pytest; from repo root)
python3 -m unittest discover -s utils -p 'test_*.py'
# Single Python test module, e.g.:
python3 -m unittest utils.test_robots_check
# Note: test_keyword_matcher fails to import on Python 3.9 (CI uses 3.10)
```

## Architecture

### Frontend (`web/`)
- **Next.js 16 App Router** with React 19. Read `web/node_modules/next/dist/docs/` before writing Next code (see `web/AGENTS.md`). `src/app/page.tsx` is a server component that renders the client component `HomeClient`. `HomeClient` fetches `/data/jobs.json` in the browser and renders a split-screen layout: scrollable job card list (left) + Leaflet map (right).
- **Filtering pipeline**: Client-side filtering using `filterUtils.ts` with `Fuse.js` fuzzy search. Filters include city, hub, experience level, workplace model, salary range, and skills. Results are lazily rendered (40-item increments on scroll).
- **CareerForge modals**: Utility modals in `src/components/`: ATS Resume Auditor (`AtsAuditModal`; PDF/DOCX/TXT/MD/TEX parsing in `resumeParser.ts` via `pdfjs-dist` and `mammoth`), ATS Bullet Optimizer, Resume Builder (LaTeX/Markdown/Text export via `latexTemplates.ts` and `markdownResumeRenderer.ts`), Resume Matcher, Recruiter Email Validator (RFC 5322 syntax + DNS/MX via `POST /api/verify-email`), Dev Profile Auditor, and Talent Alerts (`POST /api/talent-alerts`).
- **Dynamic corridor pages**: `src/app/jobs/[city]/[corridor]/page.tsx` is statically generated (`generateStaticParams`) from `TECH_CORRIDORS` config in `lib/corridors.ts`. Each corridor has structured FAQ schema (`faqSnippet`), metro lines, and salary ranges.
- **Server-side data access**: `lib/db.ts` reads the SQLite DB via `node:sqlite` from `data/jobs.db` or `web/data/jobs.db` (relative to the process cwd), falling back to `public/data/jobs.json`. `next.config.ts` reads job counts from `data/jobs.db` at build time into `NEXT_PUBLIC_JOB_TOTAL`, `NEXT_PUBLIC_COMPANY_TOTAL`, and `NEXT_PUBLIC_CYBER_CITY_JOBS` (consumed by `lib/jobStats.ts`).
- **Optional Vercel-platform integrations**: Edge Config (`lib/edgeConfig.ts`, `EDGE_CONFIG`) for feature flags/announcements, KV (`lib/kvCache.ts`, `KV_REST_API_URL`/`KV_REST_API_TOKEN`) for DNS MX cache and rate limiting with in-memory fallback when KV env vars are absent.
- **Analytics**: Umami script loaded from `https://analytics.pralabs.dev/script.js` in `src/app/layout.tsx`; custom events go through `src/lib/analytics.ts`.
- **Styling**: Tailwind CSS v4 with dark/light theme via `prefers-color-scheme` (`globals.css` media queries). Use `dark:` variant consistently.
- **Maps**: React-Leaflet. The main map (`MapViewInner.tsx`) uses OpenStreetMap tiles; corridor mini-maps (`CorridorLeafletMapInner.tsx`) use CartoDB tiles. Clustering is done with `supercluster` in a Web Worker (`src/workers/supercluster.worker.ts`, `src/hooks/useSuperclusterWorker.ts`). Map is always mounted (even when hidden on mobile) to pre-warm tile cache.

### Data Pipeline (`utils/`)
- **Ingestion engine** (`job_ingestion_engine.py`): Fetches Greenhouse, Lever, and Ashby boards in parallel (ThreadPoolExecutor), plus the Remotive and Jobicy APIs directly, and RemoteOK via `free_feed_ingestor.py`. Builds job records with city detection, experience level inference, and hub assignment. Deduplicates by `apply_url` and writes to `data/sample_jobs.json` and `web/public/data/jobs.json`. Existing Arbeitnow rows are dropped on merge; Arbeitnow is no longer fetched.
- **Location refinement** (`update_exact_locations.py`): Contains a large `EXACT_OFFICES` dictionary mapping `(City, Company)` tuples to verified office tower names and GPS coordinates. Applies deterministic micro-jitter to prevent overlapping map pins.
- **Geocoding** (`geocoder.py`): Nominatim via geopy (imported lazily) with a SQLite cache in `locations.db` (gitignored, written to the cwd).
- **Liveness validator** (`job_liveness_validator.py`): HTTP-checks existing job URLs in parallel using `ThreadPoolExecutor` and prunes dead/stale entries.
- **SQLite build** (`build_sqlite.py`): Reads `web/public/data/jobs.json` and atomically writes `web/data/jobs.db` (via a `.tmp` file).

### CI/CD (GitHub Actions)
- **ci.yml**: Runs on push/PR to main — ESLint, TypeScript typecheck, Vitest tests, Next.js production build (Node 22).
- **ingest.yml**: Scheduled every 12 hours + on merge to main — installs `requests geopy` (only geopy is imported, by `geocoder.py`), runs `utils/job_ingestion_engine.py`, commits `data/sample_jobs.json`, `web/public/data/jobs.json`, and `README.md` with the message `chore(data): auto-sync live verified jobs`.
- **deploy-oci.yml**: Runs on push to main (for `web/**`, `data/**`) and after a successful ingest run. Builds the standalone app in `web/` (`npm run build`, copies `web/data/jobs.db` into `.next/standalone/data` and `.next/standalone/web/data`), then rsyncs to the OCI VM (`/var/www/mapmycareer`) with `--delete` excluding `talent_alerts.db*` (exists only on the server), and restarts `mapmycareer.service`.
- CI ignores changes in `data/**`, `web/public/data/**`, and `README.md`.

## Key Patterns

- **Path alias**: `@/` maps to `src/` in both TypeScript and Vitest config.
- **Data flow**: Python ingestion → `data/sample_jobs.json` + `web/public/data/jobs.json` → `utils/build_sqlite.py` → `web/data/jobs.db` (read server-side by `lib/db.ts`; `public/data/jobs.json` is the fallback) → filtered in-browser on the client.
- **Python paths**: Pipeline scripts use repo-root-relative paths (`data/...`, `web/public/data/...`, `locations.db`), so run them from the repo root.
- **Corridor config**: All tech corridor metadata (coordinates, metro lines, salary ranges, FAQs) lives in `src/lib/corridors.ts` as a single source of truth.
- **API routes**: `POST /api/verify-email` — DNS MX lookup with KV caching and rate limiting. `POST /api/job-assistant` — LLM job assistant (LiteLLM via `LITELLM_BASE_URL`/`LITELLM_MODEL`/`LITELLM_API_KEY`, or `OPENAI_API_KEY`). `POST /api/talent-alerts` — job-alert signups stored in `talent_alerts.db`. `GET /api/og` — Dynamic OG image generation. `GET /api/stats` and `GET /api/jobs/map-points` — data endpoints. `GET /api/cron/health-check` — daily cron declared in `web/vercel.json` (guarded by `CRON_SECRET`; only runs if the app is on Vercel).
- **TypeScript config**: `tsconfig.json` targets ES2017 with bundler module resolution and `strict` mode. `next.config.ts` sets `typescript.ignoreBuildErrors: true`, so `npx tsc --noEmit` (run in CI) is the only type gate.
- **Docs drift**: `README.md` is partly stale (it describes a Vercel deployment and a 38,000+ job count). Trust this file, `web/package.json`, and the workflows.

## Agent Rules

### AGENTS.md – Token & Quota Optimization Guidelines

This repository operates under strict token and API quota constraints. All agent behavior must adhere to the following operational rules.

### 1. Zero-Fluff Communication
- **No Fillers:** Omit greetings, pleasantries, apologies, and conversational boilerplate (e.g., avoid "Sure, I can help with that!", "Here is the code you requested").
- **Direct Output:** Deliver code, commands, or answers directly without preambles.
- **No Unsolicited Explanations:** Do not explain basic programming concepts or narrate your inner monologue unless explicitly prompted.

### 2. Strict Context Management (Anti-Bloat)
- **No Folder Crawls:** Never run broad recursive directory listings, workspace scans, or unstructured searches. If paths are unknown or ambiguous, ask the user directly for specific file paths.
- **Targeted Reading:** Read only the explicit lines or files required for the immediate task. Never pull in speculative or peripheral reference files "just in case."

### 3. Surgical Execution & Diff Optimization
- **Surgical Edits Only:** When modifying existing code, update only the target lines, functions, or blocks. Never rewrite unchanged files or produce full-file replacements for minor diffs.
- **Plan Gate on Complex Tasks:** For multi-file changes or non-trivial refactors, provide a concise 3-4 bullet plan and await user confirmation before executing file writes or heavy tool calls.
- **Fail-Fast Rule (2-Strike Max):** If a command, test, or tool call fails twice consecutively, halt immediately, present the error trace, and request user direction. Do not enter automated retry loops.

### 4. Session Hygiene
- **Prompt Session Resets:** Upon completing a self-contained feature, bug fix, or refactor, remind the user to run `/clear` or start a new conversation to flush dead context.
