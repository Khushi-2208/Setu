import { createClient } from "@supabase/supabase-js";
import type { NearbyPlace, RouteOption, RouteSamplePoint } from "@/types/setu";
import {
  computeFogRisk,
  fetchWeatherForCoordinates,
  geocodePlace,
  getFogRiskLevel,
  ToolHttpError,
  type GeocodedLocation,
} from "@/server/tools/fog";

const REQUEST_TIMEOUT_MS = 10000;
const ROUTE_SAMPLE_COUNT = 5;

interface OsrmRoute {
  distance: number; // meters
  duration: number; // seconds
  geometry: {
    type: "LineString";
    coordinates: [number, number][];
  };
  legs?: Array<{
    summary?: string;
  }>;
}

interface OsrmResponse {
  code: string;
  message?: string;
  routes?: OsrmRoute[];
}

interface TomTomRoute {
  summary: {
    lengthInMeters: number;
    travelTimeInSeconds: number;
    trafficDelayInSeconds?: number;
  };
}

interface TomTomResponse {
  routes?: TomTomRoute[];
}

/**
 * Route cost function from Implementation Guide Section 10.
 * Lowest cost wins: Cost = T + D + 60F + 15R.
 */
export function computeRouteCost(params: {
  minutes: number;
  trafficDelay: number;
  fogScores: number[];
  reportsCount: number;
}): number {
  const maxFog = params.fogScores.length > 0 ? Math.max(...params.fogScores) : 0;
  return params.minutes + params.trafficDelay + 60 * maxFog + 15 * params.reportsCount;
}

function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

async function fetchJsonWithTimeout<T>(url: string | URL, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ToolHttpError("Routing/places service request timed out", 504);
    }
    throw new ToolHttpError("Unable to reach routing/places service", 502);
  }

  if (!response.ok) {
    const status = response.status === 429 ? 429 : 502;
    throw new ToolHttpError(`Upstream service returned HTTP ${response.status}`, status);
  }

  return (await response.json()) as T;
}

async function fetchOsrmRoutes(
  fromLoc: GeocodedLocation,
  toLoc: GeocodedLocation
): Promise<OsrmRoute[]> {
  const baseUrl = (process.env.OSRM_BASE_URL || "https://router.project-osrm.org").replace(
    /\/+$/,
    ""
  );
  const coords = `${fromLoc.lon},${fromLoc.lat};${toLoc.lon},${toLoc.lat}`;
  const url = `${baseUrl}/route/v1/driving/${coords}?alternatives=true&overview=full&geometries=geojson&steps=false`;

  const data = await fetchJsonWithTimeout<OsrmResponse>(url);
  if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
    throw new ToolHttpError(
      data.message || "No drivable road routes found between origin and destination",
      404
    );
  }

  return data.routes;
}

async function fetchTomTomTrafficDelays(
  fromLoc: GeocodedLocation,
  toLoc: GeocodedLocation
): Promise<{ available: boolean; routes: TomTomRoute[] }> {
  const apiKey = process.env.TOMTOM_API_KEY?.trim();
  if (!apiKey) {
    return { available: false, routes: [] };
  }

  try {
    const url = new URL(
      `https://api.tomtom.com/routing/1/calculateRoute/${fromLoc.lat},${fromLoc.lon}:${toLoc.lat},${toLoc.lon}/json`
    );
    url.searchParams.set("key", apiKey);
    url.searchParams.set("traffic", "true");
    url.searchParams.set("maxAlternatives", "2");
    url.searchParams.set("routeType", "fastest");

    const data = await fetchJsonWithTimeout<TomTomResponse>(url);
    if (!data.routes || data.routes.length === 0) {
      return { available: false, routes: [] };
    }
    return { available: true, routes: data.routes };
  } catch (error) {
    console.warn("TomTom traffic fallback to OSRM-only:", error);
    return { available: false, routes: [] };
  }
}

function matchTrafficDelayMinutes(
  osrmDistanceMeters: number,
  tomtom: { available: boolean; routes: TomTomRoute[] }
): { delayMinutes: number; source: string } {
  if (!tomtom.available || tomtom.routes.length === 0) {
    return { delayMinutes: 0, source: "Unavailable (OSRM free-flow estimate)" };
  }

  let best = tomtom.routes[0];
  let bestDiff = Math.abs(best.summary.lengthInMeters - osrmDistanceMeters);
  for (const candidate of tomtom.routes.slice(1)) {
    const diff = Math.abs(candidate.summary.lengthInMeters - osrmDistanceMeters);
    if (diff < bestDiff) {
      best = candidate;
      bestDiff = diff;
    }
  }

  const delaySeconds = best.summary.trafficDelayInSeconds ?? 0;
  return {
    delayMinutes: Math.max(0, Math.round(delaySeconds / 60)),
    source: "TomTom Traffic",
  };
}

