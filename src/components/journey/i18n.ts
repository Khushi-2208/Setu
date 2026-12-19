"use client";

import { useEffect, useSyncExternalStore } from "react";

export type Language = "en" | "hi";

const STORAGE_KEY = "setu_language";
const LANG_EVENT = "setu:language-change";

let currentLanguage: Language = "en";
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function setLanguage(lang: Language) {
  currentLanguage = lang;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    document.documentElement.lang = lang === "hi" ? "hi" : "en";
    window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: lang }));
  }
  notifyListeners();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(callback);
    };
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && (e.newValue === "en" || e.newValue === "hi")) {
      currentLanguage = e.newValue;
      document.documentElement.lang = e.newValue;
      callback();
    }
  };

  const onCustom = () => callback();

  window.addEventListener("storage", onStorage);
  window.addEventListener(LANG_EVENT, onCustom);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LANG_EVENT, onCustom);
  };
}

function getSnapshot(): Language {
  return currentLanguage;
}

function getServerSnapshot(): Language {
  return "en";
}

/**
 * Shared reactive language hook across layout and page components.
 * Defaults to "en" on SSR to prevent hydration mismatch, then syncs localStorage on mount.
 */
export function useLanguage(): [Language, (lang: Language) => void] {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if ((saved === "en" || saved === "hi") && saved !== currentLanguage) {
        setLanguage(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  return [lang, setLanguage];
}

export interface TranslationDictionary {
  emergency: {
    notice: string;
    emergency112: string;
    railway139: string;
  };
  navbar: {
    brand: string;
    subtitle: string;
    home: string;
    alternatives: string;
    routes: string;
    nearby: string;
    rulesVerified: string;
    rulesPending: string;
    rulesUnavailable: string;
    toggleLabel: string;
  };
  hero: {
    badge: string;
    title: string;
    description: string;
    imageAlt: string;
    previewShare: string;
    demoNotice: string;
  };
  form: {
    title: string;
    subtitle: string;
    modeLabel: string;
    modes: {
      train: string;
      flight: string;
      bus: string;
    };
    numberLabel: string;
    numberPlaceholders: {
      train: string;
      flight: string;
      bus: string;
    };
    fromLabel: string;
    fromPlaceholder: string;
    toLabel: string;
    toPlaceholder: string;
    departLabel: string;
    submit: string;
    submitting: string;
    loadSample: string;
    validationRequired: string;
    simulatedNotice: string;
  };
  advice: {
    title: string;
    refresh: string;
    refreshing: string;
    loading: string;
    emptyTitle: string;
    emptyBody: string;
    simulatedBadge: string;
    liveBadge: string;
    lastChecked: string;
    delayLabel: string;
    onTime: string;
    cards: {
      action: string;
      situation: string;
      fogOutlook: string;
      deadline: string;
      citations: string;
      checklist: string;
    };
    actions: {
      wait: { label: string; hint: string };
      rebook: { label: string; hint: string };
      cancel: { label: string; hint: string };
      switch: { label: string; hint: string };
    };
    fog: {
      score: string;
      visibility: string;
      tempDew: string;
      wind: string;
      tiers: {
        low: string;
        moderate: string;
        high: string;
        severe: string;
      };
    };
    deadlineNote: string;
    rulesVerifiedLabel: string;
    noCitations: string;
    checklistProgress: string;
    checklistEmpty: string;
    survivalGuide: {
      title: string;
      subtitle: string;
      imageAlt: string;
      nearbyLink: string;
      amenities: {
        restrooms: { label: string; hint: string };
        food: { label: string; hint: string };
        pharmacy: { label: string; hint: string };
        transport: { label: string; hint: string };
      };
    };
  };
  share: {
    title: string;
    description: string;
    imageAlt: string;
    copyButton: string;
    copied: string;
    openView: string;
    readOnlyNote: string;
  };
  chat: {
    title: string;
    subtitle: string;
    activeJourneyTag: string;
    noJourneyTag: string;
    placeholder: string;
    send: string;
    sending: string;
    startersLabel: string;
    starters: string[];
    welcomeMessage: string;
    simulatedReplyNotice: string;
    structuredLabels: {
      situation: string;
      fogOutlook: string;
      action: string;
      deadline: string;
      citations: string;
      checklist: string;
    };
  };
  familyShare: {
    title: string;
    readOnlyBadge: string;
    reassuringBadge: string;
    imageAlt: string;
    subtitle: string;
    refresh: string;
    loading: string;
    backHome: string;
    expiredTitle: string;
    expiredBody: string;
    expiredHint: string;
    lastChecked: string;
    simulatedBanner: string;
    travellerRoute: string;
    departure: string;
    status: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  en: {
    emergency: {
      notice:
        "Setu is a travel assistant, not an emergency service. Always confirm refunds on official portals.",
      emergency112: "Emergency 112",
      railway139: "Railway Helpline 139",
    },
    navbar: {
      brand: "Setu",
      subtitle: "Fog Journey Copilot",
      home: "Home",
      alternatives: "Trains & Flights",
      routes: "Fog-Safe Routes",
      nearby: "Nearby",
      rulesVerified: "Rules verified",
      rulesPending: "Rules: verify on portal",
      rulesUnavailable: "Rules status offline",
      toggleLabel: "Language selector",
    },
    hero: {
      badge: "Winter Fog Travel Portal",
      title: "Travel informed. Stay prepared.",
      description:
        "Verified delay guidance, live fog visibility outlooks, official IRCTC & DGCA refund deadlines, and safer alternate routes across North India.",
      imageAlt: "Current North India fog corridor status summary",
      previewShare: "Preview Family Share",
      demoNotice:
        "Displaying a clearly labelled sample journey so you can explore the portal. Submit your own train, flight, or bus below for updated status.",
    },
    form: {
      title: "Track Your Journey",
      subtitle: "Get fog outlook, delay advice, and official refund deadlines.",
      modeLabel: "Transport Mode",
      modes: {
        train: "Train",
        flight: "Flight",
        bus: "Bus",
      },
      numberLabel: "Journey / Train / Flight No.",
      numberPlaceholders: {
        train: "e.g. 12302 (Howrah Rajdhani)",
        flight: "e.g. AI-806 or 6E-2041",
        bus: "e.g. UPSRTC-104",
      },
      fromLabel: "Origin",
      fromPlaceholder: "e.g. NDLS or New Delhi",
      toLabel: "Destination",
      toPlaceholder: "e.g. PNBE or Patna",
      departLabel: "Scheduled Departure",
      submit: "Check Fog & Advice",
      submitting: "Checking journey...",
      loadSample: "Use Fog Sample",
      validationRequired: "Please fill in journey number, origin, destination, and departure time.",
      simulatedNotice:
        "Backend API unavailable or in scaffold mode — running with clearly labelled simulated demo data.",
    },
    advice: {
      title: "Journey Advice & Fog Outlook",
      refresh: "Refresh",
      refreshing: "Refreshing...",
      loading: "Loading fog risk and official rule advice...",
      emptyTitle: "No journey selected yet",
      emptyBody: "Submit your train, flight, or bus details to see fog risk, deadlines, and checklist.",
      simulatedBadge: "SIMULATED DEMO",
      liveBadge: "LIVE DATA",
      lastChecked: "Last checked",
      delayLabel: "Delay",
      onTime: "On time / Monitoring",
      cards: {
        action: "Recommended Action",
        situation: "Situation",
        fogOutlook: "Fog Outlook",
        deadline: "Refund / TDR Deadline",
        citations: "Rule Citations & Verification",
        checklist: "While-You-Wait Checklist",
      },
      actions: {
        wait: {
          label: "WAIT",
          hint: "Monitor updates closely before cancelling; keep alternatives ready.",
        },
        rebook: {
          label: "REBOOK",
          hint: "Delay or fog risk is high — secure an alternate departure soon.",
        },
        cancel: {
          label: "CANCEL",
          hint: "File cancellation / TDR within the official cutoff to protect your refund.",
        },
        switch: {
          label: "SWITCH",
          hint: "Consider switching mode (e.g., train to daytime flight or road route).",
        },
      },
      fog: {
        score: "Fog Risk Score",
        visibility: "Visibility",
        tempDew: "Temp / Dew Point",
        wind: "Wind",
        tiers: {
          low: "Low Risk",
          moderate: "Moderate Fog",
          high: "High Fog Risk",
          severe: "Severe Dense Fog",
        },
      },
      deadlineNote: "Verify final cutoff and file directly on IRCTC, NTES, or your airline portal.",
      rulesVerifiedLabel: "Rules last verified",
      noCitations: "No rule chunks retrieved yet — verify directly on Indian Railways / DGCA portals.",
      checklistProgress: "completed",
      checklistEmpty: "No checklist items available for this journey yet.",
      survivalGuide: {
        title: "Station Survival Guide & While-You-Wait Checklist",
        subtitle: "Essential comfort stops and next steps while waiting at the station or airport.",
        imageAlt: "Illustration of station amenities: restrooms, tea, pharmacy, and transport",
        nearbyLink: "Explore nearby map →",
        amenities: {
          restrooms: {
            label: "Restrooms & Waiting",
            hint: "Locate clean waiting halls and restrooms.",
          },
          food: {
            label: "Tea & Warm Food",
            hint: "Grab hot chai and light snacks safely.",
          },
          pharmacy: {
            label: "Pharmacy & Care",
            hint: "Find nearby medical stores and essentials.",
          },
          transport: {
            label: "Safe Transport",
            hint: "Check verified cabs or fog-safe roads.",
          },
        },
      },
    },
    share: {
      title: "Share Live Status with Family",
      description:
        "Send a calm, read-only link so family can track delays, fog outlook, and your next step without calling repeatedly.",
      imageAlt: "Illustration of keeping family updated in real-time during travel",
      copyButton: "Copy Share Link",
      copied: "Link Copied!",
      openView: "Open Family View",
      readOnlyNote: "Read-only link · No editing or chat access",
    },
    chat: {
      title: "Fog Journey Copilot Chat",
      subtitle: "Ask about delays, TDR/DGCA refund windows, or station fog.",
      activeJourneyTag: "Linked to journey",
      noJourneyTag: "General travel Q&A",
      placeholder: "Ask e.g. My train is 6 hrs late, should I file TDR?",
      send: "Send",
      sending: "Thinking...",
      startersLabel: "Quick questions:",
      starters: [
        "My train is 6 hours late, should I cancel?",
        "What are my refund rules?",
        "Will fog clear before midnight?",
      ],
      welcomeMessage:
        "Namaste! Tell me about your delay or tap a quick question below. I will summarize the situation, fog risk, action, deadline, and official rule citations.",
      simulatedReplyNotice: "Simulated copilot preview (connect /api/chat LLM for live answers)",
      structuredLabels: {
        situation: "Situation",
        fogOutlook: "Fog Outlook",
        action: "Recommended Action",
        deadline: "Deadline",
        citations: "Citations",
        checklist: "Checklist",
      },
    },
    familyShare: {
      title: "Family Live Journey View",
      readOnlyBadge: "Read-Only Live Share",
      reassuringBadge: "Keeping your family updated in real-time",
      imageAlt: "Illustration of family members calmly tracking live journey updates",
      subtitle:
        "Shared by the traveller for peace of mind. Shows delay status, fog risk, and next recommended action.",
      refresh: "Refresh Status",
      loading: "Loading shared journey snapshot...",
      backHome: "Go to Setu Copilot",
      expiredTitle: "Share Link Expired or Invalid",
      expiredBody:
        "This family share link is no longer active, has expired after journey completion, or could not be found.",
      expiredHint: "Please ask the traveller to generate a fresh share link from their Setu dashboard.",
      lastChecked: "Last checked",
      simulatedBanner: "Simulated Demo Snapshot — live tracking connects via backend share token.",
      travellerRoute: "Route",
      departure: "Scheduled Departure",
      status: "Current Status",
    },
  },
  hi: {
    emergency: {
      notice:
        "सेतु एक यात्रा सहायक है, आपातकालीन सेवा नहीं। रिफंड की पुष्टि हमेशा आधिकारिक पोर्टल पर करें।",
      emergency112: "आपातकाल 112",
      railway139: "रेलवे हेल्पलाइन 139",
    },
    navbar: {
      brand: "सेतु",
      subtitle: "कोहरा यात्रा कोपायलट",
      home: "होम",
      alternatives: "ट्रेन व फ्लाइट",
      routes: "कोहरा-सुरक्षित मार्ग",
      nearby: "आस-पास",
      rulesVerified: "नियम सत्यापित",
      rulesPending: "नियम: पोर्टल पर जाँचें",
      rulesUnavailable: "नियम स्थिति ऑफ़लाइन",
      toggleLabel: "भाषा चुनें",
    },
    hero: {
      badge: "शीतकालीन कोहरा यात्रा सहायक",
      title: "कोहरे के मौसम की यात्रा, अब भरोसे के साथ",
      description:
        "उत्तर भारत में लेट ट्रेनों, फ्लाइट रद्दीकरण और कोहरा-सुरक्षित मार्गों के लिए आपका AI कोपायलट।",
      imageAlt: "शीतकालीन कोहरे वाले स्टेशन और यात्रा कोपायलट का चित्रण",
      previewShare: "परिवार शेयर लिंक देखें",
      demoNotice:
        "तुरंत परीक्षण के लिए एक सिम्युलेटेड नमूना यात्रा दिखाई जा रही है। अपनी यात्रा जांचने के लिए नीचे फॉर्म भरें।",
    },
    form: {
      title: "अपनी यात्रा ट्रैक करें",
      subtitle: "कोहरे का पूर्वानुमान, देरी सलाह और रिफंड समय-सीमा पाएं।",
      modeLabel: "यात्रा का माध्यम",
      modes: {
        train: "ट्रेन",
        flight: "फ्लाइट",
        bus: "बस",
      },
      numberLabel: "ट्रेन / फ्लाइट / बस नंबर",
      numberPlaceholders: {
        train: "जैसे 12302 (हावड़ा राजधानी)",
        flight: "जैसे AI-806 या 6E-2041",
        bus: "जैसे UPSRTC-104",
      },
      fromLabel: "कहाँ से (प्रस्थान)",
      fromPlaceholder: "जैसे NDLS या नई दिल्ली",
      toLabel: "कहाँ तक (गंतव्य)",
      toPlaceholder: "जैसे PNBE या पटना",
      departLabel: "निर्धारित प्रस्थान समय",
      submit: "कोहरा व सलाह देखें",
      submitting: "जाँच हो रही है...",
      loadSample: "कोहरा नमूना भरें",
      validationRequired: "कृपया यात्रा नंबर, प्रस्थान, गंतव्य और समय भरें।",
      simulatedNotice:
        "बैकएंड API अभी उपलब्ध नहीं है या डेमो मोड में है — सिम्युलेटेड डेटा दिखाया जा रहा है।",
    },
    advice: {
      title: "यात्रा सलाह और कोहरा पूर्वानुमान",
      refresh: "ताज़ा करें",
      refreshing: "ताज़ा हो रहा है...",
      loading: "कोहरे का जोखिम और नियम सलाह लोड हो रही है...",
      emptyTitle: "अभी कोई यात्रा चुनी नहीं गई है",
      emptyBody: "कोहरे का जोखिम, रिफंड समय-सीमा और चेकलिस्ट देखने के लिए अपनी यात्रा दर्ज करें।",
      simulatedBadge: "सिम्युलेटेड डेमो",
      liveBadge: "लाइव डेटा",
      lastChecked: "अंतिम जाँच",
      delayLabel: "देरी",
      onTime: "समय पर / निगरानी चालू",
      cards: {
        action: "सुझाया गया कदम",
        situation: "वर्तमान स्थिति",
        fogOutlook: "कोहरा पूर्वानुमान",
        deadline: "रिफंड / TDR समय-सीमा",
        citations: "आधिकारिक नियम व स्रोत",
        checklist: "प्रतीक्षा चेकलिस्ट",
      },
      actions: {
        wait: {
          label: "प्रतीक्षा करें (WAIT)",
          hint: "रद्द करने से पहले अपडेट देखें; वैकल्पिक विकल्प तैयार रखें।",
        },
        rebook: {
          label: "पुनः बुक करें (REBOOK)",
          hint: "देरी या कोहरे का जोखिम अधिक है — जल्द वैकल्पिक टिकट देखें।",
        },
        cancel: {
          label: "रद्द करें (CANCEL)",
          hint: "रिफंड सुरक्षित रखने के लिए समय-सीमा से पहले रद्दीकरण / TDR फाइल करें।",
        },
        switch: {
          label: "माध्यम बदलें (SWITCH)",
          hint: "यात्रा का दूसरा माध्यम चुनने पर विचार करें (जैसे दिन की फ्लाइट या सड़क मार्ग)।",
        },
      },
      fog: {
        score: "कोहरा जोखिम स्कोर",
        visibility: "दृश्यता",
        tempDew: "तापमान / ओस बिंदु",
        wind: "हवा",
        tiers: {
          low: "कम जोखिम",
          moderate: "मध्यम कोहरा",
          high: "उच्च कोहरा जोखिम",
          severe: "अत्यधिक घना कोहरा",
        },
      },
      deadlineNote: "अंतिम समय-सीमा की पुष्टि IRCTC, NTES या एयरलाइन पोर्टल पर स्वयं करें।",
      rulesVerifiedLabel: "नियम अंतिम सत्यापन",
      noCitations: "अभी कोई नियम अंश उपलब्ध नहीं — कृपया IRCTC / DGCA पोर्टल पर जाँचें।",
      checklistProgress: "पूर्ण",
      checklistEmpty: "इस यात्रा के लिए अभी कोई चेकलिस्ट आइटम नहीं है।",
      survivalGuide: {
        title: "स्टेशन सर्वाइवल गाइड और प्रतीक्षा चेकलिस्ट",
        subtitle: "स्टेशन या एयरपोर्ट पर प्रतीक्षा के दौरान ज़रूरी सुविधाएं और अगले कदम।",
        imageAlt: "स्टेशन सुविधाओं का चित्रण: शौचालय, चाय/भोजन, फ़ार्मेसी और परिवहन",
        nearbyLink: "आस-पास का नक्शा देखें →",
        amenities: {
          restrooms: {
            label: "शौचालय व प्रतीक्षालय",
            hint: "साफ़ प्रतीक्षा हॉल और शौचालय खोजें।",
          },
          food: {
            label: "चाय और गरम भोजन",
            hint: "गरम चाय और हल्का नाश्ता प्राप्त करें।",
          },
          pharmacy: {
            label: "फ़ार्मेसी व स्वास्थ्य",
            hint: "नज़दीकी मेडिकल स्टोर और ज़रूरी सामान देखें।",
          },
          transport: {
            label: "सुरक्षित परिवहन",
            hint: "विश्वसनीय कैब या कोहरा-सुरक्षित मार्ग देखें।",
          },
        },
      },
    },
    share: {
      title: "परिवार के साथ लाइव स्थिति साझा करें",
      description:
        "परिवार को एक शांत, रीड-ओनली लिंक भेजें ताकि वे बिना बार-बार कॉल किए देरी, कोहरा और अगला कदम देख सकें।",
      imageAlt: "यात्रा के दौरान परिवार को रीयल-टाइम अपडेट रखने का चित्रण",
      copyButton: "शेयर लिंक कॉपी करें",
      copied: "लिंक कॉपी हो गया!",
      openView: "परिवार व्यू खोलें",
      readOnlyNote: "केवल देखने के लिए · संपादन या चैट की अनुमति नहीं",
    },
    chat: {
      title: "कोहरा यात्रा कोपायलट चैट",
      subtitle: "देरी, TDR/DGCA रिफंड नियम या स्टेशन के कोहरे के बारे में पूछें।",
      activeJourneyTag: "सक्रिय यात्रा से जुड़ा",
      noJourneyTag: "सामान्य यात्रा प्रश्न",
      placeholder: "पूछें: मेरी ट्रेन 6 घंटे लेट है, क्या TDR भरें?",
      send: "भेजें",
      sending: "सोच रहा है...",
      startersLabel: "त्वरित प्रश्न:",
      starters: [
        "मेरी ट्रेन 6 घंटे लेट है, क्या मुझे रद्द करनी चाहिए?",
        "मेरे रिफंड और TDR के क्या नियम हैं?",
        "क्या आधी रात से पहले कोहरा छँटेगा?",
      ],
      welcomeMessage:
        "नमस्ते! अपनी यात्रा में देरी के बारे में बताएं या नीचे दिए गए किसी त्वरित प्रश्न पर टैप करें। मैं स्थिति, कोहरा जोखिम, सही कदम, समय-सीमा और आधिकारिक नियम साझा करूँगा।",
      simulatedReplyNotice: "सिम्युलेटेड कोपायलट उत्तर (लाइव उत्तर के लिए /api/chat कनेक्ट करें)",
      structuredLabels: {
        situation: "स्थिति",
        fogOutlook: "कोहरा पूर्वानुमान",
        action: "सुझाया गया कदम",
        deadline: "समय-सीमा",
        citations: "नियम स्रोत",
        checklist: "चेकलिस्ट",
      },
    },
    familyShare: {
      title: "परिवार लाइव यात्रा दृश्य",
      readOnlyBadge: "केवल देखने योग्य लाइव शेयर",
      reassuringBadge: "आपके परिवार को रीयल-टाइम में अपडेट रखते हुए",
      imageAlt: "परिवार के सदस्यों द्वारा शांत भाव से लाइव यात्रा अपडेट देखने का चित्रण",
      subtitle:
        "यात्री द्वारा साझा किया गया रीड-ओनली पृष्ठ। इसमें लाइव देरी, कोहरा जोखिम और अगला कदम दिखता है।",
      refresh: "स्थिति ताज़ा करें",
      loading: "साझा यात्रा जानकारी लोड हो रही है...",
      backHome: "सेतु कोपायलट पर जाएं",
      expiredTitle: "शेयर लिंक समाप्त या अमान्य है",
      expiredBody:
        "यह परिवार शेयर लिंक अब सक्रिय नहीं है, यात्रा पूरी होने के बाद समाप्त हो गया है, या उपलब्ध नहीं है।",
      expiredHint: "कृपया यात्री से उनके सेतु डैशबोर्ड से नया शेयर लिंक भेजने को कहें।",
      lastChecked: "अंतिम जाँच",
      simulatedBanner: "सिम्युलेटेड डेमो झलक — लाइव ट्रैकिंग बैकएंड टोकन से जुड़ती है।",
      travellerRoute: "मार्ग",
      departure: "निर्धारित प्रस्थान",
      status: "वर्तमान स्थिति",
    },
  },
};

export function formatDelayDuration(minutes?: number, lang: Language = "en"): string {
  if (!minutes || minutes <= 0) {
    return lang === "hi" ? "कोई देरी नहीं" : "On schedule";
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === "hi") {
    if (hrs > 0 && mins > 0) return `${hrs} घंटे ${mins} मिनट देरी`;
    if (hrs > 0) return `${hrs} घंटे देरी`;
    return `${mins} मिनट देरी`;
  }
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m late`;
  if (hrs > 0) return `${hrs}h late`;
  return `${mins}m late`;
}

export function formatTimestamp(iso?: string, lang: Language = "en"): string {
  if (!iso) return lang === "hi" ? "अभी-अभी" : "Just now";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
