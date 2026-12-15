// F-033 T036 (TS-07, TS-08, TS-09; FR-004, FR-005, FR-006, FR-007, FR-008, FS-MIG-02, FS-MIG-04, NFR-PRV-04, US1-s3 to s9, SC-001, SC-002):
// the check step on the started system as a seeded data steward. The four files of the pack are staged in the key's load order
// and checked; every row's result, match target and conflict line is compared with the answer key, and each test counts the key
// cases it ran and fails when that count is 0. The steps are the steward's clicks, so the test repeats the check door as the web app does.
// A "checked" row has not been loaded: its `outcome` is set only when the check itself rejected it (loading is T043's).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { rowsOf } from "../support/register-pack";
import {
  answerKey, callMigration, checkUntilDone, conflictsOfBatch, generatedFile, networkSteward, rowsOfBatch, stageCsv, stageWorkbook,
  type KeyRow, type RowReply,
} from "../helpers/migration-batches";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const MASTER_PATH = "SE contacts/se-master-contacts.xlsx";
interface SeedTable { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
const masterTable = (JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: SeedTable[] } }> })
  .records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];

const steward = networkSteward();
const batchesInLoadOrder = [...answerKey.batches].sort((first, second) => first.loadOrder - second.loadOrder);
const hubContacts = rowsOf("contacts");
const hubAccounts = rowsOf("accounts");
const lower = (value: unknown) => String(value ?? "").trim().toLowerCase();

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const workbooks = { get mock() { return system.notesWorkbooks.workbooks.mock; }, get runId() { return system.notesWorkbooks.workbooks.runId; } };

/** Stages the pack's four files in the key's load order (the spreadsheet is a copy in the steward's own drive), then checks each in the same order. */
async function stageAndCheckEveryFile(): Promise<Map<string, string>> {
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
  return batchOf;
}

/** The hub record a staged row names: the person with the same work email, else the same full name; an organisation by name. */
function hubRecordOf(file: string, data: Record<string, string | null>): string | undefined {
  if (file.includes("organisations")) return hubAccounts.find((account) => lower(account.name) === lower(data.name))?.accountid as string | undefined;
  const byEmail = hubContacts.find((contact) => data.workEmail && lower(contact.emailaddress1) === lower(data.workEmail));
  const byName = hubContacts.find((contact) => lower(contact.fullname) === lower(`${data.givenName} ${data.familyName}`));
  return (byEmail ?? byName)?.contactid as string | undefined;
}

