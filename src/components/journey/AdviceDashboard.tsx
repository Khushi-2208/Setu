"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Armchair,
  Car,
  CheckSquare,
  Clock,
  CloudFog,
  Coffee,
  Cross,
  ExternalLink,
  Eye,
  FileText,
  RefreshCw,
  ShieldCheck,
  Square,
  Thermometer,
  Wind,
} from "lucide-react";
import type { RecommendationAction } from "@/types/setu";
import {
  TRANSLATIONS,
  formatDelayDuration,
  formatTimestamp,
  useLanguage,
} from "./i18n";
import { SafeIllustration } from "./SoftMotion";
import type { NormalizedAdvice } from "./types";

interface AdviceDashboardProps {
  advice: NormalizedAdvice | null;
  loading?: boolean;
  onRefresh?: () => void;
  rulesLastVerified?: string;
}

const ACTION_STYLES: Record<
  RecommendationAction,
  { bg: string; border: string; badge: string; text: string }
> = {
  wait: {
    bg: "bg-[#F6EFE2]",
    border: "border-[#E3D3B6]",
    badge: "bg-[#F6EFE2] text-[#7A5B20] border border-[#E3D3B6]",
    text: "text-[#22313F]",
  },
  rebook: {
    bg: "bg-[#E7EFF5]",
    border: "border-[#C8D8E5]",
    badge: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
    text: "text-[#22313F]",
  },
  cancel: {
    bg: "bg-[#F5E8E5]",
    border: "border-[#E3C6C1]",
    badge: "bg-[#F5E8E5] text-[#8C3F35] border border-[#E3C6C1]",
    text: "text-[#22313F]",
  },
  switch: {
    bg: "bg-[#E7EFF5]",
    border: "border-[#C8D8E5]",
    badge: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
    text: "text-[#22313F]",
  },
};

function getFogTier(score: number) {
  if (score >= 0.75) {
    return {
      key: "severe" as const,
      barColor: "bg-gradient-to-r from-orange-500 to-rose-500",
      pillColor: "bg-rose-100/90 text-rose-800 ring-rose-200",
    };
  }
  if (score >= 0.5) {
    return {
      key: "high" as const,
      barColor: "bg-gradient-to-r from-amber-400 to-orange-500",
      pillColor: "bg-amber-100/90 text-amber-900 ring-amber-200",
    };
  }
  if (score >= 0.25) {
    return {
      key: "moderate" as const,
      barColor: "bg-gradient-to-r from-sky-400 to-indigo-500",
      pillColor: "bg-sky-100/90 text-sky-800 ring-sky-200",
    };
  }
  return {
    key: "low" as const,
    barColor: "bg-gradient-to-r from-emerald-400 to-teal-500",
    pillColor: "bg-emerald-100/90 text-emerald-800 ring-emerald-200",
  };
}

