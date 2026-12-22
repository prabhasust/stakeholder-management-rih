// F-030 T012: what the briefing door tests share. It signs in as a seeded user on a started system, calls the briefing routes,
// and reads the answer key, so every expected value comes from the pack (FR-027), never from the hub's own code.
// Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { sendRequest, type TestResponse } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { setAiSwitch } from "../helpers/ai-capture-door";
import { canberraDateOf } from "../../packages/commitment-rules";
import { briefingKey, briefingPlan, DAY_MS, T_MS, type KeyEntry, type KeySection } from "./briefing-pack";

export interface PackReply {
  packId: string;
  subject: { kind: string; id: string; title: string };
  timeFrame: string;
  roleIds: string[];
  status: string;
  sensitivity: string;
  sections: Array<{ id: string; noneRecorded: boolean; notShown: number; lines: PackLine[] }>;
  notices: string[];
  counts: { fromRecords: number; aiToConfirm: number };
  canMarkReviewed: boolean;
  canExport: boolean;
  offersAiActions: boolean;
  seal: string;
}
export interface PackLine {
  lineId: string; kind: string; text: string; pointKind?: string; marker?: string; state?: "ai-draft" | "ai-edited" | "ai-confirmed";
  table?: { title: string; owner: string; dueDate: string; overdue: boolean };
  citations: Array<{ number: number; table: string; recordId: string; title: string; link?: string; noPageYet: boolean }>;
}

/**
 * A date of the answer key, moved as the records mock moves every seeded date: by the days between the pack's day T and the
 * Canberra day the system started on (SYN-TIM-01). The key is written in T terms; the replies are in the run's own days.
 */
export function inRunDays(system: StartedSystem, keyDate: string): string {
  const days = Math.round((Date.parse(canberraDateOf(system.simulationNow)) - T_MS) / DAY_MS);
  return new Date(Date.parse(keyDate) + days * DAY_MS).toISOString().slice(0, 10);
}

/**
 * A started system with the AI switch off, so every pack is made from records alone. The review, export and limit files compare "From
 * records" packs with the key; the AI lines are tested in briefing-ai-lines, briefing-ai-faults and briefing-ai-flow.
 */
export async function startRecordsOnlySystem(): Promise<StartedSystem> {
  const system = await startSystem({ write: () => undefined });
  const switched = await setAiSwitch(system, false);
  if (switched.status !== 200) throw new Error(`The AI switch could not be turned off (${switched.status}).`);
  return system;
}

/** Puts the records mock back as seeded, then switches AI off again (a reset brings the seeded switch back), for the records-only files. */
export async function resetRecordsOnly(system: StartedSystem): Promise<void> {
  system.records.reset();
  const switched = await setAiSwitch(system, false);
  if (switched.status !== 200) throw new Error(`The AI switch could not be turned off (${switched.status}).`);
}

/** The hub user id the key names for a user key (`fiona-network-engager`). */
export function hubUserIdOf(userKey: string): string {
  const id = briefingPlan().users[userKey];
  if (id === undefined) throw new Error(`The briefing plan has no user ${userKey}.`);
  return id;
}

export async function tokenOf(system: StartedSystem, userKey: string): Promise<string> {
  const user = seededUsers().find((candidate) => candidate.hubUserId === hubUserIdOf(userKey));
  if (user === undefined) throw new Error(`No seeded user ${userKey}.`);
  return system.tokenFor(user.hubUserId);
}

export const generateBody = (entry: KeyEntry) => ({ subject: { kind: entry.subjectKind, id: entry.subjectId }, timeFrame: entry.timeFrame, roleIds: entry.roleIds });

export function generate(system: StartedSystem, token: string, entry: KeyEntry, requestId?: string): Promise<DoorReply> {
  return callBackend(system, token, "POST", "/api/v1/briefings", { body: generateBody(entry), requestId });
}

export const callWithKey = (system: StartedSystem, token: string, method: string, path: string, body?: unknown): Promise<DoorReply> =>
  callBackend(system, token, method, path, { body, headers: { "idempotency-key": randomUUID() } });

export const packOf = (reply: DoorReply): PackReply => JSON.parse(reply.text) as PackReply;

/**
 * The record subjects (person, organisation, issue) the key holds for a readable user; meetings are T027's. The very long subject (BRF-LONG-01) is
 * left out: its rows are not in the shared pack, and `briefing-volume.test.ts` adds them and checks its entries (DEC-F030-COORD-SWEEP).
 */
export const recordEntries = (): KeyEntry[] => briefingKey().entries.filter((entry) => entry.subjectKind !== "meeting" && entry.subjectKey !== "BRF-LONG-01");
export const readableRecordEntries = (): KeyEntry[] => recordEntries().filter((entry) => entry.access === "ok");

/** The ids a section's lines cite, in order, as the key lists them (`sourceIds`). */
export const keySourcesOf = (section: KeySection): string[][] => section.lines.map((line) => line.sourceIds);

/** The ids a reply's section lines cite. The first citation of a line is its main record. */
export const replySourcesOf = (section: PackReply["sections"][number]): string[][] => section.lines.map((line) => line.citations.map((citation) => citation.recordId));

/** Marks a pack reviewed with the seal it was given. */
export const review = (system: StartedSystem, token: string, seal: string, requestId?: string): Promise<DoorReply> =>
  callBackend(system, token, "POST", "/api/v1/briefings/reviews", { body: { seal }, requestId });

/**
 * Asks for an export and keeps the bytes of the answer (a Word file is not text). `key` is the Idempotency-Key; pass null only
 * to check that its absence is refused.
 */
export function exportFile(
  system: StartedSystem, token: string, body: unknown, options: { key?: string | null; requestId?: string } = {},
): Promise<TestResponse> {
  const headers: Record<string, string> = { authorization: `Bearer ${token}`, "content-type": "application/json", "x-request-id": options.requestId ?? randomUUID() };
  if (options.key !== null) headers["idempotency-key"] = options.key ?? randomUUID();
  return sendRequest(system.certificate, `${system.addresses.backend}/api/v1/briefings/exports`, { method: "POST", headers, body: JSON.stringify(body) });
}
