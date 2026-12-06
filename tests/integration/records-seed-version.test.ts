// Seed version and date re-basing (T-SEED-03, T-SEED-04, T-SEED-10; SC-011).
// FR-037, FR-033, SYN-SEED-03, SYN-SEED-04, SIM-MCK-14.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createRecordStoreMock } from "../../mocks/record-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { loadMockSeed, rebaseSeedDate } from "../../mocks/shared/seed-loader";
import { expectedSeedVersion } from "../helpers/pack-config";
import { configuredPackVersion, loadRecordsSeed } from "../support/records-fixtures";

describe("T-SEED-03 the records mock refuses a seed of another pack version", () => {
  it("refuses to start from a seed whose pack version differs from the pack", () => {
    const directory = mkdtempSync(join(tmpdir(), "srih-records-seed-"));
    const seed = { ...loadRecordsSeed(), packVersion: "1.0.0" };
    writeFileSync(join(directory, "sys-006.json"), JSON.stringify(seed));

    expect(() => loadMockSeed("sys-006", { seedsFolder: directory })).toThrow("pack version");
  });
});

describe("T-SEED-04 all 24 seeds name the new version and every mock starts from its seed", () => {
  // Mock seeds only: F-009's sys-001-changes.json is not a seed a run starts from.
  const seedNames = mockSeedFileNames("data/synthetic/seeds");
  const packVersion = (JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { packVersion: string }).packVersion;

  it("holds 24 seed files", () => {
    expect(seedNames).toHaveLength(24);
  });

  it("names the configured pack version in every seed", () => {
    expect(packVersion).toBe(configuredPackVersion());
    for (const name of seedNames) {
      expect((JSON.parse(readFileSync(`data/synthetic/seeds/${name}`, "utf8")) as { packVersion: string }).packVersion, name).toBe(expectedSeedVersion(name));
    }
  });

  it("starts a run from each seed without error", () => {
    const manager = new MockRunManager();
    for (const name of seedNames) {
      expect(() => manager.create("MOCK-TEST-PERSONA", name.replace(/\.json$/, "")), name).not.toThrow();
    }
  });
});

describe("T-SEED-10 record dates follow the simulation time (SYN-TIM-01)", () => {
  it("gives every record the date X + its offset when the run starts at simulation time X", () => {
    const manager = new MockRunManager();
    const mock = createRecordStoreMock({ manager });
    const simulationNow = new Date("2027-02-01T00:00:00.000Z");
    const run = mock.createRun("SEED-USER-004", simulationNow);

    const interaction = loadRecordsSeed().records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions" && record.dateOffset !== 0)
      ?? loadRecordsSeed().records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions")!;
    const row = mock.readRow(run.runId, "srih_interactions", interaction.mockSeedForm.srih_interactionid as string)!;

    expect(row.srih_occurredat).toBe(rebaseSeedDate(interaction.dateOffset, simulationNow));
  });
});
