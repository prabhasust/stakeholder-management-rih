// The one door a security event passes through before it can be queued (FR-009, FR-010, FR-011).
// It checks the nine fields and the detail grammar of data-model.md section 3, and hands back a clean copy.
// This module imports nothing outward (ADR-005), so the checks are plain code with no library.
import type { EventResult, SecurityEvent, SecurityEventType, SensitivityLevel } from "../ports";

/** Names the field that was refused, never its value: the value may be personal or sensitive. */
export class SecurityEventRefused extends Error {
  public constructor(public readonly field: string, reason: string) {
    super(`Security event refused: ${field} ${reason}`);
    this.name = "SecurityEventRefused";
  }
}

function refuse(field: string, reason: string): never {
  throw new SecurityEventRefused(field, reason);
}

// The nine fields, in the order the event is written (FR-010).
const EVENT_FIELDS = ["time", "source", "type", "user", "scope", "sensitivity", "record", "result", "detail"] as const;

const EVENT_TYPES: readonly SecurityEventType[] = [
  "signin", "record.read", "record.change", "record.export", "access.denied",
  "permission.change", "admin.action", "privilege.elevated", "ai.query", "flow.failed",
];
const SENSITIVITY_LEVELS: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];
const EVENT_RESULTS: readonly EventResult[] = ["allowed", "denied", "failed"];

/** Every event the hub sends names itself as the source, including forwarded audit events (US1-18). */
const HUB_SOURCE = "srih-hub";

const TIME_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const DIRECTORY_IDENTIFIER = /^[A-Za-z0-9-]{1,64}$/; // no "@": never a work email address
const SCOPE_CODE = /^[A-Za-z0-9:._-]{1,64}$/;
const TABLE_NAME = /^[a-z_]{1,64}$/;
const RECORD_IDENTIFIER = /^[A-Za-z0-9-]{1,64}$/;

// The detail grammar: key=value pairs joined by ";" (research R-10, Proposal P-F008-06).
// `askingAssistant` (F-029 ADR-F029-03) is the client id of another assistant, a value of the same plain shape as `requestId`.
const DETAIL_KEYS = ["step", "rows", "adminRole", "permissionTest", "origin", "auditId", "flowId", "action", "refusal", "door", "requestId", "askingAssistant"];
const DETAIL_VALUE = /^[A-Za-z0-9_.:-]{1,64}$/;
const MAX_DETAIL_LENGTH = 512;

type Fields = Record<string, unknown>;

function isPlainObject(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textMatching(value: unknown, pattern: RegExp, field: string, reason: string): string {
  if (typeof value !== "string" || !pattern.test(value)) refuse(field, reason);
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], field: string): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) refuse(field, "is not one of the allowed values");
  return value as T;
}

function checkTime(value: unknown): string {
  const time = textMatching(value, TIME_WITH_OFFSET, "time", "must be an ISO 8601 time with an offset");
  if (Number.isNaN(Date.parse(time))) refuse("time", "is not a real date and time");
  return time;
}

function checkRecord(value: unknown): SecurityEvent["record"] {
  if (!isPlainObject(value)) refuse("record", "must hold a table and an id");
  const names = Object.keys(value).sort();
  if (names.length !== 2 || names[0] !== "id" || names[1] !== "table") refuse("record", "must hold exactly a table and an id");
  return {
    table: textMatching(value.table, TABLE_NAME, "record", "table must be lower-case letters and underscores, up to 64"),
    id: textMatching(value.id, RECORD_IDENTIFIER, "record", "id must be letters, digits and hyphens, up to 64"),
  };
}

/** The detail is listed keys with plain values and nothing else, so no free text, and no reason text, can leave the hub. */
function checkDetail(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) refuse("detail", "must be key=value pairs");
  if (value.length > MAX_DETAIL_LENGTH) refuse("detail", `must be at most ${MAX_DETAIL_LENGTH} characters`);

  const keysSeen: string[] = [];
  for (const pair of value.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 1) refuse("detail", "must be key=value pairs");
    const key = pair.slice(0, separator);
    if (key === "reason") refuse("detail", "must not carry reason text: it never leaves the hub");
    if (!DETAIL_KEYS.includes(key)) refuse("detail", "uses a key that is not on the list");
    if (!DETAIL_VALUE.test(pair.slice(separator + 1))) refuse("detail", "has a value outside [A-Za-z0-9_.:-] or over 64 characters");
    keysSeen.push(key);
  }

  // A refusal event names the door and the refused call together, so the probe can match them (P-17).
  if (keysSeen.includes("door") !== keysSeen.includes("requestId")) refuse("detail", "must carry door and requestId together");
  return value;
}

/** Returns the event as exactly the nine fields, or throws `SecurityEventRefused`. Nothing refused reaches the outbox. */
export function buildSecurityEvent(input: unknown): SecurityEvent {
  if (!isPlainObject(input)) refuse("event", "must be an object");
  for (const name of Object.keys(input)) {
    if (!(EVENT_FIELDS as readonly string[]).includes(name)) refuse(name, "is not one of the nine event fields");
  }
  for (const name of EVENT_FIELDS) {
    if (!(name in input)) refuse(name, "is missing");
  }

  if (input.source !== HUB_SOURCE) refuse("source", `must be ${HUB_SOURCE}`);

  return {
    time: checkTime(input.time),
    source: HUB_SOURCE,
    type: oneOf(input.type, EVENT_TYPES, "type"),
    user: textMatching(input.user, DIRECTORY_IDENTIFIER, "user", "must be a directory identifier, never an email address"),
    scope: textMatching(input.scope, SCOPE_CODE, "scope", "must be a scope code"),
    sensitivity: oneOf(input.sensitivity, SENSITIVITY_LEVELS, "sensitivity"),
    record: checkRecord(input.record),
    result: oneOf(input.result, EVENT_RESULTS, "result"),
    detail: checkDetail(input.detail),
  };
}
