import { NextResponse } from "next/server";

import { geminiText, geminiTextModels, getGoogle, postGoogle, type GeminiResponse } from "@/lib/googleServer";

/**
 * GET /api/status: checks every outside service the app uses, with tiny
 * requests (a 1-pixel image, the word "hola", a one-word prompt), and reports
 * what works and, when something doesn't, Google's exact error message and
 * what to change. The /status page shows this as a checklist.
 *
 * It never returns a key, only whether each one is set.
 */

export const dynamic = "force-dynamic"; // always run the checks fresh
export const maxDuration = 60;

interface Check {
  name: string;
  ok: boolean;
  detail: string;
  fix?: string;
}

// A 1x1 white PNG, so the Vision check costs almost nothing.
const TINY_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4XmP4//8/AAX+Av70KtMJAAAAAElFTkSuQmCC";

/** Turns Google's error message into the setting to change. */
function fixFor(error: string | undefined, apiName: string, keyName: string): string {
  const e = (error ?? "").toLowerCase();
  if (e.includes("referer") || e.includes("referrer") || e.includes("ip address") || e.includes("android") || e.includes("ios"))
    return `The key ${keyName} has an "Application restriction" (websites/IP/apps). Server calls from Vercel are blocked by that. Google Cloud console → APIs & Services → Credentials → click the key → Application restrictions → None → Save.`;
  if (e.includes("has not been used") || e.includes("is disabled") || e.includes("service_disabled"))
    return `${apiName} is not enabled in the Google Cloud project this key belongs to. APIs & Services → Library → search "${apiName}" → Enable. Make sure the project picker at the top shows the key's project.`;
  if (e.includes("blocked") || e.includes("api_key_service_blocked") || e.includes("are blocked"))
    return `The key ${keyName} has "API restrictions" that don't include ${apiName}. Credentials → click the key → API restrictions → tick ${apiName} → Save (wait 5 minutes).`;
  if (e.includes("api key not valid") || e.includes("api_key_invalid"))
    return `${keyName} in Vercel isn't a valid key. Copy it again from Google, paste it into Vercel → Settings → Environment Variables, then redeploy.`;
  if (e.includes("quota") || e.includes("rate") || e.includes("resource_exhausted") || e.includes("429"))
    return `A quota is used up or set too low (possibly a limit you set). Google Cloud console → APIs & Services → ${apiName} → Quotas & System Limits: raise it. For Gemini, also check aistudio.google.com → Usage.`;
  if (e.includes("billing"))
    return `This API needs billing. Google Cloud console → Billing → link a billing account to the key's project.`;
  if (e.includes("not found") || e.includes("404"))
    return `That model name isn't available to this key. The checks below show which ones are.`;
  return "Check the message above; if it's unclear, send it to Adriel.";
}

