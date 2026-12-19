import type { RecommendationAction, TransportMode } from "@/types/setu";

export interface DeterministicDeadlineInput {
  mode: TransportMode;
  scheduledDepartureIso: string;
  delayMinutes?: number;
  fogScore?: number;
  origin?: string;
  language?: "en" | "hi";
  nowMs?: number;
}

export interface DeterministicDeadlineResult {
  action: RecommendationAction;
  deadline: string;
  windowLabel: string;
  checklist: string[];
  cancellationWindowNote: string;
}

export function formatIstDateTime(isoOrMs: string | number): string {
  const date = typeof isoOrMs === "number" ? new Date(isoOrMs) : new Date(isoOrMs);
  if (Number.isNaN(date.getTime())) {
    return String(isoOrMs);
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date) + " IST";
}

/**
 * Deterministic TDR and voluntary cancellation window calculator.
 * Deadlines are always computed in TypeScript code — never guessed by the LLM.
 */
export function calculateTdrDeadline(
  scheduledDepartureIso: string,
  delayMinutes = 0,
  origin?: string,
  language: "en" | "hi" = "en"
): string {
  const schedMs = Date.parse(scheduledDepartureIso);
  const schedLabel = Number.isNaN(schedMs)
    ? scheduledDepartureIso
    : formatIstDateTime(schedMs);
  const placeSuffix = origin ? ` from ${origin}` : "";

  if (delayMinutes > 180) {
    const estActualLabel = !Number.isNaN(schedMs)
      ? formatIstDateTime(schedMs + delayMinutes * 60 * 1000)
      : "actual train departure";

    if (language === "hi") {
      return `यदि आप यात्रा नहीं करना चाहते, तो ट्रेन के वास्तविक प्रस्थान${origin ? ` (${origin})` : ""} से पहले (अनुमानित: ${estActualLabel}; निर्धारित: ${schedLabel}) IRCTC पर ऑनलाइन TDR फाइल करें — NTES/IRCTC पर वास्तविक प्रस्थान समय की पुष्टि करें।`;
    }

    return `File TDR online BEFORE actual train departure${placeSuffix} (estimated ~${estActualLabel}; scheduled: ${schedLabel}) if not travelling — confirm actual departure on IRCTC/NTES.`;
  }

  if (language === "hi") {
    return `यदि ट्रेन 3 घंटे से अधिक लेट होती है और आप यात्रा नहीं करते, तो वास्तविक प्रस्थान से पहले TDR फाइल करें (निर्धारित: ${schedLabel}) — IRCTC/NTES पर नियम जांचें।`;
  }

  return `File TDR before actual departure if train runs >3h late (scheduled: ${schedLabel}) — confirm cancellation cutoffs on IRCTC/NTES.`;
}

function computeTrainCancellationWindow(scheduledMs: number, nowMs: number): {
  hoursBefore: number;
  label: string;
  cutoff72h: string;
  cutoff24h: string;
  cutoff8h: string;
} {
  const hoursBefore = (scheduledMs - nowMs) / (60 * 60 * 1000);
  const cutoff72h = formatIstDateTime(scheduledMs - 72 * 3600 * 1000);
  const cutoff24h = formatIstDateTime(scheduledMs - 24 * 3600 * 1000);
  const cutoff8h = formatIstDateTime(scheduledMs - 8 * 3600 * 1000);

  let label = ">72h window (lowest voluntary cancellation slab)";
  if (hoursBefore < 8) {
    label = "<8h window (no voluntary cancellation refund; check >3h late TDR if delayed)";
  } else if (hoursBefore < 24) {
    label = "24h–8h window (higher voluntary cancellation deduction; confirm on IRCTC)";
  } else if (hoursBefore < 72) {
    label = "72h–24h window (moderate voluntary cancellation deduction; confirm on IRCTC)";
  }

  return { hoursBefore, label, cutoff72h, cutoff24h, cutoff8h };
}

