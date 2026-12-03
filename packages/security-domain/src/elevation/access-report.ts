// The access report (FR-008): every request submitted in a period, with its outcome worked out from its steps.
// It lists refused, lapsed and over-maximum requests as well as played elevations, oldest submission first.
// Reading changes nothing. Who may ask (compliance reviewers only) is decided by the caller of this function.
import type { ElevationRecordStore } from "../ports";
import { deriveElevationView, type ElevationView } from "./derive-view";

export const DEFAULT_PAGE_SIZE = 50;
export const MAXIMUM_PAGE_SIZE = 200;

export interface ReportQuery {
  from: string;
  to: string;
  pageSize?: number;
  pageToken?: string;
}

export interface ReportContext {
  retentionYears: number;
  now: Date;
}

export type InvalidReport = "not_a_date" | "from_after_to" | "outside_retention" | "bad_page_size" | "bad_page_token";

export type AccessReportResult =
  | { kind: "ok"; from: string; to: string; entries: ElevationView[]; nextPageToken?: string }
  | { kind: "invalid"; reason: InvalidReport };

const TOKEN_PREFIX = "offset-";

/** The first moment the report may cover: `retentionYears` before now. */
function retentionStart(now: Date, retentionYears: number): Date {
  const start = new Date(now);
  start.setUTCFullYear(start.getUTCFullYear() - retentionYears);
  return start;
}

/** A page token is only the position of the next entry. Anything else is refused, never guessed at. */
function offsetOf(pageToken: string | undefined): number | undefined {
  if (pageToken === undefined) return 0;
  if (!pageToken.startsWith(TOKEN_PREFIX)) return undefined;
  const digits = pageToken.slice(TOKEN_PREFIX.length);
  return /^\d{1,9}$/.test(digits) ? Number(digits) : undefined;
}

export async function getAccessReport(
  store: ElevationRecordStore,
  query: ReportQuery,
  context: ReportContext,
): Promise<AccessReportResult> {
  const from = Date.parse(query.from);
  const to = Date.parse(query.to);
  if (Number.isNaN(from) || Number.isNaN(to)) return { kind: "invalid", reason: "not_a_date" };
  if (from > to) return { kind: "invalid", reason: "from_after_to" };
  if (from < retentionStart(context.now, context.retentionYears).getTime()) return { kind: "invalid", reason: "outside_retention" };

  const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAXIMUM_PAGE_SIZE) return { kind: "invalid", reason: "bad_page_size" };
  const offset = offsetOf(query.pageToken);
  if (offset === undefined) return { kind: "invalid", reason: "bad_page_token" };

  const inPeriod = (await store.listRequests())
    .map((request, position) => ({ request, position, time: Date.parse(request.submittedAt) }))
    .filter((row) => row.time >= from && row.time <= to)
    // Same submission time keeps the order the rows were stored in.
    .sort((a, b) => a.time - b.time || a.position - b.position);

  const page = inPeriod.slice(offset, offset + pageSize);
  const entries: ElevationView[] = [];
  for (const { request } of page) entries.push(deriveElevationView(request, await store.readSteps(request.requestId), context.now));

  const next = offset + page.length;
  return {
    kind: "ok",
    from: query.from,
    to: query.to,
    entries,
    ...(next < inPeriod.length ? { nextPageToken: `${TOKEN_PREFIX}${next}` } : {}),
  };
}
