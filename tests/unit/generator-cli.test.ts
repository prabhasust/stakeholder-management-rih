// Argument tests of the generator command for FR-017 and FR-019 (TS-17): no argument or variable clears a pack.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";

const CONFIG = "data/synthetic/config/pack.json";

function run(extra: string[], env: NodeJS.ProcessEnv = {}) {
  const folder = mkdtempSync(join(tmpdir(), "f048-cli-"));
  const output = join(folder, "out");
  const stderr: string[] = [];
  const exitCode = runGenerateCommand(["--fixed-seed", "2026-12-01", "--config", CONFIG, "--output", output, ...extra], { stdout: () => undefined, stderr: (text) => stderr.push(text) }, env);
  return { exitCode, stderr: stderr.join(""), output, folder };
}

function suppliedListArguments(folder: string, extra: string[]): string[] {
  const list = join(folder, "list.csv");
  writeFileSync(list, "name,organisation\nZorbian Quillmaster,Invented Body\n");
  return ["--office-holder-list", list, ...extra];
}

const today = () => new Date().toISOString().slice(0, 10);

describe("FR-017 no argument or variable clears a pack", () => {
  it("exits 2 and names an unknown argument", () => {
    const result = run(["--cleared-for-client-showcase", "true"]);
    expect(result.exitCode).toBe(2);
    expect(result.stderr).toContain("usage --cleared-for-client-showcase");
  });

  it("keeps clearedForClientShowcase false whatever the environment says", () => {
    const result = run([], { CLEARED_FOR_CLIENT_SHOWCASE: "true", SRIH_CLEARED: "1" });
    expect(result.exitCode).toBe(0);
    const pack = JSON.parse(readFileSync(join(result.output, "pack.json"), "utf8")) as { screening: { clearedForClientShowcase: boolean; clearanceStatus: string } };
    expect(pack.screening).toMatchObject({ clearedForClientShowcase: false, clearanceStatus: "not cleared for a client showcase" });
  });
});

describe("FR-019 list date and age", () => {
  it("refuses a supplied list with no list date", () => {
    const folder = mkdtempSync(join(tmpdir(), "f048-cli-"));
    const result = run(suppliedListArguments(folder, []));
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("list-date-missing");
  });

  it("refuses a list date that is not a calendar date or is in the future", () => {
    const folder = mkdtempSync(join(tmpdir(), "f048-cli-"));
    for (const date of ["2026-13-45", "yesterday", "2999-01-01"]) {
      const result = run(suppliedListArguments(folder, ["--list-date", date]));
      expect(result.exitCode, date).toBe(1);
      expect(result.stderr, date).toContain("list-date-invalid");
    }
  });

  it("exits 2 for a maximum list age outside 1 to 3650, or given with no supplied list", () => {
    const folder = mkdtempSync(join(tmpdir(), "f048-cli-"));
    for (const age of ["0", "3651", "abc", "1.5"]) {
      const result = run(suppliedListArguments(folder, ["--list-date", today(), "--max-list-age-days", age]));
      expect(result.exitCode, age).toBe(2);
      expect(result.stderr, age).toContain("usage --max-list-age-days");
    }
    const withNoList = run(["--max-list-age-days", "30"]);
    expect(withNoList.exitCode).toBe(2);
    expect(withNoList.stderr).toContain("usage --max-list-age-days");
  });
});
