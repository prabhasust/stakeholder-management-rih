// T055 (F-010 NFR-PERF-02, FE-33, DG-08): the first-load JavaScript stays inside the budget recorded by T001.
// A P10 gap: the budget is the base size plus 20%, so this passes before any shell code. It stays so a later change
// that grows the first load is caught.
import { rmSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { firstLoadGzipBytes } from "../helpers/bundle-size";
import { buildWebApp } from "../helpers/web-build";

/** Base measurement 144,610 bytes gzip x 1.2, rounded down (implementation-notes.md "Bundle budget"). */
const BUDGET_BYTES_GZIP = 173_532;

describe("first-load JavaScript budget", () => {
  it("is not above the budget in implementation-notes.md", async () => {
    const folder = await buildWebApp();
    try {
      expect(firstLoadGzipBytes(folder)).toBeLessThanOrEqual(BUDGET_BYTES_GZIP);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  }, 120_000);
});
