"use client";

import { useRef, useState, type ChangeEvent } from "react";

import { FileImageInput } from "@/lib/fileImageInput";

interface FileUploadProps {
  onImageSelected: (file: File) => void;
}

// One shared instance is enough: the class holds no state, it only decides
// whether a file is acceptable and what to say about it.
const imageInput = new FileImageInput();

function FileUpload({ onImageSelected }: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    // Allow the same file to be selected again.
    event.target.value = "";

    // Closing the picker without choosing anything is not an error, so we stay quiet.
    if (!file) return;

    // Validation and wording live in FileImageInput (lib/fileImageInput.ts).
    const result = imageInput.accept(file);

    if (!result.ok) {
      setError(result.message);
      setStatusMessage(null);
      return;
    }

    setError(null);
    setStatusMessage(result.announcement);

    // The Translate page handles saving the image.
    onImageSelected(result.file);
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="min-h-touch w-full rounded-control border border-dashed border-line px-4 py-8 text-sm text-muted hover:border-accent"
      >
        Click to choose an image
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/bmp,image/heic"
        onChange={handleChange}
        className="hidden"
      />

      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}

      {/* Visually hidden: tells screen reader users which file was picked,
          since nothing on this tab changes once the image goes to the parent. */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </div>
  );
}

export default FileUpload;
