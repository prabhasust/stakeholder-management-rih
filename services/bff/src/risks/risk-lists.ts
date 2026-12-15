// F-023 T048 (FR-017, FR-019, FR-020; research R-11): which risks a register or matrix request matches, and in what
// order. Every risk is read as the signed-in user, so a hidden risk is never read, listed or counted. At most 1,000 are
// read; `complete` is false when that cut something off, and the screen says so.
import type { ListQuery, StoredRecord } from "../../../../connectors/record-store/port";
import type { EscalationLevel, TableName } from "../../../../packages/canonical-model/types";
import { STORE_PAGE_SIZE, type RowsRead } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { bandOf, type RiskMatrix } from "./rating-bands";

export interface RiskFilters {
  owner?: string;
  status: "open" | "closed" | "all";
  escalated?: boolean;
  level?: EscalationLevel;
  category?: string;
  /** A band id of the matrix, or `none` for cells with no band. */
  band?: string;
  role?: string;
  q?: string;
  likelihood?: number;
  consequence?: number;
  includeArchived: boolean;
}

/** All this needs of a door call's reader. */
export interface RiskListReader {
  listAll(table: TableName, query: ListQuery): Promise<ReadResult<RowsRead>>;
}

/** What a row of the register shows; the description and actions are not read for a list. */
export const RISK_ROW_FIELDS = [
  "title", "category", "likelihood", "consequence", "rating", "status", "escalated", "escalatedTo", "escalatedBy", "escalatedOn",
  "responsiblePerson", "scope", "sensitivity", "state",
];

/** The filters the store can apply itself. Undefined when they contradict each other, so nothing can match. */
function storeFilterOf(filters: RiskFilters): ListQuery["where"] | undefined {
  if (filters.level !== undefined && filters.escalated === false) return undefined;
  const where: Record<string, string | number | boolean> = {};
  if (filters.owner !== undefined) where.responsiblePerson = filters.owner;
  if (filters.status !== "all") where.status = filters.status;
  if (filters.escalated !== undefined) where.escalated = filters.escalated;
  if (filters.level !== undefined) {
    where.escalated = true;
    where.escalatedTo = filters.level;
  }
  if (filters.category !== undefined) where.category = filters.category;
  if (filters.likelihood !== undefined) where.likelihood = filters.likelihood;
  if (filters.consequence !== undefined) where.consequence = filters.consequence;
  return where;
}

/** Every word of the keyword appears somewhere in the title, ignoring case. */
export function titleHasWords(title: string, keyword: string): boolean {
  const text = title.toLowerCase();
  return keyword.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

/** Escalated first, newest escalation first; then rating high to low; then title; then id (research R-11). */
export function inRegisterOrder(rows: readonly StoredRecord[]): StoredRecord[] {
  const escalatedOn = (row: StoredRecord) => (row.escalated === true ? String(row.escalatedOn) : "");
  return [...rows].sort((first, second) =>
    escalatedOn(second).localeCompare(escalatedOn(first))
    || Number(second.rating) - Number(first.rating)
    || String(first.title).localeCompare(String(second.title))
    || first.id.localeCompare(second.id));
}

/** The 25 cells, likelihood 1 to 5 and consequence 1 to 5, each with its band and how many of these risks sit in it. */
export function matrixCellsOf(rows: readonly StoredRecord[], matrix: RiskMatrix | null) {
  const SCALE = [1, 2, 3, 4, 5];
  return SCALE.flatMap((likelihood) => SCALE.map((consequence) => ({
    likelihood,
    consequence,
    count: rows.filter((row) => row.likelihood === likelihood && row.consequence === consequence).length,
    band: bandOf(matrix, likelihood, consequence),
  })));
}

/** The risks that have a link in this role which the user may open: a hidden link never makes a match. */
export async function withRole(reader: RiskListReader, risks: readonly StoredRecord[], role: string): Promise<ReadResult<RowsRead>> {
  const linked = new Set<string>();
  let complete = true;
  for (let start = 0; start < risks.length; start += STORE_PAGE_SIZE) {
    const ids = risks.slice(start, start + STORE_PAGE_SIZE).map((risk) => risk.id);
    const links = await reader.listAll("link", { where: { role }, whereIn: { field: "artefact", values: ids }, fields: ["artefact"] });
    if (!links.ok) return links;
    for (const link of links.value.rows) linked.add(String(link.artefact));
    complete &&= links.value.complete;
  }
  return { ok: true, value: { rows: risks.filter((risk) => linked.has(risk.id)), complete } };
}

/** The risks matching every filter, in the register's order. `matrix` decides which band a risk is in. */
export async function matchingRisks(reader: RiskListReader, filters: RiskFilters, matrix: RiskMatrix | null): Promise<ReadResult<RowsRead>> {
  const where = storeFilterOf(filters);
  if (where === undefined) return { ok: true, value: { rows: [], complete: true } };
  const read = await reader.listAll("risk", { where, fields: RISK_ROW_FIELDS, includeArchived: filters.includeArchived });
  if (!read.ok) return read;

  const { q, band } = filters;
  const matched = read.value.rows
    .filter((row) => q === undefined || titleHasWords(String(row.title), q))
    .filter((row) => band === undefined || (bandOf(matrix, Number(row.likelihood), Number(row.consequence))?.id ?? "none") === band);
  if (filters.role === undefined) return { ok: true, value: { rows: inRegisterOrder(matched), complete: read.value.complete } };

  const linked = await withRole(reader, matched, filters.role);
  if (!linked.ok) return linked;
  return { ok: true, value: { rows: inRegisterOrder(linked.value.rows), complete: read.value.complete && linked.value.complete } };
}
