// Access plant tests for FR-002, rewritten on purpose for F-006 (T027; FR-022, tasks feedback 1 item 1): the four
// CON-08 plants name a seeded hub user who may see each and one who may not, as the access answer key's record
// visibility says. The other connectors' plants are their features' (FR-022) and keep the two mock personas. This is
// metadata and early warning, never proof: evidence for the access rules comes from the real services.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowIdOf } from "../../data/synthetic/hub-records";
import type { MockSeed } from "../../data/synthetic/seed-access";
import { builtLocalPack } from "../helpers/built-local-pack";
import { PUBLIC_SOURCE_KINDS } from "../helpers/public-sources-data";
import { ROW_ITS_OWNER_LOST_ACCESS_TO } from "../support/records-fixtures";
import { roleLensDraftRowItemIds } from "../support/f015-role-lens-rows";

const { pack, plants } = builtLocalPack();
/** F-035: the tables whose rows only the users they name may see (party-only). */
const PARTY_ONLY_ENTITY_SETS: ReadonlySet<string> = new Set(["srih_follows", "srih_mentions", "srih_notedmarks"]);
const itemById = new Map(pack.items.map((item) => [item.itemId, item]));

interface Visibility { hubUserId: string; recordId: string; visible: boolean }
const accessKey = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  accessExpectations: { recordVisibility: Visibility[]; accessPlants: Array<{ plantId: string; visibleTo: string; hiddenFrom: string }> };
};
const recordsSeed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as MockSeed;
const recordIdOfItem = new Map(recordsSeed.records.map((record) => [record.itemId, rowIdOf(record.mockSeedForm)]));
const visibleTo = (hubUserId: string, recordId: string | undefined) => accessKey.accessExpectations.recordVisibility
  .find((row) => row.hubUserId === hubUserId && row.recordId === recordId)?.visible;

const isRecordsPlant = (plant: { targetConId: string }) => plant.targetConId === "CON-08";

