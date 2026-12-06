// F-016's doors (contracts/interaction-bff.openapi.yaml). This file holds the read side: `getTimeline` and
// `getInteraction`. The write side is interaction-write-doors.ts. The other operations are built by their own tasks and
// answer 501 until then (the server decides).
//
// Order of work, the same as every F-013 and F-014 read door: the body's limits first (400 naming the field), then
// F-006's reads as the signed-in user (logged, fail closed), then the page. A person the user may not open is the same
// 404 as one that does not exist, so the reply never says which it was (FR-010).
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import type { VerifiedClaims } from "../auth/token-verifier";
import { createRegisterReader } from "../register/register-reads";
import { rollUpOf } from "../register/roll-up";
import { interactionEntryKind } from "../interactions/interaction-entry-kind";
import { INTERACTION_VIEW_FIELDS, interactionViewOf, isRemoved } from "../interactions/interaction-view";
import { TimelineReadFailure, registerTimelineEntryKind, type TimelineFilterName, type TimelineFilterValues } from "../timeline/entry-kinds";
import { mergeTimeline } from "../timeline/timeline-merge";
import { problemOfStoreFailure } from "./register-problems";

// F-016 registers its kind with the block when this file is loaded (FR-003).
registerTimelineEntryKind(interactionEntryKind);

export interface InteractionDoorCall {
  claims: VerifiedClaims;
  requestId: string;
  body: unknown;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CURSOR = /^[A-Za-z0-9_-]{1,2048}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TYPE_CODE = /^[a-z][a-z0-9-]{0,49}$/;
const MAX_KEYWORD = 100;
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 100;
/** The roll-up covers an organisation's first 100 visible units, as the organisation page does (F-014 NFR-001). */
const ROLL_UP_UNIT_PAGES = 1;

const BODY_FIELDS = ["recordType", "recordId", "filters", "pageSize", "cursor"];
/** Each filter and what its value must look like. */
const FILTER_CHECKS: Record<TimelineFilterName, (value: string) => boolean> = {
  from: (value) => DATE.test(value),
  to: (value) => DATE.test(value),
  type: (value) => TYPE_CODE.test(value),
  role: (value) => UUID.test(value),
  topic: (value) => UUID.test(value),
  person: (value) => UUID.test(value),
  owner: (value) => UUID.test(value),
  q: (value) => value.length >= 1 && value.length <= MAX_KEYWORD,
};

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };

interface CheckedQuery {
  recordType: "person" | "organisation";
  recordId: string;
  filters: TimelineFilterValues;
  pageSize?: number;
  cursor?: string;
}

/** The body as the contract's TimelineQuery, or the name of the first field at fault (never its value). */
function checkedQueryOf(body: unknown): CheckedQuery | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const fields = body as Record<string, unknown>;
  const unknownField = Object.keys(fields).find((name) => !BODY_FIELDS.includes(name));
  if (unknownField !== undefined) return { field: unknownField.slice(0, 60) };
  const { recordType, recordId, filters, pageSize, cursor } = fields;
  if (recordType !== "person" && recordType !== "organisation") return { field: "recordType" };
  if (typeof recordId !== "string" || !UUID.test(recordId)) return { field: "recordId" };
  if (pageSize !== undefined && (!Number.isInteger(pageSize) || (pageSize as number) < MIN_PAGE_SIZE || (pageSize as number) > MAX_PAGE_SIZE)) return { field: "pageSize" };
  if (cursor !== undefined && (typeof cursor !== "string" || !CURSOR.test(cursor))) return { field: "cursor" };

  const checkedFilters: TimelineFilterValues = {};
  if (filters !== undefined) {
    if (typeof filters !== "object" || filters === null || Array.isArray(filters)) return { field: "filters" };
    for (const [name, value] of Object.entries(filters)) {
      if (!Object.hasOwn(FILTER_CHECKS, name) || typeof value !== "string" || !FILTER_CHECKS[name as TimelineFilterName](value)) return { field: "filters" };
      checkedFilters[name as TimelineFilterName] = value;
    }
  }
  return { recordType, recordId, filters: checkedFilters, pageSize: pageSize as number | undefined, cursor: cursor as string | undefined };
}

