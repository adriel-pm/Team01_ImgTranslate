import type { OCRResultWithRegions, TranslationResultWithRegions } from "@/lib/textRegions";

export async function translateOcrResult(
  ocrResult: OCRResultWithRegions,
  targetLanguage: string,
): Promise<TranslationResultWithRegions> {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text: ocrResult.rawText,
      blocks: ocrResult.blocks,
      // paragraph texts, so the text inside the image can be replaced too
      regions: (ocrResult.regions ?? []).map((r) => ({ text: r.text })),
      targetLanguage,
      sourceLanguage: ocrResult.detectedLanguage ?? undefined,
    }),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || "Couldn't translate this text. Try again.");
  }

  return response.json();
}