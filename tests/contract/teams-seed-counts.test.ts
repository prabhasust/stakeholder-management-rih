// F-032 T030 (T-MCK-08; FR-034, SYN-SEED-05, SYN-TIM-01): the Teams seed holds at least the counts of Story 8 scenario 8,
// each notification matches a record of the pack, and the test names the number of CON-04 plants and fails if any is short.
import { describe, expect, it } from "vitest";
import {
  con04Plants, isTeamsFixture, readPack, readTeamsSeed, type TeamsSeedRecord,
} from "../support/teams-seed-files";

const seed = readTeamsSeed();
const pack = readPack();
const packItemById = new Map(pack.items.map((item) => [item.itemId, item]));

const notificationsOf = (kind: string): TeamsSeedRecord[] => seed.records.filter(
  (record) => record.mockSeedForm.itemKind === "activity-notification" && record.mockSeedForm.notificationKind === kind,
);

/** What each Story 8 scenario 8 line asks for: the kind, how many at least, and the pack kind its record must be. */
const MINIMUMS: Array<{ line: string; notificationKind: string; atLeast: number; matchesPackKind: string }> = [
  { line: "FS-NOT-01 steps: 7 days, 1 day, on the day, overdue", notificationKind: "commitment-reminder", atLeast: 4, matchesPackKind: "hub-commitment" },
  { line: "FS-NOT-02 position submitted", notificationKind: "position-submitted", atLeast: 1, matchesPackKind: "position" },
  { line: "FS-NOT-03 position approved", notificationKind: "position-approved", atLeast: 1, matchesPackKind: "position" },
  { line: "FS-NOT-03 position returned", notificationKind: "position-returned", atLeast: 1, matchesPackKind: "position" },
  { line: "FS-NOT-04 risk escalated", notificationKind: "risk-escalated", atLeast: 1, matchesPackKind: "risk" },
  { line: "FS-NOT-07 relationship owner changed", notificationKind: "owner-changed", atLeast: 1, matchesPackKind: "person" },
  { line: "FS-NOT-06 capture waiting", notificationKind: "capture-waiting", atLeast: 1, matchesPackKind: "capture-item" },
];

describe("T-MCK-08 the seed holds at least the Story 8 scenario 8 counts", () => {
  for (const { line, notificationKind, atLeast, matchesPackKind } of MINIMUMS) {
    it(`${line}: at least ${atLeast}, each matching a ${matchesPackKind} of the pack`, () => {
      const found = notificationsOf(notificationKind);
      expect(found.length, `${line} is short`).toBeGreaterThanOrEqual(atLeast);
      for (const record of found) {
        const matched = packItemById.get(record.mockSeedForm.matchesPackRecord ?? "");
        expect(matched?.kind, `${record.itemId} matches a pack ${matchesPackKind}`).toBe(matchesPackKind);
        // The notification goes to the user the matched record names, so it can be traced back to the pack.
        expect(record.mockSeedForm.recipient, record.itemId).toBe(matched?.responsiblePersonId);
      }
    });
  }

  it("gives the four reminder steps four different ids", () => {
    const ids = notificationsOf("commitment-reminder").map((record) => record.itemId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(4);
  });
});

describe("T-MCK-08 the CON-04 access plants", () => {
  const plants = con04Plants();

  it("names the number of CON-04 plants the pack holds (1 today) and finds every one in the seed", () => {
    // The count is read from plants.json at run time; the line below fails if the pack holds none, so the check cannot pass empty.
    expect(plants.length, "the pack holds at least the one CON-04 plant of today").toBeGreaterThanOrEqual(1);
    const seededPlants = seed.records.filter((record) => record.mockSeedForm.itemKind === "plant");
    expect(seededPlants.length, `the seed holds ${seededPlants.length} of the pack's ${plants.length} CON-04 plants`).toBeGreaterThanOrEqual(plants.length);
    for (const plant of plants) expect(seededPlants.map((record) => record.itemId), plant.plantId).toContain(plant.itemId);
  });

  it("names a seeded user who may see each plant and one who may not, and the plant is general", () => {
    for (const plant of plants) {
      const record = seed.records.find((candidate) => candidate.itemId === plant.itemId);
      expect(record?.permittedViewers, plant.plantId).toEqual([plant.visibleTo]);
      expect(record?.mockSeedForm.recipient, plant.plantId).toBe(plant.visibleTo);
      expect(plant.hiddenFrom, plant.plantId).not.toBe(plant.visibleTo);
      expect(record?.permittedViewers, plant.plantId).not.toContain(plant.hiddenFrom);
      expect(record?.sensitivity, plant.plantId).toBe("general");
    }
  });
});

describe("T-MCK-08 the fault fixtures", () => {
  it("holds the 2 fault fixtures, one duplicate and one malformed", () => {
    const fixtures = seed.records.filter(isTeamsFixture);
    expect(fixtures, "the seed holds 2 fault fixtures").toHaveLength(2);
    expect(fixtures.map((record) => record.mockSeedForm.fault).sort()).toEqual(["duplicate", "malformed"]);
  });

  it("makes the duplicate a second copy of an ordinary notification, never of the plant", () => {
    const duplicate = seed.records.find((record) => record.mockSeedForm.fault === "duplicate");
    const copied = seed.records.find((record) => !isTeamsFixture(record) && JSON.stringify(record.realInterfaceForm) === JSON.stringify(duplicate?.realInterfaceForm));
    expect(copied?.mockSeedForm.itemKind).toBe("activity-notification");
  });
});

describe("SYN-TIM-01 dates", () => {
  it("holds every notification as a sent time at or before T", () => {
    for (const record of seed.records.filter((candidate) => candidate.mockSeedForm.itemKind === "activity-notification")) {
      expect(record.dateOffset, record.itemId).toBeLessThanOrEqual(0);
    }
  });
});
