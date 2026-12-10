// F-025 door tests: what they share to compare a reply with the relationship answer key. The key is read here as test data
// only; no hub or mock code loads it (T022). A test names a case and a seeded user; the expected value comes from the key.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import type { RelationshipAnswerKey } from "../../data/synthetic/relationship-answer-key";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { canberraDateOf } from "../../packages/commitment-rules";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "./register-doors";
import { RELATIONSHIP_BASE } from "./relationship-doors";

export type KeyEntry = RelationshipAnswerKey["entries"][number];

/** The parts of an entry's `expected` that the door tests read. */
export interface Expected {
  assessmentAccess: boolean;
  relationshipStatus: string | null;
  latestAssessmentId: string | null;
  historyIds: string[];
  priorityOrder?: Array<{ configurationId: string; filter: Record<string, string>; stakeholderIds: string[] }>;
  mapPoints?: Array<{ power: number; interest: number; urgencyStep: number; count: number }>;
  needsAttention?: Array<{ configurationId: string; items: Array<{ stakeholderId: string; owned: boolean; reasons: string[]; days?: number }> }>;
  heatCells?: Array<{ filter: Record<string, string>; organisationId: string; column: string; count: number; colour: string }>;
  save?: { outcome: "saved" | "refused"; refusal?: string; field?: string; assessmentsAfter?: number };
  canaryVisible?: boolean;
  surfacesEmpty: string[];
}

let loaded: RelationshipAnswerKey | undefined;
export function relationshipKey(): RelationshipAnswerKey {
  loaded ??= JSON.parse(readFileSync("data/synthetic/answer-key/relationship-answer-key.json", "utf8")) as RelationshipAnswerKey;
  return loaded;
}

export const expectedOf = (entry: KeyEntry): Expected => entry.expected as unknown as Expected;
export const entriesOf = (caseId: string): KeyEntry[] => relationshipKey().entries.filter((entry) => entry.caseId === caseId);

/** The whole-pack entries say, for each key user, whether the user holds the column profile. */
export const volumeEntries = (): KeyEntry[] => entriesOf("ASM-VOLUME");
export const holders = (): string[] => volumeEntries().filter((entry) => expectedOf(entry).assessmentAccess).map((entry) => entry.seededUser);
export const nonHolders = (): string[] => volumeEntries().filter((entry) => !expectedOf(entry).assessmentAccess).map((entry) => entry.seededUser);

/** A case's stakeholder and its kind in the path (`people` or `organisations`). */
const ORGANISATION_CASES = ["ASM-HEAT-ALL", "ASM-HEAT-ONE", "ASM-HEAT-OVERFLOW", "ASM-ORG-HIDDEN"];
export function stakeholderOf(caseId: string): { id: string; kind: "people" | "organisations" } {
  const found = loadRelationshipPlan().cases.find((candidate) => candidate.caseId === caseId);
  if (!found) throw new Error(`No case ${caseId} in the relationship plan.`);
  return { id: found.stakeholder, kind: ORGANISATION_CASES.includes(caseId) ? "organisations" : "people" };
}

/** The first seeded user the key says saves for this case (or the first it refuses, when none saves). */
export function userWhoSaves(caseId: string): string {
  const entry = entriesOf(caseId).find((candidate) => expectedOf(candidate).save?.outcome === "saved");
  if (!entry) throw new Error(`The key has no user who saves ${caseId}.`);
  return entry.seededUser;
}

/** A GET of a relationship door as a seeded user. */
export async function getAs(system: StartedSystem, userId: string, pathAndQuery: string): Promise<DoorReply> {
  return callBackend(system, await system.tokenFor(userId), "GET", `${RELATIONSHIP_BASE}${pathAndQuery}`);
}

