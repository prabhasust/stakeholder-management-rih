// F-033 T036 (TS-07, TS-08, TS-09): what the check and secrecy tests do on the started system as a seeded data steward:
// stage a file, run the check steps until none are left, and read the rows and the conflict report back through the doors.
// Test-only. The key's file names, template codes and load order come from the answer key, never typed in by hand.
import { readFileSync } from "node:fs";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "./record-doors";
import type { StartedSystem } from "./started-system";

export interface KeyReconciliationLine { table: string; sourceRows: number; loaded: number; merged: number; rejected: number; recordsCreated: number }
export interface KeyBatch { file: string; templateCode: string; loadOrder: number; reconciliation: KeyReconciliationLine[] }
export interface KeyConflictLine { field: string; spreadsheetValue?: string | null; ariaValue?: string | null; hubValue?: string | null; kept: string }
export interface KeyRow {
  file: string; rowNumber: number; sourceKey: string; plantKind: string; expectedCheck: "passed" | "exception" | "rejected";
  expectedExceptionReason?: string; expectedOutcome: string; expectedReason: string | null; mergeTargetKey: string | null; conflictLines: KeyConflictLine[]; expectUnverified?: boolean; stewardActionInTest?: string | null;
}

export const answerKey = JSON.parse(readFileSync("data/synthetic/answer-key/migration-answer-key.json", "utf8")) as { batches: KeyBatch[]; migrationRows: KeyRow[] };
export const generatedFile = (file: string): string => readFileSync(`data/synthetic/generated/migration/${file}`, "utf8");

export const networkSteward = (): SeededUser => {
  const found = seededUsers().find((user) => user.roles.includes("data_steward") && user.scopes.includes("network"));
  if (!found) throw new Error("The pack has no data steward in the network scope.");
  return found;
};

/** One call to a migration door as a seeded user. A change carries a new Idempotency-Key unless the test gives one. */
export async function callMigration(system: StartedSystem, user: SeededUser, method: "GET" | "POST", path: string, options: { body?: unknown; key?: string; ifMatch?: string } = {}): Promise<DoorReply> {
  const token = await system.tokenFor(user.hubUserId);
  const headers = method === "POST"
    ? { "idempotency-key": options.key ?? crypto.randomUUID(), ...(options.ifMatch === undefined ? {} : { "if-match": options.ifMatch }) }
    : undefined;
  return callBackend(system, token, method, `/api/v1/migration${path}`, { body: options.body, headers });
}

export async function stageCsv(system: StartedSystem, user: SeededUser, templateCode: string, fileName: string, text: string): Promise<string> {
  const reply = await callMigration(system, user, "POST", "/batches", { body: { templateCode, scope: "network", sensitivity: "general", csv: { fileName, text } } });
  if (reply.status !== 201) throw new Error(`staging ${fileName} answered ${reply.status}: ${reply.text}`);
  return reply.body.id as string;
}

export async function stageWorkbook(system: StartedSystem, user: SeededUser, path: string, table: string): Promise<string> {
  const reply = await callMigration(system, user, "POST", "/batches", { body: { templateCode: "se-contacts", scope: "network", sensitivity: "general", workbook: { path, table } } });
  if (reply.status !== 201) throw new Error(`staging ${path} answered ${reply.status}: ${reply.text}`);
  return reply.body.id as string;
}

/** Runs the check step until no row is left, as the web app does. Returns every reply, so a test can read the progress. */
export async function checkUntilDone(system: StartedSystem, user: SeededUser, batchId: string): Promise<DoorReply[]> {
  const replies: DoorReply[] = [];
  for (let call = 0; call < 60; call += 1) {
    const reply = await callMigration(system, user, "POST", `/batches/${batchId}/check`);
    replies.push(reply);
    if (reply.status !== 200) throw new Error(`checking answered ${reply.status}: ${reply.text}`);
    if (reply.body.remaining === 0) return replies;
  }
  throw new Error("the check step did not finish in 60 calls");
}

export interface RowReply {
  id: string; version: string; rowNumber: number; stewardAction?: string | null; loadedRecord?: string; verified?: boolean; rowData: Record<string, string | null>; checkResult: string; exceptionReason: string | null;
  matchResult?: { kind: string; target?: string; targetName?: string; reason?: string }; outcome: string | null; reason: string | null; maskedFields: string[]; actions: string[];
}

