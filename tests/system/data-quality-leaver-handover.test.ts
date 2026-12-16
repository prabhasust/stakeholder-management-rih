// F-031 T070 (TS-20; FR-015, NFR-DAT-09, BRU-03): when the pack's leaver (CHG-SIM-015, the Retail-facing data steward) goes, every
// steward, primary-owner and secondary-owner part they hold is on "Leaver handover", with the leaver's name and the part, for a user who
// may open the record. Stewarded records are also on "No steward" as "steward has left". The leaver's draft positions are absent (BRU-03).
// The leaving changes no record. A new steward or a new owner takes the part off the list, and the history says who and when.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { eventually, internalPersonRowOf, plannedChange, playChange } from "../support/data-quality-directory";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { keyCase, keyDirectoryChange, keyUser } from "../support/data-quality-key";
import { assign, candidatesOf, versionOf } from "../support/data-quality-steward";
import { sweepProfilePath } from "../support/register-doors";
import { auditedHistoryOf, ownerDoors, ownersWhoMayOpen, storedAssignmentsOf } from "../support/register-owners";
import { seedRow } from "../support/seed-rows";

const LEAVER = plannedChange("CHG-SIM-015");
type Item = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a page item

let system: StartedSystem;
beforeAll(async () => {
  system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  system.stopScheduledPickup();
  expect((await system.runInternalPeopleSync()).kind).toBe("succeeded");
}, 180_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const leadToken = () => system.tokenFor(keyUser("leadA"));
const STEWARDED_SETS = ["contacts", "accounts", "srih_issues", "srih_positions"] as const;
const TYPE_OF_SET = { contacts: "person", accounts: "organisation", srih_issues: "issue", srih_positions: "position" } as const;

/** Every item of a list as the lead, page by page. */
async function itemsOf(list: string): Promise<Item[]> {
  const items: Item[] = [];
  let cursor: string | undefined;
  do {
    const reply = await callBackend(system, await leadToken(), "GET", `/api/v1/data-quality/lists/${list}?pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    expect(reply.status, reply.text).toBe(200);
    expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "DataQualityPage", reply.body)).toEqual([]);
    items.push(...reply.body.items);
    cursor = reply.body.nextCursor ?? undefined;
  } while (cursor);
  return items;
}

/** The stored steward of each stewarded record, the stored owner rows, read around the doors: what the leaving must not touch. */
function storedState() {
  const stewards = STEWARDED_SETS.flatMap((set) => system.records.readRows(set).map((row) => `${set}:${String(row.contactid ?? row.accountid ?? row.srih_issueid ?? row.srih_positionid)}:${String(row._srih_steward_value)}:${String(row.statecode)}`));
  return { stewards: stewards.sort(), assignments: JSON.stringify(system.records.readRows("srih_relationshipassignments")) };
}

/** The records the leaver stewards that the hub hands over: not archived and not internal. */
function leaverStewarded(): Array<{ type: string; id: string }> {
  return STEWARDED_SETS.flatMap((set) => system.records.readRows(set)
    .filter((row) => row._srih_steward_value === LEAVER.directoryObjectId && row.statecode !== 1 && row.srih_persontype !== "internal")
    .map((row) => ({ type: TYPE_OF_SET[set], id: String(row.contactid ?? row.accountid ?? row.srih_issueid ?? row.srih_positionid) })));
}

let before: ReturnType<typeof storedState>;

describe("TS-20 the leaver's parts are on Leaver handover (FR-015)", () => {
  it("fr_015 the pack's leaver is the Retail-facing steward, and before they go the list is empty", async () => {
    expect(LEAVER.directoryObjectId).toBe(keyUser("retailSteward"));
    expect(keyDirectoryChange("DQ-DIR-LEAVER").handoverParts.length).toBe(4);
    expect(await itemsOf("leaver-handover")).toEqual([]);
    before = storedState();
  }, 120_000);

  it("fr_015 after the leaver goes, each record they steward or own is listed once with their name and the parts they hold", async () => {
    await playChange(system, LEAVER);
    await system.runDirectoryPickup();
    await eventually(() => (internalPersonRowOf(system, LEAVER.directoryObjectId)?.columns.srih_personstatus === "left" ? true : undefined), "the leaver shows Left");
    const items = await itemsOf("leaver-handover");
    expect(new Set(items.map((item) => item.id)).size, "each record once").toBe(items.length);
    for (const item of items) {
      expect(item.reasons).toEqual(["leaver-part"]);
      expect(item.leaver.id).toBe(LEAVER.directoryObjectId);
      expect(item.leaver.displayName, "named, not the placeholder").not.toBe("Hub user");
      expect(item.parts.length).toBeGreaterThan(0);
    }
    const stewarded = leaverStewarded();
    expect(stewarded.length, "the leaver stewards something").toBeGreaterThan(0);
    for (const record of stewarded) expect(items.find((item) => item.id === record.id)?.parts, `${record.type} ${record.id}`).toContain("steward");

    const partOf = (caseId: string) => items.find((item) => item.id === keyCase(caseId).recordId)?.parts;
    expect(partOf("DQ-LEAVER-PART-1")).toContain("primary-owner");
    expect(partOf("DQ-LEAVER-PART-2")).toContain("primary-owner");
    expect(partOf("DQ-LEAVER-PART-3")).toContain("secondary-owner");
    const expectedIds = new Set([...stewarded.map((record) => record.id), ...keyDirectoryChange("DQ-DIR-LEAVER").handoverParts.map((id) => keyCase(id).recordId)]);
    expect(items.map((item) => item.id).sort()).toEqual([...expectedIds].sort());
  }, 120_000);

  it("fr_015 each stewarded record is also on No steward as steward has left", async () => {
    const noSteward = await itemsOf("no-steward");
    for (const record of leaverStewarded()) expect(noSteward.find((item) => item.id === record.id)?.reasons, record.id).toEqual(["steward-left"]);
  }, 120_000);

  it("fr_015 only stewarded records are listed: no draft interaction, version or other record type (BRU-03)", async () => {
    for (const item of await itemsOf("leaver-handover")) expect(["person", "organisation", "issue", "position"], item.id).toContain(item.recordType);
  }, 120_000);

  it("nfr_dat_09 the leaving changed no record: every steward, state and assignment is as it was", () => {
    expect(storedState()).toEqual(before);
  });

  it("fr_015 a user who may not take part in the page gets no list", async () => {
    const reply = await callBackend(system, await system.tokenFor(keyUser("hubAdministrator")), "GET", "/api/v1/data-quality/lists/leaver-handover");
    expect(reply.status).toBe(403);
    expect(reply.body.items).toBeUndefined();
  });
});

describe("TS-20 a new steward or a new owner takes the part off the list (FR-015)", () => {
  it("fr_015 a new steward: the part leaves, and the history says who and when", async () => {
    const token = await leadToken();
    // Only a data steward who may open a record can be named for it, and the Retail-facing steward was the only one for that scope. So the
    // Network steward joins the Retail-facing groups, exactly as the pack's own mover (CHG-SIM-004) does, and the hub reads the directory again.
    const joinsRetail = plannedChange("CHG-SIM-004").steps.filter((step) => step.change === "add_membership").map((step) => ({ ...step, directoryObjectId: keyUser("networkSteward") }));
    await playChange(system, { changeId: "local-join-retail", changeKind: "joiner", directoryObjectId: keyUser("networkSteward"), steps: joinsRetail });
    await system.runDirectoryPickup();
    // The first record held by steward alone that someone may be named for.
    let target: Item | undefined;
    let named: { id: string } | undefined;
    for (const item of (await itemsOf("leaver-handover")).filter((one) => one.parts.length === 1 && one.parts[0] === "steward")) {
      const candidates = await candidatesOf(system, token, item.recordType, item.id);
      expect(candidates.status, candidates.text).toBe(200);
      named = (candidates.body.candidates as Array<{ id: string }>).find((one) => one.id !== LEAVER.directoryObjectId);
      if (named !== undefined) { target = item; break; }
    }
    expect(target, "a record held by steward alone that someone may be named for").toBeDefined();
    const reply = await assign(system, token, target!.recordType, target!.id, named!.id, { version: await versionOf(system, token, target!.recordType, target!.id) });
    expect(reply.status, reply.text).toBe(200);
    expect((await itemsOf("leaver-handover")).some((item) => item.id === target!.id), "the record left the list").toBe(false);
    const history = (await auditedHistoryOf(system, target!.recordType, target!.id)).filter((entry) => entry.changes.some((change) => change.field === "steward"));
    expect(history.at(-1)).toMatchObject({ by: keyUser("leadA") });
    expect(Number.isNaN(Date.parse(history.at(-1)!.at))).toBe(false);
  }, 120_000);

  it("fr_015 a new primary owner: the owner part leaves", async () => {
    const token = await leadToken();
    const recordId = keyCase("DQ-LEAVER-PART-1").recordId;
    const type = keyCase("DQ-LEAVER-PART-1").recordType;
    const list = await itemsOf("leaver-handover");
    const item = list.find((one) => one.id === recordId)!;
    expect(item.parts).toContain("primary-owner");
    // Anyone who may open the record can own it (F-014 FR-015); the seeded users who may are read from the pack.
    const owner = { id: ownersWhoMayOpen(seedRow(recordId)!, [LEAVER.directoryObjectId])[0] };
    expect(owner.id, "someone may own it").toBeDefined();
    const reply = await ownerDoors.changePrimaryOwner(system, token, type === "person" ? "people" : "organisations", recordId, owner.id, { version: await versionOf(system, token, type, recordId) });
    expect(reply.status, reply.text).toBe(200);
    const after = (await itemsOf("leaver-handover")).find((one) => one.id === recordId);
    expect(after?.parts ?? [], "primary-owner is no longer held").not.toContain("primary-owner");
    const current = (await storedAssignmentsOf(system, keyUser("leadA"), recordId)).filter((row) => row.assignmentType === "primary-owner" && (typeof row.end !== "string" || Date.parse(row.end) > Date.now()));
    expect(current.map((row) => row.internalUser)).toEqual([owner.id]);
  }, 120_000);
});