/**
 * GET /api/v1/interactions/{id}: one interaction as the signed-in user may see it (FR-016, FR-018). A missing, hidden,
 * removed or another user's draft interaction is the same 404, so the reply never says which it was (FS-ACC-04).
 */
export async function getInteractionDoor(services: RegisterDoorServices, call: InteractionDoorCall & { id: string }): Promise<RegisterDoorOutcome> {
  if (!UUID.test(call.id)) return refused("id");
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  const problemOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });
  const read = await reader.readOne("interaction", call.id.toLowerCase(), INTERACTION_VIEW_FIELDS);
  if (!read.ok) return problemOf(read.failure);
  if (read.value === undefined || isRemoved(read.value)) return notFound;
  try {
    return { kind: "ok", body: await interactionViewOf(reader, read.value) };
  } catch (error) {
    // A read the page made through F-006 failed: the whole page fails, never a part of it (FR-006).
    if (error instanceof TimelineReadFailure) return problemOf(error.failure);
    throw error;
  }
}

/** POST /api/v1/timeline/query: one page of a person's timeline (FR-001 to FR-011). */
export async function getTimelineDoor(services: RegisterDoorServices, call: InteractionDoorCall): Promise<RegisterDoorOutcome> {
  const query = checkedQueryOf(call.body);
  if ("field" in query) return refused(query.field);
  // Without a cursor key no cursor can be made or read, so the door fails closed, as F-013's list doors do.
  if (services.cursorKey === undefined) return unavailable;
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;

  const problemOf = (failure: Parameters<typeof problemOfStoreFailure>[0], shape: "one" | "many"): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) });

  // The record itself must be one the user may open: a hidden or missing record is the same 404.
  const subject = await reader.readOne(query.recordType, query.recordId, query.recordType === "person" ? ["fullName"] : ["name"]);
  if (!subject.ok) return problemOf(subject.failure, "one");
  if (subject.value === undefined) return notFound;
  // A person's timeline is about that person. An organisation's is about its roll-up: the people of the organisation
  // and of its visible units (F-014 A-06), at most 300. A store with no hierarchy queries cannot give them, so the
  // whole page fails (503) and no partial one is shown (FR-011, F-014 CR-F014-01).
  let subjectPeople = [query.recordId];
  let rollUpComplete = true;
  if (query.recordType === "organisation") {
    if (services.access.registerStore === undefined) return unavailable;
    const rollUp = await rollUpOf(reader, query.recordId, ROLL_UP_UNIT_PAGES);
    if (!rollUp.ok) return rollUp.failure.error.category === "unavailable" ? unavailable : problemOf(rollUp.failure, "one");
    subjectPeople = rollUp.value.people;
    rollUpComplete = rollUp.value.complete;
  }

  try {
    const pageSize = query.pageSize ?? await reader.defaultPageSize();
    const outcome = await mergeTimeline({
      call: {
        reader, subject: { recordType: query.recordType, recordId: query.recordId }, subjectPeople,
        filters: query.filters, now: (services.now ?? (() => new Date()))(),
      },
      pageSize,
      cursor: query.cursor,
      cursorKey: services.cursorKey,
    });
    if (outcome.kind === "bad_cursor") return refused("cursor");
    return {
      kind: "ok",
      body: { entries: outcome.entries, pageSize, rollUpComplete, ...(outcome.nextCursor === undefined ? {} : { nextCursor: outcome.nextCursor }) },
    };
  } catch (error) {
    // A read a kind made through F-006 failed: the whole page fails, never a part of it (FR-006).
    if (error instanceof TimelineReadFailure) return problemOf(error.failure, "many");
    throw error;
  }
}
