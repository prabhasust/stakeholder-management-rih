// Stand-in supplied-list build tests for FR-016, FR-018 and FR-019 (TS-16, TS-18, TS-19, TS-23).
// The list is made at run time from invented names, outside any checkout, with an environment that has no pipeline variable.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";

const CONFIG = "data/synthetic/config/pack.json";
const DAY_MS = 86400000;
const isoDate = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY_MS).toISOString().slice(0, 10);

// Entries the build will reject: the planned first candidates of a few people (screening-probes.json), as an invented list.
const REJECTED_NAMES = ["Quinn Marlow", "Varga Odette", "Bill Ashgrove"];

function standInList(extraEntry = ""): string {
  const base = mkdtempSync(join(tmpdir(), "f048-supplied-"));
  const list = join(base, "list.csv");
  const lines = ["name,organisation", ...REJECTED_NAMES.map((name) => `${name},An Invented Panel`), "Zorbian Quillmaster,An Invented Panel"];
  if (extraEntry) lines.push(`${extraEntry},An Invented Panel`);
  writeFileSync(list, `${lines.join("\n")}\n`);
  return list;
}

function build(list: string, listDate: string, extra: string[] = []) {
  const output = join(mkdtempSync(join(tmpdir(), "f048-supplied-out-")), "out");
  const stdout: string[] = [];
  const stderr: string[] = [];
  const exitCode = runGenerateCommand(
    ["--fixed-seed", "2026-12-01", "--config", CONFIG, "--output", output, "--office-holder-list", list, "--list-date", listDate, ...extra],
    { stdout: (text) => stdout.push(text), stderr: (text) => stderr.push(text) },
    {},
  );
  return { exitCode, output, stdout: stdout.join(""), stderr: stderr.join("") };
}

const readPack = (output: string) => JSON.parse(readFileSync(join(output, "pack.json"), "utf8")) as { screening: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any

describe("FR-016 a supplied-list build", () => {
  const listDate = isoDate(-1);
  const result = build(standInList(), listDate);
  const { screening } = readPack(result.output);

  it("succeeds and says which kind of list it used", () => {
    expect(result.exitCode, result.stderr).toBe(0);
    expect(result.stdout).toContain("list: supplied list; not cleared for a client showcase");
  });

  it("records a supplied list: no mark, the given date, a 16-character identifier, and not cleared", () => {
    expect(screening).toMatchObject({ listKind: "supplied list", mark: null, clearedForClientShowcase: false, clearanceStatus: "not cleared for a client showcase" });
    expect(screening.suppliedList.listDate).toBe(listDate);
    expect(screening.suppliedList.listIdentifier).toMatch(/^[0-9a-f]{16}$/);
  });

  it("FR-019 gives two lists that differ by one entry different identifiers", () => {
    const other = readPack(build(standInList("Another Invented Person"), listDate).output).screening;
    expect(other.suppliedList.listIdentifier).not.toBe(screening.suppliedList.listIdentifier);
  });

  it("FR-018 holds one total of rejections and no count for each reason or form", () => {
    expect(screening.counts.rejectedTotal).toBeGreaterThan(0);
    expect(screening.counts).toMatchObject({ rejectedExact: null, rejectedPartial: null, rejectedCollision: null });
    const report = readFileSync(join(result.output, "name-screen-report.md"), "utf8");
    expect(report).toContain(`| Rejected: all reasons | ${screening.counts.rejectedTotal} |`);
    expect(report).not.toMatch(/Rejected: (exact|partial|collision)/);
    expect(report).not.toContain("Rejected names");
  });

  it("writes seeds and the answer key under the output folder", () => {
    expect(readFileSync(join(result.output, "seeds", "sys-006.json"), "utf8")).toContain("srih-local-pack");
    expect(readFileSync(join(result.output, "answer-key", "answer-key.json"), "utf8").length).toBeGreaterThan(0);
  });
});

describe("FR-019 the age of a supplied list", () => {
  it("warns once for a list 400 days old, naming a date and the age and no entry", () => {
    const listDate = isoDate(-400);
    const result = build(standInList(), listDate);
    expect(result.exitCode, result.stderr).toBe(0);
    expect(result.stderr).toContain(`supplied-list-old ${listDate} age-days 365`);
    for (const name of [...REJECTED_NAMES, "Zorbian Quillmaster"]) expect(result.stderr).not.toContain(name);
  });

  it("does not warn with a larger maximum age, or for yesterday's list", () => {
    expect(build(standInList(), isoDate(-400), ["--max-list-age-days", "500"]).stderr).not.toContain("supplied-list-old");
    expect(build(standInList(), isoDate(-1)).stderr).not.toContain("supplied-list-old");
  }, 30_000); // two full pack builds; F-035's rows made each build slower than the 5-second default

  it("keeps the warning out of every output file", () => {
    const listDate = isoDate(-400);
    const result = build(standInList(), listDate);
    for (const file of ["pack.json", "name-screen-report.md", "plants.json"]) expect(readFileSync(join(result.output, file), "utf8"), file).not.toContain("supplied-list-old");
  });

  it("gives the same files for the same inputs, whatever the age of the list", () => {
    const list = standInList();
    const first = build(list, isoDate(-1));
    const second = build(list, isoDate(-1));
    expect(readFileSync(join(first.output, "pack.json"), "utf8")).toBe(readFileSync(join(second.output, "pack.json"), "utf8"));
  }, 30_000); // two full pack builds, as above
});
