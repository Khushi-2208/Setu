"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
<<<<<<< HEAD
import { motion } from "framer-motion";
=======
import { motion, useReducedMotion } from "framer-motion";
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
import {
  AlertCircle,
  Armchair,
  ArrowRight,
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
import { AnimatedProgressBar, HoverLift } from "./SoftMotion";
import type { NormalizedAdvice } from "./types";

interface AdviceDashboardProps {
  advice: NormalizedAdvice | null;
  loading?: boolean;
  onRefresh?: () => void;
  rulesLastVerified?: string;
}

const ACTION_STYLES: Record<
  RecommendationAction,
  { border: string; accent: string; badge: string; text: string }
> = {
  wait: {
<<<<<<< HEAD
    border: "border-ochre-border",
    accent: "bg-ochre",
    badge: "bg-ochre text-navy",
    text: "text-[#5C3F0E]",
  },
  rebook: {
    border: "border-navy/25",
    accent: "bg-navy",
    badge: "bg-navy text-white",
    text: "text-navy",
  },
  cancel: {
    border: "border-red-300",
    accent: "bg-red-700",
    badge: "bg-red-700 text-white",
    text: "text-red-900",
  },
  switch: {
    border: "border-teal/40",
    accent: "bg-teal",
    badge: "bg-teal text-white",
    text: "text-teal-dark",
=======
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
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
  },
};

function getFogTier(score: number) {
  if (score >= 0.75) {
    return {
      key: "severe" as const,
      barColor: "bg-red-700",
      pillColor: "border-red-300 bg-red-50 text-red-800",
    };
  }
  if (score >= 0.5) {
    return {
      key: "high" as const,
      barColor: "bg-ochre",
      pillColor: "border-ochre-border bg-ochre-soft text-[#7A5416]",
    };
  }
  if (score >= 0.25) {
    return {
      key: "moderate" as const,
      barColor: "bg-navy",
      pillColor: "border-slate-300 bg-paper text-navy",
    };
  }
  return {
    key: "low" as const,
    barColor: "bg-teal",
    pillColor: "border-teal/30 bg-teal-light text-teal-dark",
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
<<<<<<< HEAD
      <section className="w-full rounded-lg border border-slate-300/80 bg-white p-6">
=======
      <section className="w-full rounded-3xl border border-[#D9E1E8] bg-white p-6 shadow-sm">
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <RefreshCw className="h-4 w-4 animate-spin text-teal" aria-hidden="true" />
          <span>{t.loading}</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="h-28 animate-pulse rounded-md bg-paper" />
          <div className="h-28 animate-pulse rounded-md bg-paper" />
          <div className="h-32 animate-pulse rounded-md bg-paper sm:col-span-2" />
        </div>
      </section>
    );
  }

  if (!advice) {
    return (
      <section className="w-full rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
        <CloudFog className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 font-display text-base font-semibold text-navy">{t.emptyTitle}</h2>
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

  const hasDelay = Boolean(advice.journey.delay_minutes && advice.journey.delay_minutes > 0);
  const isCriticalDelay = Boolean(
    advice.journey.delay_minutes && advice.journey.delay_minutes >= 180
  );

  return (
<<<<<<< HEAD
    <section aria-labelledby="advice-dashboard-heading" className="w-full space-y-5">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300/80 bg-white px-5 py-3.5 sm:px-6">
=======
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
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="advice-dashboard-heading"
              className="font-display text-lg font-bold tracking-tight text-navy"
            >
              {t.title}
            </h2>
            <span
              className={`inline-flex items-center rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                advice.is_simulated
                  ? "border-ochre-border bg-ochre-soft text-[#7A5416]"
                  : "border-teal/30 bg-teal-light text-teal-dark"
              }`}
            >
              {advice.is_simulated ? t.simulatedBadge : t.liveBadge}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            <span className="font-semibold uppercase text-navy">
              {advice.journey.mode} {advice.journey.number}
            </span>{" "}
            · {advice.journey.from} → {advice.journey.to} · {t.lastChecked}:{" "}
            {formatTimestamp(advice.journey.last_checked, lang)}
          </p>
        </div>

        {onRefresh && (
          <motion.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.985 }}
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-paper px-3.5 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-white disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{loading ? t.refreshing : t.refresh}</span>
          </motion.button>
        )}
      </div>

      {/* 1. Recommended Action Banner */}
      <div
        className={`relative overflow-hidden rounded-lg border bg-white ${actionMeta.border}`}
      >
        <div className={`absolute inset-y-0 left-0 w-1.5 ${actionMeta.accent}`} aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 pl-6 pr-5 sm:py-5 sm:pl-7 sm:pr-6">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t.cards.action}
            </span>
            <p className={`text-sm font-medium leading-relaxed sm:text-base ${actionMeta.text}`}>
              {actionCopy.hint}
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-md px-4 py-2 font-display text-xs font-bold uppercase tracking-wider sm:text-sm ${actionMeta.badge}`}
          >
            {actionCopy.label}
          </span>
        </div>
      </div>

      {/* 2. Situation & 3. Fog Outlook */}
      <div className="grid gap-5 md:grid-cols-2">
        {/* Situation Card */}
        <HoverLift>
          <article className="h-full rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
                <AlertCircle className="h-4 w-4 text-teal" aria-hidden="true" />
                <span>{t.cards.situation}</span>
              </h3>
              <span
                className={`rounded border px-2.5 py-0.5 text-[11px] font-semibold ${
                  isCriticalDelay
                    ? "border-red-300 bg-red-50 text-red-800"
                    : hasDelay
                      ? "border-ochre-border bg-ochre-soft text-[#7A5416]"
                      : "border-teal/30 bg-teal-light text-teal-dark"
                }`}
              >
                {hasDelay
                  ? `${t.delayLabel}: ${formatDelayDuration(advice.journey.delay_minutes, lang)}`
                  : t.onTime}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-700">{advice.situation}</p>

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="rounded border border-slate-200 bg-paper px-2 py-0.5 font-medium text-navy">
                {advice.journey.status}
              </span>
              <span>·</span>
              <span>{advice.is_simulated ? t.simulatedBadge : t.liveBadge}</span>
            </div>
          </article>
        </HoverLift>

        {/* Fog Outlook Card */}
        <HoverLift>
          <article className="h-full rounded-lg border border-slate-300/80 bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
                <CloudFog className="h-4 w-4 text-teal" aria-hidden="true" />
                <span>{t.cards.fogOutlook}</span>
              </h3>
              <span
                className={`rounded border px-2.5 py-0.5 text-[11px] font-semibold ${fogTier.pillColor}`}
              >
                {t.fog.tiers[fogTier.key]}
              </span>
            </div>

            {/* Animated Fog Risk Progress Bar */}
            <div className="mt-4">
              <div className="mb-2 flex items-baseline justify-between text-xs">
                <span className="font-medium text-slate-600">{t.fog.score}</span>
                <span className="font-display text-sm font-bold text-navy">
                  {advice.fog_risk.score.toFixed(2)} / 1.00 ({fogScorePct}%)
                </span>
              </div>
              <AnimatedProgressBar
                percent={fogScorePct}
                barClassName={fogTier.barColor}
                label={t.fog.score}
              />
            </div>

            {advice.outlook && (
              <p className="mt-3 text-xs leading-relaxed text-slate-600">{advice.outlook}</p>
            )}

            {/* Compact Telemetry Grid */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-md border border-slate-200 bg-paper/60 text-center">
              <div className="px-2 py-2.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  <span>{t.fog.visibility}</span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-navy">
                  {typeof advice.fog_risk.visibility_m === "number"
                    ? `${advice.fog_risk.visibility_m} m`
                    : "—"}
                </p>
              </div>

              <div className="px-2 py-2.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  <Thermometer className="h-3 w-3" aria-hidden="true" />
                  <span>Temp</span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-navy">
                  {typeof advice.fog_risk.temperature_c === "number"
                    ? `${advice.fog_risk.temperature_c}°C`
                    : "—"}
                  {typeof advice.fog_risk.dew_point_c === "number"
                    ? ` / ${advice.fog_risk.dew_point_c}°`
                    : ""}
                </p>
              </div>

              <div className="px-2 py-2.5">
                <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  <Wind className="h-3 w-3" aria-hidden="true" />
                  <span>{t.fog.wind}</span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-navy">
                  {typeof advice.fog_risk.wind_kmh === "number"
                    ? `${advice.fog_risk.wind_kmh} km/h`
                    : "—"}
                </p>
              </div>
            </div>

            {advice.fog_risk.reasons.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
                {advice.fog_risk.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            )}
          </article>
        </HoverLift>
      </div>

      {/* 4. Refund / TDR Deadline Notice */}
      <article className="rounded-lg border border-ochre-border bg-ochre-soft p-5 sm:px-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-ochre-border bg-white text-[#8C6118]">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#6B4A12]">
              {t.cards.deadline}
            </h3>
            <p className="text-sm font-semibold leading-relaxed text-[#4F360B] sm:text-base">
              {advice.deadline || t.deadlineNote}
            </p>
            <p className="text-xs leading-relaxed text-[#7A5416]">{t.deadlineNote}</p>
          </div>
        </div>
      </article>

      {/* 5. Rule Citations & Verification — Official Document Style */}
      <article className="w-full overflow-hidden rounded-lg border border-slate-300/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-paper/70 px-5 py-3.5 sm:px-6">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy sm:text-base">
            <FileText className="h-4 w-4 text-navy" aria-hidden="true" />
            <span>{t.cards.citations}</span>
          </h3>
          <span className="inline-flex items-center gap-1.5 rounded border border-teal/30 bg-teal-light px-2.5 py-1 text-[11px] font-semibold text-teal-dark">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t.rulesVerifiedLabel}: {verifiedBadgeText}
            </span>
          </span>
        </div>

        <div className="p-5 sm:p-6">
          {advice.citations.length === 0 ? (
            <p className="rounded-md border border-dashed border-slate-300 bg-paper/50 p-4 text-sm leading-relaxed text-slate-600">
              {t.noCitations}
            </p>
          ) : (
            <div className="divide-y divide-slate-200 rounded-md border border-slate-200">
              {advice.citations.map((cite, idx) => (
                <div
                  key={`${cite.source_name}-${idx}`}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-paper/40 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        REF-{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-sm font-semibold text-navy">
                        {cite.source_name}
                      </span>
                    </div>
                    {cite.snippet && (
                      <p className="max-w-3xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {cite.snippet}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      {t.rulesVerifiedLabel}: {cite.last_verified || verifiedBadgeText}
                    </p>
                  </div>

                  {cite.url && (
                    <a
                      href={cite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-paper"
                    >
                      <span>Official Source</span>
                      <ExternalLink className="h-3 w-3 text-teal" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* 6. Station Survival Guide & While-You-Wait Checklist */}
      <article className="w-full overflow-hidden rounded-lg border border-slate-300/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-paper/70 px-5 py-3.5 sm:px-6">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy sm:text-base">
              <CheckSquare className="h-4 w-4 text-teal" aria-hidden="true" />
              <span>{t.survivalGuide.title}</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">{t.survivalGuide.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {advice.checklist.length > 0 && (
              <span className="rounded border border-teal/30 bg-teal-light px-2.5 py-1 text-[11px] font-semibold text-teal-dark">
                {completedCount}/{advice.checklist.length} {t.checklistProgress}
              </span>
            )}
            <Link
              href="/nearby"
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-navy transition-colors hover:border-navy"
            >
              <span>{t.survivalGuide.nearbyLink.replace(" →", "")}</span>
              <ArrowRight className="h-3 w-3 text-teal" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-12">
          {/* Left: Structured Amenity Directory */}
          <div className="lg:col-span-5">
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Station &amp; Airport Essentials
            </h4>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {[
                {
                  href: "/nearby",
                  icon: Armchair,
                  label: t.survivalGuide.amenities.restrooms.label,
                  hint: t.survivalGuide.amenities.restrooms.hint,
                },
                {
                  href: "/nearby",
                  icon: Coffee,
                  label: t.survivalGuide.amenities.food.label,
                  hint: t.survivalGuide.amenities.food.hint,
                },
                {
                  href: "/nearby",
                  icon: Cross,
                  label: t.survivalGuide.amenities.pharmacy.label,
                  hint: t.survivalGuide.amenities.pharmacy.hint,
                },
                {
                  href: "/routes",
                  icon: Car,
                  label: t.survivalGuide.amenities.transport.label,
                  hint: t.survivalGuide.amenities.transport.hint,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className="group flex items-start gap-3 rounded-md border border-slate-200 bg-paper/40 p-3 transition-colors hover:border-navy/40 hover:bg-white"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-navy group-hover:border-teal/40 group-hover:text-teal">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-navy">{item.label}</p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        {item.hint}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive Checklist */}
          <div className="lg:col-span-7">
            <h4 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {t.cards.checklist}
            </h4>
            {advice.checklist.length === 0 ? (
              <p className="text-xs text-slate-600">{t.checklistEmpty}</p>
            ) : (
              <ul className="divide-y divide-slate-200 rounded-md border border-slate-200">
                {advice.checklist.map((item, idx) => {
                  const isChecked = Boolean(checkedItems[String(idx)]);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isChecked}
                        onClick={() => toggleChecklistItem(idx)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left text-xs leading-relaxed transition-colors sm:text-sm ${
                          isChecked
                            ? "bg-teal-light/60 text-slate-500 line-through"
                            : "bg-white text-slate-800 hover:bg-paper/60"
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare
                            className="mt-0.5 h-4 w-4 shrink-0 text-teal"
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
