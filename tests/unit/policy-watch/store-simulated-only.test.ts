// F-045 T004 (FR-002, NFR-003; record-store-f045-delta.md section 4; DEC-F005-02): outside simulated mode every port
// operation on one of the five watch tables answers `unavailable` and sends nothing to the store, so a caller can never
// read "no watch items" from a store that has no such table. The same calls in simulated mode reach the store (control).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isSimulatedOnlyTable } from "../../../connectors/record-store/mapping";
import type { TableName } from "../../../packages/canonical-model/types";
import { requestLogOf } from "../../support/records-connector-harness";
import { LEAD, startRegisterStoreHarness, type RegisterStoreHarness } from "../../support/register-store-harness";

const WATCH_TABLES: TableName[] = ["watch-item", "watch-item-issue", "watch-decision", "watch-receipt", "watch-read-position"] as TableName[];

let sandbox: RegisterStoreHarness;
let simulated: RegisterStoreHarness;
beforeAll(async () => {
  // The connector only has to hold the setting here: every call under test is refused before a request is built.
  sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
  simulated = await startRegisterStoreHarness();
});
afterAll(async () => { await sandbox.close(); await simulated.close(); });

const ID = randomUUID();
const failureOf = (result: { status: string; error?: { category: string } }) => (result.status === "failure" ? result.error?.category : undefined);

describe("T-CTR-02 the five watch tables are simulated-only (fr_002, nfr_003)", () => {
  it.each(WATCH_TABLES)("%s is listed as simulated-only", (table) => {
    expect(isSimulatedOnlyTable(table)).toBe(true);
  });

  it.each(WATCH_TABLES)("%s: read, list, create and update are unavailable and send nothing", async (table) => {
    const context = sandbox.as(LEAD);
    const before = requestLogOf(sandbox).length;
    const results = [
      await sandbox.connector.readRecord(context, table, ID, ["id"]),
      await sandbox.connector.listRecords(context, table, { fields: ["id"], pageSize: 5 }),
      await sandbox.connector.createRecord(context, table, {}, ID),
      await sandbox.connector.updateRecord(context, table, ID, "1", {}),
    ];
    expect(results.map(failureOf)).toEqual(Array(results.length).fill("unavailable"));
    expect(requestLogOf(sandbox).length).toBe(before);
  });

  it("a list of watch items is never an empty list outside simulated mode", async () => {
    const result = await sandbox.connector.listRecords(sandbox.as(LEAD), "watch-item" as TableName, { fields: ["id"], pageSize: 5 });
    expect(result.status).toBe("failure");
  });

  it("control: in simulated mode a list of watch items reaches the store and is answered", async () => {
    const before = requestLogOf(simulated).length;
    const result = await simulated.connector.listRecords(simulated.as(LEAD), "watch-item" as TableName, { fields: ["id"], pageSize: 5 });
    expect(requestLogOf(simulated).length).toBeGreaterThan(before);
    expect(failureOf(result)).not.toBe("unavailable");
  });
});
