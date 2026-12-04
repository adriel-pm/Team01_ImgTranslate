/**
 * Text regions: the "paragraph" level of what Google Vision finds in a photo.
 *
 * The rest of the app works with single words (TextBlock in lib/types.ts),
 * which is right for tap-to-correct. Replacing text inside the image needs a
 * bigger unit: one speech bubble, one line of a sign. Translating word by word
 * would give nonsense, and Japanese has no spaces, so Vision's "words" there
 * are often single characters.
 *
 * This file is pure logic (no DOM, no fetch), so both the /api/ocr route and
 * the browser can use it, and it can be unit tested on its own.
 */
import type { OCRResult, TranslationResult } from "@/lib/types";

/** A point in image pixels. */
export interface Point {
  x: number;
  y: number;
}

/** An axis-aligned box in image pixels. Same shape as BoundingBox in lib/types.ts. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One paragraph of text in the photo: what it says and exactly where its ink is. */
export interface TextRegion {
  regionIndex: number;
  /** The paragraph's text, with spaces only where the language uses them. */
  text: string;
  /** The paragraph's corners as Vision reports them (4 points, may be rotated). */
  corners: Point[];
  /** Axis-aligned box around the whole paragraph. */
  box: Box;
  /** One box per character. These are what gets erased, so the erase is tight. */
  glyphBoxes: Box[];
  /** Angle of the text baseline in degrees (0 = normal horizontal text). */
  angle: number;
  /** True for top-to-bottom columns (Japanese and Chinese manga, signs). */
  vertical: boolean;
}

// ---- Vision response shapes (only the fields we read) ---------------------
interface VisionVertex {
  x?: number;
  y?: number;
}
interface VisionBounding {
  vertices?: VisionVertex[];
}
interface VisionSymbol {
  text?: string;
  boundingBox?: VisionBounding;
  property?: { detectedBreak?: { type?: string } };
}
interface VisionWord {
  symbols?: VisionSymbol[];
}
interface VisionParagraph {
  boundingBox?: VisionBounding;
  words?: VisionWord[];
}
interface VisionBlock {
  paragraphs?: VisionParagraph[];
}
export interface VisionFullText {
  pages?: { blocks?: VisionBlock[] }[];
}

/** True if the text is mostly Chinese, Japanese or Korean characters. */
export function isCJK(text: string): boolean {
  const letters = text.replace(/[\s\p{P}\p{S}\d]/gu, "");
  if (!letters) return false;
  const cjk = letters.match(/[぀-ヿ㐀-鿿豈-﫿가-힯ｦ-ﾟ]/g) ?? [];
  return cjk.length / letters.length > 0.5;
}

function toPoints(bounding?: VisionBounding): Point[] {
  return (bounding?.vertices ?? []).map((v) => ({ x: v.x ?? 0, y: v.y ?? 0 }));
}

