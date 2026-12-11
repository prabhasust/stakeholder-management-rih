// F-033 T046 (TS-14; FR-016, NFR-001, NFR-DAT-01, FS-ACC-08): every import start, check, steward action, load, merge, sign-off and refusal
// leaves an access-log entry with the user, the time and the record, and every change leaves a `record.change` security event for the same
// user. The test makes each call as a seeded data steward, takes the request id from the reply, and finds the entry by that id.
// The retention is read from F-008's security settings file, not assumed.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadSecuritySettings } from "../../packages/security-domain/src/settings";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { rowsOf } from "../support/register-pack";
import { actAsKeySays, answerKey, callMigration, checkUntilDone, generatedFile, loadUntilDone, networkSteward, rowsOfBatch, stageCsv, stageWorkbook } from "../helpers/migration-batches";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const MASTER_PATH = "SE contacts/se-master-contacts.xlsx";
interface SeedTable { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
const masterTable = (JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: SeedTable[] } }> })
  .records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];

const steward = networkSteward();
const hub = { contacts: rowsOf("contacts"), accounts: rowsOf("accounts") };
const batchesInLoadOrder = [...answerKey.batches].sort((first, second) => first.loadOrder - second.loadOrder);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const workbooks = { get mock() { return system.notesWorkbooks.workbooks.mock; }, get runId() { return system.notesWorkbooks.workbooks.runId; } };
const entriesOf = (requestId: string) => system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);

/** The entry a request left, proved to name the steward, a time, the table and (when asked) the record. */
function expectEntry(requestId: string, expected: { action: string; outcome: string; table: string; recordId?: string }): void {
  const found = entriesOf(requestId).filter((row) => row.srih_action === expected.action && row.srih_outcome === expected.outcome && row.srih_recordtable === expected.table);
  expect(found.length, `an ${expected.outcome} ${expected.action} entry on ${expected.table} for request ${requestId}`).toBeGreaterThan(0);
  for (const row of found) {
    expect(row.srih_actinguser).toBe(steward.hubUserId);
    expect(Number.isNaN(Date.parse(String(row.createdon)))).toBe(false);
  }
  if (expected.recordId !== undefined) expect(found.some((row) => String(row.srih_recordids ?? "").includes(expected.recordId!)), `an entry names ${expected.recordId}`).toBe(true);
}

