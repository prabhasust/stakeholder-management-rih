// F-033 T048 (FR-011, FR-016, US2-s2; contract `RowAction`): what a steward does with one exception row: accept, merge or reject.
// This file checks the body and works out the stored fields of the action. It reads and writes nothing itself; the door
// (migration-doors.ts) reads the row and the records the steward named, as the steward, and sends the update.
import type { RecordFields } from "../../../../connectors/record-store/port";

export type RowActionKind = "accept" | "merge" | "reject";

export interface RowAction {
  action: RowActionKind;
  chosenOrganisation?: string;
  mergeTarget?: string;
  note?: string;
}

export type CheckedAction = { ok: true; value: RowAction } | { ok: false; field: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOTE_LIMIT = 500;

/** The body of `actOnMigrationRow` against the contract's `RowAction`: closed, with its limits. Names the first property at fault. */
export function checkedRowAction(body: unknown): CheckedAction {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return { ok: false, field: "body" };
  const sent = body as Record<string, unknown>;
  const unknown = Object.keys(sent).find((key) => !["action", "chosenOrganisation", "mergeTarget", "note"].includes(key));
  if (unknown !== undefined) return { ok: false, field: unknown.slice(0, 60) };
  if (sent.action !== "accept" && sent.action !== "merge" && sent.action !== "reject") return { ok: false, field: "action" };
  for (const field of ["chosenOrganisation", "mergeTarget"] as const) {
    if (sent[field] !== undefined && (typeof sent[field] !== "string" || !UUID.test(sent[field]))) return { ok: false, field };
  }
  if (sent.note !== undefined && (typeof sent.note !== "string" || sent.note.length > NOTE_LIMIT)) return { ok: false, field: "note" };
  return {
    ok: true,
    value: {
      action: sent.action,
      ...(sent.chosenOrganisation === undefined ? {} : { chosenOrganisation: String(sent.chosenOrganisation) }),
      ...(sent.mergeTarget === undefined ? {} : { mergeTarget: String(sent.mergeTarget) }),
      ...(sent.note === undefined ? {} : { note: String(sent.note) }),
    },
  };
}

/**
 * The record the action points at, and which field names it in a refusal: an accept on an organisation that did not match
 * needs the organisation the steward chose; a merge needs its target. Any other action points at nothing.
 */
export function recordNamedBy(exceptionReason: unknown, action: RowAction): { field: "chosenOrganisation" | "mergeTarget"; id: string | undefined } | undefined {
  if (action.action === "merge") return { field: "mergeTarget", id: action.mergeTarget };
  if (action.action === "accept" && exceptionReason === "organisation-not-matched") return { field: "chosenOrganisation", id: action.chosenOrganisation };
  return undefined;
}

/**
 * The fields an action stores on its row. A reject of an exception is not loaded, so its outcome is settled at once
 * (`rejected-by-steward`); an accept or a merge waits for the load step. A row a steward acted on counts as verified (data-model §1.2).
 */
export function actionFields(action: RowAction, stewardId: string, now: Date): RecordFields {
  return {
    stewardAction: action.action,
    stewardActionBy: stewardId,
    stewardActionAt: now.toISOString(),
    ...(action.note === undefined ? {} : { stewardNote: action.note }),
    ...(action.chosenOrganisation === undefined ? {} : { chosenOrganisation: action.chosenOrganisation }),
    ...(action.mergeTarget === undefined ? {} : { mergeTarget: action.mergeTarget }),
    verified: action.action !== "reject",
    ...(action.action === "reject" ? { outcome: "rejected", reason: "rejected-by-steward" } : {}),
  };
}
