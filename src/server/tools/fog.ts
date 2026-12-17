import type { FogRiskLevel, FogRiskResponse } from "@/types/setu";

export class ToolHttpError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = "ToolHttpError";
    this.statusCode = statusCode;
  }
}

export interface GeocodedLocation {
  name: string;
  lat: number;
  lon: number;
}

export interface WeatherSample {
  visibilityM: number;
  tempC: number;
  dewPointC: number;
  windKmh: number;
  month: number;
  hour: number;
  matchedTime: string;
}

interface OpenMeteoGeocodingResult {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
}

interface OpenMeteoGeocodingResponse {
  results?: OpenMeteoGeocodingResult[];
}

interface NominatimResult {
  display_name?: string;
  name?: string;
  lat: string;
  lon: string;
}

interface OpenMeteoWeatherPointResponse {
  utc_offset_seconds?: number;
  current?: {
    time: string;
    temperature_2m: number | null;
    dew_point_2m: number | null;
    visibility: number | null;
    wind_speed_10m: number | null;
  };
  hourly?: {
    time: string[];
    temperature_2m: Array<number | null>;
    dew_point_2m: Array<number | null>;
    visibility: Array<number | null>;
    wind_speed_10m: Array<number | null>;
  };
}

const REQUEST_TIMEOUT_MS = 8000;
const SETU_USER_AGENT = "SetuFogCopilot/0.1 (https://github.com/Khushi-2208/Setu)";

export function getFogRiskLevel(score: number): FogRiskLevel {
  if (score >= 0.75) return "Very High";
  if (score >= 0.5) return "High";
  if (score >= 0.25) return "Moderate";
  return "Low";
}

export function computeFogRisk(params: {
  place: string;
  visibilityM: number;
  tempC: number;
  dewPointC: number;
  windKmh: number;
  month: number;
  hour: number;
  coordinates?: { lat: number; lon: number };
  targetTime?: string;
}): FogRiskResponse {
  let score = 0;
  const reasons: string[] = [];

  if (params.visibilityM < 200) {
    score += 0.5;
    reasons.push("Visibility below 200 m (very dense fog)");
  } else if (params.visibilityM < 1000) {
    score += 0.3;
    reasons.push("Visibility below 1 km (foggy conditions)");
  }

  if (params.tempC - params.dewPointC <= 2) {
    score += 0.2;
    reasons.push("Air temperature is close to dew point (near saturation)");
  }

  if (params.windKmh < 6) {
    score += 0.1;
    reasons.push("Low wind speed (< 6 km/h) supports fog formation");
  }

  if (
    (params.month === 12 || params.month === 1) &&
    (params.hour >= 22 || params.hour <= 9)
  ) {
    score += 0.2;
    reasons.push("Winter fog season and fog-prone hours (22:00–09:00)");
  }

  if (reasons.length === 0) {
    reasons.push("Current weather conditions indicate low fog risk");
  }

  const normalizedScore = Number(Math.min(Math.max(score, 0), 1).toFixed(2));

  return {
    place: params.place,
    score: normalizedScore,
    risk_level: getFogRiskLevel(normalizedScore),
    reasons,
    visibility_m: params.visibilityM,
    temperature_c: params.tempC,
    dew_point_c: params.dewPointC,
    wind_kmh: params.windKmh,
    ...(params.coordinates ? { coordinates: params.coordinates } : {}),
    ...(params.targetTime ? { target_time: params.targetTime } : {}),
    source: "Open-Meteo",
    fetched_at: new Date().toISOString(),
  };
}

function parseCoordinatePair(input: string): GeocodedLocation | null {
  const match = input.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lon = Number(match[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new ToolHttpError(`Invalid coordinates: ${input}`, 400);
  }

  return {
    name: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    lat,
    lon,
  };
}

async function fetchWithTimeout(url: string | URL, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ToolHttpError("Upstream weather or geocoding request timed out", 504);
    }
    throw new ToolHttpError("Unable to reach upstream weather or geocoding service", 502);
  }
}

