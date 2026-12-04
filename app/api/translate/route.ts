import { NextRequest, NextResponse } from "next/server";

import type { TranslationResultWithRegions } from "@/lib/textRegions";
import type { SegmentResult, TextBlock } from "@/lib/types";

const TRANSLATE_ENDPOINT = "https://translation.googleapis.com/language/translate/v2";

// Google accepts at most 128 strings per request. A manga page or a menu can
// have more words than that, so we send them in batches.
const MAX_STRINGS_PER_REQUEST = 100;

interface GoogleTranslation {
  translatedText: string;
  detectedSourceLanguage?: string;
}

/** Translates any number of strings, in batches, keeping their order. */
async function translateAll(
  queries: string[],
  targetLanguage: string,
  sourceLanguage: string | undefined,
  apiKey: string,
): Promise<GoogleTranslation[] | null> {
  const results: GoogleTranslation[] = [];
  for (let start = 0; start < queries.length; start += MAX_STRINGS_PER_REQUEST) {
    const batch = queries.slice(start, start + MAX_STRINGS_PER_REQUEST);
    const response = await fetch(`${TRANSLATE_ENDPOINT}?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: batch, target: targetLanguage, source: sourceLanguage || undefined, format: "text" }),
    });
    if (!response.ok) {
      console.error("[translate] Google returned", response.status);
      return null;
    }
    const data = await response.json();
    results.push(...(data.data?.translations ?? []));
  }
  return results;
}

export async function POST(request: NextRequest) {
  const { text, blocks, regions, targetLanguage, sourceLanguage } = await request.json();
  // Optional: paragraph texts for replacing the text inside the image.
  const regionTexts: string[] = Array.isArray(regions) ? regions.map((r: { text?: string }) => String(r.text ?? "")) : [];

  if (!text || !targetLanguage) {
    return NextResponse.json({ error: "text and targetLanguage are required" }, { status: 400 });
  }

  // Skip the API call entirely when source and target already match --
  // there's nothing to translate, and it saves a real API call every time.
  if (sourceLanguage && sourceLanguage === targetLanguage) {
    const identity: TranslationResultWithRegions = {
      originalText: text,
      translatedText: text,
      sourceLanguage,
      targetLanguage,
      segments: (blocks ?? []).map((b: TextBlock) => ({
        blockIndex: b.blockIndex,
        originalText: b.text,
        translatedText: b.text,
      })),
      regionTranslations: regionTexts,
    };
    return NextResponse.json(identity);
  }

  const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing GOOGLE_CLOUD_API_KEY" }, { status: 500 });
  }

  try {
    // Batch the full text plus every individual block into ONE call --
    // translating each word with its own request would be slow and wasteful.
    // The API returns translations in the same order as the input array.
    const blockTexts: string[] = (blocks ?? []).map((b: TextBlock) => b.text);
    const queries = [text, ...blockTexts, ...regionTexts];

    const translations = await translateAll(queries, targetLanguage, sourceLanguage, apiKey);
    if (translations === null) {
      return NextResponse.json({ error: "The translation service didn't respond. Try again." }, { status: 502 });
    }

    if (translations.length === 0) {
      return NextResponse.json({ error: "Couldn't translate this text. Try again." }, { status: 502 });
    }

    const [fullTranslation, ...rest] = translations;
    const blockTranslations = rest.slice(0, blockTexts.length);
    const regionTranslations = rest.slice(blockTexts.length).map((t, i) => t?.translatedText ?? regionTexts[i]);
    const detectedSource = fullTranslation.detectedSourceLanguage || sourceLanguage || "unknown";

    const segments: SegmentResult[] = (blocks ?? []).map((b: TextBlock, index: number) => ({
      blockIndex: b.blockIndex,
      originalText: b.text,
      translatedText: blockTranslations[index]?.translatedText ?? b.text,
    }));

    const result: TranslationResultWithRegions = {
      originalText: text,
      translatedText: fullTranslation.translatedText,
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