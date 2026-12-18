// F-016 (FR-013 to FR-016, FR-019; contracts/interaction-bff.openapi.yaml InteractionCreate, InteractionChange): the
// input limits of the two interaction writes, checked before the store is asked anything. A body outside them is
// refused 400 naming the first property at fault, never its value. Only the contract's properties are taken, so a body
// that names `status`, `owner` or `responsiblePerson` is refused by that name: who owns it and what state it is in come
// from the signed-in user and from F-006, never from the body.
// What is kept is in the store's field names: the request's `type` is the store's `interactionType`.
import { parseSourceReference, SOURCE_TYPES, type ParsedSource, type SourceType } from "./source-reference";
import { TIMELINE_EARLIEST, TIMELINE_LATEST } from "./timeline-window";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPE_CODE = /^[a-z][a-z0-9-]{0,49}$/;
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;
const TEAM_SCOPES = ["network", "retail-facing"] as const;
const SENSITIVITIES = ["general", "sensitive", "restricted"] as const;
const TEXT_FIELDS = ["summary", "notes", "decisions", "outcomes", "stakeholderViews"] as const;
const MOST_PEOPLE = 40;
const MOST_TOPICS = 10;
const MAX_TEXT = 4_000;
const MAX_SUBJECT = 200;

export type InputCheck<T> = { ok: true; value: T } | { ok: false; field: string };
const refused = (field: string): { ok: false; field: string } => ({ ok: false, field: field.slice(0, 60) });

export interface PersonOnInteraction {
  person: string;
  role: string;
  /**
   * F-015 FR-014: the shown role suggestions this row came from (lower case ids). Two rows with the same person and role are one link
   * and keep each of their suggestions. Only a change of a draft may name one; the door checks that against what is shown.
   */
  suggestions?: string[];
}

/** What a create or a change carries, in the store's names. A property that was not sent is absent. */
export interface InteractionInput {
  interactionType?: string;
  occurredAt?: string;
  subject?: string;
  /** The text fields sent; `null` clears one. */
  texts: Record<string, string | null>;
  people?: PersonOnInteraction[];
  /** F-015 FR-014: the shown suggestions the user removed (lower case ids). Recorded as rejected with the links. */
  rejectedSuggestions?: string[];
  topics?: string[];
  /** A change may clear the source with `null`. A source is the one item its reference names, not yet read (FR-024). */
  source?: null | ParsedSource;
  scope?: typeof TEAM_SCOPES[number];
  sensitivity?: typeof SENSITIVITIES[number];
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isUuid = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

/**
 * The date and time as a UTC instant, or undefined when it is not one a timeline can show (NFR-DAT-06): a real calendar
 * day (JavaScript would roll 30 February into March) inside the window a timeline reads.
 */
function instantOf(value: unknown): string | undefined {
  if (typeof value !== "string" || !DATE_TIME.test(value)) return undefined;
  const day = value.slice(0, 10);
  const dayStart = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(dayStart) || !new Date(dayStart).toISOString().startsWith(day)) return undefined;
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed) || parsed < Date.parse(TIMELINE_EARLIEST) || parsed > Date.parse(TIMELINE_LATEST)) return undefined;
  return new Date(parsed).toISOString();
}

/** The text fields of `fields`, each a string up to 4,000 characters or null; or the name of the one at fault. */
function textsOf(fields: unknown): InputCheck<Record<string, string | null>> {
  if (!isObject(fields)) return refused("fields");
  const texts: Record<string, string | null> = {};
  for (const [name, value] of Object.entries(fields)) {
    if (!(TEXT_FIELDS as readonly string[]).includes(name)) return refused(name);
    if (value !== null && (typeof value !== "string" || value.length > MAX_TEXT)) return refused(name);
    texts[name] = value;
  }
  return { ok: true, value: texts };
}

/** The people list: at most 40 pairs of a person and a role, each a uuid. The same pair twice is one link. */
function peopleOf(value: unknown): PersonOnInteraction[] | undefined {
  if (!Array.isArray(value) || value.length > MOST_PEOPLE) return undefined;
  const pairs = new Map<string, PersonOnInteraction>();
  const seenSuggestions = new Set<string>();
  for (const member of value) {
    if (!isObject(member) || Object.keys(member).some((name) => name !== "person" && name !== "role" && name !== "suggestion")) return undefined;
    if (!isUuid(member.person) || !isUuid(member.role)) return undefined;
    const pair = `${member.person.toLowerCase()} ${member.role.toLowerCase()}`;
    const held = pairs.get(pair) ?? { person: member.person.toLowerCase(), role: member.role.toLowerCase() };
    if (member.suggestion !== undefined) {
      // One suggestion is one decision: the same id on two rows is refused like an id that is not shown (one body).
      if (!isUuid(member.suggestion) || seenSuggestions.has(member.suggestion.toLowerCase())) return undefined;
      seenSuggestions.add(member.suggestion.toLowerCase());
      held.suggestions = [...(held.suggestions ?? []), member.suggestion.toLowerCase()];
    }
    pairs.set(pair, held);
  }
  return [...pairs.values()];
}

/** The removed suggestions: at most 19 distinct uuids (contract `rejectedSuggestions`). */
function rejectedSuggestionsOf(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || value.length > 19 || !value.every(isUuid)) return undefined;
  const ids = value.map((id) => id.toLowerCase());
  return new Set(ids).size === ids.length ? ids : undefined;
}

