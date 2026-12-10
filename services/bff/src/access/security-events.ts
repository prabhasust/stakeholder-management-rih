// The security events F-006 sends for access log entries (FR-034, FR-035, NFR-SEC-L02; data-model section 9).
// The event is F-008's SecurityEvent, unchanged (convergence feedback 1, option 1): F-006 only chooses the values,
// and every event goes through F-008's enqueueSecurityEvent, whose builder checks it. An event that builder refuses
// is a defect and surfaces to the caller; only an outbox that cannot be reached becomes a diagnostic.
import { SecurityEventRefused } from "../../../../packages/security-domain/src/events/security-event";
import type { Clock, SecurityEvent } from "../../../../packages/security-domain/src/ports";
import type { AccessLogEntryRow } from "../../../../packages/canonical-model/types";

/** F-008's port, as F-006 calls it (access-model-port section 5). */
export interface SecurityEventSender {
  send(event: SecurityEvent, eventKey: string): Promise<"inserted" | "duplicate">;
}

type Scope = "network" | "retail-facing" | "network-and-retail-facing" | "hub-wide";
type Level = "general" | "sensitive" | "restricted";

/** One record an event is about, with the scope and level the store gave it (either may be missing). */
export interface EventRecord {
  table: string;
  id: string;
  scope?: Scope;
  sensitivity?: Level;
}

/** What the entry was about, as far as the BFF knows it. */
export type EventTarget =
  /** A refused request: the table and id as the caller sent them (AM-15 may have made them `invalid:<length>`). */
  | { kind: "refused"; table: string; id?: string }
  /** Records the BFF read, with their scope and level. */
  | { kind: "records"; records: readonly EventRecord[] }
  /** A settings change or repair: the setting row's id, never its key text. */
  | { kind: "setting"; settingRowId: string }
  /** No record at all, as on `GET /me/access`. */
  | { kind: "none" };

/** The facts of one written log entry part that its events are built from. */
export interface AccessEventFacts {
  /** The id the BFF gave the entry (or the LogEntryId the bound action returned); the event key is built on it. */
  logEntryId: string;
  partNumber: number;
  /** The directory object id from the verified token, or `unknown`. */
  actingUser: string;
  action: NonNullable<AccessLogEntryRow["action"]>;
  outcome: NonNullable<AccessLogEntryRow["outcome"]>;
  receipt?: AccessLogEntryRow["receipt"];
  /** The request's total, also on every linked part. */
  recordCount: number;
  door: string;
  requestId: string;
  target: EventTarget;
  adminRole?: "hub_administrator" | "support_admin";
  repairAction?: "repair_restore" | "repair_map_group";
  /**
   * F-034 CR-02: set for an allowed create or edit of a configuration or totals row. It makes the entry an `admin.action`
   * event whose detail names the action; no other allowed create or edit sends an event.
   */
  adminAction?: "create" | "edit";
}

export interface BuiltAccessEvent {
  eventKey: string;
  event: SecurityEvent;
}

const HUB_SOURCE = "srih-hub";
const LOG_TABLE = "srih_accesslogentry";
const SETTING_TABLE = "srih_setting";
// F-008's patterns for a record and a detail value (security-event.ts). Checked here so a malformed target names
// the log entry instead, and a request id outside the pattern is sent as `invalid`.
const TABLE_PATTERN = /^[a-z_]{1,64}$/;
const RECORD_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
const DETAIL_VALUE = /^[A-Za-z0-9_.:-]{1,64}$/;
const SCOPE_ORDER: readonly Scope[] = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"];
const LEVEL_ORDER: readonly Level[] = ["general", "sensitive", "restricted"];

/** When the BFF does not know a target's scope or level it fails closed (constitution 1.2.0 P7). */
const UNKNOWN_SCOPE: Scope = "hub-wide";
const UNKNOWN_LEVEL: Level = "restricted";

/**
 * The event type of an entry that was not refused, by its action. Creates, edits, archives and approvals that were
 * allowed send no event: they are not among the four kinds of SC-016.
 */
const TYPE_OF_ACTION: Partial<Record<AccessEventFacts["action"], SecurityEvent["type"]>> = {
  read: "record.read",
  "log-read": "record.read",
  export: "record.export",
  "settings-change": "permission.change",
  "scope-change": "permission.change",
  repair: "admin.action",
};

/** The events one entry part sends: none, or one per scope of its records. */
export function buildAccessEvents(facts: AccessEventFacts, time: string): BuiltAccessEvent[] {
  const type = typeOf(facts);
  if (!type) return [];
  const result: SecurityEvent["result"] = facts.outcome === "refused" ? "denied" : facts.outcome === "failed" ? "failed" : "allowed";
  return groupsOf(facts).map((group) => ({
    eventKey: `access:${facts.logEntryId}:${facts.partNumber}:${group.scope}`,
    event: {
      time, source: HUB_SOURCE, type, user: facts.actingUser, scope: group.scope, sensitivity: group.sensitivity,
      record: group.record, result, detail: detailOf(facts, type, group.malformedTarget),
    },
  }));
}