describe("TS-07 TS-08 TS-09 the check step on the pack's files, against the answer key", () => {
  let batchOf: Map<string, string>;
  let heldBefore = "";
  const read = new Map<string, RowReply[]>();
  const heldValues = () => JSON.stringify([system.records.readRows("contacts"), system.records.readRows("accounts")]);

  beforeAll(async () => {
    system.records.reset();
    heldBefore = heldValues();
    batchOf = await stageAndCheckEveryFile();
    for (const [file, batchId] of batchOf) read.set(file, (await rowsOfBatch(system, steward, batchId)).rows);
  }, 300_000);

  const keyCases = (): Array<{ key: KeyRow; row: RowReply }> =>
    answerKey.migrationRows.map((key) => ({ key, row: read.get(key.file)!.find((candidate) => candidate.rowNumber === key.rowNumber)! }));

  it("fs_mig_02 every key row has a staged row, and the case count is above 0", () => {
    expect(answerKey.migrationRows.length).toBeGreaterThan(0);
    for (const { key, row } of keyCases()) expect(row, `${key.file} row ${key.rowNumber}`).toBeDefined();
  });

  it("fs_mig_02 every row's checkResult, exceptionReason, outcome and reason equal the key (leavers, scope, required fields, misspelt organisations)", () => {
    let ran = 0;
    for (const { key, row } of keyCases()) {
      const where = `${key.file} ${key.sourceKey}`;
      // A row the check rejected is listed with the exceptions but needs no action; a row that passed has no outcome until it is loaded.
      if (key.expectedCheck === "rejected") {
        expect([row.checkResult, row.exceptionReason, row.outcome, row.reason], where).toEqual(["exception", null, "rejected", key.expectedReason]);
        expect(row.actions, where).toEqual([]);
      } else if (key.expectedCheck === "exception") {
        expect([row.checkResult, row.exceptionReason, row.outcome, row.reason], where).toEqual(["exception", key.expectedExceptionReason, null, null]);
      } else {
        expect([row.checkResult, row.exceptionReason, row.outcome, row.reason], where).toEqual(["passed", null, null, null]);
      }
      ran += 1;
    }
    expect(ran).toBe(answerKey.migrationRows.length);
    expect(ran).toBeGreaterThan(0);
    expect(new Set(answerKey.migrationRows.map((key) => key.expectedReason)).size, "the key plants more than one rejection reason").toBeGreaterThan(2);
  });

  it("fs_mig_02 each duplicate plant is matches-record with the key's target, and a row with no match is new", () => {
    let duplicates = 0;
    for (const { key, row } of keyCases().filter(({ key }) => key.expectedCheck === "passed")) {
      const where = `${key.file} ${key.sourceKey}`;
      if (key.mergeTargetKey === null) {
        expect(row.matchResult, where).toEqual({ kind: "new" });
        continue;
      }
      expect(row.matchResult?.kind, where).toBe("matches-record");
      expect(row.matchResult?.target, where).toBe(hubRecordOf(key.file, row.rowData));
      expect(row.matchResult?.target, `${where} names a hub record`).toBeTruthy();
      expect(row.matchResult?.targetName, where).toBeTruthy();
      duplicates += 1;
    }
    expect(duplicates).toBeGreaterThan(0);
  });

  it("fs_mig_02 an ambiguous duplicate is an exception for the steward, with no single target proposed", () => {
    const ambiguous = keyCases().filter(({ key }) => key.expectedExceptionReason === "duplicate-ambiguous");
    expect(ambiguous.length).toBeGreaterThan(0);
    for (const { row } of ambiguous) {
      expect(row.exceptionReason).toBe("duplicate-ambiguous");
      expect(row.matchResult?.target).toBeUndefined();
      expect(row.actions).toEqual(["merge", "reject"]);
    }
  });

  it("fs_mig_04 the conflict report lists exactly the key's lines for every disagree plant, and nothing for a value that fills an empty field", async () => {
    let expectedLines = 0;
    for (const batch of answerKey.batches) {
      const wanted = answerKey.migrationRows.filter((key) => key.file === batch.file);
      const { lines } = await conflictsOfBatch(system, steward, batchOf.get(batch.file)!);
      const rows = read.get(batch.file)!;
      const wantedCount = wanted.reduce((sum, key) => sum + key.conflictLines.length, 0);
      expect(lines.length, `${batch.file} has exactly the key's lines`).toBe(wantedCount);
      for (const key of wanted) {
        const rowId = rows.find((row) => row.rowNumber === key.rowNumber)!.id;
        for (const wantedLine of key.conflictLines) {
          const found = lines.find((line) => line.row === rowId && line.field === wantedLine.field);
          expect(found, `${key.sourceKey} ${wantedLine.field}`).toBeDefined();
          expect(found).toMatchObject({ spreadsheetValue: wantedLine.spreadsheetValue, ariaValue: wantedLine.ariaValue, hubValue: wantedLine.hubValue, kept: wantedLine.kept, recordKind: "person" });
          expectedLines += 1;
        }
      }
      // The ARIA phone numbers fill hub fields that are empty: they are loaded, not listed.
      expect(lines.filter((line) => line.field === "workPhone"), `${batch.file} lists no gap-fill`).toEqual([]);
    }
    expect(expectedLines).toBeGreaterThan(0);
  });

  it("fs_mig_04 no held value of a hub record changes while checking (the store is read before and after)", () => {
    expect(heldBefore.length).toBeGreaterThan(2);
    expect(heldValues()).toBe(heldBefore);
  });
});

describe("TS-07 a duplicate inside one batch", () => {
  beforeEach(() => { system.records.reset(); });

  it("fs_mig_02 the later row matches the earlier row of the same batch and the earlier one is new", async () => {
    const header = "ContactId,FirstName,LastName,Organisation,Email\n";
    const text = `${header}ARIA-X-1,Mira,Valtrenne,City and Environment Directorate,mira.valtrenne@gov-sim.example\nARIA-X-2,Mira,Valtrenne,City and Environment Directorate,mira.valtrenne@gov-sim.example\n`;
    const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", text);
    await checkUntilDone(system, steward, batchId);
    const { rows } = await rowsOfBatch(system, steward, batchId);
    expect(rows).toHaveLength(2);
    expect(rows[0].matchResult).toEqual({ kind: "new" });
    expect(rows[1].checkResult).toBe("passed");
    expect(rows[1].matchResult).toEqual({ kind: "matches-row", target: rows[0].id, reason: "same-work-email" });
  }, 60_000);
});

