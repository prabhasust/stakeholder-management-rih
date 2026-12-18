// F-016's doors (contracts/interaction-bff.openapi.yaml). This file holds the main reads: `getTimeline`,
// `getTimelineFilterChoices` and `getInteraction`. The write side is interaction-write-doors.ts.
//
// Order of work, the same as every F-013 and F-014 read door: the body's limits first (400 naming the field), then
// F-006's reads as the signed-in user (logged, fail closed), then the page. A person the user may not open is the same
// 404 as one that does not exist, so the reply never says which it was (FR-010).
import type { RegisterDoorOutcome, RegisterDoorServices } from "./register-door-call";
import type { VerifiedClaims } from "../auth/token-verifier";
import { loggedAsOneRead } from "../access/access-logging-steps";
import { createRegisterReader, type RegisterReader } from "../register/register-reads";
import { rollUpOf } from "../register/roll-up";
import { interactionEntryKind } from "../interactions/interaction-entry-kind";
import { INTERACTION_VIEW_FIELDS, interactionViewOf, isRemoved } from "../interactions/interaction-view";
import { TimelineReadFailure, kindsFor, registerTimelineEntryKind, type TimelineFilterName, type TimelineFilterValues } from "../timeline/entry-kinds";
import { mergeTimeline } from "../timeline/timeline-merge";
import { readLensInput, type RoleLensChoice } from "../role-lens/lens-input";
import { readRoles } from "../role-lens/lens-choices";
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
/** A date on the calendar. JavaScript rolls 30 February over into March, so the day must come back as it went in. */
const isCalendarDate = (value: string): boolean => {
  if (!DATE.test(value)) return false;
  const instant = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(instant) && new Date(instant).toISOString().startsWith(value);
};
const TYPE_CODE = /^[a-z][a-z0-9-]{0,49}$/;
const MAX_KEYWORD = 100;
const MIN_PAGE_SIZE = 1;
const MAX_PAGE_SIZE = 100;
/** The roll-up covers an organisation's first 100 visible units, as the organisation page does (F-014 NFR-001). */
const ROLL_UP_UNIT_PAGES = 1;

const BODY_FIELDS = ["recordType", "recordId", "filters", "pageSize", "cursor", "lens"];
/** Each filter and what its value must look like. */
const FILTER_CHECKS: Record<TimelineFilterName, (value: string) => boolean> = {
  from: isCalendarDate,
  to: isCalendarDate,
  type: (value) => TYPE_CODE.test(value),
  role: (value) => UUID.test(value),
  topic: (value) => UUID.test(value),
  person: (value) => UUID.test(value),
  owner: (value) => UUID.test(value),
  q: (value) => value.length >= 1 && value.length <= MAX_KEYWORD,
};

/** The filters whose value is an id. */
const ID_FILTERS: readonly TimelineFilterName[] = ["role", "topic", "person", "owner"];

const refused = (field: string): RegisterDoorOutcome => ({ kind: "problem", problem: { kind: "bad_request", field } });
const unavailable: RegisterDoorOutcome = { kind: "problem", problem: { kind: "unavailable" } };
const notFound: RegisterDoorOutcome = { kind: "problem", problem: { kind: "not_found" } };

interface CheckedQuery {
  recordType: "person" | "organisation";
  recordId: string;
  filters: TimelineFilterValues;
  pageSize?: number;
  cursor?: string;
  /** The lens as sent, its roles not yet checked against the role list. */
  lens?: Record<string, string>;
}

/** The body of the filter-choices door, the contract's TimelineSubject: the two fields and no other. */
function checkedSubjectOf(body: unknown): Pick<CheckedQuery, "recordType" | "recordId"> | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const fields = body as Record<string, unknown>;
  const unknownField = Object.keys(fields).find((name) => name !== "recordType" && name !== "recordId");
  if (unknownField !== undefined) return { field: unknownField.slice(0, 60) };
  if (fields.recordType !== "person" && fields.recordType !== "organisation") return { field: "recordType" };
  if (typeof fields.recordId !== "string" || !UUID.test(fields.recordId)) return { field: "recordId" };
  return { recordType: fields.recordType, recordId: fields.recordId };
}

