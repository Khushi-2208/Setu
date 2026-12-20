"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Bot,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudFog,
  Compass,
  Droplets,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  MapPin,
  Menu,
  MessageSquare,
  Mic,
  Navigation,
  PhoneCall,
  Plane,
  Plus,
  Route,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Thermometer,
  TrainFront,
  Trash2,
  User,
  Wind,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ThemeToggle } from "@/components/ThemeProvider";
import {
  FogRiskGauge,
  VisibilityChart,
  type VisibilityPoint,
} from "@/components/dashboard/VisibilityChart";
import type { MapFacility } from "@/components/dashboard/FogRouteMap";
import type {
  FlightOption,
  FogRiskResponse,
  NearbyPlace,
  RouteOption,
  RuleCitation,
  TrainOption,
} from "@/types/setu";

const FogRouteMap = dynamic(() => import("@/components/dashboard/FogRouteMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[280px] items-center justify-center rounded-2xl border border-white/10 bg-[#0B1726] text-xs text-[#DCEAF4]/60">
      Loading interactive map...
    </div>
  ),
});

export interface DashboardUser {
  id: string;
  email: string;
  name: string;
  provider: "aws-cognito" | "local-demo";
}

type SectionId =
  | "overview"
  | "journeys"
  | "trains"
  | "flights"
  | "routes"
  | "weather"
  | "nearby"
  | "assistant"
  | "rules"
  | "alerts"
  | "help"
  | "settings"
  | "profile";

interface SavedJourney {
  id: string;
  mode: "train" | "flight" | "bus";
  number: string;
  name: string;
  from: string;
  to: string;
  date: string;
  depart: string;
  delayText: string;
  status: "active" | "upcoming" | "completed" | "cancelled";
  monitoring: boolean;
  simulated?: boolean;
  shareToken: string;
}

interface AlertItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  severity: "warning" | "critical" | "info";
  read: boolean;
}

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
  citations?: RuleCitation[];
  ts: string;
}

const DEMO_VISIBILITY: VisibilityPoint[] = [
  { time: "18:00", visibility: 1120 },
  { time: "21:00", visibility: 760 },
  { time: "00:00", visibility: 440 },
  { time: "03:00", visibility: 290 },
  { time: "06:00", visibility: 350 },
  { time: "09:00", visibility: 780 },
  { time: "12:00", visibility: 1650 },
];

const INITIAL_JOURNEYS: SavedJourney[] = [
  {
    id: "demo-train",
    mode: "train",
    number: "00000",
    name: "Demo Express",
    from: "New Delhi (NDLS)",
    to: "Patna (PNBE)",
    date: "2026-12-20",
    depart: "9:00 PM",
    delayText: "3h 20m",
    status: "active",
    monitoring: true,
    simulated: true,
    shareToken: "demo-share-ndls-pnbe",
  },
  {
    id: "demo-flight-1",
    mode: "flight",
    number: "DJ-118",
    name: "Demo Jet",
    from: "DEL",
    to: "PAT",
    date: "2026-12-22",
    depart: "3:40 PM",
    delayText: "On time",
    status: "upcoming",
    monitoring: false,
    simulated: true,
    shareToken: "demo-share-del-pat",
  },
];

const INITIAL_ALERTS: AlertItem[] = [
  {
    id: "a1",
    title: "High fog risk on NDLS → PNBE",
    detail: "Visibility forecast dips to ~350 m between 03:00 and 06:00 IST (Demo).",
    time: "10 min ago",
    severity: "warning",
    read: false,
  },
  {
    id: "a2",
    title: "Demo Express delayed by 3h 20m",
    detail: "Consider exploring morning trains or flights before cancelling. Check TDR rules.",
    time: "24 min ago",
    severity: "critical",
    read: false,
  },
  {
    id: "a3",
    title: "Refund rules verified",
    detail: "Official Indian Railways & DGCA PDFs indexed in Qdrant vector store.",
    time: "2 hr ago",
    severity: "info",
    read: true,
  },
];

const SUGGESTED_QUESTIONS = [
  "Why is my train delayed?",
  "Should I wait or find another train?",
  "Can I get a refund if my train is late?",
  "What is the TDR deadline?",
  "Find a safer alternative route.",
  "Where can I find a restroom nearby?",
];

const RULES_CARDS = [
  {
    mode: "Train",
    title: "Train Delayed > 3 Hours (TDR)",
    summary:
      "If a train is delayed by more than 3 hours at the boarding station and you choose not to travel, you may claim a full refund by filing a TDR before actual departure.",
    effective: "2015 Rules (2026 amendments)",
    source: "IRCTC / Indian Railways Refund Rules",
  },
  {
    mode: "Train",
    title: "Voluntary Cancellation Windows (2026)",
    summary:
      "Reported cancellation slabs reference 72h, 24h, and 8h windows prior to departure with reduced or no refund under 8h. Always confirm exact deduction on IRCTC.",
    effective: "April 2026 (confirm on IRCTC)",
    source: "Indian Railways Cancellation Guidance",
  },
  {
    mode: "Flight",
    title: "Domestic Flight Delay > 6 Hours",
    summary:
      "Airlines should offer an alternate flight or a full refund for delays beyond 6 hours. Weather/delay alone carries no fixed cash compensation.",
    effective: "26 March 2026 / DGCA CAR",
    source: "DGCA CAR Section 3 Series M Part II & IV",
  },
  {
    mode: "Bus",
    title: "State Bus Cancellation Policies",
    summary:
      "Refund slabs vary by operator (e.g., UPSRTC, RSRTC). Check the operator portal for exact cutoffs before cancelling during dense fog.",
    effective: "Operator-specific",
    source: "Official State RTC Portals",
  },
];

const NAV_ITEMS: Array<{ id: SectionId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "journeys", label: "My Journeys", icon: Calendar },
  { id: "trains", label: "Train Search", icon: TrainFront },
  { id: "flights", label: "Flight Search", icon: Plane },
  { id: "routes", label: "Route Planner", icon: Route },
  { id: "weather", label: "Weather & Risk", icon: CloudFog },
  { id: "nearby", label: "Nearby Facilities", icon: MapPin },
  { id: "assistant", label: "AI Assistant", icon: MessageSquare },
  { id: "rules", label: "Travel Rules", icon: FileText },
  { id: "alerts", label: "Alerts", icon: Bell },
];

