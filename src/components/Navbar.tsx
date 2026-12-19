"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { CloudFog, ShieldCheck, ShieldAlert, Languages } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";
import type { RulesStatusData } from "@/components/journey/types";

export function Navbar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [lang, setLang] = useLanguage();
  const t = TRANSLATIONS[lang].navbar;

  const [rulesStatus, setRulesStatus] = useState<RulesStatusData | null>(null);
  const [rulesOffline, setRulesOffline] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadRulesStatus() {
      try {
        const res = await fetch("/api/rules/status", { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as Record<string, unknown>;
        if (cancelled) return;

        const rawLastVerified =
          (data.lastVerified as string | undefined) ??
          (data.last_verified as string | undefined) ??
          "";
        const rawSources = Array.isArray(data.sources)
          ? data.sources
          : Array.isArray(data.documents)
            ? data.documents
            : [];

        setRulesStatus({
          lastVerified: rawLastVerified || "Pending",
          sourceCount: rawSources.length,
          sources: rawSources as RulesStatusData["sources"],
          isLive: true,
        });
        setRulesOffline(false);
      } catch {
        if (!cancelled) {
          setRulesOffline(true);
        }
      }
    }

    loadRulesStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const navLinks = [
    { href: "/", label: t.home },
    { href: "/alternatives", label: t.alternatives },
    { href: "/routes", label: t.routes },
    { href: "/nearby", label: t.nearby },
  ];

  const isPendingVerification =
    !rulesStatus ||
    !rulesStatus.lastVerified ||
    rulesStatus.lastVerified.toLowerCase().includes("not yet") ||
    rulesStatus.lastVerified.toLowerCase().includes("pending");

  const badgeText = rulesOffline
    ? t.rulesUnavailable
    : isPendingVerification
      ? t.rulesPending
      : `${t.rulesVerified}: ${rulesStatus.lastVerified}`;

  return (
    <motion.header
      initial={reduceMotion ? false : { y: -14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-30 border-b border-[#D9E1E8] bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <motion.span
              whileHover={reduceMotion ? undefined : { scale: 1.08, rotate: -3 }}
              whileTap={{ scale: 0.96 }}
              className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#E7EFF4] text-[#2E4D60] ring-1 ring-[#D9E1E8]"
            >
              <CloudFog className="h-5 w-5" aria-hidden="true" />
            </motion.span>
            <span className="flex flex-col leading-tight sm:flex-row sm:items-center sm:gap-2">
              <span className="text-base font-bold tracking-tight text-[#22313F]">{t.brand}</span>
              <span className="rounded-full bg-[#E7EFF4] px-2.5 py-0.5 text-xs font-medium text-[#2E4D60] ring-1 ring-[#D9E1E8]">
                {t.subtitle}
              </span>
            </span>
          </Link>

          {/* Mobile language toggle */}
          <div
            role="group"
            aria-label={t.toggleLabel}
            className="inline-flex items-center rounded-full border border-slate-200/80 bg-slate-100/80 p-0.5 sm:hidden"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                lang === "en"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              aria-pressed={lang === "hi"}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                lang === "hi"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              हिं
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 text-sm font-medium">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-3 py-1.5 transition-all duration-200 ${
                    isActive
                      ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200/80"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {/* Rules last verified badge */}
            <span
              title={
                rulesStatus
                  ? `${rulesStatus.sourceCount} official sources tracked (${rulesStatus.lastVerified})`
                  : badgeText
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition-colors ${
                rulesOffline || isPendingVerification
                  ? "bg-amber-50/90 text-amber-800 ring-amber-200/80"
                  : "bg-emerald-50/90 text-emerald-800 ring-emerald-200/80"
              }`}
            >
              {rulesOffline || isPendingVerification ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="leading-snug">{badgeText}</span>
            </span>

            {/* Desktop language toggle */}
            <div
              role="group"
              aria-label={t.toggleLabel}
              className="hidden items-center gap-0.5 rounded-full border border-slate-200/80 bg-slate-100/80 p-0.5 sm:inline-flex"
            >
              <Languages className="ml-2 mr-1 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                  lang === "en"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                aria-pressed={lang === "hi"}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                  lang === "hi"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिं
              </button>
            </div>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
