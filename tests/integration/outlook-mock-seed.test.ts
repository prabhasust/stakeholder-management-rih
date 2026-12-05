// F-017 T011 (T-SEED-02, T-SEED-04, T-SEED-06; SYN-SEED-03, SYN-SEED-04, SYN-TIM-01, SIM-MCK-14): the seeds' version,
// the other seeds left as they were apart from their version, the mocks refusing a stale seed, and re-basing.
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { mockSeedFileNames } from "../../data/synthetic/seed-files";
import { createOutlookCalendarMock } from "../../mocks/outlook-calendar/server";
import { createOutlookMailMock } from "../../mocks/outlook-mail/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { temporaryFolder } from "../helpers/directory-build";
import { NOTES_PATH, isFixture, readSeed, recordedNewPackVersion } from "../support/outlook-seed-files";

const SEEDS = "data/synthetic/seeds";
const anchorT = Date.parse(`${(JSON.parse(readFileSync("data/synthetic/generated/pack.json", "utf8")) as { calendarAnchorT: string }).calendarAnchorT}T00:00:00Z`);

/** The base commit the notes record (T004, re-read before T016). */
function baseCommit(): string {
  const match = /Base commit for the seed comparison[^`]*`([0-9a-f]{7,40})`/.exec(readFileSync(NOTES_PATH, "utf8"));
  if (!match) throw new Error("The notes record no base commit for the seed comparison");
  return match[1];
}

function withoutVersion(text: string): unknown {
  const { packVersion: _version, ...rest } = JSON.parse(text) as Record<string, unknown>;
  return rest;
}

describe("T-SEED-02 versions", () => {
  it("puts both Outlook seeds at the pack version the notes record", () => {
    expect(readSeed("sys-002").packVersion).toBe(recordedNewPackVersion());
    expect(readSeed("sys-021").packVersion).toBe(recordedNewPackVersion());
  });

  it("changes every other seed only in its pack version", () => {
    const base = baseCommit();
    const names = readdirSync(SEEDS).filter((name) => name.endsWith(".json") && name !== "sys-002.json" && name !== "sys-021.json");
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const before = execFileSync("git", ["show", `${base}:${SEEDS}/${name}`], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
      expect(withoutVersion(readFileSync(join(SEEDS, name), "utf8")), name).toEqual(withoutVersion(before));
    }
  });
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
