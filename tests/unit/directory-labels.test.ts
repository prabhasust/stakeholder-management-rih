// T105 (FR-033, SIM-DAT-01, SYN-SEED-01): group names and job titles are the baseline's own words, read at generation time.
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DirectoryStopped } from "../../data/synthetic/directory/directory-labels";
import { readDirectoryLabels } from "../../data/synthetic/directory/directory-labels";
import { buildWithLog, builtDirectoryPack, temporaryFolder } from "../helpers/directory-build";

const SIM = "governance/baseline/integration-simulation-spec.md";
const SYN = "governance/baseline/synthetic-data-spec.md";

/** The first cell of each row of the table under a heading, read here by a different route from the code under test. */
function firstColumn(path: string, heading: string): string[] {
  const lines = readFileSync(path, "utf8").split("\n");
  const start = lines.findIndex((line) => line.startsWith(heading));
  const rows: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("|")) rows.push(line.split("|")[1].trim());
    else if (rows.length > 0) break;
  }
  return rows.slice(2);
}

const personaCells = firstColumn(SIM, "### 6.2 ");
const characterCells = firstColumn(SYN, "### 5.3 ");
const sha256 = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

interface Graph { displayName: string; jobTitle?: string }
const records = () => builtDirectoryPack().pack.items.filter((item) => item.kind === "directory");

describe("directory labels", () => {
  it("reads the FS §2.2 Security role cells, one for each hub role, as the baseline words them (F-010)", () => {
    const roleCells = firstColumn("governance/baseline/functional-spec.md", "### 2.2 ");
    expect(roleCells).toHaveLength(9);
    expect(readDirectoryLabels().roleCells).toEqual(roleCells);
    expect(roleCells[0]).toBe("SRIH Engager");
  });

  it("reads the persona and character cells of the two baseline tables", () => {
    const labels = readDirectoryLabels();
    expect(labels.personaCells).toEqual(personaCells);
    expect(labels.characterCells).toEqual(characterCells);
    expect(personaCells).toContain("Engager");
    expect(characterCells).toContain("Others");
  });

  it("names each group SIM plus a verbatim persona cell, or the Others character cell for the non-hub group", () => {
    const allNames = records().filter((item) => item.directory?.itemKind === "group").map((item) => (item.realInterfaceForm as unknown as Graph).displayName);
    // F-006 (T029) adds eight team groups, named for their scope and level rather than a persona cell.
    const teamGroup = /^SIM (team (network|retail-facing)|owning team (network|retail-facing) (general|sensitive|restricted))$/;
    expect(allNames.filter((name) => teamGroup.test(name))).toHaveLength(8);
    const names = allNames.filter((name) => !teamGroup.test(name));
    const expected = [...personaCells, "Others"].map((cell) => `SIM ${cell}`);
    expect(names.slice().sort()).toEqual(expected.slice().sort());
  });

  it("gives each Evo-Sim job title as a verbatim persona or character cell", () => {
    const titles = records()
      .filter((item) => item.directory?.itemKind === "user" && item.directory.tenantKey === "evo-sim")
      .map((item) => (item.realInterfaceForm as unknown as Graph).jobTitle);
    expect(titles).toHaveLength(45);
    for (const title of titles) expect([...personaCells, ...characterCells], String(title)).toContain(title);
  });

  it("records the hashes of the two baseline files in the generation log", () => {
    const entry = builtDirectoryPack().directory.log.entries.at(-1);
    expect(entry?.baselineHashes).toEqual({ integrationSimulationSpec: sha256(SIM), syntheticDataSpec: sha256(SYN) });
  });

  it("stops with no output when the baseline tables cannot be read", () => {
    const empty = join(mkdtempSync(join(tmpdir(), "srih-baseline-")), "empty.md");
    writeFileSync(empty, "# Nothing here\n");
    expect(() => readDirectoryLabels({ integrationSimulationSpec: empty, syntheticDataSpec: SYN })).toThrow(DirectoryStopped);
    expect(() => readDirectoryLabels({ integrationSimulationSpec: SIM, syntheticDataSpec: join(temporaryFolder(), "missing.md") })).toThrow(/baseline/);
    expect(() => buildWithLog({ baseline: { integrationSimulationSpec: empty, syntheticDataSpec: SYN } })).toThrow(DirectoryStopped);
  });
});
