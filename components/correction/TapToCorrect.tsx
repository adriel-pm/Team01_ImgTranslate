import type { TextBlock } from "@/lib/types";

interface TapToCorrectProps {
  blocks: TextBlock[];
  imageWidth: number;
  imageHeight: number;
  onSelectBlock: (block: TextBlock) => void;
}

/**
 * Invisible tappable regions laid directly over each detected word's
 * bounding box, using the same viewBox-matched-to-image-pixels approach
 * as BoundingBoxOverlay from the OCR sprint, so a tap always lands on the
 * correct word regardless of display size.
 *
 * Keyboard focus: the app-wide :focus-visible rule draws a CSS ring, and CSS
 * rings do not render on SVG shapes -- so before this fix a keyboard user
 * could Tab onto a word and see nothing. We draw the focus indicator as an
 * SVG stroke instead (focus-visible:stroke-accent).
 */
function TapToCorrect({ blocks, imageWidth, imageHeight, onSelectBlock }: TapToCorrectProps) {
  if (blocks.length === 0 || imageWidth === 0) return null;

  return (
    <svg viewBox={`0 0 ${imageWidth} ${imageHeight}`} className="absolute inset-0 h-full w-full">
      {blocks.map((block) => (
        <rect
          key={block.blockIndex}
          x={block.position.x}
          y={block.position.y}
          width={block.position.width}
          height={block.position.height}
          rx={3}
          fill="transparent"
          stroke="transparent"
          strokeWidth={4}
          className="cursor-pointer outline-none hover:fill-accent/10 focus-visible:fill-accent/10 focus-visible:stroke-accent"
          role="button"
          tabIndex={0}
          aria-label={`Correct "${block.text}"`}
          onClick={() => onSelectBlock(block)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelectBlock(block);
            }
          }}
        />
      ))}
    </svg>
  );
}

export default TapToCorrect;
