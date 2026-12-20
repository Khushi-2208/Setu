"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
<<<<<<< HEAD
import { motion } from "framer-motion";
=======
import { motion, useReducedMotion } from "framer-motion";
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
import {
  CheckCircle2,
  Clock,
  CloudFog,
  ExternalLink,
  FileText,
  Headset,
  Send,
  User,
} from "lucide-react";
import type { RecommendationAction, RuleCitation } from "@/types/setu";
import { TRANSLATIONS, useLanguage, type Language } from "@/components/journey/i18n";
import type {
  JourneyWithShare,
  NormalizedAdvice,
  StructuredChatPayload,
} from "@/components/journey/types";

interface CopilotChatProps {
  activeJourney: JourneyWithShare | null;
  activeAdvice: NormalizedAdvice | null;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  structured?: StructuredChatPayload;
  timestamp: string;
}

const ACTION_BADGE_CLASS: Record<RecommendationAction, string> = {
<<<<<<< HEAD
  wait: "bg-ochre text-navy",
  rebook: "bg-navy text-white",
  cancel: "bg-red-700 text-white",
  switch: "bg-teal text-white",
=======
  wait: "bg-[#F6EFE2] text-[#7A5B20] border border-[#E3D3B6]",
  rebook: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
  cancel: "bg-[#F5E8E5] text-[#8C3F35] border border-[#E3C6C1]",
  switch: "bg-[#E7EFF5] text-[#335670] border border-[#C8D8E5]",
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
};

function parseStructuredSectionsFromText(text: string): Partial<StructuredChatPayload> {
  const result: Partial<StructuredChatPayload> = {};
  const trimmed = text.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (typeof parsed.situation === "string") result.situation = parsed.situation;
      if (typeof parsed.fogOutlook === "string") result.fogOutlook = parsed.fogOutlook;
      if (typeof parsed.outlook === "string" && !result.fogOutlook) result.fogOutlook = parsed.outlook;
      if (typeof parsed.action === "string") {
        const lower = parsed.action.toLowerCase() as RecommendationAction;
        if (["wait", "rebook", "cancel", "switch"].includes(lower)) {
          result.action = lower;
        }
      }
      if (typeof parsed.deadline === "string") result.deadline = parsed.deadline;
      if (Array.isArray(parsed.checklist)) result.checklist = parsed.checklist.map(String);
      if (typeof parsed.reply === "string") result.reply = parsed.reply;
      return result;
    } catch {
      // Fall through to heading regex parsing
    }
  }

  const extractLine = (pattern: RegExp): string | undefined => {
    const match = trimmed.match(pattern);
    return match?.[1]?.trim();
  };

  const situation = extractLine(/(?:^|\n)\s*(?:\*\*)?Situation(?:\*\*)?\s*:\s*(.+)/i);
  const fogOutlook = extractLine(
    /(?:^|\n)\s*(?:\*\*)?(?:Fog\s*Outlook|Outlook)(?:\*\*)?\s*:\s*(.+)/i
  );
  const actionRaw = extractLine(
    /(?:^|\n)\s*(?:\*\*)?(?:Recommended\s*)?Action(?:\*\*)?\s*:\s*(WAIT|REBOOK|CANCEL|SWITCH)\b/i
  );
  const deadline = extractLine(/(?:^|\n)\s*(?:\*\*)?Deadline(?:\*\*)?\s*:\s*(.+)/i);

  if (situation) result.situation = situation;
  if (fogOutlook) result.fogOutlook = fogOutlook;
  if (actionRaw) {
    result.action = actionRaw.toLowerCase() as RecommendationAction;
  }
  if (deadline) result.deadline = deadline;

  const checklistBlock = trimmed.match(
    /(?:^|\n)\s*(?:\*\*)?Checklist(?:\*\*)?\s*:\s*\n((?:\s*[-*•\d.]+\s+.+(?:\n|$))+)/i
  );
  if (checklistBlock?.[1]) {
    result.checklist = checklistBlock[1]
      .split("\n")
      .map((line) => line.replace(/^\s*[-*•\d.]+\s+/, "").trim())
      .filter(Boolean);
  }

  return result;
}

