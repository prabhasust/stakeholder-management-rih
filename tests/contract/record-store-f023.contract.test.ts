// F-023 T006 (TS-05, TS-16, TS-17, TS-32; FR-003, FR-025, SIM-CON-08, SIM-MCK-05, SIM-MCK-15; CR-F023-01): CON-08 and
// the records mock for the risk change. The store works out the rating (RS-20); the escalation history, escalation
// event and risk relation tables hang from the risk and take its scope and level; history and events are never changed
// (RS-21); the escalation change sets are all or nothing; and each shape behaves under the five fault modes.
// A person runs this same file in sandbox mode (sandbox-handoff.md).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ChangeSetWrite, RecordFields } from "../../connectors/record-store/port";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import { LEAD, newId, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import {
  clearWrites, escalateWrites, eventFields, historyFields, newRiskFields, relationFields,
} from "../support/risk-store";

const CHILD_TABLES: ReadonlyArray<{ table: TableName; entitySet: string; fields: (riskId: string) => RecordFields }> = [
  { table: "risk-escalation", entitySet: "srih_riskescalations", fields: (riskId) => historyFields(riskId, "set") },
  { table: "escalation-event", entitySet: "srih_escalationevents", fields: eventFields },
  { table: "risk-relation", entitySet: "srih_riskrelations", fields: (riskId) => relationFields(riskId) },
];

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const stored = (entitySet: string, id: string) => harness.running.mock.readRow(harness.running.run.runId, entitySet, id);

async function create(store: RegisterStoreHarness, table: TableName, fields: RecordFields): Promise<string> {
  const created = await store.connector.createRecord(store.as(LEAD), table, fields);
  if (created.status !== "success") throw new Error(`could not create ${table}: ${created.error.category} ${JSON.stringify(created.error)}`);
  return created.value.id;
}

async function versionOf(store: RegisterStoreHarness, table: TableName, id: string): Promise<string> {
  const read = await store.connector.readRecord(store.as(LEAD), table, id, ["state"]);
  if (read.status !== "success") throw new Error(`could not read ${table} ${id}`);
  return read.value.version;
}

async function ratingOf(id: string): Promise<unknown> {
  const read = await harness.connector.readRecord(harness.as(LEAD), "risk", id, ["rating"]);
  return read.status === "success" ? read.value.rating : read.error.category;
}

describe("TS-05 the store works out the rating (RS-20)", () => {
  it("fr_003 returns likelihood x consequence after create and after each change of either", async () => {
    const id = await create(harness, "risk", newRiskFields({ likelihood: 4, consequence: 5 }));
    expect(await ratingOf(id)).toBe(20);
    await harness.connector.updateRecord(harness.as(LEAD), "risk", id, await versionOf(harness, "risk", id), { likelihood: 2 });
    expect(await ratingOf(id)).toBe(10);
    await harness.connector.updateRecord(harness.as(LEAD), "risk", id, await versionOf(harness, "risk", id), { consequence: 3 });
    expect(await ratingOf(id)).toBe(6);
  });

  it("fr_003 refuses a written srih_rating (RS-08)", async () => {
    const id = newId();
    const reply = await harness.running.call(LEAD, "PATCH", `${API}/srih_risks(${id})`, {
      headers: { "If-None-Match": "*" },
      body: { srih_title: "Typed rating", srih_scope: "network", srih_sensitivity: "general", srih_rating: 25, "srih_responsibleperson@odata.bind": `/systemusers(${id})` },
    });
    expect(reply.status).toBe(400);
    expect(JSON.stringify(reply.body)).toMatch(/RS-0[68]/);
    expect(stored("srih_risks", id)).toBeUndefined();
  });
});

describe("TS-32 the three new tables hang from the risk", () => {
  it.each(CHILD_TABLES)("fr_025 $table is created, read and listed with whereIn, and takes the risk's scope and level", async ({ table, entitySet, fields }) => {
    const riskId = await create(harness, "risk", newRiskFields({ scope: "retail-facing", sensitivity: "sensitive" }));
    const rowId = await create(harness, table, fields(riskId));

    const read = await harness.connector.readRecord(harness.as(LEAD), table, rowId, ["risk", "scope", "sensitivity"]);
    expect(read.status === "success" && read.value).toMatchObject({ risk: riskId, scope: "retail-facing", sensitivity: "sensitive" });
    const listed = await harness.connector.listRecords(harness.as(LEAD), table, { whereIn: { field: "risk", values: [riskId] }, fields: ["risk"] });
    expect(listed.status === "success" && listed.value.records.map((record) => record.id)).toEqual([rowId]);
    expect(stored(entitySet, rowId)?._ownerid_value).toBeDefined();
  });

  it.each(CHILD_TABLES)("fr_025 $table is hidden from a user who cannot see its risk", async ({ table, fields }) => {
    const riskId = await create(harness, "risk", newRiskFields({ scope: "retail-facing", sensitivity: "restricted" }));
    const rowId = await create(harness, table, fields(riskId));
    let hiddenFrom = 0;
    for (const user of listSeededUsers()) {
      const risk = await harness.connector.readRecord(harness.as(user.personaId), "risk", riskId, ["title"]);
      if (risk.status === "success") continue;
      hiddenFrom += 1;
      const row = await harness.connector.readRecord(harness.as(user.personaId), table, rowId, ["risk"]);
      expect(row.status === "failure" && row.error.category).toBe("not_found");
    }
    expect(hiddenFrom).toBeGreaterThan(0);
  });

  it.each(CHILD_TABLES)("sim_mck_15 $table accepts no field outside the table", async ({ table, fields }) => {
    const riskId = await create(harness, "risk", newRiskFields());
    const result = await harness.connector.createRecord(harness.as(LEAD), table, { ...fields(riskId), description: "not a column here" });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
  });
});