function typeOf(facts: AccessEventFacts): SecurityEvent["type"] | undefined {
  if (facts.outcome === "refused") return "access.denied";
  if (facts.outcome === "gap") return undefined;
  if (facts.adminAction !== undefined) return "admin.action";
  return TYPE_OF_ACTION[facts.action];
}

interface EventGroup {
  scope: Scope;
  sensitivity: Level;
  record: SecurityEvent["record"];
  malformedTarget: boolean;
}

function groupsOf(facts: AccessEventFacts): EventGroup[] {
  const logEntry = { table: LOG_TABLE, id: facts.logEntryId };
  const unknown = { scope: UNKNOWN_SCOPE, sensitivity: UNKNOWN_LEVEL, malformedTarget: false };
  const { target } = facts;
  if (target.kind === "setting") return [{ ...unknown, record: { table: SETTING_TABLE, id: target.settingRowId } }];
  if (target.kind === "refused") {
    const malformed = !TABLE_PATTERN.test(target.table) || (target.id !== undefined && !RECORD_ID_PATTERN.test(target.id));
    const record = !malformed && target.id !== undefined ? { table: target.table, id: target.id } : logEntry;
    return [{ ...unknown, record, malformedTarget: malformed }];
  }
  if (target.kind === "records" && target.records.length > 0) return groupsByScope(target.records);
  return [{ ...unknown, record: logEntry }];
}

/** One group per scope, in the fixed scope order; each with its most restrictive level and its first record. */
function groupsByScope(records: readonly EventRecord[]): EventGroup[] {
  const byScope = new Map<Scope, EventRecord[]>();
  for (const record of records) {
    const scope = record.scope ?? UNKNOWN_SCOPE;
    byScope.set(scope, [...(byScope.get(scope) ?? []), record]);
  }
  return SCOPE_ORDER.filter((scope) => byScope.has(scope)).map((scope) => {
    const inScope = byScope.get(scope) as EventRecord[];
    const levels = inScope.map((record) => LEVEL_ORDER.indexOf(record.sensitivity ?? UNKNOWN_LEVEL));
    return {
      scope,
      sensitivity: LEVEL_ORDER[Math.max(...levels)],
      record: { table: inScope[0].table, id: inScope[0].id },
      malformedTarget: false,
    };
  });
}

/** The detail, with only F-008's keys: door and requestId together, rows, then adminRole, action and refusal. */
function detailOf(facts: AccessEventFacts, type: SecurityEvent["type"], malformedTarget: boolean): string {
  const pairs: Array<[string, string]> = [
    ["door", facts.door],
    ["requestId", DETAIL_VALUE.test(facts.requestId) ? facts.requestId : "invalid"],
    ["rows", String(facts.recordCount)],
  ];
  if (facts.adminRole) pairs.push(["adminRole", facts.adminRole]);
  if (type === "admin.action" && (facts.repairAction ?? facts.adminAction)) pairs.push(["action", (facts.repairAction ?? facts.adminAction) as string]);
  if (type === "access.denied") {
    const refusal = malformedTarget ? "invalid_target" : facts.receipt;
    if (refusal) pairs.push(["refusal", refusal]);
  }
  return pairs.map(([key, value]) => `${key}=${value}`).join(";");
}

export interface SendAccessEventsDependencies {
  sender: SecurityEventSender;
  clock: Clock;
  /** Writes one payload-free diagnostic line. */
  writeDiagnostic: (line: string) => void;
}

/**
 * Sends the events of one entry part, after the entry is written. A builder refusal is rethrown (a defect, rule 6).
 * Any other failure means the outbox could not be reached: the call still resolves, the entry stands, and one
 * payload-free `event_send_failed` line is written for the request.
 */
export async function sendAccessEvents(dependencies: SendAccessEventsDependencies, facts: AccessEventFacts): Promise<void> {
  const time = dependencies.clock.now().toISOString();
  let outboxUnreachable = false;
  for (const { event, eventKey } of buildAccessEvents(facts, time)) {
    try {
      await dependencies.sender.send(event, eventKey);
    } catch (error) {
      if (error instanceof SecurityEventRefused) throw error;
      outboxUnreachable = true;
    }
  }
  if (outboxUnreachable) {
    dependencies.writeDiagnostic(JSON.stringify({ diagnostic: "event_send_failed", requestId: facts.requestId }));
  }
}
