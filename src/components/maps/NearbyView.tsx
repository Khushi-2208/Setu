"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Info,
  LocateFixed,
  MapPin,
  RefreshCw,
  Search,
} from "lucide-react";
import {
  NEARBY_CATEGORIES,
  STATION_PRESETS,
  formatDistance,
  getCategoryMeta,
  getDemoNearbyPlaces,
} from "./mockData";
import type { NearbyCategoryKey, NearbyPlaceView } from "./types";

const NearbyMap = dynamic(() => import("./NearbyMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[360px] w-full items-center justify-center rounded-2xl border border-[#D9E2E8] bg-[#E6EEF2]/60 text-sm text-[#5B6B79]">
      Loading nearby map…
    </div>
  ),
});

const DEFAULT_CENTER: [number, number] = [28.6429, 77.2191];

export function NearbyView() {
  const [placeInput, setPlaceInput] = useState("New Delhi Railway Station");
  const [activePlaceLabel, setActivePlaceLabel] = useState("New Delhi Railway Station");
  const [activeCategory, setActiveCategory] = useState<NearbyCategoryKey>("all");
  const [center, setCenter] = useState<[number, number]>(DEFAULT_CENTER);
  const [places, setPlaces] = useState<NearbyPlaceView[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [isSimulated, setIsSimulated] = useState(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const fetchNearby = useCallback(
    async (
      queryPlace: string,
      category: NearbyCategoryKey,
      coords?: { lat: number; lon: number }
    ) => {
      const cleanPlace = queryPlace.trim() || "New Delhi Railway Station";
      setLoading(true);
      setApiNotice(null);

      try {
        const params = new URLSearchParams({
          place: cleanPlace,
          type: category,
        });
        if (coords) {
          params.set("lat", String(coords.lat));
          params.set("lon", String(coords.lon));
        }

        const res = await fetch(`/api/nearby?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as {
          notice?: string;
          places?: NearbyPlaceView[];
        };

        const rows = Array.isArray(data.places) ? data.places : [];
        if (rows.length > 0) {
          const sorted = [...rows].sort((a, b) => a.distance_m - b.distance_m);
          setPlaces(sorted);
          setSelectedPlaceId(sorted[0]?.id ?? null);
          setIsSimulated(false);
          setApiNotice(data.notice || null);
          if (coords) {
            setCenter([coords.lat, coords.lon]);
          } else {
            setCenter([sorted[0].lat, sorted[0].lon]);
          }
        } else {
          const baseCenter: [number, number] = coords
            ? [coords.lat, coords.lon]
            : DEFAULT_CENTER;
          setCenter(baseCenter);
          const demo = getDemoNearbyPlaces(baseCenter[0], baseCenter[1]);
          setPlaces(demo);
          setSelectedPlaceId(demo[0]?.id ?? null);
          setIsSimulated(true);
          setApiNotice(
            "Overpass API returned no rows (scaffold mode) — showing clearly labelled SIMULATED nearby amenities for preview."
          );
        }
      } catch {
        const baseCenter: [number, number] = coords
          ? [coords.lat, coords.lon]
          : DEFAULT_CENTER;
        setCenter(baseCenter);
        const demo = getDemoNearbyPlaces(baseCenter[0], baseCenter[1]);
        setPlaces(demo);
        setSelectedPlaceId(demo[0]?.id ?? null);
        setIsSimulated(true);
        setApiNotice(
          "Nearby services API is unavailable right now — showing clearly labelled SIMULATED demo locations."
        );
      } finally {
        setActivePlaceLabel(
          coords ? "Your current location" : cleanPlace
        );
        setLoading(false);
      }
    },
    []
  );

  // Initial search uses default station string — NEVER calls geolocation on page load
  useEffect(() => {
    void fetchNearby("New Delhi Railway Station", "all");
  }, [fetchNearby]);

  const filteredPlaces = useMemo(() => {
    const base =
      activeCategory === "all"
        ? places
        : places.filter((p) => p.category === activeCategory);
    return [...base].sort((a, b) => a.distance_m - b.distance_m);
  }, [places, activeCategory]);

  const handleUseMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoMessage("Location services are not supported in this browser. Search by station name instead.");
      return;
    }

    setGeoMessage(null);
    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lon = Number(position.coords.longitude.toFixed(5));
        setLocating(false);
        setGeoMessage(`Using your coordinates (${lat}, ${lon}).`);
        void fetchNearby(placeInput || "Current Location", activeCategory, {
          lat,
          lon,
        });
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoMessage(
            "Location permission was denied. You can search manually by station or city name."
          );
        } else {
          setGeoMessage(
            "Could not detect your location right now. Please search by station name."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGeoMessage(null);
    void fetchNearby(placeInput, activeCategory);
  };

  return (
    <div className="space-y-5">
      {/* Mandatory disclaimer banner */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-2xl border border-[#E6D1A8] bg-[#FBF3E4] px-4 py-3 text-sm text-[#7A5216] shadow-sm"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          <strong>Information may be incomplete — ask station staff.</strong> OpenStreetMap
          coverage inside Indian stations can miss newly opened kiosks, restrooms, or temporary
          waiting halls.
        </p>
      </div>

      {/* Header & Search controls */}
      <section className="rounded-2xl border border-[#D9E2E8] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6EEF2] px-2.5 py-0.5 text-xs font-medium text-[#355568]">
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              Station Essentials
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-[#23303D]">
              Restrooms &amp; Nearby Services
            </h1>
            <p className="max-w-2xl text-sm text-[#5B6B79]">
              Find restrooms, waiting rooms, food &amp; chai, pharmacies, and taxi booths near
              your station or airport while waiting out fog delays.
            </p>
          </div>

          <span
            className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold tracking-wide ${
              isSimulated
                ? "border-[#E6D1A8] bg-[#FBF3E4] text-[#7A5216]"
                : "border-[#C6DFD2] bg-[#E6F2EC] text-[#265942]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isSimulated ? "bg-[#A96F17]" : "bg-[#2C7A57]"
              }`}
              aria-hidden="true"
            />
            {isSimulated ? "SIMULATED" : "LIVE"}
          </span>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="nearby-place" className="sr-only">
              Station or city name
            </label>
            <input
              id="nearby-place"
              type="text"
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
              placeholder="Search station or area (e.g., New Delhi Railway Station)"
              className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3.5 py-2.5 text-sm text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#3B6E8C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2E5871] disabled:opacity-60 sm:flex-none"
            >
              {loading ? (
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              Search
            </button>

            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#D9E2E8] bg-[#E6EEF2] px-4 py-2.5 text-sm font-semibold text-[#355568] transition-colors hover:bg-[#D7E4EC] disabled:opacity-60 sm:flex-none"
            >
              <LocateFixed
                className={`h-4 w-4 ${locating ? "animate-pulse" : ""}`}
                aria-hidden="true"
              />
              {locating ? "Locating…" : "Use My Location"}
            </button>
          </div>
        </form>

        {/* Station quick presets */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#5B6B79]">Quick stations:</span>
          {STATION_PRESETS.map((station) => (
            <button
              key={station}
              type="button"
              onClick={() => {
                setPlaceInput(station);
                setGeoMessage(null);
                void fetchNearby(station, activeCategory);
              }}
              className="rounded-full border border-[#D9E2E8] bg-[#F4F6F8] px-2.5 py-1 font-medium text-[#355568] transition-colors hover:bg-[#E6EEF2]"
            >
              {station}
            </button>
          ))}
        </div>

        {/* Category filter pills */}
        <div
          role="tablist"
          aria-label="Filter nearby service category"
          className="mt-4 flex flex-wrap gap-2 border-t border-[#E6EEF2] pt-4"
        >
          {NEARBY_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(cat.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? "bg-[#3B6E8C] text-white shadow-sm"
                    : "border border-[#D9E2E8] bg-white text-[#5B6B79] hover:bg-[#E6EEF2] hover:text-[#23303D]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {geoMessage && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl border border-[#D9E2E8] bg-[#E6EEF2]/70 px-3 py-2 text-xs text-[#355568]"
          >
            <LocateFixed className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{geoMessage}</span>
          </div>
        )}
      </section>

      {apiNotice && (
        <div className="flex items-start gap-2 rounded-xl border border-[#E6D1A8] bg-[#FBF3E4]/70 px-4 py-2.5 text-xs text-[#7A5216]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{apiNotice}</span>
        </div>
      )}

      {/* Main content: List + Map */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[#355568]">
              Nearby Places ({filteredPlaces.length})
            </h2>
            <span className="truncate text-xs text-[#5B6B79]">{activePlaceLabel}</span>
          </div>

          {filteredPlaces.length === 0 ? (
            <div className="rounded-2xl border border-[#D9E2E8] bg-white p-6 text-center text-sm text-[#5B6B79] shadow-sm">
              No places found in this category. Try selecting <strong>All</strong> or searching a
              nearby hub.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredPlaces.map((place) => {
                const meta = getCategoryMeta(place.category);
                const isSelected = place.id === selectedPlaceId;
                const osmUrl = `https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lon}#map=18/${place.lat}/${place.lon}`;

                return (
                  <article
                    key={place.id}
                    onClick={() => setSelectedPlaceId(place.id)}
                    className={`cursor-pointer rounded-2xl border bg-white p-4 shadow-sm transition-all ${
                      isSelected
                        ? "border-[#3B6E8C] ring-2 ring-[#3B6E8C]/20"
                        : "border-[#D9E2E8] hover:border-[#9EB5C4]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <h3 className="text-sm font-semibold text-[#23303D]">
                          {place.name}
                        </h3>
                        {place.address && (
                          <p className="text-xs text-[#5B6B79]">{place.address}</p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="text-sm font-bold tabular-nums text-[#23303D]">
                          {formatDistance(place.distance_m)}
                        </div>
                        <a
                          href={osmUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#3B6E8C] hover:text-[#2E5871] hover:underline"
                        >
                          Directions
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
          <div className="lg:sticky lg:top-24">
            <NearbyMap
              center={center}
              centerLabel={activePlaceLabel}
              places={filteredPlaces}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={setSelectedPlaceId}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
