"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatDuration, formatVisibility } from "./mockData";
import type { RouteOptionView } from "./types";

interface FogSafeMapProps {
  routes: RouteOptionView[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  originLabel: string;
  destinationLabel: string;
}

const DEFAULT_CENTER: [number, number] = [27.9, 77.6];

function toLatLngs(route: RouteOptionView): [number, number][] {
  if (route.geometry?.coordinates && route.geometry.coordinates.length >= 2) {
    // GeoJSON coordinates are [lon, lat]; Leaflet requires [lat, lon]
    return route.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
  }
  if (route.sampled_points && route.sampled_points.length >= 2) {
    return route.sampled_points.map((pt) => [pt.lat, pt.lon]);
  }
  return [];
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function makePinIcon(label: string, bg: string): L.DivIcon {
  return L.divIcon({
    className: "setu-pin-icon",
    html: `<div style="
      display:flex;align-items:center;justify-content:center;
      width:28px;height:28px;border-radius:9999px;
      background:${bg};color:#FFFFFF;font-size:12px;font-weight:700;
      border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(35,48,61,0.28);
    ">${escapeHtml(label)}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export default function FogSafeMap({
  routes,
  selectedRouteId,
  onSelectRoute,
  originLabel,
  destinationLabel,
}: FogSafeMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: DEFAULT_CENTER,
      zoom: 8,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    // Ensure tiles measure cleanly after layout
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-draw polylines and markers when routes or selection change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([]);

    const ordered = [...routes].sort((a, b) => {
      const aSelected = a.id === selectedRouteId ? 1 : 0;
      const bSelected = b.id === selectedRouteId ? 1 : 0;
      return aSelected - bSelected; // Draw selected route last so it stays on top
    });

    let originCoord: [number, number] | null = null;
    let destCoord: [number, number] | null = null;

    ordered.forEach((route) => {
      const latLngs = toLatLngs(route);
      if (latLngs.length < 2) return;

      const isBest = route.rank === 1 || route.id === routes[0]?.id;
      const isSelected = route.id === selectedRouteId;

      if (!originCoord || isSelected) originCoord = latLngs[0];
      if (!destCoord || isSelected) destCoord = latLngs[latLngs.length - 1];

      latLngs.forEach((pt) => bounds.extend(pt));

      const color = isSelected
        ? "#2E6A8A"
        : isBest
          ? "#3B6E8C"
          : route.max_fog_score >= 0.7
            ? "#B07A62"
            : "#7D91A1";

      const polyline = L.polyline(latLngs, {
        color,
        weight: isSelected ? 6 : 4,
        opacity: isSelected ? 0.96 : 0.65,
        dashArray: isSelected ? undefined : "7, 7",
        lineCap: "round",
        lineJoin: "round",
      });

      const popupHtml = `
        <div style="min-width:190px;font-family:system-ui,-apple-system,sans-serif;color:#23303D;">
          <div style="font-weight:700;font-size:13px;margin-bottom:4px;">
            ${isBest ? "Top-ranked route" : "Alternative route"}
          </div>
          <div style="font-size:12px;color:#5B6B79;margin-bottom:6px;">
            ${escapeHtml(route.summary)}
          </div>
          <div style="font-size:12px;line-height:1.5;">
            <strong>Time:</strong> ${formatDuration(route.duration_minutes)} (+${route.traffic_delay_minutes}m traffic)<br/>
            <strong>Peak Fog Score:</strong> ${route.max_fog_score.toFixed(2)}<br/>
            <strong>Total Cost:</strong> ${Math.round(route.total_cost)}
          </div>
        </div>
      `;

      polyline.bindPopup(popupHtml);
      polyline.on("click", () => onSelectRoute(route.id));
      polyline.addTo(group);

      // Highlight dense-fog sample points on the selected route
      if (isSelected && route.sampled_points) {
        route.sampled_points.forEach((sample) => {
          if (sample.fog_score < 0.5) return;
          const isDense = sample.fog_score >= 0.7;
          const marker = L.circleMarker([sample.lat, sample.lon], {
            radius: isDense ? 7 : 5.5,
            color: "#FFFFFF",
            weight: 2,
            fillColor: isDense ? "#A64B3B" : "#C0842A",
            fillOpacity: 0.92,
          });
          marker.bindPopup(
            `<div style="font-family:system-ui,-apple-system,sans-serif;color:#23303D;font-size:12px;">
              <strong>${isDense ? "Dense Fog Stretch" : "Moderate-High Fog"}</strong><br/>
              Fog Score: <strong>${sample.fog_score.toFixed(2)}</strong><br/>
              Visibility: <strong>${formatVisibility(sample.visibility_m)}</strong>
            </div>`
          );
          marker.addTo(group);
        });
      }
    });

    if (originCoord) {
      L.marker(originCoord, { icon: makePinIcon("A", "#2E5871") })
        .bindPopup(`<strong>Origin:</strong> ${escapeHtml(originLabel)}`)
        .addTo(group);
    }
    if (destCoord) {
      L.marker(destCoord, { icon: makePinIcon("B", "#4F6F52") })
        .bindPopup(`<strong>Destination:</strong> ${escapeHtml(destinationLabel)}`)
        .addTo(group);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }
  }, [routes, selectedRouteId, onSelectRoute, originLabel, destinationLabel]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#D9E2E8] bg-[#E6EEF2] shadow-sm">
      <div
        ref={containerRef}
        className="h-[340px] w-full sm:h-[420px]"
        aria-label="Interactive OpenStreetMap route map"
      />
      {/* Compact legend overlay */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#D9E2E8] bg-white px-4 py-2.5 text-xs text-[#5B6B79]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1 w-5 rounded-full bg-[#2E6A8A]" aria-hidden="true" />
          Selected / Best route
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-0 w-5 border-t-2 border-dashed border-[#7D91A1]"
            aria-hidden="true"
          />
          Alternative route
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#A64B3B]" aria-hidden="true" />
          Dense fog point (≥0.70)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#C0842A]" aria-hidden="true" />
          High fog point (0.50–0.69)
        </span>
      </div>
    </div>
  );
}
