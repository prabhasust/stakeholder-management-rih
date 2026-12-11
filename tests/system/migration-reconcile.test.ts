// F-033 T044 (TS-12; FR-014, FR-015, FS-MIG-07, NFR-SEC-D06, US2-s7, US2-s8): reconciliation and sign-off on the started system as a seeded
// data steward. Each batch's report equals the answer key per table and is balanced; a rehearsal where every row is rejected still
// reconciles and signs off with nothing loaded; sign-off records who and when; and after it every act, check, load and sign-off answers
// 409 batch_closed and the store is unchanged. A batch whose counts do not add up is refused sign-off (not_balanced).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { reconciliationOf } from "../../services/bff/src/migration/reconcile";
import { signOffRefusal } from "../../services/bff/src/migration/sign-off";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { rowsOf } from "../support/register-pack";
import {
  actAsKeySays, answerKey, callMigration, checkUntilDone, generatedFile, loadUntilDone, networkSteward, rowsOfBatch, stageCsv, stageWorkbook,
} from "../helpers/migration-batches";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const MASTER_PATH = "SE contacts/se-master-contacts.xlsx";
interface SeedTable { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
const masterTable = (JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: SeedTable[] } }> })
  .records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];

const steward = networkSteward();
const batchesInLoadOrder = [...answerKey.batches].sort((first, second) => first.loadOrder - second.loadOrder);
const hub = { contacts: rowsOf("contacts"), accounts: rowsOf("accounts") };

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const workbooks = { get mock() { return system.notesWorkbooks.workbooks.mock; }, get runId() { return system.notesWorkbooks.workbooks.runId; } };
const heldValues = () => JSON.stringify(["contacts", "accounts", "srih_interactions", "srih_links", "srih_migrationbatches", "srih_migrationrows"].map((table) => system.records.readRows(table)));
const reportOf = (batchId: string) => callMigration(system, steward, "GET", `/batches/${batchId}/reconciliation`);

/** The pack's four files, staged, checked, acted on and loaded in the key's order. */
async function rehearse(): Promise<Map<string, string>> {
  system.records.reset();
  workbooks.mock.resetRun(workbooks.runId);
  workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, MASTER_PATH, masterTable);
  const batchOf = new Map<string, string>();
  for (const batch of batchesInLoadOrder) {
    batchOf.set(batch.file, batch.file.endsWith(".xlsx")
      ? await stageWorkbook(system, steward, MASTER_PATH, "Contacts")
      : await stageCsv(system, steward, batch.templateCode, batch.file, generatedFile(batch.file)));
  }
  for (const batch of batchesInLoadOrder) await checkUntilDone(system, steward, batchOf.get(batch.file)!);
  for (const batch of batchesInLoadOrder) await actAsKeySays(system, steward, batchOf.get(batch.file)!, batch.file, hub);
  for (const batch of batchesInLoadOrder) await loadUntilDone(system, steward, batchOf.get(batch.file)!);
  return batchOf;
}

const byTable = <Line extends { table: string }>(lines: Line[]): Line[] => [...lines].sort((first, second) => first.table.localeCompare(second.table));

