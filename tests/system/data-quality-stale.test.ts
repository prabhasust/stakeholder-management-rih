// F-031 T051 (TS-15; FR-007, FR-008, FS-DQ-03): which records are stale, and why, equals the data quality answer key. A person with no
// confirmed contact, one at 60 days (not stale) and one at 61 (stale), one whose only recent interaction is a draft, Moved, Left and
// a record with two reasons are all read through the record flag door and the "Stale" list. An organisation's contact is F-014's
// last contact over its roll-up. The threshold is the setting `stale.days`, read at each view, so a change needs no release.
// The fault clause (TS-45) runs on the list door.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDaysTo, canberraDateOf } from "../../packages/commitment-rules/canberra-date";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { recordsWorldOf, seededAdministrator } from "../support/admin-doors";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectReadFaults } from "../support/data-quality-faults";
import { dataQualityKey, keyCase, keyPageOf, keyUser, recordIdOfKeyItem } from "../support/data-quality-key";
import { readQuality } from "../support/data-quality-steward";
import { allCards, sweepProfilePath } from "../support/register-doors";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
const staleDoor = (on: StartedSystem, token: string, view: "mine" | "all", cursor?: string): Promise<DoorReply> =>
  callBackend(on, token, "GET", `/api/v1/data-quality/lists/stale?view=${view}&pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);

async function allStale(token: string, view: "mine" | "all"): Promise<{ items: Item[]; total: number }> {
  const items: Item[] = [];
  let cursor: string | undefined;
  let total = 0;
  do {
    const reply = await staleDoor(system, token, view, cursor);
    expect(reply.status, reply.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualityPage", reply.body)).toEqual([]);
    expect(reply.body.settingsState).toBe("readable");
    items.push(...reply.body.items);
    total = reply.body.total;
    cursor = reply.body.nextCursor ?? undefined;
  } while (cursor);
  return { items, total };
}

const STALE_CASES = /^DQ-(STALE|EXTERNAL)-/;

describe("TS-15 each stale case's reasons equal the key (FR-007)", () => {
  it("fr_007 the key holds the cases this test needs: both boundary people, the draft-only person, Moved, Left and two reasons in one flag", () => {
    const flags = dataQualityKey().recordFlags.filter((flag) => flag.visible);
    const reasonsOf = (caseId: string) => flags.find((flag) => flag.caseId === caseId)?.staleReasons;
    expect(reasonsOf("DQ-STALE-BOUNDARY-60")).toEqual([]);
    expect(reasonsOf("DQ-STALE-BOUNDARY-61")).toEqual(["no-contact"]);
    expect(reasonsOf("DQ-STALE-DRAFT-ONLY")).toEqual(["no-contact"]);
    expect(reasonsOf("DQ-EXTERNAL-MOVED-1")).toEqual(["moved"]);
    expect(reasonsOf("DQ-EXTERNAL-LEFT-1")).toEqual(["left"]);
    expect(reasonsOf("DQ-EXTERNAL-LEFT-3")).toEqual(["no-contact", "left"]);
  });

  it("fr_007 every stale flag of the key matches the record door for each user: reasons for one who may open the record, 404 for one who may not", async () => {
    let compared = 0;
    for (const flag of dataQualityKey().recordFlags.filter((one) => STALE_CASES.test(one.caseId))) {
      const record = keyCase(flag.caseId);
      if (record.recordType !== "person") continue;
      const reply = await readQuality(system, await system.tokenFor(keyUser(flag.user)), "person", record.recordId);
      if (flag.visible) {
        expect(reply.status, `${flag.caseId} as ${flag.user}: ${reply.text}`).toBe(200);
        expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", reply.body), flag.caseId).toEqual([]);
        expect(reply.body.staleReasons, `${flag.caseId} as ${flag.user}`).toEqual(flag.staleReasons);
        expect(reply.body.settingsState).toBe("readable");
      } else {
        expect(reply.status, `${flag.caseId} as ${flag.user}`).toBe(404);
      }
      compared += 1;
    }
    expect(compared, "the key held stale flags to compare").toBeGreaterThan(0);
  }, 300_000);
});

describe("TS-15 the Stale list equals the key (FR-007, FS-DQ-03)", () => {
  const PAGES: Array<{ alias: string; view: "mine" | "all" }> = [
    { alias: "networkSteward", view: "mine" }, { alias: "networkSteward", view: "all" },
    { alias: "retailSteward", view: "mine" }, { alias: "retailSteward", view: "all" },
    { alias: "leadA", view: "all" }, { alias: "leadB", view: "all" },
  ];

  it.each(PAGES)("fs_dq_03 $alias on $view gets the key's records, each with the key's reasons", async ({ alias, view }) => {
    const { items, total } = await allStale(await system.tokenFor(keyUser(alias)), view);
    const expected = keyPageOf(alias, view).lists.stale;
    // Named by the key's case, so a difference shows which records are missing or extra.
    const shown = new Set(items.map((item) => item.id));
    const wanted = new Set(expected.map((one) => recordIdOfKeyItem(one.caseId)));
    expect(expected.filter((one) => !shown.has(recordIdOfKeyItem(one.caseId))).map((one) => one.caseId), "in the key, not listed").toEqual([]);
    expect(items.filter((item) => !wanted.has(item.id)).map((item) => `${item.id} ${item.reasons}`), "listed, not in the key").toEqual([]);
    expect(items.map((item) => item.id).sort()).toEqual(expected.map((one) => recordIdOfKeyItem(one.caseId)).sort());
    expect(total).toBe(expected.length);
    for (const one of expected) {
      const item = items.find((candidate) => candidate.id === recordIdOfKeyItem(one.caseId))!;
      expect(item.reasons, `${alias} ${one.caseId}`).toEqual(one.reasons);
    }
  }, 180_000);

  it("fs_dq_03 the key's lists are not empty for the network steward, so the comparison above means something", () => {
    expect(keyPageOf("networkSteward", "all").lists.stale.length).toBeGreaterThan(0);
  });
});

describe("TS-15 an organisation's contact is F-014's last contact over its roll-up (FR-007)", () => {
  it("fr_007 for each organisation a lead may open, no-contact is shown exactly when F-014's last contact is empty or older than the threshold", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const cards = await allCards(system, token, { kind: "organisation" });
    const oldest = addDaysTo(canberraDateOf(new Date()), -60);
    const withContact = cards.filter((card) => card.lastContact !== null);
    const without = cards.filter((card) => card.lastContact === null);
    // A sample of both kinds, so a flag that is always on or always off fails.
    const sample = [...without.slice(0, 8), ...withContact.slice(0, 16)];
    expect(sample.length, "organisations to compare").toBeGreaterThan(0);
    let flagged = 0;
    for (const card of sample) {
      const reply = await readQuality(system, token, "organisation", card.id);
      expect(reply.status, `${card.id}: ${reply.text}`).toBe(200);
      const expectStale = card.lastContact === null || card.lastContact < oldest;
      expect(reply.body.staleReasons, `${card.id} last contact ${card.lastContact}`).toEqual(expectStale ? ["no-contact"] : []);
      if (expectStale) flagged += 1;
    }
    expect(flagged, "some organisation of the sample is stale").toBeGreaterThan(0);
    expect(flagged, "some organisation of the sample is not stale").toBeLessThan(sample.length);
  }, 300_000);
});

describe("TS-15 the threshold is the setting stale.days, read at each view (FR-007)", () => {
  it("fr_007 a change of the setting is used at the next view, with no release, and the old value is back after", async () => {
    const world = recordsWorldOf(system);
    const admin = seededAdministrator();
    const original = (await storedSettingRows(world, admin))["stale.days"].value;
    const sixty = keyCase("DQ-STALE-BOUNDARY-60");
    const token = await system.tokenFor(keyUser("networkSteward"));
    try {
      expect((await readQuality(system, token, "person", sixty.recordId)).body.staleReasons, "at the seeded threshold").toEqual([]);
      await writeSettingRow(world, admin, "stale.days", "30");
      expect((await readQuality(system, token, "person", sixty.recordId)).body.staleReasons, "a contact 60 days ago with a threshold of 30").toEqual(["no-contact"]);
      const listed = await allStale(token, "all");
      expect(listed.items.some((item) => item.id === sixty.recordId), "the list uses the new threshold too").toBe(true);
    } finally {
      await writeSettingRow(world, admin, "stale.days", original);
    }
    expect((await readQuality(system, token, "person", sixty.recordId)).body.staleReasons, "back at the seeded threshold").toEqual([]);
  }, 120_000);
});

describe("TS-15 the fault clause (TS-45)", () => {
  it("fr_007 under the five store faults the Stale list gives 429 or 503, or the list once, and never a partial list", async () => {
    const call = async (on: StartedSystem) => staleDoor(on, await on.tokenFor(keyUser("networkSteward")), "all");
    await expectReadFaults(call, system, "listDataQualityItems stale", (reply) => {
      expect(reply.status).toBe(200);
      expect(reply.body.list).toBe("stale");
    });
  }, 300_000);
});
