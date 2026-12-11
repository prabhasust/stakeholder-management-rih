// Leak test of the supplied-list path for FR-015, SC-005, SYN-SAF-01, NFR-INT-10, NFR-SEC-D07 and SIM-ENV-05 (TS-15).
// A stand-in list of invented names is built; then every place a name could land is searched.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGenerateCommand } from "../../data/synthetic/generate-pack";

const CONFIG = "data/synthetic/config/pack.json";

// Names that only this run knows, so a hit in any output can only come from the supplied list.
const runTag = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const LIST_ONLY_NAMES = [`Zorbian Quillmaster${runTag}`, `Ottoline Fenwhistle${runTag}`];
// Planned first candidates that this list rejects, so rejected candidates exist to be found.
const REJECTED_CANDIDATES = ["Cecily Faraday", "Quinn Marlow", "Varga Odette"];
// The planned name of a new contact in the migration files (ARIA-P-006), a person the hub does not hold yet. The files
// write it as first-name and surname cells and as an email, so its two parts are searched with any short separator.
const NEW_CONTACT_PLANNED_NAME = "Beatrice Eastwood";
const NEW_CONTACT_NAME_PARTS = /beatrice\W{0,3}eastwood/i;

// The diff of an unfinished checkout is large, so it is compared by its hash.
const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1024 * 1024 * 1024 });
const checkoutState = () => `${git("status", "--porcelain")}${createHash("sha256").update(git("diff")).digest("hex")}`;

function filesUnder(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? filesUnder(join(folder, entry.name)) : [join(folder, entry.name)]));
}

function makeList(content: string): string {
  const list = join(mkdtempSync(join(tmpdir(), "f048-leak-list-")), "list.csv");
  writeFileSync(list, content);
  return list;
}

function build(list: string, output: string) {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const exitCode = runGenerateCommand(
    ["--fixed-seed", "2026-12-01", "--config", CONFIG, "--output", output, "--office-holder-list", list, "--list-date", new Date().toISOString().slice(0, 10)],
    { stdout: (text) => stdout.push(text), stderr: (text) => stderr.push(text) },
    {},
  );
  return { exitCode, text: `${stdout.join("")}${stderr.join("")}` };
}

/** Snapshot files that Vitest writes next to tests. */
function snapshotFiles(): string[] {
  return ["tests/unit/__snapshots__", "tests/integration/__snapshots__", "tests/security/__snapshots__"].filter((folder) => existsSync(folder));
}

describe("FR-015 a supplied-list build leaves no name anywhere", () => {
  const validList = `name,organisation\n${[...LIST_ONLY_NAMES, ...REJECTED_CANDIDATES, NEW_CONTACT_PLANNED_NAME].map((name) => `${name},An Invented Panel`).join("\n")}\n`;
  const watched = [...LIST_ONLY_NAMES, ...REJECTED_CANDIDATES];

  it("leaves no list name, rejected candidate or rejected new-contact name in the outputs, the console, the temporary folder or the checkout", () => {
    const stateBefore = checkoutState();
    const temporaryBefore = new Set(readdirSync(tmpdir()));
    const output = join(mkdtempSync(join(tmpdir(), "f048-leak-out-")), "out");
    const outputFolderName = output.split("/").slice(-2)[0];

    const result = build(makeList(validList), output);
    expect(result.exitCode, result.text).toBe(0);

    const outputs = filesUnder(output).map((file) => [file, readFileSync(file, "utf8")] as const);
    expect(outputs.length).toBeGreaterThan(30);
    // The list did reject candidates, so there were names to leak.
    const pack = JSON.parse(readFileSync(join(output, "pack.json"), "utf8")) as { screening: { counts: { rejectedTotal: number } } };
    expect(pack.screening.counts.rejectedTotal).toBeGreaterThanOrEqual(REJECTED_CANDIDATES.length);
    for (const [file, text] of outputs) for (const name of watched) expect(text, `${name} in ${file}`).not.toContain(name);
    for (const name of watched) expect(result.text, `${name} in the console`).not.toContain(name);
    // SYN-SAF-01: a new contact's name is screened like a cast name, so a list that holds it leaves it nowhere.
    for (const [file, text] of outputs) expect(text, `${NEW_CONTACT_PLANNED_NAME} in ${file}`).not.toMatch(NEW_CONTACT_NAME_PARTS);
    expect(result.text, `${NEW_CONTACT_PLANNED_NAME} in the console`).not.toMatch(NEW_CONTACT_NAME_PARTS);

    // No new file in the system temporary folder holds a name (the output folder itself is the one new folder).
    for (const entry of readdirSync(tmpdir()).filter((name) => !temporaryBefore.has(name) && name !== outputFolderName && !name.startsWith("f048-"))) {
      expect(entry).not.toMatch(/quillmaster|fenwhistle/i);
    }
    expect(snapshotFiles()).toEqual([]);
    expect(checkoutState()).toBe(stateBefore);
  });

  it("leaves no name in the console or the checkout when a person cannot be named", () => {
    const stateBefore = checkoutState();
    // One entry for every first initial with every family name of one pool (partial form 3) rejects every candidate drawn from it.
    const pool = JSON.parse(readFileSync("data/synthetic/persons/name-lists.json", "utf8")) as { groups: Record<string, { familyNames: string[] }> };
    const everyInitialAndFamily = "abcdefghijklmnopqrstuvwxyz".split("").flatMap((initial) => pool.groups["anglo-celtic"].familyNames.map((family) => `${initial} ${family}`));
    const failing = makeList(`name,organisation\n${[...everyInitialAndFamily, ...LIST_ONLY_NAMES].map((name) => `${name},X`).join("\n")}\n`);
    const output = join(mkdtempSync(join(tmpdir(), "f048-leak-fail-")), "out");
    const result = build(failing, output);
    expect(result.exitCode).toBe(1);
    expect(result.text).toMatch(/person-could-not-be-named (GOV|EVO)-\d{3}/);
    for (const name of [...LIST_ONLY_NAMES, ...everyInitialAndFamily.slice(0, 100)]) expect(result.text).not.toContain(name);
    expect(existsSync(output)).toBe(false);
    expect(checkoutState()).toBe(stateBefore);
  });

  it("prints no message and no stack for an unexpected error", () => {
    const missingConfig = join(mkdtempSync(join(tmpdir(), "f048-leak-config-")), "no-such-config.json");
    const stderr: string[] = [];
    const exitCode = runGenerateCommand(
      ["--fixed-seed", "2026-12-01", "--config", missingConfig, "--output", join(tmpdir(), "f048-never-made"), "--office-holder-list", makeList(`name,organisation\n${LIST_ONLY_NAMES[0]},X\n`), "--list-date", new Date().toISOString().slice(0, 10)],
      { stdout: () => undefined, stderr: (text) => stderr.push(text) },
      {},
    );
    expect(exitCode).toBe(1);
    const text = stderr.join("");
    expect(text).toContain("unexpected-error");
    expect(text).not.toMatch(/ENOENT|no such file|\bat .*:\d+/i);
    expect(text).not.toContain(LIST_ONLY_NAMES[0]);
  });
});