/** The body as the contract's TimelineQuery, or the name of the first field at fault (never its value). */
function checkedQueryOf(body: unknown): CheckedQuery | { field: string } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { field: "body" };
  const fields = body as Record<string, unknown>;
  const unknownField = Object.keys(fields).find((name) => !BODY_FIELDS.includes(name));
  if (unknownField !== undefined) return { field: unknownField.slice(0, 60) };
  const { recordType, recordId, filters, pageSize, cursor, lens } = fields;
  if (recordType !== "person" && recordType !== "organisation") return { field: "recordType" };
  if (typeof recordId !== "string" || !UUID.test(recordId)) return { field: "recordId" };
  if (pageSize !== undefined && (!Number.isInteger(pageSize) || (pageSize as number) < MIN_PAGE_SIZE || (pageSize as number) > MAX_PAGE_SIZE)) return { field: "pageSize" };
  if (cursor !== undefined && (typeof cursor !== "string" || !CURSOR.test(cursor))) return { field: "cursor" };

  // The lens is an object of at most the two role ids; that they are roles of the right side is checked against the role list.
  let checkedLens: Record<string, string> | undefined;
  if (lens !== undefined) {
    if (typeof lens !== "object" || lens === null || Array.isArray(lens)) return { field: "lens" };
    const sent = lens as Record<string, unknown>;
    if (Object.keys(sent).some((name) => name !== "internalRole" && name !== "externalRole")) return { field: "lens" };
    checkedLens = {};
    for (const name of ["internalRole", "externalRole"]) {
      if (sent[name] === undefined) continue;
      if (typeof sent[name] !== "string" || !UUID.test(sent[name] as string)) return { field: `lens.${name}` };
      checkedLens[name] = (sent[name] as string).toLowerCase();
    }
  }

  const checkedFilters: TimelineFilterValues = {};
  if (filters !== undefined) {
    if (typeof filters !== "object" || filters === null || Array.isArray(filters)) return { field: "filters" };
    for (const [name, value] of Object.entries(filters)) {
      if (!Object.hasOwn(FILTER_CHECKS, name)) return { field: "filters" };
      // Only a name the hub knows is repeated back, so the reply never echoes what the caller invented.
      if (typeof value !== "string" || !FILTER_CHECKS[name as TimelineFilterName](value)) return { field: `filters.${name}` };
      // An id is compared in lower case, as the store holds it.
      checkedFilters[name as TimelineFilterName] = ID_FILTERS.includes(name as TimelineFilterName) ? value.toLowerCase() : value;
    }
  }
  return { recordType, recordId, filters: checkedFilters, pageSize: pageSize as number | undefined, cursor: cursor as string | undefined, lens: checkedLens };
}

/**
 * Runs one read door and writes its one access-log entry (FR-011). When the entry cannot be written, nothing the door
 * read is sent.
 */
export async function asOneRead(reader: RegisterReader, operation: string, door: () => Promise<RegisterDoorOutcome>): Promise<RegisterDoorOutcome> {
  const result = await loggedAsOneRead(reader.request, operation, door, (outcome) => outcome.kind === "ok");
  return "kind" in result ? result : { kind: "problem", problem: { kind: "log_unavailable" } };
}

/**
 * GET /api/v1/interactions/{id}: one interaction as the signed-in user may see it (FR-016, FR-018). A missing, hidden,
 * removed or another user's draft interaction is the same 404, so the reply never says which it was (FS-ACC-04).
 */
export async function getInteractionDoor(services: RegisterDoorServices, call: InteractionDoorCall & { id: string }): Promise<RegisterDoorOutcome> {
  if (!UUID.test(call.id)) return refused("id");
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  return asOneRead(reader, "getInteraction", () => interactionPage(reader, call.id.toLowerCase()));
}

async function interactionPage(reader: RegisterReader, id: string): Promise<RegisterDoorOutcome> {
  const problemOf = (failure: Parameters<typeof problemOfStoreFailure>[0]): RegisterDoorOutcome =>
    ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, "one") });
  const read = await reader.readOne("interaction", id, INTERACTION_VIEW_FIELDS);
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

type ProblemOf = (failure: Parameters<typeof problemOfStoreFailure>[0], shape: "one" | "many") => RegisterDoorOutcome;

/** The timeline's subject as the user may open it, with the people it covers and the way to answer a failed read. */
interface OpenedSubject {
  reader: RegisterReader;
  subjectPeople: string[];
  rollUpComplete: boolean;
  problemOf: ProblemOf;
}

/**
 * Opens the record a timeline is about as the signed-in user: a hidden or missing record is the same 404. A person's
 * timeline is about that person. An organisation's is about its roll-up: the people of the organisation and of its
 * visible units (F-014 A-06), at most 300. A store with no hierarchy queries cannot give them, so the whole call fails
 * (503) and no partial answer is shown (FR-011, F-014 CR-F014-01).
 */
async function openSubject(
  services: RegisterDoorServices, reader: RegisterReader, query: Pick<CheckedQuery, "recordType" | "recordId">,
): Promise<OpenedSubject | RegisterDoorOutcome> {
  const problemOf: ProblemOf = (failure, shape) => ({ kind: "problem", problem: problemOfStoreFailure(reader.settingsStoreFailure() ?? failure, shape) });

  const subject = await reader.readOne(query.recordType, query.recordId, query.recordType === "person" ? ["fullName"] : ["name"]);
  if (!subject.ok) return problemOf(subject.failure, "one");
  if (subject.value === undefined) return notFound;
  let subjectPeople = [query.recordId];
  let rollUpComplete = true;
  if (query.recordType === "organisation") {
    if (services.access.registerStore === undefined) return unavailable;
    const rollUp = await rollUpOf(reader, query.recordId, ROLL_UP_UNIT_PAGES, { withArchivedPeople: true });
    if (!rollUp.ok) return rollUp.failure.error.category === "unavailable" ? unavailable : problemOf(rollUp.failure, "one");
    subjectPeople = rollUp.value.people;
    rollUpComplete = rollUp.value.complete;
  }
  return { reader, subjectPeople, rollUpComplete, problemOf };
}

