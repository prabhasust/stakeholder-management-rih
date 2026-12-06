// F-050 FR-017, FR-018 (data-model.md section 3; ADR-F050-02): the facts the trust strip shows about one record.
//
// Everything here is worked out from the row the door already read for its access decision, so it costs no store call.
// The ring fence goes in and only words come out (FS 9.6): the reply never holds a scope code, and never names who
// checked the record.
import { vendorColumnOf } from "../../../../connectors/record-store/mapping";
import type { RecordFields } from "../../../../connectors/record-store/port";
import { TABLE_FIELDS, type TableName } from "../../../../packages/canonical-model/types";

/** The stored fields the source rules read beyond the access facts (`personType`, `verified` are already read for those). */
const TRUST_FIELDS = ["sourceType", "migrationBatch"];

export type TrustSource = "hub" | "directory" | "email" | "calendar" | "imported";
export type CheckedState = "ai-suggested" | "confirmed" | "entered" | "not-checked";

/** Contract schema TrustFacts (contracts/trust-facts.openapi.yaml). */
export interface TrustFacts {
  whoCanSee: string;
  source: TrustSource;
  sourceLink: null;
  checked: CheckedState;
  unverified: boolean;
  aiSuggestedFields: string[];
}

/** The phrase for a (ring fence, sensitivity) pair: the profile setting's, or the fixed fallback. */
export type WhoCanSeeResolver = (ringFence: string, sensitivity: string) => string;

const text = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);

/** Where the record came from: the first rule that applies (3.2). The free-text `source` field is never read. */
function sourceOf(row: RecordFields): TrustSource {
  if (row.personType === "internal") return "directory";
  if (row.sourceType === "email") return "email";
  if (row.sourceType === "calendar") return "calendar";
  if (text(row.migrationBatch) !== undefined) return "imported";
  return "hub";
}

/** Whether a person has checked the record: the first rule that applies (3.3). */
function checkedOf(source: TrustSource, unverified: boolean, aiSuggestedFields: readonly string[]): CheckedState {
  if (aiSuggestedFields.length > 0) return "ai-suggested";
  if (unverified || source === "directory") return "not-checked";
  if (source === "email" || source === "calendar" || source === "imported") return "confirmed";
  return "entered";
}

/**
 * The trust facts of one stored row. `aiSuggestedFields` is what a feature that holds AI suggestions passes in; no merged
 * door has any, so the default is none. `sourceLink` is null on every merged door: none of them has a source record the
 * user was shown (contract SourceLink).
 */
export function buildTrustFacts(row: RecordFields, resolveWhoCanSee: WhoCanSeeResolver, aiSuggestedFields: readonly string[] = []): TrustFacts {
  const source = sourceOf(row);
  const unverified = row.verified === false;
  // A row whose ring fence or sensitivity cannot be read is treated as the most restrictive (constitution P7); an
  // unknown ring fence has no phrase row, so the resolver gives the fallback words.
  const ringFence = text(row.scope) ?? "unknown";
  const sensitivity = text(row.sensitivity) ?? "restricted";
  return {
    whoCanSee: resolveWhoCanSee(ringFence, sensitivity),
    source,
    sourceLink: null,
    checked: checkedOf(source, unverified, aiSuggestedFields),
    unverified,
    aiSuggestedFields: [...aiSuggestedFields],
  };
}

/** The stored fields the derivation reads, for the tables that have them: asked for in the same read as the record. */
export function trustFieldsOf(table: TableName): string[] {
  return TRUST_FIELDS.filter((field) => (TABLE_FIELDS[table] ?? []).includes(field) && vendorColumnOf(table, field) !== undefined);
}
