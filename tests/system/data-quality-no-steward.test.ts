// F-031 T037 (TS-04; FR-003, FR-010, FS-ACC-03, FS-ACC-04): the "No steward" list. Per seeded user it equals the answer key (Ming Raghavan 10:
// 8 Network and 2 Retail-facing... as the key holds them; Rui Saeed 5: 4 and 1; Kai Yadav and Yumi Rowntree 15 each: 12 and 3). It lists only
// records the user may open, leaves out archived records and internal people, and gives each item the first reason that applies.
// The hub administrator gets 403 and no record, name or count. The page cap and the PageSize maximum hold.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectProblem } from "../support/data-quality-faults";
import { dataQualityKey, isPlantedCase, keyCase, keyListIds, keyPageOf, keyUser, PAGE_USER_ALIASES, recordIdOfKeyItem } from "../support/data-quality-key";
import { sweepProfilePath } from "../support/register-doors";
import { seedTable } from "../support/seed-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const listDoor = (token: string, query = ""): Promise<DoorReply> => callBackend(system, token, "GET", `/api/v1/data-quality/lists/no-steward${query}`);

/** Every item of the list, page by page. */
async function allItems(token: string, pageSize = 100): Promise<{ items: Array<Record<string, any>>; total: number; pages: number }> { // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
  const items: Array<Record<string, any>> = []; // eslint-disable-line @typescript-eslint/no-explicit-any -- a page body
  let cursor: string | undefined;
  let total = 0;
  let pages = 0;
  do {
    const reply = await listDoor(token, `?pageSize=${pageSize}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    expect(reply.status, reply.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualityPage", reply.body)).toEqual([]);
    items.push(...reply.body.items);
    total = reply.body.total;
    cursor = reply.body.nextCursor ?? undefined;
    pages += 1;
  } while (cursor);
  return { items, total, pages };
}

/** The words an item's reason stands for: the first that applies (data-model section 4). */
const REASON_OF_STATE: Record<string, string> = { none: "no-steward", left: "steward-left", "no-role": "steward-no-role", "cannot-open": "steward-cannot-open" };

describe("TS-04 the No steward list equals the answer key for each seeded user (FR-003)", () => {
  // The numbers the spec restates (Story 1 scenario 5): the planted records on each page user's list. Ming Raghavan 10 (8 and 2), Rui
  // Saeed 5 (4 and 1), Kai Yadav and Yumi Rowntree 15 (12 and 3). A record that needs both scopes has no eligible seeded steward, so
  // the key lists it on a lead's page as well (A-13); the key's own list is what the door must equal.
  const PLANTED_TOTALS: Record<string, number> = { networkSteward: 10, retailSteward: 5, leadA: 15, leadB: 15 };

  it.each(PAGE_USER_ALIASES)("fr_003 %s gets the key's records, each with the key's first reason", async (alias) => {
    const { items, total } = await allItems(await system.tokenFor(keyUser(alias)));
    const expected = keyPageOf(alias).lists["no-steward"];
    expect(expected.filter((one) => isPlantedCase(one.caseId)).length, `the planted records on ${alias}'s list`).toBe(PLANTED_TOTALS[alias]);
    expect(total).toBe(expected.length);
    expect(items.map((item) => item.id).sort()).toEqual(keyListIds(alias, "no-steward").sort());
    for (const item of items) {
      const wanted = expected.find((one) => recordIdOfKeyItem(one.caseId) === item.id)!;
      expect(item.reasons, `${alias} ${wanted.caseId}`).toEqual(wanted.reasons);
    }
  }, 120_000);

  it("fr_003 the ineligible stewards read as the key says: left, no longer has the role, can no longer see the record", async () => {
    const { items } = await allItems(await system.tokenFor(keyUser("leadA")));
    const reasonOf = (caseId: string) => items.find((item) => item.id === keyCase(caseId).recordId)?.reasons;
    expect(reasonOf("DQ-STEWARD-INELIGIBLE-DISABLED")).toEqual([REASON_OF_STATE.left]);
    expect(reasonOf("DQ-STEWARD-INELIGIBLE-NO-ROLE")).toEqual([REASON_OF_STATE["no-role"]]);
    expect(reasonOf("DQ-STEWARD-INELIGIBLE-OTHER-SCOPE")).toEqual([REASON_OF_STATE["cannot-open"]]);
    // The key's record flags agree with each state.
    for (const flag of dataQualityKey().recordFlags.filter((one) => one.user === "leadA" && one.caseId.startsWith("DQ-STEWARD-INELIGIBLE"))) {
      expect(REASON_OF_STATE[flag.stewardState], flag.caseId).toBeDefined();
    }
  });

  it("fs_acc_04 the list holds only records the user may open, no archived record and no internal person", async () => {
    const archivedOrInternal = new Set(
      [...seedTable("contacts"), ...seedTable("accounts")]
        .filter((row) => row.row.statecode === 1 || row.row.srih_persontype === "internal").map((row) => row.id),
    );
    for (const alias of PAGE_USER_ALIASES) {
      const { items } = await allItems(await system.tokenFor(keyUser(alias)));
      for (const item of items) expect(archivedOrInternal.has(item.id), `${alias} ${item.id}`).toBe(false);
      const mayOpen = new Set(keyListIds(alias, "no-steward"));
      for (const item of items) expect(mayOpen.has(item.id), `${alias} ${item.id} is in the key`).toBe(true);
    }
  }, 120_000);
});

