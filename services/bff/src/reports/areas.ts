// F-027: the four areas and the escalated list, worked out from the rows that passed the check (data-model section 1).
// Each figure keeps the rows it counts, so a drill-through lists exactly what the number was made from.
import type { ReportRow } from "../../../../connectors/reports/mapping";
import type { RiskMatrix } from "../risks/rating-bands";
import { dayOfColumn, matches, type OwnRecords, type Relations, type ReportFilters } from "./filters";
import { COMMITMENT_STATE_WORDS, monthInWords, type CommitmentState } from "./report-words";
import { textOf, type ReportTables, type ViewId } from "./report-types";

export type AreaId = "key-relationships" | "current-risks" | "engagement-activity" | "outstanding-commitments" | "escalated-risks";

/** One record behind a figure. `row` is its report row; a stakeholder has the organisation's name instead. */
export interface CountedRow {
  kind: "interaction" | "commitment" | "risk" | "stakeholder";
  id: string;
  row?: ReportRow;
  organisationName?: string;
}

export interface Figure {
  figureId: string;
  label: string;
  rows: CountedRow[];
}

export interface Area {
  area: AreaId;
  figures: Figure[];
}

export interface CountingInput {
  view: ViewId;
  tables: ReportTables;
  filters: ReportFilters;
  relations: Relations;
  /** Only read when the owner filter is "me". */
  own: OwnRecords;
  /** Today in Canberra. */
  today: string;
  matrix: RiskMatrix | null;
  organisationNames: Map<string, string>;
  /** Whether a risk is flagged as escalated now: a cleared flag leaves the list before the next refresh (FR-004). */
  escalatedNow(riskId: string): boolean;
}

/** The rows that match the filters, with what the figures group them by. */
interface Counted {
  interactions: CountedRow[];
  commitments: CountedRow[];
  /** Open risks raised in the period. */
  openRisks: CountedRow[];
  /** Escalated risks, newest first; none on the Engager view. */
  escalated: CountedRow[];
}

const ESCALATION_LEVELS: Record<ViewId, readonly string[]> = { executive: ["elt", "board"], board: ["board"], engager: [] };

/** P-F027-01: the state of an outstanding commitment. A finished one is not outstanding. */
export function commitmentState(row: ReportRow, today: string): CommitmentState | undefined {
  if (row.status === "done") return undefined;
  const due = dayOfColumn(row.dueDate);
  if (due !== undefined && due < today) return "overdue";
  return row.status === "in-progress" ? "in-progress" : "open";
}

/**
 * The interactions a record is about and the stakeholders on it, which the role, topic and organisation filters read
 * (data-model section 2.1).
 */
export function linksOf(counted: CountedRow, relations: Relations): { interactions: string[]; people: string[] } {
  const { kind, id, row } = counted;
  if (kind === "interaction") return { interactions: [id], people: relations.peopleOf(id) };
  if (kind === "risk") return { interactions: relations.linkedInteractions("risk", id), people: relations.linkedPeople("risk", id) };
  if (kind === "stakeholder") return { interactions: [], people: [id] };
  const source = textOf(row!.sourceInteractionId);
  return { interactions: relations.isShownInteraction(source) ? [source] : [], people: relations.linkedPeople("commitment", id) };
}

function countedInteractions({ tables, filters, relations, own }: CountingInput): CountedRow[] {
  return tables.Interactions.flatMap((row) => {
    const id = textOf(row.interactionId);
    const counted: CountedRow = { kind: "interaction", id, row };
    const candidate = { day: dayOfColumn(row.occurredOn), own: own.interaction.has(id), ...linksOf(counted, relations) };
    return matches(filters, relations, candidate) ? [counted] : [];
  });
}

function countedCommitments({ tables, filters, relations, own, today }: CountingInput): CountedRow[] {
  return tables.Commitments.flatMap((row) => {
    const id = textOf(row.commitmentId);
    const counted: CountedRow = { kind: "commitment", id, row };
    const candidate = { day: dayOfColumn(row.dueDate), runsOn: true, own: own.commitment.has(id), ...linksOf(counted, relations) };
    return commitmentState(row, today) !== undefined && matches(filters, relations, candidate) ? [counted] : [];
  });
}

/**
 * The risks matching the filters, with the period applied to `dateColumn` (data-model section 2.3). With no end date
 * there is no period for risks: the callers keep only the open and the still-flagged ones, which count however old.
 */
function matchingRisks({ tables, filters, relations, own }: CountingInput, dateColumn: "raisedOn" | "escalatedOn"): CountedRow[] {
  return tables.Risks.flatMap((row) => {
    const id = textOf(row.riskId);
    const counted: CountedRow = { kind: "risk", id, row };
    const day = filters.noEndDate ? undefined : dayOfColumn(row[dateColumn]);
    const candidate = { day, own: own.risk.has(id), ...linksOf(counted, relations) };
    return matches(filters, relations, candidate) ? [counted] : [];
  });
}

function countedEscalations(input: CountingInput): CountedRow[] {
  const levels = ESCALATION_LEVELS[input.view];
  const newestFirst = (first: CountedRow, second: CountedRow) =>
    textOf(second.row!.escalatedOn).localeCompare(textOf(first.row!.escalatedOn)) || first.id.localeCompare(second.id);
  return matchingRisks(input, "escalatedOn")
    .filter((risk) => levels.includes(textOf(risk.row!.escalationLevel)) && textOf(risk.row!.escalatedOn) !== "" && input.escalatedNow(risk.id))
    .sort(newestFirst);
}

