// F-020 T034 (FR-005, FR-006, FR-020, FR-022, FR-025; data-model section 6, PC-01 to PC-09): the checks every proposed value
// passes before it is shown or stored, as the signed-in user. One function, `shownValueOf`, decides a value from what the
// log row holds, so the check at store time and the check at every later view are the same code and cannot drift apart.
//
// A record the user may not open, a record that is not there and a made-up id all read as "nothing" (`readOne`), so a
// value that fails is left out with no sign of why. Nothing here reads a mailbox or writes anything.
import type { CaptureProposalValue } from "../../../../../connectors/assistant/port";
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../../packages/access-model";
import type { TableName } from "../../../../../packages/canonical-model/types";
import { factsOf } from "../../access/record-facts";
import type { RegisterReader } from "../../register/register-reads";
import type { ReadResult } from "../../register/visible-organisation";
import { MOST_NAME_LENGTH, MOST_NOT_KNOWN_NAMES, MOST_SUMMARY, PROPOSAL_CAPS } from "./proposal-limits";
import type { NamedPerson } from "./proposal-types";

/** The seven fields, in the order their rows are written and shown. */
export const FIELD_ORDER = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"] as const;
export type AiField = (typeof FIELD_ORDER)[number];

const SENTIMENTS: readonly string[] = ["positive", "neutral", "negative"];
const MOST_TITLE = 200;
const MOST_DATE_AS_WRITTEN = 100;
const MOST_SPANS = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Span { start: number; end: number }

/** What a log row's `sources` column holds besides the request: the cited spans, and for an organisation the person it is of. */
export interface ValueSources {
  spans: Span[];
  /** Only on an organisation row: the row's value is the organisation id, and PC-02 needs the person it was proposed for. */
  personId?: string;
}

export interface CheckContext {
  reader: RegisterReader;
  user: UserAccess;
  /** Hub ids of the internal people among the source's people, matched by work email: the only owners PC-06 allows. */
  internalSourcePeople: ReadonlySet<string>;
  /** The fields in Suggest mode now (PC-08). */
  fieldsOn: ReadonlySet<string>;
}

/** A value that passed every check: the text the row holds, what it cites, and what the reply shows. */
export interface CheckedValue {
  field: AiField;
  value: string;
  sources: ValueSources;
  shown: Record<string, unknown>;
}

type Checked = ReadResult<Record<string, unknown> | undefined>;

const nothing: Checked = { ok: true, value: undefined };
const shownAs = (shown: Record<string, unknown>): Checked => ({ ok: true, value: shown });

/** The user's right to create a commitment somewhere: without it no draft commitment is offered (FR-020). */
export function mayCreateCommitments(user: UserAccess): boolean {
  return user.scopes.some((scope) => decideAction(user, "create", factsOf("commitment", { scope, sensitivity: "general", status: "open", responsiblePerson: user.hubUserId })).allowed);
}

/** One record as the user may open it, or nothing. An id that is not a uuid is never sent to the store. */
async function openable(reader: RegisterReader, table: TableName, id: unknown, fields: string[]): Promise<ReadResult<StoredRecord | undefined>> {
  if (typeof id !== "string" || !UUID.test(id)) return { ok: true, value: undefined };
  return reader.readOne(table, id.toLowerCase(), fields);
}

const textOf = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

function parsed(text: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

/** PC-06: a date is real when writing it out again gives the same day (30 February does not). */
function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const day = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === date;
}

// ----- one check for each field -----

function summaryShown(value: string, sources: ValueSources): Checked {
  // PC-07: too long is dropped, never cut. An empty summary says nothing.
  if (value.trim() === "" || value.length > MOST_SUMMARY) return nothing;
  return shownAs({ text: value, spans: sources.spans });
}

/** PC-05 and PC-09: on the scale, and only for a user who holds the column profile. */
function sentimentShown(value: string, user: UserAccess): Checked {
  return SENTIMENTS.includes(value) && user.holdsColumnProfile ? shownAs({ sentiment: value }) : nothing;
}

