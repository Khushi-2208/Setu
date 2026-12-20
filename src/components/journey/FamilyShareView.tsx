"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  CloudFog,
  Eye,
  ExternalLink,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { RecommendationAction } from "@/types/setu";
import {
  TRANSLATIONS,
  formatDelayDuration,
  formatTimestamp,
  useLanguage,
} from "./i18n";
import { AnimatedProgressBar, FadeIn } from "./SoftMotion";
import {
  createDemoAdvice,
  normalizeAdvicePayload,
  readDemoShare,
  type NormalizedAdvice,
} from "./types";

interface FamilyShareViewProps {
  token: string;
}

const ACTION_BADGE: Record<RecommendationAction, string> = {
<<<<<<< HEAD
  wait: "bg-ochre text-navy",
  rebook: "bg-navy text-white",
  cancel: "bg-red-700 text-white",
  switch: "bg-teal text-white",
=======
  wait: "bg-[#F6EFE2] text-[#7A5B20] border border-[#E3D3B6]",
  rebook: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
  cancel: "bg-[#F5E8E5] text-[#8C3F35] border border-[#E3C6C1]",
  switch: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
};

function isExplicitlyInvalidToken(token: string): boolean {
  const lower = token.trim().toLowerCase();
  return (
    !lower ||
    lower === "expired" ||
    lower === "invalid" ||
    lower.startsWith("expired-") ||
    lower.startsWith("invalid-")
  );
}

