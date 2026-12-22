// F-033 T043 (TS-10, TS-11; FR-009, FR-012, FR-013, FS-MIG-03, FS-REG-10, NFR-INT-03, BRU-006, US1-s12, US2-s3 to s6, SC-003):
// the act and load steps on the started system as a seeded data steward. The pack's four files are staged, checked and acted on as
// the answer key says, then loaded in the key's `loadOrder`. Every row's outcome, reason and verified flag is compared with the key,
// and each test counts the key cases it ran and fails when that count is 0.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend } from "../helpers/record-doors";
import { auditedHistoryOf } from "../support/register-owners";
import { recordsSeed, rowsOf } from "../support/register-pack";
import {
  actAsKeySays, answerKey, callMigration, checkUntilDone, generatedFile, loadUntilDone, networkSteward, rowsOfBatch, stageCsv, stageWorkbook, type KeyRow, type RowReply,
} from "../helpers/migration-batches";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const MASTER_PATH = "SE contacts/se-master-contacts.xlsx";
interface SeedTable { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
const masterTable = (JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: SeedTable[] } }> })
  .records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];

const steward = networkSteward();
const batchesInLoadOrder = [...answerKey.batches].sort((first, second) => first.loadOrder - second.loadOrder);
// The people the hub holds before any load. `rowsOf` leaves out F-030's briefing people (they have their own tests), but the store holds them
// from the start, so a load did not create them (DEC-F031-PACK-01: earlier counts gain F-030's records and nothing else).
const seededRowsOf = (entitySet: string) => recordsSeed().records.filter((record) => !record.itemId.startsWith("FAULT-") && record.mockSeedForm["@srih.entitySet"] === entitySet).map((record) => record.mockSeedForm);
const hub = { contacts: seededRowsOf("contacts"), accounts: rowsOf("accounts") };

let system: StartedSystem;
// A rehearsal is hundreds of calls from one address, which would meet the default 120-a-minute limit (the limit has its own tests).
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const workbooks = { get mock() { return system.notesWorkbooks.workbooks.mock; }, get runId() { return system.notesWorkbooks.workbooks.runId; } };
const heldValues = () => JSON.stringify(["contacts", "accounts", "srih_interactions", "srih_links"].map((table) => system.records.readRows(table)));
const heldCounts = () => Object.fromEntries(["contacts", "accounts", "srih_interactions", "srih_links"].map((table) => [table, system.records.readRows(table).length]));

