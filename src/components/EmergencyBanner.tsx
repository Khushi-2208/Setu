"use client";

import { AlertTriangle, PhoneCall } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";

export function EmergencyBanner() {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].emergency;

  return (
    <div
      role="region"
      aria-label="Emergency helplines and service disclaimer"
      className="border-b border-amber-200/70 bg-gradient-to-r from-amber-50/90 via-orange-50/70 to-amber-50/90 px-3 py-2 text-xs text-amber-950 sm:px-4"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 sm:items-center">
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 sm:mt-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-amber-900/90">{t.notice}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-semibold">
          <a
            href="tel:112"
            aria-label={t.emergency112}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-500 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.emergency112}</span>
          </a>
          <a
            href="tel:139"
            aria-label={t.railway139}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-slate-800 px-3.5 py-1.5 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-700 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
          >
            <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.railway139}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
