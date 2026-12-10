// F-020 T035 (FR-002, FR-007, FR-017, FR-018; data-model sections 3 and 5.2): a stored proposal IS its AI Suggestion log
// rows, one per value (ADR-F020-01). This file makes the rows of a proposal, writes them through the one identity that may
// (the `ai-suggestion-log-writer`, in one change set), and reads them back as the user with every check run again.
// A row never holds a source text: its `sources` hold the request id, the kind of source and spans that point into it.
// When the item is closed the same identity sets each row's outcome once: the outcome set at confirm, the dismissal set at dismiss.
import type { AiLogWriterPort, AiSuggestionOutcome, NewAiSuggestionRow } from "../../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../../connectors/shared/result";
import type { BackendAccessServices } from "../../api/me-access-route";
import { SRIH_AI_SUGGESTION_NAMESPACE, uuidVersion5 } from "../../assistant/document-log-id";
import type { RegisterReader } from "../../register/register-reads";
import type { ReadResult } from "../../register/visible-organisation";
import { MOST_ROWS } from "./proposal-limits";
import { FIELD_ORDER, shownValueOf, type CheckContext, type CheckedValue, type ValueSources } from "./proposal-checks";
import type { RowOutcome } from "./proposal-types";

const ROW_FIELDS = ["targetRecord", "field", "suggestedValue", "sources", "action"];

/** A value that is shown: the log row it comes from, the field and what the reply shows. */
export interface ViewValue {
  id: string;
  field: string;
  shown: Record<string, unknown>;
}

/** The rows of one item are named so that writing the same proposal twice names the same rows (data-model section 3). */
export const rowIdOf = (itemId: string, requestId: string, index: number): string =>
  uuidVersion5(SRIH_AI_SUGGESTION_NAMESPACE, `${itemId}:${requestId}:${index}`);

/** `capture-item:<itemId>`: what a row's `targetRecord` holds until the item is closed. */
export const targetOf = (itemId: string): string => `capture-item:${itemId}`;

export interface NewRowsInput {
  itemId: string;
  requestId: string;
  /** The item's owner. */
  user: string;
  source: "email" | "meeting";
  time: string;
  values: readonly CheckedValue[];
}

/** One row for each checked value, in the order they were checked. */
export function newRowsOf({ itemId, requestId, user, source, time, values }: NewRowsInput): NewAiSuggestionRow[] {
  return values.map((value, index) => ({
    id: rowIdOf(itemId, requestId, index),
    targetRecord: targetOf(itemId),
    field: value.field,
    suggestedValue: value.value,
    sources: JSON.stringify({ requestId, source, ...value.sources }),
    time,
    user,
  }));
}

/** Writes the rows of a proposal, all or none, as the log writer. Without a writer nothing is stored (fail closed). */
export async function writeRows(access: BackendAccessServices, requestId: string, rows: NewAiSuggestionRow[]): Promise<ConnectorResult<{ written: number }> | "no_writer"> {
  const { aiLogWriter } = access;
  if (aiLogWriter === undefined) return "no_writer";
  const port: AiLogWriterPort = aiLogWriter.port;
  return port.createAiSuggestionRows(aiLogWriter.contextFor(requestId), rows);
}

/**
 * The outcome set of a confirm: each row gets the action the user chose. A row whose value became a record points at it, but
 * only at a record the same confirm made (RS-24b); `targetOf` says which, and a row it knows nothing of keeps its target.
 */
export function outcomeSetOf(outcomes: readonly RowOutcome[], targetOf: (outcome: RowOutcome) => string | undefined): AiSuggestionOutcome[] {
  return outcomes.map((outcome) => {
    const targetRecord = outcome.action === "rejected" ? undefined : targetOf(outcome);
    return { id: outcome.row, action: outcome.action, ...(targetRecord !== undefined && { targetRecord }) };
  });
}

/** The dismissal set: every row is rejected, and its value and sources are emptied, so nothing of the source text is kept (Q5). */
export const dismissalSetOf = (rowIds: readonly string[]): AiSuggestionOutcome[] =>
  rowIds.map((id) => ({ id, action: "rejected", emptied: true }));

/** What the writer needs of the services: only the log writer. */
type WithLogWriter = Pick<BackendAccessServices, "aiLogWriter">;

/** Sets the outcome of rows as the log writer, all or none. Without a writer nothing is written (fail closed). */
export async function writeOutcomes(access: WithLogWriter, requestId: string, set: AiSuggestionOutcome[]): Promise<ConnectorResult<{ written: number }> | "no_writer"> {
  const { aiLogWriter } = access;
  if (aiLogWriter === undefined) return "no_writer";
  return aiLogWriter.port.setAiSuggestionOutcomes(aiLogWriter.contextFor(requestId), set);
}

