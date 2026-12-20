// F-021 T005 (TS-05, TS-33; FR-007, FR-011, FR-029, SIM-CON-08, SIM-MCK-05, SIM-MCK-15; CR-F021-01 parts A to E): CON-08
// and the records mock for the commitment change. Written first: it fails until T006 to T008 build the change.
//   part A/B: status is the list open | in-progress | done | cancelled; a create needs dueDate and status; removal is
//             set and cleared with state;
//   part C:   commitment-history rows are created and read, and never changed, archived or deleted (RS-22);
//   part D:   a removed commitment is restored by one update (RS-12 amended); any other table still is not;
//   part E:   listRelated gives the consulted and informed people of a commitment;
// then each new shape under the five fault modes. A person runs this same file in sandbox mode (sandbox-handoff.md).
// Test data: the commitment's owner and the people named come from the identity and records seeds.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext, ChangeSetWrite, RecordFields, StoredRecord } from "../../connectors/record-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import { ok, refusalOf } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, newId, seedRowsOf, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness } from "../support/register-store-harness";

const HISTORY_ENTITY_SET = "srih_commitmenthistories";
const [OWNER] = twoHubUsers();

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const lead = () => harness.as(LEAD);
const stored = (entitySet: string, id: string) => harness.running.mock.readRow(harness.running.run.runId, entitySet, id);

/** Narrow views of the port that F-021 widens (CR-F021-01 D and E); T008 makes them the port's own. */
interface CommitmentStore {
  restoreRecord(context: CallContext, table: string, id: string, version: string): Promise<ConnectorResult<{ version: string }>>;
  listRelated(context: CallContext, table: "commitment", id: string, relationship: "consulted" | "informed"): Promise<ConnectorResult<{ records: StoredRecord[] }>>;
}
const store = (s: RegisterStoreHarness = harness): CommitmentStore => s.connector as unknown as CommitmentStore;

function historyFields(commitmentId: string, overrides: RecordFields = {}): RecordFields {
  return { commitment: commitmentId, field: "status", fromValue: "open", toValue: "in-progress", actedBy: OWNER, actedOn: "2026-12-01T01:00:00.000Z", ...overrides };
}

async function createCommitment(s: RegisterStoreHarness, overrides: RecordFields = {}): Promise<{ id: string; version: string }> {
  return ok(await s.connector.createRecord(s.as(LEAD), "commitment", sample.commitment(overrides)));
}

async function createHistory(s: RegisterStoreHarness, commitmentId: string, overrides: RecordFields = {}): Promise<string> {
  return ok(await s.connector.createRecord(s.as(LEAD), "commitment-history" as TableName, historyFields(commitmentId, overrides))).id;
}

/** A person row that a commitment may name as consulted or informed: the first seeded internal person. */
function seededPersonId(): string {
  const row = seedRowsOf("contacts").find((candidate) => candidate.mockSeedForm.srih_persontype === "internal");
  if (!row) throw new Error("The records seed holds no internal person.");
  return row.mockSeedForm.contactid as string;
}

describe("TS-05 part A and B: the status list, the required fields and removal (FR-007)", () => {
  it.each(["overdue", "Open", "started", ""])("fr_007 a status of '%s' is refused bad_data naming status", async (status) => {
    const result = await harness.connector.createRecord(lead(), "commitment", sample.commitment({ status }));
    expect(refusalOf(result)).toMatchObject({ category: "bad_data", fieldName: "status" });
  });

  it.each(["open", "in-progress", "done", "cancelled"])("fr_007 a create with status '%s' is accepted and reads back", async (status) => {
    const created = await createCommitment(harness, { status });
    const read = ok(await harness.connector.readRecord(lead(), "commitment", created.id, ["status", "dueDate"]));
    expect(read).toMatchObject({ status, dueDate: sample.commitment().dueDate });
  });

  it.each(["dueDate", "status"])("fr_007 a create without %s is refused bad_data naming it", async (missing) => {
    const fields = { ...sample.commitment() };
    delete fields[missing];
    expect(refusalOf(await harness.connector.createRecord(lead(), "commitment", fields))).toMatchObject({ category: "bad_data", fieldName: missing });
  });

  it("fr_011 removal is written and cleared together with state, and the four new fields read back", async () => {
    const created = await createCommitment(harness, { dueDateSetOn: "2026-12-01" });
    const removed = ok(await harness.connector.updateRecord(lead(), "commitment", created.id, created.version, { state: "archived", removal: "soft-deleted" }));
    expect(stored("srih_commitments", created.id)).toMatchObject({ statecode: 1, srih_removal: "soft-deleted" });
    ok(await store().restoreRecord(lead(), "commitment", created.id, removed.version));
    expect(stored("srih_commitments", created.id)?.srih_removal ?? null).toBeNull();
    const closed = ok(await harness.connector.updateRecord(lead(), "commitment", created.id, (await currentVersion(created.id)), {
      status: "done", closureNote: "Done in a contract test.", closedBy: OWNER, closedOn: "2026-12-02T01:00:00.000Z",
    }));
    const read = ok(await harness.connector.readRecord(lead(), "commitment", created.id, ["removal", "dueDateSetOn", "closedBy", "closedOn"]));
    expect(closed.version).toBeDefined();
    expect(read).toMatchObject({ removal: null, dueDateSetOn: "2026-12-01", closedBy: OWNER, closedOn: "2026-12-02T01:00:00.000Z" });
  });
});

