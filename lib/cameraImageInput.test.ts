import { describe, expect, it } from "vitest";

import { CameraImageInput } from "@/lib/cameraImageInput";
import { ImageInput } from "@/lib/imageInput";

function fakeFile(type: string, sizeBytes = 1_000, name = "capture-1.jpg"): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("CameraImageInput", () => {
  const input = new CameraImageInput();

  it("is an ImageInput, so it inherits the shared validation", () => {
    expect(input).toBeInstanceOf(ImageInput);
  });

  it("accepts a normal capture and announces it", () => {
    const file = fakeFile("image/jpeg");
    const result = input.accept(file);

    expect(result).toEqual({ ok: true, file, announcement: "Photo captured." });
  });

  it("rejects a zero-byte capture with the camera's message (its own override)", () => {
    // The parent class alone would accept this: 0 bytes is under the size limit.
    const result = input.accept(fakeFile("image/jpeg", 0));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/camera didn't return an image/);
  });

  it("still applies the parent's checks through super.accept()", () => {
    const tooBig = input.accept(fakeFile("image/jpeg", 11 * 1024 * 1024));
    const nothing = input.accept(null);

    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.message).toMatch(/10MB/);
    expect(nothing.ok).toBe(false);
    if (!nothing.ok) expect(nothing.message).toMatch(/camera didn't return an image/);
  });
});
