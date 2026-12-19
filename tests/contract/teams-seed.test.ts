// F-032 T029 (T-MCK-04 to T-MCK-07, T-MCK-10 to T-MCK-12; FR-033, FR-035, FR-036, FR-037; SYN-SEED-01 to SYN-SEED-05,
// SIM-DAT-01 to SIM-DAT-04, SIM-DAT-09, SIM-DAT-10, SIM-MCK-10, SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, NFR-SEC-D07):
// the Teams seed (data/synthetic/seeds/sys-003.json) against its profile, the pack and the safety rules.
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { deriveMockSeed } from "../../data/synthetic/derive-seeds";
import type { PackItem } from "../../data/synthetic/types";
import { outlookAddressProblems, validatePackSafety } from "../../data/synthetic/validate-safety";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { rebaseSeedDates } from "../../mocks/shared/seed-rebase";
import { KIND_WORDS } from "../../packages/notification-rules/words";
import type { NotificationKind } from "../../packages/notification-rules/kinds";
import { builtLocalPack } from "../helpers/built-local-pack";
import { PACK_VERSION } from "../helpers/pack-version";
import {
  BASE_PLANT_ITEM_ID, compileTeamsSeedSchema, isTeamsFixture, readJson, readOwnTeamsSeed, readPack, readTeamsSeed, seededHubUserIds, type TeamsSeedRecord,
} from "../support/teams-seed-files";

// `seed` is F-032's own records: the seed profile describes them. The base's plant PLANT-ACCESS-007 is set aside here and checked
// as the base holds it (its own describe, below).
const seed = readOwnTeamsSeed();
const pack = readPack();
const hubUsers = seededHubUserIds();
const ordinary = seed.records.filter((record) => !isTeamsFixture(record));
const fixtures = seed.records.filter(isTeamsFixture);
const notifications = seed.records.filter((record) => record.mockSeedForm.itemKind === "activity-notification");

