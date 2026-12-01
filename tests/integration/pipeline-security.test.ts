// Tests secret-free fork runs and independent events for FR-005, NFR-ARC-02 and CHK021.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("F-001 pipeline security", () => {
  it("uses fork-safe read-only settings and independent push and pull-request runs", () => {
    const workflow = readFileSync("pipeline/proposed/ci.yml", "utf8");
    expect(workflow).toContain("permissions:");
    expect(workflow).toContain("contents: read");
    expect(workflow).not.toMatch(/secrets\.|azure|tenant|deploy/i);
    expect(workflow).toContain("  push:");
    expect(workflow).toContain("  pull_request:");
    expect(workflow).not.toMatch(/concurrency:/i);
    expect(workflow).not.toMatch(/cancel-in-progress:\s*true/i);
  });
});
