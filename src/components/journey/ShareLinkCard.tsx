"use client";

import { useState } from "react";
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
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-navy px-4 text-xs font-semibold text-white transition-colors hover:bg-navy-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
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
    </section>
  );
}
