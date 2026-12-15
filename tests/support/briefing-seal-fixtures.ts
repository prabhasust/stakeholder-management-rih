// Seal fixtures for F-030 (T007). They hold structure only: made-up ids, indexes and digests. No record, name or wording of
// a record is in them, so they are not "test data" in the sense of FR-029; a test that needs records reads them from the pack.
import { createHash } from "node:crypto";
import type { SealPayload, SealLine } from "../../services/bff/src/briefings/seal";

const MAX_TABLES = 11;

/** A uuid that is the same every run: the first 32 hex characters of a hash of `label`, laid out as a uuid. */
export function uuidFor(label: string): string {
  const hex = createHash("sha256").update(label).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** What to build: the caps of data-model section 3 by default, which are the worst case for the seal. */
export interface FixtureShape {
  lines: number;
  sourcesPerLine: number;
  records: number;
  eventId: string;
  invitees: number;
  roleIds: number;
  reviewerName: string;
}

export const WORST_CASE: FixtureShape = {
  lines: 160, sourcesPerLine: 10, records: 350, eventId: "e".repeat(512), invitees: 50, roleIds: 20, reviewerName: "n".repeat(200),
};

/** The ids of the records the pack draws on, spread over the 11 tables the estimate allows. */
function drawnOnOf(records: number): Record<string, string[]> {
  const drawnOn: Record<string, string[]> = {};
  for (let at = 0; at < records; at += 1) {
    const table = `srih_table_${String(at % MAX_TABLES).padStart(2, "0")}`;
    (drawnOn[table] ??= []).push(uuidFor(`record-${at}`));
  }
  return drawnOn;
}

function linesOf(shape: FixtureShape): SealLine[] {
  return Array.from({ length: shape.lines }, (_, at) => ({
    lineId: createHash("sha256").update(`line-${at}`).digest("hex").slice(0, 16),
    // The longest kind and state, so every line is the worst case: 12 characters each.
    kind: "from-records" as const,
    state: "ai-confirmed" as const,
    digest: createHash("sha256").update(`digest-${at}`).digest("hex").slice(0, 32),
    // Index 349 is the largest the caps allow, three digits.
    sources: Array.from({ length: shape.sourcesPerLine }, (_, source) => 340 + ((at + source) % 10)),
  }));
}

export const NOW = new Date("2026-12-15T04:00:00.000Z");
export const OID = uuidFor("caller-oid");

/** A seal payload at the given shape, made for `OID`, issued at `NOW`, valid for 8 hours. */
export function payloadOf(shape: FixtureShape = WORST_CASE, changes: Partial<SealPayload> = {}): SealPayload {
  return {
    v: 1,
    packId: uuidFor("pack"),
    oid: OID,
    subject: { kind: "meeting", id: shape.eventId, inviteeIds: Array.from({ length: shape.invitees }, (_, at) => uuidFor(`invitee-${at}`)) },
    timeFrame: "last-24-months",
    roleIds: Array.from({ length: shape.roleIds }, (_, at) => uuidFor(`role-${at}`)),
    issuedAt: NOW.toISOString(),
    expiresAt: new Date(NOW.getTime() + 8 * 60 * 60 * 1000).toISOString(),
    status: "reviewed",
    reviewedBy: shape.reviewerName,
    reviewedOn: "2026-12-15",
    aiAvailable: false,
    drawnOn: drawnOnOf(shape.records),
    lines: linesOf(shape),
    ...changes,
  };
}
