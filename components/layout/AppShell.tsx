import type { ReactNode } from "react";

import Backdrop from "@/components/layout/Backdrop";
import TopNav from "@/components/layout/TopNav";

interface AppShellProps {
  children: ReactNode;
}

/**
 * The frame around every signed-in page: navigation on top, one <main> below.
 *
 * Pages rendered inside this shell must NOT add their own <main> or their own
 * page padding. Nested <main> elements are invalid HTML, and a screen reader
 * announces "main landmark" twice. Use a <div> and let the shell pad it.
 *
 * `isolate` + <Backdrop/> give the page its faint dotted background without
 * touching the stacking order of the content.
 */
function AppShell({ children }: AppShellProps) {
  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-paper">
      <Backdrop />
      <TopNav />
      <main id="main" className="mx-auto max-w-2xl px-6 py-10">
        {children}
      </main>
    </div>
  );
}

export default AppShell;
