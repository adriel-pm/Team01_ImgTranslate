import { describe, expect, it } from "vitest";

import { localeFor, pickBrowserVoice, pickCloudVoice, splitForSynthesis } from "@/lib/speech";

describe("localeFor", () => {
  it("maps picker codes to voice locales", () => {
    expect(localeFor("en")).toBe("en-US");
    expect(localeFor("es")).toBe("es-US");
    expect(localeFor("zh")).toBe("cmn-CN");
    expect(localeFor("es-ES")).toBe("es-ES");
  });
});

describe("pickCloudVoice", () => {
  const voices = [
    { name: "es-US-Standard-A", languageCodes: ["es-US"] },
    { name: "es-US-Neural2-B", languageCodes: ["es-US"] },
    { name: "es-US-Chirp3-HD-Aoede", languageCodes: ["es-US"] },
    { name: "es-ES-Chirp3-HD-Achernar", languageCodes: ["es-ES"] },
  ];

  it("prefers the most natural voice in the preferred locale", () => {
    expect(pickCloudVoice(voices, "es")?.name).toBe("es-US-Chirp3-HD-Aoede");
  });

  it("falls back to another locale of the same language, or nothing", () => {
    expect(pickCloudVoice(voices.slice(3), "es")?.name).toBe("es-ES-Chirp3-HD-Achernar");
    expect(pickCloudVoice(voices, "ja")).toBe(null);
  });
});

describe("splitForSynthesis", () => {
  it("keeps short text in one piece and splits long text at sentence ends", () => {
    expect(splitForSynthesis("Hello there.")).toEqual(["Hello there."]);
    const long = "One sentence here. ".repeat(10);
    const pieces = splitForSynthesis(long, 60);
    expect(pieces.every((p) => new TextEncoder().encode(p).length <= 60)).toBe(true);
    expect(pieces.join(" ").replace(/\s+/g, " ")).toBe(long.trim());
  });
});

describe("pickBrowserVoice", () => {
  it("chooses a natural-sounding voice over the default one", () => {
    const voices = [
      { name: "eSpeak English", lang: "en-US", localService: true },
      { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US", localService: false },
    ];
    expect(pickBrowserVoice(voices, "en")?.name).toMatch(/Natural/);
  });
});
