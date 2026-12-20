# Setu

**Calm, clear decisions when delays, weather, or cancellations disrupt your journey across India.**

Setu is an all-in-one Next.js travel companion for railway, flight, and road passengers across India. Whether you're facing monsoon diversions, operational delays, festival-season cancellations, or North India's winter fog (a featured example use case in this build), travellers normally jump between half a dozen apps, outdated blog posts, and guesswork. Setu brings live weather and visibility scoring, train and flight alternatives, safer road corridors, nearby station essentials, official refund rules with citations, and expiring family share links into one clean screen.

- **Repository:** [Khushi-2208/Setu](https://github.com/Khushi-2208/Setu)
- **Live Deployment:** *Deploy via AWS Amplify using the included [`amplify.yml`](./amplify.yml) — add your public URL here once published.*

> **Problem & Solution:** Travel disruptions across India cause multi-hour delays, missed TDR/refund deadlines, uncertain waits at stations, and anxious family calls. Setu combines live weather/risk signals (e.g., winter fog visibility), transport status, alternative options, and retrieved official rule documents so passengers know **what to do next and by when**.

---

## Table of Contents

1. [Project Title & Introduction](#setu)
2. [Screenshots & Demo](#2-screenshots--demo)
3. [Key Features](#3-key-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Project Structure](#6-project-structure)
7. [Installation & Local Setup](#7-installation--local-setup)
8. [Environment Variables](#8-environment-variables)
9. [AWS Deployment](#9-aws-deployment)
10. [API Documentation](#10-api-documentation)
11. [Database Design](#11-database-design)
12. [Security & Performance](#12-security--performance)
13. [Future Enhancements](#13-future-enhancements)
14. [Contributors & Acknowledgements](#14-contributors--acknowledgements)
15. [License](#15-license)

---

## 2. Screenshots & Demo

Add your captured screenshots or GIFs under `public/images/` and link them below:

| View | Description | Preview |
| :--- | :--- | :--- |
| **Landing Page (`/`)** | Misty twilight hero, route planner card, feature overview, 3-step timeline, preview frame, and emergency footer. | `public/images/hero-indian-train-fog.jpg` |
| **Dashboard (`/dashboard`)** | Collapsible sidebar, live Open-Meteo weather metrics, fog-risk gauge, visibility chart, Leaflet route map, and quick actions. | *Add screenshot* |
| **Train & Flight Search** | Live RailRadar train intersection (`any station → any station`) and live SerpApi Google Flights fares (`any airport → any airport`). | *Add screenshot* |
| **Nearby Facilities** | OpenStreetMap Overpass lookup for restrooms, waiting rooms, pharmacies, food, and taxis with incomplete-coverage disclaimer. | *Add screenshot* |
| **AI Travel Assistant** | Chat grounded in Qdrant-indexed official Railway & DGCA refund PDFs with source citations and verification dates. | *Add screenshot* |

---

## 3. Key Features

- **User Authentication & Protected Dashboard:** Email/password signup, 6-digit email verification code flow (`ConfirmSignUp`), resend code, login, logout, and HTTP-only signed session cookies backed by **AWS Cognito**. Unauthenticated visits to `/dashboard` redirect to `/login`.
- **Dynamic Train & Flight Search:**
  - **Trains:** Live station-to-station intersection powered by **RailRadar** (`/v1/stations/{code}/trains`) with operating-day filtering and 10-minute caching. Always links out to official IRCTC for booking; never asks for IRCTC passwords.
  - **Flights:** Live fares on offer powered by **SerpApi (Google Flights)** (plus optional **Duffel** adapter and clearly labelled `SIMULATED` mock fallback).
- **Weather & Explainable Disruption Risk (Fog Example):** Real-time **Open-Meteo** visibility, temperature, dew point, and wind speed scored from `0` to `1` with plain-language reasons — demonstrating how Setu handles weather-driven disruptions such as winter fog.
- **Safer Road Route Planning:** Multi-route ranking via **OSRM** + **TomTom Traffic** + route-sampled fog risk + recent traveller crowd reports (`Cost = Time + Traffic + 60×MaxFog + 15×Reports`).
- **Nearby Travel Essentials:** Keyless **OpenStreetMap Overpass API** search for restrooms, waiting rooms, pharmacies, restaurants, and taxi stands around any station or GPS position (requested only on click).
- **AI Travel Rights Assistant (RAG):** Official Indian Railways and DGCA PDFs extracted, chunked, embedded with Gemini, and indexed in **Qdrant (AWS Cloud)**. Deadlines are computed deterministically in TypeScript (`src/server/agent/deadlines.ts`), never guessed by the LLM.
- **Alerts & Family Live Share:** Delta-only trip watcher sends **Telegram Bot** and **AWS SNS** notifications only when delay or fog risk changes. Expiring, read-only family share links live at `/share/[token]`.
- **Dark / Light Theme & Bilingual UI:** Persistent dark/light mode toggle and English / हिंदी language support across the app.
- **Emergency Visibility:** Persistent **112 (Emergency)** and **139 (Railway Helpline)** call links with a clear disclaimer that Setu is not an emergency service.

---

## 4. Technology Stack

| Category | Technologies Used |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Recharts, Leaflet + OpenStreetMap |
| **Backend** | Next.js Route Handlers (`src/app/api/**`), Node.js, Zod validation |
| **Database** | Supabase Postgres (with zero-setup local JSON fallback for dev); *AWS DynamoDB optional extension* |
| **Vector Store / Storage** | Qdrant Cloud (hosted on AWS) for RAG document chunks & metadata; *AWS S3 optional extension* |
| **AI & RAG** | Google Gemini (`@ai-sdk/google`, `gemini-embedding-001`), Vercel AI SDK, `unpdf`, `cheerio`, `mammoth`; *Amazon Bedrock optional extension* |
| **Authentication** | AWS Cognito (`SignUp`, `ConfirmSignUp`, `ResendConfirmationCode`, `InitiateAuth`) + HMAC-signed HTTP-only cookies |
| **Notifications** | AWS SNS (Node SigV4 signed publishing), Telegram Bot API |
| **Deployment & CI/CD** | AWS Amplify (`amplify.yml`), GitHub Actions CI & scheduled cron workflows (`.github/workflows/ci-and-cron.yml`) |
| **External Travel & Map APIs** | RailRadar (live trains), SerpApi Google Flights (live fares), Aviationstack (flight status), Open-Meteo (weather/fog), Nominatim (geocoding), OSRM & TomTom (routing/traffic), Overpass API (nearby POIs) |

---

## 5. System Architecture

```mermaid
flowchart TD
    User["Traveller Browser (Desktop / Mobile)"]
    UI["Next.js App Router UI (/, /login, /signup, /dashboard, /share/[token])"]
    API["Next.js API Route Handlers (/api/**)"]

    subgraph AWS["AWS Cloud Services"]
        Cognito["AWS Cognito (Auth & Email Verification)"]
        SNS["AWS SNS (Email / SMS Alerts)"]
        Qdrant["Qdrant Cloud on AWS (RAG Vector Store)"]
        Amplify["AWS Amplify (SSR Hosting)"]
    end

    subgraph Data["Persistence & AI"]
        Supabase["Supabase Postgres (Journeys, Share Tokens, Crowd Reports)"]
        Gemini["Google Gemini (Agent + Embeddings)"]
    end

    subgraph External["Live Travel, Weather & Map APIs"]
        Rail["RailRadar (Trains)"]
        Flights["SerpApi / Duffel / Aviationstack (Flights)"]
        Weather["Open-Meteo (Weather & Visibility)"]
        Maps["OSRM + TomTom + Overpass API (Routes & POIs)"]
        TG["Telegram Bot API"]
    end

    User --> UI
    UI --> API
    API --> Cognito
    API --> Supabase
    API --> Gemini
    API --> Qdrant
    API --> Rail
    API --> Flights
    API --> Weather
    API --> Maps
    API --> SNS
    API --> TG
```

- **Auth flow:** Browser submits `/api/auth/signup` or `/api/auth/login` → server calls AWS Cognito directly over TLS → server signs an HTTP-only cookie (`setu_session`) → `/dashboard` validates the cookie server-side and redirects unauthenticated visitors to `/login`.
- **AI/RAG flow:** `/api/chat` invokes the tool-calling agent → queries Qdrant for mode-filtered official rule chunks, Open-Meteo for fog risk, RailRadar/SerpApi for alternatives, and TypeScript `calculateDeadlines()` for exact refund cutoffs.
- **Background jobs:** `.github/workflows/ci-and-cron.yml` triggers `POST /api/cron/check` every 30 minutes and `POST /api/rules/refresh` daily using `x-cron-secret`.

---

## 6. Project Structure

```text
Setu/
├── .github/
│   └── workflows/
│       └── ci-and-cron.yml          # CI checks + 30-min trip watcher + daily rule refresh
├── data/
│   ├── mock/                        # Clearly labelled SIMULATED fallback JSON
│   │   ├── flights.json
│   │   └── trains.json
│   ├── rules/                       # Official Railway & DGCA refund PDFs
│   └── rules-sample/                # Sample markdown rules for tests
├── public/
│   └── images/                      # Hero image & SVG illustrations
├── scripts/
│   ├── ingest.ts                    # Ingest official rule documents into Qdrant
│   ├── setup-qdrant.ts              # Create Qdrant collection
│   ├── setup-qdrant-indexes.ts      # Add payload indexes for mode filtering
│   ├── check-qdrant-docs.ts         # Inspect indexed documents
│   ├── test-qdrant.ts               # Verify Qdrant connection
│   ├── test-rag-search.ts           # Test RAG rule retrieval
│   └── test-live-status.ts          # Test live status providers
├── src/
│   ├── app/
│   │   ├── layout.tsx               # Root layout + ThemeProvider + AppShell
│   │   ├── globals.css              # Design tokens, dark/light theme & animations
│   │   ├── page.tsx                 # Landing page (/)
│   │   ├── login/page.tsx           # AWS Cognito login
│   │   ├── signup/page.tsx          # AWS Cognito signup + email code confirmation
│   │   ├── dashboard/page.tsx       # Protected command centre (/dashboard)
│   │   ├── alternatives/page.tsx    # Train & flight comparison page
│   │   ├── routes/page.tsx          # Fog-safe road route planner & crowd reports
│   │   ├── nearby/page.tsx          # Nearby restrooms & station services
│   │   ├── share/[token]/page.tsx   # Read-only expiring family share view
│   │   └── api/
│   │       ├── auth/{login,signup,confirm,me}/route.ts
│   │       ├── aws/status/route.ts
│   │       ├── chat/route.ts
│   │       ├── cron/check/route.ts
│   │       ├── flights/route.ts
│   │       ├── fog-risk/route.ts
│   │       ├── health/route.ts
│   │       ├── journeys/route.ts
│   │       ├── journeys/[id]/advice/route.ts
│   │       ├── nearby/route.ts
│   │       ├── reports/route.ts
│   │       ├── routes/route.ts
│   │       ├── rules/{refresh,status}/route.ts
│   │       ├── share/[token]/route.ts
│   │       └── trains/route.ts
│   ├── components/
│   │   ├── AppShell.tsx             # Full-bleed vs shared chrome switcher
│   │   ├── BrandLogo.tsx            # Minimal railway track + mist SVG logo
│   │   ├── EmergencyBanner.tsx      # 112 / 139 helpline banner
│   │   ├── Navbar.tsx               # Shared navbar with auth, theme & language
│   │   ├── ThemeProvider.tsx        # Dark/light mode context + toggle button
│   │   ├── auth/AuthForm.tsx        # Login, signup & verification code UI
│   │   ├── copilot/CopilotChat.tsx
│   │   ├── dashboard/
│   │   │   ├── CommandCenterDashboard.tsx
│   │   │   ├── FogRouteMap.tsx      # Keyless OpenStreetMap Leaflet map
│   │   │   └── VisibilityChart.tsx  # Animated fog gauge + Recharts visibility area chart
│   │   ├── journey/                 # Journey form, advice cards, i18n, family share
│   │   └── landing/
│   │       └── FogLandingPage.tsx   # Full-width animated landing page
│   ├── server/
│   │   ├── agent/                   # Copilot orchestrator, tools, prompts, deadlines
│   │   ├── aws/                     # Cognito client, SNS SigV4 publisher, config
│   │   ├── db/                      # Supabase client, queries, schema.sql
│   │   ├── jobs/tripWatcher.ts      # Delta-only Telegram + AWS SNS trip watcher
│   │   ├── live-data/               # RailRadar, Aviationstack, caching helpers
│   │   ├── rag/                     # Extractors (PDF/DOCX/HTML), chunker, embeddings, store
│   │   └── tools/                   # fog.ts, routes.ts, trains.ts, flights.ts
│   ├── lib/api.ts
│   └── types/setu.ts                # Shared TypeScript API contracts
├── amplify.yml                      # AWS Amplify SSR build config
├── .env.example                     # Safe environment variable template
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 7. Installation & Local Setup

### Prerequisites
- Node.js `20.x` – `22.x`
- npm `10+`
- Accounts/keys for optional live features (AWS Cognito, Gemini, Qdrant, RailRadar, SerpApi, Supabase, Telegram)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/Khushi-2208/Setu.git
cd Setu

# 2. Install dependencies
npm install

# 3. Copy the environment template and fill in your keys
cp .env.example .env.local

# 4. Run Supabase schema (optional — skip if using local fallback DB)
# Execute src/server/db/schema.sql inside Supabase Dashboard -> SQL Editor

# 5. Start the development server
npm run dev
```

Open `http://localhost:3000`.

### Useful Scripts

```bash
npm run typecheck   # TypeScript check without emitting files
npm run lint        # ESLint check
npm run build       # Production Next.js build
npm run start       # Run production server locally
```

---

## 8. Environment Variables

See [`.env.example`](./.env.example) for the complete template. **Never commit `.env` or `.env.local` and never prefix secrets with `NEXT_PUBLIC_`.**

| Variable | Purpose |
| :--- | :--- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API key for AI Copilot & embeddings |
| `GEMINI_MODEL` | LLM model name (default: `gemini-2.5-flash`) |
| `GEMINI_EMBEDDING_MODEL` | Embedding model (default: `gemini-embedding-001`) |
| `QDRANT_URL`, `QDRANT_API_KEY`, `QDRANT_COLLECTION` | Qdrant Cloud vector store for RAG rules |
| `TRAIN_PROVIDER`, `RAIL_API_KEY`, `RAIL_API_BASE_URL` | Live train schedules & status via RailRadar |
| `FLIGHT_PROVIDER`, `SERPAPI_KEY`, `DUFFEL_API_KEY` | Live flight fares (or `mock`) |
| `AVIATIONSTACK_API_KEY`, `FLIGHT_STATUS_PROVIDER` | Flight running status & delays |
| `TOMTOM_API_KEY`, `ORS_API_KEY`, `OSRM_BASE_URL`, `OVERPASS_API_URL` | Road traffic & POI overrides |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Supabase Postgres persistence |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_DEFAULT_CHAT_ID` | Telegram trip-watcher alerts |
| `CRON_SECRET` | Secret header protecting `/api/cron/check` & `/api/rules/refresh` |
| `AUTH_SESSION_SECRET` | Signs HTTP-only auth session cookie |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | AWS credentials for SNS (and optional AWS extensions) |
| `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID`, `AWS_COGNITO_CLIENT_SECRET` | AWS Cognito authentication |
| `AWS_SNS_TOPIC_ARN` | AWS SNS topic for email/SMS alerts |
| `AWS_S3_BUCKET`, `AWS_DYNAMODB_TABLE`, `AWS_BEDROCK_MODEL_ID` | Optional future AWS extensions |

---

## 9. AWS Deployment

1. **AWS Cognito (Mumbai `ap-south-1`):**
   - Create a User Pool with Email sign-in.
   - Create an App Client and enable **`ALLOW_USER_PASSWORD_AUTH`** under **Authentication flows**.
   - Copy `AWS_COGNITO_USER_POOL_ID`, `AWS_COGNITO_CLIENT_ID`, and (if confidential client) `AWS_COGNITO_CLIENT_SECRET`.
2. **AWS SNS:**
   - Create a Standard Topic, subscribe your email/SMS endpoint, confirm the subscription, and copy `AWS_SNS_TOPIC_ARN`.
3. **IAM User (Least Privilege):**
   - Attach only required policies (e.g., `AmazonSNSFullAccess` or a scoped `sns:Publish` policy on the topic ARN). Never use root account keys.
4. **AWS Amplify Hosting:**
   - Connect the GitHub repository in **AWS Amplify**.
   - Amplify automatically detects [`amplify.yml`](./amplify.yml) for Next.js SSR builds.
   - Add all environment variables from `.env.example` under **App settings → Environment variables**.
5. **Scheduled Cron (GitHub Actions):**
   - Add `SETU_BASE_URL` (your Amplify URL) and `CRON_SECRET` in **GitHub → Settings → Secrets and variables → Actions** to run trip checks every 30 minutes and daily rule refreshes.

---

## 10. API Documentation

| Method | Endpoint | Purpose | Auth |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Register user via AWS Cognito | Public |
| `POST` / `PUT` | `/api/auth/confirm` | Confirm 6-digit email code / resend code | Public |
| `POST` | `/api/auth/login` | Sign in via AWS Cognito & set HTTP-only cookie | Public |
| `GET` / `DELETE` | `/api/auth/me` | Read active session / logout | Cookie |
| `GET` | `/api/health` | Service & Supabase DB health check | Public |
| `GET` | `/api/aws/status` | Shows configured AWS services (no secrets leaked) | Public |
| `GET` | `/api/fog-risk?place=...` | Live Open-Meteo weather & `0–1` fog score | Public |
| `GET` | `/api/trains?from=...&to=...&date=...&class=...` | RailRadar live train search (fallback: `SIMULATED`) | Public |
| `GET` | `/api/flights?from=...&to=...&date=...` | SerpApi/Duffel live flight fares (fallback: `SIMULATED`) | Public |
| `GET` | `/api/routes?from=...&to=...` | Fog-scored & traffic-aware road route ranking | Public |
| `GET` | `/api/nearby?place=...&type=...` | Nearby restrooms, food, pharmacy, waiting rooms, taxi | Public |
| `GET` / `POST` / `PATCH` | `/api/reports` | Fetch, submit & vote on station/corridor crowd reports | Public |
| `GET` / `POST` | `/api/journeys` | List / save journeys with expiring share tokens | Public |
| `GET` | `/api/journeys/[id]/advice` | Structured recommendation, fog outlook & citations | Public |
| `GET` | `/api/share/[token]` | Read-only family share view (blocks expired tokens) | Token |
| `POST` | `/api/chat` | Tool-calling AI Copilot chat with RAG citations | Public |
| `GET` | `/api/rules/status` | Indexed rule documents & verification dates | Public |
| `POST` | `/api/rules/refresh` | Re-hash & re-embed changed official rule documents | `x-cron-secret` |
| `POST` | `/api/cron/check` | Run delta-only Telegram + AWS SNS trip watcher | `x-cron-secret` |

---

## 11. Database Design

Defined in [`src/server/db/schema.sql`](./src/server/db/schema.sql):

| Table | Key Attributes | Purpose |
| :--- | :--- | :--- |
| `users` | `id`, `name`, `language`, `telegram_id`, `family_contact` | User profile & alert channel settings |
| `journeys` | `id`, `user_id`, `mode`, `number`, `origin`, `destination`, `depart_time`, `status`, `delay_minutes`, `share_token`, `share_expires_at` | Saved journeys & expiring family share tokens |
| `documents` | `id`, `source_name`, `url`, `hash`, `last_verified`, `version` | Official rule document metadata & SHA-256 hash |
| `chunks` | `id`, `document_id`, `text`, `embedding`, `mode`, `section` | Indexed rule text chunks (also hosted in Qdrant) |
| `changelog` | `id`, `document_id`, `changed_at`, `summary`, `reviewed` | Audit log when official rule documents change |
| `crowd_reports` | `id`, `station`, `text`, `created_at`, `votes` | Traveller crowd/closure reports (hides old/downvoted) |
| `alerts` | `id`, `journey_id`, `type`, `sent_at`, `channel` | Tracks sent delta notifications to avoid duplicates |

---

## 12. Security & Performance

- **Server-side secrets only:** All API keys live in server runtime variables; none use `NEXT_PUBLIC_`.
- **Signed sessions:** HTTP-only, `SameSite=Lax` HMAC-SHA256 cookies; `secure` flag enabled automatically on HTTPS.
- **Input validation:** Every API endpoint validates request bodies and query parameters with **Zod**.
- **IAM least privilege:** Grant only the specific AWS actions needed (e.g., `sns:Publish` on the alert topic ARN).
- **Honest data labelling:** Simulated datasets and demo metrics are visibly tagged `SIMULATED` / `DEMO`. Never stores IRCTC passwords or payment details.
- **Caching & quotas:** In-memory TTL caches protect RailRadar (10 min), SerpApi (10 min), and Overpass API (10 min fresh / 6 hr stale fallback) rate limits.
- **Accessibility & motion:** Respects `prefers-reduced-motion`, includes clear dark/light contrast, keyboard-accessible controls, and mobile slide-out navigation.

---

## 13. Future Enhancements

- Full AWS DynamoDB persistence adapter alongside Supabase.
- AWS S3 archival for raw scraped policy PDFs and changelogs.
- Optional Amazon Bedrock (`@ai-sdk/amazon-bedrock`) LLM & Titan embeddings switch.
- Regional language voice support (Bhojpuri / Maithili) via Bhashini or IndicTrans2.
- Web Push browser notifications for live delay deltas.

---

## 14. Contributors & Acknowledgements

Built by **Team Cache Me Outside**:
- Frontend Landing Page, Dashboard UI, Dark/Light Theme & Maps
- Backend APIs, Database Schema, Crowd Reports & Family Share
- Weather, Fog Risk Scoring, Routing & Nearby Services
- Live RailRadar & SerpApi Adapters + Caching
- RAG Pipeline, Qdrant Vector Indexing & AI Copilot Agent
- AWS Cognito Auth, AWS SNS Alerts & CI/CD Workflows

**External Data & Services:**
- Indian Railways / IRCTC & DGCA official rule circulars
- Open-Meteo, OpenStreetMap, Nominatim, OSRM, Overpass API, TomTom Traffic
- RailRadar, SerpApi, Aviationstack, Qdrant, Supabase, Google Gemini, Telegram Bot API, AWS

---

## 15. License

This project is licensed under the **MIT License**.

---

<p align="center"><strong>Made with love by Cache Me Outside</strong></p>