export function CommandCenterDashboard({ user }: { user: DashboardUser }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [section, setSection] = useState<SectionId>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [assistantFabOpen, setAssistantFabOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Dynamic data states
  const [journeys, setJourneys] = useState<SavedJourney[]>(INITIAL_JOURNEYS);
  const [newJFrom, setNewJFrom] = useState("NDLS");
  const [newJTo, setNewJTo] = useState("PNBE");
  const [newJNum, setNewJNum] = useState("");
  const [newJDate, setNewJDate] = useState("2026-12-21");
  const [newJMode, setNewJMode] = useState<"train" | "flight" | "bus">("train");

  const [alerts, setAlerts] = useState<AlertItem[]>(INITIAL_ALERTS);
  const [notifPrefs, setNotifPrefs] = useState({ telegram: true, sns: true, fog: true });

  // Live weather / fog risk
  const [weatherQuery, setWeatherQuery] = useState("New Delhi");
  const [liveFog, setLiveFog] = useState<FogRiskResponse | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // Search states (prefilled from landing page query params)
  const [trainFrom, setTrainFrom] = useState(searchParams.get("from")?.toUpperCase() || "NDLS");
  const [trainTo, setTrainTo] = useState(searchParams.get("to")?.toUpperCase() || "PNBE");
  const [trainDate, setTrainDate] = useState(searchParams.get("date") || "2026-12-20");
  const [trainClass, setTrainClass] = useState("3A");
  const [trainSort, setTrainSort] = useState<"dep" | "fare">("dep");
  const [trainRes, setTrainRes] = useState<{ source: string; fetched: string; trains: TrainOption[] } | null>(null);
  const [trainLoading, setTrainLoading] = useState(false);

  const [flightFrom, setFlightFrom] = useState("DEL");
  const [flightTo, setFlightTo] = useState("PAT");
  const [flightDate, setFlightDate] = useState(searchParams.get("date") || "2026-12-20");
  const [flightSort, setFlightSort] = useState<"dep" | "fare">("fare");
  const [flightRes, setFlightRes] = useState<{ source: string; fetched: string; flights: FlightOption[] } | null>(null);
  const [flightLoading, setFlightLoading] = useState(false);

  const [routeFrom, setRouteFrom] = useState("New Delhi");
  const [routeTo, setRouteTo] = useState("Agra");
  const [routeRes, setRouteRes] = useState<RouteOption[]>([]);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [nearbyPlace, setNearbyPlace] = useState("New Delhi Railway Station");
  const [nearbyType, setNearbyType] = useState("all");
  const [nearbyRes, setNearbyRes] = useState<NearbyPlace[]>([]);
  const [nearbyNotice, setNearbyNotice] = useState("Information may be incomplete. Please confirm facility availability with station staff.");
  const [nearbyLoading, setNearbyLoading] = useState(false);

  const [rulesLastVerified, setRulesLastVerified] = useState<string>("2026-12-18");
  const [rulesQuery, setRulesQuery] = useState("");

  // AI Assistant chat state
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: "Namaste! I am your Setu travel copilot. Ask me about train or flight delays, weather disruptions (like winter fog), TDR deadlines, official refund rules, or safer alternatives.",
      ts: "Now",
    },
  ]);

  // Honor landing page ?mode=... parameter
  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "train") setSection("trains");
    else if (m === "flight") setSection("flights");
    else if (m === "road") setSection("routes");
  }, [searchParams]);

  // Fetch live Delhi fog risk & rules verification date once
  useEffect(() => {
    fetch("/api/fog-risk?place=New%20Delhi", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: FogRiskResponse | null) => {
        if (d && typeof d.score === "number") setLiveFog(d);
      })
      .catch(() => {});

    fetch("/api/rules/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { last_verified?: string } | null) => {
        if (d?.last_verified) setRulesLastVerified(d.last_verified.slice(0, 10));
      })
      .catch(() => {});
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function handleLogout() {
    await fetch("/api/auth/me", { method: "DELETE" });
    window.dispatchEvent(new Event("setu-auth-changed"));
    router.push("/");
    router.refresh();
  }

  async function fetchTrains(e?: React.FormEvent) {
    e?.preventDefault();
    setTrainLoading(true);
    try {
      const qs = new URLSearchParams({
        from: trainFrom.trim(),
        to: trainTo.trim(),
        date: trainDate,
        class: trainClass,
      });
      const r = await fetch(`/api/trains?${qs}`);
      const d = (await r.json()) as { source: string; fetched: string; trains: TrainOption[] };
      setTrainRes(d);
    } finally {
      setTrainLoading(false);
    }
  }

  async function fetchFlights(e?: React.FormEvent) {
    e?.preventDefault();
    setFlightLoading(true);
    try {
      const qs = new URLSearchParams({
        from: flightFrom.trim(),
        to: flightTo.trim(),
        date: flightDate,
      });
      const r = await fetch(`/api/flights?${qs}`);
      const d = (await r.json()) as { source: string; fetched: string; flights: FlightOption[] };
      setFlightRes(d);
    } finally {
      setFlightLoading(false);
    }
  }

  async function fetchRoutes(e?: React.FormEvent) {
    e?.preventDefault();
    setRouteLoading(true);
    setRouteError(null);
    try {
      const qs = new URLSearchParams({ from: routeFrom.trim(), to: routeTo.trim() });
      const r = await fetch(`/api/routes?${qs}`);
      const d = (await r.json()) as { routes?: RouteOption[]; error?: string };
      if (!r.ok) throw new Error(d.error || "Unable to fetch routes");
      setRouteRes(d.routes ?? []);
    } catch (err) {
      setRouteError(err instanceof Error ? err.message : "Route search failed");
    } finally {
      setRouteLoading(false);
    }
  }

  async function fetchWeather(e?: React.FormEvent) {
    e?.preventDefault();
    setWeatherLoading(true);
    try {
      const r = await fetch(`/api/fog-risk?place=${encodeURIComponent(weatherQuery.trim())}`);
      if (r.ok) setLiveFog(await r.json());
    } finally {
      setWeatherLoading(false);
    }
  }

  async function fetchNearby(place = nearbyPlace, type = nearbyType) {
    setNearbyLoading(true);
    try {
      const qs = new URLSearchParams({ place: place.trim(), type });
      const r = await fetch(`/api/nearby?${qs}`);
      const d = (await r.json()) as { places?: NearbyPlace[]; notice?: string };
      setNearbyRes(d.places ?? []);
      if (d.notice) setNearbyNotice(d.notice);
    } finally {
      setNearbyLoading(false);
    }
  }

  async function sendChatMessage(question?: string) {
    const msg = (question ?? chatInput).trim();
    if (!msg || chatLoading) return;
    setChatInput("");
    const nowLabel = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    setMessages((prev) => [...prev, { role: "user", text: msg, ts: nowLabel }]);
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, journey_id: "demo-train" }),
      });
      const data = (await res.json()) as { reply?: string; citations?: RuleCitation[] };
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "I could not generate a response right now. Please try again.",
          citations: data.citations,
          ts: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Unable to reach the AI Copilot API right now. Please verify directly on IRCTC / DGCA.",
          ts: nowLabel,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  function addJourney(e: React.FormEvent) {
    e.preventDefault();
    if (!newJNum.trim()) return;
    const item: SavedJourney = {
      id: `j-${Date.now()}`,
      mode: newJMode,
      number: newJNum.trim().toUpperCase(),
      name: newJMode === "train" ? "Saved Train" : newJMode === "flight" ? "Saved Flight" : "Road Trip",
      from: newJFrom.trim().toUpperCase(),
      to: newJTo.trim().toUpperCase(),
      date: newJDate,
      depart: "TBD",
      delayText: "Monitoring",
      status: "upcoming",
      monitoring: true,
      simulated: true,
      shareToken: `share-${Math.random().toString(36).slice(2, 10)}`,
    };
    setJourneys((prev) => [item, ...prev]);
    setNewJNum("");
    notify("Journey saved (local demo state).");
  }

  const unreadCount = alerts.filter((a) => !a.read).length;

  const sortedTrains = useMemo(() => {
    const arr = [...(trainRes?.trains ?? [])];
    if (trainSort === "fare") arr.sort((a, b) => (a.fare ?? 99999) - (b.fare ?? 99999));
    else arr.sort((a, b) => a.dep.localeCompare(b.dep));
    return arr;
  }, [trainRes, trainSort]);

  const sortedFlights = useMemo(() => {
    const arr = [...(flightRes?.flights ?? [])];
    if (flightSort === "fare") arr.sort((a, b) => a.fare_inr - b.fare_inr);
    else arr.sort((a, b) => a.dep.localeCompare(b.dep));
    return arr;
  }, [flightRes, flightSort]);

  const mapFacilities: MapFacility[] = nearbyRes.map((n) => ({
    name: n.name,
    category: n.category,
    lat: n.lat,
    lon: n.lon,
    distance_m: n.distance_m,
  }));

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return lang === "hi" ? "सुप्रभात, यात्री!" : "Good morning, Traveller!";
    if (h < 17) return lang === "hi" ? "नमस्कार, यात्री!" : "Good afternoon, Traveller!";
    return lang === "hi" ? "शुभ संध्या, यात्री!" : "Good evening, Traveller!";
  }, [lang]);

  const dateStr = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const go = (id: SectionId) => {
    setSection(id);
    setMobileDrawer(false);
  };

  const renderSidebarNav = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-3 py-4">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <BrandLogo className="h-9 w-9 shrink-0" />
            {!collapsed && (
              <div className="truncate leading-tight">
                <div className="truncate text-sm font-bold text-white">Setu</div>
                <div className="text-[10px] uppercase tracking-wider text-[#25AFA5]">Travel Companion</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-[#DCEAF4]/70 hover:text-white lg:inline-flex"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="mt-2 space-y-1 px-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                title={collapsed ? item.label : undefined}
                className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[#25AFA5]/15 text-[#25AFA5] ring-1 ring-[#25AFA5]/35"
                    : "text-[#DCEAF4]/75 hover:bg-white/[0.06] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {item.id === "alerts" && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-[#F3AD51] px-1.5 py-0.5 text-[10px] font-bold text-[#07111F]">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-white/10 px-2.5 py-3">
        {[
          { id: "help" as SectionId, label: "Help & Support", icon: HelpCircle },
          { id: "settings" as SectionId, label: "Settings", icon: Settings },
          { id: "profile" as SectionId, label: "User Profile", icon: User },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => go(item.id)}
              title={collapsed ? item.label : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                active
                  ? "bg-white/10 text-white"
                  : "text-[#DCEAF4]/65 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed ? "Logout" : undefined}
          className="mt-1 flex w-full items-center gap-3 rounded-xl bg-[#F3AD51]/15 px-3 py-2.5 text-xs font-bold text-[#F3AD51] transition hover:bg-[#F3AD51]/25"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="fog-starfield flex min-h-screen bg-[#07111F] text-[#F7FAFC]">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 border-r border-white/10 bg-[#0B1726]/95 backdrop-blur-xl transition-all duration-300 lg:block ${
          sidebarOpen ? "w-64" : "w-[74px]"
        }`}
      >
        {renderSidebarNav(!sidebarOpen)}
      </aside>

      {/* Mobile slide-out drawer */}
      <AnimatePresence>
        {mobileDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawer(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-[#0B1726] lg:hidden"
            >
              <button
                type="button"
                onClick={() => setMobileDrawer(false)}
                className="absolute right-3 top-4 rounded-lg p-1 text-[#DCEAF4]/70 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              {renderSidebarNav(false)}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Command Header */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07111F]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileDrawer(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                  {greeting}
                </h1>
                <p className="text-xs text-[#DCEAF4]/65">
                  {lang === "hi"
                    ? "आज के लिए आपकी यात्रा इंटेलिजेंस यहाँ है।"
                    : "Here is your journey intelligence for today."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Compact live weather summary */}
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-[#0E1C2F] px-3 py-1.5 text-xs text-[#DCEAF4] xl:flex">
                <CloudFog className="h-3.5 w-3.5 text-[#25AFA5]" />
                <span>{liveFog?.place ?? "New Delhi"}</span>
                <span className="text-[#F3AD51]">
                  Vis {typeof liveFog?.visibility_m === "number" ? `${Math.round(liveFog.visibility_m)}m` : "350m*"}
                </span>
              </div>

              <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[#DCEAF4]/75 sm:inline-block">
                {dateStr}
              </span>

              <ThemeToggle />

              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "hi" : "en")}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-[#DCEAF4] hover:bg-white/10"
              >
                <Globe className="h-3.5 w-3.5 text-[#25AFA5]" />
                {lang === "en" ? "हिंदी" : "EN"}
              </button>

              <button
                type="button"
                onClick={() => go("alerts")}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-[#DCEAF4] hover:bg-white/10"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F3AD51]" />
                )}
              </button>

              {/* User Avatar Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0E1C2F] py-1 pl-1 pr-2.5 text-xs font-semibold text-white hover:bg-[#10243A]"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#25AFA5] to-sky-500 text-[11px] font-bold text-[#07111F]">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[90px] truncate sm:inline">{user.name}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#DCEAF4]/60" />
                </button>
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-white/15 bg-[#0E1C2F] p-1.5 shadow-2xl">
                    <div className="px-3 py-2 text-xs">
                      <div className="truncate font-bold text-white">{user.name}</div>
                      <div className="truncate text-[#DCEAF4]/60">{user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        go("profile");
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#DCEAF4] hover:bg-white/10"
                    >
                      <User className="h-3.5 w-3.5" /> Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              {/* ================= OVERVIEW ================= */}
              {section === "overview" && (
                <>
                  {/* Main Journey Overview Card */}
                  <section className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5 shadow-xl sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-bold text-white">Your Journey Overview</h2>
                          <span className="rounded-full bg-[#F3AD51]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#F3AD51]">
                            SIMULATED
                          </span>
                          <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
                            Delayed
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#DCEAF4]/60">
                          Demo Express (#00000) · Departure 9:00 PM · 20 Dec 2026 · Expected delay:{" "}
                          <span className="font-semibold text-[#F3AD51]">3h 20m</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] text-[#DCEAF4]/55">
                          Last checked: just now
                        </span>
                        <button
                          type="button"
                          onClick={() => go("journeys")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#25AFA5] px-4 py-2 text-xs font-bold text-[#07111F] transition hover:bg-[#2dc7bc]"
                        >
                          View Journey Details <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Animated route progress line */}
                    <div className="mt-6 flex items-center gap-4">
                      <div className="shrink-0">
                        <div className="text-xs font-semibold text-[#25AFA5]">NDLS</div>
                        <div className="text-lg font-bold text-white sm:text-xl">New Delhi</div>
                      </div>
                      <div className="relative flex-1 py-2">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: "42%" }}
                            transition={{ duration: 1.1, ease: "easeOut" }}
                            className="h-full rounded-full bg-gradient-to-r from-[#25AFA5] to-[#F3AD51]"
                          />
                        </div>
                        <div className="mt-1.5 flex justify-between text-[10px] text-[#DCEAF4]/55">
                          <span>Scheduled 21:00</span>
                          <span className="text-[#F3AD51]">Expected Delay +3h 20m</span>
                          <span>Patna (PNBE)</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="text-xs font-semibold text-sky-400">PNBE</div>
                        <div className="text-lg font-bold text-white sm:text-xl">Patna</div>
                      </div>
                    </div>
                  </section>

                  {/* Fog & Weather Intelligence Bento Grid (Meteora-inspired) */}
                  <section className="grid gap-4 lg:grid-cols-12">
                    {/* 4 metric cards + Reasons */}
                    <div className="space-y-4 lg:col-span-5">
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          {
                            label: "Visibility",
                            value: typeof liveFog?.visibility_m === "number" ? `${Math.round(liveFog.visibility_m)} m` : "—",
                            sub: liveFog ? liveFog.source : "Loading live...",
                            icon: Eye,
                            tone: "text-[#F3AD51]",
                          },
                          {
                            label: "Temperature",
                            value: typeof liveFog?.temperature_c === "number" ? `${liveFog.temperature_c}°C` : "—",
                            sub: liveFog?.place ?? "New Delhi",
                            icon: Thermometer,
                            tone: "text-sky-300",
                          },
                          {
                            label: "Dew point",
                            value: typeof liveFog?.dew_point_c === "number" ? `${liveFog.dew_point_c}°C` : "—",
                            sub: "Live dew point",
                            icon: Droplets,
                            tone: "text-cyan-300",
                          },
                          {
                            label: "Wind speed",
                            value: typeof liveFog?.wind_kmh === "number" ? `${liveFog.wind_kmh} km/h` : "—",
                            sub: "10m surface wind",
                            icon: Wind,
                            tone: "text-[#25AFA5]",
                          },
                        ].map((m) => {
                          const Icon = m.icon;
                          return (
                            <div
                              key={m.label}
                              className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-4 transition hover:-translate-y-0.5 hover:border-white/20"
                            >
                              <div className="flex items-center justify-between text-xs text-[#DCEAF4]/65">
                                <span>{m.label}</span>
                                <Icon className={`h-4 w-4 ${m.tone}`} />
                              </div>
                              <div className="mt-2 text-2xl font-extrabold text-white">{m.value}</div>
                              <div className="text-[11px] text-[#DCEAF4]/50">{m.sub}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="rounded-2xl border border-[#F3AD51]/25 bg-[#F3AD51]/[0.07] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#F3AD51]">
                            {liveFog ? "Live Fog Risk Factors" : "Fog Risk Factors"}
                          </span>
                          <span className={`rounded px-2 py-0.5 text-[10px] font-bold ${liveFog ? "bg-[#25AFA5]/20 text-[#25AFA5]" : "bg-[#F3AD51]/20 text-[#F3AD51]"}`}>
                            {liveFog ? "LIVE" : "LOADING"}
                          </span>
                        </div>
                        <ul className="mt-2.5 grid grid-cols-1 gap-1.5 text-xs text-[#DCEAF4]/90 sm:grid-cols-2">
                          {(liveFog?.reasons ?? ["Fetching live visibility & weather conditions..."]).map((reason, idx) => (
                            <li key={idx}>• {reason}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Circular Fog Risk Gauge */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5 text-center lg:col-span-3">
                      <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#DCEAF4]/70">
                        Weather Risk (Fog)
                      </div>
                      <FogRiskGauge
                        score={typeof liveFog?.score === "number" ? liveFog.score : 0.3}
                        classification={liveFog?.risk_level ?? "Checking..."}
                      />
                      <p className="mt-3 text-[11px] text-[#DCEAF4]/60">
                        {liveFog ? `Live · ${liveFog.place} (${liveFog.source})` : "Fetching live Open-Meteo telemetry..."}
                      </p>
                    </div>

                    {/* Hourly Visibility Chart */}
                    <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5 lg:col-span-4">
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#DCEAF4]/75">
                          Hourly Visibility Forecast
                        </h3>
                        <span className="text-[10px] text-[#F3AD51]">DEMO</span>
                      </div>
                      <VisibilityChart data={DEMO_VISIBILITY} />
                    </div>
                  </section>

                  {/* AI Copilot Recommendation + Interactive Route Map */}
                  <section className="grid gap-4 lg:grid-cols-12">
                    <div className="flex flex-col justify-between rounded-2xl border border-[#25AFA5]/35 bg-gradient-to-br from-[#25AFA5]/15 via-[#0E1C2F] to-[#0B1726] p-6 lg:col-span-5">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 text-sm font-bold text-[#25AFA5]">
                            <Sparkles className="h-4 w-4" />
                            Your AI Travel Copilot
                          </span>
                          <span className="text-[11px] text-[#DCEAF4]/60">
                            Rules verified: {rulesLastVerified}
                          </span>
                        </div>
                        <p className="mt-4 text-sm leading-relaxed text-white">
                          Your train is significantly delayed and the route currently has high fog risk. Before cancelling, compare alternative travel options and check the applicable refund rules.
                        </p>
                        <div className="mt-4 rounded-xl border border-white/10 bg-[#07111F]/60 p-3.5 text-xs text-[#DCEAF4]/85">
                          <div>
                            <strong className="text-[#F3AD51]">Recommended Action:</strong> Compare alternatives first, then check TDR deadline if delay exceeds 3h.
                          </div>
                          <div className="mt-1 text-[#DCEAF4]/60">
                            Note: Deadlines are calculated from official rules — never guaranteed by AI.
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => go("trains")}
                          className="rounded-xl bg-[#25AFA5] px-3 py-2 text-xs font-bold text-[#07111F] hover:bg-[#2dc7bc]"
                        >
                          Find Alternative Trains
                        </button>
                        <button
                          type="button"
                          onClick={() => go("flights")}
                          className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                        >
                          Compare Flights
                        </button>
                        <button
                          type="button"
                          onClick={() => go("rules")}
                          className="rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
                        >
                          Check Refund Rules
                        </button>
                        <button
                          type="button"
                          onClick={() => go("assistant")}
                          className="rounded-xl border border-[#25AFA5]/40 bg-[#25AFA5]/10 px-3 py-2 text-xs font-semibold text-[#25AFA5] hover:bg-[#25AFA5]/20"
                        >
                          Ask AI Assistant
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 lg:col-span-7">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                          <MapIcon className="h-4 w-4 text-[#25AFA5]" />
                          Your Journey on the Map
                        </h3>
                        <button
                          type="button"
                          onClick={() => go("nearby")}
                          className="text-xs font-semibold text-[#25AFA5] hover:underline"
                        >
                          Load nearby essentials →
                        </button>
                      </div>
                      <FogRouteMap compact facilities={mapFacilities} />
                    </div>
                  </section>

                  {/* Emergency Panel */}
                  <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.08] px-5 py-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      <div>
                        <div className="text-sm font-bold text-white">Emergency Helplines</div>
                        <p className="text-xs text-[#DCEAF4]/75">
                          Setu is not an emergency service. Contact official helplines immediately if needed.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href="tel:139"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0E1C2F] px-4 py-2 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-[#10243A]"
                      >
                        <PhoneCall className="h-3.5 w-3.5 text-[#25AFA5]" /> Railway Helpline: 139
                      </a>
                      <a
                        href="tel:112"
                        className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                      >
                        <PhoneCall className="h-3.5 w-3.5" /> Emergency: 112
                      </a>
                    </div>
                  </section>
                </>
              )}

              {/* ================= MY JOURNEYS ================= */}
              {section === "journeys" && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                    <h2 className="text-lg font-bold text-white">Add a Journey</h2>
                    <form onSubmit={addJourney} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                      <select
                        value={newJMode}
                        onChange={(e) => setNewJMode(e.target.value as "train" | "flight" | "bus")}
                        className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white"
                      >
                        <option value="train">Train</option>
                        <option value="flight">Flight</option>
                        <option value="bus">Bus</option>
                      </select>
                      <input
                        value={newJNum}
                        onChange={(e) => setNewJNum(e.target.value)}
                        placeholder="Number (e.g. 12310)"
                        className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white"
                        required
                      />
                      <input
                        value={newJFrom}
                        onChange={(e) => setNewJFrom(e.target.value)}
                        placeholder="From"
                        className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white"
                        required
                      />
                      <input
                        value={newJTo}
                        onChange={(e) => setNewJTo(e.target.value)}
                        placeholder="To"
                        className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white"
                        required
                      />
                      <input
                        type="date"
                        value={newJDate}
                        onChange={(e) => setNewJDate(e.target.value)}
                        className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#25AFA5] px-4 py-2 text-sm font-bold text-[#07111F]"
                      >
                        <Plus className="h-4 w-4" /> Save
                      </button>
                    </form>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {journeys.map((j) => (
                      <div
                        key={j.id}
                        className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-[#25AFA5]/15 px-2 py-0.5 text-[10px] font-bold uppercase text-[#25AFA5]">
                                {j.status}
                              </span>
                              {j.simulated && (
                                <span className="rounded bg-[#F3AD51]/15 px-2 py-0.5 text-[10px] font-bold text-[#F3AD51]">
                                  SIMULATED
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 text-base font-bold text-white">
                              {j.name} · #{j.number}
                            </h3>
                            <p className="text-xs text-[#DCEAF4]/70">
                              {j.from} → {j.to} · {j.date} · {j.depart}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setJourneys((p) => p.filter((x) => x.id !== j.id))}
                            className="rounded-lg p-1.5 text-[#DCEAF4]/50 hover:bg-rose-500/15 hover:text-rose-400"
                            aria-label="Remove journey"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setJourneys((p) =>
                                p.map((x) =>
                                  x.id === j.id ? { ...x, monitoring: !x.monitoring } : x
                                )
                              )
                            }
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              j.monitoring
                                ? "bg-[#25AFA5]/20 text-[#25AFA5]"
                                : "bg-white/10 text-[#DCEAF4]/70"
                            }`}
                          >
                            Monitoring: {j.monitoring ? "ON" : "OFF"}
                          </button>
                          <Link
                            href={`/share/${encodeURIComponent(j.shareToken)}`}
                            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10"
                          >
                            <Share2 className="h-3 w-3" /> Family Share Link
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= TRAIN SEARCH ================= */}
              {section === "trains" && (
                <div className="space-y-5">
                  <form
                    onSubmit={fetchTrains}
                    className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6"
                  >
                    <h2 className="text-lg font-bold text-white">Explore Alternative Trains</h2>
                    <p className="mt-1 text-xs text-[#DCEAF4]/65">
                      Live schedules powered by <strong>RailRadar</strong> for any two station codes (e.g. BGP → PNBE, NDLS → LKO). Seat counts always require official IRCTC verification.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <input value={trainFrom} onChange={(e) => setTrainFrom(e.target.value.toUpperCase())} placeholder="NDLS" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <input value={trainTo} onChange={(e) => setTrainTo(e.target.value.toUpperCase())} placeholder="PNBE" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <input type="date" value={trainDate} onChange={(e) => setTrainDate(e.target.value)} className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <select value={trainClass} onChange={(e) => setTrainClass(e.target.value)} className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white">
                        <option value="3A">3A — AC 3 Tier</option>
                        <option value="2A">2A — AC 2 Tier</option>
                        <option value="SL">SL — Sleeper</option>
                      </select>
                      <button type="submit" disabled={trainLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25AFA5] px-4 py-2 text-sm font-bold text-[#07111F]">
                        <Search className="h-4 w-4" /> {trainLoading ? "Searching..." : "Search"}
                      </button>
                    </div>
                  </form>

                  {trainRes && (
                    <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${/live/i.test(trainRes.source) ? "bg-[#25AFA5]/20 text-[#25AFA5]" : "bg-[#F3AD51]/15 text-[#F3AD51]"}`}>
                            {trainRes.source}
                          </span>
                          <span className="text-xs text-[#DCEAF4]/60">
                            Fetched {new Date(trainRes.fetched).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <select value={trainSort} onChange={(e) => setTrainSort(e.target.value as "dep" | "fare")} className="rounded-lg border border-white/15 bg-[#07111F] px-2.5 py-1 text-xs text-white">
                            <option value="dep">Sort: Earliest departure</option>
                            <option value="fare">Sort: Lowest fare</option>
                          </select>
                          <a href="https://www.irctc.co.in/nget/train-search" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20">
                            IRCTC <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      {sortedTrains.length === 0 ? (
                        <p className="py-6 text-center text-sm text-[#DCEAF4]/65">
                          No matching trains in simulated dataset. Try NDLS → PNBE on 2026-12-20 (3A).
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {sortedTrains.map((t, idx) => (
                            <div key={`${t.number}-${t.dep}-${t.class}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#07111F]/60 px-4 py-3 text-sm">
                              <div>
                                <div className="font-bold text-white">{t.name} <span className="text-xs text-[#DCEAF4]/60">#{t.number}</span></div>
                                <div className="text-xs text-[#DCEAF4]/70">{t.dep} → {t.arr ?? "—"} · {t.status} · Delay +{t.delay_min} min</div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-extrabold text-[#25AFA5]">{typeof t.fare === "number" ? `₹${t.fare}` : "—"}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ================= FLIGHT SEARCH ================= */}
              {section === "flights" && (
                <div className="space-y-5">
                  <form onSubmit={fetchFlights} className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                    <h2 className="text-lg font-bold text-white">Compare Flights</h2>
                    <p className="mt-1 text-xs text-[#DCEAF4]/65">
                      Shows fares on offer, not free seat counts.
                    </p>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input value={flightFrom} onChange={(e) => setFlightFrom(e.target.value.toUpperCase())} placeholder="DEL" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <input value={flightTo} onChange={(e) => setFlightTo(e.target.value.toUpperCase())} placeholder="PAT" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <input type="date" value={flightDate} onChange={(e) => setFlightDate(e.target.value)} className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <button type="submit" disabled={flightLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25AFA5] px-4 py-2 text-sm font-bold text-[#07111F]">
                        <Search className="h-4 w-4" /> {flightLoading ? "Searching..." : "Search"}
                      </button>
                    </div>
                  </form>

                  {flightRes && (
                    <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${/simulated/i.test(flightRes.source) ? "bg-[#F3AD51]/15 text-[#F3AD51]" : "bg-[#25AFA5]/20 text-[#25AFA5]"}`}>
                          {flightRes.source}
                        </span>
                        <select value={flightSort} onChange={(e) => setFlightSort(e.target.value as "dep" | "fare")} className="rounded-lg border border-white/15 bg-[#07111F] px-2.5 py-1 text-xs text-white">
                          <option value="fare">Sort: Lowest fare</option>
                          <option value="dep">Sort: Earliest departure</option>
                        </select>
                      </div>
                      {sortedFlights.length === 0 ? (
                        <p className="py-6 text-center text-sm text-[#DCEAF4]/65">
                          No matching flights found. Try DEL → PAT on 2026-12-20.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {sortedFlights.map((f, idx) => (
                            <div key={`${f.flight_number}-${f.dep}-${f.arr}-${f.fare_inr}-${idx}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#07111F]/60 px-4 py-3 text-sm">
                              <div>
                                <div className="font-bold text-white">{f.airline} <span className="text-xs text-[#DCEAF4]/60">{f.flight_number}</span></div>
                                <div className="text-xs text-[#DCEAF4]/70">{f.dep} → {f.arr} · {f.note}</div>
                              </div>
                              <div className="text-lg font-extrabold text-[#25AFA5]">₹{f.fare_inr.toLocaleString("en-IN")}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ================= ROUTE PLANNER ================= */}
              {section === "routes" && (
                <div className="space-y-5">
                  <form onSubmit={fetchRoutes} className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                    <h2 className="text-lg font-bold text-white">Safer Road Route Planner</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <input value={routeFrom} onChange={(e) => setRouteFrom(e.target.value)} placeholder="Origin city" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <input value={routeTo} onChange={(e) => setRouteTo(e.target.value)} placeholder="Destination city" className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <button type="submit" disabled={routeLoading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25AFA5] px-4 py-2 text-sm font-bold text-[#07111F]">
                        <Navigation className="h-4 w-4" /> {routeLoading ? "Planning..." : "Compare Routes"}
                      </button>
                    </div>
                    {routeError && <p className="mt-3 text-xs text-rose-400">{routeError}</p>}
                  </form>

                  <FogRouteMap facilities={mapFacilities} />

                  {routeRes.length > 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {routeRes.map((r) => (
                        <div key={r.id} className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5">
                          <div className="flex items-center justify-between">
                            <span className="rounded-full bg-[#25AFA5]/15 px-2.5 py-0.5 text-xs font-bold text-[#25AFA5]">
                              Rank #{r.rank ?? 1}
                            </span>
                            <span className="text-sm font-bold text-[#F3AD51]">Cost {r.total_cost}</span>
                          </div>
                          <h3 className="mt-2 font-bold text-white">{r.summary}</h3>
                          <p className="mt-1 text-xs text-[#DCEAF4]/75">{r.recommendation}</p>
                          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                            <div className="rounded-lg bg-white/[0.04] p-2">Time: {r.duration_minutes}m</div>
                            <div className="rounded-lg bg-white/[0.04] p-2">Traffic: {r.traffic_delay_minutes}m</div>
                            <div className="rounded-lg bg-white/[0.04] p-2">Fog: {r.max_fog_score.toFixed(2)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ================= WEATHER & FOG ================= */}
              {section === "weather" && (
                <div className="space-y-5">
                  <form onSubmit={fetchWeather} className="flex flex-wrap gap-3 rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5">
                    <input value={weatherQuery} onChange={(e) => setWeatherQuery(e.target.value)} placeholder="City or station (e.g. New Delhi, Patna, Lucknow)" className="flex-1 rounded-xl border border-white/15 bg-[#07111F] px-3.5 py-2 text-sm text-white" />
                    <button type="submit" disabled={weatherLoading} className="rounded-xl bg-[#25AFA5] px-5 py-2 text-sm font-bold text-[#07111F]">
                      {weatherLoading ? "Checking..." : "Check Live Fog Risk"}
                    </button>
                  </form>

                  <div className="grid gap-4 lg:grid-cols-12">
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6 lg:col-span-4">
                      <div className="mb-2 text-sm font-bold text-white">{liveFog?.place ?? "New Delhi"}</div>
                      <FogRiskGauge
                        score={liveFog?.score ?? 0.78}
                        classification={liveFog?.risk_level ?? "High Risk"}
                      />
                      <span className="mt-3 rounded-full bg-[#25AFA5]/15 px-3 py-1 text-[11px] font-semibold text-[#25AFA5]">
                        {liveFog?.source ?? "DEMO DATA"}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6 lg:col-span-8">
                      <h3 className="mb-4 text-sm font-bold text-white">Visibility Trend (Sample Curve)</h3>
                      <VisibilityChart data={DEMO_VISIBILITY} />
                      {liveFog?.reasons && (
                        <ul className="mt-4 space-y-1 text-xs text-[#DCEAF4]/80">
                          {liveFog.reasons.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ================= NEARBY FACILITIES ================= */}
              {section === "nearby" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                    <h2 className="text-lg font-bold text-white">Nearby Travel Essentials</h2>
                    <div className="mt-3 rounded-xl border border-[#F3AD51]/30 bg-[#F3AD51]/10 px-4 py-2.5 text-xs text-[#F3AD51]">
                      {nearbyNotice}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      <input value={nearbyPlace} onChange={(e) => setNearbyPlace(e.target.value)} className="flex-1 rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white" />
                      <select value={nearbyType} onChange={(e) => setNearbyType(e.target.value)} className="rounded-xl border border-white/15 bg-[#07111F] px-3 py-2 text-sm text-white">
                        <option value="all">All facilities</option>
                        <option value="toilets">Restrooms</option>
                        <option value="restaurant">Food</option>
                        <option value="pharmacy">Pharmacies</option>
                        <option value="waiting_room">Waiting rooms</option>
                        <option value="taxi">Taxi / transport</option>
                      </select>
                      <button type="button" onClick={() => void fetchNearby()} disabled={nearbyLoading} className="rounded-xl bg-[#25AFA5] px-5 py-2 text-sm font-bold text-[#07111F]">
                        {nearbyLoading ? "Loading..." : "Find Nearby"}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {nearbyRes.map((p, i) => (
                      <div key={`${p.name}-${i}`} className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-semibold text-white">{p.name}</div>
                          <span className="rounded-full bg-[#25AFA5]/15 px-2 py-0.5 text-[10px] font-bold capitalize text-[#25AFA5]">
                            {p.category.replace("_", " ")}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-[#DCEAF4]/70">{p.distance_m} m away</div>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-block text-xs font-semibold text-[#25AFA5] hover:underline"
                        >
                          Navigate on OpenStreetMap →
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= AI ASSISTANT ================= */}
              {section === "assistant" && (
                <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#25AFA5]/20 text-[#25AFA5]">
                        <Bot className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="text-base font-bold text-white">Ask Your Travel Copilot</h2>
                        <p className="text-xs text-[#DCEAF4]/60">Grounded in official indexed rules &amp; live weather tools</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {SUGGESTED_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void sendChatMessage(q)}
                        className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-[#DCEAF4] hover:border-[#25AFA5]/50 hover:text-white"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <div className="mt-4 max-h-[380px] space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-[#07111F]/60 p-4">
                    {messages.map((m, i) => (
                      <div
                        key={i}
                        className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            m.role === "user"
                              ? "bg-[#25AFA5] font-medium text-[#07111F]"
                              : "border border-white/10 bg-[#0E1C2F] text-[#DCEAF4]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.text}</p>
                          {m.citations && m.citations.length > 0 && (
                            <div className="mt-2.5 space-y-1 border-t border-white/10 pt-2 text-[11px] text-[#25AFA5]">
                              {m.citations.slice(0, 3).map((c, ci) => (
                                <div key={ci}>
                                  Source: {c.source_name} (verified {c.last_verified.slice(0, 10)})
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="text-xs text-[#25AFA5]">Copilot is analysing rules &amp; live data...</div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendChatMessage();
                    }}
                    className="mt-4 flex gap-2"
                  >
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask about delays, refunds, TDR deadlines..."
                      className="flex-1 rounded-xl border border-white/15 bg-[#07111F] px-4 py-2.5 text-sm text-white focus:border-[#25AFA5] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => notify("Voice input uses browser Web Speech API.")}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#DCEAF4] hover:text-white"
                      aria-label="Voice input"
                    >
                      <Mic className="h-4 w-4" />
                    </button>
                    <button
                      type="submit"
                      disabled={chatLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#25AFA5] px-5 py-2.5 text-sm font-bold text-[#07111F] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" /> Send
                    </button>
                  </form>
                </div>
              )}

              {/* ================= TRAVEL RULES ================= */}
              {section === "rules" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-lg font-bold text-white">Travel Rules &amp; Refund Centre</h2>
                      <span className="rounded-full bg-[#25AFA5]/15 px-3 py-1 text-xs font-semibold text-[#25AFA5]">
                        Last verified: {rulesLastVerified}
                      </span>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (rulesQuery.trim()) {
                          go("assistant");
                          void sendChatMessage(rulesQuery);
                        }
                      }}
                      className="mt-4 flex gap-2"
                    >
                      <input
                        value={rulesQuery}
                        onChange={(e) => setRulesQuery(e.target.value)}
                        placeholder="Ask anything about your travel rights..."
                        className="flex-1 rounded-xl border border-white/15 bg-[#07111F] px-4 py-2.5 text-sm text-white"
                      />
                      <button type="submit" className="rounded-xl bg-[#25AFA5] px-5 py-2.5 text-sm font-bold text-[#07111F]">
                        Ask AI
                      </button>
                    </form>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {RULES_CARDS.map((r) => (
                      <div key={r.title} className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-5">
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#25AFA5]">
                          {r.mode}
                        </span>
                        <h3 className="mt-3 text-base font-bold text-white">{r.title}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#DCEAF4]/80">{r.summary}</p>
                        <div className="mt-3 text-[11px] text-[#DCEAF4]/55">
                          Effective: {r.effective} · Source: {r.source}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= ALERTS ================= */}
              {section === "alerts" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">Alerts &amp; Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setAlerts((p) => p.map((a) => ({ ...a, read: true })))}
                      className="text-xs font-semibold text-[#25AFA5] hover:underline"
                    >
                      Mark all as read
                    </button>
                  </div>
                  <div className="space-y-3">
                    {alerts.map((a) => (
                      <div
                        key={a.id}
                        className={`rounded-2xl border p-4 ${
                          a.read
                            ? "border-white/10 bg-[#0E1C2F]/60"
                            : "border-[#F3AD51]/35 bg-[#0E1C2F]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{a.title}</span>
                          <span className="text-[11px] text-[#DCEAF4]/55">{a.time}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#DCEAF4]/75">{a.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ================= HELP / SETTINGS / PROFILE ================= */}
              {section === "help" && (
                <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white">Help &amp; Emergency Support</h2>
                  <p className="text-sm text-[#DCEAF4]/75">
                    Setu is not an emergency response service. For urgent assistance, call official helplines directly:
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <a href="tel:139" className="rounded-xl bg-[#25AFA5] px-5 py-2.5 text-sm font-bold text-[#07111F]">
                      Railway Helpline: 139
                    </a>
                    <a href="tel:112" className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white">
                      Emergency Helpline: 112
                    </a>
                  </div>
                </div>
              )}

              {section === "settings" && (
                <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white">Notification Preferences</h2>
                  {[
                    { key: "telegram" as const, label: "Telegram bot alerts" },
                    { key: "sns" as const, label: "AWS SNS email/SMS alerts" },
                    { key: "fog" as const, label: "Weather & fog disruption warnings" },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3 text-sm">
                      <span>{item.label}</span>
                      <input
                        type="checkbox"
                        checked={notifPrefs[item.key]}
                        onChange={(e) => setNotifPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                        className="h-4 w-4 accent-[#25AFA5]"
                      />
                    </label>
                  ))}
                </div>
              )}

              {section === "profile" && (
                <div className="rounded-2xl border border-white/10 bg-[#0E1C2F]/90 p-6 space-y-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#25AFA5] to-sky-500 text-2xl font-extrabold text-[#07111F]">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-white">{user.name}</h2>
                      <p className="text-xs text-[#DCEAF4]/70">{user.email}</p>
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#25AFA5]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#25AFA5]">
                        <ShieldCheck className="h-3 w-3" /> {user.provider === "aws-cognito" ? "AWS Cognito Verified" : "Guest / Demo Session"}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Floating AI Assistant Launcher */}
      {section !== "assistant" && (
        <button
          type="button"
          onClick={() => {
            setAssistantFabOpen(false);
            go("assistant");
          }}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#25AFA5] to-cyan-400 px-5 py-3 text-sm font-bold text-[#07111F] shadow-[0_12px_34px_rgba(37,175,165,0.45)] transition hover:-translate-y-1"
          aria-label="Open AI Travel Copilot"
        >
          <Sparkles className="h-4 w-4" />
          <span className="hidden sm:inline">Ask Copilot</span>
        </button>
      )}
      {assistantFabOpen && null}

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#25AFA5]/40 bg-[#0E1C2F] px-5 py-2.5 text-xs font-semibold text-white shadow-2xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
