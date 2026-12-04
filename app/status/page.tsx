"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

interface Check {
  name: string;
  ok: boolean;
  detail: string;
  fix?: string;
}

interface StatusResponse {
  checkedAt: string;
  allOk: boolean;
  checks: Check[];
}

/**
 * /status: a checklist of every outside service the app depends on
 * (Google Vision, Translation, Text-to-Speech, Gemini), built for
 * troubleshooting setup. Each failed check shows Google's exact error and
 * the setting to change. Runs the checks every time you open it.
 */
function StatusPage() {
  const [result, setResult] = useState<StatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      setResult(await response.json());
    } catch {
      setError("Couldn't reach /api/status. Is the latest deployment live?");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when the page opens
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
        <Link href="/" className="inline-flex min-h-touch items-center text-[15px] font-semibold tracking-tight text-ink">
          ImgTranslate
        </Link>
        <button onClick={run} disabled={loading} className="inline-flex min-h-touch items-center rounded-control px-3 text-sm text-muted hover:text-ink">
          {loading ? "Checking…" : "Check again"}
        </button>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-6 pb-16">
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink">Service status</h1>
        <p className="mt-3 text-[15px] text-muted">
          Each line calls the real Google service with a tiny request. A red line shows Google&apos;s exact message and the setting to change.
        </p>
        <p role="status" aria-live="polite" className="mt-6 text-ink">
          {loading ? "Running checks…" : result ? (result.allOk ? "Everything is working." : "Something needs fixing (see the red items).") : ""}
        </p>
        {error && (
          <p role="alert" className="mt-4 text-danger">
            {error}
          </p>
        )}
        <ul className="mt-6 space-y-3">
          {result?.checks.map((c) => (
            <li key={c.name} className={`rounded-control border p-4 ${c.ok ? "border-line bg-wash" : "border-danger bg-wash"}`}>
              <p className="font-medium text-ink">
                <span aria-hidden="true">{c.ok ? "✓ " : "✗ "}</span>
                <span className="sr-only">{c.ok ? "Working: " : "Problem: "}</span>
                {c.name}
              </p>
              <p className="mt-1 break-words text-sm text-muted">{c.detail}</p>
              {c.fix && <p className="mt-2 text-sm text-ink">What to do: {c.fix}</p>}
            </li>
          ))}
        </ul>
        {result && <p className="mt-6 text-xs text-muted">Checked {new Date(result.checkedAt).toLocaleString()}</p>}
      </main>
    </div>
  );
}

export default StatusPage;
