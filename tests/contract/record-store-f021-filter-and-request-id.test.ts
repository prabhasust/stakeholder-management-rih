// F-021 T108 (TS-05, TS-33; FR-006, FR-007, FR-029, SIM-CON-08, SIM-MCK-05; CR-F021-01 parts C and E): the two F-005 rules
// that every new shape must keep, for `commitment-history`, `consulted` and `informed`. Written first: it fails until
// T006 to T008 build the shapes.
//   data class filter: a column the caller's access does not allow reads as null (RS-10). The closure note of a history
//     row is secured the way the commitment's description is, so a caller without the column profile reads it as null;
//     a person that the caller may not see is not returned on consulted or informed.
//   request identifier: the identifier the caller sends is the one in the mock's request log for each call on the three,
//     and the connector creates one when none is sent.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext, StoredRecord } from "../../connectors/record-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { TableName } from "../../packages/canonical-model/types";
import { requestLogOf } from "../support/records-connector-harness";
import { ok } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";
import { LEAD, newId, requestContextWith, seedRowsOf, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness } from "../support/register-store-harness";

const HISTORY = "commitment-history" as TableName;
const [OWNER] = twoHubUsers();
const NOTE = "Closed in a contract test.";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

interface CommitmentStore {
  listRelated(context: CallContext, table: "commitment", id: string, relationship: "consulted" | "informed"): Promise<ConnectorResult<{ records: StoredRecord[] }>>;
  disassociate(context: CallContext, table: "commitment", id: string, relationship: "consulted" | "informed", targetId: string): Promise<ConnectorResult<Record<string, never>>>;
}
const store = () => harness.connector as unknown as CommitmentStore;

function historyFields(commitmentId: string) {
  return { commitment: commitmentId, field: "status", fromValue: "open", toValue: "done", closureNote: NOTE, actedBy: OWNER, actedOn: "2026-12-01T01:00:00.000Z" };
}

function seededPersonId(): string {
  const row = seedRowsOf("contacts").find((candidate) => candidate.mockSeedForm.srih_persontype === "internal");
  if (!row) throw new Error("The records seed holds no internal person.");
  return row.mockSeedForm.contactid as string;
}

/** A seeded user other than the lead. The mock's access hook then changes what they may read. */
const OTHER_USER = "SEED-USER-001";

describe("RS-10 the data class filter on the three new shapes", () => {
  it("fr_029 the closure note of a history row reads as null for a caller without the column profile, and as the note for one with it", async () => {
    const commitment = ok(await harness.connector.createRecord(harness.as(LEAD), "commitment", sample.commitment()));
    const rowId = ok(await harness.connector.createRecord(harness.as(LEAD), HISTORY, historyFields(commitment.id))).id;

    harness.running.mock.changeUserAccess(harness.running.run.runId, OTHER_USER, { holdsColumnProfile: false, clearance: "restricted" });
    const without = ok(await harness.connector.readRecord(harness.as(OTHER_USER), HISTORY, rowId, ["closureNote", "toValue"]));
    expect(without).toMatchObject({ closureNote: null, toValue: "done" });

    harness.running.mock.changeUserAccess(harness.running.run.runId, OTHER_USER, { holdsColumnProfile: true, clearance: "restricted" });
    const withProfile = ok(await harness.connector.readRecord(harness.as(OTHER_USER), HISTORY, rowId, ["closureNote"]));
    expect(withProfile.closureNote).toBe(NOTE);
  });

  it.each(["consulted", "informed"] as const)("fr_006 %s: a person the caller may not see is not returned, and the lead still sees them", async (relationship) => {
    const commitment = ok(await harness.connector.createRecord(harness.as(LEAD), "commitment", sample.commitment()));
    const personId = seededPersonId();
    ok(await harness.connector.associate(harness.as(LEAD), "commitment", commitment.id, relationship, personId));
    expect(ok(await store().listRelated(harness.as(LEAD), "commitment", commitment.id, relationship)).records.map((record) => record.id)).toEqual([personId]);

    harness.running.mock.changeUserAccess(harness.running.run.runId, OTHER_USER, { scopes: [] });
    const asOther = await store().listRelated(harness.as(OTHER_USER), "commitment", commitment.id, relationship);
    // The commitment itself is out of the caller's scope, so the list is a refusal or empty, never the person.
    expect(asOther.status === "success" ? asOther.value.records : []).toEqual([]);
  });
});

