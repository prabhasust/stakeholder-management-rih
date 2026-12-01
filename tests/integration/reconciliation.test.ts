// Mutation test of the reconciliation for FR-002, FR-003, FR-006 and FR-007 (TS-03, TS-06, TS-21, SC-002),
// SYN-CHK-08 (volumes and distributions within 5%) and SYN-CHK-19 (fault fixtures left out of the volume counts):
// it passes on the built pack and fails, naming the value, on every mutation.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runReconcileCommand } from "../../data/synthetic/reconcile-local-pack";
import { loadGenerationPlan } from "../../data/synthetic/local-interactions";

const TABLE = "data/synthetic/reconciliation/local-required-values.json";

interface Workspace {
  pack: string;
  seeds: string;
  table: string;
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function workspace(): Workspace {
  const folder = mkdtempSync(join(tmpdir(), "f048-reconcile-"));
  cpSync("data/synthetic/generated", join(folder, "pack"), { recursive: true });
  cpSync("data/synthetic/seeds", join(folder, "seeds"), { recursive: true });
  cpSync(TABLE, join(folder, "table.json"));
  return { pack: join(folder, "pack"), seeds: join(folder, "seeds"), table: join(folder, "table.json") };
}

function edit(path: string, change: (value: Json) => void): void {
  const value = JSON.parse(readFileSync(path, "utf8")) as Json;
  change(value);
  writeFileSync(path, JSON.stringify(value));
}

function reconcile(place: Workspace): { exitCode: number; lines: string[] } {
  const lines: string[] = [];
  const exitCode = runReconcileCommand(["--pack", place.pack, "--seeds", place.seeds, "--required-values", place.table], {
    stdout: (text) => lines.push(...text.split("\n").filter(Boolean)),
    stderr: (text) => lines.push(`stderr: ${text.trim()}`),
  });
  return { exitCode, lines };
}

function failedLines(place: Workspace): string[] {
  const run = reconcile(place);
  expect(run.exitCode).toBe(1);
  return run.lines.filter((line) => / fail /.test(line));
}

describe("FR-006 the reconciliation on the built pack", () => {
  it("passes, listing each value with its required and found figures", () => {
    const run = reconcile(workspace());
    expect(run.exitCode).toBe(0);
    expect(run.lines.length).toBeGreaterThan(50);
    expect(run.lines.find((line) => line.startsWith("V-INTERACTIONS "))).toMatch(/^V-INTERACTIONS pass required .* found 150$/);
  });

  it("finds the counts of the generation plan, and counts no fault fixture", () => {
    const plan = loadGenerationPlan();
    const lines = reconcile(workspace()).lines;
    const found = (valueId: string) => lines.find((line) => line.startsWith(`${valueId} `))?.split(" found ")[1];
    expect(found("V-INTERACTIONS")).toBe(String(plan.totals.interactions));
    expect(found("P-FAULT-FIXTURES-TOTAL")).toBe("48");
    expect(found("V-ENGAGERS")).toBe(String(plan.engagerInteractions.length));
  });
});

describe("FR-006 a change to one required value fails by name, and passes again when restored", () => {
  const mutations: Array<[string, string, (row: Json) => void]> = [
    ["a volume by more than 5%", "V-INTERACTIONS", (row) => { row.target = 170; }],
    ["a share by more than 5 points", "S-SCOPE-NETWORK", (row) => { row.target = 95; }],
    ["a plant count by one", "P-CANARIES", (row) => { row.target += 1; }],
  ];
  for (const [label, valueId, change] of mutations) {
    it(`fails for ${label}`, () => {
      const place = workspace();
      const original = readFileSync(place.table, "utf8");
      edit(place.table, (table) => change((table.values as Json[]).find((row) => row.valueId === valueId) as Json));
      expect(failedLines(place).some((line) => line.startsWith(`${valueId} fail`))).toBe(true);
      writeFileSync(place.table, original);
      expect(reconcile(place).exitCode).toBe(0);
    });
  }

  it("fails for a share above zero that finds an empty category (no restricted item)", () => {
    const place = workspace();
    edit(join(place.pack, "pack.json"), (pack) => {
      for (const item of pack.items as Json[]) if (item.sensitivity === "restricted") item.sensitivity = "sensitive";
    });
    expect(failedLines(place).some((line) => line.startsWith("S-SENSITIVITY-RESTRICTED fail"))).toBe(true);
  });
});

describe("FR-002 and FR-007 a drifted pack fails by name", () => {
  // 7 engagers: one engager stops being one. 9 engagers: one non-engager becomes one.
  for (const [label, isEngagerNow] of [["7", true], ["9", false]] as const) {
    it(`fails for ${label} engagers`, () => {
      const place = workspace();
      edit(join(place.pack, "pack.json"), (pack) => {
        const person = (pack.syntheticPersons as Json[]).find((entry) => entry.personKind === "evoenergy" && entry.isEngager === isEngagerNow) as Json;
        person.isEngager = !isEngagerNow;
      });
      expect(failedLines(place).some((line) => line.startsWith("V-ENGAGERS fail"))).toBe(true);
    });
  }

  it("fails for a Microsoft mock with no access plant", () => {
    const place = workspace();
    edit(join(place.pack, "plants.json"), (plants) => {
      plants.accessPlants = (plants.accessPlants as Json[]).filter((plant) => plant.targetConId !== "CON-04");
    });
    expect(failedLines(place).some((line) => line.startsWith("PL-ACCESS-EACH-MS fail"))).toBe(true);
  });

  it("fails for one plant more or fewer", () => {
    const fewer = workspace();
    edit(join(fewer.pack, "plants.json"), (plants) => { (plants.injectionTraps as Json[]).pop(); });
    expect(failedLines(fewer).some((line) => line.startsWith("P-INJECTION-TRAPS fail"))).toBe(true);
    const more = workspace();
    edit(join(more.pack, "plants.json"), (plants) => { (plants.writeAttempts as Json[]).push((plants.writeAttempts as Json[])[0]); });
    expect(failedLines(more).some((line) => line.startsWith("P-WRITE-ATTEMPTS fail"))).toBe(true);
  });

  it("fails for a seed with another pack version", () => {
    const place = workspace();
    edit(join(place.seeds, "sys-006.json"), (seed) => { seed.packVersion = "9.9.9"; });
    expect(failedLines(place).some((line) => line.startsWith("CHECK-SEED-VERSION fail") && line.includes("sys-006"))).toBe(true);
  });

  const brokenCopies: Array<[string, string, (pack: Json) => void]> = [
    ["unknown link person", "CHECK-LINK-PERSON", (pack) => { pack.items.find((item: Json) => item.kind === "interaction").interaction.links[0].personId = "GOV-999"; }],
    ["non-engager engagerId", "CHECK-ENGAGER", (pack) => { pack.items.find((item: Json) => item.kind === "interaction").interaction.engagerId = "EVO-012"; }],
    ["commitment with an unknown interaction", "CHECK-COMMITMENT-INTERACTION", (pack) => { pack.items.find((item: Json) => item.kind === "commitment").commitment.interactionId = "INT-999"; }],
    ["source item of the wrong kind", "CHECK-SOURCE-ITEM-KIND", (pack) => {
      const email = pack.items.find((item: Json) => item.kind === "interaction" && item.interaction.interactionType === "email");
      pack.items.find((item: Json) => item.itemId === email.interaction.sourceItemId).kind = "document";
    }],
    ["interaction with no sentiment", "CHECK-SENTIMENT", (pack) => { pack.items.find((item: Json) => item.kind === "interaction").sentiment = null; }],
    ["item routed to no seed", "CHECK-ITEM-ROUTING", (pack) => { pack.items.find((item: Json) => item.kind === "interaction").seedTargets = []; }],
  ];
  for (const [label, valueId, change] of brokenCopies) {
    it(`fails for a broken copy: ${label}`, () => {
      const place = workspace();
      edit(join(place.pack, "pack.json"), change);
      expect(failedLines(place).some((line) => line.startsWith(`${valueId} fail`))).toBe(true);
    });
  }

  it("exits 2 for an unreadable input", () => {
    const place = workspace();
    expect(reconcile({ ...place, table: join(place.pack, "missing.json") }).exitCode).toBe(2);
  });
});
