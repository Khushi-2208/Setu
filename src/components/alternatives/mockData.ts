import type { FlightResult, TrainResult } from "./types";

export const IRCTC_BOOKING_URL = "https://www.irctc.co.in";

export const POPULAR_TRAIN_ROUTES = [
  { from: "NDLS", to: "PNBE", label: "NDLS → PNBE" },
  { from: "NDLS", to: "LKO", label: "NDLS → LKO" },
  { from: "NDLS", to: "AGC", label: "NDLS → AGC" },
  { from: "NDLS", to: "CNB", label: "NDLS → CNB" },
] as const;

export const POPULAR_FLIGHT_ROUTES = [
  { from: "DEL", to: "PAT", label: "DEL → PAT" },
  { from: "DEL", to: "LKO", label: "DEL → LKO" },
  { from: "DEL", to: "VNS", label: "DEL → VNS" },
  { from: "DEL", to: "IXC", label: "DEL → IXC" },
] as const;

export function getDemoTrains(
  from: string,
  to: string,
  date: string,
  cls: string
): TrainResult[] {
  const fetchedAt = new Date().toISOString();
  const origin = from.trim().toUpperCase() || "NDLS";
  const dest = to.trim().toUpperCase() || "PNBE";
  const travelDate = date || "2026-12-20";
  const selectedClass = cls && cls !== "ALL" ? cls.toUpperCase() : "3A";

  const baseFare =
    selectedClass === "1A"
      ? 3820
      : selectedClass === "2A"
        ? 2340
        : selectedClass === "SL"
          ? 640
          : selectedClass === "CC"
            ? 1120
            : selectedClass === "EC"
              ? 2080
              : selectedClass === "2S"
                ? 310
                : 1580;

  return [
    {
      from: origin,
      to: dest,
      date: travelDate,
      class: selectedClass,
      number: "12310",
      name: "Tejas Rajdhani Express (Demo)",
      dep: "17:10",
      arr: "05:00",
      status: "Available 14",
      fare: Math.round(baseFare * 1.42),
      delay_min: 45,
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
    {
      from: origin,
      to: dest,
      date: travelDate,
      class: cls === "ALL" ? "2A" : selectedClass,
      number: "12394",
      name: "Sampoorna Kranti SF (Demo)",
      dep: "17:30",
      arr: "06:35",
      status: "RAC 8",
      fare: Math.round(baseFare * 1.05),
      delay_min: 110,
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
    {
      from: origin,
      to: dest,
      date: travelDate,
      class: cls === "ALL" ? "3A" : selectedClass,
      number: "12302",
      name: "Fog-Season Mail Express (Demo)",
      dep: "21:00",
      arr: "11:30",
      status: "WL 12",
      fare: baseFare,
      delay_min: 240,
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
    {
      from: origin,
      to: dest,
      date: travelDate,
      class: cls === "ALL" ? "CC" : selectedClass,
      number: "22436",
      name: "Daytime Express Special (Demo)",
      dep: "08:05",
      arr: "19:40",
      status: "Available 6",
      fare: Math.round(baseFare * 1.24),
      delay_min: 20,
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
  ];
}

export function getDemoFlights(
  from: string,
  to: string,
  date: string
): FlightResult[] {
  const fetchedAt = new Date().toISOString();
  const origin = from.trim().toUpperCase() || "DEL";
  const dest = to.trim().toUpperCase() || "PAT";
  const travelDate = date || "2026-12-20";

  return [
    {
      from: origin,
      to: dest,
      date: travelDate,
      airline: "Demo Air",
      flight_number: "DA-402",
      dep: "09:15",
      arr: "11:00",
      fare_inr: 6850,
      note: "Fare on offer — seat count not provided by feed",
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
    {
      from: origin,
      to: dest,
      date: travelDate,
      airline: "Demo Jet",
      flight_number: "DJ-118",
      dep: "13:10",
      arr: "14:55",
      fare_inr: 5990,
      note: "Fare on offer — midday window often clears dense fog",
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
    {
      from: origin,
      to: dest,
      date: travelDate,
      airline: "Northern Wings (Demo)",
      flight_number: "NW-264",
      dep: "16:25",
      arr: "18:10",
      fare_inr: 7420,
      note: "Fare on offer — seat count not provided by feed",
      source: "SIMULATED",
      fetched_at: fetchedAt,
    },
  ];
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return "Unknown";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatInr(amount?: number): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) {
    return "—";
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDelay(delayMin: number): { label: string; className: string } {
  if (!delayMin || delayMin <= 0) {
    return {
      label: "On time",
      className: "bg-[#E6F2EC] text-[#265942] border-[#C6DFD2]",
    };
  }
  if (delayMin <= 45) {
    return {
      label: `+${delayMin} min`,
      className: "bg-[#FBF3E4] text-[#7A5216] border-[#EAD6B0]",
    };
  }
  const hrs = Math.floor(delayMin / 60);
  const mins = delayMin % 60;
  const text = hrs > 0 ? `+${hrs}h ${mins > 0 ? `${mins}m` : ""}`.trim() : `+${delayMin} min`;
  return {
    label: text,
    className: "bg-[#F9EAE6] text-[#84382A] border-[#E8C5BC]",
  };
}

export function getTrainStatusStyle(status: string): string {
  const s = status.toUpperCase();
  if (s.includes("AVAIL") || s.includes("CNF")) {
    return "bg-[#E6F2EC] text-[#265942] border-[#C6DFD2]";
  }
  if (s.includes("RAC")) {
    return "bg-[#FBF3E4] text-[#7A5216] border-[#EAD6B0]";
  }
  if (s.includes("WL") || s.includes("WAIT") || s.includes("REGRET")) {
    return "bg-[#F9EAE6] text-[#84382A] border-[#E8C5BC]";
  }
  return "bg-[#E6EEF2] text-[#355568] border-[#CFDCE4]";
}

export function isSimulatedSource(source?: string): boolean {
  if (!source) return true;
  const s = source.toUpperCase();
  return s.includes("SIMULAT") || s.includes("MOCK") || s.includes("DEMO") || s.includes("STUB");
}