/** The mock's log entries that carry this request id, and the number of entries that carry any other. */
function logFor(requestIdentifier: string): { mine: number; others: number } {
  const log = requestLogOf(harness);
  const mine = log.filter((entry) => entry.requestIdentifier === requestIdentifier).length;
  return { mine, others: log.length - mine };
}

function asLead(requestIdentifier?: string): CallContext {
  return { ...harness.as(LEAD), requestContext: requestContextWith(requestIdentifier) };
}

/** A commitment, one history row and one consulted person, made before the call that is measured. */
async function prepared(): Promise<{ commitmentId: string; historyId: string; personId: string }> {
  const commitment = ok(await harness.connector.createRecord(harness.as(LEAD), "commitment", sample.commitment()));
  const historyId = ok(await harness.connector.createRecord(harness.as(LEAD), HISTORY, historyFields(commitment.id))).id;
  const personId = seededPersonId();
  ok(await harness.connector.associate(harness.as(LEAD), "commitment", commitment.id, "consulted", personId));
  return { commitmentId: commitment.id, historyId, personId };
}

const OPERATIONS: Array<[string, number, (id: string | undefined, ids: { commitmentId: string; historyId: string; personId: string }) => Promise<unknown>]> = [
  ["create commitment-history", 1, (id, ids) => harness.connector.createRecord(asLead(id), HISTORY, historyFields(ids.commitmentId))],
  ["read commitment-history", 1, (id, ids) => harness.connector.readRecord(asLead(id), HISTORY, ids.historyId, ["toValue"])],
  ["list commitment-history", 1, (id, ids) => harness.connector.listRecords(asLead(id), HISTORY, { whereIn: { field: "commitment", values: [ids.commitmentId] }, fields: ["commitment"] })],
  ["change set with a history row", 2, (id, ids) => harness.connector.applyChangeSet(asLead(id), [
    { action: "create", table: HISTORY, id: newId(), fields: historyFields(ids.commitmentId) },
    { action: "create", table: HISTORY, id: newId(), fields: historyFields(ids.commitmentId) },
  ])],
  ["associate informed", 1, (id, ids) => harness.connector.associate(asLead(id), "commitment", ids.commitmentId, "informed", ids.personId)],
  ["listRelated consulted", 1, (id, ids) => store().listRelated(asLead(id), "commitment", ids.commitmentId, "consulted")],
  ["disassociate consulted", 1, (id, ids) => store().disassociate(asLead(id), "commitment", ids.commitmentId, "consulted", ids.personId)],
];

describe("SIM-CON-08 the caller's request id reaches the records mock on every call on the three", () => {
  it.each(OPERATIONS)("fr_029 %s carries the identifier the caller sent", async (_name, leastCalls, operation) => {
    const ids = await prepared();
    const requestLogBefore = requestLogOf(harness).length;
    const requestIdentifier = newId();
    const result = await operation(requestIdentifier, ids) as { status: string };
    expect(result.status).toBe("success");
    const { mine } = logFor(requestIdentifier);
    expect(mine).toBeGreaterThanOrEqual(leastCalls);
    // Nothing the call made carries any other identifier.
    expect(requestLogOf(harness).length - requestLogBefore).toBe(mine);
  });

  it.each(OPERATIONS)("fr_029 %s: with no identifier sent, one is created and every call of the operation carries it", async (_name, leastCalls, operation) => {
    const ids = await prepared();
    const requestLogBefore = requestLogOf(harness).length;
    const result = await operation(undefined, ids) as { status: string };
    expect(result.status).toBe("success");
    const made = requestLogOf(harness).slice(requestLogBefore).map((entry) => entry.requestIdentifier);
    expect(made.length).toBeGreaterThanOrEqual(leastCalls);
    expect(made.every((identifier) => typeof identifier === "string" && identifier.length > 0)).toBe(true);
    expect(new Set(made).size).toBe(1);
  });
});
