import { NextRequest, NextResponse } from "next/server";

import { localeFor, pickCloudVoice, splitForSynthesis, type CloudVoice } from "@/lib/speech";

/**
 * Server-side text-to-speech with Google Cloud's neural voices.
 *
 * The browser's built-in voices (what read-aloud used before) often sound
 * robotic. This route asks Google for a natural voice instead and returns
 * MP3 audio. It uses the same GOOGLE_CLOUD_API_KEY as Vision and Translation,
 * so that key must have the Cloud Text-to-Speech API allowed (see the guide).
 *
 * If anything here fails, the browser falls back to its own voice
 * (hooks/useVoice.ts), so read-aloud never stops working.
 */

const TTS_BASE = "https://texttospeech.googleapis.com/v1";
const MAX_CHARACTERS = 6000; // one request's worth of reading; keeps a quota from being drained by one click

// voices.list per language, kept while this server instance is alive so we
// don't ask Google for the list on every click.
const voiceCache = new Map<string, CloudVoice[]>();

async function voicesFor(locale: string, apiKey: string): Promise<CloudVoice[]> {
  const cached = voiceCache.get(locale);
  if (cached) return cached;
  const response = await fetch(`${TTS_BASE}/voices?languageCode=${encodeURIComponent(locale)}&key=${apiKey}`);
  if (!response.ok) {
    console.error("[speak] voices.list returned", response.status);
    return [];
  }
  const data = await response.json();
  const voices: CloudVoice[] = data.voices ?? [];
  voiceCache.set(locale, voices);
  return voices;
}

export async function POST(request: NextRequest) {
  const { text, lang } = await request.json();

  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }
  if (text.length > MAX_CHARACTERS) {
    return NextResponse.json({ error: "That text is too long to read aloud in one go." }, { status: 413 });
  }

  const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing GOOGLE_CLOUD_API_KEY" }, { status: 500 });
  }

  try {
    const locale = localeFor(typeof lang === "string" && lang ? lang : "en");
    const voice = pickCloudVoice(await voicesFor(locale, apiKey), locale);
    if (!voice) {
      return NextResponse.json({ error: "No natural voice for this language." }, { status: 404 });
    }

    // Long text is synthesised in pieces; MP3 pieces can simply be joined.
    const parts: Buffer[] = [];
    for (const piece of splitForSynthesis(text)) {
      const response = await fetch(`${TTS_BASE}/text:synthesize?key=${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: piece },
          voice: { languageCode: voice.languageCodes[0] ?? locale, name: voice.name },
          audioConfig: { audioEncoding: "MP3" },
        }),
      });
      if (!response.ok) {
        // 403 usually means the key isn't allowed to use Text-to-Speech, 429 a quota limit.
        console.error("[speak] synthesize returned", response.status, "for voice", voice.name);
        return NextResponse.json({ error: "The voice service didn't respond." }, { status: response.status === 429 ? 429 : 502 });
      }
      const data = await response.json();
      parts.push(Buffer.from(data.audioContent ?? "", "base64"));
    }

    return new NextResponse(new Uint8Array(Buffer.concat(parts)), {
      headers: {
        "Content-Type": "audio/mpeg",
        // Same text + language always gives the same audio, so the browser may reuse it.
        "Cache-Control": "private, max-age=3600",
        "X-Voice-Name": voice.name,
      },
    });
  } catch (error) {
    console.error("[speak]", error);
    return NextResponse.json({ error: "Something went wrong with the voice." }, { status: 500 });
  }
}
