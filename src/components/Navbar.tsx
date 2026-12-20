"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { CloudFog, Menu, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";
import type { RulesStatusData } from "@/components/journey/types";

export function Navbar() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [lang, setLang] = useLanguage();
  const t = TRANSLATIONS[lang].navbar;

  const [rulesStatus, setRulesStatus] = useState<RulesStatusData | null>(null);
  const [rulesOffline, setRulesOffline] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
<<<<<<< HEAD
    <header className="sticky top-0 z-30 border-b border-slate-300/80 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-sky-700 ring-1 ring-sky-200/80 transition-transform duration-300 group-hover:scale-105">
            <CloudFog className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-base font-bold tracking-tight text-navy">
              {t.brand}
            </span>
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-500">
              {t.subtitle}
=======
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
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
            </span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`group relative px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? "text-navy" : "text-slate-600 hover:text-navy"
                }`}
              >
                <span>{link.label}</span>
                {isActive ? (
                  <motion.span
                    layoutId="nav-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-x-3 bottom-0.5 h-[2px] bg-teal"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0.5 h-[2px] origin-left scale-x-0 bg-navy/40 transition-transform duration-200 ease-out group-hover:scale-x-100"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden items-center gap-2.5 md:flex">
          <span
            title={
              rulesStatus
                ? `${rulesStatus.sourceCount} official sources tracked (${rulesStatus.lastVerified})`
                : badgeText
            }
            className={`hidden items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium lg:inline-flex ${
              rulesOffline || isPendingVerification
                ? "border-ochre-border bg-ochre-soft text-[#7A5416]"
                : "border-teal/30 bg-teal-light text-teal-dark"
            }`}
          >
            {rulesOffline || isPendingVerification ? (
              <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-ochre" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
            )}
            <span className="max-w-[165px] truncate">{badgeText}</span>
          </span>

          {/* Language Toggle */}
          <div
            role="group"
            aria-label={t.toggleLabel}
            className="inline-flex items-center rounded border border-slate-300 bg-paper p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-sm px-2 py-0.5 transition-colors ${
                lang === "en" ? "bg-white text-navy shadow-sm" : "text-slate-600 hover:text-navy"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              aria-pressed={lang === "hi"}
              className={`rounded-sm px-2 py-0.5 transition-colors ${
                lang === "hi" ? "bg-white text-navy shadow-sm" : "text-slate-600 hover:text-navy"
              }`}
            >
              हिं
            </button>
          </div>

          <Link
            href="/login"
            className="rounded px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-paper hover:text-navy"
          >
            {lang === "hi" ? "लॉग इन" : "Log in"}
          </Link>
          <Link
            href="/signup"
            className="rounded bg-navy px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-navy-light"
          >
            {lang === "hi" ? "साइन अप" : "Sign up"}
          </Link>
        </div>

        {/* Mobile Menu Button & Language */}
        <div className="flex items-center gap-2 md:hidden">
          <div
            role="group"
            aria-label={t.toggleLabel}
            className="inline-flex items-center rounded border border-slate-300 bg-paper p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-pressed={lang === "en"}
              className={`rounded-sm px-2 py-0.5 ${
                lang === "en" ? "bg-white text-navy shadow-sm" : "text-slate-600"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("hi")}
              aria-pressed={lang === "hi"}
              className={`rounded-sm px-2 py-0.5 ${
                lang === "hi" ? "bg-white text-navy shadow-sm" : "text-slate-600"
              }`}
            >
              हिं
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-slate-300 text-navy hover:bg-paper"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col divide-y divide-slate-100">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`py-2.5 text-sm font-medium ${
                    isActive ? "border-l-2 border-teal pl-2.5 text-navy" : "text-slate-600"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium ${
                rulesOffline || isPendingVerification
                  ? "border-ochre-border bg-ochre-soft text-[#7A5416]"
                  : "border-teal/30 bg-teal-light text-teal-dark"
              }`}
            >
              {rulesOffline || isPendingVerification ? (
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-ochre" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
              )}
              <span>{badgeText}</span>
            </span>

            <div className="flex items-center gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy"
              >
                {lang === "hi" ? "लॉग इन" : "Log in"}
              </Link>
              <Link
                href="/signup"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded bg-navy px-3 py-1.5 text-xs font-semibold text-white"
              >
                {lang === "hi" ? "साइन अप" : "Sign up"}
              </Link>
            </div>
          </div>
        </div>
<<<<<<< HEAD
      )}
    </header>
=======
      </div>
    </motion.header>
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
  );
}
