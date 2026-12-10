// F-026 T011 (TS-15 part; FR-017, SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, IT-115): CON-08 and the records mock
// seeded from pack 2.17.0. F-026 adds no store operation; this proves the reads it makes return the 22 cases as the pack
// wrote them, hide what the access rule hides, and behave under the five fault modes as the answer key's `connectorTests`
// name (each store failure turned into the door's problem by the hub's own mapping, `problemOfStoreFailure`).
// Sandbox parity is a person's run (T060, sandbox-handoff.md): the mock is early warning, never proof (NFR-INT-11).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { StoredRecord } from "../../connectors/record-store/port";
import type { TableName } from "../../packages/canonical-model/types";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { problemOfStoreFailure } from "../../services/bff/src/api/register-problems";
import { accountabilityKey, caseItemId, testerId } from "../support/accountability-doors";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";

const FIELDS = ["title", "status", "responsiblePerson", "scope", "sensitivity", "state"];

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });

const keyItems = () => accountabilityKey().items;

/** Every row of a table the caller may see, page after page, as the connector hands them out. */
async function everyRow(store: RegisterStoreHarness, user: string, table: TableName): Promise<StoredRecord[]> {
  const rows: StoredRecord[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 10; page += 1) {
    const listed = await store.connector.listRecords(store.as(user), table, { fields: ["title"], pageSize: 100, cursor });
    if (listed.status !== "success") throw new Error(`list ${table}: ${listed.error.category}`);
    rows.push(...listed.value.records);
    cursor = listed.value.nextCursor;
    if (cursor === undefined) break;
  }
  return rows;
}

describe("TS-15 the 22 cases as the pack wrote them (FR-017)", () => {
  it("sim_con_08 readRecord returns each case with its scope, sensitivity and responsible person", async () => {
    let read = 0;
    for (const item of keyItems()) {
      const one = await harness.connector.readRecord(harness.as(LEAD), item.type, item.itemId, FIELDS);
      expect(one.status, item.caseId).toBe("success");
      if (one.status !== "success") continue;
      expect({ scope: one.value.scope, sensitivity: one.value.sensitivity }, item.caseId).toEqual({ scope: item.scope, sensitivity: item.sensitivity });
      expect(one.value.responsiblePerson, item.caseId).toEqual(expect.any(String));
      read += 1;
    }
    expect(read).toBe(22);
  });

  it("sim_con_08 listRecords with whereIn returns every case of each table, archived ones when asked", async () => {
    for (const type of ["issue", "commitment", "risk"] as const) {
      const ids = keyItems().filter((item) => item.type === type).map((item) => item.itemId);
      const listed = await harness.connector.listRecords(harness.as(LEAD), type, { whereIn: { field: "id", values: ids }, fields: FIELDS, includeArchived: true, pageSize: 100 });
      expect(listed.status === "success" && listed.value.records.map((row) => row.id).sort(), type).toEqual([...ids].sort());
    }
  });

  it("sim_con_08 listRecords with where finds a case by its responsible person", async () => {
    const item = keyItems().find((one) => one.caseId === "ACV-COM-OVD")!;
    const owner = await harness.connector.readRecord(harness.as(LEAD), "commitment", item.itemId, ["responsiblePerson"]);
    if (owner.status !== "success") throw new Error("could not read ACV-COM-OVD");
    const listed = await harness.connector.listRecords(harness.as(LEAD), "commitment", { where: { responsiblePerson: String(owner.value.responsiblePerson) }, fields: FIELDS, pageSize: 100 });
    expect(listed.status === "success" && listed.value.records.map((row) => row.id)).toContain(item.itemId);
  });
});

describe("TS-15 the access rule of the mock (SIM-MCK-16)", () => {
  it("sim_mck_16 ACV-CANARY is hidden from a Network user, and ACV-RESTRICTED from a user without clearance", async () => {
    const networkUser = testerId("engagerGeneral");
    const canary = await harness.connector.readRecord(harness.as(networkUser), "issue", caseItemId("ACV-CANARY"), ["title"]);
    expect(canary.status === "failure" && canary.error.category).toBe("not_found");
    const restricted = await harness.connector.readRecord(harness.as(networkUser), "commitment", caseItemId("ACV-RESTRICTED"), ["title"]);
    expect(restricted.status === "failure" && restricted.error.category).toBe("not_found");
    const issues = await everyRow(harness, networkUser, "issue");
    expect(issues.map((row) => row.id)).not.toContain(caseItemId("ACV-CANARY"));
    const cleared = await harness.connector.readRecord(harness.as(testerId("engagerOwner")), "commitment", caseItemId("ACV-RESTRICTED"), ["title"]);
    expect(cleared.status).toBe("success");
  });
});

describe("TS-15 the five fault modes give the replies the answer key names (SIM-MCK-05)", () => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  const cases = () => accountabilityKey().connectorTests.filter((test) => test.door === "listAccountabilityItems");

  async function underFault(mode: FaultMode): Promise<RegisterStoreHarness> {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    faulted.running.setFault(mode);
    return faulted;
  }

  it("sim_mck_05 the key names all five modes", () => {
    expect(cases().map((test) => test.fault).sort()).toEqual(["bad_data", "down", "duplicate", "slow", "throttled"]);
  });

  it.each(["down", "slow", "throttled", "bad_data"] as const)("sim_mck_05 %s: the store read fails, and the hub turns it into the key's problem", async (mode) => {
    const wanted = cases().find((test) => test.fault === mode)!;
    const store = await underFault(mode);
    const listed = await store.connector.listRecords(store.as(LEAD), "issue", { fields: FIELDS, pageSize: 100 });
    expect(listed.status).toBe("failure");
    if (listed.status !== "failure") return;
    expect(problemOfStoreFailure(listed, "many").kind).toBe(wanted.expectedProblem);
  });

  it("sim_mck_05 duplicate: every page succeeds and gives each row once, the same rows as a well store, over a page boundary", async () => {
    const wanted = cases().find((test) => test.fault === "duplicate")!;
    expect([wanted.expectedStatus, wanted.expectedProblem]).toEqual([200, null]);
    const well = (await everyRow(harness, LEAD, "issue")).map((row) => row.id);
    expect(well.length).toBeGreaterThan(100);
    const store = await underFault("duplicate");
    // The connector drops a repeated row itself (CF-14), so the pages read under the fault hold each row once.
    const underDuplicate = (await everyRow(store, LEAD, "issue")).map((row) => row.id);
    expect(underDuplicate.sort()).toEqual([...well].sort());
  });
});
