// F-033 T035 (TS-05, TS-06; FR-001, FR-003, FR-008, FS-MIG-01, FS-DM-07, NFR-DAT-06, NFR-PRV-02, US1-s1, US1-s10): staging
// an ARIA CSV file through `startMigrationBatch` on the started system, as a seeded data steward. Expected counts come
// from the answer key's reconciliation (source rows per file) and the default templates; nothing is typed in by hand.
// The workbook cases (the master spreadsheet, 2,000 and 2,001 rows, the 3-second budget, own-drive reads) put a copy of
// the file in the steward's drive through the mock's scenario seam `placeTable`, because the seed holds it in the S&E lead's.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_MAPPING_TEMPLATES } from "../../services/bff/src/migration/migration-settings";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";

interface KeyBatch { file: string; templateCode: string; reconciliation: Array<{ table: string; sourceRows: number }> }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/migration-answer-key.json", "utf8")) as { batches: KeyBatch[] };
const ariaBatches = key.batches.filter((batch) => batch.file.endsWith(".csv"));
const csvText = (file: string) => readFileSync(`data/synthetic/generated/migration/${file}`, "utf8");

const steward = seededUsers().find((user) => user.roles.includes("data_steward") && user.scopes.includes("network"));
if (!steward) throw new Error("The pack has no data steward in the network scope.");

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const start = async (body: unknown) =>
  callBackend(system, await system.tokenFor(steward.hubUserId), "POST", "/api/v1/migration/batches", { body, headers: { "idempotency-key": crypto.randomUUID() } });
const csvBody = (templateCode: string, fileName: string, text: string) => ({ templateCode, scope: "network", sensitivity: "general", csv: { fileName, text } });
const storedBatches = () => system.records.readRows("srih_migrationbatches");
const storedRows = () => system.records.readRows("srih_migrationrows");