export async function rowsOfBatch(system: StartedSystem, user: SeededUser, batchId: string): Promise<{ rows: RowReply[]; texts: string[] }> {
  const rows: RowReply[] = [];
  const texts: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await callMigration(system, user, "GET", `/batches/${batchId}/rows?pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    if (reply.status !== 200) throw new Error(`reading rows answered ${reply.status}: ${reply.text}`);
    rows.push(...(reply.body.rows as RowReply[]));
    texts.push(reply.text);
    cursor = reply.body.nextCursor;
  } while (cursor);
  return { rows, texts };
}

export interface LineReply { recordKind: string; record?: string; recordName?: string; row: string; field: string; spreadsheetValue?: string | null; ariaValue?: string | null; hubValue?: string | null; masked?: boolean; kept: string }

export async function conflictsOfBatch(system: StartedSystem, user: SeededUser, batchId: string): Promise<{ lines: LineReply[]; texts: string[] }> {
  const lines: LineReply[] = [];
  const texts: string[] = [];
  let cursor: string | undefined;
  do {
    const reply = await callMigration(system, user, "GET", `/batches/${batchId}/conflicts?pageSize=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`);
    if (reply.status !== 200) throw new Error(`reading conflicts answered ${reply.status}: ${reply.text}`);
    lines.push(...(reply.body.lines as LineReply[]));
    texts.push(reply.text);
    cursor = reply.body.nextCursor;
  } while (cursor);
  return { lines, texts };
}

/** Where the S&E master spreadsheet sits in the steward's drive, and its table as the pack's CON-07 seed holds it. */
export const MASTER_WORKBOOK_PATH = "SE contacts/se-master-contacts.xlsx";
export interface WorkbookTableSeed { name: string; sheet: string; columns: string[]; rows: Array<Array<string | number | boolean | null>> }
export function masterWorkbookTable(): WorkbookTableSeed {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-022.json", "utf8")) as { records: Array<{ itemId: string; realInterfaceForm: { tables: WorkbookTableSeed[] } }> };
  return seed.records.find((record) => record.itemId === "WB-SE-MASTER")!.realInterfaceForm.tables[0];
}

// ---------------------------------------------------------------------------------------------------- T043: act and load

export const lowerText = (value: unknown): string => String(value ?? "").trim().toLowerCase();
const editDistance = (first: string, second: string): number => {
  const row = Array.from({ length: second.length + 1 }, (_, index) => index);
  for (let i = 1; i <= first.length; i += 1) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= second.length; j += 1) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (first[i - 1] === second[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[second.length];
};

/** The hub organisation the steward means by a misspelt name: the closest name by spelling, "&" read as "and". */
export function closestOrganisation(accounts: ReadonlyArray<Record<string, unknown>>, name: string): string {
  const wanted = lowerText(name).replace(/&/g, "and");
  const [best] = [...accounts].sort((first, second) => editDistance(lowerText(first.name), wanted) - editDistance(lowerText(second.name), wanted));
  return best.accountid as string;
}

/** Acts on each row of the batch the key says the steward acts on, as the key says (accept with the closest organisation, merge into the key's target). */
export async function actAsKeySays(
  system: StartedSystem, user: SeededUser, batchId: string, file: string,
  hub: { contacts: ReadonlyArray<Record<string, unknown>>; accounts: ReadonlyArray<Record<string, unknown>> },
): Promise<number> {
  const { rows } = await rowsOfBatch(system, user, batchId);
  let acted = 0;
  for (const key of answerKey.migrationRows.filter((candidate) => candidate.file === file && candidate.stewardActionInTest)) {
    const row = rows.find((candidate) => candidate.rowNumber === key.rowNumber)!;
    const data = row.rowData;
    const body: Record<string, string> = { action: key.stewardActionInTest!, note: `Test steward: ${key.stewardActionInTest}` };
    if (key.stewardActionInTest === "accept") body.chosenOrganisation = closestOrganisation(hub.accounts, data.organisation ?? "");
    if (key.stewardActionInTest === "merge") {
      const byEmail = hub.contacts.find((contact) => data.workEmail && lowerText(contact.emailaddress1) === lowerText(data.workEmail));
      body.mergeTarget = byEmail!.contactid as string;
    }
    const reply = await callMigration(system, user, "POST", `/batches/${batchId}/rows/${row.id}/action`, { body, ifMatch: row.version });
    if (reply.status !== 200) throw new Error(`acting on ${key.sourceKey} answered ${reply.status}: ${reply.text}`);
    acted += 1;
  }
  return acted;
}

/** Runs the load step until no row is left, as the web app does. Returns every reply. */
export async function loadUntilDone(system: StartedSystem, user: SeededUser, batchId: string): Promise<DoorReply[]> {
  const replies: DoorReply[] = [];
  for (let call = 0; call < 90; call += 1) {
    const reply = await callMigration(system, user, "POST", `/batches/${batchId}/load`);
    replies.push(reply);
    if (reply.status !== 200) throw new Error(`loading answered ${reply.status}: ${reply.text}`);
    if (reply.body.remaining === 0) return replies;
  }
  throw new Error("the load step did not finish in 90 calls");
}
