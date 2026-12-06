// F-017 T011 (T-SEED-02, T-SEED-04, T-SEED-06; SYN-SEED-03, SYN-SEED-04, SYN-TIM-01, SIM-MCK-14): the seeds' version,
// the other seeds left as they were apart from their version, the mocks refusing a stale seed, and re-basing.
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPackFiles } from "../../data/synthetic/generate-pack";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { createOutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import { createOutlookMailMock } from "../../mocks/outlook-mail/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { temporaryFolder } from "../helpers/directory-build";
import { isFixture, readJson, readSeed } from "../support/outlook-seed-files";

/**
 * F-017's pack version (code gate decision 1 item 1): the next minor after F-014's 2.6.0. A literal, as F-014 does
 * (code gate decision 2, pr feedback 2). It fails on this branch, still at 2.5.0, until the rebase on the merged F-014.
 */
// F-016 (T012) regenerated the whole pack as 2.8.0, the Outlook seeds with it.
const CURRENT_PACK_VERSION = "2.8.0";
const SEEDS = "data/synthetic/seeds";
const CONFIG = "data/synthetic/config/pack.json";
const anchorT = Date.parse(`${(JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT}T00:00:00Z`);

/**
 * Every seed file as the generator derives it now, by file name, built in memory from the committed configuration.
 * Mid-build decision 3 replaced the earlier read of a base commit named in the notes with this.
 */
function seedsTheGeneratorDerives(): Map<string, string> {
  const { fixedSeed } = readJson<{ fixedSeed: string }>(CONFIG);
  return new Map(buildPackFiles({ fixedSeed, configPath: CONFIG }).seeds.map((seed) => [seed.fileName, seed.text]));
}

/**
 * A seed without its pack version and without `generationId`: the identity seed's id counts the directory step's runs
 * in its generation log (F-004), so an in-memory build, which reads no log, numbers itself GEN-001. Neither is content.
 */
function withoutVersion(text: string): unknown {
  const { packVersion: _version, generationId: _run, ...rest } = JSON.parse(text) as Record<string, unknown>;
  return rest;
}

describe("T-SEED-02 versions", () => {
  it("puts both Outlook seeds at the current pack version 2.8.0", () => {
    expect(readSeed("sys-002").packVersion).toBe(CURRENT_PACK_VERSION);
    expect(readSeed("sys-021").packVersion).toBe(CURRENT_PACK_VERSION);
  });

  it("holds every other seed exactly as the generator derives it, apart from its pack version", () => {
    const derived = seedsTheGeneratorDerives();
    const names = mockSeedFileNames(SEEDS).filter((name) => name !== "sys-002.json" && name !== "sys-021.json");
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const text = derived.get(name);
      expect(text, `the generator derives no ${name}`).toBeDefined();
      expect(withoutVersion(readFileSync(join(SEEDS, name), "utf8")), name).toEqual(withoutVersion(String(text)));
    }
  }, 120_000);
});

describe("T-SEED-04 a stale seed is refused", () => {
  it.each([
    ["mail", "sys-002", (manager: MockRunManager, seedsFolder: string) => createOutlookMailMock({ manager, seedsFolder }).createRun()],
    ["calendar", "sys-021", (manager: MockRunManager, seedsFolder: string) => createOutlookCalendarMock({ manager, seedsFolder }).createRun()],
  ] as const)("the %s mock refuses a seed built from another pack version", (_name, seedName, makeRun) => {
    const seedsFolder = join(temporaryFolder(), "seeds");
    cpSync(SEEDS, seedsFolder, { recursive: true });
    const seed = JSON.parse(readFileSync(join(seedsFolder, `${seedName}.json`), "utf8")) as Record<string, unknown>;
    writeFileSync(join(seedsFolder, `${seedName}.json`), JSON.stringify({ ...seed, packVersion: "0.0.1" }));
    expect(() => makeRun(new MockRunManager(), seedsFolder)).toThrow(/pack version/);
  });
});

describe("T-SEED-06 re-basing", () => {
  const start = new Date("2027-03-10T00:00:00Z");
  const shift = start.getTime() - anchorT;

  it("moves every message's dates by the run's start time minus T", () => {
    const mock = createOutlookMailMock({ manager: new MockRunManager() });
    const run = mock.createRun({ simulationNow: start });
    const records = readSeed("sys-002").records.filter((record) => !isFixture(record));
    for (const record of records.slice(0, 10)) {
      const form = record.realInterfaceForm as { id: string; receivedDateTime: string; sentDateTime: string };
      const held = mock.mailbox(run.runId, record.ownerUserId).find((message) => message.id === form.id);
      expect(held, record.itemId).toBeDefined();
      expect(Date.parse(String(held?.receivedDateTime))).toBe(Date.parse(form.receivedDateTime) + shift);
      expect(Date.parse(String(held?.sentDateTime))).toBe(Date.parse(form.sentDateTime) + shift);
    }
  });

  it("moves every event's start and end by the run's start time minus T", () => {
    const mock = createOutlookCalendarMock({ manager: new MockRunManager() });
    const run = mock.createRun({ simulationNow: start });
    const records = readSeed("sys-021").records.filter((record) => !isFixture(record));
    const asTime = (dateTime: string) => Date.parse(`${dateTime.slice(0, 19)}Z`);
    for (const record of records.slice(0, 10)) {
      const form = record.realInterfaceForm as { id: string; start: { dateTime: string }; end: { dateTime: string } };
      const held = mock.calendar(run.runId, record.ownerUserId).find((event) => event.id === form.id);
      expect(held, record.itemId).toBeDefined();
      expect(asTime(String(held?.start.dateTime))).toBe(asTime(form.start.dateTime) + shift);
      expect(asTime(String(held?.end.dateTime))).toBe(asTime(form.end.dateTime) + shift);
    }
  });

  it("lists sys-002 and sys-021 among the mock seeds", () => {
    const names = mockSeedFileNames(SEEDS);
    expect(names).toContain("sys-002.json");
    expect(names).toContain("sys-021.json");
  });
});