function sampleCoordinatesAlongRoute(
  coordinates: [number, number][],
  count = ROUTE_SAMPLE_COUNT
): Array<{ lat: number; lon: number; fraction: number }> {
  if (coordinates.length === 0) return [];
  if (coordinates.length === 1) {
    return [{ lon: coordinates[0][0], lat: coordinates[0][1], fraction: 0 }];
  }

  const targetCount = Math.min(count, coordinates.length);
  const samples: Array<{ lat: number; lon: number; fraction: number }> = [];

  for (let i = 0; i < targetCount; i++) {
    const fraction = targetCount === 1 ? 0 : i / (targetCount - 1);
    const idx = Math.min(
      coordinates.length - 1,
      Math.round(fraction * (coordinates.length - 1))
    );
    const [lon, lat] = coordinates[idx];
    samples.push({ lat, lon, fraction });
  }

  return samples;
}

async function getRelevantCrowdReportCount(
  fromQuery: string,
  toQuery: string,
  fromName: string,
  toName: string
): Promise<number> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    return 0;
  }

  try {
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false },
    });

    const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("crowd_reports")
      .select("station, text, votes")
      .gte("created_at", sixHoursAgo)
      .gte("votes", -2)
      .limit(100);

    if (error || !data) {
      return 0;
    }

    const keywords = [fromQuery, toQuery, fromName, toName]
      .flatMap((s) => s.split(/[\s,]+/))
      .map((w) => w.trim().toLowerCase())
      .filter((w) => w.length >= 3);

    const uniqueKeywords = Array.from(new Set(keywords));
    if (uniqueKeywords.length === 0) return 0;

    return data.filter((row) => {
      const haystack = `${row.station ?? ""} ${row.text ?? ""}`.toLowerCase();
      return uniqueKeywords.some((kw) => haystack.includes(kw));
    }).length;
  } catch (error) {
    console.warn("Unable to read crowd_reports from Supabase:", error);
    return 0;
  }
}

function buildRouteGuidance(params: {
  rank: number;
  maxFogScore: number;
  minVisibilityM: number;
  durationMinutes: number;
  trafficDelayMinutes: number;
}): { recommendation: string; advisory?: string } {
  const { rank, maxFogScore, minVisibilityM, durationMinutes, trafficDelayMinutes } = params;

  if (maxFogScore >= 0.75 || minVisibilityM < 200) {
    return {
      recommendation:
        rank === 1
          ? "Lowest calculated cost, but DO NOT treat as safe: extreme fog risk along this route."
          : `Alternative #${rank}: hazardous fog conditions expected along this corridor.`,
      advisory:
        "DANGER: Very dense fog (< 200 m visibility or extreme fog risk) expected on this route. Strongly consider delaying road travel or switching to train.",
    };
  }

  if (maxFogScore >= 0.5) {
    return {
      recommendation:
        rank === 1
          ? `Best ranked option (#1, ~${durationMinutes + trafficDelayMinutes} min), but high fog caution required.`
          : `Alternative #${rank} (~${durationMinutes + trafficDelayMinutes} min) with high fog risk.`,
      advisory:
        "CAUTION: High fog risk stretch expected. Use fog lights, reduce speed, and avoid overtaking.",
    };
  }

  if (maxFogScore >= 0.25) {
    return {
      recommendation:
        rank === 1
          ? `Recommended route (#1 by cost, ~${durationMinutes + trafficDelayMinutes} min) with moderate fog risk.`
          : `Alternative #${rank} (~${durationMinutes + trafficDelayMinutes} min) with moderate fog risk.`,
      advisory: "Moderate fog risk on parts of the route; monitor visibility before departure.",
    };
  }

  return {
    recommendation:
      rank === 1
        ? `Recommended route (#1 by cost, ~${durationMinutes + trafficDelayMinutes} min) with low fog risk.`
        : `Alternative #${rank} (~${durationMinutes + trafficDelayMinutes} min) with low fog risk.`,
  };
}

