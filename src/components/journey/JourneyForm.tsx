"use client";

import { useState, type FormEvent } from "react";
<<<<<<< HEAD
import { motion } from "framer-motion";
import { Bus, CalendarClock, MapPin, Plane, RotateCcw, Search, TrainFront } from "lucide-react";
=======
import { motion, useReducedMotion } from "framer-motion";
import { Bus, CalendarClock, MapPin, Plane, Sparkles, TrainFront } from "lucide-react";
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
import type { TransportMode } from "@/types/setu";
import { TRANSLATIONS, useLanguage } from "./i18n";
import { createDemoJourney, type JourneyWithShare } from "./types";

interface JourneyFormProps {
  onJourneyCreated: (journey: JourneyWithShare, usedFallback: boolean) => void;
  activeJourney?: JourneyWithShare | null;
}

function getDefaultDepartLocal(): string {
  const d = new Date();
  d.setHours(21, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

export function JourneyForm({ onJourneyCreated }: JourneyFormProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].form;
  const reduceMotion = useReducedMotion();

  const [mode, setMode] = useState<TransportMode>("train");
  const [number, setNumber] = useState("12302");
  const [from, setFrom] = useState("NDLS");
  const [to, setTo] = useState("PNBE");
  const [departTime, setDepartTime] = useState<string>(getDefaultDepartLocal);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackUsed, setFallbackUsed] = useState(false);

  const modes: Array<{ id: TransportMode; label: string; icon: typeof TrainFront }> = [
    { id: "train", label: t.modes.train, icon: TrainFront },
    { id: "flight", label: t.modes.flight, icon: Plane },
    { id: "bus", label: t.modes.bus, icon: Bus },
  ];

  function handleLoadSample() {
    setError(null);
    if (mode === "flight") {
      setNumber("AI-806");
      setFrom("DEL");
      setTo("LKO");
    } else if (mode === "bus") {
      setNumber("UPSRTC-104");
      setFrom("Delhi ISBT");
      setTo("Agra");
    } else {
      setNumber("12302");
      setFrom("NDLS");
      setTo("PNBE");
    }
    setDepartTime(getDefaultDepartLocal());
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedNum = number.trim();
    const trimmedFrom = from.trim();
    const trimmedTo = to.trim();

    if (!trimmedNum || !trimmedFrom || !trimmedTo || !departTime) {
      setError(t.validationRequired);
      return;
    }

    const departIso = new Date(departTime).toISOString();
    setSubmitting(true);
    setFallbackUsed(false);

    try {
      const res = await fetch("/api/journeys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          number: trimmedNum,
          from: trimmedFrom,
          to: trimmedTo,
          depart_time: departIso,
        }),
      });

      if (!res.ok) {
        if (res.status === 404 || res.status >= 500) {
          throw new Error(`HTTP_${res.status}`);
        }
        const errBody = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errBody.error || `Request failed (${res.status})`);
        setSubmitting(false);
        return;
      }

      const data = (await res.json()) as JourneyWithShare;
      const normalized: JourneyWithShare = {
        ...data,
        mode: data.mode || mode,
        number: data.number || trimmedNum,
        from: data.from || trimmedFrom,
        to: data.to || trimmedTo,
        depart_time: data.depart_time || departIso,
        shareToken: data.shareToken || data.share_token || `share-${data.id.slice(0, 8)}`,
      };

      onJourneyCreated(normalized, false);
    } catch {
      const demo = createDemoJourney({
        id: `demo-${Date.now()}`,
        shareToken: `demo-${mode}-${trimmedNum.toLowerCase().replace(/[^a-z0-9]/g, "") || "trip"}`,
        mode,
        number: trimmedNum,
        from: trimmedFrom,
        to: trimmedTo,
        depart_time: departIso,
      });
      setFallbackUsed(true);
      onJourneyCreated(demo, true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.section
      aria-labelledby="journey-form-heading"
<<<<<<< HEAD
      className="w-full overflow-hidden rounded-lg border-2 border-navy/15 bg-white shadow-sm"
    >
      {/* Top accent strip & header */}
      <div className="border-b border-slate-200 bg-paper/70 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="journey-form-heading"
              className="font-display text-lg font-bold tracking-tight text-navy sm:text-xl"
            >
              {t.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Transport Mode Selector */}
            <div
              role="radiogroup"
              aria-label={t.modeLabel}
              className="inline-flex items-center rounded-md border border-slate-300 bg-white p-0.5"
            >
              {modes.map((m) => {
                const Icon = m.icon;
                const selected = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setMode(m.id)}
                    className={`relative inline-flex h-9 items-center gap-1.5 rounded px-3.5 text-xs font-semibold transition-colors sm:text-sm ${
                      selected
                        ? "bg-navy text-white"
                        : "text-slate-600 hover:bg-paper hover:text-navy"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-teal hover:text-teal-dark"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.loadSample}</span>
            </button>
          </div>
=======
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full rounded-3xl border border-[#D9E1E8] bg-white p-5 shadow-sm backdrop-blur-sm sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="journey-form-heading" className="text-lg font-bold text-slate-900">
            {t.title}
          </h2>
          <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Transport Mode Selector */}
          <div
            role="radiogroup"
            aria-label={t.modeLabel}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/80 p-1"
          >
            {modes.map((m) => {
              const Icon = m.icon;
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setMode(m.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:text-sm ${
                    selected
                      ? "bg-white text-[#2E4D60] shadow-sm ring-1 ring-[#D9E1E8]"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D9E1E8] bg-[#E7EFF4] px-3.5 py-1.5 text-xs font-semibold text-[#2E4D60] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#DDE8EF] active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t.loadSample}
          </button>
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
        </div>
      </div>

      {/* Form body */}
      <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {/* Journey Number */}
          <div className="lg:col-span-3">
            <label
              htmlFor="journey-number"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              {t.numberLabel}
            </label>
            <input
              id="journey-number"
              type="text"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder={t.numberPlaceholders[mode]}
              required
              className="mt-1.5 h-11 w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-navy placeholder:text-slate-400 transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          {/* Origin */}
          <div className="lg:col-span-2">
            <label
              htmlFor="journey-from"
              className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>{t.fromLabel}</span>
            </label>
            <input
              id="journey-from"
              type="text"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              placeholder={t.fromPlaceholder}
              required
              className="mt-1.5 h-11 w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-navy placeholder:text-slate-400 transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          {/* Destination */}
          <div className="lg:col-span-2">
            <label
              htmlFor="journey-to"
              className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              <MapPin className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
              <span>{t.toLabel}</span>
            </label>
            <input
              id="journey-to"
              type="text"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder={t.toPlaceholder}
              required
              className="mt-1.5 h-11 w-full rounded-md border border-slate-300 bg-white px-3.5 text-sm text-navy placeholder:text-slate-400 transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          {/* Departure Time */}
          <div className="lg:col-span-3">
            <label
              htmlFor="journey-depart"
              className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>{t.departLabel}</span>
            </label>
            <input
              id="journey-depart"
              type="datetime-local"
              value={departTime}
              onChange={(e) => setDepartTime(e.target.value)}
              required
              className="mt-1.5 h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-navy transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20"
            />
          </div>

          {/* Submit CTA */}
          <div className="flex items-end sm:col-span-2 lg:col-span-2">
            <motion.button
              type="submit"
              disabled={submitting}
<<<<<<< HEAD
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.985 }}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-teal px-4 text-sm font-semibold text-white transition-colors hover:bg-teal-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60"
=======
              className="flex min-h-[44px] w-full items-center justify-center rounded-2xl bg-[#3A6B88] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2C536B] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{submitting ? t.submitting : t.submit}</span>
            </motion.button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {fallbackUsed && (
          <div className="rounded-md border border-ochre-border bg-ochre-soft px-4 py-2.5 text-xs text-[#6B4A12]">
            {t.simulatedNotice}
          </div>
        )}
      </form>
    </motion.section>
  );
}
