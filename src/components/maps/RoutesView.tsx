"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  Clock,
  CloudFog,
  Info,
  Navigation,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { CrowdReportForm } from "./CrowdReportForm";
import { FogRiskChart } from "./FogRiskChart";
import {
  ROUTE_PRESETS,
  buildFallbackSamplePoints,
  formatDuration,
  getDemoRoutes,
  getFogLevel,
  isDenseFogRoute,
} from "./mockData";
import type { RouteOptionView } from "./types";

const FogSafeMap = dynamic(() => import("./FogSafeMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[380px] w-full items-center justify-center rounded-2xl border border-[#D9E2E8] bg-[#E6EEF2]/60 text-sm text-[#5B6B79]">
      Loading interactive route map…
    </div>
  ),
});

export function RoutesView() {
  const [from, setFrom] = useState("New Delhi");
  const [to, setTo] = useState("Agra");
  const [departTime, setDepartTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [routes, setRoutes] = useState<RouteOptionView[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [sourceNote, setSourceNote] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sessionReportsCount, setSessionReportsCount] = useState(0);

  const loadRoutes = useCallback(
    async (originInput: string, destInput: string, departInput?: string) => {
      const origin = originInput.trim();
      const dest = destInput.trim();
      if (!origin || !dest) {
        setFormError("Please enter both origin and destination.");
        return;
      }
      if (origin.toLowerCase() === dest.toLowerCase()) {
        setFormError("Origin and destination must be different.");
        return;
      }

      setFormError(null);
      setLoading(true);

      try {
        const params = new URLSearchParams({ from: origin, to: dest });
        if (departInput) params.set("depart_time", departInput);

        const res = await fetch(`/api/routes?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          routes?: RouteOptionView[];
        };
        const apiRoutes = Array.isArray(data.routes) ? data.routes : [];

        // If backend only returns a stub without geometry (current scaffold), enrich with clearly labelled simulated alternatives
        const hasRealGeometry = apiRoutes.some(
          (r) => (r.geometry?.coordinates?.length ?? 0) >= 2
        );
        const isStubOnly =
          apiRoutes.length === 0 ||
          (apiRoutes.length === 1 &&
            (apiRoutes[0].id.startsWith("stub-") ||
              apiRoutes[0].advisory?.toUpperCase().includes("SIMULATED")));

        const nowIso = new Date().toISOString();
        setFetchedAt(nowIso);

        if (isStubOnly && !hasRealGeometry) {
          const demo = getDemoRoutes(origin, dest);
          setRoutes(demo);
          setSelectedRouteId(demo[0]?.id ?? null);
          setIsSimulated(true);
          setSourceNote(
            "Routing backend is running in scaffold mode — displaying clearly labelled SIMULATED OSRM/fog-sampled corridor routes for preview."
          );
        } else {
          const sorted = [...apiRoutes].sort((a, b) => a.total_cost - b.total_cost);
          setRoutes(sorted);
          setSelectedRouteId(sorted[0]?.id ?? null);
          const simulatedFlag = sorted.some((r) =>
            (r.traffic_source ?? r.advisory ?? "").toUpperCase().includes("SIMULAT")
          );
          setIsSimulated(simulatedFlag);
          setSourceNote(
            simulatedFlag
              ? "One or more traffic/fog estimates use SIMULATED data."
              : null
          );
        }
      } catch {
        const demo = getDemoRoutes(origin, dest);
        setRoutes(demo);
        setSelectedRouteId(demo[0]?.id ?? null);
        setIsSimulated(true);
        setFetchedAt(new Date().toISOString());
        setSourceNote(
          "Routes API is unavailable right now — showing clearly labelled SIMULATED demo routes."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void loadRoutes("New Delhi", "Agra");
  }, [loadRoutes]);

  const topRoute = useMemo(() => routes[0] ?? null, [routes]);
  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) ?? topRoute,
    [routes, selectedRouteId, topRoute]
  );

  const showDenseFogWarning =
    isDenseFogRoute(topRoute) || isDenseFogRoute(selectedRoute);

  const chartPoints = useMemo(() => {
    if (!selectedRoute) return [];
    if (selectedRoute.sampled_points && selectedRoute.sampled_points.length > 0) {
      return selectedRoute.sampled_points;
    }
    return buildFallbackSamplePoints(selectedRoute.max_fog_score);
  }, [selectedRoute]);

  const handleReportSubmitted = useCallback(() => {
    setSessionReportsCount((c) => c + 1);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void loadRoutes(from, to, departTime);
  };

  return (
    <div className="space-y-5">
      {/* Header & Search Form */}
      <section className="rounded-2xl border border-[#D9E2E8] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6EEF2] px-2.5 py-0.5 text-xs font-medium text-[#355568]">
              <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
              Fog-Aware Road Planner
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[#23303D]">
              Fog-Safe &amp; Less Crowded Routes
            </h1>
            <p className="max-w-2xl text-sm text-[#5B6B79]">
              Compare alternative corridors ranked by travel time, traffic delay, worst-stretch
              fog risk, and crowd reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-semibold tracking-wide ${
                isSimulated
                  ? "border-[#E6D1A8] bg-[#FBF3E4] text-[#7A5216]"
                  : "border-[#C6DFD2] bg-[#E6F2EC] text-[#265942]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSimulated ? "bg-[#A96F17]" : "bg-[#2C7A57]"
                }`}
                aria-hidden="true"
              />
              {isSimulated ? "SIMULATED" : "LIVE"}
            </span>
            {fetchedAt && (
              <span className="inline-flex items-center gap-1 text-[#5B6B79]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {new Date(fetchedAt).toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <label
                htmlFor="route-from"
                className="mb-1 block text-xs font-semibold text-[#355568]"
              >
                Origin
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="route-from"
                  type="text"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  placeholder="New Delhi"
                  className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
                />
                <button
                  type="button"
                  onClick={() => {
                    const prev = from;
                    setFrom(to);
                    setTo(prev);
                  }}
                  aria-label="Swap origin and destination"
                  className="shrink-0 rounded-xl border border-[#D9E2E8] bg-white p-2.5 text-[#5B6B79] transition-colors hover:bg-[#E6EEF2] hover:text-[#23303D]"
                >
                  <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="route-to"
                className="mb-1 block text-xs font-semibold text-[#355568]"
              >
                Destination
              </label>
              <input
                id="route-to"
                type="text"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Agra"
                className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
              />
            </div>

            <div className="lg:col-span-3">
              <label
                htmlFor="route-depart"
                className="mb-1 block text-xs font-semibold text-[#355568]"
              >
                Departure Time (optional)
              </label>
              <input
                id="route-depart"
                type="datetime-local"
                value={departTime}
                onChange={(e) => setDepartTime(e.target.value)}
                className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3 py-2.5 text-sm text-[#23303D] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
              />
            </div>

            <div className="flex items-end lg:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#3B6E8C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2E5871] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                Plan Routes
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#5B6B79]">Quick corridors:</span>
            {ROUTE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setFrom(preset.from);
                  setTo(preset.to);
                  void loadRoutes(preset.from, preset.to, departTime);
                }}
                className="rounded-full border border-[#D9E2E8] bg-[#E6EEF2] px-2.5 py-1 font-medium text-[#355568] transition-colors hover:bg-[#D7E4EC]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </form>

        {formError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#E8C5BC] bg-[#F9EAE6] px-3.5 py-2.5 text-sm text-[#84382A]"
          >
            {formError}
          </div>
        )}
      </section>

      {/* Dense-Fog Travel Warning Banner */}
      {showDenseFogWarning && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#E0B8AE] bg-[#F9EAE6] p-4 text-[#732D21] shadow-sm"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#A64B3B]" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-bold">
              Dense-Fog Travel Warning — Consider Delaying Road Travel
            </h2>
            <p className="text-xs leading-relaxed text-[#7E3A2D]">
              Even the top-ranked corridor shows dense fog conditions (fog score ≥ 0.70 or
              visibility below 200 m on at least one stretch). If your trip is not urgent, delay
              departure until mid-morning visibility improves or check train/flight alternatives.
            </p>
          </div>
        </div>
      )}

      {sourceNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E6D1A8] bg-[#FBF3E4] px-4 py-2.5 text-xs text-[#7A5216]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{sourceNote}</span>
        </div>
      )}

      {/* Map + Route Rankings Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <FogSafeMap
            routes={routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={setSelectedRouteId}
            originLabel={from}
            destinationLabel={to}
          />
        </div>

        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#355568]">
              Ranked Alternatives ({routes.length})
            </h2>
            <span className="text-[11px] text-[#5B6B79]">
              Lowest combined cost wins
            </span>
          </div>

          {routes.map((route, idx) => {
            const isSelected = route.id === selectedRoute?.id;
            const rank = route.rank ?? idx + 1;
            const fogLevel = getFogLevel(route.max_fog_score);
            const fogContribution = Math.round(60 * route.max_fog_score);
            const crowdContribution = 15 * route.crowd_reports_count;

            return (
              <button
                key={route.id}
                type="button"
                onClick={() => setSelectedRouteId(route.id)}
                className={`w-full rounded-2xl border p-4 text-left shadow-sm transition-all ${
                  isSelected
                    ? "border-[#3B6E8C] bg-white ring-2 ring-[#3B6E8C]/20"
                    : "border-[#D9E2E8] bg-white hover:border-[#9EB5C4]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          rank === 1
                            ? "bg-[#3B6E8C] text-white"
                            : "bg-[#E6EEF2] text-[#355568]"
                        }`}
                      >
                        #{rank} {rank === 1 ? "Best" : "Alt"}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${fogLevel.badgeClass}`}
                      >
                        Fog {route.max_fog_score.toFixed(2)} · {fogLevel.label}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#23303D]">{route.summary}</h3>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-lg font-bold tabular-nums text-[#23303D]">
                      {Math.round(route.total_cost)}
                    </div>
                    <div className="text-[10px] font-medium uppercase tracking-wide text-[#5B6B79]">
                      cost pts
                    </div>
                  </div>
                </div>

                {/* Cost breakdown grid */}
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F4F6F8] p-2.5 text-xs sm:grid-cols-4">
                  <div>
                    <div className="text-[10px] font-medium text-[#5B6B79]">Base Time</div>
                    <div className="font-semibold tabular-nums text-[#23303D]">
                      {formatDuration(route.duration_minutes)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium text-[#5B6B79]">Traffic</div>
                    <div className="font-semibold tabular-nums text-[#23303D]">
                      +{route.traffic_delay_minutes}m
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#5B6B79]">
                      <CloudFog className="h-3 w-3" aria-hidden="true" />
                      Fog Pen.
                    </div>
                    <div className="font-semibold tabular-nums text-[#84382A]">
                      +{fogContribution}
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#5B6B79]">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      Crowd ({route.crowd_reports_count})
                    </div>
                    <div className="font-semibold tabular-nums text-[#7A5216]">
                      +{crowdContribution}
                    </div>
                  </div>
                </div>

                {(route.recommendation || route.advisory) && (
                  <p className="mt-2.5 text-xs leading-relaxed text-[#5B6B79]">
                    {route.recommendation || route.advisory}
                  </p>
                )}
              </button>
            );
          })}

          <p className="px-1 text-[11px] text-[#5B6B79]">
            Cost formula: <code className="rounded bg-[#E6EEF2] px-1 py-0.5">minutes + traffic + 60×max_fog + 15×reports</code>
            {sessionReportsCount > 0 && ` · ${sessionReportsCount} new report(s) sent this session`}
          </p>
        </div>
      </div>

      {/* Bottom grid: Fog Risk Chart + Crowd Report Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {selectedRoute && (
            <FogRiskChart
              points={chartPoints}
              routeSummary={selectedRoute.summary}
              isSimulated={isSimulated || !selectedRoute.sampled_points?.length}
            />
          )}
        </div>
        <div className="lg:col-span-5">
          <CrowdReportForm
            defaultLocation={from}
            onReportSubmitted={handleReportSubmitted}
          />
        </div>
      </div>
    </div>
  );
}
