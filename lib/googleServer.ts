/**
 * Small helpers shared by our server routes (app/api/*). Server only: these
 * read API keys from environment variables, so never import this file from a
 * component.
 *
 * Every helper returns a plain result object instead of throwing, with
 * Google's own error message in `error`. That message is what the /status
 * page shows when something is misconfigured, so we can see the real cause
 * ("API not enabled", "referer blocked", "quota exceeded") instead of a
 * generic failure.
 */

export interface GoogleCallResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  /** Google's error message, if there was one. Never contains the key. */
  error?: string;
}

/** POSTs JSON to a Google API and returns the parsed body or Google's error message. */
export async function postGoogle<T>(url: string, body: unknown, timeoutMs = 25000): Promise<GoogleCallResult<T>> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, status: response.status, error: json?.error?.message ?? `HTTP ${response.status}` };
    }
    return { ok: true, status: response.status, data: json as T };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
  }
}

/** GETs a Google API (used for model and voice lists). */
export async function getGoogle<T>(url: string, timeoutMs = 15000): Promise<GoogleCallResult<T>> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, status: response.status, error: json?.error?.message ?? `HTTP ${response.status}` };
    }
    return { ok: true, status: response.status, data: json as T };
  } catch (err) {
    return { ok: false, status: 0, error: err instanceof Error ? err.message : "Network error" };
  }
}

/** Downloads an image (our Firebase Storage URL) and returns it as base64 plus its MIME type. */
export async function fetchImageAsBase64(imageUrl: string): Promise<{ base64: string; mimeType: string } | null> {
  try {
    const response = await fetch(imageUrl, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    // Gemini rejects anything that isn't an image MIME type, and Storage
    // sometimes serves "application/octet-stream", so trust the header only
    // when it says image/*, otherwise read the type from the file's first bytes.
    const header = (response.headers.get("content-type") || "").split(";")[0].trim();
    const mimeType = header.startsWith("image/") ? header : sniffImageType(bytes);
    return { base64: bytes.toString("base64"), mimeType };
  } catch {
    return null;
  }
}

/** Works out an image's type from its first bytes (its "magic number"). */
export function sniffImageType(bytes: Uint8Array): string {
  const b = bytes;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  const brand = String.fromCharCode(b[8] ?? 0, b[9] ?? 0, b[10] ?? 0, b[11] ?? 0);
  if (brand.startsWith("hei") || brand === "mif1") return "image/heic";
  return "image/jpeg";
}

/** True if the URL is a file in our own Firebase Storage bucket (so nobody can use our keys on other images). */
export function isOurStorageUrl(url: unknown): url is string {
  const prefix = `https://firebasestorage.googleapis.com/v0/b/${process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET}/o/`;
  return typeof url === "string" && url.startsWith(prefix);
}

/**
 * The Gemini models to try for describing a scene, in order: the one set in
 * GEMINI_MODEL (if any), then Google's "latest Flash" alias, then current
 * stable Flash models. Google retires models over time; trying a short list
 * means one retirement doesn't break the feature.
 */
export function geminiTextModels(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const list = [configured, "gemini-flash-latest", "gemini-3.6-flash", "gemini-3.8-flash", "gemini-2.5-flash"];
  return list.filter((m, i): m is string => !!m && list.indexOf(m) === i);
}

/** Shape of the parts in a Gemini response. "thought" parts are internal reasoning; we skip them. */
export interface GeminiPart {
  text?: string;
  thought?: boolean;
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; data?: string };
}

export interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

/** Joins the visible text parts of a Gemini response. */
export function geminiText(data: GeminiResponse | undefined): string {
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => p.text && !p.thought)
    .map((p) => p.text)
    .join(" ")
    .trim();
}