describe("TS-04 who may open the list (FS-ACC-03)", () => {
  it("fs_acc_03 the hub administrator, the compliance reviewer and an engager get 403 with no record, name or count", async () => {
    const ids = new Set(keyListIds("leadA", "no-steward"));
    for (const alias of ["hubAdministrator", "complianceReviewer", "engager", "relationshipOwner", "approver", "executive"]) {
      const reply = await listDoor(await system.tokenFor(keyUser(alias)));
      expectProblem(reply, 403, ["not_allowed"], alias);
      expect(reply.body.items, alias).toBeUndefined();
      expect(reply.body.total, alias).toBeUndefined();
      for (const id of ids) expect(reply.text, alias).not.toContain(id);
    }
  });

  it("fs_acc_03 a list name the contract does not declare is a 400", async () => {
    const reply = await callBackend(system, await system.tokenFor(keyUser("leadA")), "GET", "/api/v1/data-quality/lists/not-a-list");
    expectProblem(reply, 400, ["bad_request"], "unknown list");
  });
});

describe("TS-04 the page cap and PageSize hold (FR-010)", () => {
  it("fr_010 a page holds at most the PageSize asked for, a next cursor reaches the rest, and 101 is refused", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const first = await listDoor(token, "?pageSize=5");
    expect(first.status, first.text).toBe(200);
    expect(first.body.items.length).toBe(5);
    expect(first.body.nextCursor).toEqual(expect.any(String));
    const everything = await allItems(token, 5);
    const expectedCount = keyPageOf("leadA").lists["no-steward"].length;
    expect(everything.pages).toBe(Math.ceil(expectedCount / 5));
    expect(new Set(everything.items.map((item) => item.id)).size, "each record once").toBe(expectedCount);
    expectProblem(await listDoor(token, "?pageSize=101"), 400, ["bad_request"], "PageSize 101");
    expectProblem(await listDoor(token, "?pageSize=0"), 400, ["bad_request"], "PageSize 0");
    // Reading every page one by one is many door calls (the other tests of this file run 1 to 7 s each); the check is unchanged.
  }, 60_000);

  it("fr_010 a cursor made for another user is refused 400 and shows nothing", async () => {
    const first = await listDoor(await system.tokenFor(keyUser("leadA")), "?pageSize=5");
    const reply = await listDoor(await system.tokenFor(keyUser("leadB")), `?pageSize=5&cursor=${encodeURIComponent(first.body.nextCursor)}`);
    expectProblem(reply, 400, ["bad_request"], "another user's cursor");
  });
});
