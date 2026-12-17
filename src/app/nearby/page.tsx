export default function NearbyPage() {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Restrooms &amp; Nearby Services</h1>
      <p className="text-sm text-slate-600">
        Placeholder for Track 2 (Nearby Map &amp; List UI) &amp; Track 5 (Overpass API). Calls{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">GET /api/nearby</code> to list
        restrooms, waiting rooms, food, pharmacies, and taxis with distance and an explicit{" "}
        <em>&ldquo;information may be incomplete — ask station staff&rdquo;</em> disclaimer.
      </p>
    </div>
  );
}
