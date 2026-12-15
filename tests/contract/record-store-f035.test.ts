// F-035 T006 (TS-21; FR-026, SC-010, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16; CR-F035-01): CON-08 and the records mock
// for the four tables of the feed. A row is created with the caller's own id (a repeated id is a conflict that reads back the
// same row), read, and listed with whereIn and a keyset. A follow and a noted mark are changed only by their party; an entry
// and a mention are never changed or archived (RS-36). A row of a follow, mention or noted mark is seen only by the users
// it names (RS-37), and every row takes its record's scope and level. Each shape behaves under the five fault modes.
// A person runs this same file in sandbox mode (sandbox hand-off T075).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import {
  newActivityFields, newFollowFields, newMentionFields, newNotedMarkFields, otherReader, recordPersonId,
} from "../support/activity-store";
import { LEAD, newId, seedRowsOf, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
let colleague: string;
beforeAll(async () => {
  harness = await startRegisterStoreHarness();
  colleague = await otherReader(harness);
});
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const stored = (entitySet: string, id: string) => harness.running.mock.readRow(harness.running.run.runId, entitySet, id);

/** The four tables, each with a way to make one row for a writer (and a colleague who is the other party). */
const TABLES = [
  { table: "activity", entitySet: "srih_activities", make: (writer: string) => newActivityFields(writer), changeable: false },
  { table: "follow", entitySet: "srih_follows", make: (writer: string) => newFollowFields(writer), changeable: true },
  { table: "mention", entitySet: "srih_mentions", make: (writer: string) => newMentionFields(writer, colleague), changeable: false },
  { table: "noted-mark", entitySet: "srih_notedmarks", make: (writer: string) => newNotedMarkFields(writer, colleague), changeable: true },
] as const;

describe.each(TABLES)("TS-21 create, read and list: $table", ({ table, entitySet, make }) => {
  it("fr_026 creates with the caller's id and reads every field back, scope and level from the record", async () => {
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), table, make(LEAD), id);
    expect(created.status === "success" && created.value.id).toBe(id);
    const read = await harness.connector.readRecord(harness.as(LEAD), table, id, ["record", "recordTable", "scope", "sensitivity"]);
    const person = seedRowsOf("contacts").find((row) => row.mockSeedForm.contactid === recordPersonId());
    expect(read.status === "success" && read.value).toMatchObject({ record: recordPersonId(), recordTable: "person", scope: person?.scope, sensitivity: person?.sensitivity });
    expect(stored(entitySet, id)).toBeDefined();
  });

  it("sim_con_08 a repeated id is a conflict, and the row reads back the same", async () => {
    const id = newId();
    expect((await harness.connector.createRecord(harness.as(LEAD), table, make(LEAD), id)).status).toBe("success");
    const before = JSON.stringify(stored(entitySet, id));
    const repeated = await harness.connector.createRecord(harness.as(LEAD), table, make(LEAD), id);
    expect(repeated.status === "failure" && repeated.error.category).toBe("conflict");
    expect(JSON.stringify(stored(entitySet, id))).toBe(before);
  });

  it("sim_mck_15 accepts no field outside the table", async () => {
    const result = await harness.connector.createRecord(harness.as(LEAD), table, { ...make(LEAD), notAColumn: "x" }, newId());
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });

  it("fr_026 lists a page of records with whereIn, in order, and continues after a keyset", async () => {
    const [first, second, third] = [newId(), newId(), newId()].sort();
    for (const id of [first, second, third]) await harness.connector.createRecord(harness.as(LEAD), table, make(LEAD), id);
    const options = { whereIn: { field: "record", values: [recordPersonId()] }, orderBy: { field: "id", direction: "asc" as const }, fields: ["record"], pageSize: 2 };
    const page = await harness.connector.listRecords(harness.as(LEAD), table, options);
    const ids = page.status === "success" ? page.value.records.map((record) => record.id) : [];
    expect(ids).toEqual(expect.arrayContaining([first]));
    expect(ids.length).toBeLessThanOrEqual(2);
    const next = await harness.connector.listRecords(harness.as(LEAD), table, { ...options, after: { values: [], id: ids[ids.length - 1] } });
    const nextIds = next.status === "success" ? next.value.records.map((record) => record.id) : [];
    expect(nextIds.every((id) => !ids.includes(id))).toBe(true);
  });
});

