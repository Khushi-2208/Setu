"use client";

import { useState } from "react";
import { CloudFog, Eye } from "lucide-react";
import { formatRouteEta, formatVisibility, getFogLevel } from "./mockData";
import type { RouteSamplePoint } from "./types";

interface FogRiskChartProps {
  points: RouteSamplePoint[];
  routeSummary: string;
  isSimulated?: boolean;
}

export function FogRiskChart({
  points,
  routeSummary,
  isSimulated = false,
}: FogRiskChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!points || points.length === 0) {
    return (
      <div className="rounded-2xl border border-[#D9E2E8] bg-white p-5 text-sm text-[#5B6B79] shadow-sm">
        No hourly fog risk samples available for this route yet.
      </div>
    );
  }

  const peakPoint = points.reduce(
    (best, curr) => (curr.fog_score > best.fog_score ? curr : best),
    points[0]
  );
  const inspected = activeIndex !== null ? points[activeIndex] ?? peakPoint : peakPoint;
  const inspectedLevel = getFogLevel(inspected.fog_score);

  return (
    <section
      aria-label="Hourly fog risk chart"
      className="rounded-2xl border border-[#D9E2E8] bg-white p-5 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-[#23303D]">
              <CloudFog className="h-4 w-4 text-[#3B6E8C]" aria-hidden="true" />
              Fog Risk &amp; Visibility Along Route
            </h2>
            {isSimulated && (
              <span className="rounded-full border border-[#E6D1A8] bg-[#FBF3E4] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#7A5216]">
                SIMULATED
              </span>
            )}
          </div>
          <p className="mt-1 line-clamp-1 text-xs text-[#5B6B79]">{routeSummary}</p>
        </div>

        {/* Active / peak metric pill */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D9E2E8] bg-[#F4F6F8] px-3 py-2 text-xs">
          <span className="font-semibold text-[#23303D]">
            {inspected.label ?? formatRouteEta(inspected.eta)}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 font-semibold ${inspectedLevel.badgeClass}`}
          >
            Score {inspected.fog_score.toFixed(2)} ({inspectedLevel.label})
          </span>
          <span className="inline-flex items-center gap-1 text-[#5B6B79]">
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {formatVisibility(inspected.visibility_m)}
          </span>
        </div>
      </div>

      {/* Responsive CSS bar chart with dense-fog threshold line */}
      <div className="mt-5">
        <div className="relative h-44 rounded-xl border border-[#E6EEF2] bg-[#F4F6F8]/60 px-3 pb-3 pt-6 sm:px-5">
          {/* Dense fog threshold line at 0.70 */}
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#A64B3B]/70"
            style={{ bottom: "calc(70% - 12px)" }}
            aria-hidden="true"
          >
            <span className="absolute -top-4 right-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-[#84382A]">
              Dense fog (0.70)
            </span>
          </div>

          <div className="relative z-10 flex h-full items-end justify-between gap-1.5 sm:gap-3">
            {points.map((point, index) => {
              const heightPct = Math.max(8, Math.round(Math.min(1, point.fog_score) * 100));
              const level = getFogLevel(point.fog_score);
              const isSelected = activeIndex === index || (activeIndex === null && point === peakPoint);
              const timeLabel = point.label ?? formatRouteEta(point.eta);

              return (
                <button
                  key={`${point.eta}-${index}`}
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`${timeLabel}: fog score ${point.fog_score.toFixed(2)}, visibility ${formatVisibility(
                    point.visibility_m
                  )}`}
                  className="group flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
                >
                  <span className="mb-1 text-[10px] font-semibold tabular-nums text-[#5B6B79] group-hover:text-[#23303D]">
                    {point.fog_score.toFixed(2)}
                  </span>
                  <div
                    className={`w-full max-w-[44px] rounded-t-lg transition-all duration-200 ${
                      isSelected ? "ring-2 ring-[#3B6E8C] ring-offset-1" : "opacity-85 hover:opacity-100"
                    }`}
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: level.barColor,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* X-axis labels */}
        <div className="mt-2 flex items-start justify-between gap-1.5 px-3 sm:gap-3 sm:px-5">
          {points.map((point, index) => (
            <div
              key={`lbl-${point.eta}-${index}`}
              className="flex-1 truncate text-center text-[10px] font-medium text-[#5B6B79] sm:text-xs"
            >
              {point.label ?? formatRouteEta(point.eta)}
              <div className="hidden text-[10px] text-[#7B8B99] sm:block">
                {formatVisibility(point.visibility_m)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E6EEF2] pt-3 text-[11px] text-[#5B6B79]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#3E8B67]" aria-hidden="true" />
          Low (&lt;0.30)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#5C8AA6]" aria-hidden="true" />
          Moderate (0.30–0.49)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#C0842A]" aria-hidden="true" />
          High (0.50–0.69)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#A64B3B]" aria-hidden="true" />
          Very High (≥0.70)
        </span>
      </div>
    </section>
  );
}