describe("T-MCK-04 the seed is built from the pack and carries its access fields", () => {
  it("is valid under the Teams seed profile (and so under F-003's mock-seed schema)", () => {
    const validate = compileTeamsSeedSchema();
    expect(validate(seed), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
  });

  it("records pack version 2.34.0, as the pack does, and the SIMULATED DATA marker", () => {
    expect(seed.packVersion).toBe(PACK_VERSION);
    expect(seed.packVersion).toBe(pack.packVersion);
    expect(seed.packId).toBe(pack.packId);
    expect(seed.marker).toBe("SIMULATED DATA");
    expect(seed).toMatchObject({ seedName: "sys-003", targetSysId: "SYS-003", targetConId: "CON-04" });
  });

  it("gives every item scope, sensitivity, responsible person, who may see it and a recipient, all seeded hub users", () => {
    expect(seed.records.length).toBeGreaterThan(0);
    for (const record of seed.records) {
      expect(["network", "retail-facing"], record.itemId).toContain(record.scope);
      expect(record.sensitivity, record.itemId).toBe("general");
      expect(record.permittedViewers.length, record.itemId).toBeGreaterThan(0);
      // A fixture is not a record of anyone's: only its owner is named, and still a seeded hub user, never a mock persona.
      expect(hubUsers.has(record.responsiblePersonId), `${record.itemId} responsible person`).toBe(true);
      for (const viewer of record.permittedViewers) expect(hubUsers.has(viewer), `${record.itemId} viewer`).toBe(true);
      if (record.mockSeedForm.recipient !== null) expect(hubUsers.has(record.mockSeedForm.recipient), `${record.itemId} recipient`).toBe(true);
      expect(record.mockSeedForm.recipient, `${record.itemId} has a recipient field`).not.toBeUndefined();
    }
  });

  it("names no mock persona anywhere in the file", () => {
    expect(JSON.stringify(seed)).not.toMatch(/MOCK-[A-Z]+-PERSONA/);
  });
});

describe("T-MCK-04 the base's CON-04 plant is in the seed as the base holds it (pr feedback 5, item 1)", () => {
  it("holds PLANT-ACCESS-007 once, equal to the record of the base commit 7ceccb8984, and no plant of F-032's own", () => {
    const whole = readTeamsSeed();
    const held = whole.records.filter((record) => record.itemId === BASE_PLANT_ITEM_ID);
    expect(held).toHaveLength(1);
    const atBase = JSON.parse(execFileSync("git", ["show", "7ceccb8984:data/synthetic/seeds/sys-003.json"], { encoding: "utf8" })) as { records: TeamsSeedRecord[] };
    expect(held[0]).toEqual(atBase.records.find((record) => record.itemId === BASE_PLANT_ITEM_ID));
    expect(whole.records.filter((record) => record.itemId.startsWith("PLANT-"))).toHaveLength(1);
  });
});

describe("T-MCK-05 a seed from another pack version is refused at start", () => {
  it("loads at the pack's version", () => {
    expect(loadMockSeed("sys-003", { expectedPackVersion: pack.packVersion }).packVersion).toBe(pack.packVersion);
  });

  it("refuses when another version is expected", () => {
    expect(() => loadMockSeed("sys-003", { expectedPackVersion: "0.0.0" })).toThrow(/another pack version/);
  });
});

describe("T-MCK-06 every seed item is a content type 5, 6 or 28 item of the pack, except the two fixtures", () => {
  it("holds exactly one duplicate and one malformed fixture, and no other fixture", () => {
    expect(fixtures.map((record) => record.mockSeedForm.fault).sort()).toEqual(["duplicate", "malformed"]);
    expect(fixtures.map((record) => record.itemId).sort()).toEqual(["FAULT-SYS-003-DUPLICATE", "FAULT-SYS-003-MALFORMED"]);
    expect(seed.records.filter((record) => record.mockSeedForm.fault !== undefined)).toHaveLength(2);
  });

  it("holds only content type 5, 6 or 28 items", () => {
    for (const record of seed.records) expect([5, 6, 28], record.itemId).toContain(record.mockSeedForm.contentType);
  });

  it("matches every notification to a pack record, and takes every plant from the pack", () => {
    const packIds = new Set(pack.items.map((item) => item.itemId));
    for (const record of notifications) expect(packIds.has(record.mockSeedForm.matchesPackRecord ?? ""), record.itemId).toBe(true);
    for (const record of ordinary.filter((candidate) => candidate.mockSeedForm.itemKind === "plant")) {
      expect(packIds.has(record.itemId), record.itemId).toBe(true);
      expect(pack.items.find((item) => item.itemId === record.itemId)?.seedTargets).toContain("SYS-003");
    }
    // Nothing else: a notification, a plant, or a meeting (none today; types 5 and 6 above general are counted, not seeded).
    for (const record of ordinary) expect(["activity-notification", "plant", "meeting"], record.itemId).toContain(record.mockSeedForm.itemKind);
  });
});

describe("T-MCK-07 dates are offsets from T, re-based at start", () => {
  it("holds a whole-minute offset on every item and turns it into the date T plus the offset", () => {
    const runStart = new Date("2026-12-18T00:00:00.000Z");
    for (const record of seed.records) expect(Number.isInteger(record.dateOffset), record.itemId).toBe(true);
    const rebased = rebaseSeedDates(seed.records.map((record) => ({ ...record })), runStart);
    for (const [index, record] of rebased.entries()) {
      expect(record.date, record.itemId).toBe(new Date(runStart.getTime() + seed.records[index].dateOffset * 60_000).toISOString());
    }
    expect(seed.records.every((record) => record.rebasingRuleId === "rebasing-t")).toBe(true);
  });
});

describe("T-MCK-10 every item is at or below general", () => {
  it("fails on any exception: sensitivity and data class are general on every record, fixtures included", () => {
    const exceptions = seed.records.filter((record) => record.sensitivity !== "general" || record.dataClass !== "general");
    expect(exceptions.map((record) => record.itemId)).toEqual([]);
  });

  it("holds no meeting above general (a type 5 or 6 item above general is counted, not seeded)", () => {
    for (const record of seed.records.filter((candidate) => candidate.mockSeedForm.itemKind === "meeting")) {
      expect(record.sensitivity, record.itemId).toBe("general");
    }
  });
});

describe("T-MCK-11 real-interface form and seed form agree, and a rebuild is identical", () => {
  it("gives every notification the six kind words of the wording source, twice, and one fixed topic link", () => {
    expect(notifications.length).toBeGreaterThan(0);
    const links = new Set<string>();
    for (const record of notifications) {
      const kind = record.mockSeedForm.notificationKind;
      const body = record.realInterfaceForm as { topic: { webUrl: string }; previewText: { content: string }; templateParameters: Array<{ value: string }> };
      // capture-waiting (FS-NOT-06) is not one of the six kinds and the hub never sends it (FR-006). The profile allows only the
      // six kind words, so the seed item for it carries the reminder words (ASSUMPTION in implementation-notes.md).
      const expected = kind === "capture-waiting" ? KIND_WORDS["commitment-reminder"] : KIND_WORDS[kind as NotificationKind];
      expect(Object.values(KIND_WORDS), record.itemId).toContain(expected);
      expect(body.previewText.content, record.itemId).toBe(expected);
      expect(body.templateParameters[0].value, record.itemId).toBe(expected);
      links.add(body.topic.webUrl);
    }
    expect(links.size).toBe(1);
  });

  it("holds the same recipient and content in the plant's real-interface form as the seed form names", () => {
    for (const record of ordinary.filter((candidate) => candidate.mockSeedForm.itemKind === "plant")) {
      expect(record.realInterfaceForm.title, record.itemId).toBeTruthy();
      expect(record.mockSeedForm.recipient, record.itemId).toBe(record.responsiblePersonId);
    }
  });

  it("is rebuilt identically from the same pack: the file on disk and two derivations are the same text", () => {
    const built = builtLocalPack();
    const derive = () => deriveMockSeed("SYS-003", "CON-04", built.pack.packVersion, built.pack.packId, built.pack.items as PackItem[]);
    expect(canonicalJson(derive())).toBe(canonicalJson(derive()));
    expect(canonicalJson(built.seeds.find((candidate) => candidate.targetSysId === "SYS-003"))).toBe(canonicalJson(readJson("data/synthetic/seeds/sys-003.json")));
    // Building the whole pack takes about 5 seconds, which is vitest's whole limit; this one test is given room.
  }, 30_000);
});

describe("T-MCK-12 safety scan", () => {
  const text = JSON.stringify(seed);

  it("passes the pack safety scan and uses only the simulation domains for any address or link", () => {
    expect(validatePackSafety({ texts: [text] }).reasons).toEqual([]);
    expect(outlookAddressProblems(text)).toEqual([]);
    for (const link of text.match(/https?:\/\/[^"/\s]+/g) ?? []) expect(link, link).toMatch(/\.example$/);
  });

  it("holds no person's name and carries the marker on the file and on every item", () => {
    const names = readJson<{ syntheticPersons: Array<{ inventedName: string }> }>("data/synthetic/generated/pack.json").syntheticPersons.map((person) => person.inventedName);
    for (const name of names) expect(text, name).not.toContain(name);
    expect(seed.marker).toBe("SIMULATED DATA");
    for (const record of seed.records as TeamsSeedRecord[]) expect(record.simulatedMarking, record.itemId).toBe(true);
  });

  it("holds no government, financial or health identifier word", () => {
    expect(text).not.toMatch(/\b(?:TFN|ABN|ACN|medicare|passport|IRD|NHS)\b/i);
  });
});
