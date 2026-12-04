import Link from "next/link";

import { DIAGRAMS } from "@/lib/diagrams";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Diagrams" };

/**
 * /diagrams: every design diagram, each showing the CIS 453 original next to
 * the CIS 454 version. Public (no sign-in), so poster QR codes work for
 * anyone at the open house.
 */
function DiagramsPage() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <Link href="/" className="inline-flex min-h-touch items-center text-[15px] font-semibold tracking-tight text-ink">
          ImgTranslate
        </Link>
        <Link href="/translate" className="inline-flex min-h-touch items-center px-3 text-sm text-muted hover:text-ink">
          Open the app
        </Link>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">Diagrams</h1>
        <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-muted">
          We designed ImgTranslate in CIS 453 (Spring 2026) and built it in CIS 454 (Fall 2026). Each diagram shows the
          original design next to what the app does now.
        </p>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {DIAGRAMS.map((d) => (
            <li key={d.slug}>
              <Link
                href={`/diagrams/${d.slug}`}
                className="flex h-full flex-col overflow-hidden rounded-control border border-line bg-wash hover:border-accent"
              >
                <div className="grid grid-cols-2 gap-px bg-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static diagram, no optimisation needed */}
                  <img src={d.original ?? d.current} alt="" className="h-36 w-full bg-white object-contain p-2" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- static diagram, no optimisation needed */}
                  <img src={d.current} alt="" className="h-36 w-full bg-white object-contain p-2" />
                </div>
                <div className="p-4">
                  <p className="text-xs text-muted">
                    {d.kind} diagram{d.author ? `, ${d.author}` : ""}
                  </p>
                  <p className="mt-1 font-medium text-ink">{d.title}</p>
                  <p className="mt-1 text-sm text-muted">{d.summary}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}

export default DiagramsPage;
