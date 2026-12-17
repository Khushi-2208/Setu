"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, HeartHandshake, Share2 } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "./i18n";
import { SafeIllustration } from "./SoftMotion";

interface ShareLinkCardProps {
  shareToken?: string;
}

export function ShareLinkCard({ shareToken = "demo-token" }: ShareLinkCardProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].share;
  const [copied, setCopied] = useState(false);

  const relativePath = `/share/${encodeURIComponent(shareToken)}`;

  async function handleCopy() {
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}${relativePath}` : relativePath;

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = fullUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  return (
    <section
      aria-labelledby="share-link-heading"
      className="setu-fade-up w-full rounded-3xl border border-sky-100/90 bg-gradient-to-br from-white via-sky-50/40 to-indigo-50/30 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-300 hover:shadow-[0_12px_35px_rgb(14,116,144,0.07)] sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="w-full shrink-0 overflow-hidden rounded-2xl border border-sky-100 bg-white/90 p-1 shadow-sm sm:w-28">
            <SafeIllustration
              src="/images/family-live-share.svg"
              alt={t.imageAlt}
              width={240}
              height={160}
              sizes="112px"
              className="h-24 w-full rounded-xl object-cover sm:h-20"
              fallbackIcon={<HeartHandshake className="h-6 w-6 text-sky-600" aria-hidden="true" />}
            />
          </div>

          <div className="flex items-start gap-3">
            <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-sky-100/80 text-sky-700 ring-1 ring-sky-200/70 sm:flex">
              <Share2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 id="share-link-heading" className="text-sm font-bold text-slate-900 sm:text-base">
                {t.title}
              </h3>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">
                {t.description}
              </p>
              <p className="mt-1 text-[11px] font-medium text-slate-500">{t.readOnlyNote}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="truncate rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2 text-xs text-slate-700">
            {relativePath}
          </code>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-700 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.copyButton}</span>
                </>
              )}
            </button>

            <Link
              href={relativePath}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50 active:scale-95"
            >
              <span>{t.openView}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
