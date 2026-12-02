import type { TextBlock } from "@/lib/types";

interface BoundingBoxOverlayProps {
  blocks: TextBlock[];
  imageWidth: number;
  imageHeight: number;
}

// These sit on top of the user's PHOTO, not on the page, so they cannot use the
// theme tokens: the light blue and coral are chosen to be visible on both light
// and dark photos. Each box also gets a dark outline underneath (the "halo"),
// which keeps a thin line readable on a bright or busy background.
const BOX_OK = "#8DB0FF"; // same as the accent token
const BOX_LOW_CONFIDENCE = "#FF8B85"; // same as the danger token
const HALO = "rgba(17, 22, 31, 0.65)"; // the paper token at 65%

/**
 * Draws one rectangle per detected word, positioned using the image's
 * natural pixel dimensions as the SVG viewBox -- this means the boxes
 * scale correctly however large or small the image is actually displayed,
 * without any manual coordinate math.
 */
function BoundingBoxOverlay({ blocks, imageWidth, imageHeight }: BoundingBoxOverlayProps) {
  if (blocks.length === 0 || imageWidth === 0) return null;

  return (
    <svg
      viewBox={`0 0 ${imageWidth} ${imageHeight}`}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {blocks.map((block) => {
        const box = {
          x: block.position.x,
          y: block.position.y,
          width: block.position.width,
          height: block.position.height,
          fill: "none",
          rx: 2,
        };
        return (
          <g key={block.blockIndex}>
            <rect {...box} stroke={HALO} strokeWidth={5} />
            {/* Flag low-confidence words in red so the user knows to double-check
                them -- the same idea called out in the original CIS 453 activity
                diagram ("flag low-confidence words below threshold"). */}
            <rect {...box} stroke={block.confidence < 0.6 ? BOX_LOW_CONFIDENCE : BOX_OK} strokeWidth={2.5} />
          </g>
        );
      })}
    </svg>
  );
}

export default BoundingBoxOverlay;
