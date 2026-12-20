// F-027: a report as the reply of the view route says it (contract DashboardView): the figures, the filters in words
// and the values the filters offer.
import type { RegisterReader } from "../register/register-reads";
import { areasOf, linksOf, type Area, type CountedRow } from "./areas";
import type { ReportFilters } from "./filters";
import type { Report } from "./report-builder";
import { readNames, shortened } from "./report-names";
import { dayInWords } from "./report-words";
import { succeeded, textOf, type Result, type ViewId } from "./report-types";
import { noRecordsCounted } from "./report-log";
import type { RecordKind } from "./row-check";

export const RESTRICTED_NOTE = "Restricted records are not included in reports";

// The contract's limits on the choices of one filter.
const MOST_CHOICES = 500;
const MOST_ORGANISATIONS = 2_000;

const KIND_OF_ROW: Record<CountedRow["kind"], RecordKind> = {
  interaction: "interaction", commitment: "commitment", risk: "risk", stakeholder: "person",
};

/** The ids of the records behind some rows, by kind, for the access-log entry. */
export function recordsOfRows(rows: readonly CountedRow[]): Record<RecordKind, Set<string>> {
  const counted = noRecordsCounted();
  for (const row of rows) counted[KIND_OF_ROW[row.kind]].add(row.id);
  return counted;
}

/** Everything a view counts, the organisations it names included. */
export function recordsOfView(areas: readonly Area[]): Record<RecordKind, Set<string>> {
  const figures = areas.flatMap((area) => area.figures);
  const counted = recordsOfRows(figures.flatMap((figure) => figure.rows));
  for (const { figureId } of figures) {
    const organisationId = /^key-relationships\/org:([^:]+):/.exec(figureId)?.[1];
    if (organisationId !== undefined) counted.organisation.add(organisationId);
  }
  return counted;
}

interface NamedChoice {
  id: string;
  name: string;
}

export interface FilterWords {
  applied: Record<string, unknown>;
  choices: { roles: NamedChoice[]; topics: NamedChoice[]; organisations: NamedChoice[]; owners: string[] };
}

/**
 * The ids the filters can be set to: those on rows counted for this viewer before the role, topic and organisation
 * filters narrow them (data-model section 2.4). A choice therefore never names a record the viewer may not see.
 */
function choiceIdsOf({ input }: Report): { roles: string[]; topics: string[]; organisations: string[] } {
  const unnarrowed = areasOf({ ...input, filters: { ...input.filters, role: undefined, topic: undefined, organisation: undefined } });
  const links = unnarrowed.flatMap((area) => area.figures).flatMap((figure) => figure.rows).map((row) => linksOf(row, input.relations));
  const interactions = links.flatMap((link) => link.interactions);
  const organisations = links.flatMap((link) => link.people).flatMap((person) => input.relations.organisationOf(person) ?? []);
  return {
    roles: [...new Set(interactions.flatMap((id) => input.relations.rolesOf(id)))],
    topics: [...new Set(interactions.flatMap((id) => input.relations.topicsOf(id)))],
    organisations: [...new Set(organisations)],
  };
}

function choices(ids: readonly string[], names: Map<string, string>, most: number): NamedChoice[] {
  return ids.flatMap((id) => (names.get(id) ? [{ id, name: names.get(id)! }] : []))
    .sort((first, second) => first.name.localeCompare(second.name) || first.id.localeCompare(second.id))
    .slice(0, most);
}

/**
 * The filters in words above the areas (data-model section 2.5). A value the viewer's own read does not know reads the
 * same whether it is hidden or does not exist (FS-ACC-04).
 */
function appliedFilters(filters: ReportFilters, names: Record<"role" | "topic" | "organisation", Map<string, string>>): Record<string, unknown> {
  const words: string[] = [];
  const named: Record<string, NamedChoice> = {};
  for (const [key, label] of [["role", "Role"], ["topic", "Topic"], ["organisation", "Organisation"]] as const) {
    const id = filters[key];
    if (id === undefined) continue;
    const name = names[key].get(id);
    if (name) named[key] = { id, name };
    words.push(`${label}: ${name ?? "not available"}`);
  }
  words.push(`Owner: ${filters.owner === "me" ? "Me" : "Everyone"}`, `${dayInWords(filters.from)} to ${dayInWords(filters.to)}`);
  if (filters.noEndDate) words.push("Includes later commitments, and open and escalated risks of any age");
  return { ...named, owner: filters.owner, from: filters.from, to: filters.to, statement: shortened(words.join(" · ")) };
}

export async function readFilterWords(reader: RegisterReader, report: Report): Promise<Result<FilterWords>> {
  const ids = choiceIdsOf(report);
  const { role, topic } = report.filters;
  const roles = await readNames(reader, "role", [...ids.roles, ...(role ? [role] : [])]);
  if (!roles.ok) return roles;
  const topics = await readNames(reader, "topic", [...ids.topics, ...(topic ? [topic] : [])]);
  if (!topics.ok) return topics;
  const organisations = report.input.organisationNames;
  return succeeded({
    applied: appliedFilters(report.filters, { role: roles.value, topic: topics.value, organisation: organisations }),
    choices: {
      roles: choices(ids.roles, roles.value, MOST_CHOICES), topics: choices(ids.topics, topics.value, MOST_CHOICES),
      organisations: choices(ids.organisations, organisations, MOST_ORGANISATIONS), owners: ["me", "any"],
    },
  });
}

/** One row of the escalated list (contract EscalatedRiskRow). */
function escalatedRowOf({ id, row }: CountedRow) {
  return {
    riskId: id, title: shortened(textOf(row!.title)), level: textOf(row!.escalationLevel),
    escalatingRole: textOf(row!.escalatingRole), escalatedOn: textOf(row!.escalatedOn), link: `/risks/${id}`,
  };
}

function areaReplyOf({ area, figures }: Area) {
  const counts = figures.map(({ figureId, label, rows }) => ({ figureId, label, count: rows.length }));
  if (area !== "escalated-risks") return { area, figures: counts };
  return { area, figures: counts, escalated: figures.flatMap((figure) => figure.rows).map(escalatedRowOf) };
}

export function dashboardViewOf(view: ViewId, report: Report, words: FilterWords, simulated: boolean) {
  return {
    view,
    filters: words.applied,
    filterChoices: words.choices,
    areas: report.areas.map(areaReplyOf),
    refresh: report.refresh,
    restrictedNote: RESTRICTED_NOTE,
    simulated,
    // F-025 fills this; until then there is nothing to say, and nothing is made up (FR-009).
    needsAttention: null,
  };
}
