// Vitest configuration for `npm run run:ai-capture-shown` (F-020 T087): collects the one runner script and nothing else.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    // Makes the local TLS certificate once, as the main configuration does.
    globalSetup: ["tests/helpers/global-setup.ts"],
    include: ["scripts/run-ai-capture-shown.ts"],
  },
});