/** A log row with no outcome yet, the field it is about and its value (a role row's value says which role of which person). */
export interface OpenRow {
  id: string;
  field: string;
  suggestedValue: string;
}

/**
 * The rows of the item that have no outcome yet, whichever request they belong to. The user reads them: an item's rows are
 * its owner's (RS-24d). A row that already has an outcome is left out, so a close that was cut short can be sent again.
 */
export async function openRowsOf(reader: RegisterReader, itemId: string): Promise<ReadResult<OpenRow[]>> {
  const listed = await reader.listAll("ai-suggestion", { where: { targetRecord: targetOf(itemId) }, fields: ["action", "field", "suggestedValue"] });
  if (!listed.ok) return listed;
  const open = listed.value.rows.filter((row) => (row.action ?? null) === null);
  return { ok: true, value: open.map((row) => ({ id: row.id, field: String(row.field), suggestedValue: String(row.suggestedValue ?? "") })) };
}

/**
 * Closes every open row of an item as `rejected` and empties its value and sources, by the log writer, in sets of at most 52.
 * Used when the item is left with no values: dismissed, or closed because a colleague recorded its source. Nothing is asked of
 * the writer for an item with no open row. Without a writer nothing is written (fail closed).
 */
export async function closeOpenRows(reader: RegisterReader, access: WithLogWriter, itemId: string): Promise<ConnectorFailureResult | "no_writer" | undefined> {
  const open = await openRowsOf(reader, itemId);
  if (!open.ok) return open.failure;
  const ids = open.value.map((row) => row.id);
  for (let from = 0; from < ids.length; from += MOST_ROWS) {
    const written = await writeOutcomes(access, reader.request.caller.requestId, dismissalSetOf(ids.slice(from, from + MOST_ROWS)));
    if (written === "no_writer" || written.status === "failure") return written;
  }
  return undefined;
}

/** What a row's `sources` says, or nothing when it is not the form this feature writes. */
function sourcesOf(text: unknown): (ValueSources & { requestId: string }) | undefined {
  if (typeof text !== "string") return undefined;
  try {
    const found = JSON.parse(text) as Record<string, unknown>;
    if (typeof found.requestId !== "string" || !Array.isArray(found.spans)) return undefined;
    return { requestId: found.requestId, spans: found.spans as ValueSources["spans"], ...(typeof found.personId === "string" ? { personId: found.personId } : {}) };
  } catch {
    return undefined;
  }
}

export interface StoredProposal {
  /** How many unresolved rows this request has: recovery only needs to know whether any were written. */
  rowCount: number;
  /** The values that pass every check for this user now, in the order of their fields. */
  values: ViewValue[];
  /** The rows that no longer pass a check. They cannot be decided, and are recorded `rejected` when the item is closed. */
  notShownIds: string[];
}

/**
 * The stored proposal of one request, read and checked as the user. A row that no longer passes (a mover, a retired
 * role, a field now Off) is left out and cannot be accepted (FR-025); it stays in the log and is closed `rejected` later.
 */
export async function readStoredProposal(context: CheckContext, itemId: string, requestId: string): Promise<ReadResult<StoredProposal>> {
  const listed = await context.reader.listAll("ai-suggestion", { where: { targetRecord: targetOf(itemId) }, fields: ROW_FIELDS });
  if (!listed.ok) return listed;
  const rows = listed.value.rows.filter((row) => (row.action ?? null) === null && sourcesOf(row.sources)?.requestId === requestId);
  const values: ViewValue[] = [];
  const notShownIds: string[] = [];
  for (const row of rows) {
    const field = String(row.field);
    const sources = sourcesOf(row.sources)!;
    const checked = await shownValueOf(context, field, String(row.suggestedValue ?? ""), sources);
    if (!checked.ok) return checked;
    if (checked.value === undefined) notShownIds.push(row.id);
    else values.push({ id: row.id, field, shown: checked.value });
  }
  return { ok: true, value: { rowCount: rows.length, values, notShownIds } };
}

/** The order the reply shows values in: by field, then by row id, so a fresh reply and a stored one list alike. */
export function inViewOrder<T extends { id: string; field: string }>(values: readonly T[]): T[] {
  const place = (field: string): number => FIELD_ORDER.findIndex((name) => name === field);
  return [...values].sort((a, b) => place(a.field) - place(b.field) || a.id.localeCompare(b.id));
}
