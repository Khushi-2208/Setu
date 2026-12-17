export default function AlternativesPage() {
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Train &amp; Flight Alternatives</h1>
        <span className="rounded bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
          SIMULATED MODE READY
        </span>
      </div>
      <p className="text-sm text-slate-600">
        Placeholder for Track 2 (UI) &amp; Track 6 (Availability Adapters). Queries{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">GET /api/trains</code> and{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">GET /api/flights</code>, shows
        source and fetch timestamps, and links booking directly to IRCTC without storing passwords.
      </p>
    </div>
  );
}
