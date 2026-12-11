import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import LiveAnnouncer from "@/components/accessibility/LiveAnnouncer";

describe("LiveAnnouncer", () => {
  it("is a polite status region", () => {
    render(<LiveAnnouncer message="Results ready" />);
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("Results ready");
  });

  it("exists even with no message yet", () => {
    // screen readers only announce changes to a region they already know
    // about, so the empty region has to be in the page from the start
    render(<LiveAnnouncer message={null} />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("updates in place when the message changes", () => {
    const { rerender } = render(<LiveAnnouncer message="Processing image" />);
    rerender(<LiveAnnouncer message="Correction saved" />);
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Correction saved");
  });

  it("is visually hidden but still in the accessibility tree", () => {
    render(<LiveAnnouncer message="Results ready" />);
    expect(screen.getByRole("status")).toHaveClass("sr-only");
  });
});
