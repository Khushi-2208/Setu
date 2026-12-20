"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  CloudFog,
  Compass,
  Eye,
  FileCheck2,
  Globe,
  Lock,
  MapPin,
  Menu,
  PhoneCall,
  Plane,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  TrainFront,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeProvider";

type Lang = "en" | "hi";
type Mode = "train" | "flight" | "road";

const COPY = {
  en: {
    navHome: "Home",
    navFeatures: "Features",
    navHow: "How It Works",
    navAbout: "About",
    signIn: "Sign In",
    openDashboard: "Open Dashboard",
    heroBadge: "Built for India's travel disruptions — rain, fog & delays",
    heroTitleLine1: "Don't let delays decide",
    heroTitleLine2: "your journey.",
    heroDesc:
      "Track trains and flights, check weather risks like winter fog, find safer routes, know your refund rules, and share live updates with family.",
    planJourney: "Plan My Journey",
    exploreFeatures: "Explore Features",
    searchTitle: "Where are you travelling today?",
    searchSubtitle: "Enter your route to open live weather, fog-risk analysis and alternatives.",
    fromLabel: "From station / city",
    toLabel: "To station / city",
    dateLabel: "Journey date",
    searchBtn: "Search Journey",
    featuresHeading: "Everything you need when delays hit.",
    howHeading: "How Setu works",
    previewHeading: "Built for clear decisions at 2 AM on a cold platform.",
    trustHeading: "Straight answers backed by real sources.",
    ctaHeading: "Your journey deserves a clearer plan.",
    ctaText: "Stay informed through delays, weather shifts, and cancellations. Travel with confidence.",
    ctaBtn: "Start Planning Your Journey",
    emergencyNote:
      "Setu is an informational travel companion, not an emergency response service.",
  },
  hi: {
    navHome: "होम",
    navFeatures: "विशेषताएं",
    navHow: "यह कैसे काम करता है",
    navAbout: "परिचय",
    signIn: "लॉग इन",
    openDashboard: "डैशबोर्ड खोलें",
    heroBadge: "भारत में यात्रा बाधाओं के लिए — कोहरा, मौसम और देरी",
    heroTitleLine1: "देरी को अपनी यात्रा",
    heroTitleLine2: "तय न करने दें।",
    heroDesc:
      "ट्रेन और फ्लाइट की स्थिति, कोहरे जैसे मौसम जोखिम, रिफंड नियम और सुरक्षित विकल्प — सब एक शांत जगह पर।",
    planJourney: "यात्रा प्लान करें",
    exploreFeatures: "विशेषताएं देखें",
    searchTitle: "आज आप कहाँ यात्रा कर रहे हैं?",
    searchSubtitle: "मौसम, कोहरा जोखिम और विकल्प देखने के लिए अपना रूट दर्ज करें।",
    fromLabel: "प्रस्थान स्टेशन / शहर",
    toLabel: "गंतव्य स्टेशन / शहर",
    dateLabel: "यात्रा की तिथि",
    searchBtn: "यात्रा खोजें",
    featuresHeading: "वह सब कुछ जो आपको चाहिए। एक स्मार्ट साथी।",
    howHeading: "फॉग जर्नी कोपायलट कैसे काम करता है",
    previewHeading: "शांत और सटीक फैसलों के लिए कमांड सेंटर।",
    trustHeading: "अंदाजों नहीं, जानकारी पर आधारित फैसले।",
    ctaHeading: "आपकी यात्रा बेहतर योजना की हकदार है।",
    ctaText: "अपडेट रहें। विकल्प देखें। आत्मविश्वास के साथ यात्रा करें।",
    ctaBtn: "अपनी यात्रा प्लान करना शुरू करें",
    emergencyNote:
      "फॉग जर्नी कोपायलट एक सूचनात्मक यात्रा साथी है, आपातकालीन प्रतिक्रिया सेवा नहीं।",
  },
} as const;

