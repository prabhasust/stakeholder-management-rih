// The `$filter` and `$orderby` terms of F-016's list options for interactions (CR-F016-01 part C; FR-001, FR-004,
// FR-008, FR-009, FR-010, FR-020, FR-035). Each term is built from checked values only, so nothing a caller sends can
// change the shape of the filter. A value the option refuses throws a FieldError naming the option; the connector
// turns it into `bad_data` before any call. Column names come from mapping.ts, never from this file.
import type { ListQuery, OrderTerm } from "./port";
import {
  associationOf, entitySetOf, equalsTerm, FieldError, idColumnOfTable, inTerm, isRecordId, topicsRelationshipOf, vendorColumnOf,
} from "./mapping";
import type { TableName } from "../../packages/canonical-model/types";

const MAX_LINKED_PEOPLE = 100;
const MAX_TEXT_LENGTH = 100;
const MAX_SORT_TERMS = 2;
/** A UTC date-time as the store writes it, with or without a fraction of a second. */
const UTC_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;
const REMOVALS: readonly unknown[] = ["archived", "soft-deleted"];

function columnOf(table: TableName, field: string, option: string): string {
  const column = vendorColumnOf(table, field);
  if (!column) throw new FieldError(option, `${table}.${field} cannot be filtered`);
  return column;
}

const quoted = (text: string): string => `'${text.replaceAll("'", "''")}'`;

function checkedDateTime(value: unknown, option: string): string {
  if (typeof value !== "string" || !UTC_DATE_TIME.test(value) || Number.isNaN(Date.parse(value))) {
    throw new FieldError(option, `${option} must be a UTC date-time`);
  }
  return value;
}

/** The interactions with an active link to any of 1 to 100 people: `any()` over the links, one `In`, and the link not archived. */
function linkedPersonTerm(people: unknown): string {
  if (!Array.isArray(people) || people.length < 1 || people.length > MAX_LINKED_PEOPLE || !people.every(isRecordId)) {
    throw new FieldError("linkedPersonIn", `linkedPersonIn takes 1 to ${MAX_LINKED_PEOPLE} person ids`);
  }
  const inList = inTerm("link", "person", people);
  const stateColumn = columnOf("link", "state", "linkedPersonIn");
  return `${entitySetOf("link")}/any(l:${inList} and l/${stateColumn} eq 0)`;
}

function occurredBetweenTerm(range: { from: string; to: string }): string {
  const from = checkedDateTime(range?.from, "occurredBetween");
  const to = checkedDateTime(range?.to, "occurredBetween");
  if (Date.parse(from) >= Date.parse(to)) throw new FieldError("occurredBetween", "occurredBetween must start before it ends");
  const column = columnOf("interaction", "occurredAt", "occurredBetween");
  return `${column} ge ${from} and ${column} lt ${to}`;
}

/**
 * Text in the subject or the summary (F-016 FR-012). `notes` is never searched: it is opinion, kept out of every filter
 * (FR-016). A column hidden from the caller reads as nothing in the store, so it never matches. The hub can also hide a
 * field by its own setting, which the store does not know, so those are named in `skipped` and not searched.
 */
function textContainsTerm(text: unknown, skipped: readonly string[] = []): string {
  if (typeof text !== "string" || text.length < 1 || text.length > MAX_TEXT_LENGTH) {
    throw new FieldError("textContains", `textContains takes 1 to ${MAX_TEXT_LENGTH} characters`);
  }
  const searched = ["subject", "summary"]
    .filter((field) => !skipped.includes(field))
    .map((field) => `contains(${columnOf("interaction", field, "textContains")},${quoted(text)})`);
  // With every searched field hidden there is nothing the caller's words may match.
  if (searched.length === 0) return `${idColumnOfTable("interaction")} eq 00000000-0000-0000-0000-000000000000`;
  return `(${searched.join(" or ")})`;
}

function relatedToTerm(table: TableName, related: { topics: string }): string {
  const topicId = related?.topics;
  const association = associationOf(table, topicsRelationshipOf(table) ?? "", String(topicId));
  if (!isRecordId(topicId) || !association) throw new FieldError("relatedTo", "relatedTo must name a topic id");
  return `${association.navigation}/any(t:t/${idColumnOfTable("topic")} eq ${topicId})`;
}

/** Every confirmed interaction, and the drafts of this one hub user; another user's draft is never listed. */
function draftOwnerTerm(owner: unknown): string {
  if (!isRecordId(owner)) throw new FieldError("draftOwner", "draftOwner must be a hub user id");
  const status = (value: string): string => equalsTerm("interaction", "status", value);
  return `(${status("confirmed")} or (${status("draft")} and ${equalsTerm("interaction", "responsiblePerson", owner)}))`;
}

