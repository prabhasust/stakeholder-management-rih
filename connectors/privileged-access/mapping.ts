// CON-14 mapping: the hub's records to the privileged access tool's SIM 5.3 format and back (FR-026, FR-027, FR-028).
// Only fields of class `security` are sent; anything else is dropped and named, never sent (CF-08).
// What the tool sends back is checked field by field: anything outside the contract is bad data, never trusted.
import type {
  ApprovalAttempt,
  NewToolRequest,
  RemovalOutcome,
  ToolPage,
  ToolRequest,
  ToolRequestState,
} from "../../packages/security-domain/src/ports";
import { filterDataClasses } from "../shared/data-class-filter";
import { ConnectorFailure } from "./failure";
import { APPROVED_DATA_CLASSES } from "./limits";

/** The data class of each field the hub sends (connector-specifications.md section 5). */
export const REQUEST_FIELD_CLASSES: Record<string, string> = {
  user: "security",
  role: "security",
  reason: "security",
  minutes: "security",
};

export interface WireMapping<Wire> {
  wire: Wire;
  /** Names of fields dropped because their class may not be sent. Names only, never values. */
  omittedFieldNames: string[];
}

export function toWireCreate(request: NewToolRequest, processingLocation: "Australia" = "Australia"): WireMapping<NewToolRequest> {
  const filtered = filterDataClasses({
    value: { ...request } as unknown as Record<string, unknown>,
    approvedDataClasses: REQUEST_FIELD_CLASSES,
    targetApprovedDataClasses: APPROVED_DATA_CLASSES,
    processingLocation,
  });
  return { wire: filtered.value as unknown as NewToolRequest, omittedFieldNames: filtered.omittedFieldNames };
}

// ---- Reading what the tool sends ----

const REQUEST_STATES: readonly ToolRequestState[] = ["awaiting_approval", "approved", "denied", "lapsed", "ended"];
const REMOVAL_OUTCOMES: readonly RemovalOutcome[] = ["not_due", "done", "failed"];
const REFUSAL_CODES = ["approver_in_support_group", "approver_not_in_approver_group", "approver_is_requester", "approval_after_lapse"];
const IDENTIFIER = /^[A-Za-z0-9-]{1,64}$/;
const CURSOR = /^[A-Za-z0-9_.~-]{1,128}$/;
const MAX_TEXT = 64;
const MAX_GROUPS = 20;

type Fields = Record<string, unknown>;

function badData(): never {
  throw new ConnectorFailure("bad_data");
}

function fieldsOf(wire: unknown, allowed: readonly string[]): Fields {
  if (typeof wire !== "object" || wire === null || Array.isArray(wire)) return badData();
  const fields = wire as Fields;
  if (Object.keys(fields).some((name) => !allowed.includes(name))) return badData();
  return fields;
}

function text(value: unknown, pattern?: RegExp): string {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_TEXT) return badData();
  if (pattern && !pattern.test(value)) return badData();
  return value;
}

function time(value: unknown): string {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value)) || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return badData();
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) return badData();
  return value as T;
}

/** Reads one request. The `reason` is never in the tool's reply, so its presence is bad data. */
export function fromWireRequest(wire: unknown): ToolRequest {
  const fields = fieldsOf(wire, ["id", "user", "role", "minutes", "submittedAt", "state", "approverId", "approverGroups", "decidedAt", "removal"]);
  const minutes = fields.minutes;
  if (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 1) return badData();

  const request: ToolRequest = {
    id: text(fields.id, IDENTIFIER),
    user: text(fields.user),
    role: text(fields.role),
    minutes,
    submittedAt: time(fields.submittedAt),
    state: oneOf(fields.state, REQUEST_STATES),
    removal: oneOf(fields.removal, REMOVAL_OUTCOMES),
  };
  if (fields.approverId !== undefined) request.approverId = text(fields.approverId);
  if (fields.decidedAt !== undefined) request.decidedAt = time(fields.decidedAt);
  if (fields.approverGroups !== undefined) {
    if (!Array.isArray(fields.approverGroups) || fields.approverGroups.length > MAX_GROUPS) return badData();
    request.approverGroups = fields.approverGroups.map((group) => text(group));
  }
  return request;
}

export function fromWireAttempt(wire: unknown): ApprovalAttempt {
  const fields = fieldsOf(wire, ["attemptId", "requestId", "approverId", "at", "accepted", "refusal"]);
  if (typeof fields.accepted !== "boolean") return badData();

  const attempt: ApprovalAttempt = {
    attemptId: text(fields.attemptId, IDENTIFIER),
    requestId: text(fields.requestId),
    approverId: text(fields.approverId),
    at: time(fields.at),
    accepted: fields.accepted,
  };
  if (fields.refusal !== undefined) attempt.refusal = oneOf(fields.refusal, REFUSAL_CODES);
  return attempt;
}

/**
 * Reads one page of a list: the items under `itemsKey`, the cursor and the next page token. An item that appears
 * twice is taken once (the tool may repeat one), identified by `identify`.
 */
export function fromWirePage<Item>(
  wire: unknown,
  itemsKey: "requests" | "attempts",
  readItem: (item: unknown) => Item,
  identify: (item: Item) => string,
): ToolPage<Item> {
  const fields = fieldsOf(wire, [itemsKey, "cursor", "nextPageToken"]);
  const wireItems = fields[itemsKey];
  if (!Array.isArray(wireItems)) return badData();
  if (typeof fields.cursor !== "string" || !CURSOR.test(fields.cursor)) return badData();

  const seen = new Set<string>();
  const items: Item[] = [];
  for (const wireItem of wireItems) {
    const item = readItem(wireItem);
    const key = identify(item);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(item);
  }
  const next = fields.nextPageToken;
  if (next === undefined) return { items, cursor: fields.cursor };
  if (typeof next !== "string" || !CURSOR.test(next)) return badData();
  return { items, cursor: fields.cursor, "nextPageToken": next };
}
