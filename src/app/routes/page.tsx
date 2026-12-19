"use client";

import { useState } from "react";
import { AlertTriangle, MapPin, MessageSquarePlus, Navigation, ThumbsDown, ThumbsUp } from "lucide-react";
import type { RouteOption } from "@/types/setu";

interface CrowdReport {
  id: string;
  station: string;
  text: string;
  created_at: string;
  votes: number;
}

export default function RoutesPage() {
  const [from, setFrom] = useState("New Delhi");
  const [to, setTo] = useState("Agra");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);

  const [reportStation, setReportStation] = useState("New Delhi");
  const [reportText, setReportText] = useState("");
  const [reports, setReports] = useState<CrowdReport[]>([]);
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  async function planRoutes(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ from: from.trim(), to: to.trim() });
      const res = await fetch(`/api/routes?${params}`);
      const data = (await res.json()) as { routes?: RouteOption[]; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setRoutes(data.routes ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to plan routes");
    } finally {
      setLoading(false);
    }
  }

  async function loadReports() {
    const res = await fetch(`/api/reports?station=${encodeURIComponent(reportStation)}`);
    if (res.ok) {
      const data = (await res.json()) as { reports?: CrowdReport[] };
      setReports(data.reports ?? []);
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    setReportMsg(null);
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ station: reportStation.trim(), text: reportText.trim() }),
    });
    if (res.ok) {
      setReportText("");
      setReportMsg("Report shared! Recent reports factor into route ranking.");
      await loadReports();
    } else {
      const d = (await res.json().catch(() => ({}))) as { error?: string };
      setReportMsg(d.error || "Could not submit report.");
    }
  }

  async function voteReport(id: string, vote: "up" | "down") {
    const res = await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, vote }),
    });
    if (res.ok) await loadReports();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-sky-100 bg-white/95 p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Fog-Safe &amp; Less Crowded Routes
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Ranked using live Open-Meteo visibility sampled along the route at ETA, OSRM / TomTom traffic delays, and recent crowd reports.
          Formula: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">Cost = Time + Traffic + 60 × MaxFog + 15 × Reports</code>
        </p>

        <form onSubmit={planRoutes} className="mt-5 grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-medium text-slate-600">
            Origin
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            Destination
            <input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
            >
              <Navigation className="h-4 w-4" />
              {loading ? "Analysing fog..." : "Compare routes"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {routes.length > 0 && (
        <div className="space-y-4">
          {routes.map((route) => {
            const danger = route.max_fog_score >= 0.75;
            return (
              <div
                key={route.id}
                className={`rounded-3xl border p-6 shadow-sm ${
                  danger ? "border-red-300 bg-red-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                      Rank #{route.rank ?? 1}
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">{route.summary}</h2>
                    <p className="mt-1 text-sm text-slate-700">{route.recommendation}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-medium text-slate-500">Total Cost Score</div>
                    <div className="text-2xl font-extrabold text-slate-900">{route.total_cost}</div>
                  </div>
                </div>

                {route.advisory && (
                  <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{route.advisory}</span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Drive time</div>
                    <div className="font-semibold text-slate-900">{route.duration_minutes} min</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Traffic delay</div>
                    <div className="font-semibold text-slate-900">{route.traffic_delay_minutes} min</div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Worst fog risk</div>
                    <div className="font-semibold text-slate-900">
                      {route.max_fog_score.toFixed(2)} ({route.fog_risk_level})
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-3">
                    <div className="text-xs text-slate-500">Crowd reports</div>
                    <div className="font-semibold text-slate-900">{route.crowd_reports_count}</div>
                  </div>
                </div>

                {route.sampled_points && route.sampled_points.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Corridor Visibility Samples (Open-Meteo at ETA)
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {route.sampled_points.map((pt, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700"
                        >
                          <MapPin className="h-3 w-3 text-sky-600" />
                          {pt.lat.toFixed(2)}, {pt.lon.toFixed(2)} · vis {typeof pt.visibility_m === "number" ? `${Math.round(pt.visibility_m)}m` : "N/A"} · fog {pt.fog_score.toFixed(2)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <MessageSquarePlus className="h-5 w-5 text-sky-700" /> Crowd &amp; Fog Reports
          </h2>
          <button
            type="button"
            onClick={loadReports}
            className="text-xs font-semibold text-sky-700 hover:underline"
          >
            Refresh recent reports
          </button>
        </div>
        <form onSubmit={submitReport} className="mt-4 grid gap-3 sm:grid-cols-4">
          <input
            value={reportStation}
            onChange={(e) => setReportStation(e.target.value)}
            placeholder="Station / highway"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            required
          />
          <input
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="e.g. Dense fog near toll plaza, slow moving traffic"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
            required
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Post report
          </button>
        </form>
        {reportMsg && <p className="mt-2 text-xs text-emerald-700">{reportMsg}</p>}
        {reports.length > 0 && (
          <ul className="mt-4 space-y-2">
            {reports.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">{r.station}:</span> {r.text}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <button
                    type="button"
                    onClick={() => voteReport(r.id, "up")}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 hover:bg-emerald-50"
                  >
                    <ThumbsUp className="h-3 w-3" /> {r.votes}
                  </button>
                  <button
                    type="button"
                    onClick={() => voteReport(r.id, "down")}
                    className="inline-flex items-center rounded-full bg-white px-2 py-1 hover:bg-red-50"
                    aria-label="Downvote report"
                  >
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
