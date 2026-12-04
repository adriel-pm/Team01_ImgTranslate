/**
 * Replaces the text inside an image with its translation, in the browser.
 *
 * For each paragraph (TextRegion) it:
 *   1. erases the original characters: only the pixels under each character,
 *      slightly enlarged so anti-aliased edges go too;
 *   2. fills those pixels with the surrounding background. On a flat
 *      background (a speech bubble, a plain sign) that is a solid fill and
 *      the result is perfectly clean. On a textured background (a photo,
 *      artwork behind sound effects) the hole is filled in from its edges
 *      inwards, which looks like a soft blur;
 *   3. finds the space the new text may use: the whole speech bubble when
 *      there is one, otherwise the original paragraph's box, and never a box
 *      that overlaps another paragraph;
 *   4. writes the translation in the original text colour, at the largest
 *      size that fits but no bigger than the original characters, rotated
 *      to the original angle (vertical Japanese columns become horizontal
 *      lines; see replacementAngle in lib/textRegions.ts).
 *
 * Everything runs on a <canvas>, so the photo never leaves the device for
 * this step and it costs no API calls.
 */
import {
  boxesOverlap,
  fitText,
  replacementAngle,
  typicalGlyphSize,
  type Box,
  type TextRegion,
} from "@/lib/textRegions";

type RGB = [number, number, number];

interface RegionPaint {
  background: RGB;
  ink: RGB;
  flat: boolean;
  maskBox: Box;
}

const FLAT_SPREAD = 14; // average colour spread below which a background counts as flat
const INK_DISTANCE = 70; // how different from the background a pixel must be to count as ink

