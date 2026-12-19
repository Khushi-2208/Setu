"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, MessageSquarePlus, Send } from "lucide-react";
import type { CrowdReportCategory, CrowdReportItem } from "./types";

const CATEGORIES: Array<{ value: CrowdReportCategory; label: string }> = [
  { value: "fog", label: "Dense Fog" },
  { value: "crowding", label: "Crowding" },
  { value: "closure", label: "Road / Gate Closure" },
  { value: "delay", label: "Slowdown / Delay" },
  { value: "other", label: "Other" },
];

interface CrowdReportFormProps {
  defaultLocation?: string;
  onReportSubmitted?: (report: CrowdReportItem) => void;
}

export function CrowdReportForm({
  defaultLocation = "New Delhi",
  onReportSubmitted,
}: CrowdReportFormProps) {
  const [station, setStation] = useState(defaultLocation);
  const [category, setCategory] = useState<CrowdReportCategory>("fog");
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    message: string;
    isFallback: boolean;
  } | null>(null);
  const [recentReports, setRecentReports] = useState<CrowdReportItem[]>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanStation = station.trim();
    const cleanText = text.trim();

    if (!cleanStation) {
      setError("Please enter a station, highway stretch, or location.");
      return;
    }
    if (cleanText.length < 3) {
      setError("Please add a brief note (at least 3 characters).");
      return;
    }

    setError(null);
    setFeedback(null);
    setSubmitting(true);

    const prefixedText = `[${category.toUpperCase()}] ${cleanText}`;

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          station: cleanStation,
          text: prefixedText,
          category,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const saved = (await res.json()) as {
        id?: string;
        station?: string;
        text?: string;
        created_at?: string;
        votes?: number;
      };

      const item: CrowdReportItem = {
        id: saved.id || crypto.randomUUID(),
        station: saved.station || cleanStation,
        text: saved.text || prefixedText,
        category,
        created_at: saved.created_at || new Date().toISOString(),
        votes: saved.votes ?? 0,
      };

      setRecentReports((prev) => [item, ...prev].slice(0, 3));
      onReportSubmitted?.(item);
      setText("");
      setFeedback({
        message: "Thank you — your report has been submitted to help fellow travellers.",
        isFallback: false,
      });
    } catch {
      const localItem: CrowdReportItem = {
        id: `local-${Date.now()}`,
        station: cleanStation,
        text: prefixedText,
        category,
        created_at: new Date().toISOString(),
        votes: 0,
        isLocalFallback: true,
      };
      setRecentReports((prev) => [localItem, ...prev].slice(0, 3));
      setText("");
      setFeedback({
        message:
          "Report API is offline — saved locally in this view only (SIMULATED preview).",
        isFallback: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-[#D9E2E8] bg-white p-5 shadow-sm">
      <div className="mb-3">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-[#23303D]">
          <MessageSquarePlus className="h-4 w-4 text-[#3B6E8C]" aria-hidden="true" />
          Share a Crowd or Fog Report
        </h2>
        <p className="mt-0.5 text-xs text-[#5B6B79]">
          Quickly flag dense fog, crowding, or road closures so route rankings reflect live
          conditions.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="report-station"
              className="mb-1 block text-xs font-semibold text-[#355568]"
            >
              Station / Location
            </label>
            <input
              id="report-station"
              type="text"
              value={station}
              onChange={(e) => setStation(e.target.value)}
              placeholder="e.g., Yamuna Expressway KM 60"
              className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3 py-2 text-sm text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
            />
          </div>

          <div>
            <label
              htmlFor="report-category"
              className="mb-1 block text-xs font-semibold text-[#355568]"
            >
              Category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CrowdReportCategory)}
              className="w-full rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3 py-2 text-sm text-[#23303D] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="report-text"
            className="mb-1 block text-xs font-semibold text-[#355568]"
          >
            What are you seeing?
          </label>
          <textarea
            id="report-text"
            rows={2}
            maxLength={480}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g., Visibility under 100 m near Jewar toll; slow traffic both lanes."
            className="w-full resize-none rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/60 px-3 py-2 text-sm text-[#23303D] placeholder:text-[#8A99A6] focus:border-[#3B6E8C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#3B6E8C]/20"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#5B6B79]">
            <span>Avoid sharing personal phone numbers or private info.</span>
            <span>{text.length}/480</span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-[#E8C5BC] bg-[#F9EAE6] px-3 py-2 text-xs text-[#84382A]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
              feedback.isFallback
                ? "border-[#E6D1A8] bg-[#FBF3E4] text-[#7A5216]"
                : "border-[#C6DFD2] bg-[#E6F2EC] text-[#265942]"
            }`}
          >
            {feedback.isFallback ? (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3B6E8C] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#2E5871] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {submitting ? "Submitting…" : "Submit Report"}
          </button>
        </div>
      </form>

      {recentReports.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-[#E6EEF2] pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#5B6B79]">
            Submitted this session
          </h3>
          {recentReports.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#D9E2E8] bg-[#F4F6F8]/70 px-3 py-2 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#23303D]">{item.station}</span>
                {item.isLocalFallback && (
                  <span className="rounded bg-[#FBF3E4] px-1.5 py-0.5 text-[10px] font-semibold text-[#7A5216]">
                    LOCAL
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[#5B6B79]">{item.text}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
