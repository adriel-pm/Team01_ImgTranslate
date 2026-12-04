import { describe, expect, it } from "vitest";

import { ImageInput } from "@/lib/imageInput";

// ImageInput is abstract, so it cannot be created directly. This tiny subclass
// supplies the two messages and nothing else, which lets us test the shared
// behaviour in the parent class on its own.
class TestInput extends ImageInput {
  protected emptyMessage(): string {
    return "empty";
  }

  protected successAnnouncement(file: File): string {
    return `ok:${file.name}`;
  }
}

// A File we can build without a real 10MB buffer.
function fakeFile(type: string, sizeBytes = 1_000, name = "photo"): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("ImageInput (shared behaviour)", () => {
  const input = new TestInput();

  it("accepts a valid image and returns the same file plus the subclass's announcement", () => {
    const file = fakeFile("image/png", 1_000, "sign.png");
    const result = input.accept(file);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.file).toBe(file);
      expect(result.announcement).toBe("ok:sign.png");
    }
  });

  it("uses the subclass's message when nothing arrived (null and undefined)", () => {
    expect(input.accept(null)).toEqual({ ok: false, message: "empty" });
    expect(input.accept(undefined)).toEqual({ ok: false, message: "empty" });
  });

  it("rejects an unsupported type with the validator's message", () => {
    const result = input.accept(fakeFile("application/pdf"));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/JPEG/);
  });

  it("rejects a file over 10MB", () => {
    const result = input.accept(fakeFile("image/jpeg", 11 * 1024 * 1024));

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/10MB/);
  });

  it("accepts a file exactly at the 10MB limit", () => {
    // Boundary case: the limit is inclusive, same as validateImageFile.
    expect(input.accept(fakeFile("image/png", 10 * 1024 * 1024)).ok).toBe(true);
  });
});
