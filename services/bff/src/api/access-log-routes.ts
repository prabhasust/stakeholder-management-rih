// GET /api/v1/access-log/entries (F-006 T089; FR-018, FR-030, FR-017, FR-015; contracts/access-bff.openapi.yaml
// listAccessLogEntries; threats S-19, L-03). The compliance reviewer's "who saw what" for one record or one period,
// one page at a time, in time order, with gaps for a period (AccessLog.query). Only compliance_reviewer may ask; any
// other caller is 403, logged and sent as access.denied. Every request for the log, allowed or refused, writes one
// `log-read` entry with what was asked and how many entries came back, never their content, before the reply: if
// that entry cannot be written, no entry is returned (FR-017).
import type { AccessLogEntryInput } from "../access/access-log";
import { BFF_DOOR, entryDetailOf, logRefusal } from "../access/refusal-log";
import type { VerifiedClaims } from "../auth/token-verifier";
import {
  adminRoleOf, callerAccessOf, checkedLogQuery, LOG_READER_ROLE, receiptOf, reviewerAccessOf, type CheckedLogQuery,
} from "./access-log-request";
import type { RouteOutcome } from "./access-settings-routes";
import type { BackendAccessServices } from "./me-access-route";
import type { ProblemKind } from "./problem";

const ENTRY_PARAMETERS = ["record", "from", "to", "cursor", "pageSize"];
const MAX_PAGE_SIZE = 100;
const MAX_CURSOR_CHARACTERS = 200;

const problem = (kind: ProblemKind, field?: string): RouteOutcome => ({ kind: "problem", problem: kind, field });

interface CheckedEntriesRequest extends CheckedLogQuery {
  cursor?: string;
  pageSize: number;
}

/** The query string within the contract's limits; a parameter not declared, or sent twice, is 400 naming it. */
function checkedEntriesRequest(parameters: URLSearchParams): CheckedEntriesRequest | RouteOutcome {
  const names = [...parameters.keys()];
  const unexpected = names.find((name, index) => !ENTRY_PARAMETERS.includes(name) || names.indexOf(name) !== index);
  if (unexpected !== undefined) return problem("bad_request", unexpected);
  const pageSizeText = parameters.get("pageSize");
  const pageSize = pageSizeText === null ? MAX_PAGE_SIZE : Number(pageSizeText);
  if (!/^\d{1,3}$/.test(pageSizeText ?? "100") || pageSize < 1 || pageSize > MAX_PAGE_SIZE) return problem("bad_request", "pageSize");
  const cursor = parameters.get("cursor") ?? undefined;
  if (cursor !== undefined && (cursor === "" || cursor.length > MAX_CURSOR_CHARACTERS)) return problem("bad_request", "cursor");
  const checked = checkedLogQuery(parameters.get("record") ?? undefined, parameters.get("from") ?? undefined, parameters.get("to") ?? undefined);
  if ("field" in checked) return problem("bad_request", checked.field);
  return { ...checked, cursor, pageSize };
}

/** The log-read entry of one request: what was asked and how many entries came back, never their content (FR-030). */
function logReadEntry(
  claims: VerifiedClaims, requestId: string, asked: CheckedLogQuery["asked"], outcome: "allowed" | "failed", entriesReturned: number,
): AccessLogEntryInput {
  return {
    caller: { objectId: claims.oid }, requestId, action: "log-read", outcome, receipt: "role",
    entriesReturned, detail: entryDetailOf(requestId), ...asked,
  };
}

/** GET /api/v1/access-log/entries, the query string already split from the path. */
export async function listAccessLogEntries(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string, parameters: URLSearchParams,
): Promise<RouteOutcome> {
  const checked = checkedEntriesRequest(parameters);
  if ("kind" in checked) return checked;
  const access = await callerAccessOf(services, claims, requestId);
  if (access === undefined) return problem("unavailable");
  if (!access.user.roles.includes(LOG_READER_ROLE)) {
    const logged = await logRefusal(services, {
      objectId: claims.oid, requestId, action: "log-read", receipt: receiptOf(access.user), adminRole: adminRoleOf(access.user),
      door: BFF_DOOR, logQuery: checked.asked,
    });
    return problem(logged ? "not_allowed" : "log_unavailable");
  }
  const reviewer = reviewerAccessOf(services, claims, requestId, access.token);
  if (reviewer === undefined) return problem("unavailable");

  const page = await services.accessLog.query(reviewer, checked.query, { cursor: checked.cursor, pageSize: checked.pageSize });
  if (page.kind === "bad_cursor") return problem("bad_request", "cursor");
  if (page.kind === "unavailable") {
    // The request for the log is still recorded (FR-030), as failed with nothing returned.
    await services.accessLog.write(logReadEntry(claims, requestId, checked.asked, "failed", 0));
    return problem("unavailable");
  }
  const written = await services.accessLog.write(logReadEntry(claims, requestId, checked.asked, "allowed", page.entries.length));
  if (!written.written) return problem("log_unavailable");
  // ASSUMPTION: an allowed log read sends no security event: the answer key expects none for it (EV-010), and
  // data-model section 9 lists no event type for reading the log.
  return { kind: "reply", body: { entries: page.entries, ...(page.nextCursor === undefined ? {} : { nextCursor: page.nextCursor }) } };
}
