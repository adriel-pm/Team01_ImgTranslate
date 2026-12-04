"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";

import { validateImageFile } from "@/lib/image";

interface ImageDropZoneProps {
  onImageSelected: (file: File) => void;
  children: ReactNode;
}

/**
 * Lets the user drag an image file from their computer and drop it anywhere
 * on the input area, as well as using the Upload / Camera / Paste tabs inside
 * it. A dropped file goes through the same checks as an upload (image type,
 * under 10 MB).
 *
 * This is an extra way in for mouse users. Keyboard and screen reader users
 * still have the Upload tab, so nothing depends on dragging.
 */
function ImageDropZone({ onImageSelected, children }: ImageDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  // dragenter/dragleave also fire for every child element; counting them is
  // the reliable way to know when the pointer has really left the zone.
  const depth = useRef(0);

  function hasFiles(event: DragEvent) {
    return Array.from(event.dataTransfer.types).includes("Files");
  }

  function handleDragEnter(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault(); // required, or the browser opens the file instead of dropping it here
    event.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(event: DragEvent) {
    if (!hasFiles(event)) return;
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setIsDragging(false);
  }

  function handleDrop(event: DragEvent) {
    if (!hasFiles(event)) return;
    event.preventDefault();
    depth.current = 0;
    setIsDragging(false);

    const file = Array.from(event.dataTransfer.files).find((f) => f.type.startsWith("image/")) ?? event.dataTransfer.files[0];
    if (!file) return;
    const check = validateImageFile(file);
    if (!check.valid) {
      setStatus(null);
      setError(check.error ?? "That file couldn't be used.");
      return;
    }
    setError(null);
    setStatus(`Dropped ${file.name}.`);
    onImageSelected(file);
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative rounded-control transition-colors ${isDragging ? "bg-accent-wash outline-dashed outline-2 outline-offset-4 outline-accent" : ""}`}
    >
      {children}
      {isDragging && (
        // Covers the tabs while dragging, so it's obvious where to let go.
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-control bg-paper/80">
          <p className="text-base font-medium text-ink">Drop the image to use it</p>
        </div>
      )}
      <p className="mt-3 text-sm text-muted">Or drag an image file here from your computer.</p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </div>
  );
}

export default ImageDropZone;
