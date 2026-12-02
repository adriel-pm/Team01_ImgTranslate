import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import TranslationResultDisplay from "@/components/output/TranslationResult";

import type { TranslationResult } from "@/lib/types";

const result: TranslationResult = {
  originalText: "cuidado piso mojado",
  translatedText: "caution wet floor",
  sourceLanguage: "es",
  targetLanguage: "en",
  segments: [],
};

describe("TranslationResultDisplay", () => {
  it("renders nothing before there is a result", () => {
    const { container } = render(<TranslationResultDisplay result={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows both the original and the translation", () => {
    render(<TranslationResultDisplay result={result} />);
    expect(screen.getByText("cuidado piso mojado")).toBeInTheDocument();
    expect(screen.getByText("caution wet floor")).toBeInTheDocument();
  });

  it("hides the read-aloud button when no translation happened", () => {
    // Same source and target: there is nothing new to read out, and a
    // button that speaks text the user already has is noise for a screen
    // reader user tabbing through.
    render(<TranslationResultDisplay result={{ ...result, sourceLanguage: "en" }} />);
    expect(screen.queryByRole("button", { name: /read translation aloud/i })).toBeNull();
  });
});