/** Every page of a paged read, joined: the rows or people or items, in order. */
export async function allPages(system: StartedSystem, userId: string, path: string, itemsOf: (body: any) => unknown[]): Promise<{ items: unknown[]; first: any }> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const token = await system.tokenFor(userId);
  const items: unknown[] = [];
  let first: unknown;
  let cursor: string | undefined;
  do {
    const joiner = path.includes("?") ? "&" : "?";
    const reply = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}${path}${cursor === undefined ? "" : `${joiner}cursor=${encodeURIComponent(cursor)}`}`);
    if (reply.status !== 200) throw new Error(`${path} answered ${reply.status}: ${reply.text}`);
    first ??= reply.body;
    items.push(...itemsOf(reply.body));
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined);
  return { items, first };
}

/**
 * Starts the system for a relationship test: the rate limit is raised so a sweep of every key user is not throttled, and
 * the relationship doors count days from midnight UTC of the run's Canberra day. The key counts days from midnight UTC of
 * the pack's day T and the records mock moves T to the run's Canberra day (canberraDateOf, F-021), so the same clock gives
 * the key's day counts at any hour of the day (Canberra is ahead of UTC, so the UTC day is the day before for part of each day).
 */
export function startRelationshipSystem(write: (line: string) => void = () => undefined): Promise<StartedSystem> {
  const runDay = new Date(`${canberraDateOf(new Date())}T00:00:00.000Z`);
  // The backend runs in this process and accepts a test clock only when the harness marker is set (as startSystem does for its other test doors).
  process.env.SRIH_TEST_HARNESS = "1";
  return startSystem({ profilePath: sweepProfilePath(), backendExtras: { relationshipClock: () => new Date(runDay) }, write });
}

/** What a relationship owner types, as a test input (the key's cases name the outcome, not the input). */
export const SAMPLE_INPUT = { relationshipStatus: "steady", sentiment: "neutral", power: 3, proximity: 3, interest: 3, urgency: 3, comment: "Synthetic test assessment." };

/** POST recordAssessment for a case's stakeholder as a seeded user, with a fresh Idempotency-Key unless one is given. */
export async function recordAs(
  system: StartedSystem, userId: string, caseId: string, body: unknown = SAMPLE_INPUT, idempotencyKey: string = randomUUID(),
): Promise<DoorReply> {
  const { kind, id } = stakeholderOf(caseId);
  return callBackend(system, await system.tokenFor(userId), "POST", `${RELATIONSHIP_BASE}/${kind}/${id}/assessments`, { body, headers: { "idempotency-key": idempotencyKey } });
}

/** The assessment rows the store holds for one stakeholder, as stored (bypassing access rules). */
export const assessmentRowsOf = (system: StartedSystem, stakeholderId: string) =>
  system.records.readRows("srih_assessments").filter((row) => String(row._srih_stakeholder_value ?? row.srih_stakeholder ?? "").endsWith(stakeholderId));

/** Every assessment row of the store, for "nothing was saved". */
export const allAssessmentRows = (system: StartedSystem) => system.records.readRows("srih_assessments");

/** The hub administrator the key uses for its refused settings (ASM-SETTING-*). */
export const administratorOfKey = (): string => entriesOf("ASM-SETTING-WEIGHTS-ZERO")[0].seededUser;

type SettingDoor = "priority-weights" | "attention-statuses" | "stale-days";
const VERSION_FIELD: Record<SettingDoor, string> = { "priority-weights": "priorityWeightsVersion", "attention-statuses": "attentionStatusesVersion", "stale-days": "staleDaysVersion" };

/** A PUT of one setting door as the key's administrator. `ifMatch` defaults to the row's version as the settings read shows it. */
export async function changeSettingAs(system: StartedSystem, userId: string, door: SettingDoor, body: unknown, ifMatch?: string): Promise<DoorReply> {
  const token = await system.tokenFor(userId);
  const settings = await callBackend(system, token, "GET", `${RELATIONSHIP_BASE}/settings`);
  const version = ifMatch ?? (settings.body?.[VERSION_FIELD[door]] as string | null) ?? "new";
  return callBackend(system, token, "PUT", `${RELATIONSHIP_BASE}/settings/${door}`, { body, headers: { "idempotency-key": randomUUID(), "if-match": version } });
}

/** Sets the attention statuses and stale days of one accepted threshold configuration of the key, as its administrator. */
export async function applyThresholds(system: StartedSystem, configurationId: string): Promise<void> {
  const configuration = relationshipKey().thresholdConfigurations.find((candidate) => candidate.configurationId === configurationId)!;
  const administrator = administratorOfKey();
  const statuses = await changeSettingAs(system, administrator, "attention-statuses", { statuses: configuration.statuses });
  const days = await changeSettingAs(system, administrator, "stale-days", { days: configuration.days });
  if (statuses.status !== 200 || days.status !== 200) throw new Error(`The thresholds ${configurationId} were not applied: ${statuses.status}, ${days.status}`);
}

/** The whole-pack and filter cases hold the full list; the others name only the stakeholders whose relative order they prove. */
export const isWholeListCase = (caseId: string): boolean => caseId.startsWith("ASM-VOLUME") || caseId === "ASM-ROLES";

/** Nothing when the lists are equal; else a short line naming the ids only one side has, or that the order differs. */
export function differenceOf(label: string, listed: string[], expected: string[]): string[] {
  const short = (id: string) => id.slice(0, 13) + id.slice(-4);
  const extra = listed.filter((id) => !expected.includes(id)).map(short);
  const missing = expected.filter((id) => !listed.includes(id)).map(short);
  if (extra.length + missing.length > 0) return [`${label}: extra [${extra}] missing [${missing}]`];
  return listed.every((id, index) => id === expected[index]) ? [] : [`${label}: same ids, different order`];
}

/**
 * The differences between the priority list a user gets and the key's order for one configuration: every entry of the key
 * that names this configuration, for every filter it lists. Returns how many comparisons were made, and the differences.
 */
export async function priorityDifferences(system: StartedSystem, configurationId: string): Promise<{ compared: number; differences: string[] }> {
  let compared = 0;
  const differences: string[] = [];
  for (const entry of relationshipKey().entries.filter((candidate) => (expectedOf(candidate).priorityOrder?.length ?? 0) > 0)) {
    for (const order of expectedOf(entry).priorityOrder!.filter((candidate) => candidate.configurationId === configurationId)) {
      const { items } = await allPages(system, entry.seededUser, `/priority?${queryOf({ ...order.filter, pageSize: "100" })}`, (body) => body.rows);
      const listed = (items as Array<{ stakeholder: { id: string } }>).map((row) => row.stakeholder.id);
      const label = `${configurationId} ${entry.caseId} ${entry.seededUser} ${JSON.stringify(order.filter)}`;
      if (isWholeListCase(entry.caseId)) differences.push(...differenceOf(label, listed, order.stakeholderIds));
      else if (order.stakeholderIds.length > 0) differences.push(...differenceOf(label, listed.filter((id) => order.stakeholderIds.includes(id)), order.stakeholderIds));
      else if (listed.includes(stakeholderOf(entry.caseId).id)) differences.push(`${label}: lists a stakeholder the key hides`);
      compared += 1;
    }
  }
  return { compared, differences };
}

/** A query string from a key filter. */
export const queryOf = (filter: Record<string, string>): string => new URLSearchParams(filter).toString();
