// F-034 data-model section 4: the review and data-quality settings. Defaults are FS section 5.4; limits are Proposals (P-03).
import type { SettingDefinition } from "../kinds";

export const REVIEW_DEFINITIONS: SettingDefinition[] = [
  {
    key: "review.months.personAndOrganisation", name: "Review period: person and organisation",
    description: "How many months a person or organisation record may go without a review before it is shown as due.",
    kind: "months", unit: "months", limits: { min: 1, max: 24 }, fsDefault: 6, change: "here", ownedBy: "F-005",
  },
  {
    key: "review.months.position", name: "Review period: position",
    description: "How many months a position may go without a review before it is shown as due.",
    kind: "months", unit: "months", limits: { min: 1, max: 24 }, fsDefault: 3, change: "here", ownedBy: "F-005",
  },
  {
    key: "stale.days", name: "Stale relationship threshold",
    description: "How many days without an interaction before a relationship is shown as stale.",
    kind: "days", unit: "days", limits: { min: 1, max: 365 }, fsDefault: 60, change: "here", ownedBy: "F-005",
  },
  {
    // Shown as days before the due date. F-021 stores it as offsets from the due date (A-T015-01); kinds.ts converts.
    key: "commitment.reminders", name: "Commitment reminders (days before the due date)",
    description: "The days before a commitment's due date on which its owner is reminded. Reminders then repeat weekly while it is overdue.",
    kind: "list", unit: "days before the due date", limits: { minItems: 1, maxItems: 5, itemKind: "days", itemMin: 0, itemMax: 90 },
    fsDefault: [7, 1, 0], change: "here", ownedBy: "F-005",
  },
];