function normalizeChatResponse(raw: Record<string, unknown>): StructuredChatPayload {
  const rawReply = typeof raw.reply === "string" ? raw.reply : "";
  const parsedFromReply = parseStructuredSectionsFromText(rawReply);

  const rawAction =
    typeof raw.action === "string"
      ? (raw.action.toLowerCase() as RecommendationAction)
      : parsedFromReply.action;

  const validAction =
    rawAction && ["wait", "rebook", "cancel", "switch"].includes(rawAction)
      ? rawAction
      : undefined;

  const rawFog = (raw.fogRisk ?? raw.fog_risk) as { score?: number; place?: string } | undefined;
  const fogOutlook =
    (typeof raw.fogOutlook === "string" ? raw.fogOutlook : undefined) ??
    (typeof raw.outlook === "string" ? raw.outlook : undefined) ??
    parsedFromReply.fogOutlook;

  const checklist = Array.isArray(raw.checklist)
    ? raw.checklist.map(String)
    : parsedFromReply.checklist;

  const citations = Array.isArray(raw.citations) ? (raw.citations as RuleCitation[]) : [];

  return {
    reply: parsedFromReply.reply ?? rawReply,
    situation:
      (typeof raw.situation === "string" ? raw.situation : undefined) ?? parsedFromReply.situation,
    fogOutlook,
    fogRiskScore: typeof rawFog?.score === "number" ? rawFog.score : undefined,
    action: validAction,
    deadline:
      (typeof raw.deadline === "string" ? raw.deadline : undefined) ?? parsedFromReply.deadline,
    checklist,
    citations,
    lastVerified:
      (typeof raw.lastVerified === "string" ? raw.lastVerified : undefined) ??
      (typeof raw.last_verified === "string" ? raw.last_verified : undefined),
    isSimulated: typeof raw.is_simulated === "boolean" ? raw.is_simulated : undefined,
  };
}

function buildSimulatedReply(
  question: string,
  lang: Language,
  advice: NormalizedAdvice | null
): StructuredChatPayload {
  const q = question.toLowerCase();
  const isRefundQuery = q.includes("refund") || q.includes("tdr") || q.includes("रिफंड");
  const isFogQuery = q.includes("fog") || q.includes("clear") || q.includes("कोहरा");

  if (lang === "hi") {
    return {
      reply: isRefundQuery
        ? "सिम्युलेटेड कोपायलट सारांश: यदि ट्रेन 3 घंटे से अधिक देरी से चल रही है और आप यात्रा नहीं करना चाहते, तो वास्तविक प्रस्थान से पहले IRCTC पर TDR फाइल करना आवश्यक है।"
        : isFogQuery
          ? "सिम्युलेटेड कोपायलट सारांश: घना कोहरा रात भर रहने की संभावना है; दृश्यता सूर्योदय के बाद धीरे-धीरे सुधरने की उम्मीद है।"
          : "सिम्युलेटेड कोपायलट सारांश: आपकी सक्रिय यात्रा और कोहरे के जोखिम के आधार पर नीचे स्पष्ट स्थिति, कार्रवाई और समय-सीमा दी गई है।",
      situation:
        advice?.situation ??
        "ट्रेन 12302 (NDLS → PNBE) कोहरे के कारण लगभग 6 घंटे देरी से चल रही है (सिम्युलेटेड)।",
      fogOutlook:
        advice?.outlook ?? "दृश्यता < 200 मीटर, उच्च कोहरा जोखिम (0.86 / 1.00) आधी रात के बाद तक।",
      fogRiskScore: advice?.fog_risk.score ?? 0.86,
      action: advice?.action ?? "wait",
      deadline:
        advice?.deadline ??
        "यात्रा न करने पर ट्रेन के वास्तविक प्रस्थान से पहले IRCTC पर TDR फाइल करें।",
      checklist: advice?.checklist ?? [
        "NTES ऐप पर लाइव स्थिति देखें।",
        "रद्द करने से पहले सुबह की ट्रेन या फ्लाइट विकल्प की तुलना करें।",
      ],
      citations: advice?.citations ?? [],
      lastVerified: advice?.lastVerified ?? "Pending RAG ingest",
      isSimulated: true,
    };
  }

  return {
    reply: isRefundQuery
      ? "Simulated Copilot Summary: For trains delayed over 3 hours where you choose not to travel, IRCTC requires filing TDR online before actual departure. Always confirm on the official IRCTC/DGCA portal."
      : isFogQuery
        ? "Simulated Copilot Summary: Dense fog conditions (visibility under 200 m) typically persist past midnight across the North India corridor and improve gradually after sunrise."
        : "Simulated Copilot Summary: Based on the active fog risk and delay window, review the recommended action and cutoff deadline below before cancelling.",
    situation:
      advice?.situation ??
      "Train 12302 (NDLS → PNBE) is currently simulated ~360 minutes late due to dense corridor fog.",
    fogOutlook:
      advice?.outlook ?? "High fog risk (0.86 / 1.00) with < 200 m visibility overnight.",
    fogRiskScore: advice?.fog_risk.score ?? 0.86,
    action: advice?.action ?? "wait",
    deadline:
      advice?.deadline ??
      "File TDR before actual train departure from boarding station if you decide not to travel.",
    checklist: advice?.checklist ?? [
      "Check live running status on NTES before heading to the platform.",
      "Compare morning train or daytime flight alternatives before cancelling.",
    ],
    citations: advice?.citations ?? [],
    lastVerified: advice?.lastVerified ?? "Pending RAG ingest",
    isSimulated: true,
  };
}

