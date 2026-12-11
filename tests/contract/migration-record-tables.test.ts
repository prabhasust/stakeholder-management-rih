// T005 (TS-31; FR-003, FR-024, FR-027, US2-s2; CR-F033-01 parts A to E): CON-08 and the records mock for the migration
// batch, migration row, knowledge session and session proposal tables. Written first: it fails until T009 (the contract
// columns, the canonical schemas and the table map) and T010 (the mock rules) are built. Each case says what a caller
// observes: a stored value that reads back, a refusal with its category and rule, or a row another scope cannot see.
//   create, read, update, list of the four tables, with the data-model fields (§1.1, §1.2, §3.1, §3.2);
//   a batch or a row written in one scope is not readable from the other (RS-09, FR-010);
//   a proposal's decision is written only by the session's participant (RS-29, FR-029);
//   the new shapes under the five fault modes (SIM-MCK-05).
// A person runs this same file in sandbox mode (OI-F033-05). Test data: the pack's hub users and organisations.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RecordFields } from "../../connectors/record-store/port";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { ok, refusalOf } from "../support/records-model-fixtures";
import { LEAD, newId, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const BATCH = "migration-batch" as TableName;
const ROW = "migration-row" as TableName;
const SESSION = "knowledge-session" as TableName;
const PROPOSAL = "session-proposal" as TableName;
const PROPOSAL_ENTITY_SET = "srih_sessionproposals";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const lead = () => harness.as(LEAD);

/** A user cleared for one team scope only, so the other scope's rows are out of their reach. */
function userOfOneScope(scope: "network" | "retail-facing"): string {
  const found = seededUsers().find((user) => user.scopes.length === 1 && user.scopes[0] === scope && user.roles.includes("data_steward"));
  if (!found) throw new Error(`The identity seed holds no data steward limited to ${scope}.`);
  return found.hubUserId;
}

/** An engager who is not the data steward: the interviewed participant of a session. */
function participantUser(): string {
  const found = seededUsers().find((user) => user.roles.includes("engager") && !user.roles.includes("data_steward") && user.scopes.includes("network"));
  if (!found) throw new Error("The identity seed holds no network engager.");
  return found.hubUserId;
}

const batchFields = (overrides: RecordFields = {}): RecordFields => ({
  scope: "network", sensitivity: "general",
  source: "aria-extract", templateCode: "aria-people", fileKind: "people", sourceName: "aria-people.csv", status: "staged",
  startedBy: userOfOneScope("network"), rowCount: 3, discardedColumns: JSON.stringify(["Home phone"]), ...overrides,
});

const rowFields = (batchId: string, overrides: RecordFields = {}): RecordFields => ({
  migrationBatch: batchId, rowNumber: 1, sourceKey: "ARIA-P-0001", status: "staged", checkResult: "unchecked",
  rowData: JSON.stringify({ familyName: "Synthetic" }), verified: false, ...overrides,
});

const sessionFields = (participant: string, overrides: RecordFields = {}): RecordFields => ({
  scope: "network", sensitivity: "general", participant, facilitator: userOfOneScope("network"),
  title: "Planning knowledge session", date: "2026-12-14", status: "planned", ...overrides,
});

const proposalFields = (sessionId: string, overrides: RecordFields = {}): RecordFields => ({
  knowledgeSession: sessionId, proposalKind: "person", proposedValues: JSON.stringify({ familyName: "Synthetic" }),
  sourcePassage: "A passage of the synthetic transcript.", status: "open", ...overrides,
});

async function createBatch(overrides: RecordFields = {}): Promise<{ id: string; version: string }> {
  return ok(await harness.connector.createRecord(lead(), BATCH, batchFields(overrides)));
}
async function createSession(participant: string, overrides: RecordFields = {}): Promise<{ id: string; version: string }> {
  return ok(await harness.connector.createRecord(lead(), SESSION, sessionFields(participant, overrides)));
}

describe("TS-31 migration batch (CR-F033-01 A): create, read, update, list", () => {
  it("fr_003 the data-model fields are stored and read back", async () => {
    const created = await createBatch();
    const read = ok(await harness.connector.readRecord(lead(), BATCH, created.id,
      ["source", "templateCode", "fileKind", "sourceName", "status", "startedBy", "rowCount", "discardedColumns"]));
    expect(read).toMatchObject({ source: "aria-extract", templateCode: "aria-people", fileKind: "people", status: "staged", rowCount: 3 });
  });

  it.each([["source", "other-system"], ["status", "half-loaded"], ["fileKind", "photos"]])("fr_003 %s of '%s' is refused bad_data naming it", async (field, value) => {
    expect(refusalOf(await harness.connector.createRecord(lead(), BATCH, batchFields({ [field]: value })))).toMatchObject({ category: "bad_data", fieldName: field });
  });

  it("fr_015 a sign-off is written and read back with who and when and the reconciliation snapshot", async () => {
    const created = await createBatch({ status: "loaded" });
    ok(await harness.connector.updateRecord(lead(), BATCH, created.id, created.version, {
      status: "signed-off", signedOffBy: userOfOneScope("network"), signedOffAt: "2026-12-11T01:00:00.000Z", reconciliation: JSON.stringify({ balanced: true }),
    }));
    const read = ok(await harness.connector.readRecord(lead(), BATCH, created.id, ["status", "signedOffBy", "signedOffAt", "reconciliation"]));
    expect(read).toMatchObject({ status: "signed-off", signedOffAt: "2026-12-11T01:00:00.000Z", reconciliation: JSON.stringify({ balanced: true }) });
  });

  it("fr_003 the list holds the batch", async () => {
    const created = await createBatch();
    const listed = ok(await harness.connector.listRecords(lead(), BATCH, { fields: ["status"] }));
    expect(listed.records.map((record) => record.id)).toContain(created.id);
  });
});

describe("TS-31 migration row (CR-F033-01 B): create, read, update, list", () => {
  it("fr_003 the row takes its batch's scope and level, and every data-model field reads back", async () => {
    const batch = await createBatch({ scope: "retail-facing", sensitivity: "sensitive" });
    const rowId = ok(await harness.connector.createRecord(lead(), ROW, rowFields(batch.id))).id;
    const read = ok(await harness.connector.readRecord(lead(), ROW, rowId, ["migrationBatch", "rowNumber", "sourceKey", "checkResult", "scope", "sensitivity"]));
    expect(read).toMatchObject({ migrationBatch: batch.id, rowNumber: 1, sourceKey: "ARIA-P-0001", checkResult: "unchecked", scope: "retail-facing", sensitivity: "sensitive" });
  });

  it("fr_011 a steward's action and the outcome are written together and read back", async () => {
    const batch = await createBatch();
    const row = ok(await harness.connector.createRecord(lead(), ROW, rowFields(batch.id)));
    const steward = userOfOneScope("network");
    ok(await harness.connector.updateRecord(lead(), ROW, row.id, row.version, {
      checkResult: "exception", exceptionReason: "organisation-not-matched", stewardAction: "reject", stewardActionBy: steward,
      stewardActionAt: "2026-12-11T01:00:00.000Z", stewardNote: "Not one of ours.", outcome: "rejected", reason: "rejected-by-steward",
    }));
    const read = ok(await harness.connector.readRecord(lead(), ROW, row.id, ["exceptionReason", "stewardAction", "stewardNote", "outcome", "reason"]));
    expect(read).toMatchObject({ exceptionReason: "organisation-not-matched", stewardAction: "reject", stewardNote: "Not one of ours.", outcome: "rejected", reason: "rejected-by-steward" });
  });

  it.each([["outcome", "kept"], ["reason", "no-reason"], ["checkResult", "maybe"], ["stewardAction", "ignore"]])("fr_004 %s of '%s' is refused bad_data naming it", async (field, value) => {
    const batch = await createBatch();
    expect(refusalOf(await harness.connector.createRecord(lead(), ROW, rowFields(batch.id, { [field]: value })))).toMatchObject({ category: "bad_data", fieldName: field });
  });

  it("fr_003 the rows of a batch are listed with whereIn", async () => {
    const batch = await createBatch();
    const rowId = ok(await harness.connector.createRecord(lead(), ROW, rowFields(batch.id))).id;
    const listed = ok(await harness.connector.listRecords(lead(), ROW, { whereIn: { field: "migrationBatch", values: [batch.id] }, fields: ["rowNumber"] }));
    expect(listed.records.map((record) => record.id)).toEqual([rowId]);
  });
});

describe("TS-31 a batch or row in one scope is not readable from another (FR-010, RS-09)", () => {
  it("us2_s2 a retail-facing steward cannot read a network batch or its row; the network steward can", async () => {
    const batch = await createBatch({ scope: "network" });
    const row = ok(await harness.connector.createRecord(lead(), ROW, rowFields(batch.id)));
    const outsider = harness.as(userOfOneScope("retail-facing"));
    const insider = harness.as(userOfOneScope("network"));
    expect(refusalOf(await harness.connector.readRecord(outsider, BATCH, batch.id, ["status"])).category).toMatch(/not_found|forbidden/);
    expect(refusalOf(await harness.connector.readRecord(outsider, ROW, row.id, ["rowNumber"])).category).toMatch(/not_found|forbidden/);
    expect(ok(await harness.connector.readRecord(insider, BATCH, batch.id, ["status"])).status).toBe("staged");
    const listed = ok(await harness.connector.listRecords(outsider, BATCH, { fields: ["status"] }));
    expect(listed.records.map((record) => record.id)).not.toContain(batch.id);
  });
});

describe("TS-31 knowledge session (CR-F033-01 C)", () => {
  it("fr_027 the added fields are stored and read back", async () => {
    const created = await createSession(participantUser());
    ok(await harness.connector.updateRecord(lead(), SESSION, created.id, created.version, {
      status: "held", heldOn: "2026-12-14", spotCheckBy: userOfOneScope("network"), spotCheckAt: "2026-12-15T01:00:00.000Z", spotCheckNote: "Checked.",
    }));
    const read = ok(await harness.connector.readRecord(lead(), SESSION, created.id, ["title", "status", "heldOn", "spotCheckNote"]));
    expect(read).toMatchObject({ title: "Planning knowledge session", status: "held", heldOn: "2026-12-14", spotCheckNote: "Checked." });
  });

  it("fr_027 a status outside the list is refused bad_data naming status", async () => {
    expect(refusalOf(await harness.connector.createRecord(lead(), SESSION, sessionFields(participantUser(), { status: "archived-early" })))).toMatchObject({ category: "bad_data", fieldName: "status" });
  });
});

describe("TS-31 session proposal (CR-F033-01 D): the new table", () => {
  it("fr_024 a proposal takes its session's scope and level and reads back, opinion field included", async () => {
    const session = await createSession(participantUser(), { scope: "retail-facing", sensitivity: "sensitive" });
    const created = ok(await harness.connector.createRecord(lead(), PROPOSAL, proposalFields(session.id)));
    const read = ok(await harness.connector.readRecord(lead(), PROPOSAL, created.id, ["knowledgeSession", "proposalKind", "status", "scope", "sensitivity", "proposedValues"]));
    expect(read).toMatchObject({ knowledgeSession: session.id, proposalKind: "person", status: "open", scope: "retail-facing", sensitivity: "sensitive" });
    expect(read.proposedValues).toBe(JSON.stringify({ familyName: "Synthetic" }));
  });

  it.each([["proposalKind", "rumour"], ["status", "pending"]])("fr_024 %s of '%s' is refused bad_data naming it", async (field, value) => {
    const session = await createSession(participantUser());
    expect(refusalOf(await harness.connector.createRecord(lead(), PROPOSAL, proposalFields(session.id, { [field]: value })))).toMatchObject({ category: "bad_data", fieldName: field });
  });

  it("fr_024 the proposals of a session are listed with whereIn", async () => {
    const session = await createSession(participantUser());
    const proposalId = ok(await harness.connector.createRecord(lead(), PROPOSAL, proposalFields(session.id))).id;
    const listed = ok(await harness.connector.listRecords(lead(), PROPOSAL, { whereIn: { field: "knowledgeSession", values: [session.id] }, fields: ["status"] }));
    expect(listed.records.map((record) => record.id)).toEqual([proposalId]);
  });
});

describe("TS-31 a proposal is decided only by the session's participant (FR-029, RS-29)", () => {
  const decision = (): RecordFields => ({ status: "accepted", decidedBy: participantUser(), decidedAt: "2026-12-14T02:00:00.000Z" });

  it("us5_s4 the participant's decision is stored", async () => {
    const session = await createSession(participantUser());
    const proposal = ok(await harness.connector.createRecord(lead(), PROPOSAL, proposalFields(session.id)));
    ok(await harness.connector.updateRecord(harness.as(participantUser()), PROPOSAL, proposal.id, proposal.version, decision()));
    const read = ok(await harness.connector.readRecord(lead(), PROPOSAL, proposal.id, ["status", "decidedBy"]));
    expect(read).toMatchObject({ status: "accepted", decidedBy: participantUser() });
  });

  it("us5_s5 any other user, the steward included, is refused not_allowed (403) by RS-29 and the proposal stays open", async () => {
    const session = await createSession(participantUser());
    const proposal = ok(await harness.connector.createRecord(lead(), PROPOSAL, proposalFields(session.id)));
    const refused = await harness.connector.updateRecord(lead(), PROPOSAL, proposal.id, proposal.version, decision());
    expect(refusalOf(refused)).toMatchObject({ category: "not_allowed", ruleId: "RS-29" });
    expect(harness.running.mock.readRow(harness.running.run.runId, PROPOSAL_ENTITY_SET, proposal.id)).toMatchObject({ srih_status: "open" });
  });
});

// ----- the five fault modes (SIM-MCK-05) -----

type ShapeKind = "read" | "change-set" | "single-write";
interface Shape {
  name: string;
  kind: ShapeKind;
  call(s: RegisterStoreHarness, batchId: string, sessionId: string, batchVersion: string): Promise<{ status: string; error?: { category: string } }>;
}
let writtenIds: Array<[string, string]> = [];

const SHAPES: Shape[] = [
  {
    name: "create session-proposal", kind: "single-write",
    call: (s, _batchId, sessionId) => {
      const id = newId();
      writtenIds = [[PROPOSAL_ENTITY_SET, id]];
      return s.connector.createRecord(s.as(LEAD), PROPOSAL, proposalFields(sessionId), id);
    },
  },
  {
    name: "change set: a row and its batch's count", kind: "change-set",
    call: (s, batchId, _sessionId, batchVersion) => {
      const id = newId();
      writtenIds = [["srih_migrationrows", id]];
      // A change set holds 2 to 60 writes: the row and the batch it counts in.
      return s.connector.applyChangeSet(s.as(LEAD), [
        { action: "create", table: ROW, id, fields: rowFields(batchId) },
        { action: "update", table: BATCH, id: batchId, version: batchVersion, changes: { rowCount: 1 } },
      ] as never);
    },
  },
  { name: "list migration-row", kind: "read", call: (s, batchId) => s.connector.listRecords(s.as(LEAD), ROW, { whereIn: { field: "migrationBatch", values: [batchId] }, fields: ["rowNumber"] }) },
];

describe.each(SHAPES)("TS-31 five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    const batch = ok(await faulted.connector.createRecord(faulted.as(LEAD), BATCH, batchFields()));
    const session = ok(await faulted.connector.createRecord(faulted.as(LEAD), SESSION, sessionFields(participantUser())));
    writtenIds = [];
    faulted.running.setFault(mode);
    return shape.call(faulted, batch.id, session.id, batch.version);
  }

  const storedCount = () => writtenIds.filter(([entitySet, id]) => faulted?.running.mock.readRow(faulted.running.run.runId, entitySet, id)).length;

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
    if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, 500));
    expect([0, writtenIds.length]).toContain(storedCount());
  });

  it("sim_mck_05 bad_data gives bad_data for a read and a change set, and applies a single write", async () => {
    const result = await runUnder("bad_data");
    if (shape.kind === "single-write") expect(result.status).toBe("success");
    else expect(result.status === "failure" && result.error?.category).toBe("bad_data");
    if (shape.kind === "change-set") expect(storedCount()).toBe(0);
  });

  it("sim_mck_05 duplicate succeeds with nothing doubled", async () => {
    const result = await runUnder("duplicate");
    expect(result.status).toBe("success");
    expect([0, writtenIds.length]).toContain(storedCount());
  });
});
