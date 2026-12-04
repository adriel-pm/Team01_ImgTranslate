import { NextRequest, NextResponse } from "next/server";

import { fetchImageAsBase64, isOurStorageUrl, postGoogle, type GeminiResponse } from "@/lib/googleServer";

/**
 * POST /api/repaint: optional AI clean-up for the translated image.
 *
 * Our own eraser (lib/imageTextReplacer.ts) is perfect on flat backgrounds
 * such as speech bubbles, but on busy ones (artwork, photos) it leaves a soft
 * blur. This route asks a Gemini image model to repaint the photo with all
 * text removed. The browser then copies only the pixels where text was from
 * the AI version, so the rest of the photo stays exactly as it was, and
 * writes the translation on top as usual.
 *
 * Gemini image models only work on a billing-enabled Gemini project and cost
 * a few cents per image, so this only runs when the user presses
 * "Clean up with AI". The model is GEMINI_IMAGE_MODEL, or
 * gemini-2.5-flash-image by default.
 */

export const maxDuration = 60;

const PROMPT =
  "Remove every piece of text, lettering and writing from this image, including speech-bubble text and sound effects. " +
  "Fill each area with what would naturally be behind the text (the bubble's background, the artwork, the surface). " +
  "Change nothing else: keep the same framing, composition, size, colours, line art and every non-text detail exactly as they are.";

export async function POST(request: NextRequest) {
  const { imageUrl } = await request.json();
  if (!isOurStorageUrl(imageUrl)) {
    return NextResponse.json({ error: "A valid image URL from our storage is required." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "GEMINI_API_KEY is not set." }, { status: 500 });
  const model = process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";

  const image = await fetchImageAsBase64(imageUrl);
  if (!image) return NextResponse.json({ error: "Couldn't load the image." }, { status: 502 });

  const result = await postGoogle<GeminiResponse>(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: image.mimeType, data: image.base64 } }] }],
      generationConfig: { responseModalities: ["IMAGE"] },
    },
    55000,
  );

  if (!result.ok) {
    console.error("[repaint]", model, result.status, result.error);
    const hint =
      result.status === 429
        ? "AI clean-up is over its quota or needs billing on the Gemini project."
        : result.status === 404
          ? `The image model ${model} isn't available to this key. See /status.`
          : "AI clean-up isn't available right now. See /status.";
    return NextResponse.json({ error: hint, detail: result.error }, { status: 502 });
  }

  const parts = result.data?.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((p) => p.inlineData?.data || p.inline_data?.data);
  const data = imagePart?.inlineData?.data ?? imagePart?.inline_data?.data;
  const mime = imagePart?.inlineData?.mimeType ?? imagePart?.inline_data?.mime_type ?? "image/png";
  if (!data) {
    console.error("[repaint] no image in the answer", result.data?.promptFeedback, result.data?.candidates?.[0]?.finishReason);
    return NextResponse.json({ error: "The AI didn't return an image for this photo." }, { status: 502 });
  }

  return new NextResponse(new Uint8Array(Buffer.from(data, "base64")), { headers: { "Content-Type": mime, "Cache-Control": "private, max-age=3600" } });
}
