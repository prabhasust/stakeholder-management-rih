// F-016 T016: what the interaction read tests share. It calls the timeline door on a started system as a seeded user,
// checks replies against the interaction contract, and reads the interaction answer key and the records seed, so every
// expected value comes from the pack (FR-032) and never from a hand-written fixture.
// Test-only: nothing here is loaded by the hub or a mock (tests/unit/interaction-answer-key.test.ts).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { canberraDateOf } from "../../packages/commitment-rules";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { dereference, followRef, type Json } from "../helpers/openapi-refs";
import type { StartedSystem } from "../helpers/started-system";
import { seedRow, seedTable } from "./register-doors";

export type { DoorReply };

export const INTERACTION_CONTRACT = "specs/016-interaction-history/contracts/interaction-bff.openapi.yaml";
const KEY_FILE = "data/synthetic/answer-key/interaction-answer-key.json";
const PACK_FILE = "data/synthetic/generated/pack.json";
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// ----- the interaction answer key (FR-032) -----

export interface KeyPerson { person: string; organisationName: string | null; roles: string[] }
export interface KeyEntry { kind: string; id: string; group: "upcoming" | "history"; status: "draft" | "confirmed"; people: KeyPerson[] }
export interface KeyTimeline {
  recordType: "person" | "organisation";
  recordId: string;
  entries: KeyEntry[];
  /** The commitments that join the timeline as their own kind, sorted by id (the key names which; their order is the commitment key's). */
  commitmentIds?: string[];
  expect: "ok" | "not_found";
  pageBreaksAt25?: number[];
}
interface KeyFile { now: string; entries: Array<{ caseId: string; seededUser: string; timelines?: KeyTimeline[] }> }

let loadedKey: KeyFile | undefined;
const key = (): KeyFile => (loadedKey ??= JSON.parse(readFileSync(KEY_FILE, "utf8")) as KeyFile);

/** The key's "now": the instant the key worked out upcoming and history from. */
export const keyNow = (): string => key().now;

export interface CaseTimeline extends KeyTimeline { caseId: string; seededUser: string }

/** Every timeline of the key, with the case and seeded user it was worked out for. */
export function keyTimelines(): CaseTimeline[] {
  return key().entries.flatMap((entry) => (entry.timelines ?? []).map((timeline) => ({ ...timeline, caseId: entry.caseId, seededUser: entry.seededUser })));
}

/** One filter combination of the key: the entries it gives on one person's timeline, and the choices that timeline offers. */
export interface KeyFilterCase {
  caseId: string;
  seededUser: string;
  timeline: string;
  filters: Record<string, string>;
  entryIds: string[];
  choices: { types: string[]; roles: string[]; topics: string[]; people: string[]; owners: string[] };
}

/** Every filter combination of the key, with the case and seeded user it was worked out for. */
export function keyFilterCases(): KeyFilterCase[] {
  const file = JSON.parse(readFileSync(KEY_FILE, "utf8")) as { entries: Array<{ caseId: string; seededUser: string; filters?: Array<Omit<KeyFilterCase, "caseId" | "seededUser">> }> };
  return file.entries.flatMap((entry) => (entry.filters ?? []).map((combination) => ({ ...combination, caseId: entry.caseId, seededUser: entry.seededUser })));
}

/**
 * A key date (day T's calendar) as the same filter on the run day: the records mock moves every seed date by whole days,
 * so a "from" or "to" is moved by the same number of days.
 */
export function onRunDayDate(keyDate: string, runDay: Date): string {
  const moved = Date.parse(`${keyDate}T00:00:00Z`) + daysFromPackDay(runDay) * MILLISECONDS_PER_DAY;
  return new Date(moved).toISOString().slice(0, 10);
}

/** The key's person timelines (organisation timelines are tested with the organisation story). */
export const keyPersonTimelines = (): CaseTimeline[] => keyTimelines().filter((timeline) => timeline.recordType === "person");

// ----- dates: the key is written at the pack's day T; the records mock moves every seed date to the run day -----

/** The days between the pack's day T and `runDay`, as the records mock counts them (mocks/record-store/store.ts). */
// The pack file is large and the anchor does not change in a run, so it is read once: this is called for every entry of every
// timeline, and reading the pack each time took about 7 s for one test (F-025's items made the pack bigger).
let packAnchor: number | undefined;
function daysFromPackDay(runDay: Date): number {
  packAnchor ??= Date.parse((JSON.parse(readFileSync(PACK_FILE, "utf8")) as { calendarAnchorT: string }).calendarAnchorT);
  const anchor = packAnchor;
  // The run's Canberra day, as the records mock counts it (canberraDateOf, F-021): its UTC day is a day behind for part of each day.
  const day = Date.parse(canberraDateOf(runDay));
  return Math.round((day - anchor) / MILLISECONDS_PER_DAY);
}

/** A seed instant as the started system shows it on `runDay`: the same time of day, moved by whole days. */
export const onRunDayInstant = (seedInstant: string, runDay: Date): number => Date.parse(seedInstant) + daysFromPackDay(runDay) * MILLISECONDS_PER_DAY;

