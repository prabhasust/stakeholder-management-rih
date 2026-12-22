// F-031 T047 (TS-14; FR-005, FS-DQ-02, FS-POS-07): "Reviews due" per user equals the answer key. Ming Raghavan has 14 on "my records"
// (9 overdue, 4 more, 1 due today), Rui Saeed 1, Kai Yadav and Yumi Rowntree 15 each (14 overdue and 1 due today) on "all I may open".
// Each item shows its review date. A review is "due today" on the day and "overdue" the day after. A position shows the same words to
// its owner and to its steward.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { dataQualityKey, keyCase, keyListIds, keyPageOf, keyUser, recordIdOfKeyItem } from "../support/data-quality-key";
import { isBriefingItem } from "../support/briefing-pack";
import { f022AddedItemIds } from "../support/f022-added-rows";
import { readQuality } from "../support/data-quality-steward";
import { onRunDay, sweepProfilePath } from "../support/register-doors";
import { recordsSeed } from "../support/register-pack";
import { seedRow } from "../support/seed-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
const door = (token: string, query: string): Promise<DoorReply> => callBackend(system, token, "GET", `/api/v1/data-quality/lists/reviews-due${query}`);

async function allItems(token: string, view: "mine" | "all"): Promise<{ items: Item[]; total: number; defaultView: string }> {
  const items: Item[] = [];
  let cursor: string | undefined;
  let total = 0;
  let shown = "";
  do {
    const reply = await door(token, `?view=${view}&pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    expect(reply.status, reply.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualityPage", reply.body)).toEqual([]);
    items.push(...reply.body.items);
    total = reply.body.total;
    shown = reply.body.view;
    cursor = reply.body.nextCursor ?? undefined;
  } while (cursor);
  return { items, total, defaultView: shown };
}

/**
 * The record ids of the positions and issues F-022 adds (on the base since the 18 Dec merge). Two of its approved positions carry
 * a review date in the past, so they are in "all I may open" for the S&E leads and the network steward too. The key counts them;
 * the spec's numbers below count F-031's own cases, so the check of those numbers leaves F-022's records out.
 */
const F022_RECORD_IDS: ReadonlySet<string> = recordIdsOf((itemId) => f022AddedItemIds().has(itemId));

/**
 * The record ids of the positions and issues F-030 adds for its briefing pack. As with F-022's, the key counts the ones that
 * are due for review; the spec's numbers count F-031's own cases, so the check of those numbers leaves F-030's out.
 */
const F030_RECORD_IDS: ReadonlySet<string> = recordIdsOf(isBriefingItem);

function recordIdsOf(wanted: (itemId: string) => boolean): ReadonlySet<string> {
  return new Set(recordsSeed().records
    .filter((record) => wanted(record.itemId))
    .map((record) => String(record.mockSeedForm.srih_positionid ?? record.mockSeedForm.srih_issueid ?? ""))
    .filter((id) => id !== ""));
}

/** The numbers the spec restates (Story 2 scenario 5): F-031's own cases. */
const EXPECTED: Array<{ alias: string; view: "mine" | "all"; total: number }> = [
  { alias: "networkSteward", view: "mine", total: 14 },
  { alias: "retailSteward", view: "mine", total: 1 },
  { alias: "leadA", view: "all", total: 15 },
  { alias: "leadB", view: "all", total: 15 },
];

describe("TS-14 the Reviews due list equals the answer key (FR-005)", () => {
  it.each(EXPECTED)("fr_005 $alias on $view gets $total items: the key's records, each with its review date and its reason", async ({ alias, view, total }) => {
    const { items, total: counted, defaultView } = await allItems(await system.tokenFor(keyUser(alias)), view);
    const expected = keyPageOf(alias, view).lists["reviews-due"];
    const ownCases = expected.filter((one) => !F022_RECORD_IDS.has(recordIdOfKeyItem(one.caseId)) && !F030_RECORD_IDS.has(recordIdOfKeyItem(one.caseId)));
    expect(ownCases.length, `the key's ${alias} ${view} count of F-031's own cases`).toBe(total);
    expect(defaultView).toBe(view);
    expect(counted).toBe(expected.length);
    expect(items.map((item) => item.id).sort()).toEqual(keyListIds(alias, "reviews-due", view).sort());
    for (const item of items) {
      const wanted = expected.find((one) => recordIdOfKeyItem(one.caseId) === item.id)!;
      expect(item.reasons, `${alias} ${wanted.caseId}`).toEqual(wanted.reasons);
      expect(item.nextReviewDate, `${wanted.caseId} shows its date`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(item.reviewState).toBe(wanted.reasons[0] === "review-due-today" ? "due-today" : "overdue");
    }
  }, 120_000);

  it("fr_005 the default view is mine for a data steward and all for an S&E lead", async () => {
    const steward = await door(await system.tokenFor(keyUser("networkSteward")), "");
    const lead = await door(await system.tokenFor(keyUser("leadA")), "");
    expect([steward.status, lead.status], `${steward.text} ${lead.text}`).toEqual([200, 200]);
    expect(steward.body.view).toBe("mine");
    expect(lead.body.view).toBe("all");
  });
});

describe("TS-14 due today and overdue (FS-DQ-02)", () => {
  it("fs_dq_02 a review is due today on its date and overdue the day after", async () => {
    const token = await system.tokenFor(keyUser("networkSteward"));
    const { items } = await allItems(token, "mine");
    const dueToday = keyCase("DQ-REVIEW-DUE-TODAY");
    const item = items.find((one) => one.id === dueToday.recordId)!;
    expect(item.reviewState).toBe("due-today");
    expect(item.nextReviewDate).toBe(onRunDay(String(seedRow(dueToday.recordId)!.row.srih_nextreviewdate).slice(0, 10)));
    const overdue = keyCase("DQ-REVIEW-OVERDUE-1");
    const overdueItem = items.find((one) => one.id === overdue.recordId)
      ?? (await allItems(await system.tokenFor(keyUser("retailSteward")), "mine")).items.find((one) => one.id === overdue.recordId);
    expect(overdueItem?.reviewState).toBe("overdue");
    expect(String(overdueItem?.nextReviewDate) < String(item.nextReviewDate), "overdue is a date before today").toBe(true);
  }, 60_000);
});

describe("TS-14 a position shows the same words to its owner and its steward (FS-POS-07)", () => {
  it("fs_pos_07 an overdue position reads overdue for the steward and for its owner", async () => {
    const position = dataQualityKey().cases.find((one) => one.caseId === "DQ-POSITION-OVERDUE-1")!;
    const row = seedRow(position.recordId)!;
    const owner = String(row.row._srih_responsibleperson_value ?? "");
    const stewardAlias = position.scope === "network" ? "networkSteward" : "retailSteward";
    const asSteward = await readQuality(system, await system.tokenFor(keyUser(stewardAlias)), "position", position.recordId);
    expect(asSteward.status, asSteward.text).toBe(200);
    expect(asSteward.body.reviewState).toBe("overdue");
    if (owner !== "") {
      const asOwner = await readQuality(system, await system.tokenFor(owner), "position", position.recordId);
      // An owner who may open the position sees the same state in the same words.
      if (asOwner.status === 200) expect(asOwner.body.reviewState).toBe(asSteward.body.reviewState);
      else expect(asOwner.status, "an owner who may not open it gets the one 404").toBe(404);
    }
    const listed = await allItems(await system.tokenFor(keyUser(stewardAlias)), "mine");
    expect(listed.items.find((item) => item.id === position.recordId)?.reasons).toEqual(["review-overdue"]);
  }, 60_000);
});