export function AdviceDashboard({
  advice,
  loading = false,
  onRefresh,
  rulesLastVerified,
}: AdviceDashboardProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].advice;
  const reduceMotion = useReducedMotion();

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const journeyId = advice?.journey.id ?? "none";

  useEffect(() => {
    if (!journeyId || journeyId === "none") return;
    try {
      const saved = window.localStorage.getItem(`setu_checklist_${journeyId}`);
      if (saved) {
        setCheckedItems(JSON.parse(saved) as Record<string, boolean>);
      } else {
        setCheckedItems({});
      }
    } catch {
      setCheckedItems({});
    }
  }, [journeyId]);

  function toggleChecklistItem(index: number) {
    const key = String(index);
    setCheckedItems((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(`setu_checklist_${journeyId}`, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  if (loading && !advice) {
    return (
      <section className="w-full rounded-3xl border border-[#D9E1E8] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-sky-600" aria-hidden="true" />
          <span>{t.loading}</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-32 animate-pulse rounded-2xl bg-slate-100 sm:col-span-2" />
        </div>
      </section>
    );
  }

  if (!advice) {
    return (
      <section className="w-full rounded-3xl border border-dashed border-slate-300 bg-white/80 p-8 text-center shadow-sm">
        <CloudFog className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">{t.emptyTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{t.emptyBody}</p>
      </section>
    );
  }

  const actionMeta = ACTION_STYLES[advice.action] ?? ACTION_STYLES.wait;
  const actionCopy = t.actions[advice.action] ?? t.actions.wait;
  const fogScorePct = Math.round(advice.fog_risk.score * 100);
  const fogTier = getFogTier(advice.fog_risk.score);
  const verifiedBadgeText =
    rulesLastVerified || advice.lastVerified || advice.citations[0]?.last_verified || "Pending";

  const completedCount = advice.checklist.reduce(
    (acc, _item, idx) => (checkedItems[String(idx)] ? acc + 1 : acc),
    0
  );

  return (
    <motion.section
      aria-labelledby="advice-dashboard-heading"
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      className="w-full space-y-5"
    >
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#D9E1E8] bg-white px-5 py-4 shadow-sm sm:px-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="advice-dashboard-heading" className="text-lg font-bold text-slate-900">
              {t.title}
            </h2>
            <span
              className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold ring-1 ${
                advice.is_simulated
                  ? "bg-amber-50 text-amber-800 ring-amber-200/80"
                  : "bg-emerald-50 text-emerald-800 ring-emerald-200/80"
              }`}
            >
              {advice.is_simulated ? t.simulatedBadge : t.liveBadge}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            <span className="font-semibold uppercase text-slate-800">
              {advice.journey.mode} {advice.journey.number}
            </span>{" "}
            · {advice.journey.from} → {advice.journey.to} · {t.lastChecked}:{" "}
            {formatTimestamp(advice.journey.last_checked, lang)}
          </p>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200/90 bg-slate-50/90 px-4 py-1.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-100 active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{loading ? t.refreshing : t.refresh}</span>
          </button>
        )}
      </div>

      {/* 1. Recommended Action Hero Card (Full Width) */}
      <div
        className={`rounded-3xl border p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-300 hover:shadow-md sm:p-6 ${actionMeta.bg} ${actionMeta.border}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              {t.cards.action}
            </span>
            <p className={`text-sm font-medium leading-relaxed sm:text-base ${actionMeta.text}`}>
              {actionCopy.hint}
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-2xl px-5 py-2.5 text-sm font-extrabold tracking-wide shadow-sm ${actionMeta.badge}`}
          >
            {actionCopy.label}
          </span>
        </div>
      </div>

      {/* 2. Situation & 3. Fog Outlook */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Situation Card */}
        <article className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <AlertCircle className="h-4 w-4 text-sky-600" aria-hidden="true" />
              {t.cards.situation}
            </h3>
            <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-semibold text-slate-700">
              {advice.journey.delay_minutes && advice.journey.delay_minutes > 0
                ? `${t.delayLabel}: ${formatDelayDuration(advice.journey.delay_minutes, lang)}`
                : t.onTime}
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-700">{advice.situation}</p>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
              {advice.journey.status}
            </span>
            <span>·</span>
            <span>{advice.is_simulated ? t.simulatedBadge : t.liveBadge}</span>
          </div>
        </article>

        {/* Fog Outlook Card */}
        <article className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CloudFog className="h-4 w-4 text-sky-600" aria-hidden="true" />
              {t.cards.fogOutlook}
            </h3>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-semibold ring-1 ${fogTier.pillColor}`}
            >
              {t.fog.tiers[fogTier.key]}
            </span>
          </div>

          {/* Score meter */}
          <div className="mt-3.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-slate-600">{t.fog.score}</span>
              <span className="font-bold text-slate-900">
                {advice.fog_risk.score.toFixed(2)} / 1.00 ({fogScorePct}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={fogScorePct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t.fog.score}
              className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className={`h-full rounded-full transition-all duration-700 ease-out ${fogTier.barColor}`}
                style={{ width: `${fogScorePct}%` }}
              />
            </div>
          </div>

          {advice.outlook && (
            <p className="mt-3 text-xs leading-relaxed text-slate-600">{advice.outlook}</p>
          )}

          {/* Weather telemetry pills */}
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-700">
            {typeof advice.fog_risk.visibility_m === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 ring-1 ring-slate-200/80">
                <Eye className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {t.fog.visibility}: {advice.fog_risk.visibility_m} m
              </span>
            )}
            {typeof advice.fog_risk.temperature_c === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 ring-1 ring-slate-200/80">
                <Thermometer className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {advice.fog_risk.temperature_c}°C
                {typeof advice.fog_risk.dew_point_c === "number"
                  ? ` / ${advice.fog_risk.dew_point_c}°C`
                  : ""}
              </span>
            )}
            {typeof advice.fog_risk.wind_kmh === "number" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1 ring-1 ring-slate-200/80">
                <Wind className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {advice.fog_risk.wind_kmh} km/h
              </span>
            )}
          </div>

          {advice.fog_risk.reasons.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
              {advice.fog_risk.reasons.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* 4. Deadline Card (Full Width) */}
      <article className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-amber-50/80 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.03)] sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-amber-950">{t.cards.deadline}</h3>
            <p className="text-sm font-semibold leading-relaxed text-amber-900 sm:text-base">
              {advice.deadline || t.deadlineNote}
            </p>
            <p className="text-xs leading-relaxed text-amber-800/90">{t.deadlineNote}</p>
          </div>
        </div>
      </article>

      {/* 5. Rule Citations & Verification — Full Page Width */}
      <article className="w-full rounded-3xl border border-sky-100/90 bg-white/95 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] transition-all duration-300 hover:shadow-md sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{t.cards.citations}</span>
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/80">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t.rulesVerifiedLabel}: {verifiedBadgeText}
          </span>
        </div>

        {advice.citations.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-600">
            {t.noCitations}
          </p>
        ) : (
          <div className="mt-4 grid gap-3.5 md:grid-cols-2">
            {advice.citations.map((cite, idx) => (
              <div
                key={`${cite.source_name}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50/80 to-sky-50/30 p-4 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold leading-snug text-slate-900">
                      {cite.source_name}
                    </span>
                    {cite.url && (
                      <a
                        href={cite.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 font-semibold text-sky-700 ring-1 ring-sky-200/80 transition hover:bg-sky-50"
                      >
                        <span>Official</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {cite.snippet && (
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {cite.snippet}
                    </p>
                  )}
                </div>
                <p className="mt-3 border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-500">
                  {t.rulesVerifiedLabel}: {cite.last_verified || verifiedBadgeText}
                </p>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 6. Station Survival Guide & While-You-Wait Checklist — Full Page Width */}
      <article className="w-full rounded-3xl border border-emerald-100/90 bg-gradient-to-br from-white via-emerald-50/20 to-sky-50/25 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>{t.survivalGuide.title}</span>
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {t.survivalGuide.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {advice.checklist.length > 0 && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                {completedCount}/{advice.checklist.length} {t.checklistProgress}
              </span>
            )}
            <Link
              href="/nearby"
              className="rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-50"
            >
              {t.survivalGuide.nearbyLink}
            </Link>
          </div>
        </div>

        <div className="mt-5 grid items-start gap-6 lg:grid-cols-12">
          {/* Left: Visual Station Survival Guide (Illustration + 4 Amenity Cards) */}
          <div className="space-y-3 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white p-1.5 shadow-sm">
              <SafeIllustration
                src="/images/station-amenities.svg"
                alt={t.survivalGuide.imageAlt}
                width={540}
                height={340}
                sizes="(max-width: 1024px) 100vw, 420px"
                className="h-auto w-full rounded-xl object-cover"
                fallbackIcon={<Coffee className="h-8 w-8 text-emerald-600" aria-hidden="true" />}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/nearby"
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Armchair className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  <span>{t.survivalGuide.amenities.restrooms.label}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {t.survivalGuide.amenities.restrooms.hint}
                </p>
              </Link>

              <Link
                href="/nearby"
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Coffee className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  <span>{t.survivalGuide.amenities.food.label}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {t.survivalGuide.amenities.food.hint}
                </p>
              </Link>

              <Link
                href="/nearby"
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Cross className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                  <span>{t.survivalGuide.amenities.pharmacy.label}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {t.survivalGuide.amenities.pharmacy.hint}
                </p>
              </Link>

              <Link
                href="/routes"
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-3 transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-sm"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Car className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                  <span>{t.survivalGuide.amenities.transport.label}</span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-600">
                  {t.survivalGuide.amenities.transport.hint}
                </p>
              </Link>
            </div>
          </div>

          {/* Right: Interactive While-You-Wait Checklist */}
          <div className="lg:col-span-7">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.cards.checklist}
            </h4>
            {advice.checklist.length === 0 ? (
              <p className="mt-3 text-xs text-slate-600">{t.checklistEmpty}</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {advice.checklist.map((item, idx) => {
                  const isChecked = Boolean(checkedItems[String(idx)]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        onClick={() => toggleChecklistItem(idx)}
                        className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-xs leading-relaxed transition-all duration-200 active:scale-[0.99] sm:text-sm ${
                          isChecked
                            ? "border-emerald-200 bg-emerald-50/70 text-slate-500 line-through"
                            : "border-slate-200/80 bg-white/90 text-slate-800 hover:border-sky-200 hover:bg-sky-50/40"
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 transition-transform duration-200"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="mt-0.5 h-4 w-4 shrink-0 text-slate-400"
                            aria-hidden="true"
                          />
                        )}
                        <span>{item}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </article>
    </motion.section>
  );
}
