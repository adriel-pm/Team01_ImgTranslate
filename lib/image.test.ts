import { describe, expect, it } from "vitest";

import { validateImageFile } from "@/lib/image";

// A File we can construct in jsdom without touching the filesystem.
function fakeFile(type: string, sizeBytes: number): File {
  const file = new File(["x"], "photo", { type });
  // File.size is read-only, so redefine it rather than trying to build a
  // 10MB buffer in memory just to test a size check.
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("validateImageFile", () => {
  it("accepts a normal JPEG", () => {
    expect(validateImageFile(fakeFile("image/jpeg", 1_000_000)).valid).toBe(true);
  });

  it("rejects an unsupported type with a message the user can act on", () => {
    const result = validateImageFile(fakeFile("application/pdf", 1_000));
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/JPEG/);
  });

  it("rejects a file over the 10MB limit", () => {
    const result = validateImageFile(fakeFile("image/png", 11 * 1024 * 1024));
    expect(result.valid).toBe(false);
  });

  it("accepts a file exactly at the limit", () => {
    // Boundary case: the check is `>` not `>=`, and this test is what
    // stops someone "tidying" that into `>=` later.
    expect(validateImageFile(fakeFile("image/png", 10 * 1024 * 1024)).valid).toBe(true);
  });
});