/** PC-04. */
async function topicShown(reader: RegisterReader, value: string): Promise<Checked> {
  const read = await openable(reader, "topic", value, ["name", "active"]);
  if (!read.ok || read.value === undefined || read.value.active !== true) return read.ok ? nothing : read;
  return shownAs({ topicId: read.value.id, name: String(read.value.name ?? "") });
}

/** PC-01. A person whose name the user may not see is not shown either: there would be nothing to show. */
async function personShown(reader: RegisterReader, value: string): Promise<Checked> {
  const read = await openable(reader, "person", value, ["fullName", "personType"]);
  if (!read.ok || read.value === undefined) return read.ok ? nothing : read;
  const name = textOf(read.value.fullName);
  const personType = read.value.personType;
  if (name === undefined || (personType !== "external" && personType !== "internal")) return nothing;
  return shownAs({ personId: read.value.id, name, personType });
}

/** PC-01 and PC-02: the organisation is open to the user, and is the one the proposed person belongs to now. */
async function organisationShown(reader: RegisterReader, value: string, sources: ValueSources): Promise<Checked> {
  const organisation = await openable(reader, "organisation", value, ["name"]);
  if (!organisation.ok || organisation.value === undefined) return organisation.ok ? nothing : organisation;
  const person = await openable(reader, "person", sources.personId, ["organisation"]);
  if (!person.ok || person.value === undefined) return person.ok ? nothing : person;
  if (person.value.organisation !== organisation.value.id) return nothing;
  return shownAs({ organisationId: organisation.value.id, name: String(organisation.value.name ?? ""), personId: person.value.id });
}

/** PC-01 and PC-03: the person and the role are open, the role is active, and it is on the person's side. */
async function roleShown(reader: RegisterReader, value: string): Promise<Checked> {
  const pair = parsed(value);
  if (pair === undefined) return nothing;
  const person = await openable(reader, "person", pair.person, ["personType"]);
  if (!person.ok || person.value === undefined) return person.ok ? nothing : person;
  const role = await openable(reader, "role", pair.role, ["name", "active", "side"]);
  if (!role.ok || role.value === undefined) return role.ok ? nothing : role;
  const sideOfPerson = person.value.personType === "internal" ? "client" : person.value.personType === "external" ? "stakeholder" : undefined;
  if (role.value.active !== true || sideOfPerson === undefined || role.value.side !== sideOfPerson) return nothing;
  return shownAs({ personId: person.value.id, roleId: role.value.id, roleName: String(role.value.name ?? "") });
}

/** PC-06 for the text of a draft: the pieces the draft needs, in the form the reply shows them, or nothing. */
function wellFormedDraft(value: string): { title: string; madeBy: string; dueDate: string | null; dateAsWritten: string | null; owner: string | null } | undefined {
  const draft = parsed(value);
  if (draft === undefined) return undefined;
  const title = textOf(draft.title)?.trim() ?? "";
  // A title that is too long is dropped, never cut: the person could not tell what was left out.
  if (title === "" || title.length > MOST_TITLE) return undefined;
  if (draft.madeBy !== "client" && draft.madeBy !== "stakeholder") return undefined;
  const dueDate = draft.dueDate ?? null;
  if (dueDate !== null && (typeof dueDate !== "string" || !isRealDate(dueDate))) return undefined;
  const written = textOf(draft.dateAsWritten);
  const dateAsWritten = written !== undefined && written.length <= MOST_DATE_AS_WRITTEN ? written : null;
  const owner = draft.owner ?? null;
  if (owner !== null && typeof owner !== "string") return undefined;
  return { title, madeBy: draft.madeBy, dueDate, dateAsWritten, owner };
}

