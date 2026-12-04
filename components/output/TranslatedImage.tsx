"use client";

import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import { replaceTextInImage } from "@/lib/imageTextReplacer";
import type { TextRegion } from "@/lib/textRegions";

interface TranslatedImageProps {
  file: File | null;
  /** The same image's Firebase Storage URL; needed only for the AI clean-up. */
  imageUrl: string | null;
  regions: TextRegion[];
  /** One translation per region, same order as `regions`. */
  translations: string[];
  /** Target language code, for the download file name and the image's alt text. */
  targetLanguage: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read this image to edit it."));
    img.src = src;
  });
}

/**
 * The photo with its original text erased and the translation written in
 * its place (lib/imageTextReplacer.ts does the work). Shown next to the
 * original photo on the Translate page.
 *
 * By default it runs entirely in the browser on a canvas: no upload, no
 * extra API call. "Clean up with AI" asks /api/repaint for an AI-repainted
 * copy without text and uses it where the background is busy. That needs a
 * billing-enabled Gemini project, so it only runs when the user presses it.
 */
function TranslatedImage({ file, imageUrl, regions, translations, targetLanguage }: TranslatedImageProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  // Object URL of the AI-repainted copy, once the user asked for it.
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [aiState, setAiState] = useState<"idle" | "working" | "done" | "failed">("idle");
  const [aiMessage, setAiMessage] = useState<string | null>(null);

  // A new photo or new translations: forget any earlier AI clean-up.
  useEffect(() => {
    setCleanUrl(null);
    setAiState("idle");
    setAiMessage(null);
  }, [file, regions]);

  useEffect(() => {
    if (!file || regions.length === 0) {
      setUrl(null);
      return;
    }
    let cancelled = false;
    let resultUrl: string | null = null;
    const sourceUrl = URL.createObjectURL(file);
    setWorking(true);
    setError(null);

    (async () => {
      try {
        const original = await loadImage(sourceUrl);
        const cleaned = cleanUrl ? await loadImage(cleanUrl) : undefined;
        // Let the "Replacing text…" message paint before the canvas work starts.
        await new Promise((r) => setTimeout(r, 30));
        if (cancelled) return;
        // Use the app's own typeface so the new text matches the interface.
        const font = getComputedStyle(document.body).fontFamily || "sans-serif";
        const canvas = replaceTextInImage(original, regions, translations, font, cleaned);
        canvas.toBlob(
          (blob) => {
            if (cancelled || !blob) return;
            resultUrl = URL.createObjectURL(blob);
            setUrl(resultUrl);
            setWorking(false);
          },
          file.type === "image/png" ? "image/png" : "image/jpeg",
          0.92,
        );
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Couldn't edit this image.");
          setWorking(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      URL.revokeObjectURL(sourceUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [file, regions, translations, cleanUrl]);

  async function handleAiCleanup() {
    if (!imageUrl) return;
    setAiState("working");
    setAiMessage("Asking the AI to repaint the background. This can take up to a minute.");
    try {
      const response = await fetch("/api/repaint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || "AI clean-up isn't available right now.");
      }
      setCleanUrl(URL.createObjectURL(await response.blob()));
      setAiState("done");
      setAiMessage("Cleaned up with AI.");
    } catch (err) {
      setAiState("failed");
      setAiMessage(err instanceof Error ? err.message : "AI clean-up isn't available right now.");
    }
  }

  if (!file || regions.length === 0) return null;

  const extension = file.type === "image/png" ? "png" : "jpg";

  return (
    <div className="mt-6">
      {working && (
        <div className="flex min-h-40 items-center justify-center rounded-control border border-line text-sm text-muted">
          Replacing text…
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {url && !working && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a local blob URL, nothing for next/image to optimise */}
          <img
            src={url}
            alt={`The photo with its text replaced by the ${targetLanguage.toUpperCase()} translation`}
            className="block max-h-80 w-full rounded-control border border-line object-contain"
          />
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm">
            <a href={url} target="_blank" rel="noreferrer" className="text-muted underline underline-offset-2">
              Open full size
            </a>
            <a href={url} download={`translated-${targetLanguage}.${extension}`} className="text-muted underline underline-offset-2">
              Download
            </a>
          </div>
          {imageUrl && aiState !== "done" && (
            <div className="mt-3">
              <Button variant="ghost" onClick={handleAiCleanup} isLoading={aiState === "working"} loadingLabel="Cleaning up with AI">
                Clean up with AI
              </Button>
            </div>
          )}
        </>
      )}
      <p role="status" aria-live="polite" className={`mt-2 text-sm ${aiState === "failed" ? "text-danger" : "text-muted"}`}>
        {aiMessage}
      </p>
    </div>
  );
}

export default TranslatedImage;
