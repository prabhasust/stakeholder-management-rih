// F-031 T053 (TS-17; FR-029): internal people are the hub's own users, not stakeholders. They are on no "Reviews due", "No steward" or
// "Unverified" list, carry no contact-age flag, and are in none of the four measures. On the "Stale" list they appear only in the
// "all" view and only when Moved or Left, with that as the one reason.
// The people are the ones the internal-people sync writes. Two of them are marked Left and Moved straight in the records mock (no
// door or rule, as the directory sync will), so this test does not depend on how the status reaches the store (T054 and T055 do).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { keyPageOf, keyUser } from "../support/data-quality-key";
import { readQuality } from "../support/data-quality-steward";
import { internalPeopleInStore, type StoredInternalPerson } from "../support/internal-people-store";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
let people: StoredInternalPerson[];
let leftPerson: StoredInternalPerson;
let movedPerson: StoredInternalPerson;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  system.stopScheduledPickup();
  expect((await system.runInternalPeopleSync()).kind).toBe("succeeded");
  // Only the people the sync made are hub-wide and general, so every viewer of the page may open them.
  people = (await internalPeopleInStore(system)).filter((person) => person.row.srih_source === "directory");
  expect(people.length, "the sync wrote internal people").toBeGreaterThan(2);
  [leftPerson, movedPerson] = people;
  system.records.changeRow("contacts", leftPerson.id, { srih_personstatus: "left" });
  system.records.changeRow("contacts", movedPerson.id, { srih_personstatus: "moved" });
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
const internalIds = () => new Set(people.map((person) => person.id));

const listDoor = (token: string, list: string, view: "mine" | "all", cursor?: string): Promise<DoorReply> =>
  callBackend(system, token, "GET", `/api/v1/data-quality/lists/${list}?view=${view}&pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);

/** Every item of a list in a view, or `undefined` when the list's door is not built yet (501). */
async function itemsOf(alias: string, list: string, view: "mine" | "all"): Promise<Item[] | undefined> {
  const token = await system.tokenFor(keyUser(alias));
  const items: Item[] = [];
  let cursor: string | undefined;
  do {
    const reply = await listDoor(token, list, view, cursor);
    if (reply.status === 501) return undefined;
    expect(reply.status, `${list} ${view} as ${alias}: ${reply.text}`).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualityPage", reply.body)).toEqual([]);
    items.push(...reply.body.items);
    cursor = reply.body.nextCursor ?? undefined;
  } while (cursor);
  return items;
}

describe("TS-17 internal people are on no stewardship list (FR-029)", () => {
  it.each(["reviews-due", "no-steward"])("fr_029 the %s list holds no internal person, in either view, for the steward or the lead", async (list) => {
    for (const [alias, view] of [["networkSteward", "mine"], ["networkSteward", "all"], ["leadA", "all"], ["leadB", "all"]] as const) {
      const items = await itemsOf(alias, list, view);
      expect(items, `${list} is built`).toBeDefined();
      expect(items!.filter((item) => internalIds().has(item.id)).map((item) => item.id), `${list} ${view} as ${alias}`).toEqual([]);
    }
  }, 300_000);

  it("fr_029 the Unverified list holds no internal person (checked once that list is built)", async () => {
    const items = await itemsOf("leadA", "unverified", "all");
    // Until the Unverified list is built it answers 501 and there is nothing to compare; the check is the same when it is.
    if (items === undefined) return;
    expect(items.filter((item) => internalIds().has(item.id))).toEqual([]);
  }, 120_000);

  it("fr_029 a flag read on an internal person has no steward, no review date and no contact-age flag", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    for (const person of people.filter((one) => one.id !== leftPerson.id && one.id !== movedPerson.id).slice(0, 5)) {
      const reply = await readQuality(system, token, "person", person.id);
      expect(reply.status, reply.text).toBe(200);
      expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", reply.body)).toEqual([]);
      expect(reply.body).toMatchObject({ steward: null, stewardState: "not-stewarded", nextReviewDate: null, reviewState: "none", unverified: false });
      expect(reply.body.staleReasons, "an internal person with no contact is not 'no contact'").toEqual([]);
    }
  }, 120_000);
});

describe("TS-17 internal people on the Stale list (FR-029, data-model section 4)", () => {
  it("fr_029 in the all view a Left and a Moved internal person are listed, each with that one reason and no steward or date", async () => {
    for (const alias of ["leadA", "networkSteward"]) {
      const items = await itemsOf(alias, "stale", "all");
      expect(items, "the Stale list is built").toBeDefined();
      const left = items!.find((item) => item.id === leftPerson.id);
      const moved = items!.find((item) => item.id === movedPerson.id);
      expect(left, `${alias}: the Left internal person is listed`).toBeDefined();
      expect(moved, `${alias}: the Moved internal person is listed`).toBeDefined();
      expect(left).toMatchObject({ recordType: "person", personType: "internal", reasons: ["left"], steward: null, nextReviewDate: null, reviewState: "none" });
      expect(moved).toMatchObject({ recordType: "person", personType: "internal", reasons: ["moved"], steward: null, nextReviewDate: null, reviewState: "none" });
    }
  }, 300_000);

  it("fr_029 no other internal person is on the Stale list, however long it has been since they had any contact", async () => {
    const items = await itemsOf("leadA", "stale", "all");
    const internalListed = items!.filter((item) => internalIds().has(item.id)).map((item) => item.id).sort();
    expect(internalListed).toEqual([leftPerson.id, movedPerson.id].sort());
  }, 120_000);

  it("fr_029 in the mine view no internal person is listed: an internal person has no steward", async () => {
    for (const alias of ["networkSteward", "retailSteward"]) {
      const items = await itemsOf(alias, "stale", "mine");
      expect(items, "the Stale list is built").toBeDefined();
      expect(items!.filter((item) => internalIds().has(item.id)), alias).toEqual([]);
    }
  }, 120_000);

  it("fr_029 the flag of a Left internal person says left, and nothing about contact", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    expect((await readQuality(system, token, "person", leftPerson.id)).body.staleReasons).toEqual(["left"]);
    expect((await readQuality(system, token, "person", movedPerson.id)).body.staleReasons).toEqual(["moved"]);
  }, 60_000);
});

describe("TS-17 internal people are in none of the four measures (FR-029)", () => {
  it("fr_029 the measures count no internal person (checked once the summary door is built)", async () => {
    const reply = await callBackend(system, await system.tokenFor(keyUser("leadA")), "GET", "/api/v1/data-quality?view=all");
    // Until the summary door is built (T066) it answers 501; the comparison with the key's measures is then T066's own test.
    if (reply.status === 501) return;
    expect(reply.status, reply.text).toBe(200);
    const keyed = keyPageOf("leadA", "all").measures;
    for (const measure of ["completeness", "currency", "stewardCoverage", "unverified"] as const) {
      expect(reply.body.measures[measure].total, `${measure} total`).toBe(keyed[measure].total);
    }
  }, 60_000);
});
