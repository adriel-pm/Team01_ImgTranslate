import type { ReactNode } from "react";

/**
 * A panel with camera-viewfinder corner marks. Purely decorative: it tells
 * the user "this is the camera app" without adding any text.
 *
 * Used for the greeting on the home page and the empty state on History.
 * The four corner marks are aria-hidden spans, so a screen reader just reads
 * the children.
 */

interface ViewfinderFrameProps {
  children: ReactNode;
  /** Extra classes for padding and spacing, e.g. "px-6 py-8". */
  className?: string;
}

// Shared by all four corners: a 16px square with two borders showing.
// Tailwind only sees complete class names, so each corner spells out its own.
const corner = "pointer-events-none absolute h-4 w-4 border-accent/70";

function ViewfinderFrame({ children, className = "" }: ViewfinderFrameProps) {
  return (
    <div className={`relative rounded-xl border border-line bg-wash/70 ${className}`}>
      <span aria-hidden="true" className={`${corner} left-3 top-3 rounded-tl-md border-l-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} right-3 top-3 rounded-tr-md border-r-2 border-t-2`} />
      <span aria-hidden="true" className={`${corner} bottom-3 left-3 rounded-bl-md border-b-2 border-l-2`} />
      <span aria-hidden="true" className={`${corner} bottom-3 right-3 rounded-br-md border-b-2 border-r-2`} />
      {children}
    </div>
  );
}

export default ViewfinderFrame;