function colourDistance(a: RGB, b: RGB): number {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function clampBox(box: Box, width: number, height: number): Box {
  const x = Math.max(0, Math.floor(box.x));
  const y = Math.max(0, Math.floor(box.y));
  const right = Math.min(width, Math.ceil(box.x + box.width));
  const bottom = Math.min(height, Math.ceil(box.y + box.height));
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

function grow(box: Box, by: number): Box {
  return { x: box.x - by, y: box.y - by, width: box.width + 2 * by, height: box.height + 2 * by };
}

/**
 * Draws `source` with every region's text replaced by `translations[i]`.
 * Returns a canvas at the image's full resolution.
 *
 * `cleanSource` is optional: the same photo repainted by an AI image model
 * with all text removed (/api/repaint). When given, text on busy backgrounds
 * is filled from it instead of our soft edge-in fill. Only the pixels under
 * the text are taken from it, so the rest of the photo stays untouched.
 */
export function replaceTextInImage(
  source: HTMLImageElement,
  regions: TextRegion[],
  translations: string[],
  fontFamily = "sans-serif",
  cleanSource?: HTMLImageElement,
): HTMLCanvasElement {
  const width = source.naturalWidth;
  const height = source.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("This browser can't edit images.");
  ctx.drawImage(source, 0, 0);

  const image = ctx.getImageData(0, 0, width, height);
  const px = image.data;
  const at = (x: number, y: number) => (y * width + x) * 4;
  const rgbAt = (i: number): RGB => [px[i], px[i + 1], px[i + 2]];

  // The AI-cleaned photo, stretched to the original's exact size (image
  // models sometimes return a slightly different resolution).
  let clean: Uint8ClampedArray | null = null;
  if (cleanSource) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const cctx = c.getContext("2d", { willReadFrequently: true });
    if (cctx) {
      cctx.drawImage(cleanSource, 0, 0, width, height);
      clean = cctx.getImageData(0, 0, width, height).data;
    }
  }

  // ---- 1. the erase mask: 0 = keep, n = belongs to region n-1 -------------
  const mask = new Int32Array(width * height);
  const paints: RegionPaint[] = [];
  for (const region of regions) {
    const glyph = typicalGlyphSize(region);
    const pad = Math.max(2, Math.round(glyph * 0.18));
    const boxes = region.glyphBoxes.length ? region.glyphBoxes : [region.box];
    let maskBox: Box | null = null;
    for (const g of boxes) {
      const b = clampBox(grow(g, pad), width, height);
      for (let y = b.y; y < b.y + b.height; y++) {
        for (let x = b.x; x < b.x + b.width; x++) mask[y * width + x] = region.regionIndex + 1;
      }
      maskBox = maskBox
        ? boxAroundBoxes(maskBox, b)
        : b;
    }
    paints.push({ background: [255, 255, 255], ink: [0, 0, 0], flat: true, maskBox: maskBox ?? region.box });
  }

  // ---- 2. background, ink colour, then fill --------------------------------
  regions.forEach((region, i) => {
    const paint = paints[i];
    const glyph = typicalGlyphSize(region);
    const ring = Math.max(3, Math.round(glyph * 0.4));
    const outer = clampBox(grow(paint.maskBox, ring), width, height);

    // Background = unmasked pixels around and between the characters.
    const r: number[] = [];
    const g: number[] = [];
    const b: number[] = [];
    const step = Math.max(1, Math.floor(Math.sqrt((outer.width * outer.height) / 6000)));
    for (let y = outer.y; y < outer.y + outer.height; y += step) {
      for (let x = outer.x; x < outer.x + outer.width; x += step) {
        if (mask[y * width + x] !== 0) continue;
        const k = at(x, y);
        r.push(px[k]);
        g.push(px[k + 1]);
        b.push(px[k + 2]);
      }
    }
    const bg: RGB = [median(r), median(g), median(b)];
    const spread =
      r.length === 0
        ? 0
        : r.reduce((sum, _v, j) => sum + colourDistance([r[j], g[j], b[j]], bg), 0) / r.length / 3;
    paint.background = bg;
    paint.flat = spread < FLAT_SPREAD;

    // Remember the original colours under the mask before we fill it: the
    // text colour is worked out from them afterwards.
    const mb = paint.maskBox;
    const original: RGB[] = [];
    for (let y = mb.y; y < mb.y + mb.height; y++) {
      for (let x = mb.x; x < mb.x + mb.width; x++) {
        if (mask[y * width + x] === region.regionIndex + 1) original.push(rgbAt(at(x, y)));
      }
    }

    if (paint.flat) {
      for (let y = mb.y; y < mb.y + mb.height; y++) {
        for (let x = mb.x; x < mb.x + mb.width; x++) {
          if (mask[y * width + x] !== region.regionIndex + 1) continue;
          const k = at(x, y);
          px[k] = bg[0];
          px[k + 1] = bg[1];
          px[k + 2] = bg[2];
        }
      }
    } else {
      if (clean) {
        // Busy background and we have the AI repaint: copy its pixels under the text.
        for (let y = mb.y; y < mb.y + mb.height; y++) {
          for (let x = mb.x; x < mb.x + mb.width; x++) {
            if (mask[y * width + x] !== region.regionIndex + 1) continue;
            const k = at(x, y);
            px[k] = clean[k];
            px[k + 1] = clean[k + 1];
            px[k + 2] = clean[k + 2];
          }
        }
      } else {
        inpaint(px, mask, width, height, region.regionIndex + 1, mb);
      }
    }

    // The background right where the text was (what the fill produced).
    let lr = 0;
    let lg = 0;
    let lb = 0;
    let n = 0;
    for (let y = mb.y; y < mb.y + mb.height; y++) {
      for (let x = mb.x; x < mb.x + mb.width; x++) {
        if (mask[y * width + x] !== region.regionIndex + 1) continue;
        const k = at(x, y);
        lr += px[k];
        lg += px[k + 1];
        lb += px[k + 2];
        n++;
      }
    }
    const local: RGB = n ? [lr / n, lg / n, lb / n] : bg;
    paint.background = local;

    // Ink = the original pixels most different from that background (the
    // letters themselves, not the gaps between them).
    const ranked = original
      .map((c) => ({ c, d: colourDistance(c, local) }))
      .filter((e) => e.d > INK_DISTANCE)
      .sort((p1, p2) => p2.d - p1.d);
    const top = ranked.slice(0, Math.max(1, Math.floor(ranked.length * 0.4)));
    const luminance = (c: RGB) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
    paint.ink =
      top.length > 8
        ? [median(top.map((e) => e.c[0])), median(top.map((e) => e.c[1])), median(top.map((e) => e.c[2]))]
        : luminance(local) > 128
          ? [0, 0, 0]
          : [255, 255, 255];
    // Guarantee contrast: if the colour we found is too close to the
    // background, use black or white instead.
    if (Math.abs(luminance(paint.ink) - luminance(local)) < 90) {
      paint.ink = luminance(local) > 128 ? [0, 0, 0] : [255, 255, 255];
    }
  });
  ctx.putImageData(image, 0, 0);

  // ---- 3 + 4. where the new text goes, then draw it ------------------------
  const textBoxes: Box[] = regions.map((_region, i) => textArea(paints[i], paints, px, width, height));
  regions.forEach((region, i) => {
    const text = (translations[i] ?? "").trim();
    if (!text) return;
    drawText(ctx, text, region, paints[i], textBoxes[i], fontFamily);
  });

  return canvas;
}

function boxAroundBoxes(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

/**
 * Fills the masked pixels of one region from the outside in: each pass sets
 * every unknown pixel that touches a known one to the average of its known
 * neighbours. Simple, fast for text-sized holes, no extra libraries.
 */
function inpaint(px: Uint8ClampedArray, mask: Int32Array, width: number, height: number, label: number, area: Box) {
  const x0 = Math.max(0, area.x - 1);
  const y0 = Math.max(0, area.y - 1);
  const x1 = Math.min(width - 1, area.x + area.width);
  const y1 = Math.min(height - 1, area.y + area.height);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const known = new Uint8Array(w * h);
  let unknown = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const isHole = mask[(y + y0) * width + (x + x0)] === label;
      known[y * w + x] = isHole ? 0 : 1;
      if (isHole) unknown++;
    }
  }
  let guard = 0;
  while (unknown > 0 && guard++ < 2000) {
    const updates: [number, number, number, number][] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (known[y * w + x]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if ((dx === 0 && dy === 0) || nx < 0 || ny < 0 || nx >= w || ny >= h || !known[ny * w + nx]) continue;
            const k = ((ny + y0) * width + (nx + x0)) * 4;
            r += px[k];
            g += px[k + 1];
            b += px[k + 2];
            n++;
          }
        }
        if (n > 0) updates.push([y * w + x, r / n, g / n, b / n]);
      }
    }
    if (updates.length === 0) break;
    for (const [idx, r, g, b] of updates) {
      const x = idx % w;
      const y = Math.floor(idx / w);
      const k = ((y + y0) * width + (x + x0)) * 4;
      px[k] = r;
      px[k + 1] = g;
      px[k + 2] = b;
      known[idx] = 1;
      unknown--;
    }
  }
  // Two light smoothing passes over the filled hole only, so the fill blends
  // into the texture around it instead of showing the outline of each letter.
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (mask[(y + y0) * width + (x + x0)] !== label) continue;
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) sum += px[((y + y0 + dy) * width + (x + x0 + dx)) * 4 + c];
          }
          px[((y + y0) * width + (x + x0)) * 4 + c] = sum / 9;
        }
      }
    }
  }
}