describe("T035 staging an ARIA file (FR-001, FR-003)", () => {
  it.each(ariaBatches.map((batch) => [batch.file, batch] as const))("fs_mig_01 %s gives one batch with the key's row count and only mapped fields", async (file, batch) => {
    const template = DEFAULT_MAPPING_TEMPLATES.find((candidate) => candidate.code === batch.templateCode)!;
    const reply = await start(csvBody(batch.templateCode, file, csvText(file)));
    expect(reply.status, reply.text).toBe(201);
    // The file's own rows are the first table's source rows; a history file's second table (links) counts links, not rows.
    const expectedRows = batch.reconciliation[0].sourceRows;
    expect(reply.body.rowCount).toBe(expectedRows);
    expect(storedBatches()).toHaveLength(1);
    expect(storedRows()).toHaveLength(expectedRows);

    const header = csvText(file).split(/\r?\n/, 1)[0].split(",");
    const mapped = [template.keyColumn, ...template.columns.map((column) => column.sourceColumn)];
    const discarded = header.filter((name) => !mapped.includes(name));
    expect([...reply.body.discardedColumns].sort()).toEqual([...discarded].sort());
    // Raw scan: no discarded column name and no value from a discarded column is anywhere in the store.
    const everything = JSON.stringify([storedBatches(), storedRows()]);
    for (const name of discarded) expect(everything, `column ${name} stored`).not.toContain(`"${name}"`);
    expect(everything).not.toContain("SIMULATED NOT A NUMBER");
  });

  it("fs_mig_01 an empty file answers 400 naming file and creates no batch", async () => {
    const reply = await start(csvBody("aria-people", "aria-people.csv", "x"));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("file");
    expect(storedBatches()).toHaveLength(0);
  });

  it("fs_mig_01 a file missing a required column answers 400 naming file and creates no batch", async () => {
    const reply = await start(csvBody("aria-people", "aria-people.csv", "ContactId,FirstName\nARIA-P-001,Cecily\n"));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("file");
    expect(storedBatches()).toHaveLength(0);
  });

  it("fs_mig_01 a body of 2,100,001 characters answers 413 and creates no batch", async () => {
    const token = await system.tokenFor(steward.hubUserId);
    const reply = await callBackend(system, token, "POST", "/api/v1/migration/batches", { rawBody: " ".repeat(2_100_001), headers: { "idempotency-key": crypto.randomUUID() } });
    expect(reply.status).toBe(413);
    expect(storedBatches()).toHaveLength(0);
  });

  describe("the S&E master spreadsheet, a workbook table in the steward's own drive (FR-003, FS-MIG-01, NFR-SEC-D03)", () => {
    const MASTER_PATH = "SE contacts/se-master-contacts.xlsx";
    const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: SeedTable[] } }> };
    interface SeedTable { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
    const masterTable = seed.records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];
    const masterKey = key.batches.find((batch) => batch.file === "se-master-contacts.xlsx")!;
    // Read when a test runs: the system is started in beforeAll, after this block is declared.
    const workbooks = { get mock() { return system.notesWorkbooks.workbooks.mock; }, get runId() { return system.notesWorkbooks.workbooks.runId; } };
    const otherSteward = seededUsers().find((user) => user.roles.includes("data_steward") && user.scopes.includes("retail-facing") && !user.scopes.includes("network"));

    // The seed holds the file in the S&E lead's drive; the steward works on a copy in their own, as a person would.
    const placeMaster = () => workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, MASTER_PATH, masterTable);
    const startWorkbook = (path: string, table: string, as = steward, scope = "network") =>
      (async () => callBackend(system, await system.tokenFor(as.hubUserId), "POST", "/api/v1/migration/batches", {
        body: { templateCode: "se-contacts", scope, sensitivity: "general", workbook: { path, table } }, headers: { "idempotency-key": crypto.randomUUID() },
      }))();
    beforeEach(() => { workbooks.mock.resetRun(workbooks.runId); });

    it("fs_mig_01 stages the Contacts table with the key's row count, discarding Comments and Status colour", async () => {
      placeMaster();
      const reply = await startWorkbook(MASTER_PATH, "Contacts");
      expect(reply.status, reply.text).toBe(201);
      expect(reply.body.rowCount).toBe(masterKey.reconciliation[0].sourceRows);
      expect(storedRows()).toHaveLength(masterKey.reconciliation[0].sourceRows);
      expect([...reply.body.discardedColumns].sort()).toEqual(["Comments", "Status colour"]);
      // Raw scan: neither column's name nor any of its cell values is in the store, a response or the workbooks mock log.
      const everything = JSON.stringify([storedBatches(), storedRows(), reply.body, workbooks.mock.requestLog(workbooks.runId)]);
      const commentIndex = masterTable.columns.indexOf("Comments");
      const colourIndex = masterTable.columns.indexOf("Status colour");
      for (const row of masterTable.rows) {
        if (typeof row[commentIndex] === "string" && row[commentIndex].length > 3) expect(everything).not.toContain(row[commentIndex] as string);
      }
      // The names are told to the steward in `discardedColumns`; no row and no log line carries them.
      expect(JSON.stringify([storedRows(), workbooks.mock.requestLog(workbooks.runId)])).not.toMatch(/Comments|Status colour/);
      for (const row of masterTable.rows) {
        if (typeof row[colourIndex] === "string" && row[colourIndex].length > 3) expect(JSON.stringify(storedRows())).not.toContain(`"${row[colourIndex]}"`);
      }
    });

    it("ns_sec_d03 reads only under the steward's own drive, and another steward naming the same path gets the missing-file 404", async () => {
      placeMaster();
      expect((await startWorkbook(MASTER_PATH, "Contacts")).status).toBe(201);
      const readers = new Set(workbooks.mock.requestLog(workbooks.runId).map((entry) => entry.userId));
      expect([...readers]).toEqual([steward.hubUserId]);

      expect(otherSteward, "the pack has a retail-facing-only data steward").toBeDefined();
      const hidden = await startWorkbook(MASTER_PATH, "Contacts", otherSteward!, "retail-facing");
      const missing = await startWorkbook("SE contacts/no-such-file.xlsx", "Contacts", otherSteward!, "retail-facing");
      expect(hidden.status).toBe(404);
      expect({ ...hidden.body, requestId: undefined }).toEqual({ ...missing.body, requestId: undefined });
      expect(storedBatches()).toHaveLength(1);
    });

    const tableOf = (rowCount: number): SeedTable => ({
      sheet: "Contacts", name: "Contacts", columns: ["Row", "First name", "Surname", "Organisation"],
      rows: Array.from({ length: rowCount }, (_, index) => [`R${index + 1}`, "Sam", `Test${index + 1}`, "City and Environment Directorate"]),
    });

    it("edge: a 2,000-row table is accepted within the 3-second page budget and row 2,000 is stored; 2,001 rows answer 400 and stage nothing", async () => {
      workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, "Big/big.xlsx", tableOf(2000));
      const startedAt = Date.now();
      const accepted = await startWorkbook("Big/big.xlsx", "Contacts");
      expect(Date.now() - startedAt).toBeLessThan(3000);
      expect(accepted.status, accepted.text).toBe(201);
      expect(accepted.body.rowCount).toBe(2000);
      expect(Math.max(...storedRows().map((row) => Number(row.srih_rownumber)))).toBe(2000);

      system.records.reset();
      workbooks.mock.placeTable(workbooks.runId, steward.hubUserId, "Big/bigger.xlsx", tableOf(2001));
      const refused = await startWorkbook("Big/bigger.xlsx", "Contacts");
      expect(refused.status).toBe(400);
      expect(refused.body.field).toBe("file");
      expect(storedBatches()).toHaveLength(0);
    }, 30_000);
  });

  it("edge: 1,000 rows are accepted and row 1,000 is stored; 1,001 rows answer 400 and stage nothing", async () => {
    const header = "ContactId,FirstName,LastName,Organisation\n";
    const rows = (count: number) => Array.from({ length: count }, (_, index) => `ARIA-P-${index + 1},Sam,Test${index + 1},City and Environment Directorate`).join("\n");
    const accepted = await start(csvBody("aria-people", "big.csv", `${header}${rows(1000)}\n`));
    expect(accepted.status, accepted.text).toBe(201);
    expect(accepted.body.rowCount).toBe(1000);
    expect(Math.max(...storedRows().map((row) => Number(row.srih_rownumber)))).toBe(1000);
    system.records.reset();
    const refused = await start(csvBody("aria-people", "big.csv", `${header}${rows(1001)}\n`));
    expect(refused.status).toBe(400);
    expect(storedBatches()).toHaveLength(0);
  });
});
