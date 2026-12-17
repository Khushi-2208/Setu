import { PhoneCall, AlertTriangle } from "lucide-react";

export function EmergencyBanner() {
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-700" />
          <span>
            Setu is an informational travel copilot, not an emergency service. Confirm refunds on official portals.
          </span>
        </div>
        <div className="flex items-center gap-3 font-medium">
          <a
            href="tel:112"
            className="inline-flex items-center gap-1 rounded bg-red-600 px-2.5 py-1 text-white hover:bg-red-700"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Emergency 112
          </a>
          <a
            href="tel:139"
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-white hover:bg-slate-900"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Railway Helpline 139
          </a>
        </div>
      </div>
    </div>
  );
}
