// CON-13 mapping: the hub's security event to the monitoring tool's SIM 5.2 format and back (FR-026, FR-027).
// The two have the same nine fields today, so the mapping is a copy that names every field and its data class.
// Only fields of class `security` are sent; anything else is dropped and named, never sent (CF-08).
import { createHash } from "node:crypto";
import { buildSecurityEvent, SecurityEventRefused } from "../../packages/security-domain/src/events/security-event";
import { MAX_BATCH_SIZE } from "../../packages/security-domain/src/events/outbox";
import type { SecurityEvent } from "../../packages/security-domain/src/ports";
import { filterDataClasses } from "../shared/data-class-filter";
import { ConnectorFailure } from "./failure";
import { APPROVED_DATA_CLASSES } from "./limits";

/** The data class of each of the nine fields of the event (data-model.md section 3). */
export const EVENT_FIELD_CLASSES: Record<string, string> = {
  time: "security",
  source: "security",
  type: "security",
  user: "security",
  scope: "security",
  sensitivity: "security",
  record: "security",
  result: "security",
  detail: "security",
};

/** An event in the tool's format: the same nine fields. */
export type WireEvent = SecurityEvent;

export interface WireMapping {
  wire: WireEvent;
  /** Names of fields dropped because their class may not be sent. Names only, never values. */
  omittedFieldNames: string[];
}

/** Keeps the fields whose class the tool may receive, and names the rest. */
export function toWireEvent(event: SecurityEvent, processingLocation: "Australia" = "Australia"): WireMapping {
  const filtered = filterDataClasses({
    value: structuredClone(event) as unknown as Record<string, unknown>,
    approvedDataClasses: EVENT_FIELD_CLASSES,
    targetApprovedDataClasses: APPROVED_DATA_CLASSES,
    processingLocation,
  });
  return { wire: filtered.value as unknown as WireEvent, omittedFieldNames: filtered.omittedFieldNames };
}

/** Reads an event in the tool's format. Anything but exactly the nine fields in their allowed form is bad data (FR-026). */
export function fromWireEvent(wire: unknown): SecurityEvent {
  try {
    return buildSecurityEvent(wire);
  } catch (refused) {
    if (refused instanceof SecurityEventRefused) throw new ConnectorFailure("bad_data");
    throw refused;
  }
}

/**
 * One key for one batch: the same on a retry of the same events in any order, different for any other batch.
 * The tool can then ignore a batch it has already stored (NFR-INT-03). The result is letters and digits only.
 */
export function idempotencyKeyForBatch(eventKeys: readonly string[]): string {
  if (eventKeys.length < 1 || eventKeys.length > MAX_BATCH_SIZE) {
    throw new Error(`A batch holds 1 to ${MAX_BATCH_SIZE} events`);
  }
  return createHash("sha256").update([...eventKeys].sort().join("\n")).digest("hex");
}
