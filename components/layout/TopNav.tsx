"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import SignOutButton from "@/components/auth/SignOutButton";

/**
 * Top navigation for signed-in pages.
 *
 * Changes from Sprint 1's version:
 *  - "Translate" is a link, so the main feature is one click away from anywhere.
 *  - The wordmark links to /home, so the logo does what people expect.
 *  - Every link is at least 44px tall (the project's touch-target rule).
 *  - The row wraps on narrow phones instead of overflowing sideways.
 */
const links = [
  { href: "/home", label: "Home" },
  { href: "/translate", label: "Translate" },
  { href: "/history", label: "History" },
  { href: "/settings", label: "Settings" },
  { href: "/diagrams", label: "Diagrams" },
];

function TopNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="border-b border-line bg-paper/80 backdrop-blur">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-2">
        <Link
          href="/home"
          className="inline-flex min-h-touch items-center text-[15px] font-semibold tracking-tight text-ink"
        >
          ImgTranslate
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          {links.map((link) => {
            const isCurrent = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`inline-flex min-h-touch items-center rounded-control px-3 text-sm transition-colors ${
                  isCurrent ? "bg-wash font-medium text-ink" : "text-muted hover:bg-wash hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <SignOutButton />
        </div>
      </div>
    </nav>
  );
}

export default TopNav;
