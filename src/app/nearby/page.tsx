<<<<<<< HEAD
"use client";

import { useState } from "react";
import { Compass, Info, MapPin, Search } from "lucide-react";
import type { NearbyPlace } from "@/types/setu";

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "toilets", label: "Restrooms" },
  { id: "waiting_room", label: "Waiting rooms" },
  { id: "pharmacy", label: "Pharmacy" },
  { id: "restaurant", label: "Food" },
  { id: "taxi", label: "Taxi" },
];

export default function NearbyPage() {
  const [place, setPlace] = useState("New Delhi Railway Station");
  const [type, setType] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState(
    "OpenStreetMap coverage may be incomplete in India. Please also ask station staff."
  );
  const [places, setPlaces] = useState<NearbyPlace[]>([]);

  async function fetchNearby(params: URLSearchParams) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/nearby?${params}`);
      const data = (await res.json()) as {
        notice?: string;
        places?: NearbyPlace[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.notice) setNotice(data.notice);
      setPlaces(data.places ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch nearby services");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams({ place: place.trim(), type });
    void fetchNearby(params);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const params = new URLSearchParams({
          lat: String(pos.coords.latitude),
          lon: String(pos.coords.longitude),
          type,
        });
        void fetchNearby(params);
      },
      () => {
        setLoading(false);
        setError("Location permission denied. Enter a station or city name above instead.");
      }
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-300/80 bg-white p-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-navy">
          Restrooms &amp; Nearby Services
        </h1>
        <div className="mt-3 flex items-start gap-2 rounded-md border border-ochre-border bg-ochre-soft px-4 py-2.5 text-sm text-[#5C3F0E]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ochre" />
          <span>{notice}</span>
        </div>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="Station, airport, or landmark"
            className="h-11 flex-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-navy focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-teal px-5 text-sm font-semibold text-white transition-colors hover:bg-teal-dark disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "Searching..." : "Search"}
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-navy hover:border-navy hover:bg-paper"
          >
            <Compass className="h-4 w-4 text-teal" /> Use my location
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setType(c.id)}
              className={`rounded-md border px-3 py-1 text-xs font-semibold transition-colors ${
                type === c.id
                  ? "border-navy bg-navy text-white"
                  : "border-slate-300 bg-paper text-slate-700 hover:border-navy hover:bg-white"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}
      </div>

      {places.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p, idx) => (
            <div
              key={`${p.name}-${idx}`}
              className="rounded-lg border border-slate-300/80 bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display font-semibold text-navy">{p.name}</h2>
                <span className="rounded border border-teal/30 bg-teal-light px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-dark">
                  {p.category.replace("_", " ")}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-teal" />
                <span>{p.distance_m} m away</span>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs font-semibold text-teal hover:underline"
              >
                Open in OpenStreetMap →
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
=======
import { NearbyView } from "@/components/maps/NearbyView";

export default function NearbyPage() {
  return <NearbyView />;
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
}
