// T003, the request id for each new CON-08 operation (FR-028, SIM-CON-08; T-RID-01): the id the caller passes
// reaches the records mock unchanged on every store call the operation makes, each write of a change set included.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext, ChangeSetWrite } from "../../connectors/record-store/port";
import { listSeededUsers } from "../../mocks/shared/persona";
import { requestLogOf } from "../support/records-connector-harness";
import {
  assignmentFields, LEAD, newId, newPersonFieldsLike, requestContextWith, seededExternalPerson, seededOrganisation,
  seedRowsOf, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness,
} from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const OWNER = twoHubUsers()[0];
const personId = seededExternalPerson().mockSeedForm.contactid as string;
const organisationId = seededOrganisation().mockSeedForm.accountid as string;

function asLead(requestIdentifier: string): CallContext {
  return { ...harness.as(LEAD), requestContext: requestContextWith(requestIdentifier) };
}

/** The mock's log entries that carry this request id, and the number of entries that carry any other. */
function logFor(requestIdentifier: string): { mine: number; others: number } {
  const log = requestLogOf(harness);
  const mine = log.filter((entry) => entry.requestIdentifier === requestIdentifier).length;
  return { mine, others: log.length - mine };
}

const OPERATIONS: Array<[string, number, (id: string) => Promise<unknown>]> = [
  ["applyChangeSet", 2, (id) => {
    const person = newId();
    const writes: ChangeSetWrite[] = [
      { action: "create", table: "person", id: person, fields: newPersonFieldsLike(seededExternalPerson(), OWNER) },
      { action: "create", table: "relationship-assignment", id: newId(), fields: assignmentFields({ table: "person", id: person }, OWNER, "primary-owner", "2026-12-05") },
    ];
    return harness.connector.applyChangeSet(asLead(id), writes);
  }],
  ["readChangeHistory (values)", 1, (id) => harness.connector.readChangeHistory(harness.audit(id), "person", personId)],
  ["listAbove", 1, (id) => harness.connector.listAbove(asLead(id), "organisation", organisationId, ["name"])],
  ["listUnder", 1, (id) => harness.connector.listUnder(asLead(id), "organisation", organisationId, { fields: ["name"], pageSize: 10 })],
  ["listRecords whereIn", 1, (id) => harness.connector.listRecords(asLead(id), "person", {
    whereIn: { field: "id", values: seedRowsOf("contacts").slice(0, 100).map((record) => record.mockSeedForm.contactid as string) }, fields: ["familyName"],
  })],
  ["writeInternalPerson", 1, (id) => {
    const paired = new Set(harness.running.mock.readRows(harness.running.run.runId, "contacts").map((row) => row._srih_hubuser_value));
    const hubUser = listSeededUsers().find((user) => !paired.has(user.personaId))?.personaId as string;
    return harness.connector.writeInternalPerson(harness.directorySync(id), { hubUser, familyName: "Synthetic", givenName: "Pat" });
  }],
];

describe("SIM-CON-08 the caller's request id reaches the records mock on every call", () => {
  it.each(OPERATIONS)("fr_028 %s", async (_name, leastCalls, operation) => {
    const requestIdentifier = newId();
    const result = await operation(requestIdentifier) as { status: string };
    expect(result.status).toBe("success");
    const { mine, others } = logFor(requestIdentifier);
    expect(mine).toBeGreaterThanOrEqual(leastCalls);
    expect(others).toBe(0);
  });
});
