interface SharePageProps {
  params: Promise<{ token: string }>;
}

export default async function FamilySharePage({ params }: SharePageProps) {
  const { token } = await params;

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Family Live Journey View</h1>
        <span className="rounded bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
          Read-Only Share
        </span>
      </div>
      <p className="text-sm text-slate-600">
        Share token: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{token}</code>
      </p>
      <p className="text-sm text-slate-600">
        Placeholder for Track 1 (Family Share UI) &amp; Track 3 (
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
          GET /api/share/&#123;token&#125;
        </code>
        ). Shows live delay status, fog outlook, recommended next step, and expiry after trip
        completion.
      </p>
    </div>
  );
}
