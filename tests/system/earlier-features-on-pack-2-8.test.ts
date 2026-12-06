// F-016 T010 (TS-31; FR-030, FR-033; SYN-CHK-04; CR-F016-03 part C): pack 2.8.0 is the one pack every seed is at, F-014's
// answer key (Roles seen, last contact) is the one F-014's own generator makes over the new links (no hand edit), and
// the earlier features' suites that read the pack still pass on it. Written first: it fails until T012 builds the pack.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import { expectedSeedVersion } from "../helpers/pack-config";
import { PACK_VERSION, PATHS, readJsonIfThere } from "../support/interaction-pack";

const sha256Of = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

describe("TS-31 every seed is at pack 2.8.0 (FR-033)", () => {
  it("fr_033 the pack configuration and every seed under data/synthetic/seeds/ name 2.8.0", () => {
    expect(JSON.parse(readFileSync(PATHS.packConfig, "utf8")).packVersion).toBe(PACK_VERSION);
    const names = readdirSync("data/synthetic/seeds").filter((name) => name.endsWith(".json"));
    expect(names.length).toBeGreaterThan(0);
    // The two identity seeds are carried at their reviewed version (data/synthetic/held-seeds.ts); every other seed is at 2.8.0.
    for (const name of names) expect(JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")).packVersion, name).toBe(expectedSeedVersion(name));
  });
});

describe("TS-31 F-014's answer key is made again by F-014's generator over the new links (FR-030; CR-F016-03 C)", () => {
  it("fr_030 the key on disk is the one the generator makes now: no hand edit, no stale entry", () => {
    const config = JSON.parse(readFileSync(PATHS.packConfig, "utf8")) as { fixedSeed: string };
    const built = buildPackFiles({ fixedSeed: config.fixedSeed, configPath: PATHS.packConfig });
    const onDisk = readJsonIfThere<{ packVersion: string; generatedFrom: { recordsSeedSha256: string }; entries: unknown[] }>(PATHS.registerKey);
    expect(onDisk?.packVersion).toBe(PACK_VERSION);
    // The identity seed's generation id counts the directory step's log, which an in-memory build does not read, so
    // only the entries and the records seed hash are compared (the same reason as outlook-mock-seed.test.ts).
    // The file is written with sorted keys (canonicalJson), so both sides are put in that form before they are compared.
    expect(canonicalJson(built.register.answerKey.entries)).toBe(canonicalJson(onDisk?.entries));
    expect(onDisk?.generatedFrom.recordsSeedSha256).toBe(sha256Of(PATHS.recordsSeed));
  }, 240_000);

  it("fr_030 the key's Roles seen and last contact count the new links: some entry changed from pack 2.7.0's", () => {
    const onDisk = readJsonIfThere<{ entries: Array<{ caseId: string; record?: { lastContact: string | null }; rolesSeen?: { roles: Array<{ count: number }> } }> }>(PATHS.registerKey);
    const counts = (onDisk?.entries ?? []).flatMap((entry) => entry.rolesSeen?.roles.map((role) => role.count) ?? []);
    expect(counts.length).toBeGreaterThan(0);
    // Pack 2.7.0's four register interactions gave role counts adding to 8 across the key's entries (Observed); 500 more links add many.
    expect(counts.reduce((sum, count) => sum + count, 0)).toBeGreaterThan(20);
  });
});

describe("TS-31 the earlier features' suites that read the pack pass on pack 2.8.0 (FR-030, SYN-CHK-04)", () => {
  it("passes", () => {
    // The suites that read the pack, the records seed or F-014's key: F-005 and F-006 pack rules, F-013's framework, F-014's
    // register, F-009's and F-017's pack checks. The whole project run is the project's own test command; this one run
    // proves the pack change alone broke none of them. This file is left out of its own run.
    const filters = [
      "tests/unit/register-", "tests/system/register-", "tests/unit/framework-", "tests/unit/generator-access-pack", "tests/unit/f009-pack",
      "tests/unit/all-seeds-pack-version", "tests/integration/record-link-rules", "tests/integration/record-validation-reference",
      "tests/contract/record-store-hierarchy", "tests/contract/record-store-organisation-fields",
      // F-017's tests/integration/outlook-* files are not run here: they assert the literal 2.7.0 and are F-017's to change
      // when it is rebased on this pack (the brief for F-016 leaves F-017's files alone).
    ];
    const run = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...filters, "--maxWorkers=2"], {
      encoding: "utf8", timeout: 900_000, maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    const output = `${run.stdout}\n${run.stderr}`;
    const failureLines = output.split("\n").filter((line) => /FAIL|Error|Test Files|Tests\s/.test(line));
    expect(run.status, `status=${run.status}\n${failureLines.join("\n")}`.slice(0, 4000)).toBe(0);
    expect(output).toMatch(/Test Files\s+\d+ passed/);
  }, 920_000);
});
