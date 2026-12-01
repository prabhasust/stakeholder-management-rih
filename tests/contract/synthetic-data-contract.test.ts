// F-003 JSON contract tests for FR-017, FR-022 and FR-023.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("FR-017 synthetic pack contract", () => {
  it("requires separate pending and approved review outcomes", () => {
    const pack = JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as Record<string, unknown>;
    const review = pack.review as Record<string, unknown>;
    expect(["pending", "approved"]).toContain(review.status);
  });
});
