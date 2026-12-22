// F-045 T061, T062 (FR-007, FR-008, FS-ACC-08; contract schemas SuggestionDecision and WatchLinkRequest): the bodies of the two write doors,
// checked against the contract before the store is asked anything. A property the contract does not list (such as `decidedBy`) is refused
// naming it, so who decided or linked is never taken from the body. A failure names the field only, never what was sent.
import { checkedReceiptId } from "./receipt-form";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type InputCheck<T> = { ok: true; value: T } | { ok: false; field: string };

const asRecord = (body: unknown): Record<string, unknown> | undefined =>
  typeof body === "object" && body !== null && !Array.isArray(body) ? (body as Record<string, unknown>) : undefined;

/** The first property of the body that is not in the list, by name (cut short so a long name is not echoed whole). */
const unknownPropertyOf = (body: Record<string, unknown>, allowed: readonly string[]): string | undefined =>
  Object.keys(body).find((name) => !allowed.includes(name))?.slice(0, 60);

export interface SuggestionDecisionInput { targetKind: "person" | "issue"; targetId: string; outcome: "accept" | "reject"; role?: string }

export function suggestionDecisionOf(body: unknown): InputCheck<SuggestionDecisionInput> {
  const record = asRecord(body);
  if (record === undefined) return { ok: false, field: "body" };
  const extra = unknownPropertyOf(record, ["targetKind", "targetId", "outcome", "role"]);
  if (extra !== undefined) return { ok: false, field: extra };
  if (record.targetKind !== "person" && record.targetKind !== "issue") return { ok: false, field: "targetKind" };
  if (typeof record.targetId !== "string" || !UUID.test(record.targetId)) return { ok: false, field: "targetId" };
  if (record.outcome !== "accept" && record.outcome !== "reject") return { ok: false, field: "outcome" };
  if (record.role !== undefined && (typeof record.role !== "string" || !UUID.test(record.role))) return { ok: false, field: "role" };
  // Accepting a person needs one role; a role sent with anything else would be ignored, so it is refused.
  if (record.outcome === "accept" && record.targetKind === "person" && record.role === undefined) return { ok: false, field: "role" };
  if (record.role !== undefined && !(record.outcome === "accept" && record.targetKind === "person")) return { ok: false, field: "role" };
  return {
    ok: true,
    value: { targetKind: record.targetKind, targetId: record.targetId.toLowerCase(), outcome: record.outcome, ...(record.role === undefined ? {} : { role: (record.role as string).toLowerCase() }) },
  };
}

/** The body of `recordReceipt` (contract schema ReceiptRecordRequest): one property, checked by `receipt-form.ts`. A failure names the field only. */
export function receiptRecordOf(body: unknown): InputCheck<{ receiptId: string }> {
  const record = asRecord(body);
  if (record === undefined) return { ok: false, field: "body" };
  const extra = unknownPropertyOf(record, ["receiptId"]);
  if (extra !== undefined) return { ok: false, field: extra };
  const checked = checkedReceiptId(record.receiptId);
  return checked.ok ? { ok: true, value: { receiptId: checked.receiptId } } : { ok: false, field: "receiptId" };
}

export type WatchLinkInput = { kind: "person"; person: string; role: string } | { kind: "issue"; issue: string };

export function watchLinkOf(body: unknown): InputCheck<WatchLinkInput> {
  const record = asRecord(body);
  if (record === undefined) return { ok: false, field: "body" };
  const extra = unknownPropertyOf(record, ["person", "role", "issue"]);
  if (extra !== undefined) return { ok: false, field: extra };
  if (record.issue !== undefined) {
    if (record.person !== undefined) return { ok: false, field: "person" };
    if (record.role !== undefined) return { ok: false, field: "role" };
    if (typeof record.issue !== "string" || !UUID.test(record.issue)) return { ok: false, field: "issue" };
    return { ok: true, value: { kind: "issue", issue: record.issue.toLowerCase() } };
  }
  if (typeof record.person !== "string" || !UUID.test(record.person)) return { ok: false, field: "person" };
  if (typeof record.role !== "string" || !UUID.test(record.role)) return { ok: false, field: "role" };
  return { ok: true, value: { kind: "person", person: record.person.toLowerCase(), role: record.role.toLowerCase() } };
}
