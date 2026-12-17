import Link from "next/link";
import { Clock, FileCheck2, MapPin, MessageSquare, ShieldAlert, Train } from "lucide-react";

const featureCards = [
  {
    title: "1. Journey & Fog Outlook",
    description:
      "Track train, flight, or bus delays alongside explainable Open-Meteo fog risk scores for origin, route, and destination.",
    icon: Clock,
    href: "/",
    ownerHint: "Track 1 (Frontend Core) + Track 5 (Weather & Fog)",
  },
  {
    title: "2. Rule Search (RAG) & Deadlines",
    description:
      "Cited IRCTC (Apr 2026) and DGCA (Mar 2026) refund/TDR windows with deterministic deadlines and a Rules last verified badge.",
    icon: FileCheck2,
    href: "/",
    ownerHint: "Track 4 (RAG Pipeline) + Track 7 (Agent & Deadlines)",
  },
  {
    title: "3. Train & Flight Alternatives",
    description:
      "Compare seat/waitlist availability and flight fares on offer with explicit SIMULATED labels when mock mode is active.",
    icon: Train,
    href: "/alternatives",
    ownerHint: "Track 2 (Maps/UI) + Track 6 (Train & Flight Adapters)",
  },
  {
    title: "4. Fog-Safe & Less Crowded Routes",
    description:
      "Ranked road alternatives combining OSRM/TomTom routes, visibility forecasts, traffic delays, and traveller crowd reports.",
    icon: MapPin,
    href: "/routes",
    ownerHint: "Track 2 (Maps UI) + Track 5 (Routing & Places)",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-800">
              <ShieldAlert className="h-3.5 w-3.5" />
              Rules last verified: Pending RAG ingest (check official sources)
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My 9 PM train shows 6 hours late. Do I wait, rebook, or cancel?
            </h1>
            <p className="text-sm text-slate-600 sm:text-base">
              Setu combines live visibility &amp; fog risk, journey status, train/flight alternatives,
              and official Indian Railways / DGCA refund rules into one clear action and deadline.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs text-slate-500">
            <Link
              href="/share/demo-token"
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-medium text-slate-700 hover:bg-slate-100"
            >
              Preview Family Share Link →
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
            <h2 className="text-sm font-semibold text-slate-900">Journey Watcher Form (Scaffold)</h2>
            <p className="mt-1 text-xs text-slate-600">
              Submits to <code className="rounded bg-slate-200 px-1">POST /api/journeys</code> with
              mode (Train / Flight / Bus), train/flight number, origin, destination, departure time,
              and Telegram / family alert settings.
            </p>
          </div>
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
              <MessageSquare className="h-4 w-4 text-sky-600" />
              Copilot Chat &amp; Recommendation (Scaffold)
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Calls <code className="rounded bg-slate-200 px-1">POST /api/chat</code> and{" "}
              <code className="rounded bg-slate-200 px-1">GET /api/journeys/[id]/advice</code> for
              Situation, Outlook, Action, Deadline, Citations, and Checklist.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {featureCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-300"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-5 w-5 text-sky-600" />
                <h3 className="font-semibold text-slate-900 group-hover:text-sky-700">
                  {card.title}
                </h3>
              </div>
              <p className="mt-2 text-sm text-slate-600">{card.description}</p>
              <p className="mt-3 text-xs font-medium text-slate-400">{card.ownerHint}</p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
