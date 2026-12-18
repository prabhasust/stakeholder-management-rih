// The five capture tables belong to one user each (TS-25; FR-041, FS-ACC-01 to FS-ACC-04, NFR-SEC-D03; records mock
// rule RS-21, CR-F018-01 part E): every other role and the service identity get the answer for a row that does not
// exist. A mock is early warning only (NFR-INT-11): the proof comes from the real store.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServiceCallContext, type StoredRecord } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import { seededUsers } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import { captureCase } from "../support/capture-answer-key";
import { CAPTURE_TABLES, captureChange, captureSample, type CaptureTable } from "../support/capture-samples";
import { API } from "../support/records-mock-client";
import { ok } from "../support/records-model-fixtures";
import { seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const ENTITY_SETS: Record<CaptureTable, string> = {
  "capture-item": "srih_captureitems", "calendar-opt-in": "srih_calendaroptins", "calendar-read-point": "srih_calendarreadpoints",
  "capture-rate": "srih_capturerates", "waiting-attachment": "srih_waitingattachments",
};

/** A seeded user holding the role who works in the network team where one does, so scope alone would not hide a row. */
function seededUserWith(role: string, otherThan?: string): string {
  const holders = seededUsers().filter((user) => user.roles.includes(role) && user.hubUserId !== otherThan);
  const holder = holders.find((user) => user.scopes.includes("network")) ?? holders[0];
  if (!holder) throw new Error(`No seeded user holds ${role}.`);
  return holder.hubUserId;
}

const OWNER = seededUserWith("engager");
const OTHERS = [
  ["another engager of the same team", seededUserWith("engager", OWNER)],
  ["S&E lead", seededUserWith("se_lead")],
  ["Data Steward", seededUserWith("data_steward")],
  ["Hub Administrator", seededUserWith("hub_administrator")],
  ["Compliance Reviewer", seededUserWith("compliance_reviewer")],
  ["Support Admin", seededUserWith("support_admin")],
] as const;

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const asTable = (table: CaptureTable) => table as TableName;
const categoryOf = (result: ConnectorResult<unknown>) => (result.status === "failure" ? result.error.category : "success");
const storedRows = (table: CaptureTable) => JSON.stringify(harness.running.mock.readRows(harness.running.run.runId, ENTITY_SETS[table]));

const newRow = async (table: CaptureTable, fields = captureSample[table](OWNER)) =>
  ok(await harness.connector.createRecord(harness.as(OWNER), asTable(table), fields));
const change = (user: string, table: CaptureTable, id: string, version: string, changes: Record<string, unknown>) =>
  harness.connector.updateRecord(harness.as(user), asTable(table), id, version, changes);
const archive = (user: string, table: CaptureTable, id: string, version: string) =>
  harness.connector.archiveRecord(harness.as(user), asTable(table), id, version);
const read = (user: string, table: CaptureTable, id: string) => harness.connector.readRecord(harness.as(user), asTable(table), id, ["user"]);
const listedIds = async (user: string, table: CaptureTable): Promise<string[]> =>
  ok(await harness.connector.listRecords(harness.as(user), asTable(table), { where: { user: OWNER }, pageSize: 100 }))
    .records.map((record: StoredRecord) => record.id);

describe.each(CAPTURE_TABLES)("TS-25 %s is its owner's alone", (table) => {
  let row: { id: string; version: string };
  beforeAll(async () => { row = await newRow(table); });

  it("fr_041 the owner lists and reads it", async () => {
    expect(await listedIds(OWNER, table)).toContain(row.id);
    expect(categoryOf(await read(OWNER, table, row.id))).toBe("success");
  });

  it.each(OTHERS)("fs_acc_01 %s gets the missing-row answer for every operation, and the store is unchanged", async (_name, other) => {
    const before = storedRows(table);
    const missing = randomUUID();
    expect(await listedIds(other, table)).toEqual([]);
    for (const id of [row.id, missing]) {
      expect(categoryOf(await read(other, table, id))).toBe("not_found");
      expect(categoryOf(await change(other, table, id, row.version, captureChange[table]))).toBe("not_found");
      expect(categoryOf(await archive(other, table, id, row.version))).toBe("not_found");
    }
    const planted = await harness.connector.createRecord(harness.as(other), asTable(table), captureSample[table](OWNER));
    expect(categoryOf(planted)).toBe("not_found");
    expect(storedRows(table)).toBe(before);
  });

  it("fs_acc_02 the service identity is refused the same way for a real id and a made-up one, and changes nothing", async () => {
    const before = storedRows(table);
    const call = (method: string, path: string, body?: unknown) =>
      harness.running.call(undefined, method, `${API}/${ENTITY_SETS[table]}${path}`, { credential: harness.running.run.serviceToken, body });
    const answersFor = async (id: string) => [
      await call("GET", `(${id})`), await call("PATCH", `(${id})`, { statecode: 1 }), await call("DELETE", `(${id})`),
    ].map((reply) => reply.status);
    const forReal = await answersFor(row.id);
    expect(forReal).toEqual(await answersFor(randomUUID()));
    expect(forReal.every((status) => status === 403 || status === 404)).toBe(true);
    expect((await call("GET", "")).status).toBe(403);
    expect(storedRows(table)).toBe(before);
  });

  it("fs_acc_04 the count by scope and level leaves the table out", async () => {
    const service = createServiceCallContext("records-service", harness.running.run.serviceToken, createRequestContext());
    const cell = table === "calendar-opt-in"
      ? { scope: "hub-wide" as const, sensitivity: "general" as const }
      : { scope: "network" as const, sensitivity: "general" as const };
    expect(ok(await harness.connector.countRecords(service, asTable(table), cell))).toBe(0);
  });

  it("fr_041 the owner cannot give the row to another user, and nobody deletes it", async () => {
    const before = storedRows(table);
    const mine = await newRow(table);
    const afterCreate = storedRows(table);
    expect(categoryOf(await change(OWNER, table, mine.id, mine.version, { user: OTHERS[0][1] }))).toBe("bad_data");
    const deleted = await harness.running.call(OWNER, "DELETE", `${API}/${ENTITY_SETS[table]}(${mine.id})`);
    expect(deleted.status).toBe(403);
    expect(storedRows(table)).toBe(afterCreate);
    expect(afterCreate).not.toBe(before);
  });
});

describe("TS-25 rows that are finished with (data-model §2, §3)", () => {
  it.each(["confirmed", "dismissed"])("fr_041 a %s capture item refuses every change", async (status) => {
    const item = await newRow("capture-item");
    const closed = ok(await change(OWNER, "capture-item", item.id, item.version, { status }));
    const before = storedRows("capture-item");
    for (const changes of [{ status: "new" }, { noteText: "Synthetic note" }, { sourceType: "email-saved" }]) {
      expect(categoryOf(await change(OWNER, "capture-item", item.id, closed.version, changes))).toBe("bad_data");
    }
    expect(categoryOf(await archive(OWNER, "capture-item", item.id, closed.version))).toBe("bad_data");
    expect(storedRows("capture-item")).toBe(before);
  });

  it("fr_041 an opt-in row refuses every change but archiving", async () => {
    const row = await newRow("calendar-opt-in");
    expect(categoryOf(await change(OWNER, "calendar-opt-in", row.id, row.version, { decision: "on" }))).toBe("bad_data");
    expect(categoryOf(await archive(OWNER, "calendar-opt-in", row.id, row.version))).toBe("success");
  });

  it("fr_041 a row created with no user named belongs to the user who created it", async () => {
    const { user: _left, ...withoutUser } = captureSample["capture-item"](OWNER);
    const item = await newRow("capture-item", withoutUser);
    expect(ok(await read(OWNER, "capture-item", item.id)).user).toBe(OWNER);
    expect(categoryOf(await read(OTHERS[1][1], "capture-item", item.id))).toBe("not_found");
  });
});

// Seeded case: green once the pack seeds capture rows and writes the answer key (T020).
describe("TS-25 CAP-C36 the planted item of another user", () => {
  it("fr_041 is listed for its owner and for nobody else", async () => {
    const planted = captureCase("CAP-C36-access-plant");
    const rows = seedRowsOf("srih_captureitems");
    expect(rows.length, "the records seed holds no capture item").toBeGreaterThan(0);
    for (const user of planted.users) {
      // The user column is asked for: a list returns only the id and version otherwise.
      const listed = ok(await harness.connector.listRecords(harness.as(user.userId), "capture-item", { pageSize: 100, fields: ["user"] }));
      // F-020 (FR-033) seeds a capture item for each pack source that holds a hard case, a trap or the canary, for many
      // engagers (source reference AAMkAD-SRC-...). They are not this case's plant, so they are left out of the check.
      const seededIds = rows.filter((record) => !String(record.mockSeedForm.srih_sourcereference).startsWith("AAMkAD-SRC-"))
        .map((record) => String(record.mockSeedForm.srih_captureitemid));
      const sees = listed.records.some((record) => seededIds.includes(record.id) && record.user === user.userId);
      expect(sees, user.userId).toBe(user.itemExpected);
      expect(listed.records.filter((record) => record.user !== user.userId), user.userId).toEqual([]);
    }
  });
});
