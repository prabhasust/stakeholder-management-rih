// Observability test for FR-015, FR-018 and NFR-002: each command emits one record of operation, count and outcome, and nothing else.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";
import { runReconcileCommand } from "../../data/synthetic/reconcile-local-pack";

/** The JSON lines on standard error that look like audit records. */
function auditRecords(stderr: string): Array<Record<string, unknown>> {
  return stderr.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line) as Record<string, unknown>);
}

describe("NFR-002 payload-free audit records", () => {
  it("is emitted once by the reconcile command, with operation, count and outcome only", () => {
    const stderr: string[] = [];
    runReconcileCommand(
      ["--pack", "data/synthetic/generated", "--seeds", "data/synthetic/seeds", "--required-values", "data/synthetic/reconciliation/local-required-values.json"],
      { stdout: () => undefined, stderr: (text) => stderr.push(text) },
    );
    const records = auditRecords(stderr.join(""));
    expect(records).toHaveLength(1);
    expect(Object.keys(records[0]).sort()).toEqual(["count", "operation", "outcome"]);
    expect(records[0]).toMatchObject({ operation: "reconcile-local-pack", outcome: "success" });
  });

  it("is emitted once by a generate command with a supplied list, and holds no name or candidate", () => {
    const base = mkdtempSync(join(tmpdir(), "f048-observability-"));
    const list = join(base, "list.csv");
    writeFileSync(list, "name,organisation\nZorbian Quillmaster,Invented Panel\nQuinn Marlow,Invented Panel\n");
    const stderr: string[] = [];
    const exitCode = runGenerateCommand(
      ["--fixed-seed", "2026-12-01", "--config", "data/synthetic/config/pack.json", "--output", join(base, "out"), "--office-holder-list", list, "--list-date", new Date().toISOString().slice(0, 10)],
      { stdout: () => undefined, stderr: (text) => stderr.push(text) },
      {},
    );
    expect(exitCode).toBe(0);
    const records = auditRecords(stderr.join(""));
    expect(records).toHaveLength(1);
    expect(Object.keys(records[0]).sort()).toEqual(["count", "operation", "outcome"]);
    expect(JSON.stringify(records[0])).not.toMatch(/Quillmaster|Marlow/);
    expect(records[0]).toMatchObject({ operation: "generate-pack", outcome: "success" });
  });

  it("records a failure with a count of zero", () => {
    const stderr: string[] = [];
    runGenerateCommand(["--fixed-seed", "x", "--config", join(tmpdir(), "no-such-config.json"), "--output", join(tmpdir(), "f048-no-output")], { stdout: () => undefined, stderr: (text) => stderr.push(text) }, {});
    expect(auditRecords(stderr.join(""))).toEqual([{ operation: "generate-pack", count: 0, outcome: "failure" }]);
  });
});
