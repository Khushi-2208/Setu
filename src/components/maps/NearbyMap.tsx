"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatDistance, getCategoryMeta } from "./mockData";
import type { NearbyPlaceView } from "./types";

interface NearbyMapProps {
  center: [number, number];
  centerLabel: string;
  places: NearbyPlaceView[];
  selectedPlaceId: string | null;
  onSelectPlace: (id: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export default function NearbyMap({
  center,
  centerLabel,
  places,
  selectedPlaceId,
  onSelectPlace,
}: NearbyMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center,
      zoom: 16,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // Initialize map once with initial center
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([center]);

    const centerIcon = L.divIcon({
      className: "setu-nearby-center",
      html: `<div style="
        width:18px;height:18px;border-radius:9999px;
        background:#23303D;border:3px solid #FFFFFF;
        box-shadow:0 0 0 4px rgba(59,110,140,0.28);
      "></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker(center, { icon: centerIcon })
      .bindPopup(`<strong>${escapeHtml(centerLabel)}</strong>`)
      .addTo(group);

    places.forEach((place) => {
      const meta = getCategoryMeta(place.category);
      const isSelected = place.id === selectedPlaceId;
      bounds.extend([place.lat, place.lon]);

      const marker = L.circleMarker([place.lat, place.lon], {
        radius: isSelected ? 10 : 7.5,
        color: isSelected ? "#23303D" : "#FFFFFF",
        weight: isSelected ? 3 : 2,
        fillColor: meta.markerColor,
        fillOpacity: 0.92,
      });

      marker.bindPopup(
        `<div style="font-family:system-ui,-apple-system,sans-serif;color:#23303D;font-size:12px;min-width:160px;">
          <strong>${escapeHtml(place.name)}</strong><br/>
          <span style="color:#5B6B79;">${escapeHtml(meta.label)} · ${formatDistance(place.distance_m)}</span>
          ${place.address ? `<br/><span style="color:#5B6B79;font-size:11px;">${escapeHtml(place.address)}</span>` : ""}
        </div>`
      );
      marker.on("click", () => onSelectPlace(place.id));
      marker.addTo(group);

      if (isSelected) {
        marker.openPopup();
      }
    });

    if (places.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 17 });
    } else {
      map.setView(center, 15);
    }
  }, [center, centerLabel, places, selectedPlaceId, onSelectPlace]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D9E2E8] bg-[#E6EEF2] shadow-sm">
      <div
        ref={containerRef}
        className="h-[320px] w-full sm:h-[420px]"
        aria-label="Map of nearby station services"
      />
    </div>
  );
}
