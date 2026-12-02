import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import TapToCorrect from "@/components/correction/TapToCorrect";

import type { TextBlock } from "@/lib/types";

const blocks: TextBlock[] = [
  { text: "cuidado", confidence: 0.9, blockIndex: 0, position: { x: 0, y: 0, width: 50, height: 20 } },
  { text: "salida", confidence: 0.4, blockIndex: 1, position: { x: 0, y: 30, width: 50, height: 20 } },
];

describe("TapToCorrect", () => {
  it("renders nothing when OCR found no text", () => {
    const { container } = render(
      <TapToCorrect blocks={[]} imageWidth={100} imageHeight={100} onSelectBlock={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing before the image dimensions are known", () => {
    // imageWidth 0 means the <img> has not loaded yet; drawing the overlay
    // then would put every tap target in the wrong place.
    const { container } = render(
      <TapToCorrect blocks={blocks} imageWidth={0} imageHeight={0} onSelectBlock={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("gives each word an accessible name naming that word", () => {
    render(<TapToCorrect blocks={blocks} imageWidth={100} imageHeight={100} onSelectBlock={vi.fn()} />);
    expect(screen.getByRole("button", { name: 'Correct "cuidado"' })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: 'Correct "salida"' })).toBeInTheDocument();
  });

  it("selects the right block on click", async () => {
    const onSelectBlock = vi.fn();
    render(<TapToCorrect blocks={blocks} imageWidth={100} imageHeight={100} onSelectBlock={onSelectBlock} />);

    await userEvent.click(screen.getByRole("button", { name: 'Correct "salida"' }));
    expect(onSelectBlock).toHaveBeenCalledWith(blocks[1]);
  });

  it("selects on Enter and on Space from the keyboard", async () => {
    const onSelectBlock = vi.fn();
    render(<TapToCorrect blocks={blocks} imageWidth={100} imageHeight={100} onSelectBlock={onSelectBlock} />);

    const target = screen.getByRole("button", { name: 'Correct "cuidado"' });
    target.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");

    // Two activations of the same word. This is the test that protects the
    // keyboard path on an SVG element, which is the easiest thing in this
    // component to break and the hardest to notice.
    expect(onSelectBlock).toHaveBeenCalledTimes(2);
  });
});