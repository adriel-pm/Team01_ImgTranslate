import { NextRequest, NextResponse } from "next/server";

import {
  fetchImageAsBase64,
  geminiText,
  geminiTextModels,
  isOurStorageUrl,
  postGoogle,
  type GeminiResponse,
} from "@/lib/googleServer";

/**
 * Scene description.
 *
 * 1. Gemini first: it writes a natural description, the way you'd describe
 *    the photo out loud to someone who can't see it. We try a short list of
 *    Gemini models (lib/googleServer.ts), so a retired model name doesn't
 *    break the feature.
 * 2. If Gemini can't be used at all (key missing or restricted, quota
 *    reached, every model unavailable), we fall back to Google Cloud Vision's
 *    object and label detection, which uses the same key as OCR. That gives a
 *    plainer description ("This photo shows a sign, a floor and a building"),
 *    translated into the user's language, but the feature keeps working.
 *
 * The real reason Gemini failed is logged on the server (Vercel -> Logs) and
 * shown on the /status page.
 */

// Gemini can take a while on large photos; Vercel's default limit is 10 s.
export const maxDuration = 30;

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English", es: "Spanish", fr: "French", de: "German", ja: "Japanese", ko: "Korean", zh: "Simplified Chinese", ar: "Arabic",
};

async function describeWithGemini(base64: string, mimeType: string, language: string): Promise<{ text?: string; error?: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { error: "GEMINI_API_KEY is not set in Vercel" };

  const prompt = `Describe this scene in ${language} in two to three conversational sentences, the way you'd describe it out loud to someone who can't see it. Be specific and concrete, not generic.`;
  let lastError = "";
  for (const model of geminiTextModels()) {
    const result = await postGoogle<GeminiResponse>(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      { contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data: base64 } }] }] },
    );
    if (result.ok) {
      const text = geminiText(result.data);
      if (text) return { text };
      lastError = `${model}: empty answer (${result.data?.promptFeedback?.blockReason ?? result.data?.candidates?.[0]?.finishReason ?? "no text"})`;
      continue;
    }
    lastError = `${model}: ${result.status} ${result.error}`;
    console.error("[identify] Gemini failed:", lastError);
    // 404 = this model name isn't available; 429 = this model's quota is used
    // up (free-tier quotas are per model). Either way, try the next model.
    // Anything else (403 key problem, 400 bad request) is the same for every model.
    if (result.status !== 404 && result.status !== 429) break;
  }
  return { error: lastError };
}

interface VisionAnnotateResponse {
  responses?: {
    labelAnnotations?: { description?: string; score?: number }[];
    localizedObjectAnnotations?: { name?: string; score?: number }[];
    error?: { message?: string };
  }[];
}

async function describeWithVision(base64: string, targetLanguage: string): Promise<{ text?: string; error?: string }> {
  const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!apiKey) return { error: "GOOGLE_CLOUD_API_KEY is not set in Vercel" };

  const result = await postGoogle<VisionAnnotateResponse>(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
    requests: [
      {
        image: { content: base64 },
        features: [
          { type: "OBJECT_LOCALIZATION", maxResults: 6 },
          { type: "LABEL_DETECTION", maxResults: 6 },
        ],
      },
    ],
  });
  const annotation = result.data?.responses?.[0];
  if (!result.ok || annotation?.error) return { error: `Vision: ${result.error ?? annotation?.error?.message}` };

  // Objects first (they're the concrete things in the photo), then labels; no duplicates.
  const names: string[] = [];
  for (const item of [...(annotation?.localizedObjectAnnotations ?? []), ...(annotation?.labelAnnotations ?? [])]) {
    const name = (("name" in item ? item.name : undefined) ?? ("description" in item ? item.description : undefined) ?? "").toLowerCase();
    if (name && !names.includes(name) && (item.score ?? 0) >= 0.6) names.push(name);
    if (names.length === 5) break;
  }
  if (names.length === 0) return { error: "Vision found no objects" };

  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  let text = `This photo appears to show: ${list}.`;

  // Translate the sentence if the user reads another language.
  if (targetLanguage && targetLanguage !== "en") {
    const translated = await postGoogle<{ data?: { translations?: { translatedText?: string }[] } }>(
      `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
      { q: [text], target: targetLanguage, source: "en", format: "text" },
    );
    text = translated.data?.data?.translations?.[0]?.translatedText ?? text;
  }
  return { text };
}

export async function POST(request: NextRequest) {
  const { imageUrl, targetLanguage } = await request.json();

  if (!isOurStorageUrl(imageUrl)) {
    return NextResponse.json({ error: "A valid image URL from our storage is required." }, { status: 400 });
  }

  const image = await fetchImageAsBase64(imageUrl);
  if (!image) {
    return NextResponse.json({ error: "Couldn't load the image to describe it." }, { status: 502 });
  }

  const target = typeof targetLanguage === "string" && targetLanguage ? targetLanguage : "en";
  const gemini = await describeWithGemini(image.base64, image.mimeType, LANGUAGE_NAMES[target] ?? target);
  if (gemini.text) return NextResponse.json({ description: gemini.text, source: "gemini" });

  const vision = await describeWithVision(image.base64, target);
  if (vision.text) {
    console.warn("[identify] used the Vision fallback because:", gemini.error);
    return NextResponse.json({ description: vision.text, source: "vision" });
  }

  console.error("[identify] both failed.", gemini.error, "|", vision.error);
  return NextResponse.json(
    { error: "The scene description service didn't respond. Open /status in the app to see why.", detail: gemini.error },
    { status: 502 },
  );
}