// ----- key relationships -----

interface Relationship {
  stakeholders: Set<string>;
  interactions: Map<string, CountedRow>;
  commitments: Map<string, CountedRow>;
}

/** Per organisation, what is counted with its stakeholders. A record counts once however many of them are on it. */
function relationshipsOf({ relations, filters }: CountingInput, counted: Counted): Map<string, Relationship> {
  const byOrganisation = new Map<string, Relationship>();
  const relationshipOf = (organisationId: string) => {
    const found = byOrganisation.get(organisationId) ?? { stakeholders: new Set<string>(), interactions: new Map(), commitments: new Map() };
    byOrganisation.set(organisationId, found);
    return found;
  };
  const add = (rows: CountedRow[], kind: "interactions" | "commitments") => {
    for (const row of rows) {
      for (const person of linksOf(row, relations).people) {
        const organisationId = relations.organisationOf(person);
        if (organisationId === undefined) continue;
        const relationship = relationshipOf(organisationId);
        relationship[kind].set(row.id, row);
        if (kind === "interactions") relationship.stakeholders.add(person);
      }
    }
  };
  add(counted.interactions, "interactions");
  add(counted.commitments, "commitments");
  if (filters.organisation === undefined) return byOrganisation;
  return new Map([...byOrganisation].filter(([organisationId]) => organisationId === filters.organisation));
}

/** Organisations by counted interactions, then name, then id (Q3). No person is listed or ranked. */
function keyRelationships(input: CountingInput, counted: Counted): Figure[] {
  const names = input.organisationNames;
  const ordered = [...relationshipsOf(input, counted)].sort(([firstId, first], [secondId, second]) =>
    second.interactions.size - first.interactions.size
    || names.get(firstId)!.localeCompare(names.get(secondId)!) || firstId.localeCompare(secondId));

  return ordered.flatMap(([organisationId, relationship]) => {
    const label = names.get(organisationId)!;
    const stakeholders = [...relationship.stakeholders].sort()
      .map((id): CountedRow => ({ kind: "stakeholder", id, organisationName: label }));
    const figure = (measure: string, rows: CountedRow[]) => ({ figureId: `key-relationships/org:${organisationId}:${measure}`, label, rows });
    return [
      figure("stakeholders", stakeholders),
      figure("interactions", [...relationship.interactions.values()]),
      figure("commitments", [...relationship.commitments.values()]),
    ];
  });
}

// ----- the other areas -----

function currentRisks({ matrix }: CountingInput, { openRisks }: Counted): Figure[] {
  const bandOfRisk = (risk: CountedRow) => matrix?.cells
    .find((cell) => cell.likelihood === risk.row!.likelihood && cell.consequence === risk.row!.consequence)?.band ?? "none";
  const bands = [...(matrix?.bands ?? []).map((band) => ({ id: band.id, label: band.name })), { id: "none", label: "No band set" }];
  return bands.map((band) => ({
    figureId: `current-risks/band:${band.id}`, label: band.label, rows: openRisks.filter((risk) => bandOfRisk(risk) === band.id),
  }));
}

/** Every month from the first day of the period to its last, as "YYYY-MM". */
function monthsOf({ from, to }: ReportFilters): string[] {
  const months: string[] = [];
  const start = Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)) - 1, 1);
  for (const month = new Date(start); month.toISOString().slice(0, 7) <= to.slice(0, 7); month.setUTCMonth(month.getUTCMonth() + 1)) {
    months.push(month.toISOString().slice(0, 7));
  }
  return months;
}

function engagementActivity({ filters }: CountingInput, { interactions }: Counted): Figure[] {
  return monthsOf(filters).map((month) => ({
    figureId: `engagement-activity/month:${month}`, label: monthInWords(month),
    rows: interactions.filter((interaction) => dayOfColumn(interaction.row!.occurredOn)!.startsWith(month)),
  }));
}

function outstandingCommitments({ today }: CountingInput, { commitments }: Counted): Figure[] {
  return (Object.keys(COMMITMENT_STATE_WORDS) as CommitmentState[]).map((state) => ({
    figureId: `outstanding-commitments/state:${state}`, label: COMMITMENT_STATE_WORDS[state],
    rows: commitments.filter((commitment) => commitmentState(commitment.row!, today) === state),
  }));
}

/** An area where nothing is counted has no figures: the screen then shows its empty state (FR-005). */
function area(id: AreaId, figures: Figure[]): Area {
  return { area: id, figures: figures.some((figure) => figure.rows.length > 0) ? figures : [] };
}

/** The areas of one view, in screen order. The escalated list is on the Executive and Board views only. */
export function areasOf(input: CountingInput): Area[] {
  const counted: Counted = {
    interactions: countedInteractions(input),
    commitments: countedCommitments(input),
    openRisks: matchingRisks(input, "raisedOn").filter((risk) => risk.row!.status === "open"),
    escalated: countedEscalations(input),
  };
  const areas = [
    area("key-relationships", keyRelationships(input, counted)),
    area("current-risks", currentRisks(input, counted)),
    area("engagement-activity", engagementActivity(input, counted)),
    area("outstanding-commitments", outstandingCommitments(input, counted)),
  ];
  if (input.view === "engager") return areas;
  return [...areas, area("escalated-risks", [{ figureId: "escalated-risks/escalated", label: "Escalated risks", rows: counted.escalated }])];
}