export async function planFogSafeRoutes(
  from: string,
  to: string,
  departTime?: string
): Promise<RouteOption[]> {
  let departureMs = Date.now();
  if (departTime && departTime.trim()) {
    const parsed = Date.parse(departTime.trim());
    if (Number.isNaN(parsed)) {
      throw new ToolHttpError(`Invalid depart_time parameter: ${departTime}`, 400);
    }
    departureMs = parsed;
  }

  const [fromLoc, toLoc] = await Promise.all([geocodePlace(from), geocodePlace(to)]);

  if (haversineDistanceMeters(fromLoc.lat, fromLoc.lon, toLoc.lat, toLoc.lon) < 200) {
    throw new ToolHttpError("Origin and destination are identical or too close to route", 400);
  }

  const [osrmRoutes, tomtomResult, reportsCount] = await Promise.all([
    fetchOsrmRoutes(fromLoc, toLoc),
    fetchTomTomTrafficDelays(fromLoc, toLoc),
    getRelevantCrowdReportCount(from, to, fromLoc.name, toLoc.name),
  ]);

  // Prepare sampled points across all routes so Open-Meteo can be queried in a single batch
  const routeInputs = osrmRoutes.map((route, idx) => {
    const durationMinutes = Math.max(1, Math.round(route.duration / 60));
    const traffic = matchTrafficDelayMinutes(route.distance, tomtomResult);
    const totalSeconds = route.duration + traffic.delayMinutes * 60;
    const rawSamples = sampleCoordinatesAlongRoute(route.geometry.coordinates);

    const pointsWithEta = rawSamples.map((pt) => ({
      ...pt,
      etaIso: new Date(departureMs + pt.fraction * totalSeconds * 1000).toISOString(),
    }));

    return {
      idx,
      route,
      durationMinutes,
      traffic,
      pointsWithEta,
    };
  });

  const flatWeatherQueries = routeInputs.flatMap((r) =>
    r.pointsWithEta.map((p) => ({
      lat: p.lat,
      lon: p.lon,
      targetTimeIso: p.etaIso,
    }))
  );

  const weatherSamples = await fetchWeatherForCoordinates(flatWeatherQueries);

  let cursor = 0;
  const evaluatedRoutes: RouteOption[] = routeInputs.map((item) => {
    const sampledPoints: RouteSamplePoint[] = [];
    const fogScores: number[] = [];
    const visibilities: number[] = [];

    for (const pt of item.pointsWithEta) {
      const weather = weatherSamples[cursor++];
      const fog = computeFogRisk({
        place: `${pt.lat.toFixed(2)}, ${pt.lon.toFixed(2)}`,
        visibilityM: weather.visibilityM,
        tempC: weather.tempC,
        dewPointC: weather.dewPointC,
        windKmh: weather.windKmh,
        month: weather.month,
        hour: weather.hour,
      });

      fogScores.push(fog.score);
      visibilities.push(weather.visibilityM);
      sampledPoints.push({
        lat: pt.lat,
        lon: pt.lon,
        eta: pt.etaIso,
        fog_score: fog.score,
        visibility_m: weather.visibilityM,
      });
    }

    const maxFogScore = fogScores.length > 0 ? Math.max(...fogScores) : 0;
    const minVisibilityM =
      visibilities.length > 0 ? Math.min(...visibilities) : Number.POSITIVE_INFINITY;
    const totalCost = Number(
      computeRouteCost({
        minutes: item.durationMinutes,
        trafficDelay: item.traffic.delayMinutes,
        fogScores,
        reportsCount,
      }).toFixed(2)
    );

    const legSummary = item.route.legs?.[0]?.summary?.trim();
    const distanceKm = Number((item.route.distance / 1000).toFixed(1));
    const routeLabel = legSummary
      ? `${fromLoc.name} → ${toLoc.name} via ${legSummary} (${distanceKm} km)`
      : `${fromLoc.name} → ${toLoc.name} (${distanceKm} km)`;

    return {
      id: `osrm-route-${item.idx + 1}`,
      summary: routeLabel,
      distance_km: distanceKm,
      duration_minutes: item.durationMinutes,
      traffic_delay_minutes: item.traffic.delayMinutes,
      max_fog_score: maxFogScore,
      fog_risk_level: getFogRiskLevel(maxFogScore),
      crowd_reports_count: reportsCount,
      total_cost: totalCost,
      traffic_source: item.traffic.source,
      geometry: item.route.geometry,
      sampled_points: sampledPoints,
      // Temporary tag for guidance generation after sorting
      _minVisibilityM: minVisibilityM,
    } as RouteOption & { _minVisibilityM: number };
  });

  evaluatedRoutes.sort((a, b) => a.total_cost - b.total_cost);

  return evaluatedRoutes.map((route, index) => {
    const rank = index + 1;
    const internal = route as RouteOption & { _minVisibilityM?: number };
    const minVis = internal._minVisibilityM ?? Number.POSITIVE_INFINITY;
    delete internal._minVisibilityM;

    const guidance = buildRouteGuidance({
      rank,
      maxFogScore: route.max_fog_score,
      minVisibilityM: minVis,
      durationMinutes: route.duration_minutes,
      trafficDelayMinutes: route.traffic_delay_minutes,
    });

    return {
      ...route,
      rank,
      recommendation: guidance.recommendation,
      ...(guidance.advisory ? { advisory: guidance.advisory } : {}),
    };
  });
}