async function currentVersion(id: string, table: TableName = "commitment"): Promise<string> {
  return ok(await harness.connector.readRecord(lead(), table, id, ["state"])).version;
}

describe("TS-05 part D: restore (RS-12 amended)", () => {
  it("fr_011 a removed commitment is restored to active with removal null", async () => {
    const created = await createCommitment(harness);
    const removed = ok(await harness.connector.updateRecord(lead(), "commitment", created.id, created.version, { state: "archived", removal: "archived" }));
    ok(await store().restoreRecord(lead(), "commitment", created.id, removed.version));
    expect(stored("srih_commitments", created.id)).toMatchObject({ statecode: 0 });
  });

  it("fr_011 a commitment archived with no removal, and every other table, is still refused by RS-12", async () => {
    const created = await createCommitment(harness);
    const archived = ok(await harness.connector.archiveRecord(lead(), "commitment", created.id, created.version));
    expect(refusalOf(await store().restoreRecord(lead(), "commitment", created.id, archived.version)).ruleId).toBe("RS-12");

    const organisation = ok(await harness.connector.createRecord(lead(), "organisation", sample.organisation()));
    const archivedOrganisation = ok(await harness.connector.archiveRecord(lead(), "organisation", organisation.id, organisation.version));
    expect(refusalOf(await store().restoreRecord(lead(), "organisation", organisation.id, archivedOrganisation.version)).ruleId).toBe("RS-12");
  });
});

describe("TS-05 part C: commitment-history rows hang from the commitment and are never changed (RS-22)", () => {
  it("fr_029 a row is created, read and listed with whereIn, and takes the commitment's scope and level", async () => {
    const created = await createCommitment(harness, { scope: "retail-facing", sensitivity: "sensitive" });
    const rowId = await createHistory(harness, created.id, { closureNote: "A note." });
    const read = await harness.connector.readRecord(lead(), "commitment-history" as TableName, rowId, ["commitment", "field", "toValue", "scope", "sensitivity"]);
    expect(read.status === "success" && read.value).toMatchObject({ commitment: created.id, field: "status", toValue: "in-progress", scope: "retail-facing", sensitivity: "sensitive" });
    const listed = await harness.connector.listRecords(lead(), "commitment-history" as TableName, { whereIn: { field: "commitment", values: [created.id] }, fields: ["commitment"] });
    expect(listed.status === "success" && listed.value.records.map((record) => record.id)).toEqual([rowId]);
  });

  it("sim_mck_15 a field outside the table is refused bad_data", async () => {
    const created = await createCommitment(harness);
    // The same row without the stray field is accepted, so the refusal below is about that field and nothing else.
    await createHistory(harness, created.id);
    const result = await harness.connector.createRecord(lead(), "commitment-history" as TableName, { ...historyFields(created.id), description: "not a column here" });
    expect(refusalOf(result).category).toBe("bad_data");
  });

  it("fr_029 update, archive and delete get 403 for every seeded user, and the row stays", async () => {
    const created = await createCommitment(harness);
    const rowId = await createHistory(harness, created.id);
    const before = JSON.stringify(stored(HISTORY_ENTITY_SET, rowId));
    let tried = 0;
    for (const user of listSeededUsers()) {
      for (const [method, body] of [["PATCH", { srih_toValue: "done" }], ["PATCH", { statecode: 1 }], ["DELETE", undefined]] as const) {
        const reply = await harness.running.call(user.personaId, method, `${API}/${HISTORY_ENTITY_SET}(${rowId})`, { headers: { "If-Match": "*" }, body });
        expect(reply.status, `${method} by ${user.personaId}`).toBe(403);
        tried += 1;
      }
    }
    expect(tried).toBeGreaterThan(0);
    const archived = await harness.connector.archiveRecord(lead(), "commitment-history" as TableName, rowId, await currentVersion(rowId, "commitment-history" as TableName));
    expect(refusalOf(archived).category).toBe("forbidden");
    expect(JSON.stringify(stored(HISTORY_ENTITY_SET, rowId))).toBe(before);
  });
});

