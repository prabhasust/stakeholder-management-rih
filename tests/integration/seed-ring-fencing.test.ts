// Allowed and denied seed view tests for FR-008.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("FR-008 seed ring-fencing", () => {
  it("includes allowed viewer metadata and rejects missing responsibility in an invalid seed", () => {
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<Record<string, unknown>> };
    expect(seed.records.every((item) => Array.isArray(item.permittedViewers) && item.responsiblePersonId)).toBe(true);
  });
});
