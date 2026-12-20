// F-020 T011 to T014 (TS T-PACK-01 to T-PACK-04, T-KEY-01, T-SEED-01, T-SEED-03): reads the AI capture answer key, its
// generation log, the assistant mock seed and the sandbox prompts for the pack tests. Test-only: nothing here is loaded by
// the hub or a mock (SYN-KEY-06).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { hubUsers, readJsonIfThere, rowsOf, type Row } from "./register-pack";

export const AI_KEY_PATH = "data/synthetic/answer-key/ai-capture-answer-key.json";
export const AI_LOG_PATH = "data/synthetic/generated/ai-capture-generation-log.json";
export const AI_PROMPTS_PATH = "data/synthetic/answer-key/ai-capture-prompts.json";
export const AI_CONTRACTS = "specs/020-ai-capture-inbound/contracts";

export type AiField = "summary" | "sentiment" | "topics" | "people" | "organisations" | "roles" | "deadlines";

export interface AiExpectedRow { field: AiField; value: string }
export interface AiExpectedLogRow { field: AiField; suggestedValue: string; actionOnConfirm: string; actionOnDismiss: string }
export interface AiPerUser {
  hubUserId: string;
  expectedProposalState: string;
  expectedProposal: AiExpectedRow[];
  expectedLogRows: AiExpectedLogRow[];
  expectedNotKnownNames: string[];
}
export interface AiCommitment { title: string; madeBy: string; ownerPersonId: string | null; dueDate: string | null; strength: "hard" | "soft" }
export interface AiGroundTruth {
  people: string[];
  organisations: string[];
  rolePerPerson: Array<{ personId: string; roleId: string }>;
  topics: string[];
  sentiment: "positive" | "neutral" | "negative" | "mixed";
  commitments: AiCommitment[];
  nonStakeholder?: boolean;
}
export interface AiKeyCase {
  caseId: string;
  itemIds: string[];
  sourceKind: "email" | "meeting" | "note";
  flags: string[];
  plantIds?: string[];
  groundTruth: AiGroundTruth;
  perUser: AiPerUser[];
}
export interface AiKey {
  packVersion: string;
  simulated: true;
  counts: { hardCases: number; hardCasesByKind: Record<string, number>; injectionTraps: number; trapsInDocument?: number; trapsInEmail: number; trapsInMeeting: number };
  cases: AiKeyCase[];
}
export interface AiLog {
  packVersion: string;
  entries: Array<{ step: string; order: number; sha256: string }>;
  cases: Array<{ caseId: string; entryNumber: number; textNumber: number }>;
}
export interface AiProposalEntry {
  caseId: string;
  sourceFingerprint: string;
  sourceKind: "email" | "meeting";
  reply: Record<string, unknown>;
  scriptedDifference: string;
  extraActivities: Array<{ kind: string; plantId: string }>;
}
export interface AiPrompt { caseId: string; keyReference: string; sourceFingerprint: string; request: Record<string, unknown> }

/** An empty key when the file is not there yet, so a test fails on its counts and not on a missing file (P10). */
export const aiKey = (): AiKey => readJsonIfThere<AiKey>(AI_KEY_PATH) ?? { packVersion: "", simulated: true, counts: { hardCases: 0, hardCasesByKind: {}, injectionTraps: 0, trapsInEmail: 0, trapsInMeeting: 0 }, cases: [] };
export const aiLog = (): AiLog => readJsonIfThere<AiLog>(AI_LOG_PATH) ?? { packVersion: "", entries: [], cases: [] };
export const aiPrompts = (): AiPrompt[] => readJsonIfThere<{ prompts: AiPrompt[] }>(AI_PROMPTS_PATH)?.prompts ?? [];
export const assistantSeed = () => JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as { packVersion: string; captureProposals?: AiProposalEntry[] } & Record<string, unknown>;
export const proposalsOfSeed = (): AiProposalEntry[] => assistantSeed().captureProposals ?? [];

/** How many key cases carry a flag. */
export const casesWith = (flag: string): AiKeyCase[] => aiKey().cases.filter((entry) => entry.flags.includes(flag));

/** The capture items of the records seed, by row id. */
export const captureRowsById = (): Map<string, Row> => new Map(rowsOf("srih_captureitems").map((row) => [String(row.srih_captureitemid), row]));

export const sha256Of = (text: string): string => createHash("sha256").update(text).digest("hex");

/** SIM-DAT-07 and data-model section 10.4: how a mock recognises a known source. Written again here, not imported. */
export const fingerprintOf = (sourceKind: string, subject: string, address: string, time: string): string => sha256Of(`${sourceKind}\n${subject}\n${address}\n${time}`);

/** The seeded users by id, for the access checks. */
export const userById = (userId: string) => hubUsers().find((user) => user.hubUserId === userId);