function removalTerm(removal: unknown): string {
  if (!REMOVALS.includes(removal)) throw new FieldError("removal", "removal must be archived or soft-deleted");
  return equalsTerm("interaction", "removal", removal);
}

/** The sort terms of a query as an array of one or two; any other count is refused. */
export function sortTermsOf(orderBy: ListQuery["orderBy"]): OrderTerm[] {
  const terms = orderBy === undefined ? [] : Array.isArray(orderBy) ? orderBy : [orderBy];
  if (terms.length > MAX_SORT_TERMS || terms.some((term) => term?.direction !== "asc" && term?.direction !== "desc")) {
    throw new FieldError("orderBy", `orderBy takes one or ${MAX_SORT_TERMS} fields`);
  }
  return terms;
}

/** The `$orderby` text: the chosen columns and directions, then the id column ascending, so the order is total. */
export function orderByTextOf(table: TableName, orderBy: NonNullable<ListQuery["orderBy"]>): string {
  const terms = sortTermsOf(orderBy);
  if (terms.length === 0) throw new FieldError("orderBy", "orderBy names no field");
  const columns = terms.map((term) => `${columnOf(table, term.field, "orderBy")} ${term.direction}`);
  return [...columns, `${idColumnOfTable(table)} asc`].join(",");
}

/** A keyset value written as the store reads it: a number, a UTC date-time and an id bare; any other text quoted. */
function keysetLiteral(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") throw new FieldError("after", "after holds only text and numbers");
  return UTC_DATE_TIME.test(value) || isRecordId(value) ? value : quoted(value);
}

/**
 * The rows after a given row in the sort order: for sort columns (a, b) and the id, `a past A`, or `a eq A and b past B`,
 * or `a eq A and b eq B and id gt ID`, where "past" is `gt` for ascending and `lt` for descending.
 */
function afterTerm(table: TableName, orderBy: ListQuery["orderBy"], after: NonNullable<ListQuery["after"]>): string {
  const terms = sortTermsOf(orderBy);
  if (terms.length === 0 || !Array.isArray(after.values) || after.values.length !== terms.length || !isRecordId(after.id)) {
    throw new FieldError("after", "after needs one value for each sort field and the id of the last row");
  }
  const columns = terms.map((term) => columnOf(table, term.field, "after"));
  const values = after.values.map(keysetLiteral);
  const equalToEarlier = (count: number): string[] => columns.slice(0, count).map((column, index) => `${column} eq ${values[index]}`);
  const alternatives = terms.map((term, index) => {
    const past = `${columns[index]} ${term.direction === "asc" ? "gt" : "lt"} ${values[index]}`;
    return `(${[...equalToEarlier(index), past].join(" and ")})`;
  });
  alternatives.push(`(${[...equalToEarlier(terms.length), `${idColumnOfTable(table)} gt ${after.id}`].join(" and ")})`);
  return `(${alternatives.join(" or ")})`;
}

/** The interaction-only options as filter terms. Naming one of them for another table is refused. */
export function interactionTerms(table: TableName, query: ListQuery): string[] {
  const asked = [query.linkedPersonIn, query.occurredBetween, query.textContains, query.relatedTo, query.draftOwner, query.removal];
  if (table === "document") {
    // F-024 CR-F024-01 part C: of the interaction options, a document takes `relatedTo` (its topics) alone.
    const others = [query.linkedPersonIn, query.occurredBetween, query.textContains, query.draftOwner, query.removal];
    if (others.some((option) => option !== undefined)) throw new FieldError("table", "the option is for interactions only");
    return query.relatedTo !== undefined ? [relatedToTerm(table, query.relatedTo)] : [];
  }
  if (table !== "interaction") {
    if (asked.some((option) => option !== undefined)) throw new FieldError("table", "the option is for interactions only");
    return [];
  }
  if (query.removal !== undefined && !query.includeArchived) throw new FieldError("removal", "removal needs includeArchived");
  return [
    ...(query.linkedPersonIn !== undefined ? [linkedPersonTerm(query.linkedPersonIn)] : []),
    ...(query.occurredBetween !== undefined ? [occurredBetweenTerm(query.occurredBetween)] : []),
    ...(query.textContains !== undefined ? [textContainsTerm(query.textContains, query.textSkips)] : []),
    ...(query.relatedTo !== undefined ? [relatedToTerm(table, query.relatedTo)] : []),
    ...(query.draftOwner !== undefined ? [draftOwnerTerm(query.draftOwner)] : []),
    ...(query.removal !== undefined ? [removalTerm(query.removal)] : []),
  ];
}

/** The keyset term, built apart from the rest because it needs the sort. */
export function keysetTerms(table: TableName, query: ListQuery): string[] {
  if (query.after === undefined) return [];
  if (query.cursor) throw new FieldError("after", "after and cursor cannot be used together");
  return [afterTerm(table, query.orderBy, query.after)];
}