/** Smallest axis-aligned box around some points. */
export function boxAround(points: Point[]): Box {
  if (points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Turns Vision's fullTextAnnotation into TextRegions, one per paragraph.
 *
 * Spaces: Vision marks the break after each symbol (SPACE, LINE_BREAK, ...).
 * For Latin text a line break means a space; for Japanese and Chinese it
 * doesn't, otherwise the translator gets "こ ん に ち は".
 */
export function regionsFromVision(fullText: VisionFullText | undefined | null): TextRegion[] {
  const regions: TextRegion[] = [];
  for (const page of fullText?.pages ?? []) {
    for (const block of page.blocks ?? []) {
      for (const paragraph of block.paragraphs ?? []) {
        const symbols = (paragraph.words ?? []).flatMap((w) => w.symbols ?? []);
        if (symbols.length === 0) continue;

        const raw = symbols.map((s) => s.text ?? "").join("");
        const cjk = isCJK(raw);
        let text = "";
        for (const symbol of symbols) {
          text += symbol.text ?? "";
          const breakType = symbol.property?.detectedBreak?.type;
          if (breakType === "SPACE" || breakType === "SURE_SPACE") text += " ";
          else if (breakType === "EOL_SURE_SPACE" || breakType === "LINE_BREAK") text += cjk ? "" : " ";
          else if (breakType === "HYPHEN") text += "";
        }
        text = text.replace(/\s+/g, " ").trim();
        if (!text) continue;

        const corners = toPoints(paragraph.boundingBox);
        const glyphBoxes = symbols.map((s) => boxAround(toPoints(s.boundingBox))).filter((b) => b.width > 0 && b.height > 0);
        const box = boxAround(corners.length ? corners : glyphBoxes.flatMap((b) => [{ x: b.x, y: b.y }, { x: b.x + b.width, y: b.y + b.height }]));

        regions.push({
          regionIndex: regions.length,
          text,
          corners,
          box,
          glyphBoxes,
          angle: baselineAngle(corners),
          vertical: isVerticalText(cjk, glyphBoxes, box),
        });
      }
    }
  }
  return regions;
}

/**
 * Angle of the text's baseline, from the first two corners (Vision lists them
 * clockwise starting at the text's own top-left). Normalised to -180..180.
 */
export function baselineAngle(corners: Point[]): number {
  if (corners.length < 2) return 0;
  const [a, b] = corners;
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

/**
 * Japanese/Chinese written in columns. We can't trust the corner order for
 * this (Vision reports it differently in different cases), so we look at the
 * characters themselves: in a column they stack, so the paragraph is much
 * taller than one character is wide, and each character is roughly square.
 */
export function isVerticalText(cjk: boolean, glyphs: Box[], box: Box): boolean {
  if (!cjk || glyphs.length < 2) return false;
  const glyphWidths = glyphs.map((g) => g.width).sort((a, b) => a - b);
  const typical = glyphWidths[Math.floor(glyphWidths.length / 2)];
  // Stacked: the column is at least ~1.8 characters taller than it is wide,
  // and the paragraph is no wider than a few columns of characters.
  return box.height > box.width * 1.3 && box.width < typical * 6;
}

/**
 * How the replacement text should be rotated. Normal and slightly tilted text
 * (a sign photographed at an angle) keeps its angle. Vertical Japanese columns
 * become horizontal lines, because Latin text set in a column is unreadable;
 * this is what professional manga translations do too.
 */
export function replacementAngle(region: TextRegion): number {
  if (region.vertical) return 0;
  return Math.abs(region.angle) <= 45 ? region.angle : 0;
}

/**
 * Splits text into lines that fit a width, using `measure` to get each
 * candidate line's width. Languages without spaces wrap between characters.
 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const noSpaces = isCJK(text);
  const units = noSpaces ? Array.from(text.replace(/\s+/g, "")) : text.split(/\s+/).filter(Boolean);
  const joiner = noSpaces ? "" : " ";
  const lines: string[] = [];
  let line = "";
  for (const unit of units) {
    const candidate = line ? line + joiner + unit : unit;
    if (measure(candidate) <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = unit;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export interface FittedText {
  fontSize: number;
  lines: string[];
  lineHeight: number;
}

/**
 * Finds the largest font size at which `text` fits inside width x height,
 * wrapped onto as many lines as needed. `measureAt(s, size)` returns the
 * width of string s at that font size. Never goes above maxSize (so short
 * text doesn't come out huge) or below minSize.
 */
export function fitText(
  text: string,
  width: number,
  height: number,
  measureAt: (s: string, size: number) => number,
  maxSize: number,
  minSize = 6,
  lineSpacing = 1.15,
): FittedText {
  const fits = (size: number) => {
    const lines = wrapText(text, width, (s) => measureAt(s, size));
    const tooWide = lines.some((l) => measureAt(l, size) > width);
    return { ok: !tooWide && lines.length * size * lineSpacing <= height, lines };
  };
  let lo = minSize;
  let hi = Math.max(minSize, Math.floor(maxSize));
  let best = { fontSize: minSize, lines: fits(minSize).lines, lineHeight: minSize * lineSpacing };
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const attempt = fits(mid);
    if (attempt.ok) {
      best = { fontSize: mid, lines: attempt.lines, lineHeight: mid * lineSpacing };
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}

/** True if two boxes overlap (touching edges don't count). */
export function boxesOverlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Typical character size in a region: the median of each glyph's shorter side. */
export function typicalGlyphSize(region: TextRegion): number {
  const sizes = region.glyphBoxes.map((g) => Math.min(g.width, g.height)).sort((a, b) => a - b);
  if (sizes.length === 0) return Math.max(8, Math.min(region.box.width, region.box.height));
  return sizes[Math.floor(sizes.length / 2)];
}

// ---- types shared with the OCR and translate routes ----------------------

/** What /api/ocr returns: the usual OCRResult plus paragraph regions. */
export type OCRResultWithRegions = OCRResult & { regions?: TextRegion[] };

/** What /api/translate returns when regions were sent: one translation per region, same order. */
export type TranslationResultWithRegions = TranslationResult & { regionTranslations?: string[] };
