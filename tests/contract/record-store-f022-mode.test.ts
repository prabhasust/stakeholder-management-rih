// F-022 T012 (T-CON-04; FR-024, FR-026, NFR-INT-11, SIM-CON-08; record-store-delta.md section 4): outside simulated mode each port
// operation on a position table, a position version, a return reason or an issue-interaction row answers `unavailable` and sends
// nothing to the store. A search that names a position table is `unavailable`. A person's link list whose target is a position is
// `unavailable`, never an empty list. The scope change of a position is `unavailable`. The three actions are `unavailable`.
// The same calls in simulated mode go through (the control at the end).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { TableName } from "../../packages/canonical-model/types";
import { requestLogOf } from "../support/records-connector-harness";
import { startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import { buildWorld, LEAD } from "../support/f022-position-world";

let sandbox: RegisterStoreHarness;
let simulated: RegisterStoreHarness;
beforeAll(async () => {
  // The connector only has to hold the setting here: every call under test must be refused before a request is built.
  sandbox = await startRegisterStoreHarness({}, { mode: "sandbox" });
  simulated = await startRegisterStoreHarness();
});
afterAll(async () => { await sandbox.close(); await simulated.close(); });

const TABLES: TableName[] = ["position", "position-version", "position-return", "issue-interaction"];
const ID = randomUUID();
const failureOf = (result: { status: string; error?: { category: string } }) => (result.status === "failure" ? result.error?.category : undefined);
const requestsSent = (harness: RegisterStoreHarness) => requestLogOf(harness).length;

describe("T-CON-04 outside simulated mode every position operation is unavailable with no store call", () => {
  it.each(TABLES)("fr_026 %s: read, list, change history, change feed, create, update, change set", async (table) => {
    const context = sandbox.as(LEAD);
    const before = requestsSent(sandbox);
    const results = [
      await sandbox.connector.readRecord(context, table, ID, ["id"]),
      await sandbox.connector.listRecords(context, table, { fields: ["id"], pageSize: 5 }),
      await sandbox.connector.readChangeHistory(context, table, ID),
      await sandbox.connector.listChangesSince(context, table),
      await sandbox.connector.createRecord(context, table, {}, ID),
      await sandbox.connector.updateRecord(context, table, ID, "1", {}),
      await sandbox.connector.applyChangeSet(context, [{ action: "create", table, id: ID, fields: {} }, { action: "create", table, id: randomUUID(), fields: {} }]),
    ];
    expect(results.map(failureOf)).toEqual(Array(results.length).fill("unavailable"));
    expect(requestsSent(sandbox)).toBe(before);
  });

  it("fr_026 a search that names a position table is unavailable and sends nothing", async () => {
    const before = requestsSent(sandbox);
    expect(failureOf(await sandbox.connector.searchRecords(sandbox.as(LEAD), "synthetic", { tables: ["position"] }))).toBe("unavailable");
    expect(requestsSent(sandbox)).toBe(before);
  });

  it("fr_026 a person's link list whose target is a position is unavailable, never an empty list", async () => {
    const context = sandbox.as(LEAD);
    const before = requestsSent(sandbox);
    const byWhere = await sandbox.connector.listRecords(context, "link", { where: { artefact: `position:${ID}` }, fields: ["id"], pageSize: 5 });
    const byWhereIn = await sandbox.connector.listRecords(context, "link", { whereIn: { field: "artefact", values: [`position:${ID}`] }, fields: ["id"], pageSize: 5 });
    expect([failureOf(byWhere), failureOf(byWhereIn)]).toEqual(["unavailable", "unavailable"]);
    expect(requestsSent(sandbox)).toBe(before);
  });

  it("fr_026 the scope change (F-006) of a position is unavailable", async () => {
    const before = requestsSent(sandbox);
    const result = await sandbox.connector.changeScopeAndSensitivity(sandbox.as(LEAD), "position", ID, "1", { scope: "network", sensitivity: "general" }, { requestId: randomUUID() });
    expect(failureOf(result)).toBe("unavailable");
    expect(requestsSent(sandbox)).toBe(before);
  });

  it("fr_026 the three actions are unavailable", async () => {
    const context = sandbox.as(LEAD);
    const before = requestsSent(sandbox);
    const results = [
      await sandbox.connector.openVersionState(context, ID, { requestId: randomUUID() }),
      await sandbox.connector.discardOpenDraft(context, ID, "1", { requestId: randomUUID() }),
      await sandbox.connector.changePositionState(context, ID, { change: "retire" }, "1", { requestId: randomUUID() }),
    ];
    expect(results.map(failureOf)).toEqual(["unavailable", "unavailable", "unavailable"]);
    expect(requestsSent(sandbox)).toBe(before);
  });
});

describe("T-CON-04 control: in simulated mode the same operations reach the store", () => {
  it("fr_026 a position read, a search that names positions, and an action are answered", async () => {
    const world = buildWorld(simulated.running, { positionStatus: "approved", version: "draft" });
    const before = requestsSent(simulated);
    expect((await simulated.connector.readRecord(simulated.as(LEAD), "position", world.positionId, ["title"])).status).toBe("success");
    expect((await simulated.connector.searchRecords(simulated.as(LEAD), "synthetic", { tables: ["position"] })).status).toBe("success");
    expect((await simulated.connector.openVersionState(simulated.as(LEAD), world.positionId, { requestId: randomUUID() })).status).toBe("success");
    expect(requestsSent(simulated)).toBeGreaterThan(before);
  });
});
