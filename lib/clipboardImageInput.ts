import { ImageInput } from "@/lib/imageInput";

/**
 * The "Paste" input method: an image copied to the clipboard (Ctrl+V / Cmd+V).
 * Used by components/input/ClipboardPaste.tsx.
 *
 * Before this class existed, a pasted image skipped the format and size checks
 * that uploads went through. Now it uses the same ones, because it shares the
 * validation in ImageInput.
 */
export class ClipboardImageInput extends ImageInput {
  protected emptyMessage(): string {
    return "No image found on your clipboard. Copy an image, then press Ctrl+V (or Cmd+V) here.";
  }

  protected successAnnouncement(): string {
    // Same wording ClipboardPaste has always announced to screen readers.
    return "Image pasted from clipboard.";
  }
}
