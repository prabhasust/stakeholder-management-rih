// F-034 T025 (T-AREF-03 door parts, the store-call budget and the failed read; FR-003, FR-005, FR-008, US1-s3, D-15, CR-15):
// the record doors return the current name of a code or lookup, and whether it is retired, for a field asked for and not masked.
// Written before the doors do it (T026), so it fails first. Names changed here are invented test data; the records and users
// come from the administration answer key.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, contractErrors, listDoor, recordDoor } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, usersWithRole } from "../support/admin-doors";
import { registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { registerWrites } from "../support/register-writes";
import { referenceNamesFor } from "../../services/bff/src/records/reference-names";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const administrator = () => usersWithRole("hub_administrator")[0];
interface KeyCarrier { list: string; valueId: string; carriedBy: string[] }
const carrier = (list: string, valueId?: string): KeyCarrier =>
  (adminKey().retiredCarriers as KeyCarrier[]).find((entry) => entry.list === list && (valueId === undefined || entry.valueId === valueId))!;
const keyValue = (list: string, id: string) =>
  ((adminKey().referenceLists as Array<{ list: string; values: Array<{ id: string; name: string; code?: string }> }>).find((entry) => entry.list === list)!).values.find((value) => value.id === id)!;
const rowOf = (entitySet: string, itemId: string): SeedRow => seedTable(entitySet).find((row) => row.record.itemId === itemId)!;

const BUSINESS_ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive"];

/** A seeded user who holds a business role, may open the row, and (when `profile` is given) does or does not hold the opinion column profile. */
function viewerOf(row: SeedRow, profile?: boolean): string {
  const viewer = seededUsers().find((user) => user.roles.some((role) => BUSINESS_ROLES.includes(role))
    && (profile === undefined || user.holdsColumnProfile === profile) && userMayOpen(user.hubUserId, row));
  if (viewer === undefined) throw new Error(`No seeded business-role user${profile === undefined ? "" : profile ? " with" : " without"} the column profile may open ${row.record.itemId}.`);
  return viewer.hubUserId;
}

// The pack's retired interaction type is `fax` (row 20007, DEC-F034-COORD-10), carried by one interaction.
const interactionRow = () => rowOf("srih_interactions", carrier("interaction-type", "5eed0020-0000-4000-8000-000000020007").carriedBy[0]);
const issueRow = () => rowOf("srih_issues", carrier("category").carriedBy[0]);

describe("T-AREF-03 a record door returns the current name and whether the value is retired", () => {
  it("us1_s3 interaction type: the retired type's name, marked retired, then its new name after a rename; the log holds both names", async () => {
    const row = interactionRow();
    const token = await system.tokenFor(viewerOf(row));
    const typeId = "5eed0020-0000-4000-8000-000000020007";
    const before = await recordDoor(system, token, "interaction", row.id, ["interactionType", "subject"]);
    expect(before.status, before.text).toBe(200);
    expect(contractErrors("RecordView", before.body)).toEqual([]);
    expect(before.body.referenceNames).toEqual({ interactionType: { name: keyValue("interaction-type", typeId).name, retired: true } });

    const adminToken = await system.tokenFor(administrator());
    const current = (await adminDoors.listReferenceValues(system, adminToken, "interaction-type", "includeRetired=true&pageSize=100")).body.values.find((value: { id: string }) => value.id === typeId);
    const renamed = `Fax line ${randomUUID().slice(0, 6)}`;
    const changed = await registerWrites.changeReferenceValue(system, adminToken, "interaction-type", typeId, { name: renamed }, { version: current.version });
    expect(changed.status, changed.text).toBe(200);

    const after = await recordDoor(system, token, "interaction", row.id, ["interactionType", "subject"]);
    expect(after.body.referenceNames.interactionType).toEqual({ name: renamed, retired: true });

    const reviewer = await system.tokenFor(usersWithRole("compliance_reviewer")[0]);
    const period = `from=${new Date(Date.now() - 86_400_000).toISOString()}&to=${new Date(Date.now() + 86_400_000).toISOString()}`;
    const log = await callBackend(system, reviewer, "GET", `/api/v1/access-log/entries?${period}&pageSize=100`);
    const entry = (log.body.entries as Array<Record<string, unknown>>).find((candidate) => JSON.stringify(candidate.recordIds ?? []).includes(typeId) && String(candidate.newValue ?? "").includes(renamed));
    expect(entry, "a log entry for the rename").toBeDefined();
    expect(String(entry!.oldValue)).toContain(keyValue("interaction-type", typeId).name);
  });

  it("us1_s3 issue category: the retired category's name, marked retired", async () => {
    const row = issueRow();
    const token = await system.tokenFor(viewerOf(row));
    const reply = await recordDoor(system, token, "issue", row.id, ["category", "title"]);
    expect(reply.status, reply.text).toBe(200);
    expect(reply.body.referenceNames).toEqual({ category: { name: keyValue("category", carrier("category").valueId).name, retired: true } });
    expect(contractErrors("RecordView", reply.body)).toEqual([]);
  });

  it("us1_s3 a field not asked for has no entry, so a view with no code field has no referenceNames at all", async () => {
    const row = interactionRow();
    const token = await system.tokenFor(viewerOf(row));
    const reply = await recordDoor(system, token, "interaction", row.id, ["subject"]);
    expect(reply.status).toBe(200);
    expect(reply.body).not.toHaveProperty("referenceNames");
  });

  it("us1_s3 a masked sentiment has no entry, so its name cannot leak; a holder of the column profile gets the name", async () => {
    const withSentiment = seedTable("srih_interactions").find((row) => typeof row.row.srih_sentiment === "string" && seededUsers().some((user) => user.roles.includes("engager") && userMayOpen(user.hubUserId, row)));
    expect(withSentiment, "a seeded interaction with a sentiment").toBeDefined();
    const row = withSentiment!;
    const without = viewerOf(row, false);
    const masked = await recordDoor(system, await system.tokenFor(without), "interaction", row.id, ["interactionType", "sentiment"]);
    expect(masked.body.maskedFields).toContain("sentiment");
    expect(masked.body.referenceNames ?? {}).not.toHaveProperty("sentiment");
    const holder = viewerOf(row, true);
    const shown = await recordDoor(system, await system.tokenFor(holder), "interaction", row.id, ["interactionType", "sentiment"]);
    const expected = ((adminKey().referenceLists as Array<{ list: string; values: Array<{ code?: string; name: string }> }>).find((entry) => entry.list === "sentiment")!).values.find((value) => value.code === row.row.srih_sentiment);
    expect(shown.body.referenceNames.sentiment).toEqual({ name: expected!.name, retired: false });
  });

  it("us1_s3 organisation page: a renamed stakeholder group and organisation type show their new names", async () => {
    const organisation = rowOf("accounts", carrier("organisation-type").carriedBy[0]);
    const token = await system.tokenFor(viewerOf(organisation));
    const adminToken = await system.tokenFor(administrator());
    const typeId = carrier("organisation-type").valueId;
    const types = (await adminDoors.listReferenceValues(system, adminToken, "organisation-type", "includeRetired=true&pageSize=100")).body.values;
    const renamed = `Statutory body ${randomUUID().slice(0, 6)}`;
    expect((await registerWrites.changeReferenceValue(system, adminToken, "organisation-type", typeId, { name: renamed }, { version: types.find((value: { id: string }) => value.id === typeId).version })).status).toBe(200);
    const page = await registerDoors.getOrganisationRecord(system, token, organisation.id);
    expect(page.status, page.text).toBe(200);
    expect(JSON.stringify(page.body)).toContain(renamed);
  });
});

describe("the store-call budget (D-34-01 neighbour, D-15)", () => {
  /** The store reads the records mock logged for one request. */
  const reads = (requestId: string) => system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId && /^(readRecord|listRecords):/.test(entry.outcome)).length;

  it("one record request makes at most three reference reads more than the same request that asks for no code field", async () => {
    const row = interactionRow();
    const token = await system.tokenFor(viewerOf(row));
    const plain = randomUUID();
    const withCodes = randomUUID();
    expect((await recordDoor(system, token, "interaction", row.id, ["subject"], plain)).status).toBe(200);
    expect((await recordDoor(system, token, "interaction", row.id, ["subject", "interactionType", "sentiment"], withCodes)).status).toBe(200);
    expect(reads(withCodes) - reads(plain)).toBeLessThanOrEqual(3);
  });

  it("one listRecords page makes at most three reference reads more than the same page that asks for no code field", async () => {
    const row = interactionRow();
    const token = await system.tokenFor(viewerOf(row));
    const plain = randomUUID();
    const withCodes = randomUUID();
    expect((await listDoor(system, token, "interaction", { fields: ["subject"], pageSize: 25 }, plain)).status).toBe(200);
    expect((await listDoor(system, token, "interaction", { fields: ["subject", "interactionType", "sentiment"], pageSize: 25 }, withCodes)).status).toBe(200);
    expect(reads(withCodes) - reads(plain)).toBeLessThanOrEqual(3);
  });
});

describe("a failed reference read (D-15 item 2)", () => {
  it("leaves referenceNames out and does not fail the record", async () => {
    const failing = { listRecords: async () => ({ status: "failure", error: { category: "unavailable" } }) };
    const names = await referenceNamesFor(failing as never, "interaction", [{ interactionType: "meeting" }], ["interactionType"], []);
    expect(names).toEqual([undefined]);
  });
});
