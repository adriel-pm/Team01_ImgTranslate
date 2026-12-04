import Link from "next/link";
import { notFound } from "next/navigation";

import { DIAGRAMS, findDiagram } from "@/lib/diagrams";

import type { Metadata } from "next";

interface DiagramPageProps {
  params: { slug: string };
}

// Every diagram page is built ahead of time, so they load instantly from a QR code.
export function generateStaticParams() {
  return DIAGRAMS.map((d) => ({ slug: d.slug }));
}

export function generateMetadata({ params }: DiagramPageProps): Metadata {
  return { title: findDiagram(params.slug)?.title ?? "Diagram" };
}

/**
 * /diagrams/<slug>: one diagram, CIS 453 original and CIS 454 version, with
 * what changed between them. Each image opens full size in a new tab, where
 * phones can pinch to zoom.
 */
function DiagramPage({ params }: DiagramPageProps) {
  const diagram = findDiagram(params.slug);
  if (!diagram) notFound();

  const versions = [
    diagram.original && { label: "CIS 453 design, Spring 2026", src: diagram.original },
    { label: "CIS 454 as built, Fall 2026", src: diagram.current },
  ].filter(Boolean) as { label: string; src: string }[];

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/diagrams" className="inline-flex min-h-touch items-center text-sm text-muted hover:text-ink">
          All diagrams
        </Link>
        <Link href="/" className="inline-flex min-h-touch items-center text-[15px] font-semibold tracking-tight text-ink">
          ImgTranslate
        </Link>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-6 pb-16">
        <p className="mt-4 text-sm text-muted">
          {diagram.kind} diagram{diagram.author ? `, ${diagram.author}` : ""}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{diagram.title}</h1>
        <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-muted">{diagram.summary}</p>

        <div className={`mt-8 grid gap-6 ${versions.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {versions.map((v) => (
            <figure key={v.src} className="overflow-hidden rounded-control border border-line bg-wash">
              <figcaption className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="font-medium text-ink">{v.label}</span>
                <a href={v.src} target="_blank" rel="noreferrer" className="inline-flex min-h-touch items-center text-sm text-accent underline underline-offset-2">
                  Open full size
                </a>
              </figcaption>
              <a href={v.src} target="_blank" rel="noreferrer" aria-label={`${v.label}: open full size`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static diagram, no optimisation needed */}
                <img src={v.src} alt={`${diagram.title}, ${v.label}`} className="block max-h-[75vh] w-full bg-white object-contain p-3" />
              </a>
            </figure>
          ))}
        </div>

        <section aria-labelledby="changes-heading" className="mt-8 max-w-prose">
          <h2 id="changes-heading" className="text-lg font-semibold text-ink">
            What changed
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">{diagram.changes}</p>
        </section>
      </main>
    </div>
  );
}

export default DiagramPage;