async function geocodeWithOpenMeteo(place: string): Promise<GeocodedLocation | null> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", place);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");

  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as OpenMeteoGeocodingResponse;
  const hit = data.results?.[0];
  if (!hit || !Number.isFinite(hit.latitude) || !Number.isFinite(hit.longitude)) {
    return null;
  }

  return {
    name: `${hit.name}${hit.country ? `, ${hit.country}` : ""}`,
    lat: hit.latitude,
    lon: hit.longitude,
  };
}

async function geocodeWithNominatim(place: string): Promise<GeocodedLocation | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", place);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "1");
  url.searchParams.set("accept-language", "en");

  const res = await fetchWithTimeout(url, {
    headers: {
      "User-Agent": SETU_USER_AGENT,
    },
  });
  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as NominatimResult[];
  const hit = data[0];
  if (!hit) return null;

  const lat = Number(hit.lat);
  const lon = Number(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }

  const shortName = hit.display_name ? hit.display_name.split(",").slice(0, 2).join(",").trim() : place;
  return {
    name: hit.name || shortName || place,
    lat,
    lon,
  };
}

export async function geocodePlace(place: string): Promise<GeocodedLocation> {
  const trimmed = place.trim();
  if (!trimmed) {
    throw new ToolHttpError("Place name is required", 400);
  }

  const directCoords = parseCoordinatePair(trimmed);
  if (directCoords) {
    return directCoords;
  }

  // Specific stations, airports, or multi-word landmarks resolve better via Nominatim first
  const looksSpecific =
    /\b(station|railway|airport|terminal|junction|isbt|chowk|hospital|road|sector)\b/i.test(trimmed) ||
    trimmed.split(/\s+/).length >= 3;

  const primary = looksSpecific ? geocodeWithNominatim : geocodeWithOpenMeteo;
  const fallback = looksSpecific ? geocodeWithOpenMeteo : geocodeWithNominatim;

  const firstHit = await primary(trimmed);
  if (firstHit) return firstHit;

  const secondHit = await fallback(trimmed);
  if (secondHit) return secondHit;

  throw new ToolHttpError(`Location not found: ${trimmed}`, 404);
}

function parseLocalIsoParts(isoLocalTime: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const match = isoLocalTime.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
      hour: Number(match[4]),
      minute: Number(match[5]),
    };
  }

  const parsed = new Date(isoLocalTime);
  return {
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth() + 1,
    day: parsed.getUTCDate(),
    hour: parsed.getUTCHours(),
    minute: parsed.getUTCMinutes(),
  };
}

function localTimestampToUtcMs(isoLocalTime: string, utcOffsetSeconds: number): number {
  const parts = parseLocalIsoParts(isoLocalTime);
  return (
    Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) -
    utcOffsetSeconds * 1000
  );
}

