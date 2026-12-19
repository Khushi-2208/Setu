"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  CloudFog,
  Database,
  ExternalLink,
  Info,
  LogOut,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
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

interface DashboardUser {
  id: string;
  email: string;
  name: string;
  provider: "aws-cognito" | "local-demo";
}

interface LiveFogPreview {
  place: string;
  score: number;
  risk_level?: string;
  visibility_m?: number;
}

export function DashboardClient({ user }: { user: DashboardUser }) {
  const router = useRouter();
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].hero;

  const [activeJourney, setActiveJourney] = useState<JourneyWithShare>(() =>
    createDemoJourney()
  );
  const [advice, setAdvice] = useState<NormalizedAdvice | null>(() => createDemoAdvice());
  const [isInitialDemo, setIsInitialDemo] = useState(true);
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [rulesLastVerified, setRulesLastVerified] = useState<string | undefined>(undefined);
  const [liveFog, setLiveFog] = useState<LiveFogPreview | null>(null);
  const [awsReady, setAwsReady] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchTelemetry() {
      const [rulesRes, fogRes, awsRes] = await Promise.allSettled([
        fetch("/api/rules/status", { cache: "no-store" }),
        fetch("/api/fog-risk?place=New%20Delhi", { cache: "no-store" }),
        fetch("/api/aws/status", { cache: "no-store" }),
      ]);

      if (cancelled) return;

      if (rulesRes.status === "fulfilled" && rulesRes.value.ok) {
        const data = (await rulesRes.value.json().catch(() => ({}))) as Record<string, unknown>;
        const verified =
          (data.lastVerified as string | undefined) ??
          (data.last_verified as string | undefined);
        if (verified) setRulesLastVerified(verified);
      }

      if (fogRes.status === "fulfilled" && fogRes.value.ok) {
        const fogData = (await fogRes.value.json().catch(() => null)) as LiveFogPreview | null;
        if (fogData && typeof fogData.score === "number") {
          setLiveFog(fogData);
        }
      }

      if (awsRes.status === "fulfilled" && awsRes.value.ok) {
        const awsData = (await awsRes.value.json().catch(() => null)) as {
          aws?: { cognitoConfigured?: boolean; snsConfigured?: boolean };
        } | null;
        setAwsReady(Boolean(awsData?.aws?.cognitoConfigured || awsData?.aws?.snsConfigured));
      }
    }

    void fetchTelemetry();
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
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const raw = (await res.json()) as Record<string, unknown>;
      const normalized = normalizeAdvicePayload(raw, journey);
      const nextAdvice = normalized ?? createDemoAdvice(journey);
      setAdvice(nextAdvice);
      if (journey.shareToken) cacheDemoShare(journey.shareToken, nextAdvice);
    } catch {
      const demoAdvice = createDemoAdvice(journey);
      setAdvice(demoAdvice);
      if (journey.shareToken) cacheDemoShare(journey.shareToken, demoAdvice);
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
      if (journey.shareToken) cacheDemoShare(journey.shareToken, demoAdvice);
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

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/me", { method: "DELETE" });
      window.dispatchEvent(new Event("setu-auth-changed"));
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const activeShareToken =
    advice?.shareToken || activeJourney?.shareToken || activeJourney?.share_token || "demo-token";

  return (
    <>
      <SoftMotionStyles />
      <div className="relative space-y-6 pb-10">
        {/* Live Telemetry Ribbon */}
        <section className="setu-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-white/85 px-4 py-3 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-3 py-1 font-semibold text-white shadow-sm">
              <span className="setu-pulse-dot relative h-2 w-2 rounded-full bg-emerald-300" />
              Welcome, {user.name}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-800 ring-1 ring-emerald-200/70">
              <ShieldCheck className="h-3.5 w-3.5" />
              {user.provider === "aws-cognito" ? "AWS Cognito Verified" : "Demo Session"}
            </span>

            {liveFog && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 font-medium text-sky-900 ring-1 ring-sky-200/70">
                <Activity className="h-3.5 w-3.5 text-sky-600" />
                {liveFog.place}: Fog {liveFog.score.toFixed(2)} ({liveFog.risk_level ?? "Live"})
                {typeof liveFog.visibility_m === "number" ? ` · ${Math.round(liveFog.visibility_m)}m` : ""}
              </span>
            )}

            <span className="hidden items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 font-medium text-indigo-800 ring-1 ring-indigo-200/70 sm:inline-flex">
              <Database className="h-3.5 w-3.5" />
              {awsReady ? "AWS SNS + Cognito Active" : "Cloud Ready"}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 transition hover:-translate-y-0.5 hover:bg-red-100 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </section>

        {/* Animated Hero Welcome Card */}
        {isInitialDemo ? (
          <section className="setu-fade-up setu-delay-1 setu-aurora relative overflow-hidden rounded-3xl border border-sky-200/70 bg-gradient-to-br from-white via-sky-50/80 to-indigo-50/70 p-6 shadow-[0_18px_50px_rgba(14,116,144,0.08)] sm:p-8">
            <div
              aria-hidden="true"
              className="setu-orb-float pointer-events-none -right-12 -top-12 absolute h-56 w-56 rounded-full bg-sky-300/30 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="setu-orb-float-slow pointer-events-none -bottom-14 left-12 absolute h-48 w-48 rounded-full bg-indigo-200/35 blur-3xl"
            />

            <div className="relative grid items-center gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/90 px-3.5 py-1 text-xs font-semibold text-sky-900 ring-1 ring-sky-200/80">
                  <Sparkles className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  {t.badge}
                </span>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                  {t.title}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                  {t.description}
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    href={`/share/${encodeURIComponent(activeShareToken)}`}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-sky-200/90 bg-white/95 px-4 py-2 text-xs font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95"
                  >
                    <span>{t.previewShare}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/alternatives"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-800"
                  >
                    Compare Trains &amp; Flights →
                  </Link>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200/70 bg-white/85 px-4 py-3 text-xs leading-relaxed text-sky-900 backdrop-blur-sm">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                  <span>{t.demoNotice}</span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white/90 p-1.5 shadow-lg transition-transform duration-500 hover:-translate-y-1">
                  <SafeIllustration
                    src="/images/hero-fog-station.svg"
                    alt={t.imageAlt}
                    width={640}
                    height={400}
                    priority
                    sizes="(max-width: 1024px) 100vw, 440px"
                    className="h-auto w-full rounded-xl object-cover"
                    fallbackIcon={<CloudFog className="h-10 w-10 text-sky-600" aria-hidden="true" />}
                  />
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <div className="setu-fade-up setu-delay-2">
          <JourneyForm
            onJourneyCreated={handleJourneyCreated}
            activeJourney={activeJourney}
          />
        </div>

        <div className="setu-fade-up setu-delay-2">
          <AdviceDashboard
            advice={advice}
            loading={loadingAdvice}
            onRefresh={handleRefreshAdvice}
            rulesLastVerified={rulesLastVerified}
          />
        </div>

        <div className="setu-fade-up setu-delay-3">
          <CopilotChat activeJourney={activeJourney} activeAdvice={advice} />
        </div>

        <div className="setu-fade-up setu-delay-3">
          <ShareLinkCard shareToken={activeShareToken} />
        </div>
      </div>
    </>
  );
}