export async function GET() {
  const checks: Check[] = [];
  const cloudKey = process.env.GOOGLE_CLOUD_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  // ---- environment variables (set or not, never their values)
  for (const name of ["GOOGLE_CLOUD_API_KEY", "GEMINI_API_KEY", "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"]) {
    const set = !!process.env[name];
    checks.push({
      name: `Vercel setting ${name}`,
      ok: set,
      detail: set ? "Set" : "Missing",
      fix: set ? undefined : `Vercel → your project → Settings → Environment Variables → add ${name} for Production and Preview → then Deployments → ⋯ on the latest → Redeploy.`,
    });
  }

  if (cloudKey) {
    const vision = await postGoogle(`https://vision.googleapis.com/v1/images:annotate?key=${cloudKey}`, {
      requests: [{ image: { content: TINY_PNG }, features: [{ type: "LABEL_DETECTION", maxResults: 1 }] }],
    });
    checks.push({ name: "Cloud Vision API (text and objects)", ok: vision.ok, detail: vision.ok ? "Working" : `${vision.status}: ${vision.error}`, fix: vision.ok ? undefined : fixFor(vision.error, "Cloud Vision API", "GOOGLE_CLOUD_API_KEY") });

    const translate = await postGoogle<{ data?: { translations?: { translatedText?: string }[] } }>(
      `https://translation.googleapis.com/language/translate/v2?key=${cloudKey}`,
      { q: ["hola"], target: "en", format: "text" },
    );
    checks.push({ name: "Cloud Translation API", ok: translate.ok, detail: translate.ok ? `Working ("hola" → "${translate.data?.data?.translations?.[0]?.translatedText}")` : `${translate.status}: ${translate.error}`, fix: translate.ok ? undefined : fixFor(translate.error, "Cloud Translation API", "GOOGLE_CLOUD_API_KEY") });

    const tts = await getGoogle<{ voices?: unknown[] }>(`https://texttospeech.googleapis.com/v1/voices?languageCode=en-US&key=${cloudKey}`);
    checks.push({ name: "Cloud Text-to-Speech API (natural voices)", ok: tts.ok, detail: tts.ok ? `Working (${tts.data?.voices?.length ?? 0} English voices)` : `${tts.status}: ${tts.error}`, fix: tts.ok ? undefined : fixFor(tts.error, "Cloud Text-to-Speech API", "GOOGLE_CLOUD_API_KEY") + " Until then, read-aloud uses the browser's voice." });
  }

  if (geminiKey) {
    const list = await getGoogle<{ models?: { name?: string; supportedGenerationMethods?: string[] }[] }>(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${geminiKey}`,
    );
    checks.push({ name: "Gemini key (Generative Language API)", ok: list.ok, detail: list.ok ? `Working (${list.data?.models?.length ?? 0} models available)` : `${list.status}: ${list.error}`, fix: list.ok ? undefined : fixFor(list.error, "Generative Language API", "GEMINI_API_KEY") });

    if (list.ok) {
      const available = (list.data?.models ?? []).map((m) => (m.name ?? "").replace("models/", ""));
      const flash = available.filter((n) => n.includes("flash") && !n.includes("image") && !n.includes("tts") && !n.includes("live"));

      // Scene description: the first model that answers.
      let working = "";
      let lastError = "";
      for (const model of geminiTextModels()) {
        const r = await postGoogle<GeminiResponse>(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`, {
          contents: [{ parts: [{ text: "Reply with the single word OK." }] }],
        });
        if (r.ok && geminiText(r.data)) {
          working = model;
          break;
        }
        lastError = `${model}: ${r.status} ${r.error ?? "empty answer"}`;
        if (r.status !== 404 && r.status !== 429) break; // 429: free-tier quotas are per model
      }
      checks.push({
        name: "Gemini scene description",
        ok: !!working,
        detail: working ? `Working with ${working}` : lastError,
        fix: working ? undefined : `${fixFor(lastError, "Generative Language API", "GEMINI_API_KEY")} Flash models this key can use: ${flash.slice(0, 8).join(", ") || "none"}. Put one of them in Vercel as GEMINI_MODEL and redeploy. Until then the app describes scenes with Vision instead.`,
      });

      // AI image clean-up: we only check the model exists (generating an image costs money).
      const imageModel = process.env.GEMINI_IMAGE_MODEL?.trim() || "gemini-2.5-flash-image";
      const has = available.includes(imageModel);
      const imageModels = available.filter((n) => n.includes("image"));
      checks.push({
        name: "AI image clean-up (Gemini image model)",
        ok: has,
        detail: has ? `${imageModel} is available to this key. It only works on a paid (billing-enabled) Gemini project.` : `${imageModel} is not available to this key`,
        fix: has ? undefined : `Set GEMINI_IMAGE_MODEL in Vercel to one of: ${imageModels.join(", ") || "(none listed; this key may be on the free tier, which has no image models)"}, then redeploy.`,
      });
    }
  }

  return NextResponse.json({ checkedAt: new Date().toISOString(), allOk: checks.every((c) => c.ok), checks });
}
