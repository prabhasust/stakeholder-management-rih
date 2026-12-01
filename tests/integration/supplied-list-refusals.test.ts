// Refusal tests of the generator command for FR-015, FR-020 and SC-005 (TS-20): a refusal writes nothing and never falls back.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";

const CONFIG = "data/synthetic/config/pack.json";
const LIST_ONLY_NAME = "Zephyrine Quillmaster";
const today = () => new Date().toISOString().slice(0, 10);
const checkoutStatus = () => execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" });

function folder(): string {
  return mkdtempSync(join(tmpdir(), "f048-refusal-"));
}

function generate(listPath: string, output: string, env: NodeJS.ProcessEnv = {}) {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const exitCode = runGenerateCommand(
    ["--fixed-seed", "2026-12-01", "--config", CONFIG, "--output", output, "--office-holder-list", listPath, "--list-date", today()],
    { stdout: (text) => stdout.push(text), stderr: (text) => stderr.push(text) },
    env,
  );
  return { exitCode, stdout: stdout.join(""), stderr: stderr.join("") };
}

function expectRefusal(result: ReturnType<typeof generate>, code: string, output: string, statusBefore: string): void {
  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain(code);
  expect(`${result.stdout}${result.stderr}`).not.toContain(LIST_ONLY_NAME);
  expect(existsSync(output) ? readdirSync(output) : []).toEqual([]);
  expect(checkoutStatus()).toBe(statusBefore);
  expect(result.stdout).not.toContain("test list");
}

describe("FR-020 a supplied list that cannot be used is refused with a code, and never replaced by the test list", () => {
  const cases: Array<[string, string, (list: string) => void]> = [
    ["missing", "supplied-list-missing", () => undefined],
    ["a folder, not a file", "supplied-list-unreadable", (list) => mkdirSync(list)],
    ["over 5 MiB", "supplied-list-unreadable", (list) => writeFileSync(list, Buffer.alloc(5 * 1024 * 1024 + 1, "a"))],
    ["empty", "supplied-list-empty", (list) => writeFileSync(list, "name,organisation\n")],
    ["with a bad line", "supplied-list-line-invalid line 3", (list) => writeFileSync(list, `name,organisation\nAda Example,Org\n${LIST_ONLY_NAME},Org,Extra\n`)],
  ];
  for (const [label, code, make] of cases) {
    it(`refuses a list that is ${label}`, () => {
      const statusBefore = checkoutStatus();
      const base = folder();
      const list = join(base, "list.csv");
      const output = join(base, "out");
      make(list);
      expectRefusal(generate(list, output), code, output, statusBefore);
    });
  }
});

describe("FR-015 a supplied list is refused where it could leak", () => {
  it("refuses a list in a pipeline (CI=true)", () => {
    const statusBefore = checkoutStatus();
    const base = folder();
    const list = join(base, "list.csv");
    writeFileSync(list, `name,organisation\n${LIST_ONLY_NAME},Org\n`);
    const output = join(base, "out");
    expectRefusal(generate(list, output, { CI: "true" }), "supplied-list-in-pipeline", output, statusBefore);
  });

  it("refuses a list inside a checkout", () => {
    const statusBefore = checkoutStatus();
    const checkout = folder();
    mkdirSync(join(checkout, ".git"));
    const list = join(checkout, "list.csv");
    writeFileSync(list, `name,organisation\n${LIST_ONLY_NAME},Org\n`);
    const output = join(folder(), "out");
    expectRefusal(generate(list, output), "supplied-list-inside-checkout", output, statusBefore);
  });

  it("refuses an output inside a checkout, also through a link", () => {
    const statusBefore = checkoutStatus();
    const checkout = folder();
    mkdirSync(join(checkout, ".git"));
    const list = join(folder(), "list.csv");
    writeFileSync(list, `name,organisation\n${LIST_ONLY_NAME},Org\n`);
    const direct = join(checkout, "out");
    expectRefusal(generate(list, direct), "output-inside-checkout", direct, statusBefore);
    const link = join(folder(), "link");
    symlinkSync(checkout, link);
    expectRefusal(generate(list, join(link, "out")), "output-inside-checkout", direct, statusBefore);
  });
});