/** PC-01 and PC-06: a well formed draft whose owner, if any, is an internal person among the source people the user may open. */
async function deadlineShown(context: CheckContext, value: string): Promise<Checked> {
  if (!mayCreateCommitments(context.user)) return nothing;
  const draft = wellFormedDraft(value);
  if (draft === undefined) return nothing;
  let owner: { personId: string; name: string } | null = null;
  if (draft.owner !== null) {
    if (!context.internalSourcePeople.has(draft.owner.toLowerCase())) return nothing;
    const person = await personShown(context.reader, draft.owner);
    if (!person.ok || person.value === undefined) return person;
    if (person.value.personType !== "internal") return nothing;
    owner = { personId: String(person.value.personId), name: String(person.value.name) };
  }
  return shownAs({ title: draft.title, madeBy: draft.madeBy, dueDate: draft.dueDate, dateAsWritten: draft.dateAsWritten, owner, status: "open" });
}

/**
 * Whether a value is shown, and how. `field` is the row's field and `value` its `suggestedValue`; the checks of PC-01
 * to PC-09 run as the signed-in user. A field that is Off now (PC-08) shows nothing.
 */
export async function shownValueOf(context: CheckContext, field: string, value: string, sources: ValueSources): Promise<Checked> {
  if (!context.fieldsOn.has(field)) return nothing;
  const { reader, user } = context;
  switch (field) {
    case "summary": return summaryShown(value, sources);
    case "sentiment": return sentimentShown(value, user);
    case "topics": return topicShown(reader, value);
    case "people": return personShown(reader, value);
    case "organisations": return organisationShown(reader, value, sources);
    case "roles": return roleShown(reader, value);
    case "deadlines": return deadlineShown(context, value);
    default: return nothing;
  }
}

// ----- store time: from the assistant's reply to the values worth a row -----

/** The text a row holds for each value of a reply, before any check. `personId` is the person an organisation is of. */
interface Candidate { field: AiField; value: string; personId?: string }

/** A name the hub may list as not known: not empty, short enough, and written in what the assistant was sent. */
export function usableName(name: string, namesText: string): string | undefined {
  const trimmed = name.trim();
  return trimmed !== "" && trimmed.length <= MOST_NAME_LENGTH && namesText.includes(trimmed) ? trimmed : undefined;
}

const roleText = (person: string, role: string): string => JSON.stringify({ person, role });

function draftText(deadline: NonNullable<CaptureProposalValue["deadlines"]>[number]): string {
  return JSON.stringify({
    title: deadline.title.trim(), madeBy: deadline.madeBy, dueDate: deadline.dueDate ?? null, dateAsWritten: deadline.dateAsWritten ?? null,
    owner: deadline.ownerPersonId ?? null, status: "open",
  });
}

/** The spans that lie inside the body the hub sent; any other is ignored (FR-007). */
function spansWithin(spans: readonly Span[], bodyLength: number): Span[] {
  return spans.filter((span) => Number.isInteger(span.start) && Number.isInteger(span.end) && span.start >= 0 && span.end > span.start && span.end <= bodyLength).slice(0, MOST_SPANS);
}

/** Every value of the reply as a candidate, in the order of its field; the caps are applied after the checks. */
function candidatesOf(reply: CaptureProposalValue): Record<AiField, Candidate[]> {
  const make = (field: AiField, values: Array<string | { value: string; personId?: string }>): Candidate[] =>
    values.map((entry) => (typeof entry === "string" ? { field, value: entry } : { field, value: entry.value, personId: entry.personId }));
  return {
    summary: reply.summary === undefined ? [] : make("summary", [reply.summary.text]),
    sentiment: reply.sentiment === undefined ? [] : make("sentiment", [reply.sentiment]),
    topics: make("topics", (reply.topics ?? []).map((topic) => topic.topicId)),
    people: make("people", (reply.people ?? []).flatMap((person) => (person.personId === undefined ? [] : [person.personId]))),
    organisations: make("organisations", (reply.organisations ?? []).map((organisation) => ({ value: organisation.organisationId, personId: organisation.personId }))),
    roles: make("roles", (reply.roles ?? []).map((role) => roleText(role.personId, role.roleId))),
    deadlines: make("deadlines", (reply.deadlines ?? []).map(draftText)),
  };
}

export interface ReplyChecks {
  /** In field order, each field within its cap. At most 52. */
  values: CheckedValue[];
  /** Names the assistant found that match no person the user may open and that the source text holds (DEC-F020-08). */
  notKnownNames: string[];
  /** The people the user may open now, by id and name as written: kept so a later loss of access still lists the name. */
  namedPeople: NamedPerson[];
}

