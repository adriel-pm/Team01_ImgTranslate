"use client";

import { useEffect, useState } from "react";

import { ClipboardImageInput } from "@/lib/clipboardImageInput";

interface ClipboardPasteProps {
  onImageSelected: (file: File) => void;
}

// One shared instance is enough: the class holds no state, it only decides
// whether a pasted file is acceptable and what to say about it.
const imageInput = new ClipboardImageInput();

function ClipboardPaste({ onImageSelected }: ClipboardPasteProps) {
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;

      const imageItem = Array.from(items).find((item) => item.type.startsWith("image/"));

      // accept() handles "no image on the clipboard" (nothing found, or the
      // browser could not turn it into a file) as well as the format and size
      // rules, using the wording in ClipboardImageInput.
      const result = imageInput.accept(imageItem?.getAsFile());

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setError(null);
      setStatusMessage(result.announcement);
      onImageSelected(result.file);
    }

    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [onImageSelected]);

  return (
    <div className="rounded-control border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
      Copy an image, then press Ctrl+V (Cmd+V on Mac) anywhere on this page.
      {error && (
        <p role="alert" className="mt-2 text-danger">
          {error}
        </p>
      )}
      {/* Visually hidden -- announces success to screen reader users, who
          wouldn't otherwise know the paste worked since nothing visible
          changes on this tab once the image is handed off to the parent. */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </div>
  );
}

export default ClipboardPaste;
