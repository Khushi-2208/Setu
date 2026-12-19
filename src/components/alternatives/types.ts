export type AlternativeMode = "trains" | "flights";

export interface TrainResult {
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

export interface FlightResult {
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

export interface TrainSearchResponse {
  source: string;
  fetched_at: string;
  trains: TrainResult[];
  isFallback?: boolean;
  fallbackReason?: string;
}

export interface FlightSearchResponse {
  source: string;
  fetched_at: string;
  flights: FlightResult[];
  isFallback?: boolean;
  fallbackReason?: string;
}

export const TRAIN_CLASSES = [
  { code: "ALL", label: "All Classes" },
  { code: "1A", label: "1A (First AC)" },
  { code: "2A", label: "2A (AC 2-Tier)" },
  { code: "3A", label: "3A (AC 3-Tier)" },
  { code: "3E", label: "3E (AC 3-Economy)" },
  { code: "SL", label: "SL (Sleeper)" },
  { code: "CC", label: "CC (Chair Car)" },
  { code: "EC", label: "EC (Exec. Chair)" },
  { code: "2S", label: "2S (Second Sitting)" },
] as const;
