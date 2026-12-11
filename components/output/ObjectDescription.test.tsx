import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ObjectDescription from "@/components/output/ObjectDescription";

describe("ObjectDescription", () => {
  it("renders nothing before there is a description", () => {
    const { container } = render(<ObjectDescription result={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the heading and the description text", () => {
    render(<ObjectDescription result={{ description: "A yellow wet-floor sign in a hallway." }} />);
    expect(screen.getByRole("heading", { name: "What's in this image" })).toBeInTheDocument();
    expect(screen.getByText("A yellow wet-floor sign in a hallway.")).toBeInTheDocument();
  });

  it("offers a read-aloud button for the description", () => {
    render(<ObjectDescription result={{ description: "A yellow wet-floor sign in a hallway." }} />);
    expect(screen.getByRole("button", { name: "Read description aloud" })).toBeInTheDocument();
  });

  it("hides the read-aloud button when the description is empty", () => {
    // SpeakButton renders nothing for blank text -- a button that reads
    // nothing out is noise for a screen reader user tabbing through
    render(<ObjectDescription result={{ description: "   " }} />);
    expect(screen.queryByRole("button", { name: "Read description aloud" })).toBeNull();
  });
});
