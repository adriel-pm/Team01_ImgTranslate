import { describe, expect, it } from "vitest";

import { FileImageInput } from "@/lib/fileImageInput";
import { ImageInput } from "@/lib/imageInput";

function fakeFile(type: string, sizeBytes = 1_000, name = "photo.png"): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("FileImageInput", () => {
  const input = new FileImageInput();

  it("is an ImageInput, so it inherits the shared validation", () => {
    expect(input).toBeInstanceOf(ImageInput);
  });

  it("accepts a valid image and announces the file name", () => {
    const file = fakeFile("image/png", 1_000, "menu.png");
    const result = input.accept(file);

    expect(result).toEqual({ ok: true, file, announcement: "Selected menu.png." });
  });

  it("tells the user to choose a file when none was selected", () => {
    const result = input.accept(null);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toBe("No file was selected. Choose an image to upload.");
  });

  it("rejects an unsupported type and a too-large file", () => {
    const wrongType = input.accept(fakeFile("application/pdf"));
    const tooBig = input.accept(fakeFile("image/jpeg", 11 * 1024 * 1024));

    expect(wrongType.ok).toBe(false);
    expect(tooBig.ok).toBe(false);
  });
});
