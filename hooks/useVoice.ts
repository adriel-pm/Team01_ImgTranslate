"use client";

import { useCallback, useEffect, useState } from "react";

import { localeFor, pickBrowserVoice } from "@/lib/speech";

/**
 * Read-aloud with a natural voice.
 *
 * First choice: /api/speak (Google Cloud neural voices, sounds like a person).
 * Fallback: the best voice the browser has (lib/speech.ts picks it), used
 * when the server voice fails, is over its quota, or has no voice for the
 * language. Read-aloud therefore keeps working even with the cloud voice off.
 *
 * Same shape as useTTS ({ speak, stop, isSpeaking }), so components can swap
 * one for the other. Only one thing is ever read at a time, app-wide, so the
 * audio element lives at module level, like lib/tts.ts.
 */

let audio: HTMLAudioElement | null = null;
let pendingRequest: AbortController | null = null;
let cloudPausedUntil = 0; // after a cloud failure, use the browser voice for a while instead of retrying every click
const audioCache = new Map<string, string>(); // "lang|text" -> object URL of the MP3
const CACHE_LIMIT = 20;

/** A 0.1 s silent WAV. Playing it inside the click "unlocks" audio on iPhones,
 *  which otherwise refuse to play sound that starts after a network request. */
function silentWav(): string {
  const samples = 800;
  const buffer = new ArrayBuffer(44 + samples * 2);
  const view = new DataView(buffer);
  const write = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  write(0, "RIFF");
  view.setUint32(4, 36 + samples * 2, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 16000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples * 2, true);
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function getAudio(): HTMLAudioElement {
  if (!audio) audio = new Audio();
  return audio;
}

export function stopVoice(): void {
  pendingRequest?.abort();
  pendingRequest = null;
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
  }
  if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
}

export function voiceIsPlaying(): boolean {
  if (pendingRequest) return true;
  if (audio && audio.getAttribute("src") && !audio.paused && !audio.ended) return true;
  return typeof window !== "undefined" && !!window.speechSynthesis && window.speechSynthesis.speaking;
}

function speakWithBrowser(text: string, lang: string): void {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = localeFor(lang).replace("cmn", "zh");
  const voice = pickBrowserVoice(window.speechSynthesis.getVoices(), lang);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95; // a touch slower than default sounds less mechanical
  window.speechSynthesis.speak(utterance);
}

async function speakNatural(text: string, lang: string): Promise<void> {
  stopVoice();
  const player = getAudio();
  // Must happen synchronously inside the click, before any await (see silentWav).
  player.src = silentWav();
  player.play().catch(() => undefined);

  if (Date.now() < cloudPausedUntil) {
    speakWithBrowser(text, lang);
    return;
  }

  const key = `${lang}|${text}`;
  let url = audioCache.get(key);
  if (!url) {
    const controller = new AbortController();
    pendingRequest = controller;
    try {
      const response = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`speak ${response.status}`);
      url = URL.createObjectURL(await response.blob());
      audioCache.set(key, url);
      if (audioCache.size > CACHE_LIMIT) {
        const oldest = audioCache.keys().next().value as string;
        URL.revokeObjectURL(audioCache.get(oldest) as string);
        audioCache.delete(oldest);
      }
    } catch {
      if (controller.signal.aborted) return; // the user pressed Stop
      cloudPausedUntil = Date.now() + 60_000;
      pendingRequest = null;
      speakWithBrowser(text, lang);
      return;
    } finally {
      if (pendingRequest === controller) pendingRequest = null;
    }
  }

  player.src = url;
  try {
    await player.play();
  } catch {
    speakWithBrowser(text, lang);
  }
}

export function useVoice() {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback((text: string, lang: string = "en") => {
    setIsSpeaking(true);
    void speakNatural(text, lang);
  }, []);

  const stop = useCallback(() => {
    stopVoice();
    setIsSpeaking(false);
  }, []);

  // Keep isSpeaking honest whichever voice is playing (audio element or the
  // browser's speech engine); their "ended" events are unreliable on short clips.
  useEffect(() => {
    const interval = setInterval(() => {
      if (!voiceIsPlaying()) setIsSpeaking(false);
    }, 300);
    return () => clearInterval(interval);
  }, []);

  // Browsers load their voice list lazily; asking once early makes the
  // fallback voice choice work on the first click.
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.getVoices();
  }, []);

  return { speak, stop, isSpeaking };
}

export default useVoice;