type NearbyCategory = NearbyPlace["category"];

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
  remark?: string;
}

const NEARBY_NOTICE =
  "OpenStreetMap coverage may be incomplete in India. Please also ask station staff.";
const NEARBY_RADIUS_M = 1500;
const NEARBY_MAX_RESULTS = 40;

const CATEGORY_DEFAULT_LABELS: Record<NearbyCategory, string> = {
  toilets: "Public Toilet",
  pharmacy: "Pharmacy",
  restaurant: "Restaurant",
  taxi: "Taxi Stand",
  waiting_room: "Waiting Room",
};

function parseNearbyCategories(type: string): NearbyCategory[] {
  const normalized = type.trim().toLowerCase();
  if (!normalized || normalized === "all") {
    return ["toilets", "pharmacy", "restaurant", "taxi"];
  }

  const aliases: Record<string, NearbyCategory> = {
    toilet: "toilets",
    toilets: "toilets",
    restroom: "toilets",
    restrooms: "toilets",
    pharmacy: "pharmacy",
    pharmacies: "pharmacy",
    medical: "pharmacy",
    restaurant: "restaurant",
    restaurants: "restaurant",
    food: "restaurant",
    taxi: "taxi",
    taxis: "taxi",
    cab: "taxi",
    waiting_room: "waiting_room",
  };

  const mapped = aliases[normalized];
  if (!mapped) {
    throw new ToolHttpError(
      `Unsupported nearby service type "${type}". Use all, toilets, pharmacy, restaurant, or taxi.`,
      400
    );
  }

  return [mapped];
}

