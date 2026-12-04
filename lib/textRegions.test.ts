import { describe, expect, it } from "vitest";

import {
  fitText,
  isCJK,
  isVerticalText,
  regionsFromVision,
  replacementAngle,
  wrapText,
  type TextRegion,
} from "@/lib/textRegions";

// A fake measure: every character is 10px wide at size 10, scaling with size.
const measureAt = (s: string, size: number) => s.length * size;

function symbol(text: string, x: number, y: number, w: number, h: number, breakType?: string) {
  return {
    text,
    boundingBox: { vertices: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }] },
    property: breakType ? { detectedBreak: { type: breakType } } : undefined,
  };
}

describe("isCJK", () => {
  it("recognises Japanese and rejects English", () => {
    expect(isCJK("いったい何が起きているんだ？")).toBe(true);
    expect(isCJK("What is happening?")).toBe(false);
  });
});

describe("regionsFromVision", () => {
  it("joins English words with spaces and Japanese lines without them", () => {
    const fullText = {
      pages: [
        {
          blocks: [
            {
              paragraphs: [
                {
                  boundingBox: { vertices: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 20 }, { x: 0, y: 20 }] },
                  words: [
                    { symbols: [symbol("H", 0, 0, 10, 20), symbol("i", 10, 0, 10, 20, "SPACE")] },
                    { symbols: [symbol("y", 30, 0, 10, 20), symbol("o", 40, 0, 10, 20), symbol("u", 50, 0, 10, 20, "LINE_BREAK")] },
                  ],
                },
                {
                  boundingBox: { vertices: [{ x: 200, y: 0 }, { x: 230, y: 0 }, { x: 230, y: 120 }, { x: 200, y: 120 }] },
                  words: [
                    { symbols: [symbol("お", 200, 0, 30, 30), symbol("前", 200, 30, 30, 30), symbol("は", 200, 60, 30, 30, "LINE_BREAK")] },
                    { symbols: [symbol("誰", 200, 90, 30, 30)] },
                  ],
                },
              ],
            },
          ],
        },
      ],
    };
    const regions = regionsFromVision(fullText);
    expect(regions.length).toBe(2);
    expect(regions[0].text).toBe("Hi you");
    expect(regions[1].text).toBe("お前は誰");
    expect(regions[0].glyphBoxes.length).toBe(5);
  });

  it("returns nothing for an image with no text", () => {
    expect(regionsFromVision(undefined)).toEqual([]);
    expect(regionsFromVision({ pages: [] })).toEqual([]);
  });
});

describe("isVerticalText", () => {
  it("treats a tall column of square Japanese characters as vertical", () => {
    const glyphs = [0, 30, 60, 90].map((y) => ({ x: 0, y, width: 30, height: 30 }));
    expect(isVerticalText(true, glyphs, { x: 0, y: 0, width: 30, height: 120 })).toBe(true);
  });

  it("never treats Latin text as vertical", () => {
    const glyphs = [0, 30, 60, 90].map((y) => ({ x: 0, y, width: 30, height: 30 }));
    expect(isVerticalText(false, glyphs, { x: 0, y: 0, width: 30, height: 120 })).toBe(false);
  });
});

describe("replacementAngle", () => {
  const base: TextRegion = {
    regionIndex: 0, text: "x", corners: [], box: { x: 0, y: 0, width: 1, height: 1 }, glyphBoxes: [], angle: 0, vertical: false,
  };
  it("keeps a slight tilt, flattens vertical columns", () => {
    expect(replacementAngle({ ...base, angle: 12 })).toBe(12);
    expect(replacementAngle({ ...base, angle: 90, vertical: true })).toBe(0);
  });
});

describe("wrapText and fitText", () => {
  it("wraps on spaces for English and between characters for Japanese", () => {
    expect(wrapText("one two three", 70, (s) => s.length * 10)).toEqual(["one two", "three"]);
    expect(wrapText("お前は誰だ", 30, (s) => s.length * 10)).toEqual(["お前は", "誰だ"]);
  });

  it("finds the largest size that fits, and never exceeds the cap", () => {
    const fitted = fitText("Who are you?", 120, 60, measureAt, 40);
    // At 10px "Who are you?" is 120px wide: fits on one line, 11.5px tall.
    // Bigger sizes need two lines: "Who are" (7 chars) + "you?" -> size 17 fits 7*17=119 wide, 2*17*1.15=39 tall.
    expect(fitted.fontSize).toBe(17);
    expect(fitted.lines).toEqual(["Who are", "you?"]);
    expect(fitText("Hi", 1000, 1000, measureAt, 24).fontSize).toBe(24);
  });
});