describe("TS-07 the check runs in bounded steps on the steward's click (ADR-F033-01)", () => {
  beforeEach(() => { system.records.reset(); });
  const header = "ContactId,FirstName,LastName,Organisation\n";
  const sixtyPeople = Array.from({ length: 60 }, (_, index) => `ARIA-B-${index + 1},Vera${index + 1},Quillon${index + 1},City and Environment Directorate`).join("\n");

  it("fs_mig_02 a call checks at most 50 rows, the next finishes the rest, and a checked batch refuses a further check", async () => {
    const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", `${header}${sixtyPeople}\n`);
    const first = await callMigration(system, steward, "POST", `/batches/${batchId}/check`);
    expect(first.status, first.text).toBe(200);
    expect(first.body).toMatchObject({ status: "checking", done: 50, remaining: 10 });
    const second = await callMigration(system, steward, "POST", `/batches/${batchId}/check`);
    expect(second.body).toMatchObject({ status: "checked", done: 60, remaining: 0 });
    const third = await callMigration(system, steward, "POST", `/batches/${batchId}/check`);
    expect(third.status).toBe(409);
    expect(third.body.detail).toBe("wrong_status");
  }, 120_000);

  it("fs_mig_02 a repeat with the same Idempotency-Key gets the kept reply and checks nothing more", async () => {
    const batchId = await stageCsv(system, steward, "aria-people", "aria-people.csv", `${header}${sixtyPeople}\n`);
    const key = crypto.randomUUID();
    const first = await callMigration(system, steward, "POST", `/batches/${batchId}/check`, { key });
    const repeat = await callMigration(system, steward, "POST", `/batches/${batchId}/check`, { key });
    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual(first.body);
    const { rows } = await rowsOfBatch(system, steward, batchId);
    expect(rows.filter((row) => row.checkResult !== "unchecked")).toHaveLength(50);
  }, 120_000);
});

/**
 * Gives the data steward the column profile, or takes it away, the way a person does: the setting `access.columnProfileRoles`,
 * changed by a hub administrator. (The records mock's per-user switch only changes what the store itself returns; the
 * backend decides what a steward sees from the setting, so that switch cannot stand in for it.)
 */
async function setStewardColumnProfile(holds: boolean): Promise<void> {
  const admin = seededUsers().find((user) => user.roles.includes("hub_administrator"));
  if (!admin) throw new Error("The pack has no hub administrator.");
  const token = await system.tokenFor(admin.hubUserId);
  const view = (await callBackend(system, token, "GET", "/api/v1/access/settings")).body as { settings: Record<string, string[]>; versions: Record<string, string> };
  const others = view.settings["access.columnProfileRoles"].filter((role) => role !== "data_steward");
  const changed = await callBackend(system, token, "PUT", "/api/v1/access/settings/access.columnProfileRoles", {
    body: { value: holds ? [...others, "data_steward"] : others }, headers: { "if-match": view.versions["access.columnProfileRoles"], "idempotency-key": crypto.randomUUID() },
  });
  expect(changed.status, changed.text).toBe(200);
}

describe("TS-09 an opinion value is hidden from a user without the column profile (NFR-PRV-04, FS-ACC-05)", () => {
  beforeEach(() => { system.records.reset(); });
  afterAll(async () => { await setStewardColumnProfile(false); });

  it("fs_acc_05 the history notes are null and named in maskedFields without the profile, and shown with it", async () => {
    const historyFile = answerKey.batches.find((batch) => batch.file === "aria-history.csv")!;
    const batchId = await stageCsv(system, steward, historyFile.templateCode, historyFile.file, generatedFile(historyFile.file));
    await setStewardColumnProfile(true);
    const shown = (await rowsOfBatch(system, steward, batchId)).rows;
    expect(shown.length).toBeGreaterThan(0);
    for (const row of shown) {
      expect(row.rowData.notes, `row ${row.rowNumber}`).toBeTruthy();
      expect(row.maskedFields).toEqual([]);
    }
    await setStewardColumnProfile(false);
    const hidden = await rowsOfBatch(system, steward, batchId);
    for (const row of hidden.rows) {
      expect(row.rowData.notes, `row ${row.rowNumber}`).toBeNull();
      expect(row.maskedFields).toContain("notes");
    }
    // The text of the opinion never leaves the backend: no reply holds any shown value.
    for (const row of shown) expect(hidden.texts.join(""), `row ${row.rowNumber}`).not.toContain(row.rowData.notes as string);
  }, 120_000);
});