function extractWeatherSample(
  pointData: OpenMeteoWeatherPointResponse,
  targetTimeIso?: string
): WeatherSample {
  const utcOffset = pointData.utc_offset_seconds ?? 0;

  if (!targetTimeIso && pointData.current) {
    const c = pointData.current;
    if (
      c.visibility !== null &&
      c.temperature_2m !== null &&
      c.dew_point_2m !== null &&
      c.wind_speed_10m !== null &&
      Number.isFinite(c.visibility) &&
      Number.isFinite(c.temperature_2m) &&
      Number.isFinite(c.dew_point_2m) &&
      Number.isFinite(c.wind_speed_10m)
    ) {
      const parts = parseLocalIsoParts(c.time);
      return {
        visibilityM: c.visibility,
        tempC: c.temperature_2m,
        dewPointC: c.dew_point_2m,
        windKmh: c.wind_speed_10m,
        month: parts.month,
        hour: parts.hour,
        matchedTime: c.time,
      };
    }
  }

  const hourly = pointData.hourly;
  if (!hourly || !hourly.time.length) {
    throw new ToolHttpError("Incomplete weather data received from Open-Meteo", 502);
  }

  const targetMs = targetTimeIso ? Date.parse(targetTimeIso) : Date.now();
  let bestIdx = -1;
  let bestDiff = Number.POSITIVE_INFINITY;

  for (let i = 0; i < hourly.time.length; i++) {
    const vis = hourly.visibility[i];
    const temp = hourly.temperature_2m[i];
    const dew = hourly.dew_point_2m[i];
    const wind = hourly.wind_speed_10m[i];

    if (
      vis === null ||
      temp === null ||
      dew === null ||
      wind === null ||
      !Number.isFinite(vis) ||
      !Number.isFinite(temp) ||
      !Number.isFinite(dew) ||
      !Number.isFinite(wind)
    ) {
      continue;
    }

    const slotUtcMs = localTimestampToUtcMs(hourly.time[i], utcOffset);
    const diff = Math.abs(slotUtcMs - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) {
    throw new ToolHttpError("Open-Meteo returned incomplete hourly weather metrics", 502);
  }

  const matchedTime = hourly.time[bestIdx];
  const parts = parseLocalIsoParts(matchedTime);

  return {
    visibilityM: hourly.visibility[bestIdx] as number,
    tempC: hourly.temperature_2m[bestIdx] as number,
    dewPointC: hourly.dew_point_2m[bestIdx] as number,
    windKmh: hourly.wind_speed_10m[bestIdx] as number,
    month: parts.month,
    hour: parts.hour,
    matchedTime,
  };
}

export async function fetchWeatherForCoordinates(
  points: Array<{ lat: number; lon: number; targetTimeIso?: string }>
): Promise<WeatherSample[]> {
  if (points.length === 0) return [];

  for (const p of points) {
    if (
      !Number.isFinite(p.lat) ||
      !Number.isFinite(p.lon) ||
      p.lat < -90 ||
      p.lat > 90 ||
      p.lon < -180 ||
      p.lon > 180
    ) {
      throw new ToolHttpError(`Invalid coordinates provided: (${p.lat}, ${p.lon})`, 400);
    }
  }

  const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast");
  weatherUrl.searchParams.set("latitude", points.map((p) => p.lat.toFixed(5)).join(","));
  weatherUrl.searchParams.set("longitude", points.map((p) => p.lon.toFixed(5)).join(","));
  weatherUrl.searchParams.set(
    "current",
    "temperature_2m,dew_point_2m,visibility,wind_speed_10m"
  );
  weatherUrl.searchParams.set(
    "hourly",
    "temperature_2m,dew_point_2m,visibility,wind_speed_10m"
  );
  weatherUrl.searchParams.set("forecast_days", "7");
  weatherUrl.searchParams.set("timezone", "auto");

  const weatherResponse = await fetchWithTimeout(weatherUrl);
  if (!weatherResponse.ok) {
    throw new ToolHttpError(`Open-Meteo returned HTTP ${weatherResponse.status}`, 502);
  }

  const raw = (await weatherResponse.json()) as
    | OpenMeteoWeatherPointResponse
    | OpenMeteoWeatherPointResponse[];
  const list = Array.isArray(raw) ? raw : [raw];

  if (list.length !== points.length) {
    throw new ToolHttpError("Mismatch in Open-Meteo coordinate weather response", 502);
  }

  return list.map((pointData, idx) =>
    extractWeatherSample(pointData, points[idx].targetTimeIso)
  );
}

export async function getLiveFogRisk(
  place: string,
  time?: string
): Promise<FogRiskResponse> {
  let targetTimeIso: string | undefined;
  if (time && time.trim()) {
    const parsedMs = Date.parse(time.trim());
    if (Number.isNaN(parsedMs)) {
      throw new ToolHttpError(`Invalid time parameter: ${time}`, 400);
    }
    targetTimeIso = new Date(parsedMs).toISOString();
  }

  const location = await geocodePlace(place);
  const [sample] = await fetchWeatherForCoordinates([
    { lat: location.lat, lon: location.lon, targetTimeIso },
  ]);

  return computeFogRisk({
    place: location.name,
    visibilityM: sample.visibilityM,
    tempC: sample.tempC,
    dewPointC: sample.dewPointC,
    windKmh: sample.windKmh,
    month: sample.month,
    hour: sample.hour,
    coordinates: { lat: location.lat, lon: location.lon },
    targetTime: targetTimeIso ? sample.matchedTime : undefined,
  });
}
