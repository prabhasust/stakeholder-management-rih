// Writes one refusal (FR-015, FR-035, AM-13; contracts/access-model-port.md section 3): a `refused` entry written by
// the backend service identity, naming the caller from the verified token, then `access.denied` with
// `door=<door>;requestId=<id>`. Every door of the BFF that refuses uses this, so a refusal is logged the same way
// whether F-004's hub-group check, a route or AccessControlledRecords made it; the background service uses it too,
// with its own door `background-service` (FR-025, DEC-F006-09).
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";
import type { AccessLog } from "./access-log";
import type { AccessEventFacts } from "./security-events";

/** The door every BFF entry and event names (FR-035). */
export const BFF_DOOR = "backend-for-frontend";

export interface RefusalLogDependencies {
  accessLog: AccessLog;
  /** Sends the security events of one written entry part (F-008's outbox through sendAccessEvents). */
  sendEvents(facts: AccessEventFacts): Promise<void>;
}

export interface Refusal {
  /** The verified token's object id. */
  objectId: string;
  requestId: string;
  action: NonNullable<AccessLogEntryRow["action"]>;
  receipt: NonNullable<AccessLogEntryRow["receipt"]>;
  /** The store table the request named, if any. */
  recordTable?: string;
  recordId?: string;
  /** Set when the caller holds an administrator role, so a reviewer sees an administrator's refused reach (FR-015). */
  adminRole?: "hub_administrator" | "support_admin";
  /** The door that refused (FR-035). The BFF's own; the background service passes `background-service` (DEC-F006-09). */
  door?: "backend-for-frontend" | "background-service";
  /** For a refused request for the log: what was asked about (FR-030). */
  logQuery?: { queryRecord?: string; queryFrom?: string; queryTo?: string };
}

/** The entry detail every entry carries: the door and the request id, and the administrator role when one is held. */
export function entryDetailOf(requestId: string, adminRole?: "hub_administrator" | "support_admin", door: string = BFF_DOOR): string {
  return `${adminRole === undefined ? "" : `adminRole=${adminRole};`}door=${door};requestId=${requestId}`;
}

/** True when the entry was written. A refusal that cannot be logged is still a refusal; the caller says the log is down. */
export async function logRefusal(dependencies: RefusalLogDependencies, refusal: Refusal): Promise<boolean> {
  const door = refusal.door ?? BFF_DOOR;
  const written = await dependencies.accessLog.write({
    caller: { objectId: refusal.objectId },
    requestId: refusal.requestId,
    action: refusal.action,
    outcome: "refused",
    receipt: refusal.receipt,
    recordTable: refusal.recordTable,
    recordIds: refusal.recordId === undefined ? [] : [refusal.recordId],
    recordCount: 0,
    detail: entryDetailOf(refusal.requestId, refusal.adminRole, door),
    ...refusal.logQuery,
  });
  if (!written.written) return false;
  await dependencies.sendEvents({
    logEntryId: written.parts[0].logEntryId,
    partNumber: 1,
    actingUser: refusal.objectId,
    action: refusal.action,
    outcome: "refused",
    receipt: refusal.receipt,
    recordCount: 0,
    door,
    requestId: refusal.requestId,
    adminRole: refusal.adminRole,
    // With no table the event names the log entry itself (data-model section 9).
    target: { kind: "refused", table: refusal.recordTable ?? "srih_accesslogentry", id: refusal.recordTable === undefined ? undefined : refusal.recordId },
  });
  return true;
}
