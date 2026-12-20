"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CloudFog, ShieldCheck, ShieldAlert, Languages, LogOut, UserCircle2 } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeProvider";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";
import type { RulesStatusData } from "@/components/journey/types";

interface SessionUser {
  id: string;
  email: string;
  name: string;
  provider: "aws-cognito" | "local-demo";
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [lang, setLang] = useLanguage();
  const t = TRANSLATIONS[lang].navbar;

  const [rulesStatus, setRulesStatus] = useState<RulesStatusData | null>(null);
  const [rulesOffline, setRulesOffline] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadUser() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { user: SessionUser | null };
        if (!cancelled) setUser(data.user ?? null);
      } catch {
        // Ignore transient failure
      }
    }
    void loadUser();
    const onAuthChange = () => void loadUser();
    window.addEventListener("setu-auth-changed", onAuthChange);
    return () => {
      cancelled = true;
      window.removeEventListener("setu-auth-changed", onAuthChange);
    };
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/me", { method: "DELETE" });
      setUser(null);
      window.dispatchEvent(new Event("setu-auth-changed"));
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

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
    { href: user ? "/dashboard" : "/", label: t.home },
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
    <header className="sticky top-0 z-30 border-b border-sky-100/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-100 to-indigo-100 text-sky-700 ring-1 ring-sky-200/80 transition-transform duration-300 group-hover:scale-105">
              <CloudFog className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight sm:flex-row sm:items-center sm:gap-2">
              <span className="text-base font-bold tracking-tight">{t.brand}</span>
              <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-100">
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

            {/* Auth controls */}
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-1.5">
                <span
                  title={`${user.email} (${user.provider})`}
                  className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 md:inline-flex"
                >
                  <UserCircle2 className="h-3.5 w-3.5 text-sky-700" />
                  <span className="max-w-[110px] truncate">{user.name}</span>
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{loggingOut ? "..." : lang === "hi" ? "लॉग आउट" : "Logout"}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href="/login"
                  className="rounded-full px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  {lang === "hi" ? "लॉग इन" : "Log in"}
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-3.5 py-1 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow"
                >
                  {lang === "hi" ? "साइन अप" : "Sign up"}
                </Link>
              </div>
            )}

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
    </header>
  );
}