/** The most entries the filter choices look at (contract getTimelineFilterChoices). */
const CHOICES_SCAN_LIMIT = 1000;

/** The most the choices of every kind hold, as the contract's lists do. */
const CHOICE_LIST_LIMITS = { types: 40, roles: 200, topics: 200, people: 500, owners: 200 } as const;

/** POST /api/v1/timeline/filter-choices: what the filters may offer, from the entries the user may open (FR-012). */
export async function getTimelineFilterChoicesDoor(services: RegisterDoorServices, call: InteractionDoorCall): Promise<RegisterDoorOutcome> {
  const query = checkedSubjectOf(call.body);
  if ("field" in query) return refused(query.field);
  const reader = createRegisterReader(services, call.claims, call.requestId, services.access.registerStore);
  if (!reader) return unavailable;
  return asOneRead(reader, "getTimelineFilterChoices", () => filterChoices(services, reader, query));
}

async function filterChoices(
  services: RegisterDoorServices, reader: RegisterReader, query: Pick<CheckedQuery, "recordType" | "recordId">,
): Promise<RegisterDoorOutcome> {
  const opened = await openSubject(services, reader, query);
  if ("kind" in opened) return opened;
  const { subjectPeople, problemOf } = opened;
  try {
    const kinds = kindsFor(query.recordType, {}).filter((kind) => kind.choices !== undefined);
    const kindCall = { reader, subject: query, subjectPeople, filters: {}, now: (services.now ?? (() => new Date()))() };
    const each = [];
    for (const kind of kinds) each.push(await kind.choices!(kindCall, CHOICES_SCAN_LIMIT));
    // Each value once, whichever kinds offer it.
    const once = <T>(values: T[], idOf: (value: T) => string, most: number) => [...new Map(values.map((value) => [idOf(value), value])).values()].slice(0, most);
    return {
      kind: "ok",
      body: {
        types: once(each.flatMap((kind) => kind.types), (type) => type.code, CHOICE_LIST_LIMITS.types),
        roles: once(each.flatMap((kind) => kind.roles), (role) => role.id, CHOICE_LIST_LIMITS.roles),
        topics: once(each.flatMap((kind) => kind.topics), (topic) => topic.id, CHOICE_LIST_LIMITS.topics),
        people: once(each.flatMap((kind) => kind.people), (person) => person.id, CHOICE_LIST_LIMITS.people),
        owners: once(each.flatMap((kind) => kind.owners), (owner) => owner.id, CHOICE_LIST_LIMITS.owners),
        complete: each.every((kind) => kind.complete),
      },
    };
  } catch (error) {
    if (error instanceof TimelineReadFailure) return problemOf(error.failure, "many");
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
  return asOneRead(reader, "getTimeline", () => timelinePage(services, reader, query));
}

async function timelinePage(services: RegisterDoorServices, reader: RegisterReader, query: CheckedQuery): Promise<RegisterDoorOutcome> {
  const opened = await openSubject(services, reader, query);
  if ("kind" in opened) return opened;
  const { subjectPeople, rollUpComplete, problemOf } = opened;

  try {
    // A person filter must name a person the user may open: a hidden one and an unknown one are the same refusal, so the
    // filter cannot be used to find out whether a person exists (FS-ACC-04).
    if (query.filters.person !== undefined) {
      const found = await reader.listIn("person", "id", [query.filters.person], { fields: ["fullName"], includeArchived: true });
      if (!found.ok) return problemOf(found.failure, "many");
      if (found.value.length === 0) return refused("filters.person");
    }
    // A lens names roles of the right side only: the role list says which (400 naming the field, before any page is read).
    let lens: RoleLensChoice | undefined;
    if (query.lens !== undefined) {
      const checked = readLensInput(query.lens, await readRoles(reader));
      if (!checked.ok) return refused(checked.field === "internalRole" || checked.field === "externalRole" ? `lens.${checked.field}` : "lens");
      lens = checked.lens;
    }
    const pageSize = query.pageSize ?? await reader.defaultPageSize();
    const outcome = await mergeTimeline({
      call: {
        reader, subject: { recordType: query.recordType, recordId: query.recordId }, subjectPeople,
        filters: query.filters, now: (services.now ?? (() => new Date()))(),
        ...(lens === undefined ? {} : { lens }),
      },
      pageSize,
      cursor: query.cursor,
      // The door has already refused a call with no cursor key.
      cursorKey: services.cursorKey!,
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
