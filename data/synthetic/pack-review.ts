// Pack review and showcase blocking for FR-017 and FR-024.
import type { PackReviewRecord, WritingAuditRecord } from "./types";

/** Blocks showcase use while the pack is pending or rejected. */
export function isShowcaseBlocked(
  review: PackReviewRecord,
  writingAuditTrail: readonly WritingAuditRecord[] = [],
): boolean {
  if (review.status !== "approved") return true;
  if (review.outcome !== "approved") return true;
  if (!review.organisationNamesConfirmed || !review.storylineConfirmed) return true;
  return writingAuditTrail.some((record) => record.reviewStatus !== "approved");
}

/** Creates the initial Tier 1 review record. */
export function createPendingPackReview(): PackReviewRecord {
  return {
    tier: 1,
    status: "pending",
    reviewer: null,
    outcome: "pending",
    organisationNamesConfirmed: false,
    storylineConfirmed: false,
    tier1SourceFactsAccepted: [],
    tier1NameChangesAccepted: [],
    checkedDate: null,
  };
}