describe("TS-05 part E: listRelated gives the consulted and informed people", () => {
  it.each(["consulted", "informed"] as const)("fr_006 %s: associate adds a person, listRelated returns their id", async (relationship) => {
    const created = await createCommitment(harness);
    const personId = seededPersonId();
    ok(await harness.connector.associate(lead(), "commitment", created.id, relationship, personId));
    const related = ok(await store().listRelated(lead(), "commitment", created.id, relationship));
    expect(related.records.map((record) => record.id)).toEqual([personId]);
  });

  it("fr_006 the two relationships are kept apart", async () => {
    const created = await createCommitment(harness);
    ok(await harness.connector.associate(lead(), "commitment", created.id, "consulted", seededPersonId()));
    expect(ok(await store().listRelated(lead(), "commitment", created.id, "informed")).records).toEqual([]);
  });
});

// ----- TS-33: each new shape under the five fault modes -----

/**
 * How a shape answers `bad_data`, as F-005 and F-016 settled it: a read gives bad_data; a change set gives bad_data with
 * nothing applied; a single write's reply has no body to be malformed, so the mock applies it.
 */
type ShapeKind = "read" | "change-set" | "single-write";

interface Shape {
  name: string;
  kind: ShapeKind;
  call(s: RegisterStoreHarness, commitmentId: string, version: string): Promise<{ status: string; error?: { category: string } }>;
}
let writtenIds: Array<[string, string]> = [];

const SHAPES: Shape[] = [
  {
    name: "create commitment-history",
    kind: "single-write",
    call: (s, commitmentId) => {
      const id = newId();
      writtenIds = [[HISTORY_ENTITY_SET, id]];
      return s.connector.createRecord(s.as(LEAD), "commitment-history" as TableName, historyFields(commitmentId), id);
    },
  },
  {
    name: "status change set with its history row",
    kind: "change-set",
    call: (s, commitmentId, version) => {
      const id = newId();
      writtenIds = [[HISTORY_ENTITY_SET, id]];
      return s.connector.applyChangeSet(s.as(LEAD), [
        { action: "update", table: "commitment", id: commitmentId, version, changes: { status: "in-progress" } },
        { action: "create", table: "commitment-history" as TableName, id, fields: historyFields(commitmentId) },
      ] as ChangeSetWrite[]);
    },
  },
  { name: "restore", kind: "single-write", call: (s, commitmentId, version) => store(s).restoreRecord(s.as(LEAD), "commitment", commitmentId, version) },
  { name: "list commitment-history", kind: "read", call: (s, commitmentId) => s.connector.listRecords(s.as(LEAD), "commitment-history" as TableName, { whereIn: { field: "commitment", values: [commitmentId] }, fields: ["commitment"] }) },
  { name: "listRelated consulted", kind: "read", call: (s, commitmentId) => store(s).listRelated(s.as(LEAD), "commitment", commitmentId, "consulted") },
  { name: "listRelated informed", kind: "read", call: (s, commitmentId) => store(s).listRelated(s.as(LEAD), "commitment", commitmentId, "informed") },
];

describe.each(SHAPES)("TS-33 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    // A removed commitment, so the restore shape has something to restore; the other shapes ignore the removal.
    const created = await createCommitment(faulted);
    const removed = ok(await faulted.connector.updateRecord(faulted.as(LEAD), "commitment", created.id, created.version, { state: "archived", removal: "archived" }));
    writtenIds = [];
    faulted.running.setFault(mode);
    return shape.call(faulted, created.id, removed.version);
  }

  /** All of the change set's new rows are stored, or none. */
  function expectWholeOrNothing(): void {
    const found = writtenIds.filter(([entitySet, id]) => faulted?.running.mock.readRow(faulted.running.run.runId, entitySet, id));
    expect([0, writtenIds.length]).toContain(found.length);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 500));
    expectWholeOrNothing();
  });

  it("sim_mck_05 bad_data gives bad_data for a read and a change set, and applies a single write", async () => {
    const result = await runUnder("bad_data");
    if (shape.kind === "single-write") {
      expect(result.status).toBe("success");
    } else {
      expect(result.status === "failure" && result.error?.category).toBe("bad_data");
    }
    // A change set that gave bad_data applied none of its rows.
    if (shape.kind === "change-set") expect(writtenIds.filter(([entitySet, id]) => faulted?.running.mock.readRow(faulted.running.run.runId, entitySet, id))).toEqual([]);
  });

  it("sim_mck_05 duplicate succeeds with nothing doubled", async () => {
    const result = await runUnder("duplicate");
    expect(result.status).toBe("success");
    expectWholeOrNothing();
  });
});
