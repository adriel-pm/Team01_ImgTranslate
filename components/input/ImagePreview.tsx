"use client";

import { useEffect, useState, type ReactNode } from "react";

interface ImagePreviewProps {
  file: File | null;
  onRemove: () => void;
  // Overlays drawn on top of the image (the OCR boxes and the tap-to-correct
  // targets). They go inside the image's own box, not around the whole
  // preview: if they also covered the "Remove image" link below, the boxes
  // would be scaled to the wrong height and drift off the words.
  children?: ReactNode;
}

function ImagePreview({ file, onRemove, children }: ImagePreviewProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl); // avoid leaking memory on every new pick
  }, [file]);

  if (!file || !url) return null;

  return (
    <div className="mt-6">
      {/* relative: the overlays use absolute inset-0, so they match this box
          exactly. object-contain letterboxes the photo the same way the
          overlays' SVG viewBox does, so the boxes line up at any size. */}
      <div className="relative">
        <img
          src={url}
          alt="Selected"
          className="block max-h-80 w-full rounded-control border border-line object-contain"
        />
        {children}
      </div>
      <button onClick={onRemove} className="mt-2 text-sm text-muted underline underline-offset-2">
        Remove image
      </button>
    </div>
  );
}

export default ImagePreview;
