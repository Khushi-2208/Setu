export type TransportMode = "train" | "flight" | "bus";

export type RecommendationAction = "wait" | "rebook" | "cancel" | "switch";

export type FogRiskLevel = "Low" | "Moderate" | "High" | "Very High";

export interface FogRiskResponse {
  place: string;
  score: number; // 0 to 1
  risk_level?: FogRiskLevel;
  reasons: string[];
  visibility_m?: number;
  temperature_c?: number;
  dew_point_c?: number;
  wind_kmh?: number;
  coordinates?: { lat: number; lon: number };
  target_time?: string;
  source: string;
  fetched_at: string;
}

export interface RuleCitation {
  source_name: string;
  url: string;
  transport_mode: TransportMode;
  effective_date: string;
  last_verified: string;
  snippet: string;
}

export interface Journey {
  id: string;
  user_id?: string;
  mode: TransportMode;
  number: string;
  from: string;
  to: string;
  depart_time: string;
  status: string;
  delay_minutes?: number;
  last_checked?: string;
}

export interface JourneyAdvice {
  journey: Journey;
  situation: string;
  outlook: string;
  action: RecommendationAction;
  deadline?: string;
  checklist: string[];
  citations: RuleCitation[];
  fog_risk: FogRiskResponse;
  is_simulated: boolean;
}

export interface TrainOption {
  from: string;
  to: string;
  date: string;
  class: string;
  number: string;
  name: string;
  dep: string;
  arr?: string;
  status: string;
  fare?: number;
  delay_min: number;
  source: string;
  fetched_at: string;
}

export interface FlightOption {
  from: string;
  to: string;
  date: string;
  airline: string;
  flight_number: string;
  dep: string;
  arr: string;
  fare_inr: number;
  note: string;
  source: string;
  fetched_at: string;
}

export interface RouteSamplePoint {
  lat: number;
  lon: number;
  eta: string;
  fog_score: number;
  visibility_m?: number;
}

export interface RouteOption {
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
  geometry?: {
    type: "LineString";
    coordinates: [number, number][];
  };
  sampled_points?: RouteSamplePoint[];
}

export interface NearbyPlace {
  id: string;
  name: string;
  category: "toilets" | "pharmacy" | "restaurant" | "taxi" | "waiting_room";
  distance_m: number;
  lat: number;
  lon: number;
}

export interface CrowdReport {
  id: string;
  station: string;
  text: string;
  created_at: string;
  votes: number;
}
