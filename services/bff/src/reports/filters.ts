// F-027: the five dashboard filters (data-model section 2): reading them from a request, and applying them to the rows
// that passed the access check.
import type { ReportRow } from "../../../../connectors/reports/mapping";
import { UUID } from "../api/risk-door-call";
import { canberraDayOf } from "../interactions/canberra-day";
import { textOf, type ReportTables, type ViewId } from "./report-types";

export interface ReportFilters {
  role?: string;
  topic?: string;
  organisation?: string;
  owner: "me" | "any";
  /** Canberra days, both included. */
  from: string;
  to: string;
  /**
   * True when the viewer gave no end date. `to` is then today for engagement activity, and work still to be done is not
   * cut off: later commitments count, and open and escalated risks count however old (FR-003, FR-004).
   */
  noEndDate: boolean;
}

export const FILTER_PARAMETERS = ["role", "topic", "organisation", "owner", "from", "to"] as const;

const MOST_MONTHS = 36;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const dayAt = (year: number, monthIndex: number, day: number) => new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);

/** The day this many months after `day`. */
function monthsAfter(day: string, months: number): string {
  const [year, month, date] = day.split("-").map(Number);
  return dayAt(year, month - 1 + months, date);
}

const isDay = (text: string) => DAY.test(text) && monthsAfter(text, 0) === text;

/** P-F027-02: the whole months (12 unless set otherwise) before the current month, and the current month up to today. */
function defaultFrom(today: string, periodMonths: number): string {
  const [year, month] = today.split("-").map(Number);
  return dayAt(year, month - 1 - periodMonths, 1);
}

/** The filters of one request, or the name of the first parameter that is not allowed. */
export function parseFilters(
  values: Record<string, string>, view: ViewId, today: string, periodMonths: number,
): { filters: ReportFilters } | { field: string } {
  for (const name of ["role", "topic", "organisation"] as const) {
    if (values[name] !== undefined && !UUID.test(values[name])) return { field: name };
  }
  // The Engager view starts on the viewer's own records; the others start unfiltered (FR-004).
  const owner = values.owner ?? (view === "engager" ? "me" : "any");
  if (owner !== "me" && owner !== "any") return { field: "owner" };
  const from = values.from ?? defaultFrom(today, periodMonths);
  const to = values.to ?? today;
  if (!isDay(from)) return { field: "from" };
  if (!isDay(to)) return { field: "to" };
  if (from > to || to > monthsAfter(from, MOST_MONTHS)) return { field: "from" };
  return {
    filters: {
      role: values.role?.toLowerCase(), topic: values.topic?.toLowerCase(), organisation: values.organisation?.toLowerCase(),
      owner, from, to, noEndDate: values.to === undefined,
    },
  };
}

/**
 * Whether a record dated `day` is in the period; one with no day is in every period.
 * @param runsOn true for a record that a missing end date does not cut off at today
 */
export function isInPeriod({ from, to, noEndDate }: ReportFilters, day: string | undefined, runsOn = false): boolean {
  return day === undefined || (day >= from && ((runsOn && noEndDate) || day <= to));
}

/** The viewer's own record ids, for "Me" (data-model section 4.5). */
export interface OwnRecords {
  interaction: Set<string>;
  commitment: Set<string>;
  risk: Set<string>;
}

/** How the rows that passed the check relate to each other. */
export interface Relations {
  rolesOf(interactionId: string): string[];
  topicsOf(interactionId: string): string[];
  peopleOf(interactionId: string): string[];
  /** The stakeholders and interactions an artefact link names for one commitment or risk. */
  linkedPeople(kind: "commitment" | "risk", id: string): string[];
  linkedInteractions(kind: "commitment" | "risk", id: string): string[];
  /** Undefined when the person, or their organisation, is not one the viewer may be shown. */
  organisationOf(stakeholderId: string): string | undefined;
  isShownInteraction(interactionId: string): boolean;
}

/** One column of the rows, listed under the value of another. */
function listedBy(rows: readonly ReportRow[], keyOf: (row: ReportRow) => string, column: string): Map<string, string[]> {
  const listed = new Map<string, string[]>();
  for (const row of rows) {
    const value = textOf(row[column]);
    if (value !== "") listed.set(keyOf(row), [...(listed.get(keyOf(row)) ?? []), value]);
  }
  return listed;
}

export function relationsOf(tables: ReportTables): Relations {
  const byInteraction = (row: ReportRow) => textOf(row.interactionId);
  const byArtefact = (row: ReportRow) => `${textOf(row.artefactKind)}:${textOf(row.artefactId)}`;
  const roles = listedBy(tables.InteractionLinks, byInteraction, "roleId");
  const people = listedBy(tables.InteractionLinks, byInteraction, "stakeholderId");
  const topics = listedBy(tables.InteractionTopics, byInteraction, "topicId");
  const artefactPeople = listedBy(tables.ArtefactLinks, byArtefact, "stakeholderId");
  const artefactInteractions = listedBy(tables.ArtefactLinks, byArtefact, "interactionId");
  const organisations = new Set(tables.Organisations.map((row) => textOf(row.organisationId)));
  const organisationByPerson = new Map(tables.Stakeholders
    .filter((row) => organisations.has(textOf(row.organisationId)))
    .map((row) => [textOf(row.stakeholderId), textOf(row.organisationId)]));
  const interactions = new Set(tables.Interactions.map((row) => textOf(row.interactionId)));

  return {
    rolesOf: (id) => roles.get(id) ?? [],
    topicsOf: (id) => topics.get(id) ?? [],
    peopleOf: (id) => people.get(id) ?? [],
    linkedPeople: (kind, id) => artefactPeople.get(`${kind}:${id}`) ?? [],
    linkedInteractions: (kind, id) => artefactInteractions.get(`${kind}:${id}`) ?? [],
    organisationOf: (id) => organisationByPerson.get(id),
    isShownInteraction: (id) => interactions.has(id),
  };
}

/** What a filter needs to know about one counted candidate. */
export interface Candidate {
  /** Undefined for a record in every period (a commitment with no due date). */
  day: string | undefined;
  /** True for a commitment: with no end date, one due after today counts too. */
  runsOn?: boolean;
  own: boolean;
  interactions: string[];
  people: string[];
}

/** Whether a record passes every filter. Role and topic are read from the record's interactions (data-model 2.1). */
export function matches(filters: ReportFilters, relations: Relations, candidate: Candidate): boolean {
  const { role, topic, organisation, owner } = filters;
  if (owner === "me" && !candidate.own) return false;
  if (!isInPeriod(filters, candidate.day, candidate.runsOn)) return false;
  if (role !== undefined && !candidate.interactions.some((id) => relations.rolesOf(id).includes(role))) return false;
  if (topic !== undefined && !candidate.interactions.some((id) => relations.topicsOf(id).includes(topic))) return false;
  return organisation === undefined || candidate.people.some((person) => relations.organisationOf(person) === organisation);
}

/** The Canberra day of a date or date-time column; undefined when it is empty. */
export function dayOfColumn(value: unknown): string | undefined {
  const text = textOf(value);
  if (text === "") return undefined;
  return isDay(text) ? text : canberraDayOf(new Date(text));
}
