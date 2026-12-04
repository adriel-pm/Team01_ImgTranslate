"use client";

import { useEffect, useMemo, useState } from "react";

import { correctedRegionTexts } from "@/lib/regionCorrections";
import type { OCRResultWithRegions } from "@/lib/textRegions";
import type { TranslationResult } from "@/lib/types";

/**
 * ViewModel for the translated image (MVVM: hooks/ = ViewModels).
 *
 * Takes the paragraph translations from the first translation and keeps them
 * in step with tap-to-correct: when a word is corrected, the paragraph it is
 * in gets the corrected word and is translated again, so the side-by-side
 * image shows the correction too. Undo works automatically: the paragraph's
 * text goes back to the original, and so does its translation.
 *
 * Only paragraphs that changed are sent to /api/translate, and every answer
 * is cached, so undo/redo doesn't call Google again.
 *
 * @param ocrResult           the OCR result (words and paragraphs)
 * @param translationResult   the current translation, including corrections
 * @param regionTranslations  the paragraph translations from the first translation
 * @returns one translation per paragraph, ready for <TranslatedImage>
 */
function useCorrectedRegionTranslations(
  ocrResult: OCRResultWithRegions | null,
  translationResult: TranslationResult | null,
  regionTranslations: string[],
): string[] {
  // "target|paragraph text" -> translation, for paragraphs we re-translated.
  const [cache, setCache] = useState<Record<string, string>>({});

  const regions = useMemo(() => ocrResult?.regions ?? [], [ocrResult]);
  const target = translationResult?.targetLanguage ?? "";

  // What each paragraph says right now, corrections included.
  const texts = useMemo(
    () => correctedRegionTexts(regions, ocrResult?.blocks ?? [], translationResult?.segments ?? []),
    [regions, ocrResult, translationResult],
  );

  // Translate any changed paragraph we haven't translated yet.
  useEffect(() => {
    const missing = Array.from(
      new Set(texts.filter((t, i) => t !== regions[i]?.text && cache[`${target}|${t}`] === undefined)),
    );
    if (missing.length === 0 || !target) return;
    let cancelled = false;

    (async () => {
      const found: Record<string, string> = {};
      for (const text of missing) {
        try {
          const response = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, blocks: [], targetLanguage: target }),
          });
          if (!response.ok) continue; // keep showing the previous translation
          const data = await response.json();
          if (typeof data.translatedText === "string") found[`${target}|${text}`] = data.translatedText;
        } catch {
          // Network error: keep showing the previous translation.
        }
      }
      if (!cancelled && Object.keys(found).length > 0) setCache((prev) => ({ ...prev, ...found }));
    })();

    return () => {
      cancelled = true;
    };
  }, [texts, regions, target, cache]);

  // Original paragraphs use the first translation; corrected ones use the
  // re-translation once it's back (the old one until then).
  return useMemo(
    () =>
      texts.map((t, i) =>
        t === regions[i]?.text ? regionTranslations[i] ?? t : cache[`${target}|${t}`] ?? regionTranslations[i] ?? t,
      ),
    [texts, regions, regionTranslations, cache, target],
  );
}

export default useCorrectedRegionTranslations;
