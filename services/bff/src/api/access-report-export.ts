// POST /api/v1/access-log/exports (F-006 T089; FR-004, FR-018, D5; contracts/access-bff.openapi.yaml
// exportAccessReport; threats S-28, L-07). The compliance reviewer's only export: the stored entries of one record or one
// period as a CSV report, one page per call. 10,000 entries is the page size, not a cap: while more remain the reply
// carries X-Continuation-Token, and no entry is dropped. Every page is decided afresh (a role change applies to the
// next page), is logged as one `export` entry with its page number and line count before the reply, and is sent as
// record.export. Any other caller is 403, logged and sent as access.denied. At most 10 calls a minute per user.
// ASSUMPTION: the report holds the stored entries only; the `gap` lines of the period query are not stored entries.
import type { AccessLogEntryPage } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { storeQueryOf, viewOfEntry, type AccessLogEntryView, type AccessLogReviewer } from "../access/access-log-query";
import { BFF_DOOR, entryDetailOf, logRefusal } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import {
  adminRoleOf, callerAccessOf, checkedLogQuery, LOG_READER_ROLE, receiptOf, reviewerAccessOf, type CheckedLogQuery,
} from "./access-log-request";
import { hasOnlyProperties } from "./access-request-validation";
import { reportPageOf } from "./access-report-csv";
import { createContinuationTokens, type ExportPosition } from "./export-continuation-tokens";
import type { BackendAccessServices } from "./me-access-route";
import type { ProblemKind } from "./problem";
import { ClientRateLimit } from "./rate-limit";

/** The contract's page size: 10,000 entries a page, never a cap on the report. */
export const REPORT_PAGE_ENTRIES = 10_000;
/** The store's page limit; the report page is read in store pages of this size. */
const STORE_PAGE_ENTRIES = 100;
/** The contract's limit against log-write load (S-28): 10 export calls a minute per user. */
const EXPORT_CALLS_PER_USER = { requests: 10, unit: "minute" } as const;
const MAX_TOKEN_CHARACTERS = 200;
const BODY_PROPERTIES = ["record", "from", "to", "continuationToken"];

/** One export call's answer: a CSV page (with the token when more remain), or a problem. */
export type ExportOutcome =
  | { kind: "csv"; text: string; continuationToken?: string }
  | { kind: "problem"; problem: ProblemKind; field?: string; retryAfterSeconds?: number };

const problem = (kind: ProblemKind, field?: string): ExportOutcome => ({ kind: "problem", problem: kind, field });

interface CheckedExport extends CheckedLogQuery {
  continuationToken?: string;
  /** The query as text, so a token can be bound to the query it was issued for. */
  queryKey: string;
}

/** The body within the contract's limits; an undeclared property or a value of the wrong type is 400 naming it. */
function checkedExport(body: unknown): CheckedExport | ExportOutcome {
  if (!hasOnlyProperties(body, [], BODY_PROPERTIES)) return problem("bad_request", "body");
  const wrongType = BODY_PROPERTIES.find((name) => body[name] !== undefined && typeof body[name] !== "string");
  if (wrongType !== undefined) return problem("bad_request", wrongType);
  const { record, from, to, continuationToken } = body as Record<string, string | undefined>;
  if (continuationToken !== undefined && (continuationToken === "" || continuationToken.length > MAX_TOKEN_CHARACTERS)) {
    return problem("bad_request", "continuationToken");
  }
  const checked = checkedLogQuery(record, from, to);
  if ("field" in checked) return problem("bad_request", checked.field);
  return { ...checked, continuationToken, queryKey: JSON.stringify(checked.query) };
}

/** Up to 10,000 stored entries from the position, read in store pages; undefined when the store could not answer. */
async function readReportPage(
  reviewer: AccessLogReviewer, checked: CheckedExport, storeCursor: string | undefined,
): Promise<{ entries: AccessLogEntryView[]; nextCursor?: string } | undefined> {
  const entries: AccessLogEntryView[] = [];
  let cursor = storeCursor;
  do {
    const listed: ConnectorResult<AccessLogEntryPage> = await reviewer.listEntries({ ...storeQueryOf(checked.query), pageSize: STORE_PAGE_ENTRIES, cursor });
    if (listed.status === "failure") return undefined;
    entries.push(...listed.value.entries.map(viewOfEntry));
    cursor = listed.value.nextCursor;
  } while (cursor !== undefined && entries.length < REPORT_PAGE_ENTRIES);
  return { entries, nextCursor: cursor };
}

export interface AccessReportExport {
  exportPage(services: BackendAccessServices, claims: VerifiedClaims, requestId: string, body: unknown): Promise<ExportOutcome>;
}

type CallerAccess = NonNullable<Awaited<ReturnType<typeof callerAccessOf>>>;

