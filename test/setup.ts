// Adds matchers like toBeInTheDocument() to expect().
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Unmount anything rendered in the previous test. Without this, two tests
// that render the same component both find two copies in the document and
// getByRole throws "found multiple elements".
afterEach(() => {
  cleanup();
});