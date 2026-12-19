import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CloudFog,
  FileCheck2,
  MapPin,
  ShieldCheck,
  TrainFront,
} from "lucide-react";

const FEATURES = [
  {
    icon: CloudFog,
    title: "Live Fog Risk & Outlook",
    desc: "Real-time Open-Meteo visibility, dew-point spread, and wind speed scored 0–1 with plain-language reasons.",
  },
  {
    icon: FileCheck2,
    title: "Cited Official Rules (RAG)",
    desc: "Answers grounded in official Indian Railways (Apr 2026) and DGCA (Mar 2026) refund PDFs with verification dates.",
  },
  {
    icon: TrainFront,
    title: "Alternatives & Safer Routes",
    desc: "Compare train/flight options and fog-scored road corridors before cancelling a confirmed ticket.",
  },
  {
    icon: MapPin,
    title: "Nearby Essentials",
    desc: "Find restrooms, waiting rooms, pharmacies, food, and taxis around the station via OpenStreetMap.",
  },
  {
    icon: BellRing,
    title: "Delta Alerts & Family Share",
    desc: "Read-only expiring live link for family, plus Telegram and AWS SNS alerts only when risk or delay changes.",
  },
  {
    icon: ShieldCheck,
    title: "Built with AWS",
    desc: "Ready for AWS Amplify hosting, Cognito sign-in, SNS alerts, Qdrant on AWS cloud, and EventBridge 30-min checks.",
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-12 py-4">
      <section className="overflow-hidden rounded-[2rem] border border-sky-100 bg-gradient-to-br from-slate-900 via-sky-950 to-indigo-950 px-6 py-14 text-white shadow-xl sm:px-12">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-sky-200 ring-1 ring-white/20">
            <CloudFog className="h-3.5 w-3.5" /> Winter Fog Journey Copilot for India
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Delayed in dense fog? Know what to do next — and by when.
          </h1>
          <p className="mt-4 text-base text-sky-100/90 sm:text-lg">
            One calm screen combining live fog risk, official refund deadlines, train &amp; flight alternatives, safer routes, nearby restrooms, and a live family share link.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-sky-50"
            >
              Sign up free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Log in
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-sky-200 underline-offset-4 hover:text-white hover:underline"
            >
              Open Copilot Dashboard →
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => {
          const Icon = f.icon;
          return (
            <div
              key={f.title}
              className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 ring-1 ring-sky-100">
                <Icon className="h-5 w-5" />
              </span>
              <h2 className="mt-4 text-base font-bold text-slate-900">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-3xl border border-amber-200 bg-amber-50/70 px-6 py-5 text-center text-sm text-amber-900">
        <strong>Safety note:</strong> Setu is not an emergency service. For emergencies call{" "}
        <strong>112</strong>; for railway assistance call <strong>139</strong>. Simulated train/flight datasets are always explicitly labelled.
      </section>
    </div>
  );
}
