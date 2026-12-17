# Setu — Fog Journey Copilot

An AI travel-disruption copilot for winter fog season in North India, built as a unified **Next.js (TypeScript + Tailwind CSS)** full-stack application (pages + API Route Handlers).

**Repository:** [Khushi-2208/Setu](https://github.com/Khushi-2208/Setu)

## Problem & Target User
A traveller in North India (or a worried family member) with a train, flight, or bus booking during winter fog needs to know: *"My 9 PM train shows 6 hours late. Do I wait, rebook, or cancel?"*  
Setu combines live weather and fog risk, journey status, train/flight alternatives, fog-safe road routes, nearby restrooms/essentials, and cited official refund rules into one clear action and deadline.

## Architecture
- **Frontend (`src/app/**`, `src/components/**`):** Next.js App Router pages for the Copilot dashboard (`/`), Train & Flight Alternatives (`/alternatives`), Fog-Safe Routes (`/routes`), Nearby Services (`/nearby`), and Read-Only Family Share (`/share/[token]`).
- **Backend API (`src/app/api/**`):** Next.js Route Handlers serving `/api/health`, `/api/journeys`, `/api/journeys/[id]/advice`, `/api/chat`, `/api/fog-risk`, `/api/trains`, `/api/flights`, `/api/routes`, `/api/nearby`, `/api/rules/status`, `/api/rules/refresh`, `/api/reports`, `/api/share/[token]`, and `/api/cron/check`.
- **Server Modules (`src/server/**`):**
  - `agent/` — AI copilot prompts, tool orchestration, deterministic deadline calculations
  - `rag/` — Official rule ingestion (`scripts/ingest.ts`), vector retrieval, hash-based refresh
  - `tools/` — Open-Meteo fog risk, OSRM/TomTom routing, Overpass nearby places, train/flight adapters
  - `db/` — PostgreSQL / Supabase (`pgvector`) schema (`src/server/db/schema.sql`)
  - `jobs/` — 30-minute trip watcher & Telegram/email alert dispatcher
- **Mock Data (`data/mock/**`):** `trains.json` and `flights.json` for `SIMULATED` mode.

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `GOOGLE_GENERATIVE_AI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc. Keep `TRAIN_PROVIDER=mock` and `FLIGHT_PROVIDER=mock` for safe local testing.
3. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Team Task Division
See [`taskdivision.md`](./taskdivision.md) for the **8 independent parallel tracks**, file ownership boundaries, milestones, and Git branch workflow.

## Safety, Privacy & Simulated Data Notes
- Setu is an informational tool, **not** an emergency service (quick-dial links for **112** and Railway Helpline **139** are displayed in the top banner).
- Train and flight mock results are explicitly labelled `SIMULATED`; Setu never collects IRCTC passwords or payment details.
- Refund and TDR rules should always be verified against official IRCTC / Indian Railways / DGCA portals.
