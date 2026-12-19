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
    <div className="space-y-8 py-4">
      <section className="rounded-lg border border-navy-dark bg-navy px-6 py-12 text-white sm:px-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-200">
            <CloudFog className="h-3.5 w-3.5 text-[#8FD0CC]" /> Winter Fog Travel Portal for India
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Delayed in dense fog? Know what to do next — and by when.
          </h1>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            One institutional portal combining live fog risk, official refund deadlines, train &amp; flight alternatives, safer routes, nearby restrooms, and a live family share link.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-semibold text-navy transition hover:bg-paper"
            >
              Sign up free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Log in
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium text-[#B8DFDC] underline-offset-4 hover:text-white hover:underline"
            >
              Open Travel Portal →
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
              className="rounded-lg border border-slate-300/80 bg-white p-5"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-teal/30 bg-teal-light text-teal-dark">
                <Icon className="h-4 w-4" />
              </span>
              <h2 className="mt-3.5 font-display text-base font-bold text-navy">{f.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="rounded-lg border border-ochre-border bg-ochre-soft px-6 py-4 text-center text-sm text-[#5C3F0E]">
        <strong>Safety note:</strong> Setu is not an emergency service. For emergencies call{" "}
        <strong>112</strong>; for railway assistance call <strong>139</strong>. Simulated train/flight datasets are always explicitly labelled.
      </section>
    </div>
  );
}
