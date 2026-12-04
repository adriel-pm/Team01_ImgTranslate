"use client";

import { useState } from "react";

import GuestButton from "@/components/auth/GuestButton";
import Backdrop from "@/components/layout/Backdrop";
import Features from "@/components/landing/Features";
import HowItWorks from "@/components/landing/HowItWorks";
import ViewfinderDemo from "@/components/landing/ViewfinderDemo";
import LinkButton from "@/components/ui/LinkButton";
import useAuth from "@/hooks/useAuth";

/**
 * "Exit" in each of the eight languages the LanguagePicker offers today.
 * Japanese uses 非常口 ("emergency exit") so it isn't a copy of the Chinese.
 *
 * Each word carries its own lang (and dir for Arabic), so a screen reader
 * switches pronunciation instead of reading 出口 with English rules -- the
 * same thing the result panels do for real translations.
 */
const exitWords: { text: string; lang: string; language: string; dir?: "rtl" }[] = [
  { text: "Salida", lang: "es", language: "Spanish" },
  { text: "Sortie", lang: "fr", language: "French" },
  { text: "出口", lang: "zh", language: "Chinese" },
  { text: "非常口", lang: "ja", language: "Japanese" },
  { text: "مخرج", lang: "ar", language: "Arabic", dir: "rtl" },
  { text: "출구", lang: "ko", language: "Korean" },
  { text: "Ausgang", lang: "de", language: "German" },
  { text: "Exit", lang: "en", language: "English" },
];

/**
 * Landing page (the "/" route). Top to bottom:
 *   1. hero: the promise on the left, a live-looking example on the right
 *   2. what it does: the four results you get back
 *   3. how it works: three steps
 *   4. one sign, many languages
 * There is deliberately no footer: nothing in it helped a visitor.
 */
function LandingPage() {
  const { user, loading } = useAuth();
  const [error, setError] = useState<string | null>(null);

  return (
    // relative + isolate: lets <Backdrop/> sit behind everything without z-index games
    <div className="relative isolate min-h-screen overflow-x-clip bg-paper">
      <Backdrop />

      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <p className="text-[15px] font-semibold tracking-tight text-ink">ImgTranslate</p>
        <div className="flex items-center gap-1">
          {/* The CIS 453 design next to what we built (public page). */}
          <LinkButton href="/diagrams" variant="ghost">
            Diagrams
          </LinkButton>
          {!loading && (
            <LinkButton href={user ? "/home" : "/login"} variant="ghost">
              {user ? "Open app" : "Log in"}
            </LinkButton>
          )}
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-6 pb-8">
        {/* 1. hero */}
        <section className="grid items-center gap-12 pb-20 pt-8 md:grid-cols-[1fr_1.05fr] md:pt-14">
          <div>
            <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-5xl">
              Read anything you can point a camera at.
            </h1>
            <p className="mt-6 max-w-prose text-lg leading-relaxed text-muted">
              Take a photo of a sign, a menu, or a label. ImgTranslate pulls out the text,
              translates it, describes what else is in the frame, and reads all of it aloud.
            </p>

            <div className="mt-10 flex max-w-xs flex-col gap-3">
              {loading ? (
                <div className="min-h-touch" aria-hidden="true" />
              ) : user ? (
                <LinkButton href="/translate" fullWidth>
                  Start translating
                </LinkButton>
              ) : (
                <>
                  <LinkButton href="/signup" fullWidth>
                    Get started
                  </LinkButton>
                  <GuestButton onError={setError} />
                </>
              )}

              {error && (
                <p role="alert" className="text-sm text-danger">
                  {error}
                </p>
              )}
            </div>

            {!loading && !user && (
              <p className="mt-4 max-w-prose text-sm text-muted">
                Guest sessions work straight away, but nothing you translate is saved.
              </p>
            )}
          </div>

          <ViewfinderDemo />
        </section>

        {/* 2. what it does */}
        <section aria-labelledby="what-heading" className="pb-20">
          <h2 id="what-heading" className="text-xl font-semibold tracking-tight text-ink">
            What it does
          </h2>
          <p className="mt-2 max-w-prose text-[15px] text-muted">
            One photo in, four things back. Each one works on its own, or all together in Auto mode.
          </p>
          <Features className="mt-6" />
        </section>

        {/* 3. how it works */}
        <section aria-labelledby="how-heading" className="pb-20">
          <h2 id="how-heading" className="text-xl font-semibold tracking-tight text-ink">
            How it works
          </h2>
          <HowItWorks className="mt-6" />
        </section>

        {/* 4. languages */}
        <section aria-labelledby="languages-heading" className="pb-16">
          <h2 id="languages-heading" className="text-xl font-semibold tracking-tight text-ink">
            One sign, many languages
          </h2>
          <p className="mt-2 max-w-prose text-[15px] text-muted">
            The word for &ldquo;exit&rdquo; in the eight languages you can translate to and from.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-6">
            {exitWords.map((word) => (
              <li key={word.lang}>
                <p lang={word.lang} dir={word.dir} className="text-2xl font-medium text-ink">
                  {word.text}
                </p>
                <p className="mt-1 text-sm text-muted">{word.language}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default LandingPage;
