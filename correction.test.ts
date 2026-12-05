import { beforeEach, describe, expect, it, vi } from "vitest";

import { retranslateSegment } from "@/lib/correction";

import type { TranslationResult } from "@/lib/types";

// A small but realistic result: two segments, and the full strings are
// the concatenation of them, which is what the splice logic operates on.
function baseResult(): TranslationResult {
  return {
    originalText: "cuidado piso mojado",
    translatedText: "caution wet floor",
    sourceLanguage: "es",
    targetLanguage: "en",
    segments: [
      { blockIndex: 0, originalText: "cuidado", translatedText: "caution" },
      { blockIndex: 1, originalText: "piso mojado", translatedText: "wet floor" },
    ],
  };
}

// retranslateSegment calls fetch("/api/translate"). We never want a real
// network call in a unit test, so stub the global.
function mockTranslateReturning(translatedText: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ translatedText }),
    }),
  );
}

describe("retranslateSegment", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("replaces only the corrected segment and leaves the others alone", async () => {
    mockTranslateReturning("careful");
    const updated = await retranslateSegment(baseResult(), 0, "cuidado!");

    expect(updated.segments[0]).toEqual({
      blockIndex: 0,
      originalText: "cuidado!",
      translatedText: "careful",
    });
    expect(updated.segments[1]).toEqual(baseResult().segments[1]);
  });

  it("splices the correction into the full side-by-side strings too", async () => {
    mockTranslateReturning("careful");
    const updated = await retranslateSegment(baseResult(), 0, "cuidado!");

    expect(updated.originalText).toBe("cuidado! piso mojado");
    expect(updated.translatedText).toBe("careful wet floor");
  });

  it("makes exactly one translate call, not a full re-translate", async () => {
    mockTranslateReturning("careful");
    await retranslateSegment(baseResult(), 0, "cuidado!");

    // This is the whole point of the feature: correcting one word must not
    // re-translate the image. If someone refactors this into a batch call,
    // this test is what catches it.
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("throws a usable message when the segment does not exist", async () => {
    mockTranslateReturning("careful");
    await expect(retranslateSegment(baseResult(), 99, "x")).rejects.toThrow(/no longer exists/);
  });

  it("surfaces the API's error message when the call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Service unavailable" }),
      }),
    );
    await expect(retranslateSegment(baseResult(), 0, "cuidado!")).rejects.toThrow(
      "Service unavailable",
    );
  });

  it("documents the known first-occurrence-only limitation", async () => {
    // KNOWN LIMITATION, not a bug report: the splice uses String.replace,
    // which swaps only the first match. If the same misrecognized word
    // appears twice in one image, only the first instance updates. This
    // test asserts the CURRENT behaviour deliberately, so that whoever
    // fixes it in 2.0 has to delete this test on purpose rather than
    // discovering the behaviour by accident.
    const twice: TranslationResult = {
      originalText: "salida salida",
      translatedText: "exit exit",
      sourceLanguage: "es",
      targetLanguage: "en",
      segments: [
        { blockIndex: 0, originalText: "salida", translatedText: "exit" },
        { blockIndex: 1, originalText: "salida", translatedText: "exit" },
      ],
    };
    mockTranslateReturning("way out");
    const updated = await retranslateSegment(twice, 1, "salida.");

    expect(updated.originalText).toBe("salida. salida");
  });
});