describe("TS-12 the reconciliation of the pack's batches equals the key, and sign-off closes them", () => {
  let batchOf: Map<string, string>;
  beforeAll(async () => { batchOf = await rehearse(); }, 600_000);

  it("fr_014 each batch's report equals the key per table, and is balanced", async () => {
    let ran = 0;
    for (const batch of answerKey.batches) {
      const reply = await reportOf(batchOf.get(batch.file)!);
      expect(reply.status, reply.text).toBe(200);
      expect(reply.body.balanced, batch.file).toBe(true);
      expect(byTable(reply.body.tables), batch.file).toEqual(byTable(batch.reconciliation));
      expect(Object.keys(reply.body).sort()).toEqual(["balanced", "batch", "tables"]);
      ran += 1;
    }
    expect(ran).toBe(answerKey.batches.length);
    expect(ran).toBeGreaterThan(0);
  });

  it("fr_015 sign-off records who and when, and afterwards every act, check, load and sign-off answers 409 batch_closed with the store unchanged", async () => {
    const id = batchOf.get("aria-organisations.csv")!;
    const batch = (await callMigration(system, steward, "GET", `/batches/${id}`)).body;
    const startedAt = Date.now();
    const signed = await callMigration(system, steward, "POST", `/batches/${id}/sign-off`, { ifMatch: batch.version });
    expect(signed.status, signed.text).toBe(200);
    expect(Object.keys(signed.body).sort()).toEqual(["id", "version"]);

    const after = (await callMigration(system, steward, "GET", `/batches/${id}`)).body;
    expect([after.status, after.signedOffBy.id]).toEqual(["signed-off", steward.hubUserId]);
    expect(Math.abs(new Date(after.signedOffAt).getTime() - startedAt)).toBeLessThan(60_000);

    const rowId = (await rowsOfBatch(system, steward, id)).rows[0].id;
    const heldAfterSignOff = heldValues();
    const attempts = [
      callMigration(system, steward, "POST", `/batches/${id}/check`),
      callMigration(system, steward, "POST", `/batches/${id}/load`),
      callMigration(system, steward, "POST", `/batches/${id}/rows/${rowId}/action`, { body: { action: "reject" }, ifMatch: "1" }),
      callMigration(system, steward, "POST", `/batches/${id}/sign-off`, { ifMatch: after.version }),
    ];
    for (const reply of await Promise.all(attempts)) expect([reply.status, reply.body.detail], reply.text).toEqual([409, "batch_closed"]);
    expect(heldValues()).toBe(heldAfterSignOff);
  });
});

describe("TS-12 a rehearsal where every row is rejected still reconciles and signs off with nothing loaded", () => {
  it("us2_s7 every history row naming an unknown person is rejected; the report balances with 0 loaded; sign-off works", async () => {
    system.records.reset();
    // Every row names a contact that no people batch holds, so the check rejects each as interaction-incomplete.
    const allRejected = generatedFile("aria-history.csv").replace(/ARIA-P-\d+(;ARIA-P-\d+)*/g, "ARIA-P-999");
    const id = await stageCsv(system, steward, "aria-history", "aria-history.csv", allRejected);
    await checkUntilDone(system, steward, id);
    const before = JSON.stringify(["contacts", "accounts", "srih_interactions", "srih_links"].map((table) => system.records.readRows(table)));
    await loadUntilDone(system, steward, id);
    const report = await reportOf(id);
    expect(report.status, report.text).toBe(200);
    expect(report.body.balanced).toBe(true);
    for (const line of report.body.tables) expect([line.loaded, line.merged, line.recordsCreated, line.rejected], line.table).toEqual([0, 0, 0, line.sourceRows]);
    expect(report.body.tables.length).toBeGreaterThan(0);
    expect(JSON.stringify(["contacts", "accounts", "srih_interactions", "srih_links"].map((table) => system.records.readRows(table)))).toBe(before);
    const batch = (await callMigration(system, steward, "GET", `/batches/${id}`)).body;
    const signed = await callMigration(system, steward, "POST", `/batches/${id}/sign-off`, { ifMatch: batch.version });
    expect(signed.status, signed.text).toBe(200);
  }, 300_000);

  it("fr_015 a report is refused before the batch is loaded (409 wrong_status), and a sign-off before it too", async () => {
    system.records.reset();
    const id = await stageCsv(system, steward, "aria-organisations", "aria-organisations.csv", generatedFile("aria-organisations.csv"));
    const early = await reportOf(id);
    expect([early.status, early.body.detail]).toEqual([409, "wrong_status"]);
    const batch = (await callMigration(system, steward, "GET", `/batches/${id}`)).body;
    const signed = await callMigration(system, steward, "POST", `/batches/${id}/sign-off`, { ifMatch: batch.version });
    expect([signed.status, signed.body.detail]).toEqual([409, "wrong_status"]);
  }, 120_000);
});

describe("TS-12 a batch whose counts do not add up is refused sign-off", () => {
  it("fr_015 a loaded batch with a row that has no outcome is not balanced: not_balanced", () => {
    const rows = [
      { id: "a", outcome: "loaded", rowData: JSON.stringify({ name: "One" }) },
      { id: "b", outcome: null, rowData: JSON.stringify({ name: "Two" }) },
    ] as never[];
    const report = reconciliationOf("batch-1", "organisations", rows);
    expect(report.balanced).toBe(false);
    expect(signOffRefusal("loaded", report)).toBe("not_balanced");
    expect(signOffRefusal("loaded", reconciliationOf("batch-1", "organisations", [rows[0]]))).toBeUndefined();
  });
});
