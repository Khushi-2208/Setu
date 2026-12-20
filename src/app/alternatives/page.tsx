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
      <div className="rounded-3xl border border-sky-100 bg-white/95 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Train &amp; Flight Alternatives
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Compare availability and fares before cancelling your booking. Flight results show fares on offer, not free seat counts.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchTab("trains")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                tab === "trains" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              <TrainFront className="h-4 w-4" /> Trains
            </button>
            <button
              type="button"
              onClick={() => switchTab("flights")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                tab === "flights" ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"
              }`}
            >
              <Plane className="h-4 w-4" /> Flights
            </button>
          </div>
        </div>

        <form onSubmit={handleSearch} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="space-y-1 text-xs font-medium text-slate-600">
            From ({tab === "trains" ? "station code" : "airport IATA"})
            <input
              value={from}
              onChange={(e) => setFrom(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            To ({tab === "trains" ? "station code" : "airport IATA"})
            <input
              value={to}
              onChange={(e) => setTo(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-slate-600">
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
              required
            />
          </label>
          {tab === "trains" && (
            <label className="space-y-1 text-xs font-medium text-slate-600">
              Class
              <select
                value={cls}
                onChange={(e) => setCls(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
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
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {tab === "trains" && trainResult && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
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
              className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
            >
              Book on official IRCTC <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          {trainResult.trains.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No matching trains in dataset for {from} → {to} on {date} ({cls}). Try NDLS → PNBE on 2026-12-20 (3A).
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Train</th>
                    <th className="py-2 pr-4">Timing</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Delay</th>
                    <th className="py-2 pr-4">Fare</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trainResult.trains.map((t) => (
                    <tr key={`${t.number}-${t.date}-${t.class}`}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500">#{t.number} · {t.class}</div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-slate-700">
                        {t.dep} <ArrowRight className="inline h-3 w-3" /> {t.arr}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900">{t.status}</td>
                      <td className="py-3 pr-4">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.delay_min >= 180 ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"}`}>
                          {t.delay_min > 0 ? `+${t.delay_min} min` : "On time"}
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        {typeof t.fare === "number" ? `₹${t.fare}` : "—"}
                      </td>
                      <td className="py-3">
                        <a
                          href="https://www.irctc.co.in/nget/train-search"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-sky-700 hover:underline"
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
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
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
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Flight</th>
                    <th className="py-2 pr-4">Timing</th>
                    <th className="py-2 pr-4">Fare on offer</th>
                    <th className="py-2">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {flightResult.flights.map((f, idx) => (
                    <tr key={`${f.flight_number}-${f.date}-${f.dep}-${f.arr}-${f.fare_inr}-${idx}`}>
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900">{f.airline}</div>
                        <div className="text-xs text-slate-500">{f.flight_number}</div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap text-slate-700">
                        {f.dep} <ArrowRight className="inline h-3 w-3" /> {f.arr}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">
                        ₹{f.fare_inr.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3 text-xs text-slate-600">{f.note}</td>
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
}