function buildOverpassQuery(lat: number, lon: number, categories: NearbyCategory[]): string {
  const amenities = categories.filter((c) => c !== "waiting_room");
  const clauses: string[] = [];

  if (amenities.length > 0) {
    const regex = `^(${amenities.join("|")})$`;
    clauses.push(`node["amenity"~"${regex}"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
    clauses.push(`way["amenity"~"${regex}"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
  }

  if (categories.includes("waiting_room")) {
    clauses.push(`node["railway"="waiting_room"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
    clauses.push(`way["railway"="waiting_room"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
    clauses.push(`node["amenity"="waiting_room"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
    clauses.push(`way["amenity"="waiting_room"](around:${NEARBY_RADIUS_M},${lat},${lon});`);
  }

  return `[out:json][timeout:10][maxsize:5000000];(${clauses.join("")});out center tags 60;`;
}

const OVERPASS_ENDPOINTS = Array.from(
  new Set(
    [
      process.env.OVERPASS_API_URL?.trim(),
      "https://overpass-api.de/api/interpreter",
      "https://overpass.private.coffee/api/interpreter",
      "https://lz4.overpass-api.de/api/interpreter",
      "https://z.overpass-api.de/api/interpreter",
      "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    ].filter((u): u is string => Boolean(u))
  )
);

const OVERPASS_REQUEST_TIMEOUT_MS = 15000; // exceeds Overpass [timeout:10] to avoid premature aborts
const OVERPASS_BASE_BACKOFF_MS = 30000; // 30s -> 60s -> 120s
const OVERPASS_MAX_BACKOFF_MS = 120000;
const OVERPASS_MAX_RETRIES = 3;
const OVERPASS_JITTER_MAX_MS = 2000;
const OVERPASS_USER_AGENT = "Setu-Fog-Journey-Copilot/0.1 (+https://github.com/Khushi-2208/Setu)";
const TRANSIENT_OVERPASS_STATUSES = new Set([429, 502, 503, 504]);
const NEARBY_CACHE_TTL_MS = 10 * 60 * 1000; // fresh for 10 minutes
const NEARBY_CACHE_STALE_MS = 6 * 60 * 60 * 1000; // serve stale data on upstream failure
const NEARBY_CACHE_MAX_ENTRIES = 200;

const overpassCache = new Map<string, { at: number; data: OverpassResponse }>();

function getCachedOverpass(key: string, maxAgeMs: number): OverpassResponse | null {
  const hit = overpassCache.get(key);
  if (!hit || Date.now() - hit.at > maxAgeMs) return null;
  return hit.data;
}

function setCachedOverpass(key: string, data: OverpassResponse) {
  if (overpassCache.size >= NEARBY_CACHE_MAX_ENTRIES) {
    const oldest = overpassCache.keys().next().value;
    if (oldest !== undefined) overpassCache.delete(oldest);
  }
  overpassCache.set(key, { at: Date.now(), data });
}

function parseRetryAfterMs(headerValue: string | null): number | null {
  if (!headerValue) return null;
  const trimmed = headerValue.trim();
  if (!trimmed) return null;

  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.round(seconds * 1000);
  }

  const targetTimestamp = Date.parse(trimmed);
  if (!Number.isNaN(targetTimestamp)) {
    return Math.max(0, targetTimestamp - Date.now());
  }

  return null;
}

function computeBackoffWithJitterMs(retryIndex: number, minWaitMs = 0): number {
  const exponentialMs = Math.min(
    OVERPASS_BASE_BACKOFF_MS * 2 ** retryIndex,
    OVERPASS_MAX_BACKOFF_MS
  );
  const boundedBaseMs = Math.min(Math.max(exponentialMs, minWaitMs), OVERPASS_MAX_BACKOFF_MS);
  const jitterMs = Math.floor(Math.random() * OVERPASS_JITTER_MAX_MS);
  return boundedBaseMs + jitterMs;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function queryOverpass(query: string): Promise<OverpassResponse> {
  const retryableEndpoints = new Set(OVERPASS_ENDPOINTS);
  const endpointCooldownUntil = new Map<string, number>();
  let lastError: ToolHttpError | null = null;

  for (let round = 0; round <= OVERPASS_MAX_RETRIES; round++) {
    for (const endpoint of OVERPASS_ENDPOINTS) {
      if (!retryableEndpoints.has(endpoint)) {
        continue;
      }

      const cooldownUntil = endpointCooldownUntil.get(endpoint) ?? 0;
      if (cooldownUntil > Date.now()) {
        continue;
      }

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
            "User-Agent": OVERPASS_USER_AGENT,
          },
          body: new URLSearchParams({ data: query }).toString(),
          cache: "no-store",
          signal: AbortSignal.timeout(OVERPASS_REQUEST_TIMEOUT_MS),
        });

        if (TRANSIENT_OVERPASS_STATUSES.has(res.status)) {
          const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
          if (retryAfterMs !== null) {
            if (retryAfterMs > OVERPASS_MAX_BACKOFF_MS) {
              // Avoid sleeping beyond the bounded ceiling or hammering a long-throttled mirror
              retryableEndpoints.delete(endpoint);
            } else {
              endpointCooldownUntil.set(endpoint, Date.now() + retryAfterMs);
            }
          }

          lastError = new ToolHttpError(
            res.status === 429
              ? "Overpass API rate limit reached; try again shortly"
              : `Overpass API temporarily unavailable (HTTP ${res.status})`,
            res.status
          );
          continue;
        }

        if (!res.ok) {
          // Permanent client/request rejection (e.g. 400, 406): do not retry this endpoint
          retryableEndpoints.delete(endpoint);
          lastError = new ToolHttpError(`Overpass API rejected request (HTTP ${res.status})`, 502);
          continue;
        }

        const rawText = await res.text();
        let parsed: OverpassResponse;
        try {
          parsed = JSON.parse(rawText) as OverpassResponse;
        } catch {
          // Overpass sometimes returns HTTP 200 with an XML/HTML runtime error page
          lastError = new ToolHttpError("Overpass API returned non-JSON error response", 502);
          continue;
        }

        if (
          parsed.remark &&
          /timed out|runtime error/i.test(parsed.remark) &&
          !parsed.elements?.length
        ) {
          lastError = new ToolHttpError(`Overpass API error: ${parsed.remark}`, 504);
          continue;
        }

        return parsed;
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError")
        ) {
          lastError = new ToolHttpError("Overpass API request timed out", 504);
        } else {
          lastError = new ToolHttpError("Unable to reach Overpass API", 502);
        }
      }
    }

    if (retryableEndpoints.size === 0 || round === OVERPASS_MAX_RETRIES) {
      break;
    }

    const now = Date.now();
    let minWaitForNextRoundMs = Number.POSITIVE_INFINITY;
    for (const endpoint of retryableEndpoints) {
      const remaining = Math.max(0, (endpointCooldownUntil.get(endpoint) ?? 0) - now);
      minWaitForNextRoundMs = Math.min(minWaitForNextRoundMs, remaining);
    }

    const delayMs = computeBackoffWithJitterMs(
      round,
      Number.isFinite(minWaitForNextRoundMs) ? minWaitForNextRoundMs : 0
    );
    await sleep(delayMs);
  }

  throw (
    lastError ??
    new ToolHttpError(
      "All Overpass API providers failed while fetching nearby places. Please try again shortly.",
      502
    )
  );
}

function resolveElementCategory(tags?: Record<string, string>): NearbyCategory | null {
  if (!tags) return null;
  if (tags.amenity === "toilets") return "toilets";
  if (tags.amenity === "pharmacy") return "pharmacy";
  if (tags.amenity === "restaurant") return "restaurant";
  if (tags.amenity === "taxi") return "taxi";
  if (tags.amenity === "waiting_room" || tags.railway === "waiting_room") return "waiting_room";
  return null;
}

export async function findNearbyServices(
  place: string,
  type = "all",
  coords?: { lat: number; lon: number }
): Promise<{ notice: string; places: NearbyPlace[] }> {
  const categories = parseNearbyCategories(type);

  let centerLat: number;
  let centerLon: number;

  if (coords) {
    if (
      !Number.isFinite(coords.lat) ||
      !Number.isFinite(coords.lon) ||
      coords.lat < -90 ||
      coords.lat > 90 ||
      coords.lon < -180 ||
      coords.lon > 180
    ) {
      throw new ToolHttpError("Invalid lat/lon coordinates", 400);
    }
    centerLat = coords.lat;
    centerLon = coords.lon;
  } else {
    const location = await geocodePlace(place);
    centerLat = location.lat;
    centerLon = location.lon;
  }

  const query = buildOverpassQuery(centerLat, centerLon, categories);
  // Round coordinates (~110 m) so nearby searches share a cache entry.
  const cacheKey = `${centerLat.toFixed(3)},${centerLon.toFixed(3)}:${[...categories].sort().join("|")}`;

  let data = getCachedOverpass(cacheKey, NEARBY_CACHE_TTL_MS);
  if (!data) {
    try {
      data = await queryOverpass(query);
      setCachedOverpass(cacheKey, data);
    } catch (error) {
      // Upstream is down/slow: fall back to older cached data if we have any.
      const stale = getCachedOverpass(cacheKey, NEARBY_CACHE_STALE_MS);
      if (!stale) throw error;
      data = stale;
    }
  }
  const elements = data.elements ?? [];

  if (elements.length === 0) {
    return { notice: NEARBY_NOTICE, places: [] };
  }

  const seen = new Set<string>();
  const places: NearbyPlace[] = [];

  for (const el of elements) {
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (lat === undefined || lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }

    const category = resolveElementCategory(el.tags);
    if (!category || !categories.includes(category)) {
      continue;
    }

    const name =
      el.tags?.name?.trim() ||
      el.tags?.["name:en"]?.trim() ||
      el.tags?.operator?.trim() ||
      CATEGORY_DEFAULT_LABELS[category];

    const dedupeKey = `${category}:${name.toLowerCase()}:${lat.toFixed(4)}:${lon.toFixed(4)}`;
    if (seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);

    places.push({
      id: `${el.type}-${el.id}`,
      name,
      category,
      distance_m: haversineDistanceMeters(centerLat, centerLon, lat, lon),
      lat,
      lon,
    });
  }

  places.sort((a, b) => a.distance_m - b.distance_m);

  return {
    notice: NEARBY_NOTICE,
    places: places.slice(0, NEARBY_MAX_RESULTS),
  };
}