/** One seeded interaction's subject and occurrence (as in the seed, before the move to the run day). */
export function seededInteraction(id: string): { subject: string; occurredAt: string } {
  const row = seedRow(id)?.row;
  if (!row || row["@srih.entitySet"] !== "srih_interactions") throw new Error(`The records seed has no interaction ${id}.`);
  return { subject: String(row.srih_subject), occurredAt: String(row.srih_occurredat) };
}

/**
 * The key's entries in the order the timeline gives them on the day it runs: upcoming (soonest first), then history
 * (newest first), the same instant by subject (case folded) and then id (data-model section 3). The key splits upcoming
 * from history at its own "now" on day T; a run at another time of day can split a few entries on the run day the other
 * way, so the group is worked out again here from the seed's instant and the clock the run is on.
 */
export function expectedOrder(entries: readonly KeyEntry[], runDay: Date, now: Date): Array<KeyEntry & { group: "upcoming" | "history" }> {
  const worked = entries.map((entry) => {
    const seeded = seededInteraction(entry.id);
    const instant = onRunDayInstant(seeded.occurredAt, runDay);
    return { ...entry, group: instant > now.getTime() ? ("upcoming" as const) : ("history" as const), instant, subjectKey: seeded.subject.toLowerCase() };
  });
  const compare = (first: (typeof worked)[number], second: (typeof worked)[number]) =>
    (first.subjectKey < second.subjectKey ? -1 : first.subjectKey > second.subjectKey ? 1 : 0) || (first.id < second.id ? -1 : first.id > second.id ? 1 : 0);
  const upcoming = worked.filter((entry) => entry.group === "upcoming").sort((a, b) => a.instant - b.instant || compare(a, b));
  const history = worked.filter((entry) => entry.group === "history").sort((a, b) => b.instant - a.instant || compare(a, b));
  return [...upcoming, ...history];
}

// ----- the doors -----

export interface TimelineRequest {
  recordType: "person" | "organisation";
  recordId: string;
  filters?: Record<string, string>;
  pageSize?: number;
  cursor?: string;
}

export const interactionDoors = {
  getTimeline: (system: StartedSystem, token: string, body: Record<string, unknown> | TimelineRequest, requestId?: string) =>
    callBackend(system, token, "POST", "/api/v1/timeline/query", { body, requestId }),
  getFilterChoices: (system: StartedSystem, token: string, body: Record<string, unknown>, requestId?: string) =>
    callBackend(system, token, "POST", "/api/v1/timeline/filter-choices", { body, requestId }),
};

/** One entry of a timeline reply, as the contract names it. */
export interface TimelineEntryReply {
  kind: string;
  id: string;
  group: "overdue" | "upcoming" | "history";
  systemEntry: boolean;
  date: string;
  hasTime: boolean;
  type?: { code: string; name: string; retired: boolean };
  subject: string;
  status: { word: string; tone: string };
  people: Array<{ id: string; displayName: string; organisationName: string | null; roles: Array<{ id: string; name: string; retired: boolean }> }>;
  summary: string | null;
  source: { sourceType: string } | null;
  path: string;
}

/** Every page of a timeline, in order, following nextCursor; fails the test when a page is not 200. */
export async function timelinePages(
  system: StartedSystem, token: string, subject: Pick<TimelineRequest, "recordType" | "recordId">, pageSize?: number, filters?: Record<string, string>,
): Promise<TimelineEntryReply[][]> {
  const pages: TimelineEntryReply[][] = [];
  let cursor: string | undefined;
  do {
    // Only the two subject fields are sent: a caller may pass a whole key timeline.
    const reply = await interactionDoors.getTimeline(system, token, { recordType: subject.recordType, recordId: subject.recordId, ...(filters === undefined ? {} : { filters }), ...(pageSize === undefined ? {} : { pageSize }), ...(cursor === undefined ? {} : { cursor }) });
    if (reply.status !== 200) throw new Error(`getTimeline page ${pages.length + 1} answered ${reply.status}: ${reply.text}`);
    pages.push(reply.body.entries as TimelineEntryReply[]);
    cursor = reply.body.nextCursor as string | undefined;
  } while (cursor !== undefined && pages.length < 1000);
  return pages;
}

/** The people of a seeded person's own interactions, for tests that need a person with no interactions. */
export const personRows = () => seedTable("contacts");

// ----- the contract -----

const validators = new Map<string, (value: unknown) => string[]>();

/** The errors of a body against one named schema of the interaction contract (cross-file references followed). */
export function interactionContractErrors(schemaName: string, body: unknown): string[] {
  let validate = validators.get(schemaName);
  if (!validate) {
    const ajv = new Ajv2020({ strict: false, allErrors: true });
    addFormats(ajv);
    const compiled = ajv.compile(dereference(INTERACTION_CONTRACT, followRef(INTERACTION_CONTRACT, `#/components/schemas/${schemaName}`).node) as Json);
    validate = (value: unknown) => (compiled(value) ? [] : (compiled.errors ?? []).map((error) => `${error.instancePath} ${error.message}`));
    validators.set(schemaName, validate);
  }
  return validate(body);
}

/** A problem reply's body without its request id: two replies the user must not tell apart compare equal. */
export function problemWithoutRequestId(reply: DoorReply): unknown {
  const { requestId: _requestId, ...rest } = (reply.body ?? {}) as Record<string, unknown>;
  return rest;
}