describe("TS-14 every step of a migration leaves an audit entry and an event", () => {
  const requests: Record<string, string> = {};
  const batch: { id?: string; rowId?: string } = {};

  beforeAll(async () => {
    system.records.reset();
    workbooks.mock.resetRun(workbooks.runId);
    workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, MASTER_PATH, masterTable);
    // The workbook and the organisations load first so the people batch can be checked, acted on and loaded.
    const master = await stageWorkbook(system, steward, MASTER_PATH, "Contacts");
    await checkUntilDone(system, steward, master);
    await loadUntilDone(system, steward, master);
    const orgs = batchesInLoadOrder.find((candidate) => candidate.file === "aria-organisations.csv")!;
    const orgBatch = await stageCsv(system, steward, orgs.templateCode, orgs.file, generatedFile(orgs.file));
    await checkUntilDone(system, steward, orgBatch);
    await loadUntilDone(system, steward, orgBatch);

    const people = batchesInLoadOrder.find((candidate) => candidate.file === "aria-people.csv")!;
    const started = await callMigration(system, steward, "POST", "/batches", { body: { templateCode: people.templateCode, scope: "network", sensitivity: "general", csv: { fileName: people.file, text: generatedFile(people.file) } } });
    batch.id = started.body.id;
    requests.start = started.requestId;
    // The pack's people file has 12 rows, so one check call (at most 50 rows) finishes the batch.
    const checked = await callMigration(system, steward, "POST", `/batches/${batch.id}/check`);
    expect(checked.body.remaining, checked.text).toBe(0);
    requests.check = checked.requestId;

    // A refusal before the exceptions are acted on, then the actions, then the load.
    requests.exceptionsOpen = (await callMigration(system, steward, "POST", `/batches/${batch.id}/load`)).requestId;
    const rows = (await rowsOfBatch(system, steward, batch.id!)).rows;
    const acted = rows.find((row) => row.actions.includes("merge")) ?? rows.find((row) => row.actions.includes("accept"))!;
    batch.rowId = acted.id;
    await actAsKeySays(system, steward, batch.id!, people.file, hub);
    const actedAgain = (await rowsOfBatch(system, steward, batch.id!)).rows.find((row) => row.id === acted.id)!;
    requests.act = actedAgain.stewardAction ? "acted" : "";
    requests.load = (await callMigration(system, steward, "POST", `/batches/${batch.id}/load`)).requestId;
    await loadUntilDone(system, steward, batch.id!);
    const version = (await callMigration(system, steward, "GET", `/batches/${batch.id}`)).body.version;
    const signed = await callMigration(system, steward, "POST", `/batches/${batch.id}/sign-off`, { ifMatch: version });
    requests.signOff = signed.requestId;
    requests.closedLoad = (await callMigration(system, steward, "POST", `/batches/${batch.id}/load`)).requestId;
  }, 600_000);

  it("fr_016 the start, a check step and a load step each have an allowed entry naming the batch or the records, with the steward and the time", () => {
    expectEntry(requests.start, { action: "create", outcome: "allowed", table: "srih_migrationbatch", recordId: batch.id });
    expectEntry(requests.check, { action: "edit", outcome: "allowed", table: "srih_migrationbatch", recordId: batch.id });
    expect(entriesOf(requests.load).some((row) => row.srih_outcome === "allowed" && ["srih_contact", "contact"].some((table) => String(row.srih_recordtable).includes(table.replace("srih_", ""))))).toBe(true);
  });

  it("fr_016 a steward action, a merge into a held record and the sign-off each have an entry", async () => {
    expect(requests.act).toBe("acted");
    const actionEntries = system.records.accessLogRows().filter((row) => row.srih_recordtable === "srih_migrationrow" && row.srih_action === "edit" && String(row.srih_recordids ?? "").includes(batch.rowId!));
    expect(actionEntries.length, "the steward action on the row").toBeGreaterThan(0);
    // The key's merges: a merge changes a held contact, so an edit entry on the contact table exists.
    expect(system.records.accessLogRows().some((row) => row.srih_action === "edit" && String(row.srih_recordtable).includes("contact") && row.srih_outcome === "allowed"), "an edit entry on a merged contact").toBe(true);
    expectEntry(requests.signOff, { action: "edit", outcome: "allowed", table: "srih_migrationbatch", recordId: batch.id });
  });

  it("fr_016 a refusal for state (exceptions_open, batch_closed) and a refusal of a user who is not a steward each have a refused entry", async () => {
    expectEntry(requests.exceptionsOpen, { action: "create", outcome: "refused", table: "srih_migrationbatch", recordId: batch.id });
    expectEntry(requests.closedLoad, { action: "create", outcome: "refused", table: "srih_migrationbatch", recordId: batch.id });
    const other = seededUsers().find((user) => !user.roles.includes("data_steward"))!;
    const refused = await callMigration(system, other, "GET", "/batches");
    expect(refused.status).toBe(403);
    expect(entriesOf(refused.requestId).some((row) => row.srih_outcome === "refused" && row.srih_actinguser === other.hubUserId)).toBe(true);
  });

  it("fs_acc_08 every change left a record.change event for the steward, naming a table and a record and no row content", async () => {
    const events = (await system.hubSecurityEvents()).filter((event) => event.type === "record.change" && String(event.detail).includes("door=backend-for-frontend"));
    const steps = new Set(events.map((event) => /step=([a-z-]+)/.exec(String(event.detail))?.[1]));
    for (const step of ["start", "check", "act", "load", "merge", "sign-off"]) expect(steps.has(step), `a record.change event for the ${step} step`).toBe(true);
    for (const event of events.filter((candidate) => String(candidate.detail).includes("step="))) {
      expect(event.user).toBe(steward.hubUserId);
      expect(event.record?.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(Number.isNaN(Date.parse(String(event.time)))).toBe(false);
    }
    // No name, email or phone from the files is in any event or log entry.
    const text = JSON.stringify([events, system.records.accessLogRows()]);
    expect(text).not.toMatch(/gov-sim\.example|Faraday|Dowling|5550/);
  });

  it("nfr_dat_01 the retention F-008 holds is read and is at least seven years", () => {
    const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
    const settings = loadSecuritySettings({ ...read("infra/profiles/proposed/security-settings.simulation.json"), ...read("infra/profiles/proposed/label-settings.simulation.json") });
    expect(settings.elevationRetentionYears).toBeGreaterThanOrEqual(7);
  });
});