/**
 * The box the translation may use. On a flat background we flood-fill the
 * background colour outwards from the erased text to find the bubble or sign
 * panel it sits in, then take the rectangle that fits inside an ellipse of
 * that size (bubbles are round). If that would touch another paragraph, or
 * there's no clear bubble, we fall back to the original text's own box.
 */
function textArea(paint: RegionPaint, all: RegionPaint[], px: Uint8ClampedArray, width: number, height: number): Box {
  const own = paint.maskBox;
  if (!paint.flat) return own;

  const reach = Math.round(Math.max(own.width, own.height) * 0.9);
  const limit = clampBox(grow(own, reach), width, height);
  const seen = new Uint8Array(limit.width * limit.height);
  const queue = new Int32Array(limit.width * limit.height);
  let head = 0;
  let tail = 0;
  const local = (x: number, y: number) => (y - limit.y) * limit.width + (x - limit.x);
  const isBg = (x: number, y: number) => {
    const k = (y * width + x) * 4;
    return colourDistance([px[k], px[k + 1], px[k + 2]], paint.background) <= 36;
  };
  // Seed from the centre line of the erased text.
  const cy = Math.round(own.y + own.height / 2);
  const cx = Math.round(own.x + own.width / 2);
  for (let x = own.x; x < own.x + own.width; x++) {
    if (isBg(x, cy) && !seen[local(x, cy)]) {
      seen[local(x, cy)] = 1;
      queue[tail++] = local(x, cy);
    }
  }
  for (let y = own.y; y < own.y + own.height; y++) {
    if (isBg(cx, y) && !seen[local(cx, y)]) {
      seen[local(cx, y)] = 1;
      queue[tail++] = local(cx, y);
    }
  }
  let minX = limit.x + limit.width;
  let minY = limit.y + limit.height;
  let maxX = limit.x;
  let maxY = limit.y;
  while (head < tail) {
    const idx = queue[head++];
    const x = (idx % limit.width) + limit.x;
    const y = Math.floor(idx / limit.width) + limit.y;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    const next: [number, number][] = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
    for (const [nx, ny] of next) {
      if (nx < limit.x || ny < limit.y || nx >= limit.x + limit.width || ny >= limit.y + limit.height) continue;
      const l = local(nx, ny);
      if (seen[l] || !isBg(nx, ny)) continue;
      seen[l] = 1;
      queue[tail++] = l;
    }
  }
  if (tail === 0) return own;

  // Ran into the search limit on 3+ sides: there's no enclosing bubble (open page).
  const touches =
    Number(minX <= limit.x) + Number(minY <= limit.y) + Number(maxX >= limit.x + limit.width - 1) + Number(maxY >= limit.y + limit.height - 1);
  if (touches >= 3) return own;

  const bubble = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  const inset = 0.72; // largest rectangle inside an ellipse is ~1/sqrt(2) of its size
  const inner: Box = {
    x: bubble.x + (bubble.width * (1 - inset)) / 2,
    y: bubble.y + (bubble.height * (1 - inset)) / 2,
    width: bubble.width * inset,
    height: bubble.height * inset,
  };
  if (inner.width * inner.height <= own.width * own.height) return own;
  const collides = all.some((other) => other !== paint && boxesOverlap(inner, other.maskBox));
  return collides ? own : inner;
}

