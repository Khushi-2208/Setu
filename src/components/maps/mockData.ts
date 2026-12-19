import type {
  NearbyCategoryKey,
  NearbyPlaceView,
  RouteOptionView,
  RouteSamplePoint,
} from "./types";

export const ROUTE_PRESETS = [
  { from: "New Delhi", to: "Agra", label: "Delhi → Agra" },
  { from: "New Delhi", to: "Lucknow", label: "Delhi → Lucknow" },
  { from: "New Delhi", to: "Jaipur", label: "Delhi → Jaipur" },
  { from: "Lucknow", to: "Kanpur", label: "Lucknow → Kanpur" },
] as const;

export const STATION_PRESETS = [
  "New Delhi Railway Station",
  "Patna Junction",
  "Lucknow Charbagh",
  "Agra Cantt",
  "IGI Airport T3",
] as const;

export const NEARBY_CATEGORIES: Array<{
  key: NearbyCategoryKey;
  label: string;
  badgeClass: string;
  markerColor: string;
}> = [
  {
    key: "all",
    label: "All",
    badgeClass: "bg-[#E6EEF2] text-[#355568] border-[#CFDCE4]",
    markerColor: "#3B6E8C",
  },
  {
    key: "toilets",
    label: "Restrooms",
    badgeClass: "bg-[#E6F2F4] text-[#235D69] border-[#C1DFE4]",
    markerColor: "#2C7A8B",
  },
  {
    key: "waiting_room",
    label: "Waiting Room",
    badgeClass: "bg-[#ECEAF6] text-[#473E73] border-[#D3CEE8]",
    markerColor: "#5E548E",
  },
  {
    key: "restaurant",
    label: "Food & Chai",
    badgeClass: "bg-[#FBF3E4] text-[#7A5216] border-[#EAD6B0]",
    markerColor: "#B47B1E",
  },
  {
    key: "pharmacy",
    label: "Pharmacy",
    badgeClass: "bg-[#E6F2EC] text-[#265942] border-[#C6DFD2]",
    markerColor: "#2E7D57",
  },
  {
    key: "taxi",
    label: "Taxi",
    badgeClass: "bg-[#E6EEF2] text-[#2E4D60] border-[#C9D8E2]",
    markerColor: "#3B6E8C",
  },
];

export function getCategoryMeta(key: string) {
  return (
    NEARBY_CATEGORIES.find((c) => c.key === key) ?? {
      key: "all" as const,
      label: key.replace(/_/g, " "),
      badgeClass: "bg-[#E6EEF2] text-[#355568] border-[#CFDCE4]",
      markerColor: "#3B6E8C",
    }
  );
}

