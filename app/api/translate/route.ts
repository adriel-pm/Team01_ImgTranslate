import { NextRequest, NextResponse } from "next/server";

import type { TranslationResultWithRegions } from "@/lib/textRegions";
import type { SegmentResult, TextBlock } from "@/lib/types";

/**
 * POST /api/translate: Google Cloud Translation (uses GOOGLE_CLOUD_API_KEY).
 *
 * Photos with more than one language. Vision reports a single language
 * for the whole photo (for example "ja"). If we passed that to Google as the
 * source, the English parts of a Japanese-and-English photo would be read as
 * Japanese and come back untranslated. So we never send a source language:
 * Google detects the language of every paragraph and word on its own, and
 * every language in the photo ends up in the target language.
 *
 * What we send, in one batched request:
 *   - every word (TextBlock), for tap-to-correct;
 *   - every paragraph (TextRegion), for the translated image. The side-by-side
 *     "Translated" panel is the paragraph translations joined together, so the
 *     panel and the image always say the same thing;
 *   - the full text only when there are no paragraphs (older callers, and
 *     single corrections from lib/correction.ts).
 */

const TRANSLATE_ENDPOINT = "https://translation.googleapis.com/language/translate/v2";

// Google accepts at most 128 strings per request. A manga page or a menu can
// have more words than that, so we send them in batches.
const MAX_STRINGS_PER_REQUEST = 100;

interface GoogleTranslation {
  translatedText: string;
  detectedSourceLanguage?: string;
}

/** Translates any number of strings, in batches, keeping their order. Returns Google's error message on failure. */
async function translateAll(
  queries: string[],
  targetLanguage: string,
  apiKey: string,
): Promise<{ translations?: GoogleTranslation[]; error?: string }> {
  const results: GoogleTranslation[] = [];
  for (let start = 0; start < queries.length; start += MAX_STRINGS_PER_REQUEST) {
    const batch = queries.slice(start, start + MAX_STRINGS_PER_REQUEST);
    const response = await fetch(`${TRANSLATE_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // No "source": Google detects each string's language (see the top of this file).
      body: JSON.stringify({ q: batch, target: targetLanguage, format: "text" }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const message: string = body?.error?.message ?? `HTTP ${response.status}`;
      // The real reason (key restriction, API disabled, quota) goes to Vercel -> Logs.
      console.error("[translate] Google returned", response.status, message);
      return { error: `${response.status}: ${message}` };
    }
    const data = await response.json();
    results.push(...(data.data?.translations ?? []));
  }
  return { translations: results };
}

/**
 * The photo's language(s), for the "Detected: JA + EN → ES" line. Every
 * language that makes up at least 10% of the text, biggest first.
 */
function detectedLanguages(texts: string[], translations: GoogleTranslation[], fallback: string): string {
  const share = new Map<string, number>();
  translations.forEach((t, i) => {
    const lang = t?.detectedSourceLanguage;
    if (!lang || lang === "und") return;
    share.set(lang, (share.get(lang) ?? 0) + Math.max(1, texts[i]?.length ?? 0));
  });
  const total = Array.from(share.values()).reduce((a, b) => a + b, 0);
  const languages = Array.from(share.entries())
    .filter(([, n]) => n / total >= 0.1)
    .sort((a, b) => b[1] - a[1])
    .map(([lang]) => lang);
  return languages.length ? languages.join(" + ") : fallback;
}

export async function POST(request: NextRequest) {
  const { text, blocks, regions, targetLanguage, sourceLanguage } = await request.json();
  // Optional: paragraph texts for replacing the text inside the image.
  const regionTexts: string[] = Array.isArray(regions) ? regions.map((r: { text?: string }) => String(r.text ?? "")) : [];

  if (!text || !targetLanguage) {
    return NextResponse.json({ error: "text and targetLanguage are required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing GOOGLE_CLOUD_API_KEY. Open /status in the app." }, { status: 500 });
  }

  try {
    // Batch everything into ONE call (in batches of 100) -- translating each
    // word with its own request would be slow and wasteful. The API returns
    // translations in the same order as the input array.
    const blockTexts: string[] = (blocks ?? []).map((b: TextBlock) => b.text);
    const useRegions = regionTexts.length > 0;
    const queries = useRegions ? [...regionTexts, ...blockTexts] : [text, ...blockTexts];

    const { translations, error } = await translateAll(queries, targetLanguage, apiKey);
    if (!translations) {
      return NextResponse.json(
        { error: `Translation failed (${error}). Open /status in the app to see what to change.` },
        { status: 502 },
      );
    }
    if (translations.length === 0) {
      return NextResponse.json({ error: "Couldn't translate this text. Try again." }, { status: 502 });
    }

    const headCount = useRegions ? regionTexts.length : 1;
    const head = translations.slice(0, headCount);
    const blockTranslations = translations.slice(headCount);

    const regionTranslations = useRegions ? head.map((t, i) => t?.translatedText ?? regionTexts[i]) : [];
    const translatedText = useRegions ? regionTranslations.join("\n") : head[0].translatedText;
    const detectedSource = detectedLanguages(useRegions ? regionTexts : [text], head, sourceLanguage || "unknown");

    const segments: SegmentResult[] = (blocks ?? []).map((b: TextBlock, index: number) => ({
      blockIndex: b.blockIndex,
      originalText: b.text,
      translatedText: blockTranslations[index]?.translatedText ?? b.text,
    }));

    const result: TranslationResultWithRegions = {
      originalText: text,
      translatedText,
      sourceLanguage: detectedSource,
      targetLanguage,
      segments,
      regionTranslations,
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("[translate]", error);
    return NextResponse.json({ error: "Something went wrong translating. Try again." }, { status: 500 });
  }
}
