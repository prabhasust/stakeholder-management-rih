// What F-033's export tests do on a started system as one seeded user: ask which lists they may export, export or refresh a
// list through the doors, and read the workbook the export wrote straight from the workbooks mock (the way a person would open
// it). The expected rows, users and left-out counts come from the answer key's `exports[]`. Test code only.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

export const EXPORT_FOLDER = "SRIH exports";
export const MIGRATION_CONTRACT = "specs/033-migration-import-and-knowledge/contracts/migration-bff.openapi.yaml";

export interface KeyExport { userId: string; listId: string; allowed: boolean; expectedRowKeys: string[]; leftOutColumns: string[]; leftOutRowCount: number }
export const keyExports = (JSON.parse(readFileSync("data/synthetic/answer-key/migration-answer-key.json", "utf8")) as { exports: KeyExport[] }).exports;

export const userOf = (userId: string): SeededUser => {
  const found = seededUsers().find((user) => user.hubUserId === userId);
  if (!found) throw new Error(`The pack has no user ${userId}.`);
  return found;
};

export const workbookPathOf = (listId: string): string => `${EXPORT_FOLDER}/${listId}.xlsx`;

export async function listExportable(system: StartedSystem, userId: string): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "GET", "/api/v1/exports/lists", {});
}

export async function exportList(system: StartedSystem, userId: string, body: unknown, key: string = randomUUID()): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "POST", "/api/v1/exports", { body, headers: { "idempotency-key": key } });
}

export async function refreshList(system: StartedSystem, userId: string, body: unknown): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "POST", "/api/v1/exports/refresh", { body, headers: { "idempotency-key": randomUUID() } });
}

const workbooksOf = (system: StartedSystem) => system.notesWorkbooks.workbooks;

/** One table of the user's own workbook, as the mock holds it; undefined when the file or table is not there. */
export function tableOf(system: StartedSystem, userId: string, listId: string, table: "SRIHList" | "SRIHAbout") {
  const workbooks = workbooksOf(system);
  return workbooks.mock.tableOf(workbooks.runId, userId, workbookPathOf(listId), table);
}

/** The About table as item → value. */
export function aboutOf(system: StartedSystem, userId: string, listId: string): Record<string, unknown> {
  const about = tableOf(system, userId, listId, "SRIHAbout");
  if (!about) throw new Error("The workbook has no SRIHAbout table.");
  return Object.fromEntries(about.rows.map((row) => [String(row[0]), row[1]]));
}

/** The workbooks mock's request log for the run, to show whose drive a call touched. */
export const workbookRequests = (system: StartedSystem) => workbooksOf(system).mock.requestLog(workbooksOf(system).runId);

/** Puts the workbooks mock back to its seed (a run's exports are removed), and the records store too. */
export function resetExports(system: StartedSystem): void {
  system.records.reset();
  workbooksOf(system).mock.resetRun(workbooksOf(system).runId);
}
