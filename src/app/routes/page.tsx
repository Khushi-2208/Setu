export default function RoutesPage() {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Fog-Safe &amp; Less Crowded Routes</h1>
      <p className="text-sm text-slate-600">
        Placeholder for Track 2 (Leaflet + OpenStreetMap UI) &amp; Track 5 (OSRM / TomTom + Fog
        Sampling + Crowd Reports). Calls{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">GET /api/routes</code> and ranks
        alternatives by travel time, traffic delay, worst-stretch fog risk, and traveller reports.
      </p>
    </div>
  );
}
