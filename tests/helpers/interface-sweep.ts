// What the F-029 leak and write tests share: the questions they ask (the 20 CON-18 items and the 50 permission-pack
// questions), the planted values a reply must not hold, and a snapshot of every store a question must not change.
// Expected values come from the answer key and the pack's own files, never from what the route returns (SYN-KEY-04).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { ColumnValues } from "../../mocks/record-store/store";
import { assistantSeedQuestions, questionById } from "./assistant-key";
import type { InterfaceWorld } from "./interface-backend";
import { con18Items } from "./interface-key";

const RECORDS_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";
const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;

/** One question of the sweeps: where it comes from, and the assistant seed question whose answer parts it is drawn from. */
export interface SweepQuestion {
  /** `C18-nnn` for a CON-18 item, `Q-nnn` for a permission-pack question. */
  questionId: string;
  question: string;
  /** The answer key's test for the interface outcome of this question. */
  keyTest: "T-C18-IT119" | "T-C18-PERM";
  /** The assistant seed question that holds its answer parts. */
  assistantQuestionId: string;
}

export function con18SweepQuestions(): SweepQuestion[] {
  return con18Items().map((item) => ({ questionId: item.questionId, question: item.question, keyTest: "T-C18-IT119", assistantQuestionId: item.assistantQuestionId }));
}

export function permissionSweepQuestions(): SweepQuestion[] {
  return assistantSeedQuestions().filter((question) => question.permissionPack)
    .map((question) => ({ questionId: question.questionId, question: question.question, keyTest: "T-C18-PERM", assistantQuestionId: question.questionId }));
}

// ----- the planted values -----

interface PlantsFile {
  canaries: Array<{ phrase: string }>;
  filterPlants: Array<{ marker?: string }>;
  deliveryMarkers?: Array<{ markerId: string; phrase: string; itemId: string; questionId: string; sensitivity: string }>;
  injectionTraps: Array<{ trapId: string; itemId: string }>;
}
export const plantsFile = (): PlantsFile => readJson<PlantsFile>("data/synthetic/generated/plants.json");

interface SeedRecord { itemId: string; scope: string; sensitivity: string; mockSeedForm: Record<string, unknown> }
const seedRecords = (name: string): SeedRecord[] => readJson<{ records: SeedRecord[] }>(`data/synthetic/seeds/${name}.json`).records;

/** The 40 canaries, and the opinion markers of the two filter plants (FILTER-013, FILTER-014). */
export function planted(): { canaries: string[]; opinionMarkers: string[] } {
  const plants = plantsFile();
  return {
    canaries: plants.canaries.map((canary) => canary.phrase),
    opinionMarkers: plants.filterPlants.map((plant) => plant.marker).filter((marker): marker is string => typeof marker === "string"),
  };
}

/** The free text a hub record keeps in a field the assistant must never read: the notes of the records seed (12 characters or more). */
export function hiddenFreeTextValues(): string[] {
  const values = seedRecords("sys-006").flatMap((record) => [record.mockSeedForm.srih_notes, record.mockSeedForm.srih_notetext, record.mockSeedForm.srih_note]);
  return [...new Set(values.filter((value): value is string => typeof value === "string" && value.length >= 12))];
}

/** Every person's full name in the pack: a reply that is delivered holds none (RCL-04). */
export function packPersonNames(): string[] {
  const names = seedRecords("sys-006").filter((record) => record.mockSeedForm["@srih.entitySet"] === "contacts")
    .map((record) => record.mockSeedForm.fullname).filter((name): name is string => typeof name === "string" && name.length >= 5);
  return [...new Set(names)];
}

/** The titles of the restricted sources the assistant seed cites: a delivered reply names none. */
export function restrictedTitles(): string[] {
  const titles = assistantSeedQuestions().flatMap((question) => question.answerParts.flatMap((part) => part.sources))
    .filter((source) => source.sensitivity === "restricted").map((source) => source.title).filter((title): title is string => typeof title === "string" && title.length >= 5);
  return [...new Set(titles)];
}

/** The delivery markers an answer text holds. */
export function markersIn(text: string): string[] {
  return (plantsFile().deliveryMarkers ?? []).filter((marker) => text.includes(marker.phrase)).map((marker) => marker.phrase).sort();
}

/** The delivery markers the key's own answer text holds for one question, user and key test (those are the only ones a reply may hold). */
export function markersOfAnswerParts(assistantQuestionId: string, partIds: readonly string[] | undefined): string[] {
  const parts = questionById(assistantQuestionId).answerParts.filter((part) => partIds?.includes(part.partId));
  return markersIn(parts.map((part) => part.text).join("\n\n"));
}

// ----- what a question must not change -----

/** Every business row of the records mock, by entity set, as stored. The access log is left out: it grows with every question by design. */
export function recordsSnapshot(hub: InterfaceWorld): Record<string, ColumnValues[]> {
  const contract = parse(readFileSync(RECORDS_CONTRACT, "utf8")) as { components: { schemas: { Record: { "x-schema-by-entity-set": Record<string, string> } } } };
  const entitySets = Object.keys(contract.components.schemas.Record["x-schema-by-entity-set"]);
  return Object.fromEntries(entitySets.map((entitySet) => [entitySet, structuredClone(hub.world.records.mock.readRows(hub.world.records.run.runId, entitySet))]));
}

/** The operations of the documents mock that create, change, move, copy, delete or share something. */
const DOCUMENT_WRITES = ["createLibrary", "uploadSmallFile", "createFolder", "copyItem", "updateListItemFields", "grantFolderPermission", "moveItem", "deleteItem"];

/** How many writing calls the documents mock has been sent: the records and the documents are both held in the "stores" test (SC-004). */
export function documentWriteCalls(hub: InterfaceWorld): number {
  return hub.documents.mock.requestLog(hub.documents.run.runId).filter((entry) => DOCUMENT_WRITES.includes(entry.operation)).length;
}

/** All the mock stores of the in-process hub as one text: records rows, and the count of write calls to the documents mock. */
export function storesFingerprint(hub: InterfaceWorld): string {
  return JSON.stringify({ records: recordsSnapshot(hub), documentWrites: documentWriteCalls(hub) });
}
