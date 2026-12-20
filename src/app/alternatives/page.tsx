<<<<<<< HEAD
"use client";

import { useState } from "react";
import { ArrowRight, ExternalLink, Plane, Search, TrainFront } from "lucide-react";
import type { FlightOption, TrainOption } from "@/types/setu";

export default function AlternativesPage() {
  const [tab, setTab] = useState<"trains" | "flights">("trains");
  const [from, setFrom] = useState("NDLS");
  const [to, setTo] = useState("PNBE");
  const [date, setDate] = useState("2026-12-20");
  const [cls, setCls] = useState("3A");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trainResult, setTrainResult] = useState<{
    source: string;
    fetched: string;
    trains: TrainOption[];
  } | null>(null);
  const [flightResult, setFlightResult] = useState<{
    source: string;
    fetched: string;
    flights: FlightOption[];
  } | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (tab === "trains") {
        const params = new URLSearchParams({ from: from.trim(), to: to.trim(), date, class: cls });
        const res = await fetch(`/api/trains?${params}`);
        if (!res.ok) throw new Error(`Train search failed (HTTP ${res.status})`);
        setTrainResult(await res.json());
      } else {
        const params = new URLSearchParams({ from: from.trim(), to: to.trim(), date });
        const res = await fetch(`/api/flights?${params}`);
        if (!res.ok) throw new Error(`Flight search failed (HTTP ${res.status})`);
        setFlightResult(await res.json());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  function switchTab(next: "trains" | "flights") {
    setTab(next);
    setError(null);
    if (next === "flights" && from === "NDLS") {
      setFrom("DEL");
      setTo("PAT");
    } else if (next === "trains" && from === "DEL") {
      setFrom("NDLS");
      setTo("PNBE");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-300/80 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
              Train &amp; Flight Alternatives
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Compare availability and fares before cancelling your booking. Flight results show fares on offer, not free seat counts.
            </p>
          </div>
          <div className="inline-flex rounded-md border border-slate-300 bg-paper p-0.5">
            <button
              type="button"
              onClick={() => switchTab("trains")}
              className={`inline-flex h-9 items-center gap-1.5 rounded px-4 text-xs font-semibold transition-colors sm:text-sm ${
                tab === "trains" ? "bg-navy text-white" : "text-slate-600 hover:text-navy"
              }`}
            >
              <TrainFront className="h-4 w-4" /> Trains
            </button>
            <button
              type="button"
              onClick={() => switchTab("flights")}
              className={`inline-flex h-9 items-center gap-1.5 rounded px-4 text-xs font-semibold transition-colors sm:text-sm ${
                tab === "flights" ? "bg-navy text-white" : "text-slate-600 hover:text-navy"
              }`}
            >
              <Plane className="h-4 w-4" /> Flights
            </button>
          </div>
        </div>

        <form onSubmit={handleSearch} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            From ({tab === "trains" ? "station code" : "airport IATA"})
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value.toUpperCase())}
              className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              required
            />
          </label>
          <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            To ({tab === "trains" ? "station code" : "airport IATA"})
            <input
              value={to}
              onChange={(e) => setTo(e.target.value.toUpperCase())}
              className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              required
            />
          </label>
          <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              required
            />
          </label>
          {tab === "trains" && (
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
              Class
              <select
                value={cls}
                onChange={(e) => setCls(e.target.value)}
                className="h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm font-normal text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
              >
                <option value="3A">3A — AC 3 Tier</option>
                <option value="2A">2A — AC 2 Tier</option>
                <option value="1A">1A — First AC</option>
                <option value="SL">SL — Sleeper</option>
                <option value="CC">CC — Chair Car</option>
              </select>
            </label>
          )}
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-teal px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-dark disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>

      {tab === "trains" && trainResult && (
        <div className="rounded-lg border border-slate-300/80 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded border border-ochre-border bg-ochre-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5416]">
                {trainResult.source}
              </span>
              <span className="text-xs text-slate-500">
                Fetched: {new Date(trainResult.fetched).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
              </span>
            </div>
            <a
              href="https://www.irctc.co.in/nget/train-search"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-paper px-3 py-1.5 text-xs font-semibold text-navy hover:border-navy hover:bg-white"
            >
              Book on official IRCTC <ExternalLink className="h-3.5 w-3.5 text-teal" />
            </a>
          </div>
          {trainResult.trains.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No matching trains in dataset for {from} → {to} on {date} ({cls}). Try NDLS → PNBE on 2026-12-20 (3A).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-paper/70 text-[11px] uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Train</th>
                    <th className="px-3 py-2.5">Timing</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Delay</th>
                    <th className="px-3 py-2.5">Fare</th>
                    <th className="px-3 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {trainResult.trains.map((t) => (
                    <tr key={`${t.number}-${t.date}-${t.class}`} className="hover:bg-paper/40">
                      <td className="px-3 py-3">
                        <div className="font-semibold text-navy">{t.name}</div>
                        <div className="text-xs text-slate-500">#{t.number} · {t.class}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                        {t.dep} <ArrowRight className="inline h-3 w-3" /> {t.arr}
                      </td>
                      <td className="px-3 py-3 font-medium text-navy">{t.status}</td>
                      <td className="px-3 py-3">
                        <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${t.delay_min >= 180 ? "border-red-300 bg-red-50 text-red-800" : "border-slate-200 bg-paper text-slate-700"}`}>
                          {t.delay_min > 0 ? `+${t.delay_min} min` : "On time"}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-semibold text-navy">
                        {typeof t.fare === "number" ? `₹${t.fare}` : "—"}
                      </td>
                      <td className="px-3 py-3">
                        <a
                          href="https://www.irctc.co.in/nget/train-search"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-teal hover:underline"
                        >
                          IRCTC →
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-xs text-slate-500">
            Setu never asks for IRCTC passwords. All simulated entries are clearly labelled.
          </p>
        </div>
      )}

      {tab === "flights" && flightResult && (
        <div className="rounded-lg border border-slate-300/80 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded border border-ochre-border bg-ochre-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5416]">
                {flightResult.source}
              </span>
              <span className="text-xs text-slate-500">
                Fetched: {new Date(flightResult.fetched).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
              </span>
            </div>
            <span className="text-xs font-medium text-slate-600">
              Fares on offer (not free seat counts)
            </span>
          </div>
          {flightResult.flights.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No matching flights found for {from} → {to} on {date}. Try DEL → PAT on 2026-12-20.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-paper/70 text-[11px] uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Flight</th>
                    <th className="px-3 py-2.5">Timing</th>
                    <th className="px-3 py-2.5">Fare on offer</th>
                    <th className="px-3 py-2.5">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {flightResult.flights.map((f) => (
                    <tr key={`${f.flight_number}-${f.date}-${f.dep}`} className="hover:bg-paper/40">
                      <td className="px-3 py-3">
                        <div className="font-semibold text-navy">{f.airline}</div>
                        <div className="text-xs text-slate-500">{f.flight_number}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                        {f.dep} <ArrowRight className="inline h-3 w-3" /> {f.arr}
                      </td>
                      <td className="px-3 py-3 font-semibold text-navy">
                        ₹{f.fare_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">{f.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
=======
import { AlternativesView } from "@/components/alternatives/AlternativesView";

export default function AlternativesPage() {
  return <AlternativesView />;
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
}