/** What a refusal logs as the query when the body failed its check and so cannot say what was asked. */
const UNREADABLE_QUERY: CheckedLogQuery["asked"] = { queryRecord: "unreadable" };

/**
 * The export's access decision against the settings as they are now: the caller's access when they hold the reviewer
 * role, otherwise the reply to give (403 with a logged refusal, or 503 when the settings or the log cannot be reached).
 * The decision needs no body; `logQuery` is only what the refusal entry records as asked (FR-030).
 */
async function decideExporter(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, logQuery: CheckedLogQuery["asked"],
): Promise<CallerAccess | ExportOutcome> {
  const access = await callerAccessOf(services, claims, requestId);
  if (access === undefined) return problem("unavailable");
  if (access.user.roles.includes(LOG_READER_ROLE)) return access;
  const logged = await logRefusal(services, {
    objectId: claims.oid, requestId, action: "export", receipt: receiptOf(access.user), adminRole: adminRoleOf(access.user),
    door: BFF_DOOR, logQuery,
  });
  return problem(logged ? "not_allowed" : "log_unavailable");
}

/**
 * Before a kept page is given for a repeated Idempotency-Key, the caller is decided first, before the body is checked
 * (pr feedback 2 item 1, pr feedback 3 item 1; FR-008, FR-015), so no body can skip the decision. A refused repeat
 * gets the refusal, logged as usual on every repeat (fail closed). An allowed repeat whose body fails its check gets
 * that 400, never the kept page. Undefined means allowed with a valid body: the kept page is given, not logged again.
 */
export async function refusalBeforeExportReplay(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, body: unknown,
): Promise<ExportOutcome | undefined> {
  const checked = checkedExport(body);
  const bodyFailed = "kind" in checked;
  const decided = await decideExporter(services, claims, requestId, bodyFailed ? UNREADABLE_QUERY : checked.asked);
  if ("kind" in decided) return decided;
  return bodyFailed ? checked : undefined;
}

/** The export route, with its per-user call limit and its continuation tokens, for the server's life. */
export function createAccessReportExport(): AccessReportExport {
  const callLimit = new ClientRateLimit(EXPORT_CALLS_PER_USER);
  const tokens = createContinuationTokens();

  return {
    async exportPage(services, claims, requestId, body) {
      // The limit is per user, so one reviewer cannot load the log with export entries (S-28).
      if (!callLimit.allow(claims.oid)) return { kind: "problem", problem: "throttled", retryAfterSeconds: callLimit.retryAfterSeconds() };
      const checked = checkedExport(body);
      if ("kind" in checked) return checked;
      const access = await decideExporter(services, claims, requestId, checked.asked);
      if ("kind" in access) return access;
      // A token is a position only, for this caller and this query (CHK044); the role was decided above, afresh.
      const position: ExportPosition | undefined = checked.continuationToken === undefined
        ? { storeCursor: "", page: 1 }
        : tokens.positionOf(checked.continuationToken, claims.oid, checked.queryKey);
      if (position === undefined) return problem("bad_request", "continuationToken");
      const reviewer = reviewerAccessOf(services, claims, requestId, access.token);
      if (reviewer === undefined) return problem("unavailable");
      const read = await readReportPage(reviewer, checked, position.storeCursor === "" ? undefined : position.storeCursor);
      if (read === undefined) return problem("unavailable");
      if (!(await logAndSendPage(services, claims, requestId, checked, { page: position.page, lines: read.entries.length }))) {
        return problem("log_unavailable");
      }
      const continuationToken = read.nextCursor === undefined
        ? undefined
        : tokens.issue(claims.oid, checked.queryKey, { storeCursor: read.nextCursor, page: position.page + 1 });
      return { kind: "csv", text: reportPageOf(read.entries), ...(continuationToken === undefined ? {} : { continuationToken }) };
    },
  };
}

/**
 * Writes the page's `export` entry before the reply (FR-017: if it cannot be written the page is not given) and then
 * sends record.export. ASSUMPTION: the entry's receipt is `role`, as for a log read (the reviewer role decides it).
 */
async function logAndSendPage(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, checked: CheckedExport, page: { page: number; lines: number },
): Promise<boolean> {
  const written = await services.accessLog.write({
    caller: { objectId: claims.oid }, requestId, action: "export", outcome: "allowed", receipt: "role",
    recordTable: "srih_accesslogentry", recordCount: page.lines, page: page.page, detail: entryDetailOf(requestId), ...checked.asked,
  });
  if (!written.written) return false;
  await services.sendEvents({
    logEntryId: written.parts[0].logEntryId, partNumber: 1, actingUser: claims.oid, action: "export", outcome: "allowed",
    receipt: "role", recordCount: page.lines, door: BFF_DOOR, requestId, target: { kind: "none" },
  });
  return true;
}
