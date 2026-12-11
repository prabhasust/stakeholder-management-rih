// F-033 T045 (TS-13, IT-21; NFR-002, BI-001, US2-s9, SC-001, SC-002, SC-003): a full simulated rehearsal of the pack's files (start, check, act as
// the key says, load, reconcile, sign off) on a reset system, run twice in a row. Both runs differ from the answer key in nothing:
// not in outcomes, reasons, verified flags, conflict lines or counts, and the second run, from a reset, equals the first.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { rowsOf } from "../support/register-pack";
import {
  actAsKeySays, answerKey, callMigration, checkUntilDone, conflictsOfBatch, generatedFile, loadUntilDone, networkSteward, rowsOfBatch, stageCsv, stageWorkbook,
  type KeyRow,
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

/** What one rehearsal produced, in the key's terms, with nothing that differs between runs (ids, times) left in. */
interface Outcome {
  rows: Array<{ file: string; sourceKey: string; outcome: unknown; reason: unknown; verified: unknown; source: unknown; conflicts: unknown }>;
  reports: Array<{ file: string; balanced: boolean; tables: unknown }>;
  signedOff: string[];
}

/** One full rehearsal from a reset system: start, check, act, load, reconcile and sign off every batch. */
async function rehearsal(): Promise<Outcome> {
  system.records.reset();
  workbooks.mock.resetRun(workbooks.runId);
  workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, MASTER_PATH, masterTable);
  const token = await system.tokenFor(steward.hubUserId);
  const batchOf = new Map<string, string>();
  for (const batch of batchesInLoadOrder) {
    batchOf.set(batch.file, batch.file.endsWith(".xlsx")
      ? await stageWorkbook(system, steward, MASTER_PATH, "Contacts")
      : await stageCsv(system, steward, batch.templateCode, batch.file, generatedFile(batch.file)));
  }
  for (const batch of batchesInLoadOrder) await checkUntilDone(system, steward, batchOf.get(batch.file)!);
  for (const batch of batchesInLoadOrder) await actAsKeySays(system, steward, batchOf.get(batch.file)!, batch.file, hub);
  for (const batch of batchesInLoadOrder) await loadUntilDone(system, steward, batchOf.get(batch.file)!);

  const outcome: Outcome = { rows: [], reports: [], signedOff: [] };
  for (const batch of batchesInLoadOrder) {
    const id = batchOf.get(batch.file)!;
    const { rows } = await rowsOfBatch(system, steward, id);
    const { lines } = await conflictsOfBatch(system, steward, id);
    for (const row of rows) {
      const table = batch.file.includes("organisations") ? "organisation" : "person";
      const held = row.loadedRecord && !batch.file.includes("history")
        ? (await callBackend(system, token, "GET", `/api/v1/records/${table}/${row.loadedRecord}?fields=source,verified`)).body.fields as { source?: unknown; verified?: unknown }
        : {};
      const key = answerKey.migrationRows.find((candidate) => candidate.file === batch.file && candidate.rowNumber === row.rowNumber)!;
      outcome.rows.push({
        file: batch.file, sourceKey: key.sourceKey, outcome: row.outcome, reason: row.reason,
        // A merged record keeps its own flag; only a record this run loaded has the flag the key expects.
        verified: row.outcome === "loaded" ? held.verified : null, source: row.outcome === "loaded" ? held.source : null,
        conflicts: lines.filter((line) => line.row === row.id).map(({ field, spreadsheetValue, ariaValue, hubValue, kept }) => ({ field, spreadsheetValue, ariaValue, hubValue, kept })),
      });
    }
    const report = await callMigration(system, steward, "GET", `/batches/${id}/reconciliation`);
    outcome.reports.push({ file: batch.file, balanced: report.body.balanced, tables: [...report.body.tables].sort((first: { table: string }, second: { table: string }) => first.table.localeCompare(second.table)) });
    const version = (await callMigration(system, steward, "GET", `/batches/${id}`)).body.version;
    const signed = await callMigration(system, steward, "POST", `/batches/${id}/sign-off`, { ifMatch: version });
    if (signed.status === 200) outcome.signedOff.push(batch.file);
  }
  return outcome;
}

const keyRowOf = (outcome: Outcome["rows"][number]): KeyRow => answerKey.migrationRows.find((key) => key.file === outcome.file && key.sourceKey === outcome.sourceKey)!;

describe("TS-13 IT-21 a full rehearsal, run twice, differs from the answer key in nothing", () => {
  const runs: Outcome[] = [];
  beforeAll(async () => {
    runs.push(await rehearsal());
    runs.push(await rehearsal());
  }, 900_000);

  it("us2_s9 each run's outcomes, reasons, flags and conflict lines equal the key, and every batch signs off", () => {
    expect(runs.length).toBe(2);
    for (const run of runs) {
      let compared = 0;
      for (const row of run.rows) {
        const key = keyRowOf(row);
        const where = `${row.file} ${row.sourceKey}`;
        expect([row.outcome, row.reason], where).toEqual([key.expectedOutcome, key.expectedReason]);
        // FR-013 flags a person or organisation; an interaction has no verified flag (it loads as a draft), so history rows are compared on outcome only.
        if (key.expectedOutcome === "loaded" && !key.file.includes("history")) {
          expect(row.verified, where).toBe(!key.expectUnverified);
          expect(row.source, where).toBe(key.file.endsWith(".xlsx") ? "se-master-spreadsheet" : "aria-extract");
        }
        expect((row.conflicts as unknown[]).length, `${where} conflict lines`).toBe(key.conflictLines.length);
        compared += 1;
      }
      expect(compared).toBe(answerKey.migrationRows.length);
      expect(compared).toBeGreaterThan(0);
      expect(run.signedOff).toEqual(batchesInLoadOrder.map((batch) => batch.file));
    }
  });

  it("sc_003 each run's reconciliation equals the key's counts, balanced", () => {
    for (const run of runs) {
      expect(run.reports.length).toBe(answerKey.batches.length);
      for (const report of run.reports) {
        const key = answerKey.batches.find((batch) => batch.file === report.file)!;
        expect(report.balanced, report.file).toBe(true);
        expect(report.tables, report.file).toEqual([...key.reconciliation].sort((first, second) => first.table.localeCompare(second.table)));
      }
    }
  });

  it("nfr_002 the second run, from a reset system, is the same as the first: 0 difference", () => {
    expect(JSON.stringify(runs[1])).toBe(JSON.stringify(runs[0]));
  });
});