function topicsOf(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || value.length > MOST_TOPICS || !value.every(isUuid)) return undefined;
  const ids = value.map((id) => id.toLowerCase());
  return new Set(ids).size === ids.length ? ids : undefined;
}

/** The source object: its kind and one reference in an accepted form, and no other property. */
function sourceOf(value: unknown): ParsedSource | undefined {
  if (!isObject(value) || Object.keys(value).some((name) => name !== "sourceType" && name !== "reference")) return undefined;
  const { sourceType, reference } = value;
  if (!(SOURCE_TYPES as readonly unknown[]).includes(sourceType) || typeof reference !== "string") return undefined;
  return parseSourceReference(sourceType as SourceType, reference);
}

/** Checks each property that is there; `required` properties must be there. */
function checkedInput(body: unknown, required: readonly string[], forChange: boolean): InputCheck<InteractionInput> {
  if (!isObject(body)) return refused("body");
  const allowed = ["type", "occurredAt", "subject", "fields", "people", "topics", "source", ...(forChange ? ["rejectedSuggestions"] : ["scope", "sensitivity"])];
  const unknown = Object.keys(body).find((name) => !allowed.includes(name));
  if (unknown !== undefined) return refused(unknown);
  for (const name of required) if (body[name] === undefined) return refused(name);
  if (forChange && Object.keys(body).length === 0) return refused("body");

  const input: InteractionInput = { texts: {} };
  if (body.type !== undefined) {
    if (typeof body.type !== "string" || !TYPE_CODE.test(body.type)) return refused("type");
    input.interactionType = body.type;
  }
  if (body.occurredAt !== undefined) {
    const instant = instantOf(body.occurredAt);
    if (instant === undefined) return refused("occurredAt");
    input.occurredAt = instant;
  }
  if (body.subject !== undefined) {
    if (typeof body.subject !== "string" || body.subject.trim() === "" || body.subject.length > MAX_SUBJECT) return refused("subject");
    input.subject = body.subject.trim();
  }
  if (body.fields !== undefined) {
    const texts = textsOf(body.fields);
    if (!texts.ok) return texts;
    input.texts = texts.value;
  }
  if (body.people !== undefined) {
    const people = peopleOf(body.people);
    if (people === undefined) return refused("people");
    // A create has no suggestion to decide: naming one is the same refusal as naming one that is not shown (FR-014).
    if (!forChange && people.some((member) => member.suggestions !== undefined)) return refused("people");
    input.people = people;
  }
  if (body.rejectedSuggestions !== undefined) {
    const rejected = rejectedSuggestionsOf(body.rejectedSuggestions);
    if (rejected === undefined) return refused("rejectedSuggestions");
    // A suggestion both kept on a row and removed is refused, with the one body of a suggestion that is not shown.
    const kept = new Set((input.people ?? []).flatMap((member) => member.suggestions ?? []));
    if (rejected.some((id) => kept.has(id))) return refused("people");
    input.rejectedSuggestions = rejected;
  }
  if (body.topics !== undefined) {
    const topics = topicsOf(body.topics);
    if (topics === undefined) return refused("topics");
    input.topics = topics;
  }
  if (body.source !== undefined) {
    // Only a change may clear a source. A source that is given must name one item in one of the accepted forms; the door
    // then reads it once as the user before it is kept (G3 item 1, FR-024).
    if (body.source === null && forChange) input.source = null;
    else {
      const source = sourceOf(body.source);
      if (source === undefined) return refused("source");
      input.source = source;
    }
  }
  if (body.scope !== undefined) {
    if (!(TEAM_SCOPES as readonly unknown[]).includes(body.scope)) return refused("scope");
    input.scope = body.scope as InteractionInput["scope"];
  }
  if (body.sensitivity !== undefined) {
    if (!(SENSITIVITIES as readonly unknown[]).includes(body.sensitivity)) return refused("sensitivity");
    input.sensitivity = body.sensitivity as InteractionInput["sensitivity"];
  }
  return { ok: true, value: input };
}

/**
 * The scope and level a create body asks for, when both are valid. F-006 decides a create on these alone, so a user who
 * may not create in that scope is refused (403) whatever else is wrong with the body, as the answer key says.
 */
export function proposedAccessOf(body: unknown): { scope: typeof TEAM_SCOPES[number]; sensitivity: typeof SENSITIVITIES[number] } | undefined {
  if (!isObject(body)) return undefined;
  const { scope, sensitivity } = body;
  if (!(TEAM_SCOPES as readonly unknown[]).includes(scope) || !(SENSITIVITIES as readonly unknown[]).includes(sensitivity)) return undefined;
  return { scope: scope as typeof TEAM_SCOPES[number], sensitivity: sensitivity as typeof SENSITIVITIES[number] };
}

/** POST /interactions: InteractionCreate. */
export function interactionCreateOf(body: unknown): InputCheck<InteractionInput> {
  return checkedInput(body, ["type", "occurredAt", "subject", "people", "scope", "sensitivity"], false);
}

/** PATCH /interactions/{id}: InteractionChange; only what is sent changes. */
export function interactionChangeOf(body: unknown): InputCheck<InteractionInput> {
  return checkedInput(body, [], true);
}