const FEATURES = [
  {
    icon: TrainFront,
    title: "Live Journey Intelligence",
    desc: "Monitor train and flight status, delays and expected arrival times.",
    accent: "from-[#25AFA5] to-cyan-400",
    border: "group-hover:border-[#25AFA5]/45",
  },
  {
    icon: CloudFog,
    title: "Weather & Disruption Risk",
    desc: "Understand visibility, weather conditions, and disruption risk (such as winter fog) along your route.",
    accent: "from-sky-500 to-blue-400",
    border: "group-hover:border-sky-400/45",
  },
  {
    icon: Compass,
    title: "Smart Alternative Finder",
    desc: "Compare available trains, flight fares and alternative journeys.",
    accent: "from-indigo-500 to-sky-400",
    border: "group-hover:border-indigo-400/45",
  },
  {
    icon: Route,
    title: "Safer Route Planning",
    desc: "Discover road routes ranked by weather, visibility, traffic delays, and available traveller reports.",
    accent: "from-[#F3AD51] to-amber-400",
    border: "group-hover:border-[#F3AD51]/45",
  },
  {
    icon: MapPin,
    title: "Nearby Travel Essentials",
    desc: "Find restrooms, waiting rooms, food, pharmacies and transport.",
    accent: "from-emerald-500 to-[#25AFA5]",
    border: "group-hover:border-emerald-400/45",
  },
  {
    icon: FileCheck2,
    title: "AI Travel Rights Assistant",
    desc: "Ask questions about cancellations, refunds and TDR deadlines with official source citations.",
    accent: "from-violet-500 to-indigo-400",
    border: "group-hover:border-violet-400/45",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Enter Your Journey",
    desc: "Provide your booking or travel details across train, flight or road.",
    icon: Search,
  },
  {
    num: "02",
    title: "AI Analyses Conditions",
    desc: "The system checks weather, visibility, journey status, alternatives and applicable travel rules.",
    icon: Activity,
  },
  {
    num: "03",
    title: "Get Your Best Next Action",
    desc: "Receive a clear recommendation, deadline and travel checklist.",
    icon: CheckCircle2,
  },
];

const TRUST_ITEMS = [
  {
    icon: FileCheck2,
    title: "Source of travel information",
    desc: "Every rule-based answer links back to official Indian Railways, IRCTC or DGCA documents retrieved at query time.",
  },
  {
    icon: Calendar,
    title: "Last verified date for official rules",
    desc: "Indexed policy documents display their verification timestamp so stale rules are never disguised as current.",
  },
  {
    icon: AlertTriangle,
    title: "Live or simulated data labels",
    desc: "Simulated train/flight datasets and demo metrics always carry a visible SIMULATED or DEMO DATA badge.",
  },
  {
    icon: Sparkles,
    title: "Clear explanation of AI recommendations",
    desc: "Fog scores break down visibility, dew-point spread, wind and time factors. Deadlines are calculated in code.",
  },
  {
    icon: Lock,
    title: "Privacy-conscious journey monitoring",
    desc: "No IRCTC passwords or payment details are ever requested. Family share links are read-only and expire.",
  },
];

const VISIBILITY_PREVIEW = [
  { time: "18:00", vis: 1100 },
  { time: "21:00", vis: 680 },
  { time: "00:00", vis: 420 },
  { time: "03:00", vis: 290 },
  { time: "06:00", vis: 350 },
  { time: "09:00", vis: 740 },
];

