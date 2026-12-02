/**
 * The landing page's one illustration: what ImgTranslate actually does,
 * shown on a real-world example instead of described in a sentence.
 *
 * A Spanish wet-floor sign sits inside a camera viewfinder, the words the
 * OCR step would find are boxed, and the translation and scene description
 * appear underneath -- the same three results the /translate page produces.
 *
 * Everything is inline SVG with explicit colours, so it needs no image files
 * and renders identically everywhere. The SVG itself is aria-hidden; the
 * meaning is carried by the real text below it and the figcaption, which is
 * what a screen reader user hears.
 */

// Signage yellow is the only bright colour on the page, and it lives inside
// the illustration on purpose: it is the "real world" the camera is looking at.
const SIGN = "#F5C518";
const SIGN_EDGE = "#C99A0C";
const SIGN_TEXT = "#1B1B1B";
const BOX = "#8DB0FF"; // matches the accent token in tailwind.config.ts

// One rectangle per word the OCR step would return, in image coordinates.
const ocrBoxes = [
  { x: 143, y: 146, width: 114, height: 27 },
  { x: 167, y: 175, width: 66, height: 26 },
  { x: 148, y: 203, width: 104, height: 26 },
];

function ViewfinderDemo() {
  return (
    <figure className="w-full">
      <div className="relative overflow-hidden rounded-xl border border-line bg-wash">
        <svg viewBox="0 0 400 300" className="block h-auto w-full" aria-hidden="true" focusable="false">
          {/* hallway: wall, floor, and floor tiles in rough perspective */}
          <rect width="400" height="300" fill="#151B26" />
          <rect y="118" width="400" height="182" fill="#1B2230" />
          <g stroke="#252E3F" strokeWidth="1">
            <line x1="0" y1="160" x2="400" y2="160" />
            <line x1="0" y1="205" x2="400" y2="205" />
            <line x1="0" y1="258" x2="400" y2="258" />
            <line x1="200" y1="118" x2="40" y2="300" />
            <line x1="200" y1="118" x2="360" y2="300" />
            <line x1="200" y1="118" x2="-120" y2="300" />
            <line x1="200" y1="118" x2="520" y2="300" />
          </g>

          {/* the sign: an A-frame panel with a warning triangle */}
          <ellipse cx="200" cy="262" rx="92" ry="9" fill="#0E131B" opacity="0.7" />
          <rect x="186" y="56" width="28" height="14" rx="4" fill={SIGN_EDGE} />
          <polygon points="148,70 252,70 276,258 124,258" fill={SIGN} stroke={SIGN_EDGE} strokeWidth="3" strokeLinejoin="round" />
          <polygon points="200,88 222,126 178,126" fill={SIGN_TEXT} />
          <rect x="198" y="100" width="4" height="13" rx="1" fill={SIGN} />
          <rect x="198" y="116" width="4" height="4" rx="1" fill={SIGN} />
          <g fill={SIGN_TEXT} fontFamily="'IBM Plex Sans', Arial, sans-serif" fontWeight="700" textAnchor="middle">
            <text x="200" y="167" fontSize="19" letterSpacing="1">CUIDADO</text>
            <text x="200" y="195" fontSize="19" letterSpacing="1">PISO</text>
            <text x="200" y="223" fontSize="19" letterSpacing="1">MOJADO</text>
          </g>

          {/* what the OCR step finds: one box per detected word */}
          {ocrBoxes.map((box) => (
            <rect key={box.y} {...box} rx="3" fill={BOX} fillOpacity="0.14" stroke={BOX} strokeWidth="2" />
          ))}

          {/* viewfinder corners */}
          <g fill="none" stroke="#E7EAF0" strokeWidth="3" strokeLinecap="round">
            <path d="M16 46 V16 H46" />
            <path d="M354 16 H384 V46" />
            <path d="M384 254 V284 H354" />
            <path d="M46 284 H16 V254" />
          </g>
        </svg>

        {/* one scan pass on load -- the only motion on the page. The global
            reduced-motion rule in globals.css collapses it to nothing. */}
        <div
          className="pointer-events-none absolute inset-x-6 h-px bg-accent opacity-0 shadow-[0_0_12px_2px_rgba(141,176,255,0.45)] motion-safe:animate-scan"
          aria-hidden="true"
        />
      </div>

      {/* the three results, as real text */}
      <div className="mt-3 rounded-xl border border-line bg-wash px-5 py-4">
        <p className="text-sm text-muted">Spanish to English</p>
        <p className="mt-1 text-lg font-medium text-ink" lang="en">
          Caution: wet floor
        </p>

        <p className="mt-4 text-sm text-muted">In the scene</p>
        <p className="mt-1 text-[15px] leading-relaxed text-ink">
          A yellow warning sign standing on a freshly mopped hallway floor.
        </p>

        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true" focusable="false">
            <path d="M3 8h3l4-4v12l-4-4H3z" fill="currentColor" />
            <path d="M13 7a4 4 0 0 1 0 6M15.5 4.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          Both are read aloud on request
        </p>
      </div>

      <figcaption className="sr-only">
        Example: ImgTranslate reads a Spanish wet-floor sign that says Cuidado, piso mojado, translates
        it to Caution: wet floor, and describes the scene.
      </figcaption>
    </figure>
  );
}

export default ViewfinderDemo;
