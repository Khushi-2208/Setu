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
import { SafeIllustration, SoftMotionStyles } from "./SoftMotion";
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
  wait: "bg-[#F6EFE2] text-[#7A5B20] border border-[#E3D3B6]",
  rebook: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
  cancel: "bg-[#F5E8E5] text-[#8C3F35] border border-[#E3C6C1]",
  switch: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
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
      <>
        <SoftMotionStyles />
        <div className="mx-auto max-w-4xl space-y-4 rounded-3xl border border-sky-100 bg-white/90 p-6 shadow-[0_10px_35px_rgb(15,23,42,0.04)]">
          <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
            <RefreshCw className="h-4 w-4 animate-spin text-sky-600" aria-hidden="true" />
            <span>{t.loading}</span>
          </div>
          <div className="h-28 animate-pulse rounded-2xl bg-slate-100" />
          <div className="h-36 animate-pulse rounded-2xl bg-slate-100" />
        </div>
      </>
    );
  }

  if (invalidOrExpired || !advice) {
    return (
      <>
        <SoftMotionStyles />
        <div className="setu-fade-up mx-auto max-w-xl rounded-3xl border border-[#E3C6C1] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">{t.expiredTitle}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.expiredBody}</p>
          <p className="mt-2 text-xs text-slate-500">{t.expiredHint}</p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:from-sky-500 hover:to-indigo-500"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t.backHome}</span>
            </Link>
          </div>
        </div>
      </>
    );
  }

  const actionCopy = tAdvice.actions[advice.action] ?? tAdvice.actions.wait;
  const fogPct = Math.round(advice.fog_risk.score * 100);

  return (
    <>
      <SoftMotionStyles />
      <div className="setu-fade-up mx-auto max-w-4xl space-y-5 bg-[#F3F6F8] p-1 text-[#22313F] sm:p-4">
        {/* Header Card with Family Live Share Illustration */}
        <section className="rounded-3xl border border-[#D9E1E8] bg-gradient-to-br from-white via-[#F7FAFC] to-[#EDF3F6] p-5 shadow-sm sm:p-6">
          <div className="grid items-center gap-5 md:grid-cols-12">
            <div className="md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.readOnlyBadge}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200/80">
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.reassuringBadge}
                </span>
                {advice.is_simulated && (
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200/80">
                    {tAdvice.simulatedBadge}
                  </span>
                )}
              </div>
              <h1 className="mt-3 text-xl font-bold text-slate-900 sm:text-2xl">{t.title}</h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{t.subtitle}</p>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={loadShareSnapshot}
                  disabled={loading}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-50 active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>{t.refresh}</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white/90 p-1.5 shadow-sm">
                <SafeIllustration
                  src="/images/family-live-share.svg"
                  alt={t.imageAlt}
                  width={520}
                  height={340}
                  priority
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="h-auto w-full rounded-xl object-cover"
                  fallbackIcon={<HeartHandshake className="h-8 w-8 text-sky-600" aria-hidden="true" />}
                />
              </div>
            </div>
          </div>

          {advice.is_simulated && (
            <div className="mt-4 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-2.5 text-xs text-amber-900">
              {t.simulatedBanner}
            </div>
          )}

          {/* Journey Summary Strip */}
          <dl className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white/85 p-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.travellerRoute}</dt>
              <dd className="mt-1 text-sm font-bold text-slate-900">
                <span className="uppercase">{advice.journey.mode}</span> {advice.journey.number} ·{" "}
                {advice.journey.from} → {advice.journey.to}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.departure}</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {formatTimestamp(advice.journey.depart_time, lang)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">{t.lastChecked}</dt>
              <dd className="mt-1 text-sm font-semibold text-slate-800">
                {formatTimestamp(advice.journey.last_checked, lang)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Recommended Action & Delay Status */}
        <section className="grid gap-5 sm:grid-cols-2">
          <article className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.status}
            </span>
            <p className="mt-2 text-base font-bold text-slate-900">
              {advice.journey.delay_minutes && advice.journey.delay_minutes > 0
                ? formatDelayDuration(advice.journey.delay_minutes, lang)
                : tAdvice.onTime}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{advice.situation}</p>
          </article>

          <article className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {tAdvice.cards.action}
            </span>
            <div className="mt-2.5">
              <span
                className={`inline-flex items-center rounded-2xl px-4 py-1.5 text-sm font-extrabold tracking-wide ${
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
        <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CloudFog className="h-4 w-4 text-sky-600" aria-hidden="true" />
              {tAdvice.cards.fogOutlook}
            </h2>
            <span className="text-xs font-bold text-slate-800">
              {advice.fog_risk.score.toFixed(2)} / 1.00 ({fogPct}%)
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={fogPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={tAdvice.fog.score}
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                fogPct >= 75
                  ? "bg-gradient-to-r from-orange-500 to-rose-500"
                  : fogPct >= 50
                    ? "bg-gradient-to-r from-amber-400 to-orange-500"
                    : fogPct >= 25
                      ? "bg-gradient-to-r from-sky-400 to-indigo-500"
                      : "bg-gradient-to-r from-emerald-400 to-teal-500"
              }`}
              style={{ width: `${fogPct}%` }}
            />
          </div>

          {advice.outlook && (
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{advice.outlook}</p>
          )}

          {typeof advice.fog_risk.visibility_m === "number" && (
            <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-200/80">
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
          <section className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-orange-50/50 to-amber-50/80 p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-amber-950">{tAdvice.cards.deadline}</h2>
                <p className="text-sm font-semibold leading-relaxed text-amber-900">
                  {advice.deadline}
                </p>
                <p className="text-xs text-amber-800">{tAdvice.deadlineNote}</p>
              </div>
            </div>
          </section>
        )}

        {advice.citations.length > 0 && (
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-[0_8px_30px_rgb(15,23,42,0.04)] sm:p-6">
            <h2 className="text-sm font-bold text-slate-900">{tAdvice.cards.citations}</h2>
            <ul className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
              {advice.citations.map((cite, idx) => (
                <li
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5"
                >
                  <span className="font-medium text-slate-800">{cite.source_name}</span>
                  {cite.url && (
                    <a
                      href={cite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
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
    </>
  );
}
