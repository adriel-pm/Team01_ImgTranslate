import { validateImageFile } from "@/lib/image";

/**
 * ImageInput (CLS-001 in the CIS 453 class diagram).
 *
 * The CRC card for ImageInput says one class should "accept an image from the
 * camera, an upload, or the clipboard" and "validate format and size". In the
 * app those three ways of getting an image are three different React components
 * (FileUpload, CameraCapture, ClipboardPaste). This file is the shared part: one
 * abstract class that holds the single validation path, and three small
 * subclasses (one per input method) that say what is different about each.
 *
 * Why a class and not another function: the three inputs must behave the same
 * way (same size limit, same formats, same result shape) and differ only in the
 * words they use. An abstract class makes that a rule the compiler enforces: a
 * new input method cannot be added without saying what its messages are.
 *
 * This is a plain class, not a React component. The team convention against
 * class components (Conventions section 3) is about components; logic that has
 * no JSX is free to be a class.
 */

/**
 * What accept() returns. A discriminated union: check `ok` first and TypeScript
 * narrows the rest, so `result.message` only exists when `ok` is false and
 * `result.file` only exists when it is true.
 */
export type ImageInputResult =
  | { ok: true; file: File; announcement: string }
  | { ok: false; message: string };

export abstract class ImageInput {
  /**
   * What to tell the user when no image arrived at all (nothing selected, an
   * empty clipboard, a failed capture). Each input method words this
   * differently, so every subclass must provide it.
   */
  protected abstract emptyMessage(): string;

  /**
   * What a screen reader should hear once an image was accepted. Needed because
   * nothing visible changes on the input tab after the image is handed to the
   * parent. Each subclass words this differently.
   */
  protected abstract successAnnouncement(file: File): string;

  /**
   * The one validation path shared by every input method (the "template
   * method"). Subclasses do not copy it. They only supply the two messages
   * above, and may override accept() to add a check of their own before
   * calling super.accept().
   *
   * @param file whatever the input method produced, or nothing
   */
  accept(file: File | null | undefined): ImageInputResult {
    if (!file) {
      return { ok: false, message: this.emptyMessage() };
    }

    const check = validateImageFile(file);
    if (!check.valid) {
      return { ok: false, message: check.error ?? "That file couldn't be used." };
    }

    return { ok: true, file, announcement: this.successAnnouncement(file) };
  }
}
