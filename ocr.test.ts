import { beforeEach, describe, expect, it, vi } from "vitest";

import { extractText } from "@/lib/ocr";

describe("extractText", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the image URL to the OCR API", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    await extractText("https://example.com/sign.png");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: "https://example.com/sign.png" }),
    });
  });

  it("surfaces the API's error message when the call fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ error: "Invalid image URL" }),
      }),
    );
    await expect(extractText("bad-url")).rejects.toThrow("Invalid image URL");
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
    await expect(extractText("bad-url")).rejects.toThrow(/Couldn't extract text/);
  });
});
