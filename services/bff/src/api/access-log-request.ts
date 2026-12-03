// What the two access log routes share (F-006 T089; FR-018, FR-030; contracts/access-bff.openapi.yaml
// listAccessLogEntries and exportAccessReport): the input limits of "one record or one period", the caller's access
// worked out from the token and the settings read as the caller, and the reviewer's own access to the store.
import type { CallContext } from "../../../../connectors/record-store/port";
import { accessOf, type UserAccess } from "../../../../packages/access-model";
import type { AccessLogQuery, AccessLogReviewer } from "../access/access-log-query";
import { createAccessSettingsReader } from "../access/access-settings-reader";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { BackendAccessServices } from "./me-access-route";

/** The one role that reads and exports the log (FR-018, D5). */
export const LOG_READER_ROLE = "compliance_reviewer";

const RECORD_PATTERN = /^[a-z_]+:[0-9a-f-]{36}$/;
const MAX_RECORD_CHARACTERS = 80;
/** A date-time with a time zone (contract: ISO 8601 with a time zone). */
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/;
const MAX_SPAN_DAYS = 366;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** What was asked, checked, and the same as the log-read or export entry records it (FR-030). */
export interface CheckedLogQuery {
  query: AccessLogQuery;
  asked: { queryRecord?: string; queryFrom?: string; queryTo?: string };
}

/** A value outside the input limits: the name of the parameter or property at fault. */
export interface BadLogQuery {
  field: string;
}

function isDateTime(value: string | undefined): value is string {
  return value !== undefined && DATE_TIME_PATTERN.test(value) && !Number.isNaN(Date.parse(value));
}

/** Exactly one of `record` or (`from`, `to`), within the contract's limits. */
export function checkedLogQuery(record: string | undefined, from: string | undefined, to: string | undefined): CheckedLogQuery | BadLogQuery {
  const hasPeriod = from !== undefined || to !== undefined;
  if (record !== undefined) {
    if (hasPeriod || record.length > MAX_RECORD_CHARACTERS || !RECORD_PATTERN.test(record)) return { field: "record" };
    return { query: { record }, asked: { queryRecord: record } };
  }
  if (!hasPeriod) return { field: "record" };
  if (!isDateTime(from)) return { field: "from" };
  if (!isDateTime(to)) return { field: "to" };
  const span = Date.parse(to) - Date.parse(from);
  if (span <= 0 || span > MAX_SPAN_DAYS * MILLISECONDS_PER_DAY) return { field: "to" };
  return { query: { from, to }, asked: { queryFrom: from, queryTo: to } };
}

/** The caller's access for this request, from the token's groups and the settings read as the caller (never cached). */
export async function callerAccessOf(
  services: BackendAccessServices, claims: VerifiedClaims, requestId: string,
): Promise<{ user: UserAccess; token: string } | undefined> {
  const token = services.storeTokenFor(claims);
  if (token === undefined) return undefined;
  const read = await createAccessSettingsReader().read(services.gateway.forUser({ reference: claims.oid, token }, requestId));
  if (read.kind === "store-unavailable") return undefined;
  // Unusable settings give no role at all (AM-10), so the caller is refused like a user with no role.
  return { user: accessOf(claims.groups, read, claims.oid), token };
}

/** The receipt of a refused caller: `role` when they hold no role at all, else `action` (AM-01, AM-02). */
export function receiptOf(user: UserAccess): "role" | "action" {
  return user.roles.length === 0 ? "role" : "action";
}

/** The administrator role a refused caller holds, so the reviewer sees an administrator's refused reach (FR-015). */
export function adminRoleOf(user: UserAccess): "hub_administrator" | "support_admin" | undefined {
  if (user.roles.includes("hub_administrator")) return "hub_administrator";
  return user.roles.includes("support_admin") ? "support_admin" : undefined;
}

/** The reviewer's own access to the store: the log list and the setting rows, as the signed-in user (DEC-F006-20). */
export function reviewerAccessOf(services: BackendAccessServices, claims: VerifiedClaims, requestId: string, token: string): AccessLogReviewer | undefined {
  const entries = services.accessLogEntries;
  if (entries === undefined) return undefined;
  const context: CallContext = {
    identity: { kind: "signed-in", reference: claims.oid }, userToken: token, requestContext: { requestIdentifier: requestId },
  };
  return {
    listEntries: (query) => entries.listAccessLogEntries(context, query),
    settingsStore: services.gateway.forUser({ reference: claims.oid, token }, requestId),
  };
}