export function getFogLevel(score: number): {
  label: string;
  badgeClass: string;
  barColor: string;
} {
  if (score >= 0.7) {
    return {
      label: "Very High",
      badgeClass: "border-[#E8C5BC] bg-[#F9EAE6] text-[#84382A]",
      barColor: "#A64B3B",
    };
  }
  if (score >= 0.5) {
    return {
      label: "High",
      badgeClass: "border-[#EAD6B0] bg-[#FBF3E4] text-[#7A5216]",
      barColor: "#C0842A",
    };
  }
  if (score >= 0.3) {
    return {
      label: "Moderate",
      badgeClass: "border-[#D9E2E8] bg-[#E6EEF2] text-[#355568]",
      barColor: "#5C8AA6",
    };
  }
  return {
    label: "Low",
    badgeClass: "border-[#C6DFD2] bg-[#E6F2EC] text-[#265942]",
    barColor: "#3E8B67",
  };
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function formatVisibility(meters?: number): string {
  if (meters === undefined || meters === null || Number.isNaN(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatRouteEta(eta: string): string {
  const d = new Date(eta);
  if (Number.isNaN(d.getTime())) return eta;
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function isDenseFogRoute(route?: RouteOptionView | null): boolean {
  if (!route) return false;
  if (route.max_fog_score >= 0.7) return true;
  if (
    route.sampled_points?.some(
      (p) => typeof p.visibility_m === "number" && p.visibility_m < 200
    )
  ) {
    return true;
  }
  return false;
}

export function buildFallbackSamplePoints(maxFogScore: number): RouteSamplePoint[] {
  const now = new Date();
  const baseHour = now.getHours();
  const profile = [0.65, 0.82, 1.0, 0.94, 0.76, 0.52, 0.34, 0.25];
  const labels = [
    "0 km",
    "35 km",
    "70 km",
    "105 km",
    "140 km",
    "175 km",
    "205 km",
    "Arrival",
  ];

  return profile.map((mult, idx) => {
    const score = Number(Math.min(1, Math.max(0.08, maxFogScore * mult)).toFixed(2));
    const vis =
      score >= 0.8
        ? 110
        : score >= 0.7
          ? 165
          : score >= 0.5
            ? 380
            : score >= 0.3
              ? 850
              : 2400;
    const sampleDate = new Date(now);
    sampleDate.setMinutes(0, 0, 0);
    sampleDate.setHours(baseHour + idx);

    return {
      lat: 28.6139 - idx * 0.2,
      lon: 77.209 + idx * 0.11,
      eta: sampleDate.toISOString(),
      fog_score: score,
      visibility_m: vis,
      label: labels[idx],
    };
  });
}

export function getDemoRoutes(from: string, to: string): RouteOptionView[] {
  const origin = from.trim() || "New Delhi";
  const dest = to.trim() || "Agra";

  const makeSamples = (peak: number, baseOffset = 0): RouteSamplePoint[] => {
    const base = new Date("2026-12-20T04:00:00+05:30");
    const weights = [0.72, 0.88, 1.0, 0.92, 0.68, 0.48, 0.35];
    return weights.map((w, idx) => {
      const score = Number(Math.min(1, Math.max(0.1, peak * w + baseOffset)).toFixed(2));
      const vis =
        score >= 0.8
          ? 95
          : score >= 0.7
            ? 160
            : score >= 0.5
              ? 360
              : score >= 0.3
                ? 880
                : 2100;
      const t = new Date(base.getTime() + idx * 45 * 60 * 1000);
      return {
        lat: 28.6139 - idx * 0.23,
        lon: 77.209 + idx * 0.13,
        eta: t.toISOString(),
        fog_score: score,
        visibility_m: vis,
      };
    });
  };

  return [
    {
      id: "demo-yamuna-expressway",
      rank: 1,
      summary: `${origin} → ${dest} via NH-19 (Mathura Rd corridor)`,
      distance_km: 212,
      duration_minutes: 255,
      traffic_delay_minutes: 18,
      max_fog_score: 0.72,
      fog_risk_level: "Very High",
      crowd_reports_count: 1,
      total_cost: Math.round(255 + 18 + 60 * 0.72 + 15 * 1),
      traffic_source: "SIMULATED",
      recommendation:
        "Lowest combined fog + delay score, but dense fog pockets persist near Mathura before 09:00.",
      advisory:
        "SIMULATED: Dense fog warning (visibility < 200 m on worst stretch). Consider delaying road travel until mid-morning.",
      geometry: {
        type: "LineString",
        coordinates: [
          [77.209, 28.6139],
          [77.295, 28.4595],
          [77.319, 28.342],
          [77.415, 28.148],
          [77.571, 27.897],
          [77.673, 27.4924],
          [77.845, 27.321],
          [78.0081, 27.1767],
        ],
      },
      sampled_points: makeSamples(0.72),
    },
    {
      id: "demo-expressway-alt",
      rank: 2,
      summary: `${origin} → ${dest} via Yamuna Expressway (open river plains)`,
      distance_km: 233,
      duration_minutes: 225,
      traffic_delay_minutes: 34,
      max_fog_score: 0.88,
      fog_risk_level: "Very High",
      crowd_reports_count: 3,
      total_cost: Math.round(225 + 34 + 60 * 0.88 + 15 * 3),
      traffic_source: "SIMULATED",
      recommendation:
        "Faster on clear days, but higher open-plain fog risk and 3 recent pile-up/slowdown crowd reports.",
      advisory:
        "SIMULATED: Avoid high-speed expressway stretches in sub-150 m visibility.",
      geometry: {
        type: "LineString",
        coordinates: [
          [77.209, 28.6139],
          [77.391, 28.5355],
          [77.504, 28.4744],
          [77.612, 28.208],
          [77.694, 27.952],
          [77.812, 27.648],
          [77.968, 27.392],
          [78.0081, 27.1767],
        ],
      },
      sampled_points: makeSamples(0.88),
    },
    {
      id: "demo-eastern-bypass",
      rank: 3,
      summary: `${origin} → ${dest} via Palwal–Aligarh–Agra State Highway`,
      distance_km: 268,
      duration_minutes: 305,
      traffic_delay_minutes: 12,
      max_fog_score: 0.56,
      fog_risk_level: "High",
      crowd_reports_count: 0,
      total_cost: Math.round(305 + 12 + 60 * 0.56 + 15 * 0),
      traffic_source: "SIMULATED",
      recommendation:
        "Longer distance, but lower peak fog risk and no crowding reports submitted so far.",
      advisory: "SIMULATED: Moderate-to-high fog expected; keep low-beam fog lamps on.",
      geometry: {
        type: "LineString",
        coordinates: [
          [77.209, 28.6139],
          [77.334, 28.4089],
          [77.456, 28.1447],
          [77.78, 28.042],
          [78.088, 27.8974],
          [78.095, 27.584],
          [78.065, 27.332],
          [78.0081, 27.1767],
        ],
      },
      sampled_points: makeSamples(0.56),
    },
  ];
}

export function getDemoNearbyPlaces(
  centerLat = 28.6429,
  centerLon = 77.2191
): NearbyPlaceView[] {
  return [
    {
      id: "demo-toilet-1",
      name: "Platform 1 Sulabh Restroom (Paharganj Side)",
      category: "toilets",
      distance_m: 110,
      lat: centerLat + 0.0008,
      lon: centerLon - 0.0005,
      address: "Ground Floor, Near Entry Gate 1",
    },
    {
      id: "demo-wait-1",
      name: "AC Executive Waiting Lounge",
      category: "waiting_room",
      distance_m: 165,
      lat: centerLat + 0.0011,
      lon: centerLon + 0.0007,
      address: "Main Concourse, Mezzanine Level",
    },
    {
      id: "demo-food-1",
      name: "IRCTC Food Plaza & Hot Chai Counter",
      category: "restaurant",
      distance_m: 195,
      lat: centerLat - 0.0006,
      lon: centerLon + 0.0014,
      address: "Platform 1 / Main Hall",
    },
    {
      id: "demo-taxi-1",
      name: "Prepaid Auto & Taxi Booth",
      category: "taxi",
      distance_m: 260,
      lat: centerLat - 0.0018,
      lon: centerLon - 0.0011,
      address: "Outside Ajmeri Gate Exit",
    },
    {
      id: "demo-pharm-1",
      name: "Jan Aushadhi / 24h Station Medical Store",
      category: "pharmacy",
      distance_m: 340,
      lat: centerLat + 0.0022,
      lon: centerLon - 0.0016,
      address: "Paharganj Main Bazaar Road",
    },
    {
      id: "demo-food-2",
      name: "Comsum Warm Meals & Tea Kiosk",
      category: "restaurant",
      distance_m: 410,
      lat: centerLat - 0.0025,
      lon: centerLon + 0.0021,
      address: "Ajmeri Gate Forecourt",
    },
    {
      id: "demo-toilet-2",
      name: "Public Washroom Complex (Ajmeri Gate)",
      category: "toilets",
      distance_m: 460,
      lat: centerLat - 0.0031,
      lon: centerLon + 0.0009,
      address: "Near Metro Skywalk Connector",
    },
    {
      id: "demo-wait-2",
      name: "General Passenger Waiting Hall",
      category: "waiting_room",
      distance_m: 290,
      lat: centerLat + 0.0019,
      lon: centerLon + 0.0016,
      address: "Platform 16 Side Entry",
    },
    {
      id: "demo-pharm-2",
      name: "Apollo Pharmacy (Station Crossing)",
      category: "pharmacy",
      distance_m: 620,
      lat: centerLat + 0.0036,
      lon: centerLon - 0.0031,
      address: "Chelmsford Road",
    },
    {
      id: "demo-taxi-2",
      name: "App Cab Pickup Zone (Gate 2)",
      category: "taxi",
      distance_m: 510,
      lat: centerLat - 0.0034,
      lon: centerLon - 0.0022,
      address: "Ajmeri Gate Designated Bay",
    },
  ];
}