export function CopilotChat({ activeJourney, activeAdvice }: CopilotChatProps) {
  const [lang] = useLanguage();
  const t = TRANSLATIONS[lang].chat;
  const tAdvice = TRANSLATIONS[lang].advice;
  const reduceMotion = useReducedMotion();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          journeyId: activeJourney?.id,
          journey_id: activeJourney?.id,
          language: lang,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP_${res.status}`);
      }

      const data = (await res.json()) as Record<string, unknown>;
      const structured = normalizeChatResponse(data);

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: structured.reply,
        structured,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const fallback = buildSimulatedReply(trimmed, lang, activeAdvice);
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: fallback.reply,
        structured: fallback,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage(input);
  }

  return (
    <motion.section
      aria-labelledby="copilot-chat-heading"
<<<<<<< HEAD
      className="flex w-full flex-col overflow-hidden rounded-lg border border-slate-300/80 bg-white"
    >
      {/* Helpdesk Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-navy px-5 py-3.5 text-white sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white/10 text-white ring-1 ring-white/20">
            <Headset className="h-4 w-4" aria-hidden="true" />
=======
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex w-full flex-col overflow-hidden rounded-3xl border border-[#D9E1E8] bg-white shadow-sm backdrop-blur-sm"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9E1E8] bg-gradient-to-r from-[#F7FAFC] via-white to-[#EDF3F6] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E7EFF4] text-[#2E4D60] ring-1 ring-[#D9E1E8]">
            <Bot className="h-5 w-5" aria-hidden="true" />
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
          </span>
          <div>
            <h2
              id="copilot-chat-heading"
              className="font-display text-sm font-bold tracking-tight sm:text-base"
            >
              {t.title}
            </h2>
            <p className="text-xs text-slate-300">{t.subtitle}</p>
          </div>
        </div>

        <span
          className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
            activeJourney
              ? "border-[#8FD0CC]/40 bg-teal/30 text-[#D8F2F0]"
              : "border-white/20 bg-white/10 text-slate-200"
          }`}
        >
          {activeJourney
            ? `${t.activeJourneyTag}: ${activeJourney.number}`
            : t.noJourneyTag}
        </span>
      </div>

      {/* Common Inquiries */}
      <div className="border-b border-slate-200 bg-paper/70 px-5 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t.startersLabel}
          </span>
          {t.starters.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => sendMessage(prompt)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1 text-left text-xs font-medium text-navy transition-colors hover:border-teal hover:bg-teal-light/50 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Transcript */}
      <div
        ref={scrollContainerRef}
        className="max-h-[480px] min-h-[240px] space-y-4 overflow-y-auto px-5 py-5 sm:px-6"
      >
        {/* Welcome message */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex items-start gap-3"
        >
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-paper text-navy">
            <Headset className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="max-w-3xl rounded-md border border-slate-200 bg-paper/60 px-4 py-3 text-sm leading-relaxed text-slate-800">
            {t.welcomeMessage}
          </div>
        </motion.div>

        {messages.map((msg) => {
          if (msg.role === "user") {
            return (
<<<<<<< HEAD
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="flex items-start justify-end gap-3"
              >
                <div className="max-w-2xl rounded-md bg-navy px-4 py-2.5 text-sm leading-relaxed text-white">
=======
              <div key={msg.id} className="setu-pop-in flex items-start justify-end gap-3">
                <div className="max-w-2xl rounded-3xl rounded-tr-md bg-[#3A6B88] px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm">
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
                  {msg.text}
                </div>
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-200 text-navy">
                  <User className="h-4 w-4" aria-hidden="true" />
                </span>
              </motion.div>
            );
          }

          const s = msg.structured;
          const hasStructured = Boolean(
            s &&
              (s.situation ||
                s.fogOutlook ||
                s.action ||
                s.deadline ||
                (s.checklist && s.checklist.length > 0))
          );

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex items-start gap-3"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-paper text-navy">
                <Headset className="h-4 w-4" aria-hidden="true" />
              </span>

              <div className="flex-1 space-y-3 rounded-md border border-slate-200 bg-paper/40 p-4 text-sm text-slate-800 sm:p-5">
                {s?.isSimulated && (
                  <span className="inline-block rounded border border-ochre-border bg-ochre-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7A5416]">
                    {t.simulatedReplyNotice}
                  </span>
                )}

                {msg.text && <p className="leading-relaxed text-slate-800">{msg.text}</p>}

                {hasStructured && s && (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {s.action && (
                      <div className="rounded-md border border-slate-200 bg-white p-3 md:col-span-2 lg:col-span-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            {t.structuredLabels.action}
                          </span>
                          <span
                            className={`rounded px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                              ACTION_BADGE_CLASS[s.action]
                            }`}
                          >
                            {tAdvice.actions[s.action].label}
                          </span>
                        </div>
                      </div>
                    )}

                    {s.situation && (
                      <div className="rounded-md border border-slate-200 bg-white p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          {t.structuredLabels.situation}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                          {s.situation}
                        </p>
                      </div>
                    )}

                    {(s.fogOutlook || typeof s.fogRiskScore === "number") && (
                      <div className="rounded-md border border-slate-200 bg-white p-3">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          <CloudFog className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                          <span>{t.structuredLabels.fogOutlook}</span>
                          {typeof s.fogRiskScore === "number" && (
                            <span className="ml-auto font-bold text-navy">
                              {Math.round(s.fogRiskScore * 100)}%
                            </span>
                          )}
                        </p>
                        {s.fogOutlook && (
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                            {s.fogOutlook}
                          </p>
                        )}
                      </div>
                    )}

                    {s.deadline && (
                      <div className="rounded-md border border-ochre-border bg-ochre-soft p-3">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#6B4A12]">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.structuredLabels.deadline}</span>
                        </p>
                        <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#4F360B]">
                          {s.deadline}
                        </p>
                      </div>
                    )}

                    {s.checklist && s.checklist.length > 0 && (
                      <div className="rounded-md border border-slate-200 bg-white p-3 md:col-span-2 lg:col-span-3">
                        <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal" aria-hidden="true" />
                          <span>{t.structuredLabels.checklist}</span>
                        </p>
                        <ul className="mt-2 grid list-disc gap-1.5 pl-4 text-xs leading-relaxed text-slate-700 sm:grid-cols-2">
                          {s.checklist.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {s && s.citations.length > 0 && (
                  <div className="rounded-md border border-slate-200 bg-white p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        <FileText className="h-3.5 w-3.5 text-navy" aria-hidden="true" />
                        <span>{t.structuredLabels.citations}</span>
                      </span>
                      {s.lastVerified && (
                        <span className="text-[11px] text-slate-500">{s.lastVerified}</span>
                      )}
                    </div>
                    <ul className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                      {s.citations.map((c, idx) => (
                        <li
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-paper/50 px-3 py-2"
                        >
                          <span className="font-medium text-navy">{c.source_name}</span>
                          {c.url && (
                            <a
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                            >
                              <span>Official</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Headset className="h-4 w-4 animate-pulse text-teal" aria-hidden="true" />
            <span>{t.sending}</span>
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2.5 border-t border-slate-200 bg-paper/50 p-4 sm:px-6"
      >
        <label htmlFor="copilot-chat-input" className="sr-only">
          {t.placeholder}
        </label>
        <input
          id="copilot-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.placeholder}
          disabled={sending}
          className="h-11 flex-1 rounded-md border border-slate-300 bg-white px-4 text-sm text-navy placeholder:text-slate-400 transition-colors focus:border-teal focus:outline-none focus:ring-2 focus:ring-teal/20 disabled:opacity-60"
        />
        <motion.button
          type="submit"
          disabled={sending || !input.trim()}
<<<<<<< HEAD
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.985 }}
          className="inline-flex h-11 items-center gap-1.5 rounded-md bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-light focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-not-allowed disabled:opacity-50"
=======
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#3A6B88] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2C536B] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
>>>>>>> 192786157eef2382be2c9d3a86d3863a9a1cafe7
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.send}</span>
        </motion.button>
      </form>
    </motion.section>
  );
}
