/**
 * Tap-to-correct for the translated image (pure logic, no DOM, no fetch).
 *
 * Tap-to-correct fixes single words (TextBlock), but the translated image is
 * drawn per paragraph (TextRegion). When a word is corrected, the paragraph
 * it sits in has to change too, and then be translated again.
 *
 * This file works out, for every paragraph, what its text is once all current
 * corrections are applied. Undo needs nothing special: an undone word goes
 * back to its original text, so its paragraph goes back to the original too.
 */
import type { TextRegion } from "@/lib/textRegions";
import type { SegmentResult, TextBlock } from "@/lib/types";

/** True if the middle of the word lies inside the paragraph's box (with a little slack). */
function wordIsInRegion(block: TextBlock, region: TextRegion): boolean {
  const cx = block.position.x + block.position.width / 2;
  const cy = block.position.y + block.position.height / 2;
  const slack = Math.max(4, Math.min(block.position.width, block.position.height) * 0.5);
  const b = region.box;
  return cx >= b.x - slack && cx <= b.x + b.width + slack && cy >= b.y - slack && cy <= b.y + b.height + slack;
}

/** Escapes a string for use inside a regular expression. */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Replaces the first occurrence of `oldWord` in `text` with `newWord`.
 * Paragraph text and word text can differ in spacing (Japanese has no spaces;
 * a hyphenated word can be split over two lines), so if the exact word isn't
 * found we try again allowing any spacing between its characters.
 * Returns null if the word isn't in the paragraph at all.
 */
export function replaceWord(text: string, oldWord: string, newWord: string): string | null {
  if (!oldWord) return null;
  const exact = text.indexOf(oldWord);
  if (exact >= 0) return text.slice(0, exact) + newWord + text.slice(exact + oldWord.length);
  const loose = new RegExp(Array.from(oldWord.replace(/\s+/g, "")).map(escapeRegExp).join("[\\s-]*"));
  const match = loose.exec(text);
  if (!match) return null;
  return text.slice(0, match.index) + newWord + text.slice(match.index + match[0].length);
}

/**
 * The text of every paragraph with the user's corrections applied, in the
 * same order as `regions`. A paragraph with no corrections keeps its exact
 * original text, so callers can tell which paragraphs changed by comparing.
 *
 * @param regions  paragraphs from the OCR result
 * @param blocks   words from the OCR result, as Vision read them
 * @param segments the current per-word results; a corrected word's
 *                 `originalText` is the user's corrected text
 */
export function correctedRegionTexts(regions: TextRegion[], blocks: TextBlock[], segments: SegmentResult[]): string[] {
  const texts = regions.map((r) => r.text);
  const byIndex = new Map(blocks.map((b) => [b.blockIndex, b]));

  // Words in reading order, so two corrections in one paragraph apply left to right.
  const corrected = segments
    .map((s) => ({ segment: s, block: byIndex.get(s.blockIndex) }))
    .filter((c): c is { segment: SegmentResult; block: TextBlock } => !!c.block && c.segment.originalText !== c.block.text)
    .sort((a, b) => a.block.blockIndex - b.block.blockIndex);

  for (const { segment, block } of corrected) {
    const regionIndex = regions.findIndex((r) => wordIsInRegion(block, r));
    if (regionIndex < 0) continue;
    const next = replaceWord(texts[regionIndex], block.text, segment.originalText);
    if (next !== null) texts[regionIndex] = next;
  }
  return texts;
}
