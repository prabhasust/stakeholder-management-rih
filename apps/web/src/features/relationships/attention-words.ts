// F-025 T079, T083 (FR-015, FR-016, FR-020; contracts/relationship-screens-ui.md UI-02): why a stakeholder needs attention,
// in words. Used by the needs-attention page and by the Home row, so the two never say it differently.
import { RELATIONSHIP_STATUS_TONES } from "../../shared/components/status-tones";
import type { HomeReason } from "../../shared/records/home-card-registry";
import type { NeedsAttentionPage } from "./relationship-client";

export type AttentionItem = NeedsAttentionPage["items"][number];
export type AttentionReason = AttentionItem["reasons"][number];

/** "Relationship status At risk" or "No interaction for 74 days". */
export function reasonWordsOf(reason: AttentionReason): string {
  if (reason.kind === "status") return `Relationship status ${RELATIONSHIP_STATUS_TONES[reason.relationshipStatus].word}`;
  return `No interaction for ${reason.days} ${reason.days === 1 ? "day" : "days"}`;
}

/**
 * The same reason for Home, where a row has little room (owner, 15 Dec 2026): the status word with its icon ("At risk"),
 * or the number of quiet days with the calendar ("74 days"). The full words above go with it, for hover and screen readers.
 */
export function homeReasonOf(reason: AttentionReason): HomeReason {
  const words = reasonWordsOf(reason);
  if (reason.kind === "status") {
    const status = RELATIONSHIP_STATUS_TONES[reason.relationshipStatus];
    return { words, short: status.word, icon: status.icon };
  }
  return { words, short: `${reason.days} ${reason.days === 1 ? "day" : "days"}`, icon: "calendar" };
}
