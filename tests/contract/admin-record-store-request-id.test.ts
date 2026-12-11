// T011 (FR-028, SIM-CON-08; T-RID-01 for F-034's four CON-08 operations): the id the caller passes reaches the records
// mock unchanged on every store call the operation makes, each write of a 200-write change set included.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createServiceCallContext, type CallContext, type ChangeSetWrite } from "../../connectors/record-store/port";
import { requestLogOf } from "../support/records-connector-harness";
import { LEAD, newId, requestContextWith, startRegisterStoreHarness, twoHubUsers, type RegisterStoreHarness } from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const asLead = (requestIdentifier: string): CallContext => ({ ...harness.as(LEAD), requestContext: requestContextWith(requestIdentifier) });
const asService = (requestIdentifier: string) => createServiceCallContext("BFF-SERVICE-IDENTITY", harness.running.run.serviceToken, requestContextWith(requestIdentifier));
const typeFields = (index: number) => ({ code: `type-${index}`, name: `Type ${index}`, internalOnly: false, active: true });

/** The mock's log entries that carry this request id, and the number of entries that carry any other. */
function logFor(requestIdentifier: string): { mine: number; others: number } {
  const log = requestLogOf(harness);
  const mine = log.filter((entry) => entry.requestIdentifier === requestIdentifier).length;
  return { mine, others: log.length - mine };
}

const OPERATIONS: Array<[string, number, (id: string) => Promise<unknown>]> = [
  ["countRecords(CountQuery)", 1, (id) => harness.connector.countRecords(asService(id), "weekly-activity", { where: { mark: "opened" } })],
  ["markWeeklyActivity", 1, (id) => harness.connector.markWeeklyActivity(asService(id), { weekStart: "2026-11-30", user: twoHubUsers()[0], mark: "held-business-role" })],
  ["createRecord with an id", 1, (id) => harness.connector.createRecord(asLead(id), "interaction-type", typeFields(1), newId())],
  // The mock's run log keeps its latest 100 entries (mocks/shared/request-log.ts), one for each write of the change set,
  // so 100 is the most a test can see of 200; every one of them must carry the caller's id, and no other id may appear.
  ["applyChangeSet of 200 writes", 100, (id) => {
    const writes: ChangeSetWrite[] = Array.from({ length: 200 }, (_, index) => ({ action: "create", table: "interaction-type", id: newId(), fields: typeFields(index) }));
    return harness.connector.applyChangeSet(asLead(id), writes);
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
