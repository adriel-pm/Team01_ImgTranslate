import { ImageInput } from "@/lib/imageInput";

/**
 * The "Upload" input method: the user picks an image file from their device.
 * Used by components/input/FileUpload.tsx.
 *
 * Inherits all validation from ImageInput. Only the wording is specific here.
 */
export class FileImageInput extends ImageInput {
  protected emptyMessage(): string {
    return "No file was selected. Choose an image to upload.";
  }

  protected successAnnouncement(file: File): string {
    // The file name tells a screen reader user which image they just picked.
    return `Selected ${file.name}.`;
  }
}
