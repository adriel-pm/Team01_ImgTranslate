/**
 * Decorative page background: a very faint dot grid with a soft blue glow
 * at the top, fading to the plain page colour further down.
 *
 * WHY it exists: a flat #11161F page reads as "unfinished". This adds depth
 * without adding anything to read, click or animate.
 *
 * HOW it works: the parent must be `relative isolate`. `-z-10` then puts this
 * layer above the parent's background but beneath all of its content, so no
 * other element needs a z-index. The look itself lives in the `.bg-dots` class
 * in app/globals.css.
 *
 * It is aria-hidden and ignores the pointer, so it is invisible to screen
 * readers and never blocks a click.
 */

interface BackdropProps {
  /** Extra classes, e.g. to change the height on one page. */
  className?: string;
}

function Backdrop({ className = "" }: BackdropProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] bg-dots ${className}`}
    />
  );
}

export default Backdrop;