function drawText(ctx: CanvasRenderingContext2D, text: string, region: TextRegion, paint: RegionPaint, area: Box, fontFamily: string) {
  const angle = replacementAngle(region);
  const radians = (angle * Math.PI) / 180;
  // For tilted text, measure the box in the text's own direction.
  let boxWidth = area.width;
  let boxHeight = area.height;
  let centerX = area.x + area.width / 2;
  let centerY = area.y + area.height / 2;
  if (angle !== 0 && region.corners.length === 4) {
    const [a, b, c] = region.corners;
    boxWidth = Math.hypot(b.x - a.x, b.y - a.y);
    boxHeight = Math.hypot(c.x - b.x, c.y - b.y);
    centerX = region.corners.reduce((s, p) => s + p.x, 0) / 4;
    centerY = region.corners.reduce((s, p) => s + p.y, 0) / 4;
  }

  const padding = Math.max(1, Math.min(boxWidth, boxHeight) * 0.04);
  const usableW = Math.max(4, boxWidth - 2 * padding);
  const usableH = Math.max(4, boxHeight - 2 * padding);
  // Never larger than the original characters.
  const maxSize = Math.max(8, typicalGlyphSize(region) * (region.vertical ? 1.0 : 1.1));
  const measureAt = (s: string, size: number) => {
    ctx.font = `600 ${size}px ${fontFamily}`;
    return ctx.measureText(s).width;
  };
  let fitted = fitText(text, usableW, usableH, measureAt, maxSize, 6);
  let rotation = radians;
  let clipW = boxWidth;
  let clipH = boxHeight;

  // A narrow vertical sign leaves almost no width for horizontal text. If the
  // horizontal version would come out tiny, run the text down the column
  // instead (turned 90 degrees, like a book spine), matching the original
  // orientation.
  if (region.vertical && fitted.fontSize < typicalGlyphSize(region) * 0.55) {
    const sideways = fitText(text, usableH, usableW, measureAt, maxSize, 6);
    if (sideways.fontSize > fitted.fontSize) {
      fitted = sideways;
      rotation = Math.PI / 2;
      clipW = boxHeight;
      clipH = boxWidth;
    }
  }

  ctx.save();
  ctx.translate(centerX, centerY);
  if (rotation) ctx.rotate(rotation);
  // Clip to the box so text can never spill onto a neighbouring paragraph.
  ctx.beginPath();
  ctx.rect(-clipW / 2, -clipH / 2, clipW, clipH);
  ctx.clip();
  ctx.font = `600 ${fitted.fontSize}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const total = fitted.lines.length * fitted.lineHeight;
  const ink = `rgb(${paint.ink.join(",")})`;
  fitted.lines.forEach((line, i) => {
    const y = -total / 2 + fitted.lineHeight * (i + 0.5);
    if (!paint.flat) {
      // On a busy background, a halo in the background colour keeps the text readable.
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(2, fitted.fontSize * 0.22);
      ctx.strokeStyle = `rgb(${paint.background.join(",")})`;
      ctx.strokeText(line, 0, y);
    }
    ctx.fillStyle = ink;
    ctx.fillText(line, 0, y);
  });
  ctx.restore();
}
