"use client";

import { AlertCircle, Phone } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";

export function EmergencyBanner() {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].emergency;

  return (
    <div
      role="region"
      aria-label="Emergency helplines and service disclaimer"
<<<<<<< HEAD
      className="border-b border-navy-dark bg-navy text-xs text-slate-100"
=======
      className="border-b border-[#E3D3B6] bg-[#F6EFE2] px-3 py-2 text-xs text-[#22313F] sm:px-4"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-1.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-2 sm:items-center">
<<<<<<< HEAD
          <AlertCircle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ochre sm:mt-0"
            aria-hidden="true"
          />
          <p className="leading-snug text-slate-200">{t.notice}</p>
=======
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-[#8D3636] sm:mt-0"
            aria-hidden="true"
          />
          <p className="leading-relaxed text-[#5A6B79]">{t.notice}</p>
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
        </div>

        <div className="flex flex-wrap items-center gap-3 font-medium">
          <a
            href="tel:112"
            aria-label={t.emergency112}
<<<<<<< HEAD
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-red-400/40 bg-red-700/90 px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
=======
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#8D3636] px-3.5 py-1.5 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#732D2D] active:scale-95"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
          >
            <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.emergency112}</span>
          </a>
          <a
            href="tel:139"
            aria-label={t.railway139}
<<<<<<< HEAD
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-500/50 bg-navy-light px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
=======
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#273746] px-3.5 py-1.5 text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1F2E3A] active:scale-95"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
          >
            <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.railway139}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
