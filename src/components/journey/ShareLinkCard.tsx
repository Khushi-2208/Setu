"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, Copy, ExternalLink, Share2 } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "./i18n";

interface ShareLinkCardProps {
  shareToken?: string;
}

export function ShareLinkCard({ shareToken = "demo-token" }: ShareLinkCardProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].share;
  const reduceMotion = useReducedMotion();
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
    <motion.section
      aria-labelledby="share-link-heading"
<<<<<<< HEAD
      className="w-full rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-paper text-navy">
            <Share2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3
              id="share-link-heading"
              className="font-display text-sm font-bold text-navy sm:text-base"
            >
              {t.title}
            </h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">
              {t.description}
            </p>
            <p className="mt-1 text-[11px] font-medium text-slate-500">{t.readOnlyNote}</p>
=======
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full rounded-3xl border border-[#D9E1E8] bg-gradient-to-br from-white via-[#F7FAFC] to-[#EDF3F6] p-5 shadow-sm transition-all duration-300 sm:p-6"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="w-full shrink-0 overflow-hidden rounded-2xl border border-[#D9E1E8] bg-white p-1 shadow-sm sm:w-28">
            <SafeIllustration
              src="/images/family-live-share.svg"
              alt={t.imageAlt}
              width={240}
              height={160}
              sizes="112px"
              className="h-24 w-full rounded-xl object-cover sm:h-20"
              fallbackIcon={<HeartHandshake className="h-6 w-6 text-[#3A6B88]" aria-hidden="true" />}
            />
          </div>

          <div className="flex items-start gap-3">
            <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#E7EFF4] text-[#2E4D60] ring-1 ring-[#D9E1E8] sm:flex">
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
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="truncate rounded-md border border-slate-300 bg-paper px-3 py-2 text-xs text-slate-700">
            {relativePath}
          </code>

          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              onClick={handleCopy}
<<<<<<< HEAD
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
=======
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl bg-[#3A6B88] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2C536B] active:scale-95"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#8FD0CC]" aria-hidden="true" />
                  <span>{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.copyButton}</span>
                </>
              )}
            </motion.button>

            <Link
              href={relativePath}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-paper"
            >
              <span>{t.openView}</span>
              <ExternalLink className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
