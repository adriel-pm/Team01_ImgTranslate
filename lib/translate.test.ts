import { beforeEach, describe, expect, it, vi } from "vitest";

import { translateOcrResult } from "@/lib/translate";

import type { OCRResult } from "@/lib/types";

const ocr: OCRResult = {
  rawText: "hola",
  blocks: [
    {
      text: "hola",
      confidence: 0.98,
      blockIndex: 0,
      position: { x: 0, y: 0, width: 10, height: 10 },
    },
  ],
  detectedLanguage: "es",
  overallConfidence: 0.98,
};

describe("translateOcrResult", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes the detected source language through to the API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    await translateOcrResult(ocr, "en");

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.sourceLanguage).toBe("es");
    expect(body.targetLanguage).toBe("en");
  });

  it("sends undefined rather than null when no language was detected", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    await translateOcrResult({ ...ocr, detectedLanguage: null }, "en");

    // Google's API rejects an explicit null source. JSON.stringify drops
    // undefined keys entirely, which is the behaviour we want.
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect("sourceLanguage" in body).toBe(false);
  });

  it("throws the server's message on a failed response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Quota exceeded" }) }),
    );
    await expect(translateOcrResult(ocr, "en")).rejects.toThrow("Quota exceeded");
  });

  it("falls back to a friendly message when the error body is unparseable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => {
          throw new Error("not json");
        },
      }),
    );
    await expect(translateOcrResult(ocr, "en")).rejects.toThrow(/Couldn't translate/);
  });
});
