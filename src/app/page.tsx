"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  CloudFog,
  ExternalLink,
  Eye,
  Info,
  ShieldCheck,
  Thermometer,
  Wind,
} from "lucide-react";
import { CopilotChat } from "@/components/copilot/CopilotChat";
import { AdviceDashboard } from "@/components/journey/AdviceDashboard";
import { JourneyForm } from "@/components/journey/JourneyForm";
import { ShareLinkCard } from "@/components/journey/ShareLinkCard";
import { FadeIn, SectionEntrance } from "@/components/journey/SoftMotion";
import { TRANSLATIONS, formatDelayDuration, useLanguage } from "@/components/journey/i18n";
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

  const fogPct = advice ? Math.round(advice.fog_risk.score * 100) : 0;
  const riskLabel =
    fogPct >= 75
      ? "Severe Fog Risk"
      : fogPct >= 50
        ? "High Fog Risk"
        : fogPct >= 25
          ? "Moderate Fog"
          : "Low Risk";

  return (
    <div className="space-y-6 pb-8">
      {/* Institutional Hero Section — information-led weather/status panel */}
      {isInitialDemo ? (
        <section className="overflow-hidden rounded-lg border border-slate-300/80 bg-white">
          <div className="grid lg:grid-cols-12">
            {/* Left: Heading, description & CTAs */}
            <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <FadeIn>
                <div className="inline-flex items-center gap-2 rounded border border-teal/30 bg-teal-light px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-dark">
                  <CloudFog className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.badge}</span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">
                  {t.title}
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {t.description}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <motion.a
                    href="#journey-form"
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.985 }}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-navy px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
                  >
                    <span>{lang === "hi" ? "अपनी यात्रा जाँचें" : "Check your journey"}</span>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </motion.a>

                  <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.985 }}>
                    <Link
                      href="/routes"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy transition-colors hover:border-navy hover:bg-paper"
                    >
                      <span>{lang === "hi" ? "कोहरा-सुरक्षित मार्ग देखें" : "Explore fog-safe routes"}</span>
                      <ArrowRight className="h-4 w-4 text-teal" aria-hidden="true" />
                    </Link>
                  </motion.div>
                </div>
              </FadeIn>

              <FadeIn delay={0.12} className="mt-6 border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span className="flex items-start gap-2">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden="true" />
                    <span className="leading-snug">{t.demoNotice}</span>
                  </span>
                  <Link
                    href={`/share/${encodeURIComponent(activeShareToken)}`}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-navy underline-offset-4 hover:text-teal hover:underline"
                  >
                    <span>{t.previewShare}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>
              </FadeIn>
            </div>

            {/* Right: Animated Boarding Photograph with Compact Status Overlay */}
            <div className="relative min-h-[280px] overflow-hidden border-t border-slate-200 bg-navy lg:col-span-5 lg:min-h-full lg:border-l lg:border-t-0">
              {/* Slow Ken Burns motion on real boarding photograph */}
              <motion.div
                initial={{ scale: 1.03, x: 0 }}
                animate={{ scale: [1.03, 1.09, 1.03], x: [0, -8, 0] }}
                transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0"
              >
                <Image
                  src="/images/hero-boarding.jpg"
                  alt="Indian traveller boarding an express train on a misty winter morning platform"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="object-cover object-center"
                />
              </motion.div>

              {/* Subtle drifting winter mist layer */}
              <motion.div
                aria-hidden="true"
                initial={{ x: "-12%", opacity: 0.25 }}
                animate={{ x: ["12%", "-12%"], opacity: [0.22, 0.36, 0.22] }}
                transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
                className="pointer-events-none absolute inset-x-0 top-1/4 h-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent blur-xl"
              />

              {/* Dark readability scrim at bottom and subtle top gradient */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/25 to-navy/20"
              />

              {/* Top minimal badge */}
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.15 }}
                className="relative flex items-center justify-between gap-2 p-4"
              >
                <span className="inline-flex items-center gap-1.5 rounded bg-navy/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-100 backdrop-blur-sm">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ochre opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-ochre" />
                  </span>
                  {advice?.is_simulated ? "Simulated Advisory" : "Live Advisory"}
                </span>
                <span className="rounded bg-navy/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#F2CF88] backdrop-blur-sm">
                  {riskLabel} · {fogPct}%
                </span>
              </motion.div>

              {/* Bottom compact corridor telemetry */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.22 }}
                className="absolute inset-x-0 bottom-0 p-4 text-white sm:p-5"
              >
                <div className="rounded-md border border-white/15 bg-navy/80 p-3.5 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                        {activeJourney.mode} {activeJourney.number}
                      </p>
                      <p className="font-display text-sm font-bold text-white">
                        {activeJourney.from} → {activeJourney.to}
                      </p>
                    </div>
                    <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {advice?.journey.delay_minutes && advice.journey.delay_minutes > 0
                        ? formatDelayDuration(advice.journey.delay_minutes, lang)
                        : "On Schedule"}
                    </span>
                  </div>

                  {advice && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/15 pt-2.5 text-[11px] text-slate-200">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="h-3.5 w-3.5 text-[#8FD0CC]" aria-hidden="true" />
                        {typeof advice.fog_risk.visibility_m === "number"
                          ? `${advice.fog_risk.visibility_m} m`
                          : "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Thermometer className="h-3.5 w-3.5 text-[#8FD0CC]" aria-hidden="true" />
                        {typeof advice.fog_risk.temperature_c === "number"
                          ? `${advice.fog_risk.temperature_c}°C`
                          : "—"}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wind className="h-3.5 w-3.5 text-[#8FD0CC]" aria-hidden="true" />
                        {typeof advice.fog_risk.wind_kmh === "number"
                          ? `${advice.fog_risk.wind_kmh} km/h`
                          : "—"}
                      </span>
                      <span className="ml-auto inline-flex items-center gap-1 text-slate-300">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#8FD0CC]" aria-hidden="true" />
                        {rulesLastVerified ? "Verified" : "Official rules"}
                      </span>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      ) : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300/80 bg-white px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy text-white">
              <CloudFog className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-base font-bold text-navy sm:text-lg">{t.title}</h1>
              <p className="text-xs text-slate-600">{t.description}</p>
            </div>
          </div>
          <Link
            href={`/share/${encodeURIComponent(activeShareToken)}`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-300 bg-paper px-3.5 py-1.5 text-xs font-semibold text-navy transition-colors hover:border-navy hover:bg-white"
          >
            <span>{t.previewShare}</span>
            <ExternalLink className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
          </Link>
        </section>
      )}

      {/* Primary Visual Focus: Journey Search Form */}
      <SectionEntrance>
        <div id="journey-form" className="scroll-mt-20">
          <JourneyForm
            onJourneyCreated={handleJourneyCreated}
            activeJourney={activeJourney}
          />
        </div>
      </SectionEntrance>

      {/* Journey Advice & Fog Outlook Dashboard */}
      <SectionEntrance delay={0.04}>
        <AdviceDashboard
          advice={advice}
          loading={loadingAdvice}
          onRefresh={handleRefreshAdvice}
          rulesLastVerified={rulesLastVerified}
        />
      </SectionEntrance>

      {/* Travel Helpdesk Chat */}
      <SectionEntrance delay={0.06}>
        <CopilotChat activeJourney={activeJourney} activeAdvice={advice} />
      </SectionEntrance>

      {/* Read-Only Family Share Card */}
      <SectionEntrance delay={0.08}>
        <ShareLinkCard shareToken={activeShareToken} />
      </SectionEntrance>
    </div>
  );
}
