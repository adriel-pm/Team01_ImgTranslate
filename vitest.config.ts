/// <reference types="vitest" />
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    // jsdom gives us document/window so component tests can render.
    environment: "jsdom",
    globals: true,
    setupFiles: ["./test/setup.ts"],
    // Only our own tests. Without this, vitest will try to run anything
    // test-shaped inside node_modules.
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
  },
  resolve: {
    alias: {
      // Mirrors the "@/*" path in tsconfig.json. Vitest does not read
      // tsconfig paths on its own, so forgetting this makes every
      // "@/lib/..." import fail to resolve inside tests only.
      "@": fileURLToPath(new URL("./", import.meta.url)),
    },
  },
});