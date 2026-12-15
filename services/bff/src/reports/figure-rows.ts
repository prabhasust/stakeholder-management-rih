// F-027: the rows behind a figure, as a drill-through lists them (data-model section 5). Labels are the record's own
// title or subject and fixed words; no person is named. A link is given only where the hub has a page.
import type { RiskMatrix } from "../risks/rating-bands";
import { bandOf } from "../risks/rating-bands";
import type { CountedRow } from "./areas";
import { dayOfColumn } from "./filters";
import { shortened } from "./report-names";
import { asWords, dayInWords, ESCALATING_ROLE_WORDS, LEVEL_WORDS } from "./report-words";
import { textOf } from "./report-types";

export interface FigureRow {
  kind: CountedRow["kind"];
  id: string;
  label: string;
  detail?: string;
  link?: string;
}

export interface RowContext {
  /** True for the escalated list, whose rows say the level, the role and the date. */
  escalatedList: boolean;
  matrix: RiskMatrix | null;
  today: string;
}

const dayText = (value: unknown) => {
  const day = dayOfColumn(value);
  return day === undefined ? "" : dayInWords(day);
};

function riskDetail(counted: CountedRow, { escalatedList, matrix }: RowContext): string {
  const row = counted.row!;
  if (escalatedList) {
    return [LEVEL_WORDS[textOf(row.escalationLevel)], ESCALATING_ROLE_WORDS[textOf(row.escalatingRole)], dayText(row.escalatedOn)].join(" · ");
  }
  const band = bandOf(matrix, Number(row.likelihood), Number(row.consequence));
  return `${band?.name ?? "No band set"} · ${asWords(textOf(row.status))}`;
}

function commitmentDetail(counted: CountedRow, { today }: RowContext): string {
  const row = counted.row!;
  const due = dayOfColumn(row.dueDate);
  const state = due !== undefined && due < today ? "Overdue" : asWords(textOf(row.status));
  return `${state} · ${due === undefined ? "no due date" : `due ${dayInWords(due)}`}`;
}

export function figureRowOf(counted: CountedRow, context: RowContext): FigureRow {
  const { kind, id, row, organisationName } = counted;
  if (kind === "stakeholder") {
    return { kind, id, label: shortened(`Stakeholder · ${organisationName}`), link: `/stakeholders/people/${id}` };
  }
  if (kind === "interaction") {
    const detail = `${asWords(textOf(row!.interactionType))} · ${dayText(row!.occurredOn)}`;
    return { kind, id, label: shortened(textOf(row!.subject)), detail, link: `/interactions/${id}` };
  }
  // No link for a commitment until the hub has a commitment page (A-06).
  if (kind === "commitment") return { kind, id, label: shortened(textOf(row!.title)), detail: commitmentDetail(counted, context) };
  return { kind, id, label: shortened(textOf(row!.title)), detail: riskDetail(counted, context), link: `/risks/${id}` };
}

/** The order the rows of a figure are paged in: newest first, or soonest due, then by id so pages never overlap. */
export function inPageOrder(rows: readonly CountedRow[]): CountedRow[] {
  const key = (counted: CountedRow) => {
    if (counted.kind === "interaction") return textOf(counted.row!.occurredOn);
    if (counted.kind === "commitment") return textOf(counted.row!.dueDate) || "9999";
    return counted.kind === "risk" ? textOf(counted.row!.raisedOn) : "";
  };
  const direction = (kind: CountedRow["kind"]) => (kind === "commitment" ? 1 : -1);
  return [...rows].sort((first, second) => direction(first.kind) * key(first).localeCompare(key(second)) || first.id.localeCompare(second.id));
}
