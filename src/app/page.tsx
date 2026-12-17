"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CloudFog, ExternalLink, Info } from "lucide-react";
import { CopilotChat } from "@/components/copilot/CopilotChat";
import { AdviceDashboard } from "@/components/journey/AdviceDashboard";
import { JourneyForm } from "@/components/journey/JourneyForm";
import { ShareLinkCard } from "@/components/journey/ShareLinkCard";
import { SafeIllustration, SoftMotionStyles } from "@/components/journey/SoftMotion";
import { TRANSLATIONS, useLanguage } from "@/components/journey/i18n";
import {
  cacheDemoShare,
  createDemoAdvice,
  createDemoJourney,
  normalizeAdvicePayload,
  type JourneyWithShare,
  type NormalizedAdvice,
} from "@/components/journey/types";

export default function HomePage() {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].hero;

  const [activeJourney, setActiveJourney] = useState<JourneyWithShare>(() =>
    createDemoJourney()
  );
  const [advice, setAdvice] = useState<NormalizedAdvice | null>(() => createDemoAdvice());
  const [isInitialDemo, setIsInitialDemo] = useState(true);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [rulesLastVerified, setRulesLastVerified] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;

    async function fetchRules() {
      try {
        const res = await fetch("/api/rules/status", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Record<string, unknown>;
        if (cancelled) return;
        const verified =
          (data.lastVerified as string | undefined) ??
          (data.last_verified as string | undefined);
        if (verified) {
          setRulesLastVerified(verified);
        }
      } catch {
        // Graceful fallback when endpoint is offline
      }
    }

    fetchRules();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchAdviceForJourney = useCallback(async (journey: JourneyWithShare) => {
    setLoadingAdvice(true);
    try {
      const res = await fetch(`/api/journeys/${encodeURIComponent(journey.id)}/advice`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }
      const raw = (await res.json()) as Record<string, unknown>;
      const normalized = normalizeAdvicePayload(raw, journey);
      const nextAdvice = normalized ?? createDemoAdvice(journey);
      setAdvice(nextAdvice);
      if (journey.shareToken) {
        cacheDemoShare(journey.shareToken, nextAdvice);
      }
    } catch {
      const demoAdvice = createDemoAdvice(journey);
      setAdvice(demoAdvice);
      if (journey.shareToken) {
        cacheDemoShare(journey.shareToken, demoAdvice);
      }
    } finally {
      setLoadingAdvice(false);
    }
  }, []);

  function handleJourneyCreated(journey: JourneyWithShare, usedFallback: boolean) {
    setActiveJourney(journey);
    setIsInitialDemo(false);

    if (usedFallback) {
      const demoAdvice = createDemoAdvice(journey);
      setAdvice(demoAdvice);
      if (journey.shareToken) {
        cacheDemoShare(journey.shareToken, demoAdvice);
      }
      return;
    }

    void fetchAdviceForJourney(journey);
  }

  function handleRefreshAdvice() {
    if (!activeJourney) return;
    if (isInitialDemo) {
      setAdvice(createDemoAdvice(activeJourney));
      return;
    }
    void fetchAdviceForJourney(activeJourney);
  }

  const activeShareToken =
    advice?.shareToken || activeJourney?.shareToken || activeJourney?.share_token || "demo-token";

  return (
    <>
      <SoftMotionStyles />
      <div className="space-y-6 pb-8">
        {/* Hero / Welcome Card (prominent with illustration when no active journey submitted yet) */}
        {isInitialDemo ? (
          <section className="setu-fade-up relative overflow-hidden rounded-3xl border border-sky-100/90 bg-gradient-to-br from-white via-sky-50/60 to-indigo-50/40 p-6 shadow-[0_12px_40px_rgb(15,23,42,0.04)] sm:p-8">
            <div
              aria-hidden="true"
              className="setu-mist-drift pointer-events-none -right-12 -top-12 absolute h-52 w-52 rounded-full bg-sky-200/35 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="setu-mist-drift pointer-events-none -bottom-14 left-10 absolute h-44 w-44 rounded-full bg-amber-100/45 blur-3xl"
            />

            <div className="relative grid items-center gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/80 px-3.5 py-1 text-xs font-semibold text-sky-900 ring-1 ring-sky-200/70">
                  <CloudFog className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.badge}
                </span>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                  {t.title}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {t.description}
                </p>

                <div className="pt-1">
                  <Link
                    href={`/share/${encodeURIComponent(activeShareToken)}`}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-sky-200/80 bg-white/90 px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow active:scale-95"
                  >
                    <span>{t.previewShare}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  </Link>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/70 bg-white/80 px-4 py-3 text-xs leading-relaxed text-sky-900 backdrop-blur-sm">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                  <span>{t.demoNotice}</span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white/80 p-1.5 shadow-md">
                  <SafeIllustration
                    src="/images/hero-fog-station.svg"
                    alt={t.imageAlt}
                    width={640}
                    height={400}
                    priority
                    sizes="(max-width: 1024px) 100vw, 440px"
                    className="h-auto w-full rounded-xl object-cover transition-transform duration-500 hover:scale-[1.025]"
                    fallbackIcon={<CloudFog className="h-10 w-10 text-sky-600" aria-hidden="true" />}
                  />
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="setu-fade-up flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-sky-100/90 bg-gradient-to-r from-white via-sky-50/50 to-indigo-50/30 px-6 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
                <CloudFog className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="text-base font-bold text-slate-900 sm:text-lg">{t.title}</h1>
                <p className="text-xs text-slate-600">{t.description}</p>
              </div>
            </div>
            <Link
              href={`/share/${encodeURIComponent(activeShareToken)}`}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-sky-200/80 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow"
            >
              <span>{t.previewShare}</span>
              <ExternalLink className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            </Link>
          </section>
        )}

        {/* Full-Width Journey Tracker Form */}
        <JourneyForm
          onJourneyCreated={handleJourneyCreated}
          activeJourney={activeJourney}
        />

        {/* Full-Width Advice Dashboard (Action, Situation, Fog Outlook, Deadline, Full-Width Rule Citations, Checklist) */}
        <AdviceDashboard
          advice={advice}
          loading={loadingAdvice}
          onRefresh={handleRefreshAdvice}
          rulesLastVerified={rulesLastVerified}
        />

        {/* Full-Width Fog Journey Copilot Chat */}
        <CopilotChat activeJourney={activeJourney} activeAdvice={advice} />

        {/* Full-Width Read-Only Family Share Card */}
        <ShareLinkCard shareToken={activeShareToken} />
      </div>
    </>
  );
}
