import { render } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";

import TranslationResultDisplay from "@/components/output/TranslationResult";

import type { TranslationResult } from "@/lib/types";

const result: TranslationResult = {
  originalText: "cuidado",
  translatedText: "caution",
  sourceLanguage: "es",
  targetLanguage: "en",
  segments: [],
};

// Runs the real axe engine against a rendered container and returns only
// the violations, so a failure message names the rule that broke.
async function violations(container: HTMLElement) {
  const results = await axe.run(container, {
    // Colour contrast cannot be computed in jsdom, which has no layout or
    // real stylesheet -- it is checked manually in the audit instead.
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.map((v) => v.id);
}

describe("accessibility", () => {
  it("TranslationResultDisplay has no axe violations", async () => {
    const { container } = render(<TranslationResultDisplay result={result} />);
    expect(await violations(container)).toEqual([]);
  });
});