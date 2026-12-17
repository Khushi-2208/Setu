# Setu — Team Task Division (`taskdivision.md`)

**Repository:** [Khushi-2208/Setu](https://github.com/Khushi-2208/Setu)  
**Architecture:** Unified Next.js App Router (TypeScript + Tailwind CSS) serving both the frontend pages and backend API Route Handlers (`src/app/api/**`), backed by server modules in `src/server/**`.

This document divides **Setu (Fog Journey Copilot)** into **8 independent, parallel tracks** so teammates can build, test, and merge PRs without stepping on each other's files.

---

## Ground Rules & Shared Contracts

Before starting any track, all teammates agree on these invariants:

1. **Shared types are the contract:** `src/types/setu.ts` and `src/lib/api.ts` define request/response shapes. If an API shape changes, update `src/types/setu.ts` in a small PR first.
2. **Never commit secrets:** Keep all API keys in `.env.local` (server-side only — **never** prefix secret keys with `NEXT_PUBLIC_`).
3. **Critical domain facts (checked 17 Dec 2026):**
   - **Trains:** IRCTC has no open public developer API. Keep `TRAIN_PROVIDER=mock` working with explicit `"SIMULATED"` labels; never ask for IRCTC passwords.
   - **Flights:** Amadeus Self-Service shut down on 17 July 2026. Use SerpApi, Duffel, or `FLIGHT_PROVIDER=mock` (clearly labelled as fares on offer, not free seat counts).
   - **Rules:** Train cancellation windows changed in April 2026 (72h / 24h / 8h) and DGCA airline refund rules changed on 26 March 2026. Load current official documents only.
   - **Emergencies:** Keep the visible **112 (Emergency)** and **139 (Railway Helpline)** banner; never present Setu as an emergency service.

---

## Independent Task Tracks

### Track 1: Frontend Core UI, Journey Dashboard & Family Share

- **Goal:** Build the main copilot screen (`/`), journey input form, copilot chat UI, Hindi language support, and read-only family live share page.
- **Owned Files:**
  - `src/app/page.tsx`
  - `src/app/share/[token]/page.tsx`
  - `src/components/EmergencyBanner.tsx`
  - `src/components/Navbar.tsx`
  - New UI components under `src/components/copilot/` & `src/components/journey/`
- **Integrates With:** `POST /api/journeys`, `GET /api/journeys/[id]/advice`, `POST /api/chat`, `GET /api/share/[token]`, `GET /api/rules/status`.
- **Done When:**
  - User can save a journey, ask a question in chat, and see Situation, Fog Outlook, Action (`wait`/`rebook`/`cancel`/`switch`), Deadline, Citations, `Rules last verified` badge, and While-You-Wait checklist on mobile and desktop.
  - Hindi toggle/responses render cleanly; `/share/[token]` works read-only.
- **Suggested Branch:** `feat/frontend-core-dashboard`

---

### Track 2: Frontend Maps, Alternatives & Nearby Services UI

- **Goal:** Build the interactive UI for train/flight comparisons, fog-safe road routes with Leaflet + OpenStreetMap, fog charts, crowd reporting, and nearby restrooms/services.
- **Owned Files:**
  - `src/app/alternatives/page.tsx`
  - `src/app/routes/page.tsx`
  - `src/app/nearby/page.tsx`
  - New map/chart components under `src/components/maps/` & `src/components/alternatives/`
- **Integrates With:** `GET /api/trains`, `GET /api/flights`, `GET /api/routes`, `GET /api/nearby`, `POST /api/reports`.
- **Done When:**
  - Alternatives table shows `source` (`SIMULATED` or live) and `fetched_at` timestamps, with direct IRCTC link-out.
  - Routes page renders Leaflet map with OSRM/TomTom routes, cost breakdown, and dense-fog travel warning.
  - Nearby page displays distance + `"Information may be incomplete — ask station staff"` notice; browser geolocation is requested only on user click.
- **Suggested Branch:** `feat/frontend-maps-alternatives`

---

### Track 3: Backend API Routing, Database & Crowd/Share Endpoints

- **Goal:** Wire up persistence with Supabase (or SQLite for local dev) for users, journeys, read-only family share tokens, and crowd reports.
- **Owned Files:**
  - `src/server/db/**` (`schema.sql`, database client/queries)
  - `src/app/api/journeys/route.ts`
  - `src/app/api/reports/route.ts`
  - `src/app/api/share/[token]/route.ts`
  - `src/app/api/health/route.ts`
- **Dependencies:** None to start (schema is ready in `src/server/db/schema.sql`).
- **Done When:**
  - `POST /api/journeys` persists a journey and returns an expiring random `share_token`.
  - `GET /api/share/[token]` returns read-only journey state and blocks expired links.
  - `POST /api/reports` stores station crowd reports; retrieval hides old or heavily downvoted reports.
- **Suggested Branch:** `feat/backend-db-routing`

---

### Track 4: RAG Knowledge Base & Scheduled Rule Refresher

- **Goal:** Ingest 10–15 official railway, DGCA, airline, and state bus refund/passenger-rights documents, index embeddings in pgvector, and detect rule changes daily.
- **Owned Files:**
  - `scripts/ingest.ts`
  - `src/server/rag/**` (`search.ts`, `sources.json`, chunking & embedding helpers)
  - `src/app/api/rules/status/route.ts`
  - `src/app/api/rules/refresh/route.ts`
- **Tech:** `unpdf` (PDFs), `cheerio` (HTML), Node `crypto` (SHA-256 hashing), Gemini/Titan embeddings, Supabase `pgvector`.
- **Done When:**
  - Chunking preserves headings (300–500 tokens) with metadata (`source_name`, `url`, `transport_mode`, `effective_date`, `last_verified`).
  - 10 sample rule questions (e.g., >3h train delay TDR, Apr 2026 72/24/8h cancellation, >6h flight delay) return accurate, cited chunks filtered by mode.
  - `POST /api/rules/refresh` hashes URLs, re-embeds only changed docs, logs `changelog`, and preserves old copies if a fetch fails.
- **Suggested Branch:** `feat/rag-pipeline`

---

### Track 5: Weather, Fog Risk Score, Fog-Safe Routing & Nearby Places

- **Goal:** Implement live Open-Meteo weather fetching, explainable fog risk scoring, OSRM/TomTom multi-route ranking, and Overpass API nearby essentials.
- **Owned Files:**
  - `src/server/tools/fog.ts`
  - `src/server/tools/routes.ts`
  - `src/app/api/fog-risk/route.ts`
  - `src/app/api/routes/route.ts`
  - `src/app/api/nearby/route.ts`
- **Tech:** Open-Meteo Forecast & Geocoding API (or Nominatim), OSRM / OpenRouteService / TomTom Traffic, Overpass API (`toilets`, `pharmacy`, `restaurant`, `taxi`).
- **Done When:**
  - `GET /api/fog-risk?place=...` returns real Open-Meteo visibility/temp/dew point/wind, `0..1` score, and human-readable reasons.
  - `GET /api/routes` samples visibility along route points at ETA, factors in traffic delay & crowd reports using `computeRouteCost`, and warns against travel in very dense fog.
  - `GET /api/nearby` returns sorted POIs with distances and the incomplete-coverage notice.
- **Suggested Branch:** `feat/weather-routing-nearby`

---

### Track 6: Train & Flight Availability Adapters + Caching

- **Goal:** Build reliable, cached availability adapters with clean fallback to labelled `SIMULATED` mock datasets.
- **Owned Files:**
  - `src/server/tools/trains.ts`
  - `src/server/tools/flights.ts`
  - `data/mock/trains.json`
  - `data/mock/flights.json`
  - `src/app/api/trains/route.ts`
  - `src/app/api/flights/route.ts`
- **Done When:**
  - Single-function adapter pattern (`TRAIN_PROVIDER`, `FLIGHT_PROVIDER`) supports `mock` mode out of the box plus at least one live/sandbox provider (e.g., SerpApi or Duffel for flights).
  - Route+date responses are cached in-memory or DB for several minutes to protect API quotas.
  - Every response includes `source` (`SIMULATED` vs provider name) and `fetched` ISO timestamp.
- **Suggested Branch:** `feat/availability-adapters`

---

### Track 7: AI Copilot Agent, Tool Calling & Deterministic Deadline Engine

- **Goal:** Connect Vercel AI SDK (`ai` + `@ai-sdk/google` or `@ai-sdk/amazon-bedrock`) with tool calling, context-only RAG grounding, and code-calculated deadlines.
- **Owned Files:**
  - `src/server/agent/**` (`copilot.ts`, tool definitions, deadline calculator)
  - `src/app/api/chat/route.ts`
  - `src/app/api/journeys/[id]/advice/route.ts`
- **Dependencies:** Can develop immediately against the stub interfaces in `src/server/tools/*` and `src/server/rag/search.ts`.
- **Done When:**
  - Agent calls tools (`get_fog_risk`, `search_trains`, `search_flights`, `plan_routes`, `find_nearby`, `search_rules`) before answering.
  - Deadlines (e.g., "file TDR before actual departure") are computed deterministically in TypeScript, never guessed by the LLM.
  - Answers refuse to invent seats/fares/refund promises, cite source + `last_verified` date, and reply in the user's language (English/Hindi).
- **Suggested Branch:** `feat/ai-copilot-agent`

---

### Track 8: Scheduled Trip Watcher, Telegram Alerts & Deployment

- **Goal:** Implement 30-minute journey monitoring, delta-only Telegram/email alerts, GitHub Actions cron triggers, and Vercel/AWS deployment.
- **Owned Files:**
  - `src/server/jobs/tripWatcher.ts`
  - `src/app/api/cron/check/route.ts`
  - `.github/workflows/**` (CI lint/typecheck + cron schedules for `/api/cron/check` and `/api/rules/refresh`)
- **Done When:**
  - Calling `POST /api/cron/check` with `x-cron-secret` checks active journeys and sends **one** Telegram Bot alert only when fog risk or delay state changes.
  - GitHub Actions runs `npm run typecheck`, `npm run lint`, and `npm run build` on PRs, plus scheduled cron triggers.
  - Public preview URL works in an incognito window; `README.md` documents architecture and simulated parts.
- **Suggested Branch:** `feat/alerts-cron-devops`

---

## Integration & Milestone Order

All 8 tracks can start **in parallel on Day 1** because stubs and mock files are already wired up:

| Milestone                 | Tracks Involved                    | Verification Goal                                                                                   |
| :------------------------ | :--------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **M1: Core Data & Tools** | Track 3, Track 4, Track 5, Track 6 | RAG answers 10 rule queries; fog risk, routes, nearby, mock trains/flights return real payloads     |
| **M2: Intelligence & UI** | Track 1, Track 2, Track 7          | Full journey flow works on mobile & desktop with cited recommendation & deadline                    |
| **M3: Automation & Demo** | Track 8 + All                      | Forced delay triggers Telegram alert; rule refresher updates changelog; deployed live link verified |

---

## Git Workflow for Teammates

```bash
git checkout main
git pull origin main
git checkout -b feat/<your-track-name>
# Work only in your track's owned files to avoid merge conflicts
npm run typecheck && npm run lint
git push -u origin feat/<your-track-name>
# Open a Pull Request into main on https://github.com/Khushi-2208/Setu
```
