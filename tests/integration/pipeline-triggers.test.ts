// Tests proposed pipeline events for FR-005, SC-003, NFR-ARC-05 and SIM-ENV-06.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 pipeline triggers", () => {
  it("configures branch push and pull request update events", () => {
    const workflow = readFileSync("pipeline/proposed/ci.yml", "utf8");
    expect(workflow).toContain("push:");
    expect(workflow).toContain("pull_request:");
  });
});