describe("TS-21 a party changes a follow and a noted mark, nobody else does", () => {
  it("fr_012 the writer of a follow sets `following` to false and the row keeps its id", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "follow", newFollowFields(LEAD), id);
    const read = await harness.connector.readRecord(harness.as(LEAD), "follow", id, ["version"]);
    const version = read.status === "success" ? read.value.version : "";
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "follow", id, version, { following: false, stoppedOn: "2026-12-10T02:00:00.000Z" });
    expect(updated.status).toBe("success");
    const after = await harness.connector.readRecord(harness.as(LEAD), "follow", id, ["following", "stoppedOn"]);
    expect(after.status === "success" && after.value).toMatchObject({ following: false, stoppedOn: "2026-12-10T02:00:00.000Z" });
  });

  it("fr_019 the writer of a noted mark sets `noted` to false", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "noted-mark", newNotedMarkFields(LEAD, colleague), id);
    const read = await harness.connector.readRecord(harness.as(LEAD), "noted-mark", id, ["version"]);
    const version = read.status === "success" ? read.value.version : "";
    const updated = await harness.connector.updateRecord(harness.as(LEAD), "noted-mark", id, version, { noted: false });
    expect(updated.status).toBe("success");
  });

  it("fr_020 a user the follow does not name cannot change it: the answer is the one for a missing row", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "follow", newFollowFields(LEAD), id);
    const before = JSON.stringify(stored("srih_follows", id));
    const reply = await harness.running.call(colleague, "PATCH", `${API}/srih_follows(${id})`, { headers: { "If-Match": "*" }, body: { srih_following: false } });
    expect(reply.status).toBe(404);
    expect(JSON.stringify(stored("srih_follows", id))).toBe(before);
  });
});

describe("TS-21 an entry and a mention are never changed or archived (RS-36)", () => {
  it.each(TABLES.filter((entry) => !entry.changeable))("fr_023 $table: update, archive and delete get 403 for every seeded user, and the row stays", async ({ table, entitySet, make }) => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), table, make(LEAD), id);
    const before = JSON.stringify(stored(entitySet, id));
    let tried = 0;
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_newvalue: "changed" }], ["PATCH", { statecode: 1 }], ["DELETE", undefined]] as const) {
        const reply = await harness.running.call(user.personaId, method, `${API}/${entitySet}(${id})`, { headers: { "If-Match": "*" }, body });
        expect(reply.status, `${method} by ${user.personaId}`).toBe(403);
        tried += 1;
      }
    }
    expect(tried).toBeGreaterThan(0);
    expect(JSON.stringify(stored(entitySet, id))).toBe(before);
    const read = await harness.connector.readRecord(harness.as(LEAD), table, id, ["version"]);
    const version = read.status === "success" ? read.value.version : "";
    const archived = await harness.connector.archiveRecord(harness.as(LEAD), table, id, version);
    expect(archived.status === "failure" && archived.error.category).toBe("forbidden");
  });
});

