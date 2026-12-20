export type FogRiskLevel = "Low" | "Moderate" | "High" | "Very High";

export interface RouteSamplePoint {
  lat: number;
  lon: number;
  eta: string;
  fog_score: number;
  visibility_m?: number;
  label?: string;
}

export interface RouteGeometry {
  type: "LineString";
  coordinates: [number, number][]; // GeoJSON [lon, lat]
}

export interface RouteOptionView {
  id: string;
  rank?: number;
  summary: string;
  distance_km?: number;
  duration_minutes: number;
  traffic_delay_minutes: number;
  max_fog_score: number;
  fog_risk_level?: FogRiskLevel;
  crowd_reports_count: number;
  total_cost: number;
  recommendation?: string;
  advisory?: string;
  traffic_source?: string;
  geometry?: RouteGeometry;
  sampled_points?: RouteSamplePoint[];
}

export type NearbyCategoryKey =
  | "all"
  | "toilets"
  | "waiting_room"
  | "restaurant"
  | "pharmacy"
  | "taxi";

export interface NearbyPlaceView {
  id: string;
  name: string;
  category: Exclude<NearbyCategoryKey, "all">;
  distance_m: number;
  lat: number;
  lon: number;
  address?: string;
}

export type CrowdReportCategory =
  | "crowding"
  | "fog"
  | "closure"
  | "delay"
  | "other";

export interface CrowdReportItem {
  id: string;
  station: string;
  text: string;
  category?: CrowdReportCategory;
  created_at: string;
  votes: number;
  isLocalFallback?: boolean;
}
