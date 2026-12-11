import { describe, expect, it } from "vitest";

import { ClipboardImageInput } from "@/lib/clipboardImageInput";
import { ImageInput } from "@/lib/imageInput";

function fakeFile(type: string, sizeBytes = 1_000, name = "image.png"): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("ClipboardImageInput", () => {
  const input = new ClipboardImageInput();

  it("is an ImageInput, so it inherits the shared validation", () => {
    expect(input).toBeInstanceOf(ImageInput);
  });

  it("accepts a pasted screenshot and announces it", () => {
    const file = fakeFile("image/png");
    const result = input.accept(file);

    expect(result).toEqual({ ok: true, file, announcement: "Image pasted from clipboard." });
  });

  it("explains how to paste when the clipboard has no image", () => {
    const result = input.accept(undefined);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/No image found on your clipboard/);
  });

  it("applies the same format rule as uploads, which pasted images used to skip", () => {
    // image/gif starts with "image/" so the old paste code let it through.
    const result = input.accept(fakeFile("image/gif"));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/JPEG/);
  });
});