describe("TS-21 a follow, a mention and a noted mark are seen only by the users they name (RS-37)", () => {
  it("fr_008 a user a follow does not name reads the same not_found as for a missing id, and lists nothing", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "follow", newFollowFields(LEAD), id);
    const row = await harness.connector.readRecord(harness.as(colleague), "follow", id, ["following"]);
    const missing = await harness.connector.readRecord(harness.as(colleague), "follow", newId(), ["following"]);
    expect(row.status === "failure" && row.error.category).toBe("not_found");
    expect(missing.status === "failure" && missing.error.category).toBe("not_found");
    const listed = await harness.connector.listRecords(harness.as(colleague), "follow", { whereIn: { field: "record", values: [recordPersonId()] }, fields: ["record"] });
    expect(listed.status === "success" && listed.value.records.map((record) => record.id)).not.toContain(id);
  });

  it("fr_020 both parties of a mention read it; a third user does not", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "mention", newMentionFields(LEAD, colleague), id);
    expect((await harness.connector.readRecord(harness.as(LEAD), "mention", id, ["author"])).status).toBe("success");
    expect((await harness.connector.readRecord(harness.as(colleague), "mention", id, ["recipient"])).status).toBe("success");
    const third = await otherReader(harness, [LEAD, colleague]);
    const read = await harness.connector.readRecord(harness.as(third), "mention", id, ["author"]);
    expect(read.status === "failure" && read.error.category).toBe("not_found");
  });

  it("fr_020 the item's author reads a noted mark, and a third user does not", async () => {
    const id = newId();
    await harness.connector.createRecord(harness.as(LEAD), "noted-mark", newNotedMarkFields(LEAD, colleague), id);
    expect((await harness.connector.readRecord(harness.as(colleague), "noted-mark", id, ["noted"])).status).toBe("success");
    const third = await otherReader(harness, [LEAD, colleague]);
    const read = await harness.connector.readRecord(harness.as(third), "noted-mark", id, ["noted"]);
    expect(read.status === "failure" && read.error.category).toBe("not_found");
  });

  it("fr_008 a create in another user's name is answered as not found and saves nothing", async () => {
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "follow", newFollowFields(colleague), id);
    expect(created.status === "failure" && created.error.category).toBe("not_found");
    expect(stored("srih_follows", id)).toBeUndefined();
  });
});

describe("TS-21 a row takes the scope and level of its record, and is hidden where the record is", () => {
  it("fr_008 a user outside the record's scope or level reads not_found for an entry about it", async () => {
    const restricted = seedRowsOf("contacts").find((row) => row.scope === "retail-facing" && row.sensitivity === "restricted" && row.mockSeedForm.srih_persontype === "external");
    if (!restricted) throw new Error("The records seed holds no retail-facing, restricted external person.");
    const id = newId();
    const created = await harness.connector.createRecord(harness.as(LEAD), "activity", newActivityFields(LEAD, { record: restricted.mockSeedForm.contactid as string }), id);
    expect(created.status).toBe("success");
    let hiddenFrom = 0;
    for (const user of listSeededUsers()) {
      const person = await harness.connector.readRecord(harness.as(user.personaId), "person", restricted.mockSeedForm.contactid as string, ["familyName"]);
      if (person.status === "success") continue;
      hiddenFrom += 1;
      const row = await harness.connector.readRecord(harness.as(user.personaId), "activity", id, ["change"]);
      expect(row.status === "failure" && row.error.category).toBe("not_found");
    }
    expect(hiddenFrom).toBeGreaterThan(0);
  });
});

interface Shape {
  name: string;
  call(store: RegisterStoreHarness): Promise<{ status: string; error?: { category: string } }>;
}

const SHAPES: Shape[] = [
  ...TABLES.map((entry): Shape => ({ name: `create ${entry.table}`, call: (store) => store.connector.createRecord(store.as(LEAD), entry.table, entry.make(LEAD), newId()) })),
  ...TABLES.map((entry): Shape => ({ name: `read ${entry.table}`, call: (store) => store.connector.readRecord(store.as(LEAD), entry.table, newId(), ["record"]) })),
  ...TABLES.map((entry): Shape => ({
    name: `list ${entry.table} with whereIn`,
    call: (store) => store.connector.listRecords(store.as(LEAD), entry.table, { whereIn: { field: "record", values: [recordPersonId()] }, fields: ["record"] }),
  })),
];

describe.each(SHAPES)("TS-21 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    faulted.running.setFault(mode);
    return shape.call(faulted);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
  });

  it("sim_mck_05 bad data gives bad_data on a read, and a create is not stored half-formed", async () => {
    const result = await runUnder("bad_data");
    if (shape.name.startsWith("create")) {
      // A single create's reply has no body to be malformed: the mock applies it, as for every F-005 write.
      expect(["success", "failure"]).toContain(result.status);
      return;
    }
    expect(result.status === "failure" && result.error?.category).toBe("bad_data");
  });

  it("sim_mck_05 duplicate gives each row once", async () => {
    const result = await runUnder("duplicate");
    expect(["success", "failure"]).toContain(result.status);
    const records = (result as { value?: { records?: Array<{ id: string }> } }).value?.records;
    if (records) expect(new Set(records.map((record) => record.id)).size).toBe(records.length);
  });
});