export interface ReplySource {
  /** The body as sent: spans are measured in it. */
  bodyText: string;
  /** All the text sent in which a name may occur: subject, listed people and body. A not-known name must occur in it. */
  namesText: string;
  /** Hub ids of the people F-018 matched by work email: they get no `people` row (FR-006). */
  matchedPeople: ReadonlySet<string>;
}

/**
 * The people the assistant named, sorted by what the user may open now: a name with no id, or an id that fails PC-01, is
 * not known; a person the user may open is kept by id and name, so a later view can list the name should that change.
 */
async function namedPeopleOf(context: CheckContext, reply: CaptureProposalValue, source: ReplySource): Promise<ReadResult<{ notKnownNames: string[]; namedPeople: NamedPerson[] }>> {
  const notKnownNames: string[] = [];
  const namedPeople: NamedPerson[] = [];
  for (const person of reply.people ?? []) {
    const name = usableName(person.name, source.namesText);
    if (name === undefined || notKnownNames.includes(name)) continue;
    if (person.personId !== undefined) {
      const opened = await personShown(context.reader, person.personId);
      if (!opened.ok) return opened;
      if (opened.value !== undefined) {
        if (namedPeople.length < PROPOSAL_CAPS.people) namedPeople.push({ personId: person.personId, name });
        continue;
      }
    }
    if (notKnownNames.length < MOST_NOT_KNOWN_NAMES) notKnownNames.push(name);
  }
  return { ok: true, value: { notKnownNames, namedPeople } };
}

/**
 * The names a stored proposal lists as not known now: those kept when it was stored, then the names of people the user can
 * no longer open. The reply is then the one a made-up id would have given, with no hint that the record exists (FS-ACC-09).
 */
export async function notKnownNamesNow(context: CheckContext, stored: { notKnownNames: readonly string[]; namedPeople?: readonly NamedPerson[] }): Promise<ReadResult<string[]>> {
  const names = [...stored.notKnownNames];
  for (const { personId, name } of stored.namedPeople ?? []) {
    const opened = await personShown(context.reader, personId);
    if (!opened.ok) return opened;
    if (opened.value === undefined && !names.includes(name)) names.push(name);
  }
  return { ok: true, value: names.slice(0, MOST_NOT_KNOWN_NAMES) };
}

/**
 * Checks a whole reply as the user. A value that fails a check leaves no trace: it is not in `values`, so no row is written
 * for it (P-03, DEC-F020-09). A field that is Off is not looked at. The first store failure stops the checks.
 */
export async function checkReply(context: CheckContext, reply: CaptureProposalValue, source: ReplySource): Promise<ReadResult<ReplyChecks>> {
  const candidates = candidatesOf(reply);
  const spans = spansWithin(reply.summary?.spans ?? [], source.bodyText.length);
  const values: CheckedValue[] = [];
  for (const field of FIELD_ORDER) {
    const cap = field in PROPOSAL_CAPS ? PROPOSAL_CAPS[field as keyof typeof PROPOSAL_CAPS] : 1;
    let kept = 0;
    for (const candidate of candidates[field]) {
      if (kept === cap) break;
      // A person F-018 matched by work email is shown as matched, so the AI's same person is merged into that match.
      if (field === "people" && source.matchedPeople.has(candidate.value.toLowerCase())) continue;
      const sources: ValueSources = { spans: field === "summary" ? spans : [], ...(candidate.personId === undefined ? {} : { personId: candidate.personId }) };
      const checked = await shownValueOf(context, field, candidate.value, sources);
      if (!checked.ok) return checked;
      if (checked.value === undefined) continue;
      values.push({ field, value: candidate.value, sources, shown: checked.value });
      kept += 1;
    }
  }
  const people = context.fieldsOn.has("people") ? await namedPeopleOf(context, reply, source) : { ok: true as const, value: { notKnownNames: [], namedPeople: [] } };
  return people.ok ? { ok: true, value: { values, ...people.value } } : people;
}