export function FogLandingPage({ isAuthenticated = false }: { isAuthenticated?: boolean }) {
  const router = useRouter();
  const [lang, setLang] = useState<Lang>("en");
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  // Journey search state
  const [from, setFrom] = useState("New Delhi");
  const [to, setTo] = useState("Patna");
  const [date, setDate] = useState("2026-12-20");
  const [mode, setMode] = useState<Mode>("train");
  const [formError, setFormError] = useState<string | null>(null);

  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  const t = COPY[lang];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleSwap() {
    setFrom(to);
    setTo(from);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!from.trim() || !to.trim()) {
      setFormError("Please enter both origin and destination.");
      return;
    }
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setFormError("Origin and destination must be different.");
      return;
    }
    setFormError(null);
    const params = new URLSearchParams({
      from: from.trim(),
      to: to.trim(),
      date,
      mode,
    });
    router.push(`/dashboard?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F7FAFC] selection:bg-[#25AFA5]/30 selection:text-white">
      {/* 1. Sticky transparent -> solid blurred navbar */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "border-b border-[#DCEAF4]/15 bg-[#07111F]/90 shadow-sm backdrop-blur-xl"
            : "landing-nav-top bg-gradient-to-b from-[#07111F]/80 via-[#07111F]/35 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-[72px] sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo className="h-9 w-9 shrink-0" />
            <div className="flex flex-col leading-none">
              <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                Setu
              </span>
              <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#DCEAF4]/65">
                Travel Companion
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 backdrop-blur-md lg:flex">
            {[
              { href: "#home", label: t.navHome },
              { href: "#features", label: t.navFeatures },
              { href: "#how-it-works", label: t.navHow },
              { href: "#about", label: t.navAbout },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-1.5 text-sm font-medium text-[#DCEAF4]/85 transition hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 sm:flex">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-[#DCEAF4] transition hover:bg-white/15"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-[#25AFA5]" />
              {lang === "en" ? "हिंदी" : "English"}
            </button>

            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="rounded-full px-4 py-2 text-sm font-semibold text-[#DCEAF4] transition hover:text-white"
            >
              {isAuthenticated ? "Account" : t.signIn}
            </Link>

            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#25AFA5] px-5 py-2 text-sm font-bold text-[#07111F] shadow-[0_0_24px_rgba(37,175,165,0.35)] transition hover:-translate-y-0.5 hover:bg-[#2dc7bc]"
            >
              {t.openDashboard}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenu((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white sm:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenu && (
          <div className="border-t border-white/10 bg-[#07111F]/95 px-4 pb-5 pt-3 backdrop-blur-xl sm:hidden">
            <div className="flex flex-col gap-1">
              {[
                { href: "#home", label: t.navHome },
                { href: "#features", label: t.navFeatures },
                { href: "#how-it-works", label: t.navHow },
                { href: "#about", label: t.navAbout },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenu(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#DCEAF4] hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#DCEAF4]"
              >
                {lang === "en" ? "हिंदी" : "English"}
              </button>
              <Link
                href="/login"
                className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white"
              >
                {t.signIn}
              </Link>
              <Link
                href="/dashboard"
                className="flex-1 rounded-full bg-[#25AFA5] px-4 py-2 text-center text-xs font-bold text-[#07111F]"
              >
                {t.openDashboard}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Cinematic Hero Section */}
      <section
        id="home"
        ref={heroRef}
        className="fog-starfield relative flex min-h-[92vh] items-center overflow-hidden pb-32 pt-28 sm:pt-32"
      >
        {/* Parallax Indian train in fog background */}
        <motion.div
          style={{ y: bgY, scale: bgScale }}
          className="pointer-events-none absolute inset-0"
        >
          <img
            src="/images/hero-indian-train-fog.jpg"
            alt="Indian passenger express train travelling through winter fog"
            className="h-full w-full object-cover object-center opacity-70"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07111F] via-[#07111F]/80 to-[#10243A]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-transparent to-[#07111F]/65" />
        </motion.div>

        {/* Slowly drifting atmospheric fog layers */}
        <div
          aria-hidden="true"
          className="setu-mist-sweep pointer-events-none absolute bottom-12 left-0 h-56 w-[150%] rounded-full bg-gradient-to-r from-transparent via-[#DCEAF4]/15 to-transparent blur-3xl"
        />
        <div
          aria-hidden="true"
          className="setu-mist-sweep-reverse pointer-events-none absolute bottom-0 left-0 h-44 w-[140%] rounded-full bg-gradient-to-r from-transparent via-[#25AFA5]/12 to-transparent blur-3xl"
        />

        {/* Animated railway track light trails SVG */}
        <svg
          viewBox="0 0 1440 240"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-48 w-full opacity-55"
        >
          <path
            d="M-60 220 C 320 120, 760 210, 1500 90"
            stroke="rgba(220,234,244,0.22)"
            strokeWidth="2"
          />
          <path
            d="M-60 220 C 320 120, 760 210, 1500 90"
            stroke="#25AFA5"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="setu-track-light"
          />
          <path
            d="M-60 236 C 360 155, 840 228, 1500 125"
            stroke="rgba(243,173,81,0.18)"
            strokeWidth="1.5"
          />
          <path
            d="M-60 236 C 360 155, 840 228, 1500 125"
            stroke="#F3AD51"
            strokeWidth="2"
            strokeLinecap="round"
            className="setu-track-light"
            style={{ animationDelay: "1.6s" }}
          />
        </svg>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Left headline & CTAs */}
          <div className="hero-copy-col space-y-6 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="inline-flex items-center gap-2 rounded-full border border-[#DCEAF4]/20 bg-[#10243A]/70 px-4 py-1.5 text-xs font-semibold text-[#DCEAF4] backdrop-blur-md"
            >
              <span className="setu-pulse-dot relative h-2 w-2 rounded-full bg-[#25AFA5]" />
              <span>{t.heroBadge}</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08 }}
              className="text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[3.75rem]"
            >
              {t.heroTitleLine1}
              <br />
              <span className="text-[#25AFA5]">
                {t.heroTitleLine2}
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16 }}
              className="max-w-xl text-base leading-relaxed text-[#DCEAF4]/85 sm:text-lg"
            >
              {t.heroDesc}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#25AFA5] to-cyan-400 px-7 py-3.5 text-sm font-bold text-[#07111F] shadow-[0_12px_34px_rgba(37,175,165,0.38)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_42px_rgba(37,175,165,0.5)]"
              >
                <span>{t.planJourney}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-full border border-[#DCEAF4]/25 bg-white/[0.06] px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-white/15"
              >
                {t.exploreFeatures}
              </a>
            </motion.div>

            {/* Quick trust chips */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="flex flex-wrap items-center gap-4 pt-3 text-xs text-[#DCEAF4]/75"
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#25AFA5]" />
                Official Railway &amp; DGCA citations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-[#F3AD51]" />
                Visibility &amp; fog risk scoring
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-sky-400" />
                No IRCTC passwords required
              </span>
            </motion.div>
          </div>

          {/* Right floating glassmorphism journey status card */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.22 }}
            className="lg:col-span-5"
          >
            <div className="setu-orb-float relative overflow-hidden rounded-3xl border border-[#DCEAF4]/20 bg-[#0E1C2F]/75 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.5)] backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#DCEAF4]/70">
                  <TrainFront className="h-4 w-4 text-[#25AFA5]" />
                  Live Route Monitor (Fog Example)
                </span>
                <span className="rounded-full border border-[#F3AD51]/40 bg-[#F3AD51]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#F3AD51]">
                  Demo Data
                </span>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#DCEAF4]/60">NDLS</div>
                  <div className="text-lg font-bold text-white">New Delhi</div>
                </div>
                <div className="relative flex flex-1 flex-col items-center px-2">
                  <span className="text-[10px] font-medium text-[#DCEAF4]/55">Demo Express · 00000</span>
                  <div className="mt-1.5 flex w-full items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-[#25AFA5]" />
                    <div className="h-[2px] flex-1 bg-gradient-to-r from-[#25AFA5] via-[#F3AD51] to-[#DCEAF4]/30" />
                    <span className="h-2 w-2 rounded-full border border-[#DCEAF4]/60 bg-[#0E1C2F]" />
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[#DCEAF4]/60">PNBE</div>
                  <div className="text-lg font-bold text-white">Patna</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <div className="text-[11px] text-[#DCEAF4]/60">Status</div>
                  <div className="mt-1 text-sm font-bold text-[#F3AD51]">Delayed</div>
                  <div className="text-[11px] text-[#DCEAF4]/75">+3h 20m</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <div className="text-[11px] text-[#DCEAF4]/60">Fog risk</div>
                  <div className="mt-1 text-sm font-bold text-rose-400">High</div>
                  <div className="text-[11px] text-[#DCEAF4]/75">Score 0.78</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                  <div className="text-[11px] text-[#DCEAF4]/60">Visibility</div>
                  <div className="mt-1 text-sm font-bold text-white">350 m</div>
                  <div className="text-[11px] text-[#DCEAF4]/75">Dense mist</div>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-[#25AFA5]/30 bg-[#25AFA5]/10 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#25AFA5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Recommendation
                </div>
                <p className="mt-1 text-sm text-[#DCEAF4]/95">
                  Explore alternative trains before cancelling. Check official TDR rules if delay exceeds 3 hours.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. Floating Interactive Journey Search Card */}
      <section className="relative z-20 mx-auto -mt-20 max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6 }}
          className="rounded-3xl border border-[#DCEAF4]/20 bg-[#0E1C2F]/95 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white sm:text-2xl">{t.searchTitle}</h2>
              <p className="mt-1 text-sm text-[#DCEAF4]/70">{t.searchSubtitle}</p>
            </div>
            <div className="inline-flex rounded-full border border-white/10 bg-[#07111F]/80 p-1">
              {[
                { id: "train" as Mode, label: "Train", icon: TrainFront },
                { id: "flight" as Mode, label: "Flight", icon: Plane },
                { id: "road" as Mode, label: "Road", icon: Car },
              ].map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[#25AFA5] text-[#07111F] shadow-sm"
                        : "text-[#DCEAF4]/75 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSearch} className="mt-6 grid gap-3 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <label className="mb-1.5 block text-xs font-medium text-[#DCEAF4]/75">
                {t.fromLabel}
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#25AFA5]" />
                <input
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  placeholder="New Delhi / NDLS"
                  className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-[#DCEAF4]/40 focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                  required
                />
              </div>
            </div>

            <div className="flex items-end justify-center lg:col-span-1">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap origin and destination"
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#DCEAF4] transition hover:rotate-180 hover:border-[#25AFA5]/60 hover:text-[#25AFA5]"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>

            <div className="relative lg:col-span-3">
              <label className="mb-1.5 block text-xs font-medium text-[#DCEAF4]/75">
                {t.toLabel}
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#F3AD51]" />
                <input
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="Patna / PNBE"
                  className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-[#DCEAF4]/40 focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                  required
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-[#DCEAF4]/75">
                {t.dateLabel}
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#07111F]/80 px-3 py-2.5 text-sm text-white focus:border-[#25AFA5] focus:outline-none focus:ring-2 focus:ring-[#25AFA5]/20"
                  required
                />
              </div>
            </div>

            <div className="flex items-end lg:col-span-2">
              <button
                type="submit"
                className="inline-flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#25AFA5] to-cyan-400 px-4 text-sm font-bold text-[#07111F] shadow-lg shadow-[#25AFA5]/20 transition hover:-translate-y-0.5 hover:shadow-xl"
              >
                <Search className="h-4 w-4" />
                {t.searchBtn}
              </button>
            </div>
          </form>

          {formError && (
            <p className="mt-3 text-xs font-medium text-rose-400">{formError}</p>
          )}
        </motion.div>
      </section>

      {/* 4. Feature Showcase (6 cards) */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#25AFA5]/30 bg-[#25AFA5]/10 px-3.5 py-1 text-xs font-semibold text-[#25AFA5]">
            Unified Capabilities
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t.featuresHeading}
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className={`group rounded-2xl border border-white/10 bg-[#0E1C2F]/80 p-6 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:bg-[#10243A] ${f.border}`}
              >
                <span
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${f.accent} text-[#07111F] shadow-lg transition-transform duration-300 group-hover:scale-110`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#DCEAF4]/75">{f.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* 5. How It Works (3-step animated timeline) */}
      <section
        id="how-it-works"
        className="border-y border-white/10 bg-[#0A1728]/80 py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3AD51]/30 bg-[#F3AD51]/10 px-3.5 py-1 text-xs font-semibold text-[#F3AD51]">
              Simple 3-Step Flow
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t.howHeading}
            </h2>
          </div>

          <div className="relative mt-14 grid gap-8 md:grid-cols-3">
            {/* Animated connector line on desktop */}
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{ transformOrigin: "left" }}
              aria-hidden="true"
              className="pointer-events-none absolute left-[12%] right-[12%] top-9 hidden h-[2px] bg-gradient-to-r from-[#25AFA5] via-sky-400 to-[#F3AD51] md:block"
            />
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.5, delay: i * 0.14 }}
                  className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-7 text-center"
                >
                  <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#25AFA5]/40 bg-[#07111F] text-[#25AFA5] shadow-[0_0_24px_rgba(37,175,165,0.2)]">
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="mt-5 font-mono text-xs font-bold tracking-[0.2em] text-[#F3AD51]">
                    STEP {step.num}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#DCEAF4]/75">{step.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. Intelligent Journey Preview (Browser frame mockup) */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3.5 py-1 text-xs font-semibold text-sky-300">
            Product Preview · Demo Data
          </span>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {t.previewHeading}
          </h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 36, rotateX: 8 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 overflow-hidden rounded-3xl border border-[#DCEAF4]/20 bg-[#0B1726] shadow-[0_35px_90px_rgba(0,0,0,0.55)]"
        >
          {/* Browser chrome bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-[#07111F] px-5 py-3">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-rose-400/80" />
              <span className="h-3 w-3 rounded-full bg-[#F3AD51]/80" />
              <span className="h-3 w-3 rounded-full bg-[#25AFA5]/80" />
            </div>
            <div className="rounded-full bg-white/[0.06] px-4 py-1 text-[11px] text-[#DCEAF4]/65">
              setu / dashboard
            </div>
            <span className="rounded bg-[#F3AD51]/15 px-2 py-0.5 text-[10px] font-bold text-[#F3AD51]">
              DEMO
            </span>
          </div>

          <div className="grid gap-4 p-5 lg:grid-cols-12">
            {/* Simulated Route Map card */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1C2F] p-5 lg:col-span-5">
              <div className="flex items-center justify-between text-xs text-[#DCEAF4]/70">
                <span>Route Corridor</span>
                <span className="text-[#25AFA5]">New Delhi → Patna</span>
              </div>
              <svg viewBox="0 0 360 150" className="mt-3 h-36 w-full">
                <defs>
                  <linearGradient id="previewArc" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#25AFA5" />
                    <stop offset="55%" stopColor="#F3AD51" />
                    <stop offset="100%" stopColor="#3B82F6" />
                  </linearGradient>
                </defs>
                <path
                  d="M28 118 Q 180 18 332 108"
                  stroke="url(#previewArc)"
                  strokeWidth="3"
                  strokeDasharray="6 6"
                  fill="none"
                />
                <circle cx="28" cy="118" r="7" fill="#25AFA5" />
                <text x="16" y="140" fill="#DCEAF4" fontSize="11" fontWeight="600">NDLS</text>
                <circle cx="180" cy="68" r="5" fill="#F3AD51" />
                <text x="150" y="54" fill="#F3AD51" fontSize="10">Dense Fog Zone</text>
                <circle cx="332" cy="108" r="7" fill="#3B82F6" />
                <text x="310" y="132" fill="#DCEAF4" fontSize="11" fontWeight="600">PNBE</text>
              </svg>
            </div>

            {/* Fog risk gauge + Delay card */}
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1C2F] p-5 text-center">
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-[8px] border-white/10">
                  <div className="absolute inset-[-8px] rounded-full border-[8px] border-[#F3AD51] border-r-transparent border-b-transparent rotate-45" />
                  <span className="text-2xl font-extrabold text-white">0.78</span>
                </div>
                <div className="mt-2.5 text-xs font-bold text-[#F3AD51]">High Fog Risk</div>
                <div className="text-[11px] text-[#DCEAF4]/60">Visibility 350 m</div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0E1C2F] p-5">
                <div>
                  <span className="rounded bg-[#F3AD51]/15 px-2 py-0.5 text-[10px] font-bold text-[#F3AD51]">
                    Delayed
                  </span>
                  <div className="mt-3 text-lg font-bold text-white">Demo Express</div>
                  <div className="text-xs text-[#DCEAF4]/60">#00000 · 9:00 PM</div>
                </div>
                <div className="mt-4 text-2xl font-extrabold text-[#F3AD51]">+3h 20m</div>
              </div>
            </div>

            {/* AI Recommendation panel */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#25AFA5]/30 bg-gradient-to-br from-[#25AFA5]/15 to-[#0E1C2F] p-5 lg:col-span-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#25AFA5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Copilot
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#DCEAF4]/90">
                  Compare morning trains &amp; flights before cancelling. If delay exceeds 3h, review TDR deadline rules.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25AFA5] px-3 py-2 text-xs font-bold text-[#07111F] transition hover:bg-[#2dc7bc]"
              >
                Open Live Command Centre <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Visibility mini bar chart */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1C2F] p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between text-xs text-[#DCEAF4]/70">
                <span>Hourly Visibility Forecast (Demo)</span>
                <span>metres</span>
              </div>
              <div className="flex h-24 items-end gap-3">
                {VISIBILITY_PREVIEW.map((bar) => (
                  <div key={bar.time} className="flex flex-1 flex-col items-center gap-1.5">
                    <div className="relative flex h-20 w-full items-end overflow-hidden rounded-lg bg-white/[0.04]">
                      <div
                        className={`w-full rounded-t-lg transition-all ${
                          bar.vis < 500
                            ? "bg-gradient-to-t from-[#F3AD51]/80 to-amber-300"
                            : "bg-gradient-to-t from-[#25AFA5]/75 to-cyan-300"
                        }`}
                        style={{ height: `${Math.round((bar.vis / 1200) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-[#DCEAF4]/60">{bar.time}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Alternative preview */}
            <div className="rounded-2xl border border-white/10 bg-[#0E1C2F] p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between text-xs text-[#DCEAF4]/70">
                <span>Alternative Options</span>
                <span className="text-[#F3AD51]">SIMULATED</span>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-2.5">
                  <div>
                    <div className="font-semibold text-white">Demo Rajdhani · 12310</div>
                    <div className="text-[#DCEAF4]/60">17:10 → 05:00 · Available 14</div>
                  </div>
                  <span className="font-bold text-[#25AFA5]">₹2,480</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3.5 py-2.5">
                  <div>
                    <div className="font-semibold text-white">Demo Jet · DJ-118</div>
                    <div className="text-[#DCEAF4]/60">DEL → PAT · 15:40</div>
                  </div>
                  <span className="font-bold text-[#DCEAF4]">₹5,990</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 7. Trust & Transparency */}
      <section
        id="about"
        className="border-t border-white/10 bg-[#0A1728]/75 py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#25AFA5]/30 bg-[#25AFA5]/10 px-3.5 py-1 text-xs font-semibold text-[#25AFA5]">
              Trust &amp; Transparency
            </span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t.trustHeading}
            </h2>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-[#0E1C2F]/80 p-6"
                >
                  <Icon className="h-5 w-5 text-[#25AFA5]" />
                  <h3 className="mt-4 text-base font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#DCEAF4]/75">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="relative overflow-hidden py-24">
        <div
          aria-hidden="true"
          className="setu-mist-sweep pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#25AFA5]/10 via-[#10243A]/40 to-transparent blur-2xl"
        />
        <svg
          viewBox="0 0 1200 120"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-4 h-24 w-full opacity-40"
        >
          <path
            d="M0 95 Q 350 20 650 75 T 1200 40"
            stroke="#25AFA5"
            strokeWidth="2"
            className="setu-track-light"
          />
        </svg>

        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {t.ctaHeading}
          </h2>
          <p className="mt-4 text-base text-[#DCEAF4]/80 sm:text-lg">{t.ctaText}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#25AFA5] to-cyan-400 px-8 py-4 text-sm font-bold text-[#07111F] shadow-[0_14px_38px_rgba(37,175,165,0.38)] transition hover:-translate-y-0.5"
            >
              {t.ctaBtn}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-7 py-4 text-sm font-semibold text-white transition hover:bg-white/15"
            >
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Footer with Emergency 139 / 112 */}
      <footer className="border-t border-white/10 bg-[#050C17] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <BrandLogo className="h-8 w-8" />
                <span className="text-base font-bold text-white">Setu</span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-[#DCEAF4]/65">
                {t.emergencyNote}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-6 text-xs text-[#DCEAF4]/75 sm:grid-cols-3 md:col-span-4">
              <div className="space-y-2">
                <div className="font-semibold text-white">Product</div>
                <a href="#about" className="block hover:text-white">About</a>
                <a href="#features" className="block hover:text-white">Features</a>
                <Link href="/dashboard" className="block hover:text-white">Dashboard</Link>
              </div>
              <div className="space-y-2">
                <div className="font-semibold text-white">Legal</div>
                <span className="block text-[#DCEAF4]/55">Privacy Policy</span>
                <span className="block text-[#DCEAF4]/55">Terms &amp; Conditions</span>
              </div>
              <div className="space-y-2">
                <div className="font-semibold text-white">Support</div>
                <a href="#how-it-works" className="block hover:text-white">How It Works</a>
                <Link href="/login" className="block hover:text-white">Sign In</Link>
              </div>
            </div>

            <div className="md:col-span-3">
              <div className="rounded-2xl border border-[#F3AD51]/30 bg-[#F3AD51]/10 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#F3AD51]">
                  Emergency Helplines
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <a
                    href="tel:139"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#07111F]/80 px-3 py-2 text-xs font-semibold text-white hover:bg-[#10243A]"
                  >
                    <PhoneCall className="h-3.5 w-3.5 text-[#25AFA5]" />
                    Railway Helpline: 139
                  </a>
                  <a
                    href="tel:112"
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600/90 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    Emergency: 112
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 text-center text-[11px] text-[#DCEAF4]/50">
            © {new Date().getFullYear()} Setu. All simulated values are explicitly labelled.
          </div>
        </div>
      </footer>
    </div>
  );
}