export function FamilyShareView({ token }: FamilyShareViewProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].familyShare;
  const tAdvice = TRANSLATIONS[lang].advice;

  const [advice, setAdvice] = useState<NormalizedAdvice | null>(null);
  const [loading, setLoading] = useState(true);
  const [invalidOrExpired, setInvalidOrExpired] = useState(false);

  const loadShareSnapshot = useCallback(async () => {
    setLoading(true);

    if (isExplicitlyInvalidToken(token)) {
      setInvalidOrExpired(true);
      setAdvice(null);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`/api/share/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });

      if (res.status === 404 || res.status === 410 || res.status === 403 || res.status === 400) {
        if (token === "demo-token") {
          setAdvice(createDemoAdvice({ shareToken: "demo-token" }));
          setInvalidOrExpired(false);
        } else {
          const cached = readDemoShare(token);
          if (cached) {
            setAdvice(cached);
            setInvalidOrExpired(false);
          } else {
            setInvalidOrExpired(true);
            setAdvice(null);
          }
        }
        setLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }

      const data = (await res.json()) as Record<string, unknown>;

      if (data.expired === true || data.valid === false || typeof data.error === "string") {
        setInvalidOrExpired(true);
        setAdvice(null);
        setLoading(false);
        return;
      }

      const normalized = normalizeAdvicePayload(data);
      if (normalized) {
        setAdvice(normalized);
        setInvalidOrExpired(false);
      } else {
        const cached = readDemoShare(token);
        setAdvice(cached ?? createDemoAdvice({ shareToken: token }));
        setInvalidOrExpired(false);
      }
    } catch {
      const cached = readDemoShare(token);
      if (cached || token === "demo-token" || token.startsWith("demo-")) {
        setAdvice(cached ?? createDemoAdvice({ shareToken: token }));
        setInvalidOrExpired(false);
      } else {
        setInvalidOrExpired(true);
        setAdvice(null);
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadShareSnapshot();
  }, [loadShareSnapshot]);

  if (loading && !advice && !invalidOrExpired) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 rounded-lg border border-slate-300/80 bg-white p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-teal" aria-hidden="true" />
          <span>{t.loading}</span>
        </div>
        <div className="h-28 animate-pulse rounded-md bg-paper" />
        <div className="h-36 animate-pulse rounded-md bg-paper" />
      </div>
    );
  }

  if (invalidOrExpired || !advice) {
    return (
<<<<<<< HEAD
      <FadeIn>
        <div className="mx-auto max-w-xl rounded-lg border border-red-300 bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-red-50 text-red-700">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
=======
      <>
        <SoftMotionStyles />
        <div className="setu-fade-up mx-auto max-w-xl rounded-3xl border border-[#E3C6C1] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-navy">{t.expiredTitle}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.expiredBody}</p>
          <p className="mt-2 text-xs text-slate-500">{t.expiredHint}</p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md bg-navy px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-light"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.backHome}</span>
            </Link>
          </div>
        </div>
      </FadeIn>
    );
  }

  const actionCopy = tAdvice.actions[advice.action] ?? tAdvice.actions.wait;
  const fogPct = Math.round(advice.fog_risk.score * 100);
  const fogBarColor =
    fogPct >= 75
      ? "bg-red-700"
      : fogPct >= 50
        ? "bg-ochre"
        : fogPct >= 25
          ? "bg-navy"
          : "bg-teal";

  return (
<<<<<<< HEAD
    <FadeIn>
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Header Card */}
        <section className="rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
=======
    <>
      <SoftMotionStyles />
      <div className="setu-fade-up mx-auto max-w-4xl space-y-5 bg-[#F3F6F8] p-1 text-[#22313F] sm:p-4">
        {/* Header Card with Family Live Share Illustration */}
        <section className="rounded-3xl border border-[#D9E1E8] bg-gradient-to-br from-white via-[#F7FAFC] to-[#EDF3F6] p-5 shadow-sm sm:p-6">
          <div className="grid items-center gap-5 md:grid-cols-12">
            <div className="md:col-span-7">
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded border border-teal/30 bg-teal-light px-2.5 py-0.5 text-[11px] font-semibold text-teal-dark">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.readOnlyBadge}
                </span>
                <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                  <HeartHandshake className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                  {t.reassuringBadge}
                </span>
                {advice.is_simulated && (
                  <span className="rounded border border-ochre-border bg-ochre-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5416]">
                    {tAdvice.simulatedBadge}
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-xl font-bold text-navy sm:text-2xl">
                {t.title}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                {t.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={loadShareSnapshot}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-paper px-3.5 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{t.refresh}</span>
            </button>
          </div>

          {advice.is_simulated && (
            <div className="mt-4 rounded-md border border-ochre-border bg-ochre-soft px-4 py-2.5 text-xs text-[#6B4A12]">
              {t.simulatedBanner}
            </div>
          )}

          {/* Journey Summary Strip */}
          <dl className="mt-5 grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-paper/60 p-4 sm:grid-cols-3">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t.travellerRoute}
              </dt>
              <dd className="mt-1 text-sm font-bold text-navy">
                <span className="uppercase">{advice.journey.mode}</span> {advice.journey.number} ·{" "}
                {advice.journey.from} → {advice.journey.to}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t.departure}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {formatTimestamp(advice.journey.depart_time, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {t.lastChecked}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {formatTimestamp(advice.journey.last_checked, lang)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Recommended Action & Delay Status */}
        <section className="grid gap-5 sm:grid-cols-2">
          <article className="rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t.status}
            </span>
            <p className="mt-2 font-display text-base font-bold text-navy">
              {advice.journey.delay_minutes && advice.journey.delay_minutes > 0
                ? formatDelayDuration(advice.journey.delay_minutes, lang)
                : tAdvice.onTime}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{advice.situation}</p>
          </article>

          <article className="rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {tAdvice.cards.action}
            </span>
            <div className="mt-2.5">
              <span
                className={`inline-flex items-center rounded px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider ${
                  ACTION_BADGE[advice.action] ?? ACTION_BADGE.wait
                }`}
              >
                {actionCopy.label}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{actionCopy.hint}</p>
          </article>
        </section>

        {/* Fog Risk Outlook */}
        <section className="rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
              <CloudFog className="h-4 w-4 text-teal" aria-hidden="true" />
              {tAdvice.cards.fogOutlook}
            </h2>
            <span className="font-display text-xs font-bold text-navy">
              {advice.fog_risk.score.toFixed(2)} / 1.00 ({fogPct}%)
            </span>
          </div>

          <AnimatedProgressBar
            percent={fogPct}
            barClassName={fogBarColor}
            label={tAdvice.fog.score}
          />

          {advice.outlook && (
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{advice.outlook}</p>
          )}

          {typeof advice.fog_risk.visibility_m === "number" && (
            <p className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-slate-200 bg-paper px-2.5 py-1 text-xs font-medium text-navy">
              <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              {tAdvice.fog.visibility}: {advice.fog_risk.visibility_m} m
            </p>
          )}

          {advice.fog_risk.reasons.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
              {advice.fog_risk.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </section>

        {/* Deadline & Official Links */}
        {advice.deadline && (
          <section className="rounded-lg border border-ochre-border bg-ochre-soft p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#8C6118]" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B4A12]">
                  {tAdvice.cards.deadline}
                </h2>
                <p className="text-sm font-semibold leading-relaxed text-[#4F360B]">
                  {advice.deadline}
                </p>
                <p className="text-xs text-[#7A5416]">{tAdvice.deadlineNote}</p>
              </div>
            </div>
          </section>
        )}

        {advice.citations.length > 0 && (
          <section className="rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
            <h2 className="font-display text-sm font-bold text-navy">
              {tAdvice.cards.citations}
            </h2>
            <ul className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
              {advice.citations.map((cite, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-paper/50 px-3.5 py-2.5"
                >
                  <span className="font-medium text-navy">{cite.source_name}</span>
                  {cite.url && (
                    <a
                      href={cite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                    >
                      <span>Official</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </FadeIn>
  );
}
