// F-023 (FR-017, FR-020; contracts/risk-bff.openapi.yaml): the query parameters of the register's lists, checked
// against the contract's limits, and one page of rows with its cursor. A cursor is bound to its query (F-013), so it
// holds no keyword or filter value and cannot be used with another.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { RegisterReader } from "../register/register-reads";
import type { RiskFilters } from "../risks/risk-lists";
import { riskRowsOf } from "../risks/risk-page";
import type { RiskMatrix } from "../risks/rating-bands";
import { issueCursor, readCursor, type BoundQuery, type CursorKey } from "./record-cursor";
import { ok, problemOfRead, refused, UUID, type RiskDoorOutcome } from "./risk-door-call";

export const FILTER_PARAMETERS = ["owner", "status", "escalated", "level", "category", "band", "role", "q", "includeArchived"];

/** The contract's limit on each parameter that is a text. `true` when the value is inside it. */
const WITHIN_LIMITS: Record<string, (value: string) => boolean> = {
  owner: (value) => UUID.test(value),
  category: (value) => UUID.test(value),
  role: (value) => UUID.test(value),
  status: (value) => ["open", "closed", "all"].includes(value),
  level: (value) => value === "elt" || value === "board",
  band: (value) => /^[a-z0-9-]{1,40}$/.test(value),
  q: (value) => value.trim().length >= 2 && value.length <= 100,
  escalated: (value) => value === "true" || value === "false",
  includeArchived: (value) => value === "true" || value === "false",
  likelihood: (value) => /^[1-5]$/.test(value),
  consequence: (value) => /^[1-5]$/.test(value),
  pageSize: (value) => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
  cursor: (value) => value.length >= 1 && value.length <= 2048,
};

/** The refusal naming the first parameter outside its limits, or undefined when all are inside. */
export function outsideLimits(values: Record<string, string>): RiskDoorOutcome | undefined {
  const bad = Object.entries(values).find(([name, value]) => WITHIN_LIMITS[name]?.(value) === false);
  return bad ? refused(bad[0]) : undefined;
}

export function riskFiltersOf(values: Record<string, string>): { filters: RiskFilters } | { refusal: RiskDoorOutcome } {
  const outside = outsideLimits(values);
  if (outside) return { refusal: outside };
  // One cell of the matrix needs both numbers.
  if ((values.likelihood === undefined) !== (values.consequence === undefined)) {
    return { refusal: refused(values.likelihood === undefined ? "likelihood" : "consequence") };
  }
  return {
    filters: {
      owner: values.owner,
      status: (values.status ?? "open") as RiskFilters["status"],
      escalated: values.escalated === undefined ? undefined : values.escalated === "true",
      level: values.level as RiskFilters["level"],
      category: values.category,
      band: values.band,
      role: values.role,
      q: values.q?.trim(),
      likelihood: values.likelihood === undefined ? undefined : Number(values.likelihood),
      consequence: values.consequence === undefined ? undefined : Number(values.consequence),
      includeArchived: values.includeArchived === "true",
    },
  };
}

export interface RiskPageRequest {
  cursorKey: CursorKey;
  values: Record<string, string>;
  /** Everything that decides which rows match: a cursor works only with the same. */
  bound: BoundQuery;
  matrix: RiskMatrix | null;
}

/** One page of the matching risks, with the number that match in all. */
export async function riskPageReply(reader: RegisterReader, request: RiskPageRequest, matched: { rows: StoredRecord[]; complete: boolean }): Promise<RiskDoorOutcome> {
  const { cursorKey, values } = request;
  const pageSize = values.pageSize === undefined ? await reader.defaultPageSize() : Number(values.pageSize);
  const bound = { ...request.bound, pageSize };
  let offset = 0;
  if (values.cursor !== undefined) {
    const text = readCursor(cursorKey, values.cursor, bound);
    if (text === undefined || !/^\d{1,4}$/.test(text)) return refused("cursor");
    offset = Number(text);
  }
  const rows = await riskRowsOf(reader, matched.rows.slice(offset, offset + pageSize), request.matrix);
  if (!rows.ok) return problemOfRead(reader, rows.failure, "many");
  const next = offset + pageSize;
  const nextCursor = next < matched.rows.length ? issueCursor(cursorKey, String(next), bound) : undefined;
  return ok({ rows: rows.value, pageSize, total: matched.rows.length, complete: matched.complete, ...(nextCursor === undefined ? {} : { nextCursor }) });
}