describe("TS-17 history and event rows are never changed (RS-21)", () => {
  it.each(CHILD_TABLES.slice(0, 2))("fr_025 update, archive and delete of $table get 403 for every seeded user, and the row stays", async ({ entitySet, table, fields }) => {
    const riskId = await create(harness, "risk", newRiskFields());
    const rowId = await create(harness, table, fields(riskId));
    const before = JSON.stringify(stored(entitySet, rowId));
    let tried = 0;
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_level: "board" }], ["PATCH", { statecode: 1 }], ["DELETE", undefined]] as const) {
        const reply = await harness.running.call(user.personaId, method, `${API}/${entitySet}(${rowId})`, { headers: { "If-Match": "*" }, body });
        expect(reply.status, `${method} by ${user.personaId}`).toBe(403);
        tried += 1;
      }
    }
    expect(tried).toBeGreaterThan(0);
    const archived = await harness.connector.archiveRecord(harness.as(LEAD), table, rowId, await versionOf(harness, table, rowId));
    expect(archived.status === "failure" && archived.error.category).toBe("forbidden");
    expect(JSON.stringify(stored(entitySet, rowId))).toBe(before);
  });
});

describe("TS-16 the escalation change sets are all or nothing", () => {
  it("fr_025 applies the risk change, history row and event together, and the clear likewise", async () => {
    const riskId = await create(harness, "risk", newRiskFields());
    const historyId = newId();
    const eventId = newId();
    const set = await harness.connector.applyChangeSet(harness.as(LEAD), escalateWrites(riskId, await versionOf(harness, "risk", riskId), historyId, eventId));
    expect(set.status).toBe("success");
    expect(stored("srih_risks", riskId)).toMatchObject({ srih_escalated: true, srih_escalatedto: "elt" });
    expect(stored("srih_escalationevents", eventId)).toBeDefined();

    const cleared = await harness.connector.applyChangeSet(harness.as(LEAD), clearWrites(riskId, await versionOf(harness, "risk", riskId)));
    expect(cleared.status).toBe("success");
    const risk = stored("srih_risks", riskId);
    expect(risk?.srih_escalated).toBe(false);
    expect(risk?.srih_escalatedto ?? null).toBeNull();
    expect(risk?._srih_escalatedby_value ?? null).toBeNull();
    expect(risk?.srih_escalatedon ?? null).toBeNull();
  });

  it.each([1, 2])("fr_025 a refused write at position %i leaves nothing applied", async (refusedAt) => {
    const riskId = await create(harness, "risk", newRiskFields());
    const writes = escalateWrites(riskId, await versionOf(harness, "risk", riskId));
    // A parent that does not exist is refused by RS-02.
    const write = writes[refusedAt] as Extract<ChangeSetWrite, { action: "create" }>;
    writes[refusedAt] = { ...write, fields: { ...write.fields, risk: newId() } };
    const result = await harness.connector.applyChangeSet(harness.as(LEAD), writes);
    expect(result.status).toBe("failure");
    expect(stored("srih_risks", riskId)?.srih_escalated ?? false).toBe(false);
    expect(stored("srih_riskescalations", writes[1].id)).toBeUndefined();
    expect(stored("srih_escalationevents", writes[2].id)).toBeUndefined();
  });
});

interface Shape {
  name: string;
  call(store: RegisterStoreHarness, riskId: string, version: string): Promise<{ status: string; error?: { category: string } }>;
}
let writtenIds: Array<[string, string]> = [];

const SHAPES: Shape[] = [
  {
    name: "escalate change set",
    call: (store, riskId, version) => {
      const writes = escalateWrites(riskId, version);
      writtenIds = [["srih_riskescalations", writes[1].id], ["srih_escalationevents", writes[2].id]];
      return store.connector.applyChangeSet(store.as(LEAD), writes);
    },
  },
  {
    name: "clear change set",
    call: (store, riskId, version) => {
      const writes = clearWrites(riskId, version);
      writtenIds = [["srih_riskescalations", writes[1].id]];
      return store.connector.applyChangeSet(store.as(LEAD), writes);
    },
  },
  ...CHILD_TABLES.map(({ table }) => ({
    name: `list ${table}`,
    call: (store: RegisterStoreHarness, riskId: string) => store.connector.listRecords(store.as(LEAD), table, { whereIn: { field: "risk", values: [riskId] }, fields: ["risk"] }),
  })),
];

describe.each(SHAPES)("TS-32 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    const riskId = await create(faulted, "risk", newRiskFields());
    const version = await versionOf(faulted, "risk", riskId);
    writtenIds = [];
    faulted.running.setFault(mode);
    return shape.call(faulted, riskId, version);
  }

  /** All of the change set's new rows are stored, or none. */
  function expectWholeOrNothing(): void {
    const found = writtenIds.filter(([entitySet, id]) => faulted?.running.mock.readRow(faulted.running.run.runId, entitySet, id));
    expect([0, writtenIds.length]).toContain(found.length);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"], ["bad_data", "bad_data"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 500));
    expectWholeOrNothing();
  });

  it("sim_mck_05 duplicate succeeds with nothing doubled", async () => {
    const result = await runUnder("duplicate");
    expect(result.status).toBe("success");
    expectWholeOrNothing();
  });
});