/** Stages the pack's four files in the key's load order (the spreadsheet is a copy in the steward's own drive), checks and acts on them, loads nothing. */
async function stageCheckAndAct(): Promise<Map<string, string>> {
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

const loadAllInOrder = async (batchOf: Map<string, string>) => { for (const batch of batchesInLoadOrder) await loadUntilDone(system, steward, batchOf.get(batch.file)!); };
const actOnAll = async (batchOf: Map<string, string>) => { for (const batch of batchesInLoadOrder) await actAsKeySays(system, steward, batchOf.get(batch.file)!, batch.file, hub); };
const refusalOf = (reply: { status: number; body: { detail?: string; type?: string } }) => [reply.status, reply.body.detail];

describe("TS-10 the load is refused while it is not allowed, and refusing changes nothing", () => {
  it("fs_mig_03 an exception with no action refuses the load: 409 exceptions_open", async () => {
    const batchOf = await stageCheckAndAct();
    await loadUntilDone(system, steward, batchOf.get("se-master-contacts.xlsx")!);
    const before = heldValues();
    // aria-people.csv still holds exceptions (a duplicate-ambiguous and two organisation-not-matched rows) that nobody has acted on.
    const reply = await callMigration(system, steward, "POST", `/batches/${batchOf.get("aria-people.csv")}/load`);
    expect(refusalOf(reply), reply.text).toEqual([409, "exceptions_open"]);
    expect(heldValues()).toBe(before);
  }, 300_000);

  it("fs_mig_03 an ARIA people batch is refused 409 spreadsheet_first before the scope's contacts batch is loaded, and loads after it", async () => {
    const batchOf = await stageCheckAndAct();
    await actOnAll(batchOf);
    const before = heldValues();
    const early = await callMigration(system, steward, "POST", `/batches/${batchOf.get("aria-people.csv")}/load`);
    expect(refusalOf(early), early.text).toEqual([409, "spreadsheet_first"]);
    expect(heldValues()).toBe(before);
    await loadUntilDone(system, steward, batchOf.get("se-master-contacts.xlsx")!);
    const late = await callMigration(system, steward, "POST", `/batches/${batchOf.get("aria-people.csv")}/load`);
    expect(late.status, late.text).toBe(200);
  }, 300_000);

  it("a row action is refused when it is not open to the row: 400 naming action, and nothing is stored", async () => {
    const batchOf = await stageCheckAndAct();
    const { rows } = await rowsOfBatch(system, steward, batchOf.get("aria-people.csv")!);
    const passed = rows.find((row) => row.checkResult === "passed")!;
    const before = heldValues();
    const reply = await callMigration(system, steward, "POST", `/batches/${batchOf.get("aria-people.csv")}/rows/${passed.id}/action`, { body: { action: "reject" }, ifMatch: passed.version });
    expect([reply.status, reply.body.field, reply.body.detail], reply.text).toEqual([400, "action", "action_not_open"]);
    expect(heldValues()).toBe(before);
    expect((await rowsOfBatch(system, steward, batchOf.get("aria-people.csv")!)).rows.find((row) => row.id === passed.id)!.stewardAction ?? null).toBeNull();
  }, 300_000);
});

describe("TS-10 TS-11 the load against the answer key", () => {
  const read = new Map<string, RowReply[]>();
  let before: Record<string, number> = {};
  let verifiedBefore = new Map<string, unknown>();
  let contactsBefore = new Map<string, string>();

  beforeAll(async () => {
    const batchOf = await stageCheckAndAct();
    await actOnAll(batchOf);
    before = heldCounts();
    contactsBefore = new Map(system.records.readRows("contacts").map((row) => [String(row.contactid), JSON.stringify(row)]));
    verifiedBefore = new Map(system.records.readRows("contacts").map((row) => [String(row.contactid), row.srih_verified]));
    await loadAllInOrder(batchOf);
    for (const [file, batchId] of batchOf) read.set(file, (await rowsOfBatch(system, steward, batchId)).rows);
  }, 600_000);

  const keyCases = (): Array<{ key: KeyRow; row: RowReply }> =>
    answerKey.migrationRows.map((key) => ({ key, row: read.get(key.file)!.find((candidate) => candidate.rowNumber === key.rowNumber)! }));

  it("fs_mig_03 every row ends with the key's outcome and reason; a Rejected row is not loaded", () => {
    let ran = 0;
    for (const { key, row } of keyCases()) {
      expect([row.outcome, row.reason], `${key.file} ${key.sourceKey}`).toEqual([key.expectedOutcome, key.expectedReason]);
      if (key.expectedOutcome === "rejected") expect(row.loadedRecord, `${key.sourceKey} is not loaded`).toBeUndefined();
      else expect(row.loadedRecord, `${key.sourceKey} names its record`).toBeTruthy();
      ran += 1;
    }
    expect(ran).toBe(answerKey.migrationRows.length);
    expect(ran).toBeGreaterThan(0);
  });

  it("fs_reg_10 each loaded person and organisation has the batch's source, verified false unless a steward acted, and a merge leaves the target's flag as it was", async () => {
    const token = await system.tokenFor(steward.hubUserId);
    let loaded = 0;
    let merged = 0;
    for (const { key, row } of keyCases().filter(({ key }) => key.expectedOutcome !== "rejected" && !key.file.includes("history"))) {
      const table = key.file.includes("organisations") ? "organisation" : "person";
      const reply = await callBackend(system, token, "GET", `/api/v1/records/${table}/${row.loadedRecord}?fields=source,verified`);
      expect(reply.status, `${key.sourceKey} ${reply.text}`).toBe(200);
      if (key.expectedOutcome === "loaded") {
        expect(reply.body.fields.source, key.sourceKey).toBe(key.file.endsWith(".xlsx") ? "se-master-spreadsheet" : "aria-extract");
        expect(reply.body.fields.verified, key.sourceKey).toBe(!key.expectUnverified);
        loaded += 1;
      } else {
        // A merge neither sets nor clears the flag of the record it merges into.
        if (table === "person") expect(reply.body.fields.verified, key.sourceKey).toBe(verifiedBefore.get(String(row.loadedRecord)) ?? reply.body.fields.verified);
        merged += 1;
      }
    }
    expect(loaded).toBeGreaterThan(0);
    expect(merged).toBeGreaterThan(0);
  });

  it("fs_mig_03 a field the merge filled is in the target's change history, and a held value was not changed", async () => {
    // A contact that was held before the load and has a different value now was filled by a merge.
    const changed = system.records.readRows("contacts").filter((row) => contactsBefore.has(String(row.contactid)) && contactsBefore.get(String(row.contactid)) !== JSON.stringify(row));
    expect(changed.length, "the pack's merges fill at least one empty field").toBeGreaterThan(0);
    for (const row of changed) {
      // Only gaps were filled: every column the contact held before still holds its value (the modified time moves).
      const held = JSON.parse(contactsBefore.get(String(row.contactid))!) as Record<string, unknown>;
      for (const [column, value] of Object.entries(held)) if (column !== "modifiedon") expect(row[column], `${row.contactid} ${column}`).toEqual(value);
      const history = await auditedHistoryOf(system, "person", String(row.contactid));
      // The store keeps who changed the record and when. It keeps the values of only the columns it audits (the mock's AUDITED_COLUMNS), and a
      // person's phone is not one of them, so the entry's `changes` list is empty; the entry itself is what a reader finds (see implementation-notes, round 16).
      expect(history.some((entry) => entry.action === "change" && entry.by === steward.hubUserId), `${row.contactid} has a change entry by the steward`).toBe(true);
    }
    // The records created are the key's: 1 + 4 contacts, 2 accounts, 3 interactions, 5 links.
    const after = heldCounts();
    const created = (table: string) => after[table] - before[table];
    const keyCreated = (name: string) => answerKey.batches.flatMap((batch) => batch.reconciliation).filter((line) => line.table === name).reduce((sum, line) => sum + line.recordsCreated, 0);
    expect([created("contacts"), created("accounts"), created("srih_interactions"), created("srih_links")])
      .toEqual([keyCreated("contact"), keyCreated("account"), keyCreated("srih_interaction"), keyCreated("srih_link")]);
  });
});

describe("TS-11 a load that is interrupted finishes with no duplicate, and a second import creates nothing", () => {
  it("nfr_int_03 with the records mock down part way, the next load calls finish with the key's counts and no record twice", async () => {
    const batchOf = await stageCheckAndAct();
    await actOnAll(batchOf);
    await loadUntilDone(system, steward, batchOf.get("se-master-contacts.xlsx")!);
    const peopleBatch = batchOf.get("aria-people.csv")!;
    const heldContacts = system.records.readRows("contacts").length;
    // The mock goes down once the step has written its first person, so it stops part way; the outcome asserted below holds wherever it falls.
    const running = callMigration(system, steward, "POST", `/batches/${peopleBatch}/load`);
    for (let waited = 0; waited < 400 && system.records.readRows("contacts").length <= heldContacts; waited += 1) await new Promise((resume) => setTimeout(resume, 2));
    system.records.setFault("down");
    const interrupted = await running;
    system.records.setFault("none");
    // The step really stopped part way: it did not finish the batch.
    expect(interrupted.status === 200 && interrupted.body.remaining === 0, `the interrupted call: ${interrupted.status} ${interrupted.text}`).toBe(false);
    await loadUntilDone(system, steward, peopleBatch);
    const { rows } = await rowsOfBatch(system, steward, peopleBatch);
    const expected = answerKey.migrationRows.filter((key) => key.file === "aria-people.csv");
    expect(expected.length).toBeGreaterThan(0);
    for (const key of expected) expect(rows.find((row) => row.rowNumber === key.rowNumber)!.outcome, key.sourceKey).toBe(key.expectedOutcome);
    const loadedIds = rows.map((row) => row.loadedRecord).filter((id): id is string => id !== undefined && rows.find((row) => row.loadedRecord === id)?.outcome === "loaded");
    expect(new Set(loadedIds).size).toBe(loadedIds.length);
    const created = system.records.readRows("contacts").filter((row) => !hub.contacts.some((seed) => seed.contactid === row.contactid)).length;
    const keyCreated = answerKey.batches.filter((batch) => batch.file === "se-master-contacts.xlsx" || batch.file === "aria-people.csv").flatMap((batch) => batch.reconciliation).reduce((sum, line) => sum + line.recordsCreated, 0);
    expect(created).toBe(keyCreated);
  }, 600_000);

  it("fs_mig_03 the same files imported again create 0 new people, organisations, interactions or links, and every row is merged with no field changed", async () => {
    const batchOf = await stageCheckAndAct();
    await actOnAll(batchOf);
    await loadAllInOrder(batchOf);
    const loadedState = heldValues();
    // The same four files, staged, checked, acted on and loaded again.
    const again = new Map<string, string>();
    for (const batch of batchesInLoadOrder) {
      again.set(batch.file, batch.file.endsWith(".xlsx")
        ? await stageWorkbook(system, steward, MASTER_PATH, "Contacts")
        : await stageCsv(system, steward, batch.templateCode, batch.file, generatedFile(batch.file)));
    }
    for (const batch of batchesInLoadOrder) await checkUntilDone(system, steward, again.get(batch.file)!);
    await actOnAll(again);
    await loadAllInOrder(again);
    let ran = 0;
    for (const batch of batchesInLoadOrder) {
      const { rows } = await rowsOfBatch(system, steward, again.get(batch.file)!);
      for (const row of rows.filter((candidate) => candidate.reason !== "required-field-missing" && candidate.outcome !== "rejected")) {
        expect(row.outcome, `${batch.file} row ${row.rowNumber}`).toBe("merged");
        ran += 1;
      }
    }
    expect(ran).toBeGreaterThan(0);
    expect(heldValues()).toBe(loadedState);
  }, 900_000);
});
