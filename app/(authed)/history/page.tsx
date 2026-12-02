"use client";

import ViewfinderFrame from "@/components/landing/ViewfinderFrame";
import LinkButton from "@/components/ui/LinkButton";
import useAuth from "@/hooks/useAuth";

/**
 * History. Runs inside AppShell, which supplies the <main> and the padding,
 * so this returns a plain <div> (a second <main> would be invalid HTML).
 *
 * Saving translations to Firestore is not built yet, so for signed-in users
 * this is an empty state whose job is to send them somewhere useful: the
 * "Start translating" button.
 */
function HistoryPage() {
  const { user } = useAuth();

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">History</h1>

      <ViewfinderFrame className="mt-6 px-6 py-9 sm:px-9">
        <p className="max-w-prose text-[15px] leading-relaxed text-muted">
          {user?.isGuest
            ? "Guest sessions don't save history. Create an account to keep your translations across visits."
            : "Nothing saved yet. Translations you save will appear here."}
        </p>

        <div className="mt-6 max-w-xs">
          <LinkButton href="/translate" fullWidth>
            Start translating
          </LinkButton>
        </div>
      </ViewfinderFrame>
    </div>
  );
}

export default HistoryPage;
