import { ImageInput, type ImageInputResult } from "@/lib/imageInput";

/**
 * The "Camera" input method: a still frame captured from the live camera.
 * Used by components/input/CameraCapture.tsx.
 *
 * Unlike the other two methods, this one overrides accept() itself. A capture
 * can come back as a zero-byte file when the camera has not delivered a frame
 * yet. That file would pass the type and size checks (0 bytes is under the
 * limit) and then fail later in OCR with a confusing error, so we reject it
 * here and then hand everything else to the shared checks in the parent class.
 */
export class CameraImageInput extends ImageInput {
  protected emptyMessage(): string {
    return "The camera didn't return an image. Try again, or use the Upload tab.";
  }

  protected successAnnouncement(): string {
    return "Photo captured.";
  }

  // Overrides ImageInput.accept(): same signature, extra rule first, then super.
  accept(file: File | null | undefined): ImageInputResult {
    if (file && file.size === 0) {
      return { ok: false, message: this.emptyMessage() };
    }
    return super.accept(file);
  }
}
