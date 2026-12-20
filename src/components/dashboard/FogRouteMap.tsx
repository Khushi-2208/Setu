"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Compass, MapPin } from "lucide-react";

export interface MapFacility {
  name: string;
  category: string;
  lat: number;
  lon: number;
  distance_m?: number;
}

const DEFAULT_ORIGIN: [number, number] = [28.6419, 77.2195]; // New Delhi
const DEFAULT_DEST: [number, number] = [25.6033, 85.1376]; // Patna
const ROUTE_POINTS: [number, number][] = [
  [28.6419, 77.2195],
  [27.8974, 78.088],
  [26.4499, 80.3319],
  [25.4358, 81.8463],
  [25.2799, 82.9964],
  [25.6033, 85.1376],
];

const FILTERS = [
  { id: "all", label: "All" },
  { id: "toilets", label: "Restrooms" },
  { id: "restaurant", label: "Food" },
  { id: "pharmacy", label: "Pharmacies" },
  { id: "taxi", label: "Taxi" },
  { id: "waiting_room", label: "Waiting rooms" },
];

export default function FogRouteMap({
  facilities = [],
  onFilterChange,
  compact = false,
}: {
  facilities?: MapFacility[];
  onFilterChange?: (filter: string) => void;
  compact?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const facilityLayerRef = useRef<L.LayerGroup | null>(null);
  const [activeFilter, setActiveFilter] = useState("all");
  const [locStatus, setLocStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [26.85, 81.1],
      zoom: compact ? 5 : 6,
      zoomControl: true,
      attributionControl: true,
    });

    // Free, keyless OpenStreetMap tiles (styled subtly in dark mode via CSS filter)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    // Main route polyline
    L.polyline(ROUTE_POINTS, {
      color: "#25AFA5",
      weight: 3.5,
      opacity: 0.9,
      dashArray: "8 6",
    }).addTo(map);

    // Fog risk zones (illustrative corridor overlay)
    L.circle([26.4499, 80.3319], {
      radius: 85000,
      color: "#F3AD51",
      fillColor: "#F3AD51",
      fillOpacity: 0.16,
      weight: 1.5,
    })
      .bindPopup("<strong>Dense Fog Zone (Demo)</strong><br/>Kanpur–Prayagraj corridor · Vis ~350 m")
      .addTo(map);

    L.circle([28.6419, 77.2195], {
      radius: 55000,
      color: "#F3AD51",
      fillColor: "#F3AD51",
      fillOpacity: 0.12,
      weight: 1,
    })
      .bindPopup("<strong>New Delhi (NDLS)</strong><br/>Moderate-High fog risk")
      .addTo(map);

    // Origin & Destination markers
    const originMarker = L.circleMarker(DEFAULT_ORIGIN, {
      radius: 8,
      color: "#DCEAF4",
      weight: 2,
      fillColor: "#25AFA5",
      fillOpacity: 1,
    }).bindPopup("<strong>Origin: New Delhi (NDLS)</strong><br/>Demo Express · 9:00 PM");

    const destMarker = L.circleMarker(DEFAULT_DEST, {
      radius: 8,
      color: "#DCEAF4",
      weight: 2,
      fillColor: "#3B82F6",
      fillOpacity: 1,
    }).bindPopup("<strong>Destination: Patna (PNBE)</strong>");

    originMarker.addTo(map);
    destMarker.addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    facilityLayerRef.current = layerGroup;
    mapRef.current = map;

    map.fitBounds(L.latLngBounds(ROUTE_POINTS), { padding: [30, 30] });

    return () => {
      map.remove();
      mapRef.current = null;
      facilityLayerRef.current = null;
    };
  }, [compact]);

  useEffect(() => {
    const group = facilityLayerRef.current;
    if (!group) return;
    group.clearLayers();

    const visible =
      activeFilter === "all"
        ? facilities
        : facilities.filter((f) => f.category === activeFilter);

    visible.forEach((f) => {
      L.circleMarker([f.lat, f.lon], {
        radius: 5.5,
        color: "#0E1C2F",
        weight: 1.5,
        fillColor: "#25AFA5",
        fillOpacity: 0.95,
      })
        .bindPopup(
          `<strong>${f.name}</strong><br/>${f.category.replace("_", " ")}${f.distance_m ? ` · ${f.distance_m}m` : ""}`
        )
        .addTo(group);
    });
  }, [facilities, activeFilter]);

  function handleLocate() {
    if (!navigator.geolocation || !mapRef.current) {
      setLocStatus("Geolocation unavailable");
      return;
    }
    setLocStatus("Locating...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        L.circleMarker(coords, {
          radius: 7,
          color: "#ffffff",
          weight: 2,
          fillColor: "#25AFA5",
          fillOpacity: 1,
        })
          .bindPopup("Your current location")
          .addTo(mapRef.current!);
        mapRef.current?.setView(coords, 13);
        setLocStatus("Centered on you");
      },
      () => setLocStatus("Permission denied")
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B1726]">
      {/* Floating map control panel */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0E1C2F]/90 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <MapPin className="mr-1 h-3.5 w-3.5 text-[#25AFA5]" />
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setActiveFilter(f.id);
                onFilterChange?.(f.id);
              }}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                activeFilter === f.id
                  ? "bg-[#25AFA5] text-[#07111F]"
                  : "bg-white/[0.06] text-[#DCEAF4]/80 hover:bg-white/15"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleLocate}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[11px] font-semibold text-[#DCEAF4] transition hover:bg-white/15"
        >
          <Compass className="h-3.5 w-3.5 text-[#25AFA5]" />
          {locStatus ?? "My location"}
        </button>
      </div>

      <div
        ref={containerRef}
        className={compact ? "h-[280px] w-full" : "h-[430px] w-full"}
      />
    </div>
  );
}
