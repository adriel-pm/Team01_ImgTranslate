/**
 * Choosing a natural-sounding voice. Pure functions only (no fetch, no DOM),
 * shared by the /api/speak route and the browser fallback in hooks/useVoice.ts.
 *
 * Why this exists: the browser's default voice is often the oldest, most
 * robotic one installed. Google Cloud Text-to-Speech has neural voices
 * ("Chirp 3: HD", "Neural2") that sound close to a person. We use those
 * first and fall back to the best voice the browser has.
 */

/** The voice locale we prefer for each language the LanguagePicker offers. */
export const PREFERRED_LOCALE: Record<string, string> = {
  en: "en-US",
  es: "es-US",
  fr: "fr-FR",
  de: "de-DE",
  ja: "ja-JP",
  ko: "ko-KR",
  zh: "cmn-CN",
  ar: "ar-XA",
};

/** "es", "es-MX", "zh-CN" -> the locale to ask Google for. */
export function localeFor(lang: string): string {
  const base = lang.toLowerCase().split("-")[0];
  if (lang.includes("-") && base !== "zh") return lang;
  return PREFERRED_LOCALE[base] ?? lang;
}

/** One entry from Google's voices.list. */
export interface CloudVoice {
  name: string;
  languageCodes: string[];
  ssmlGender?: string;
}

// Best first. Chirp 3 HD and Neural2 sound the most human; Standard is the
// robotic one we are getting away from, so it is the last resort.
const QUALITY_ORDER = ["Chirp3-HD", "Chirp-HD", "Neural2", "Wavenet", "Standard"];

function qualityRank(name: string): number {
  const i = QUALITY_ORDER.findIndex((q) => name.includes(`-${q}-`));
  return i === -1 ? QUALITY_ORDER.length : i;
}

/**
 * Picks the best Google voice for a language: right locale first, then the
 * highest quality tier, then the alphabetically first name so the same voice
 * is chosen every time (a voice that changes between sentences is jarring).
 */
export function pickCloudVoice(voices: CloudVoice[], lang: string): CloudVoice | null {
  const locale = localeFor(lang);
  const base = locale.split("-")[0];
  const sameLocale = voices.filter((v) => v.languageCodes.includes(locale));
  const sameLanguage = voices.filter((v) => v.languageCodes.some((c) => c.split("-")[0] === base));
  const pool = sameLocale.length ? sameLocale : sameLanguage;
  if (pool.length === 0) return null;
  return [...pool].sort((a, b) => qualityRank(a.name) - qualityRank(b.name) || a.name.localeCompare(b.name))[0];
}

/**
 * Google takes at most 5000 bytes of text per request. Long translations are
 * split at sentence ends (or spaces, as a last resort) into pieces under
 * maxBytes. The pieces are spoken back to back.
 */
export function splitForSynthesis(text: string, maxBytes = 4500): string[] {
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (bytes(clean) <= maxBytes) return [clean];

  const sentences = clean.match(/[^.!?。！？]+[.!?。！？]*\s*/g) ?? [clean];
  const pieces: string[] = [];
  let current = "";
  const push = () => {
    if (current.trim()) pieces.push(current.trim());
    current = "";
  };
  for (const sentence of sentences) {
    if (bytes(current + sentence) <= maxBytes) {
      current += sentence;
      continue;
    }
    push();
    if (bytes(sentence) <= maxBytes) {
      current = sentence;
      continue;
    }
    // One enormous "sentence": fall back to cutting by characters.
    let chunk = "";
    for (const ch of Array.from(sentence)) {
      if (bytes(chunk + ch) > maxBytes) {
        pieces.push(chunk.trim());
        chunk = "";
      }
      chunk += ch;
    }
    current = chunk;
  }
  push();
  return pieces;
}

/** The fields we read from a browser SpeechSynthesisVoice. */
export interface BrowserVoice {
  name: string;
  lang: string;
  localService?: boolean;
}

// Voice names that browsers and operating systems give their better voices.
const NATURAL_HINTS = ["natural", "neural", "online", "premium", "enhanced", "siri", "google"];

/**
 * Fallback for when the cloud voice isn't available: the most natural voice
 * the browser has for this language. Edge's "Online (Natural)" voices,
 * Chrome's "Google" voices and Apple's "Enhanced/Premium" voices beat the
 * default eSpeak-style voices by a mile.
 */
export function pickBrowserVoice<V extends BrowserVoice>(voices: V[], lang: string): V | null {
  const locale = localeFor(lang).toLowerCase().replace("cmn", "zh");
  const base = locale.split("-")[0];
  const matches = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === base);
  if (matches.length === 0) return null;
  const score = (v: V) => {
    const name = v.name.toLowerCase();
    let s = 0;
    if (NATURAL_HINTS.some((h) => name.includes(h))) s += 10;
    if (v.lang.toLowerCase().replace("_", "-") === locale) s += 3;
    if (!v.localService) s += 1; // network voices are usually the neural ones
    return s;
  };
  return [...matches].sort((a, b) => score(b) - score(a))[0];
}