describe("FR-002 / FR-022 access plants", () => {
  it("names, for each CON-08 plant, a seeded user whose visibility row says visible and one whose row says hidden", () => {
    const recordsPlants = plants.accessPlants.filter(isRecordsPlant);
    expect(recordsPlants).toHaveLength(4);
    for (const plant of recordsPlants) {
      const keyed = accessKey.accessExpectations.accessPlants.find((entry) => entry.plantId === plant.plantId);
      expect(keyed, plant.plantId).toBeDefined();
      expect(plant.visibleTo, plant.plantId).toBe(keyed?.visibleTo);
      expect(plant.hiddenFrom, plant.plantId).toBe(keyed?.hiddenFrom);
      const recordId = recordIdOfItem.get(plant.itemId);
      expect(visibleTo(plant.visibleTo, recordId), `${plant.plantId} visible`).toBe(true);
      expect(visibleTo(plant.hiddenFrom, recordId), `${plant.plantId} hidden`).toBe(false);
    }
  });

  // F-019 re-points its own CON-11 plant, ACCESS-019 (DEC-F019-03); tests/unit/assistant-seed.test.ts checks it.
  // F-027 re-points the reports plant, ACCESS-018 (CON-10), to two seeded users the same way (tests/integration/reports-plants.test.ts).
  const isAssistantPlant = (plant: { targetConId: string }) => plant.targetConId === "CON-11" || plant.targetConId === "CON-10";

  // F-033 re-points its two plants, CON-06 and CON-07, to seeded hub users (CR-F033-06 C); tests/unit/notes-workbooks-seeds.test.ts checks them.
  const isNotesOrWorkbookPlant = (plant: { targetConId: string }) => plant.targetConId === "CON-06" || plant.targetConId === "CON-07";

  // F-032 re-points its CON-04 (Teams) plants to seeded hub users, because a notification goes only to a seeded user;
  // tests/contract/teams-seed.test.ts checks them.
  const isTeamsPlant = (plant: { targetConId: string }) => plant.targetConId === "CON-04";

  it("keeps the two mock personas for the plants of the other connectors (their features re-point them)", () => {
    for (const plant of plants.accessPlants.filter((candidate) => !isRecordsPlant(candidate) && !isAssistantPlant(candidate) && !isNotesOrWorkbookPlant(candidate) && !isTeamsPlant(candidate))) {
      expect(plant.visibleTo, plant.plantId).toBe("MOCK-TEST-PERSONA");
      expect(plant.hiddenFrom, plant.plantId).toBe("MOCK-READONLY-PERSONA");
      expect(itemById.get(plant.itemId)?.permittedViewers, plant.plantId).toEqual(["MOCK-TEST-PERSONA"]);
    }
  });

  it("makes every ordinary records-seed item visible to at least one seeded user and hidden from at least one", () => {
    const plantItemIds = new Set([...plants.accessPlants, ...plants.filterPlants].map((plant) => plant.itemId));
    // F-015 (RS-20, RS-31): a role suggestion, and a link on one of its drafts, follows the draft: seen by the draft owner alone,
    // and by nobody when the owner may not open the person (RL-CAPTURE-LINKED-HIDDEN, RL-DRAFT-HIDDEN-ROLELESS). F-015 tests check who
    // sees each one (rs21-suggestion-access, role-suggestions-read, role-lens-confirm), so they are left out here by id; every other
    // row is checked as before.
    const draftRows = roleLensDraftRowItemIds();
    const ordinary = recordsSeed.records.filter((record) => !plantItemIds.has(record.itemId) && !record.itemId.startsWith("FAULT-") && !draftRows.has(record.itemId));
    expect(ordinary.length).toBeGreaterThan(0);
    // F-024: the rows are grouped by record once, not scanned again for each record, which 700 more rows made too slow.
    const rowsByRecord = new Map<string, typeof accessKey.accessExpectations.recordVisibility>();
    for (const row of accessKey.accessExpectations.recordVisibility) rowsByRecord.set(row.recordId, [...(rowsByRecord.get(row.recordId) ?? []), row]);
    for (const record of ordinary) {
      const rows = rowsByRecord.get(rowIdOf(record.mockSeedForm) as string) ?? [];
      // F-018: one capture row is hidden from everyone on purpose (see the constant); it must still be hidden.
      // F-034 (CR-04): so is every weekly activity row, because that table has no class and no user token holds a right on it.
      // F-022 (RS-20): a Discarded version is seen by nobody; who sees each other version and position is the audience rule, checked by
      // tests/integration/f022-mock-parity.test.ts and tests/security/f022-draft-privacy.test.ts. Its "grant" is not expected here.
      const discardedVersion = record.mockSeedForm["@srih.entitySet"] === "srih_positionversions" && record.mockSeedForm.srih_status === "discarded";
      const hiddenFromEveryone = record.itemId === ROW_ITS_OWNER_LOST_ACCESS_TO || record.mockSeedForm["@srih.entitySet"] === "srih_weeklyactivities" || discardedVersion;
      // F-035 (ADR-F035-03): a follow, mention or noted mark is seen only by the users it names, and scope and clearance still
      // apply to them. On a restricted record the users it names may not be cleared, so no seeded user may see it (FR-013).
      const partyOnlyOnRestricted = PARTY_ONLY_ENTITY_SETS.has(String(record.mockSeedForm["@srih.entitySet"])) && record.sensitivity === "restricted";
      if (!partyOnlyOnRestricted) expect(rows.some((row) => row.visible), `${record.itemId} grant`).toBe(!hiddenFromEveryone);
      expect(rows.some((row) => !row.visible), `${record.itemId} refusal`).toBe(true);
    }
    // F-016 (pack 2.8.0) adds some 900 rows to this loop, so the default five seconds is not enough. F-025 (pack 2.17.0)
    // adds some 700 more; the check is unchanged, only the time it is given.
  }, 240_000);

  // Exception: a flow run (F-012) is seen by the background service identity alone, because the flows mock
  // serves it only to that caller. No persona is meant to see it, so an item whose viewers are all service
  // identities is left out of the rule; every other item outside the records seed is still seen by both personas.
  it("lets both personas see every ordinary item outside the records seed, except an item only service identities may see", () => {
    const plantItemIds = new Set([...plants.accessPlants, ...plants.filterPlants].map((plant) => plant.itemId));
    const isServiceIdentity = (viewer: string) => viewer.endsWith("-SERVICE-PERSONA");
    // F-033: a notes page or workbook is in its owner's account and names that seeded user alone (notes-seed.schema.json).
    const ordinary = pack.items.filter((candidate) => !plantItemIds.has(candidate.itemId) && candidate.kind !== "notes-page" && candidate.kind !== "workbook");
    const forServiceIdentitiesOnly = ordinary.filter((item) => item.permittedViewers.every(isServiceIdentity));
    expect(forServiceIdentitiesOnly.length, "the exception covers the flow runs and nothing else").toBeGreaterThan(0);
    // F-037 adds the four public-source kinds: each is served only to its connector's service identity (DEC-F037-17).
    const serviceOnlyKinds: string[] = ["flow-run", ...PUBLIC_SOURCE_KINDS];
    expect(forServiceIdentitiesOnly.every((item) => serviceOnlyKinds.includes(item.kind))).toBe(true);
    for (const item of ordinary.filter((candidate) => !forServiceIdentitiesOnly.includes(candidate))) {
      expect(item.permittedViewers, item.itemId).toEqual(["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"]);
    }
  });
});
