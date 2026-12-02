// FR-012, NFR-SEC-A07 (threat T-17): the two governance checks pass now, and a later task that names a scope the
// register does not approve makes this test fail. It passes while the register holds the approved entries (H1).
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function run(script: string): { status: number | null; output: string } {
  const result = spawnSync("python3", [script], { encoding: "utf8" });
  return { status: result.status, output: `${result.stdout}${result.stderr}` };
}

describe("governance checks", () => {
  it("check_graph_scopes.py finds no unapproved scope in the code", () => {
    const result = run("governance/scripts/check_graph_scopes.py");
    expect(result.status, result.output).toBe(0);
  });

  it("check_residency.py finds no region or service outside Australia", () => {
    const result = run("governance/scripts/check_residency.py");
    expect(result.status, result.output).toBe(0);
  });
});