export function computeDeterministicGuidance(
  input: DeterministicDeadlineInput
): DeterministicDeadlineResult {
  const lang = input.language ?? "en";
  const delayMin = Math.max(0, input.delayMinutes ?? 0);
  const fogScore = Math.max(0, Math.min(1, input.fogScore ?? 0));
  const nowMs = input.nowMs ?? Date.now();
  const schedMs = Date.parse(input.scheduledDepartureIso);
  const validSched = !Number.isNaN(schedMs);

  if (input.mode === "train") {
    const win = validSched
      ? computeTrainCancellationWindow(schedMs, nowMs)
      : {
          hoursBefore: 0,
          label: "Confirm cancellation window on IRCTC",
          cutoff72h: "T-72h",
          cutoff24h: "T-24h",
          cutoff8h: "T-8h",
        };

    const action: RecommendationAction =
      delayMin > 360 && fogScore >= 0.75
        ? "switch"
        : delayMin > 180
          ? "wait"
          : "wait";

    const deadline = calculateTdrDeadline(
      input.scheduledDepartureIso,
      delayMin,
      input.origin,
      lang
    );

    const cancellationWindowNote = validSched
      ? `Voluntary cancellation cutoffs (Apr 2026 72h/24h/8h reference): 72h=${win.cutoff72h}, 24h=${win.cutoff24h}, 8h=${win.cutoff8h}. Current window: ${win.label}.`
      : "Confirm voluntary cancellation 72h/24h/8h slabs directly on IRCTC.";

    const checklist =
      lang === "hi"
        ? [
            "रद्द करने से पहले सुबह की वैकल्पिक ट्रेन या दिन की फ्लाइट की उपलब्धता जांचें।",
            "यदि ट्रेन 3 घंटे से अधिक लेट है और आप यात्रा नहीं करेंगे, तो वास्तविक प्रस्थान से पहले IRCTC पर TDR फाइल करें।",
            "रिफंड का असर जाने बिना टिकट रद्द न करें; NTES पर लाइव रनिंग स्टेटस देखें।",
            "स्टेशन पर वेटिंग रूम, शौचालय और फार्मेसी के लिए Nearby टैब देखें।",
          ]
        : [
            "Check alternative trains or daytime flights BEFORE cancelling your confirmed ticket.",
            "Do not advise or trigger voluntary cancellation until refund/TDR effect is confirmed on IRCTC.",
            delayMin > 180
              ? "If train is >3 hours late at boarding and you will not travel, file TDR online before actual departure."
              : "Monitor NTES running status closely as fog conditions evolve.",
            "Locate station waiting rooms, restrooms, and pharmacies via the Nearby tab.",
          ];

    return {
      action,
      deadline,
      windowLabel: win.label,
      checklist,
      cancellationWindowNote,
    };
  }

  if (input.mode === "flight") {
    const checkInCutoff = validSched
      ? formatIstDateTime(schedMs - 60 * 60 * 1000)
      : "check-in closure";

    const action: RecommendationAction = delayMin >= 360 ? "rebook" : "wait";

    const deadline =
      lang === "hi"
        ? delayMin >= 360
          ? `6+ घंटे की देरी पर एयरलाइन से वैकल्पिक फ्लाइट या पूर्ण रिफंड विकल्प की पुष्टि करें (चेक-इन कटऑफ संदर्भ: ${checkInCutoff})।`
          : `यात्रा से पहले एयरलाइन ऐप पर लाइव स्थिति और रीबुकिंग विकल्प जांचें (चेक-इन संदर्भ: ${checkInCutoff})।`
        : delayMin >= 360
          ? `Request alternate flight or full refund under DGCA delay policy before counter closure (original check-in ref: ${checkInCutoff}); confirm on airline portal.`
          : `Monitor live airline status and keep check-in/rebooking cutoff in mind (ref: ${checkInCutoff}); confirm on official airline portal.`;

    const checklist =
      lang === "hi"
        ? [
            "एयरलाइन से वैकल्पिक फ्लाइट या पूर्ण रिफंड (DGCA नियम) की मांग करें; केवल देरी पर निश्चित नकद मुआवजा लागू नहीं होता।",
            "हवाई अड्डे के लिए निकलने से पहले एयरलाइन PNR स्टेटस और CAT-III अपडेट जांचें।",
            "यदि आवश्यक हो तो वैकल्पिक ट्रेन या दिन की फ्लाइट की तुलना Alternatives टैब में करें।",
          ]
        : [
            "Ask airline desk for alternate flight or full refund per DGCA rules (delay alone carries no fixed cash compensation).",
            "Check live airline PNR status and fog visibility before leaving for the airport.",
            "Compare same-day or morning train/flight options in the Alternatives tab.",
          ];

    return {
      action,
      deadline,
      windowLabel: delayMin >= 360 ? "DGCA >6h delay window" : "Standard flight monitoring",
      checklist,
      cancellationWindowNote:
        "Verify DGCA CAR Section 3 Series M Part II (Mar 2026) & Part IV terms directly with the airline.",
    };
  }

  // Bus mode
  const busCutoff = validSched
    ? formatIstDateTime(schedMs - 2 * 3600 * 1000)
    : "2 hours before departure";

  const action: RecommendationAction = fogScore >= 0.75 ? "switch" : "wait";
  const deadline =
    lang === "hi"
      ? `घने कोहरे में सड़क यात्रा टालने या ट्रेन में बदलने पर विचार करें; ऑपरेटर रद्दीकरण कटऑफ (संदर्भ: ${busCutoff}) पोर्टल पर जांचें।`
      : `In dense fog, consider switching to rail or delaying road travel; verify operator cancellation cutoff (ref: ${busCutoff}) on official portal.`;

  const checklist =
    lang === "hi"
      ? [
          "घने कोहरे (<200m दृश्यता) में राजमार्ग यात्रा जोखिमपूर्ण हो सकती है — दिन के समय या ट्रेन का विकल्प देखें।",
          "Routes टैब में कोहरे से सुरक्षित सड़क मार्ग और हाल की क्राउड रिपोर्ट जांचें।",
          "स्टेट बस पोर्टल पर रिफंड/रीशेड्यूल कटऑफ की पुष्टि करें।",
        ]
      : [
          "Avoid night highway bus travel in very dense fog (<200 m visibility); prefer daytime travel or rail.",
          "Inspect fog-safe road routes and recent traveller reports in the Routes tab.",
          "Confirm cancellation/rescheduling cutoffs on the official state RTC or booking portal.",
        ];

  return {
    action,
    deadline,
    windowLabel: fogScore >= 0.75 ? "Dense fog road advisory" : "Standard bus window",
    checklist,
    cancellationWindowNote: `Confirm operator cancellation cutoff (ref: ${busCutoff}) on official portal.`,
  };
}
