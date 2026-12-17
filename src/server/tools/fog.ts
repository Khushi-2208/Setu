import type { FogRiskResponse } from "@/types/setu";

/**
 * Computes an explainable fog risk score (0 to 1) from Open-Meteo metrics.
 * Track 5 owns live Open-Meteo integration and route-point sampling.
 */
export function computeFogRisk(params: {
  place: string;
  visibilityM: number;
  tempC: number;
  dewPointC: number;
  windKmh: number;
  month: number;
  hour: number;
}): FogRiskResponse {
  let score = 0;
  const reasons: string[] = [];

  if (params.visibilityM < 200) {
    score += 0.5;
    reasons.push("visibility below 200 m");
  } else if (params.visibilityM < 1000) {
    score += 0.3;
    reasons.push("visibility below 1 km");
  }

  if (params.tempC - params.dewPointC <= 2) {
    score += 0.2;
    reasons.push("air near saturation");
  }

  if (params.windKmh < 6) {
    score += 0.1;
    reasons.push("calm wind");
  }

  if ((params.month === 12 || params.month === 1) && (params.hour >= 22 || params.hour <= 9)) {
    score += 0.2;
    reasons.push("peak fog season and hours");
  }

  return {
    place: params.place,
    score: Number(Math.min(score, 1).toFixed(2)),
    reasons,
    visibility_m: params.visibilityM,
    temperature_c: params.tempC,
    dew_point_c: params.dewPointC,
    wind_kmh: params.windKmh,
    source: "Open-Meteo (stub fallback)",
    fetched_at: new Date().toISOString(),
  };
}
