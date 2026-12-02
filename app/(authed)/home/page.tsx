"use client";

import Link from "next/link";

import HowItWorks from "@/components/landing/HowItWorks";
import ViewfinderFrame from "@/components/landing/ViewfinderFrame";
import LinkButton from "@/components/ui/LinkButton";
import useAuth from "@/hooks/useAuth";

/**
 * Home: the first screen after signing in.
 * One job -- get the user to "Start translating" -- so the button sits inside
 * a viewfinder-framed panel and everything else is secondary.
 *
 * Runs inside AppShell (see app/(authed)/layout.tsx), which supplies the nav,
 * the <main> landmark and the page padding, so this page returns a plain <div>.
 */

// Secondary destinations. The nav has these too; the tiles are a bigger target
// for people who land here and look for "what else is there".
const shortcuts = [
  { href: "/history", title: "History", body: "Translations you have saved." },
  { href: "/settings", title: "Settings", body: "Language, mode and voice-first." },
];

function HomePage() {
  const { user } = useAuth();
  if (!user) return null; // AuthGuard in the layout already handles this; satisfies TypeScript.

  // guests have no name or email, so they get a plain greeting rather than "Welcome, there"
  const greetingName = user.displayName ?? user.email;

  return (
    <div>
      <ViewfinderFrame className="px-6 py-9 sm:px-9">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {greetingName ? `Welcome, ${greetingName}` : "Welcome"}
        </h1>

        <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-muted">
          {user.isGuest
            ? "You're using a guest session. Everything works, but nothing is saved once you sign out."
            : "Point your camera at a sign, a menu, or a label to read it in your language."}
        </p>

        <div className="mt-6 max-w-xs">
          <LinkButton href="/translate" fullWidth>
            Start translating
          </LinkButton>
        </div>
      </ViewfinderFrame>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {shortcuts.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="block min-h-touch rounded-xl border border-line bg-paper/60 p-4 transition-colors hover:bg-wash"
            >
              <span className="block text-[15px] font-medium text-ink">{item.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{item.body}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="home-how-heading" className="mt-12">
        <h2 id="home-how-heading" className="text-lg font-semibold tracking-tight text-ink">
          How it works
        </h2>
        <HowItWorks className="mt-4" />
      </section>
    </div>
  );
}

export default HomePage;
