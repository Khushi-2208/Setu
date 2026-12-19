"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Clock,
  ExternalLink,
  Plane,
  RefreshCw,
  Search,
  ShieldCheck,
  TrainFront,
} from "lucide-react";
import {
  IRCTC_BOOKING_URL,
  POPULAR_FLIGHT_ROUTES,
  POPULAR_TRAIN_ROUTES,
  formatDelay,
  formatInr,
  formatTimestamp,
  getDemoFlights,
  getDemoTrains,
  getTrainStatusStyle,
  isSimulatedSource,
} from "./mockData";
import {
  TRAIN_CLASSES,
  type AlternativeMode,
  type FlightResult,
  type FlightSearchResponse,
  type TrainResult,
  type TrainSearchResponse,
} from "./types";

type SortKey = "dep" | "fare" | "delay";

function SourceBadge({ source, fetchedAt }: { source: string; fetchedAt: string }) {
  const simulated = isSimulatedSource(source);
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold tracking-wide ${
          simulated
            ? "border-[#E6D1A8] bg-[#FBF3E4] text-[#7A5216]"
            : "border-[#C6DFD2] bg-[#E6F2EC] text-[#265942]"
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${simulated ? "bg-[#A96F17]" : "bg-[#2C7A57]"}`}
          aria-hidden="true"
        />
        {simulated ? "SIMULATED" : "LIVE"}
      </span>
      <span className="inline-flex items-center gap-1 text-[#5B6B79]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Fetched: <time dateTime={fetchedAt}>{formatTimestamp(fetchedAt)}</time>
      </span>
    </div>
  );
}

export function AlternativesView() {
  const [mode, setMode] = useState<AlternativeMode>("trains");

  // Train search state
  const [trainFrom, setTrainFrom] = useState("NDLS");
  const [trainTo, setTrainTo] = useState("PNBE");
  const [trainDate, setTrainDate] = useState("2026-12-20");
  const [trainClass, setTrainClass] = useState("3A");
  const [trainSort, setTrainSort] = useState<SortKey>("dep");
  const [trainLoading, setTrainLoading] = useState(false);
  const [trainResult, setTrainResult] = useState<TrainSearchResponse | null>(null);

  // Flight search state
  const [flightFrom, setFlightFrom] = useState("DEL");
  const [flightTo, setFlightTo] = useState("PAT");
  const [flightDate, setFlightDate] = useState("2026-12-20");
  const [flightSort, setFlightSort] = useState<Exclude<SortKey, "delay">>("fare");
  const [flightLoading, setFlightLoading] = useState(false);
  const [flightResult, setFlightResult] = useState<FlightSearchResponse | null>(null);

  const [formError, setFormError] = useState<string | null>(null);

  const fetchTrains = useCallback(
    async (fromVal: string, toVal: string, dateVal: string, clsVal: string) => {
      const origin = fromVal.trim().toUpperCase();
      const dest = toVal.trim().toUpperCase();
      if (!origin || !dest) {
        setFormError("Please enter both origin and destination station codes.");
        return;
      }
      if (origin === dest) {
        setFormError("Origin and destination stations must be different.");
        return;
      }

      setFormError(null);
      setTrainLoading(true);
      try {
        const params = new URLSearchParams({
          from: origin,
          to: dest,
          date: dateVal,
          cls: clsVal,
        });
        const res = await fetch(`/api/trains?${params.toString()}`, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          source?: string;
          fetched_at?: string;
          fetched?: string;
          trains?: TrainResult[];
        };
        const fetchedAt = data.fetched_at || data.fetched || new Date().toISOString();
        const rows = Array.isArray(data.trains) ? data.trains : [];

        if (rows.length === 0) {
          setTrainResult({
            source: "SIMULATED",
            fetched_at: fetchedAt,
            trains: getDemoTrains(origin, dest, dateVal, clsVal),
            isFallback: true,
            fallbackReason: `No live rows returned for ${origin} → ${dest} on ${dateVal}. Showing clearly labelled SIMULATED alternatives.`,
          });
        } else {
          setTrainResult({
            source: data.source || "SIMULATED",
            fetched_at: fetchedAt,
            trains: rows.map((row) => ({
              ...row,
              source: row.source || data.source || "SIMULATED",
              fetched_at: row.fetched_at || fetchedAt,
            })),
          });
        }
      } catch {
        const fallbackAt = new Date().toISOString();
        setTrainResult({
          source: "SIMULATED",
          fetched_at: fallbackAt,
          trains: getDemoTrains(origin, dest, dateVal, clsVal),
          isFallback: true,
          fallbackReason:
            "Train availability API is unavailable right now — showing clearly labelled SIMULATED demo options.",
        });
      } finally {
        setTrainLoading(false);
      }
    },
    []
  );

  const fetchFlights = useCallback(async (fromVal: string, toVal: string, dateVal: string) => {
    const origin = fromVal.trim().toUpperCase();
    const dest = toVal.trim().toUpperCase();
    if (!origin || !dest) {
      setFormError("Please enter both origin and destination airport codes.");
      return;
    }
    if (origin === dest) {
      setFormError("Origin and destination airports must be different.");
      return;
    }

    setFormError(null);
    setFlightLoading(true);
    try {
      const params = new URLSearchParams({
        from: origin,
        to: dest,
        date: dateVal,
      });
      const res = await fetch(`/api/flights?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        source?: string;
        fetched_at?: string;
        fetched?: string;
        flights?: FlightResult[];
      };
      const fetchedAt = data.fetched_at || data.fetched || new Date().toISOString();
      const rows = Array.isArray(data.flights) ? data.flights : [];

      if (rows.length === 0) {
        setFlightResult({
          source: "SIMULATED",
          fetched_at: fetchedAt,
          flights: getDemoFlights(origin, dest, dateVal),
          isFallback: true,
          fallbackReason: `No fares returned for ${origin} → ${dest} on ${dateVal}. Showing clearly labelled SIMULATED fares on offer.`,
        });
      } else {
        setFlightResult({
          source: data.source || "SIMULATED",
          fetched_at: fetchedAt,
          flights: rows.map((row) => ({
            ...row,
            source: row.source || data.source || "SIMULATED",
            fetched_at: row.fetched_at || fetchedAt,
          })),
        });
      }
    } catch {
      const fallbackAt = new Date().toISOString();
      setFlightResult({
        source: "SIMULATED",
        fetched_at: fallbackAt,
        flights: getDemoFlights(origin, dest, dateVal),
        isFallback: true,
        fallbackReason:
          "Flight fare API is unavailable right now — showing clearly labelled SIMULATED fares on offer.",
      });
    } finally {
      setFlightLoading(false);
    }
  }, []);

  // Load initial defaults once on mount
  useEffect(() => {
    void fetchTrains("NDLS", "PNBE", "2026-12-20", "3A");
    void fetchFlights("DEL", "PAT", "2026-12-20");
  }, [fetchTrains, fetchFlights]);

  const sortedTrains = useMemo(() => {
    const items = trainResult?.trains ? [...trainResult.trains] : [];
    items.sort((a, b) => {
      if (trainSort === "fare") return (a.fare ?? 999999) - (b.fare ?? 999999);
      if (trainSort === "delay") return (a.delay_min ?? 0) - (b.delay_min ?? 0);
      return a.dep.localeCompare(b.dep);
    });
    return items;
  }, [trainResult, trainSort]);

  const sortedFlights = useMemo(() => {
    const items = flightResult?.flights ? [...flightResult.flights] : [];
    items.sort((a, b) => {
      if (flightSort === "fare") return (a.fare_inr ?? 999999) - (b.fare_inr ?? 999999);
      return a.dep.localeCompare(b.dep);
    });
    return items;
  }, [flightResult, flightSort]);

  const handleTrainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTrains(trainFrom, trainTo, trainDate, trainClass);
  };

  const handleFlightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchFlights(flightFrom, flightTo, flightDate);
  };

  return (
    <div className="space-y-5">
      {/* Header card */}
      <section className="rounded-2xl border border-[#D9E2E8] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6EEF2] px-2.5 py-0.5 text-xs font-medium text-[#355568]">
              Backup Options
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[#23303D]">
              Train &amp; Flight Alternatives
            </h1>
            <p className="max-w-2xl text-sm text-[#5B6B79]">
              Compare fog-season alternatives side by side with clear data source labels, fetch
              timestamps, and direct official booking links.
            </p>
          </div>

          {/* Mode switch tabs */}
          <div
            role="tablist"
            aria-label="Alternative transport mode"
            className="inline-flex w-full shrink-0 rounded-xl border border-[#D9E2E8] bg-[#F4F6F8] p-1 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "trains"}
              onClick={() => {
                setMode("trains");
                setFormError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-none ${
                mode === "trains"
                  ? "bg-[#3B6E8C] text-white shadow-sm"
                  : "text-[#5B6B79] hover:text-[#23303D]"
              }`}
            >
              <TrainFront className="h-4 w-4" aria-hidden="true" />
              Trains
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "flights"}
              onClick={() => {
                setMode("flights");
                setFormError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-none ${
                mode === "flights"
                  ? "bg-[#3B6E8C] text-white shadow-sm"
                  : "text-[#5B6B79] hover:text-[#23303D]"
              }`}
            >
              <Plane className="h-4 w-4" aria-hidden="true" />
              Flights
            </button>
          </div>
        </div>

        {/* Search form */}
        {mode === "trains" ? (
          <form onSubmit={handleTrainSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-3">
                <label
                  htmlFor="train-from"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  From (Station Code)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="train-from"
                    type="text"
                    value={trainFrom}
                    onChange={(e) => setTrainFrom(e.target.value.toUpperCase())}
                    placeholder="NDLS"
                    maxLength={10}
                    className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm font-medium uppercase text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const prevFrom = trainFrom;
                      setTrainFrom(trainTo);
                      setTrainTo(prevFrom);
                    }}
                    aria-label="Swap origin and destination stations"
                    className="shrink-0 rounded-xl border border-[#D9E2E8] bg-white p-2.5 text-[#5B6B79] transition-colors hover:bg-[#E6EEF2] hover:text-[#23303D]"
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="train-to"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  To (Station Code)
                </label>
                <input
                  id="train-to"
                  type="text"
                  value={trainTo}
                  onChange={(e) => setTrainTo(e.target.value.toUpperCase())}
                  placeholder="PNBE"
                  maxLength={10}
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm font-medium uppercase text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="train-date"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  Journey Date
                </label>
                <input
                  id="train-date"
                  type="date"
                  value={trainDate}
                  onChange={(e) => setTrainDate(e.target.value)}
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm text-[#23303D] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                />
              </div>

              <div className="lg:col-span-2">
                <label
                  htmlFor="train-class"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  Class
                </label>
                <select
                  id="train-class"
                  value={trainClass}
                  onChange={(e) => setTrainClass(e.target.value)}
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3 py-2.5 text-sm text-[#23303D] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                >
                  {TRAIN_CLASSES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end lg:col-span-2">
                <button
                  type="submit"
                  disabled={trainLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B6E8C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2E5871] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {trainLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                  Search
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#5B6B79]">Popular fog corridors:</span>
              {POPULAR_TRAIN_ROUTES.map((route) => (
                <button
                  key={route.label}
                  type="button"
                  onClick={() => {
                    setTrainFrom(route.from);
                    setTrainTo(route.to);
                    void fetchTrains(route.from, route.to, trainDate, trainClass);
                  }}
                  className="rounded-full border border-[#D9E2E8] bg-[#E6EEF2] px-2.5 py-1 font-medium text-[#355568] transition-colors hover:bg-[#D7E4EC]"
                >
                  {route.label}
                </button>
              ))}
            </div>
          </form>
        ) : (
          <form onSubmit={handleFlightSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <label
                  htmlFor="flight-from"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  From (IATA Code)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="flight-from"
                    type="text"
                    value={flightFrom}
                    onChange={(e) => setFlightFrom(e.target.value.toUpperCase())}
                    placeholder="DEL"
                    maxLength={4}
                    className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm font-medium uppercase text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const prevFrom = flightFrom;
                      setFlightFrom(flightTo);
                      setFlightTo(prevFrom);
                    }}
                    aria-label="Swap origin and destination airports"
                    className="shrink-0 rounded-xl border border-[#D9E2E8] bg-white p-2.5 text-[#5B6B79] transition-colors hover:bg-[#E6EEF2] hover:text-[#23303D]"
                  >
                    <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="flight-to"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  To (IATA Code)
                </label>
                <input
                  id="flight-to"
                  type="text"
                  value={flightTo}
                  onChange={(e) => setFlightTo(e.target.value.toUpperCase())}
                  placeholder="PAT"
                  maxLength={4}
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm font-medium uppercase text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                />
              </div>

              <div className="lg:col-span-3">
                <label
                  htmlFor="flight-date"
                  className="mb-1 block text-xs font-semibold text-[#355568]"
                >
                  Travel Date
                </label>
                <input
                  id="flight-date"
                  type="date"
                  value={flightDate}
                  onChange={(e) => setFlightDate(e.target.value)}
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm text-[#23303D] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                />
              </div>

              <div className="flex items-end lg:col-span-2">
                <button
                  type="submit"
                  disabled={flightLoading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B6E8C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2E5871] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {flightLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                  Search
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#5B6B79]">Popular airport pairs:</span>
              {POPULAR_FLIGHT_ROUTES.map((route) => (
                <button
                  key={route.label}
                  type="button"
                  onClick={() => {
                    setFlightFrom(route.from);
                    setFlightTo(route.to);
                    void fetchFlights(route.from, route.to, flightDate);
                  }}
                  className="rounded-full border border-[#D9E2E8] bg-[#E6EEF2] px-2.5 py-1 font-medium text-[#355568] transition-colors hover:bg-[#D7E4EC]"
                >
                  {route.label}
                </button>
              ))}
            </div>
          </form>
        )}

        {formError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#E8C5BC] bg-[#F9EAE6] px-3.5 py-2.5 text-sm text-[#84382A]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}
      </section>

      {/* Results section */}
      {mode === "trains" ? (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#D9E2E8] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#23303D]">
                Train Options ({sortedTrains.length})
              </h2>
              {trainResult && (
                <SourceBadge source={trainResult.source} fetchedAt={trainResult.fetched_at} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="train-sort" className="text-xs font-medium text-[#5B6B79]">
                Sort by:
              </label>
              <select
                id="train-sort"
                value={trainSort}
                onChange={(e) => setTrainSort(e.target.value as SortKey)}
                className="rounded-lg border border-[#D9E2E8] bg-[#F4F6F8] px-2.5 py-1.5 text-xs font-medium text-[#23303D] focus:border-[#3B6E8C] focus:outline-none"
              >
                <option value="dep">Earliest departure</option>
                <option value="delay">Lowest fog delay</option>
                <option value="fare">Lowest fare</option>
              </select>
            </div>
          </div>

          {trainResult?.isFallback && trainResult.fallbackReason && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E6D1A8] bg-[#FBF3E4] px-4 py-3 text-sm text-[#7A5216]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{trainResult.fallbackReason}</span>
            </div>
          )}

          {/* Privacy note for IRCTC */}
          <div className="flex items-center gap-2 rounded-xl border border-[#D9E2E8] bg-[#E6EEF2]/70 px-4 py-2.5 text-xs text-[#355568]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#3B6E8C]" aria-hidden="true" />
            <span>
              Booking opens the official <strong>IRCTC</strong> portal in a new tab. Setu never
              asks for or stores your IRCTC password or payment credentials.
            </span>
          </div>

          {trainLoading ? (
            <div className="rounded-2xl border border-[#D9E2E8] bg-white p-8 text-center text-sm text-[#5B6B79] shadow-sm">
              Checking train alternatives…
            </div>
          ) : (
            <>
              {/* Desktop comparison table */}
              <div className="hidden overflow-hidden rounded-2xl border border-[#D9E2E8] bg-white shadow-sm md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#D9E2E8] bg-[#F4F6F8] text-xs font-semibold uppercase tracking-wide text-[#5B6B79]">
                      <tr>
                        <th className="px-4 py-3">Train</th>
                        <th className="px-4 py-3">Schedule</th>
                        <th className="px-4 py-3">Class</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Delay</th>
                        <th className="px-4 py-3">Fare</th>
                        <th className="px-4 py-3 text-right">Book</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EEF2]">
                      {sortedTrains.map((train) => {
                        const delay = formatDelay(train.delay_min);
                        return (
                          <tr
                            key={`${train.number}-${train.class}-${train.dep}`}
                            className="transition-colors hover:bg-[#F4F6F8]/60"
                          >
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-[#23303D]">{train.name}</div>
                              <div className="mt-0.5 text-xs text-[#5B6B79]">
                                #{train.number} · {train.from} → {train.to}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-[#23303D]">
                                {train.dep} → {train.arr || "—"}
                              </div>
                              <div className="mt-0.5 text-xs text-[#5B6B79]">{train.date}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded-md bg-[#E6EEF2] px-2 py-0.5 text-xs font-semibold text-[#355568]">
                                {train.class}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getTrainStatusStyle(
                                  train.status
                                )}`}
                              >
                                {train.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${delay.className}`}
                              >
                                {delay.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-[#23303D]">
                              {formatInr(train.fare)}
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <a
                                href={IRCTC_BOOKING_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B6E8C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E5871]"
                              >
                                IRCTC
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {sortedTrains.map((train) => {
                  const delay = formatDelay(train.delay_min);
                  return (
                    <article
                      key={`m-${train.number}-${train.class}-${train.dep}`}
                      className="rounded-2xl border border-[#D9E2E8] bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-[#23303D]">{train.name}</h3>
                          <p className="text-xs text-[#5B6B79]">
                            #{train.number} · {train.from} → {train.to} · {train.class}
                          </p>
                        </div>
                        <span className="text-base font-bold text-[#23303D]">
                          {formatInr(train.fare)}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getTrainStatusStyle(
                            train.status
                          )}`}
                        >
                          {train.status}
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${delay.className}`}
                        >
                          {delay.label}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[#E6EEF2] pt-3">
                        <div className="text-xs text-[#5B6B79]">
                          <span className="font-semibold text-[#23303D]">
                            {train.dep} → {train.arr || "—"}
                          </span>{" "}
                          · {train.date}
                        </div>
                        <a
                          href={IRCTC_BOOKING_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B6E8C] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#2E5871]"
                        >
                          Book on IRCTC
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#D9E2E8] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#23303D]">
                Flight Fares on Offer ({sortedFlights.length})
              </h2>
              {flightResult && (
                <SourceBadge source={flightResult.source} fetchedAt={flightResult.fetched_at} />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="flight-sort" className="text-xs font-medium text-[#5B6B79]">
                Sort by:
              </label>
              <select
                id="flight-sort"
                value={flightSort}
                onChange={(e) => setFlightSort(e.target.value as "dep" | "fare")}
                className="rounded-lg border border-[#D9E2E8] bg-[#F4F6F8] px-2.5 py-1.5 text-xs font-medium text-[#23303D] focus:border-[#3B6E8C] focus:outline-none"
              >
                <option value="fare">Lowest fare on offer</option>
                <option value="dep">Earliest departure</option>
              </select>
            </div>
          </div>

          {flightResult?.isFallback && flightResult.fallbackReason && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#E6D1A8] bg-[#FBF3E4] px-4 py-3 text-sm text-[#7A5216]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{flightResult.fallbackReason}</span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-[#D9E2E8] bg-[#E6EEF2]/70 px-4 py-2.5 text-xs text-[#355568]">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#3B6E8C]" aria-hidden="true" />
            <span>
              Flight results show <strong>fares on offer</strong> only — airlines do not publish
              exact remaining seat counts through public search feeds. Always verify baggage and
              CAT-III fog status before booking.
            </span>
          </div>

          {flightLoading ? (
            <div className="rounded-2xl border border-[#D9E2E8] bg-white p-8 text-center text-sm text-[#5B6B79] shadow-sm">
              Checking flight fares…
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-hidden rounded-2xl border border-[#D9E2E8] bg-white shadow-sm md:block">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#D9E2E8] bg-[#F4F6F8] text-xs font-semibold uppercase tracking-wide text-[#5B6B79]">
                      <tr>
                        <th className="px-4 py-3">Airline &amp; Flight</th>
                        <th className="px-4 py-3">Schedule</th>
                        <th className="px-4 py-3">Availability Note</th>
                        <th className="px-4 py-3 text-right">Fare on Offer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6EEF2]">
                      {sortedFlights.map((flight) => (
                        <tr
                          key={`${flight.flight_number}-${flight.dep}`}
                          className="transition-colors hover:bg-[#F4F6F8]/60"
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#23303D]">{flight.airline}</div>
                            <div className="mt-0.5 text-xs text-[#5B6B79]">
                              {flight.flight_number} · {flight.from} → {flight.to}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-[#23303D]">
                              {flight.dep} → {flight.arr}
                            </div>
                            <div className="mt-0.5 text-xs text-[#5B6B79]">{flight.date}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex rounded-full border border-[#CFDCE4] bg-[#E6EEF2] px-2.5 py-0.5 text-xs font-medium text-[#355568]">
                              Fare on offer
                            </span>
                            <p className="mt-1 text-xs text-[#5B6B79]">{flight.note}</p>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="text-base font-bold text-[#23303D]">
                              {formatInr(flight.fare_inr)}
                            </div>
                            <div className="text-[11px] text-[#5B6B79]">per adult · indicative</div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {sortedFlights.map((flight) => (
                  <article
                    key={`m-${flight.flight_number}-${flight.dep}`}
                    className="rounded-2xl border border-[#D9E2E8] bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#23303D]">{flight.airline}</h3>
                        <p className="text-xs text-[#5B6B79]">
                          {flight.flight_number} · {flight.from} → {flight.to}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-bold text-[#23303D]">
                          {formatInr(flight.fare_inr)}
                        </div>
                        <div className="text-[11px] text-[#5B6B79]">fare on offer</div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-[#5B6B79]">
                      <span className="font-semibold text-[#23303D]">
                        {flight.dep} → {flight.arr}
                      </span>
                      <span>{flight.date}</span>
                    </div>

                    <p className="mt-2.5 rounded-lg bg-[#E6EEF2] px-3 py-1.5 text-xs text-[#355568]">
                      {flight.note}
                    </p>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
