"use client";

import { useEffect, useState } from "react";

import { replaceTextInImage } from "@/lib/imageTextReplacer";
import type { TextRegion } from "@/lib/textRegions";

interface TranslatedImageProps {
  file: File | null;
  regions: TextRegion[];
  /** One translation per region, same order as `regions`. */
  translations: string[];
  /** Target language code, for the download file name and the image's alt text. */
  targetLanguage: string;
}

/**
 * The photo with its original text erased and the translation written in
 * its place (lib/imageTextReplacer.ts does the work). Shown next to the
 * original photo on the Translate page.
 *
 * Runs entirely in the browser on a canvas: no upload, no extra API call.
 */
function TranslatedImage({ file, regions, translations, targetLanguage }: TranslatedImageProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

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

    const img = new Image();
    img.onload = () => {
      // Let the "Replacing text…" message paint before the canvas work starts.
      setTimeout(() => {
        if (cancelled) return;
        try {
          // Use the app's own typeface so the new text matches the interface.
          const font = getComputedStyle(document.body).fontFamily || "sans-serif";
          const canvas = replaceTextInImage(img, regions, translations, font);
          canvas.toBlob((blob) => {
            if (cancelled || !blob) return;
            resultUrl = URL.createObjectURL(blob);
            setUrl(resultUrl);
            setWorking(false);
          }, file.type === "image/png" ? "image/png" : "image/jpeg", 0.92);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Couldn't edit this image.");
          setWorking(false);
        }
      }, 30);
    };
    img.onerror = () => {
      setError("Couldn't read this image to edit it.");
      setWorking(false);
    };
    img.src = sourceUrl;

    return () => {
      cancelled = true;
      URL.revokeObjectURL(sourceUrl);
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [file, regions, translations]);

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
          <img
            src={url}
            alt={`The photo with its text replaced by the ${targetLanguage.toUpperCase()} translation`}
            className="block max-h-80 w-full rounded-control border border-line object-contain"
          />
          <div className="mt-2 flex gap-4 text-sm">
            <a href={url} target="_blank" rel="noreferrer" className="text-muted underline underline-offset-2">
              Open full size
            </a>
            <a href={url} download={`translated-${targetLanguage}.${extension}`} className="text-muted underline underline-offset-2">
              Download
            </a>
          </div>
        </>
      )}
    </div>
  );
}

export default TranslatedImage;
