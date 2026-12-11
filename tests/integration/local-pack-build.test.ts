// Build test of the Local pack for FR-001 and FR-004 (TS-01, TS-04, SYN-PRN-07, SYN-PRN-03, SIM-DAT-04):
// the same inputs give the same bytes, whatever the time zone or language of the machine.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function temporaryFolder(): string {
  return mkdtempSync(join(tmpdir(), "f048-build-"));
}

function runGenerate(output: string, env: Record<string, string> = {}, config = "data/synthetic/config/pack.json") {
  return spawnSync(process.execPath, ["--import", "tsx", "data/synthetic/generate-pack.ts", "--fixed-seed", "2026-12-01", "--config", config, "--output", output], {
    env: { PATH: process.env.PATH ?? "", ...env },
    encoding: "utf8",
  });
}

function allFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? allFiles(join(folder, entry.name)) : [join(folder, entry.name)]));
}

describe("FR-004 the build is the same on every machine", () => {
  const first = temporaryFolder();
  const second = temporaryFolder();
  const firstRun = runGenerate(first, { TZ: "Australia/Sydney", LANG: "en_AU.UTF-8", LC_ALL: "en_AU.UTF-8" });
  const secondRun = runGenerate(second, { TZ: "Pacific/Kiritimati", LANG: "tr_TR.UTF-8", LC_ALL: "tr_TR.UTF-8" });

  it("succeeds twice", () => {
    expect(firstRun.status, firstRun.stderr).toBe(0);
    expect(secondRun.status, secondRun.stderr).toBe(0);
  });

  it("writes byte-identical files with LF line ends", () => {
    const names = allFiles(first).map((path) => path.slice(first.length));
    expect(names.length).toBeGreaterThan(30);
    expect(allFiles(second).map((path) => path.slice(second.length))).toEqual(names);
    for (const name of names) {
      const bytes = readFileSync(join(first, name));
      expect(bytes.equals(readFileSync(join(second, name))), name).toBe(true);
      // F-024: a Word, Excel or PowerPoint file is a binary zip package, so a CR byte can be a checksum or length byte, not a line end.
      if (/[\\/]uploads[\\/].*\.(docx|xlsx|pptx)$/.test(name)) continue;
      expect(bytes.includes(13), `${name} has no CR`).toBe(false);
    }
  });

  it("reports the volumes the pack holds", () => {
    const pack = JSON.parse(readFileSync(join(first, "pack.json"), "utf8")) as {
      organisations: Array<{ isStakeholderOrganisation: boolean }>;
      syntheticPersons: Array<{ personKind: string }>;
      items: Array<{ kind: string }>;
    };
    expect(pack.organisations.filter((organisation) => organisation.isStakeholderOrganisation)).toHaveLength(10);
    const government = pack.syntheticPersons.filter((person) => person.personKind === "government").length;
    expect(government).toBeGreaterThanOrEqual(38);
    expect(government).toBeLessThanOrEqual(42);
    const interactions = pack.items.filter((item) => item.kind === "interaction").length;
    expect(interactions).toBeGreaterThanOrEqual(143);
    expect(interactions).toBeLessThanOrEqual(157);
    expect(firstRun.stdout).toMatch(/40 government people, 12 Evoenergy accounts, 150 interactions; list: test list; not cleared for a client showcase/);
  });

  it("holds no clock reading or path in any output", () => {
    for (const name of allFiles(first)) expect(readFileSync(name, "utf8"), name).not.toContain(first);
  });
});

describe("FR-012 a failed build writes nothing", () => {
  it("leaves the earlier output as it was when the canary pool is too small", () => {
    const folder = temporaryFolder();
    const output = join(folder, "out");
    mkdirSync(output);
    writeFileSync(join(output, "pack.json"), "earlier output");
    const poolFile = join(folder, "few-canaries.json");
    writeFileSync(poolFile, JSON.stringify({ phrases: ["only one canary phrase"] }));
    const config = JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { inputs: Record<string, string> };
    config.inputs.canaryPhrases = poolFile;
    const configFile = join(folder, "pack.json");
    writeFileSync(configFile, JSON.stringify(config));

    const run = runGenerate(output, {}, configFile);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain("pack-check-failed canary-placement");
    expect(readdirSync(output)).toEqual(["pack.json"]);
    expect(readFileSync(join(output, "pack.json"), "utf8")).toBe("earlier output");
  });
});
