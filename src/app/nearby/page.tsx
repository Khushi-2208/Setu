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
      <div className="rounded-3xl border border-sky-100 bg-white/95 p-6 shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Restrooms &amp; Nearby Services
        </h1>
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="Station, airport, or landmark"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none"
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "Searching..." : "Search"}
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Compass className="h-4 w-4" /> Use my location
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setType(c.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                type === c.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {places.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((p, idx) => (
            <div
              key={`${p.name}-${idx}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{p.name}</h2>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-sky-800">
                  {p.category.replace("_", " ")}
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-sky-600" />
                <span>{p.distance_m} m away</span>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs font-semibold text-sky-700 hover:underline"
              >
                Open in OpenStreetMap →
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
