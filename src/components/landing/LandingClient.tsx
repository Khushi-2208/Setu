"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CloudFog,
  FileCheck2,
  LogIn,
  MapPin,
  Radar,
  ShieldCheck,
  Sparkles,
  TrainFront,
  UserPlus,
  Wind,
} from "lucide-react";

interface LiveFog {
  place: string;
  score: number;
  risk_level?: string;
  visibility_m?: number;
  temperature_c?: number;
  wind_kmh?: number;
}

const FEATURES = [
  {
    icon: CloudFog,
    title: "Live Fog Risk Engine",
    desc: "Real-time Open-Meteo visibility, dew-point spread & wind scored 0–1 with transparent reasoning.",
    accent: "from-sky-500 to-cyan-400",
  },
  {
    icon: FileCheck2,
    title: "Verified Refund RAG",
    desc: "Grounded in Indian Railways (Apr 2026) & DGCA (Mar 2026) official PDFs indexed in Qdrant on AWS.",
    accent: "from-indigo-500 to-sky-500",
  },
  {
    icon: TrainFront,
    title: "Smart Alternatives",
    desc: "Compare trains, flights, and fog-safe road corridors before cancelling a confirmed ticket.",
    accent: "from-emerald-500 to-teal-400",
  },
  {
    icon: MapPin,
    title: "Nearby Station Help",
    desc: "Find restrooms, waiting rooms, pharmacies, food, and taxis via OpenStreetMap on demand.",
    accent: "from-amber-500 to-orange-400",
  },
  {
    icon: BellRing,
    title: "Telegram + AWS SNS",
    desc: "Delta-only alerts fire only when fog risk or delay state changes — zero notification spam.",
    accent: "from-rose-500 to-pink-500",
  },
  {
    icon: ShieldCheck,
    title: "AWS Cognito Security",
    desc: "Email-verified signup, login & HTTP-only signed sessions protecting every traveller's dashboard.",
    accent: "from-violet-500 to-indigo-500",
  },
];

const AWS_BADGES = [
  "AWS Cognito Auth",
  "AWS SNS Alerts",
  "AWS Amplify Ready",
  "Qdrant on AWS Cloud",
  "EventBridge 30-min Cron",
];

export function LandingClient() {
  const [fog, setFog] = useState<LiveFog | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/fog-risk?place=New%20Delhi", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: LiveFog | null) => {
        if (!cancelled && d && typeof d.score === "number") setFog(d);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative space-y-14 pb-12 pt-3">
      {/* Animated Aurora Hero */}
      <section className="setu-aurora relative overflow-hidden rounded-[2.25rem] border border-sky-200/50 bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950 px-6 py-16 text-white shadow-[0_30px_80px_rgba(15,23,42,0.28)] sm:px-12 sm:py-20">
        {/* Sweeping mist / fog layers */}
        <div
          aria-hidden="true"
          className="setu-mist-sweep pointer-events-none absolute -bottom-10 left-0 h-44 w-[160%] rounded-full bg-gradient-to-r from-transparent via-sky-200/15 to-transparent blur-3xl"
        />
        <div
          aria-hidden="true"
          className="setu-orb-float pointer-events-none -right-20 -top-20 absolute h-80 w-80 rounded-full bg-sky-400/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="setu-orb-float-slow pointer-events-none -left-24 bottom-0 absolute h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="setu-fade-up inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-md">
              <span className="setu-pulse-dot relative h-2 w-2 rounded-full bg-emerald-400" />
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>North India Winter Fog Journey Copilot · Powered by AWS</span>
            </div>

            <h1 className="setu-fade-up setu-delay-1 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Stranded in{" "}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
                dense fog
              </span>
              ? Know your next move in seconds.
            </h1>

            <p className="setu-fade-up setu-delay-2 max-w-2xl text-base leading-relaxed text-sky-100/85 sm:text-lg">
              One intelligent screen combining live Open-Meteo visibility, deterministic refund deadlines, verified Railway &amp; DGCA rules, train/flight alternatives, safer road routes, and live family share links.
            </p>

            {/* Primary Cognito Auth CTAs */}
            <div className="setu-fade-up setu-delay-3 flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/signup"
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-400 to-cyan-300 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-[0_12px_30px_rgba(56,189,248,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(56,189,248,0.5)] active:scale-95"
              >
                <UserPlus className="h-4 w-4" />
                <span>Sign up with AWS Cognito</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:bg-white/20 active:scale-95"
              >
                <LogIn className="h-4 w-4" />
                <span>Log in</span>
              </Link>
            </div>
          </div>

          {/* Live Animated Telemetry Card */}
          <div className="setu-fade-up setu-delay-2 lg:col-span-5">
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl transition-transform duration-500 hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-200">
                  <Radar className="h-4 w-4 animate-spin text-cyan-300" style={{ animationDuration: "8s" }} />
                  Live Fog Telemetry
                </span>
                <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                  Open-Meteo
                </span>
              </div>

              <div className="mt-5">
                <div className="text-sm text-sky-200/80">{fog?.place ?? "New Delhi, India"}</div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-5xl font-extrabold tracking-tight text-white">
                    {fog ? fog.score.toFixed(2) : "—"}
                  </span>
                  <span className="text-sm font-medium text-cyan-200">
                    / 1.00 · {fog?.risk_level ?? "Fetching live..."}
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-300 to-rose-400 transition-all duration-1000"
                    style={{ width: `${Math.min(100, Math.max(8, (fog?.score ?? 0.2) * 100))}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] text-sky-200/75">Visibility</div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {typeof fog?.visibility_m === "number" ? `${Math.round(fog.visibility_m)}m` : "..."}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-[11px] text-sky-200/75">Temp</div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {typeof fog?.temperature_c === "number" ? `${fog.temperature_c}°C` : "..."}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-center gap-1 text-[11px] text-sky-200/75">
                    <Wind className="h-3 w-3" /> Wind
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {typeof fog?.wind_kmh === "number" ? `${fog.wind_kmh} km/h` : "..."}
                  </div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-cyan-300/20 bg-cyan-400/10 px-4 py-2.5 text-xs text-cyan-100">
                Sign in to unlock your personal AI Copilot, saved journeys, live TDR deadlines, and family share link.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AWS Stack Strip */}
      <section className="setu-fade-up flex flex-wrap items-center justify-center gap-2.5">
        {AWS_BADGES.map((label) => (
          <span
            key={label}
            className="rounded-full border border-sky-200/80 bg-white/80 px-4 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-sky-400 hover:text-sky-800"
          >
            {label}
          </span>
        ))}
      </section>

      {/* Feature Grid with hover lift */}
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, idx) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="setu-fade-up group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 p-6 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-sky-200 hover:shadow-[0_20px_45px_rgba(14,116,144,0.1)]"
            >
              <div
                className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.accent} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Bottom CTA */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-white/90 px-6 py-10 text-center shadow-sm backdrop-blur-sm">
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Ready to travel calmer this fog season?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Create your free account with AWS Cognito to open the full Setu Copilot Dashboard immediately.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-sky-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/20 transition hover:-translate-y-0.5 hover:shadow-xl"
          >
            Create account <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            Log in
          </Link>
        </div>
      </section>
    </div>
  );
}
