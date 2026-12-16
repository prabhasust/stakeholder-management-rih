// F-030 (FR-012, FS-AIG-04, NFR-SEC-L01; data-model section 8; ADR-F030-04, owner ruling DEC-F030-03 option A): the AI Suggestion log rows of
// a briefing AI line. A row is written by F-020's log writer (the one create-only service identity), after the signed-in user's create right was
// checked, and it is attributed to that user. It holds references and no AI text. A row is made once and never updated: a proposal is a row with
// no action, and each confirm, edit or remove is one more row with its action set at create.
import type { NewAiSuggestionRow } from "../../../../connectors/record-store/port";
import { SRIH_AI_SUGGESTION_NAMESPACE, uuidVersion5 } from "../assistant/document-log-id";
import type { BackendAccessServices } from "../api/me-access-route";

/** The field of every briefing row (CR-F030-02). */
export const BRIEFING_LOG_FIELD = "briefing-pack.body";

/** What a row records: a proposal (no action yet), or the person's confirm, edit or remove. */
export type BriefingRowAction = "proposed" | "accepted" | "edited" | "rejected";

export interface BriefingRowInput {
  packId: string;
  lineId: string;
  action: BriefingRowAction;
  /** Makes the row id: the proposal uses `0`; a person's action uses the request's Idempotency-Key, so a repeat names the same row. */
  sequence: string;
  /** The person, organisation or issue the pack is about; for a meeting, the invitee the line is linked to. */
  target: { table: "person" | "organisation" | "issue"; id: string };
  /** Record references `table:id` only. The caller has already applied the N1 rule to every one of them. */
  references: readonly string[];
  user: string;
  time: string;
}

/** The longest `sources` text a row holds (data-model section 7, rule 5; A-17). */
export const MOST_REFERENCE_CHARACTERS = 4000;

/** The references as the row holds them, joined by `;`. */
export const referencesText = (references: readonly string[]): string => references.join(";");

/** The id of a row: the same pack, line, action and sequence always name the same row, so a repeated request never doubles it. */
export const briefingRowIdOf = (input: Pick<BriefingRowInput, "packId" | "lineId" | "action" | "sequence">): string =>
  uuidVersion5(SRIH_AI_SUGGESTION_NAMESPACE, `${input.packId}|${input.lineId}|${input.action}|${input.sequence}`);

/** One row for the log writer. A proposal leaves `action` out; the three actions set it at create. */
export function briefingRowOf(input: BriefingRowInput): NewAiSuggestionRow {
  return {
    id: briefingRowIdOf(input),
    targetRecord: `${input.target.table}:${input.target.id}`,
    field: BRIEFING_LOG_FIELD,
    // Never an AI text: the row is a reference, not a copy (FR-012).
    suggestedValue: "",
    sources: referencesText(input.references),
    time: input.time,
    user: input.user,
    ...(input.action === "proposed" ? {} : { action: input.action }),
  };
}

/** Writes rows, all or none, as the log writer. Without a writer, or when the write fails, nothing is stored (fail closed). */
export async function writeBriefingRows(access: Pick<BackendAccessServices, "aiLogWriter">, requestId: string, rows: NewAiSuggestionRow[]): Promise<boolean> {
  const { aiLogWriter } = access;
  if (aiLogWriter === undefined || rows.length === 0) return aiLogWriter !== undefined;
  const written = await aiLogWriter.port.createAiSuggestionRows(aiLogWriter.contextFor(requestId), rows);
  // A row that already exists (the same request sent again) is a row that is already written, not a failure.
  return written.status === "success" || written.error.category === "conflict";
}
