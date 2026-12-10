# ADR-F025-03 — The priority order is worked out per request from the current weights; the score is never shown or stored

**Status**: Proposed (G3). **Owner**: architect; compliance owner consulted (D12). **Source**: FR-009 to FR-012; Q3,
Q5; FS-PRI-02 acceptance; spec A-03; research R-04, R-11.

## Context
FS-PRI-02 asks for a priority score from the four scores with configurable weights, and its acceptance says a change
of weights changes the ranked list. F-005 holds a read-only `priorityScore` column "calculated by F-025". Q3 (accepted
at G2) says no screen shows a score, grade or tier; the design reference §2 asks for the privacy and automated-decision
assessment before any numeric score of a person is proposed.

## Decision
- `priority-order.ts` orders by the integer weighted sum `Σ weight × score` of the latest assessment, with the weights
  read in that request; ties by display name, then id. Ordering by the weighted sum equals ordering by the weighted
  average of FR-009, because the divisor is the same for every stakeholder in a request; no rounding occurs.
- No door returns the score; the list returns a `position`.
- `priorityScore` is never written and never read by F-025. The 6 placeholder rows keep their stored 3 (FR-025: the
  placeholders are not changed). It stays a column no view uses.
- Missing or unreadable weights: fail closed (`settingsReady: false`), no order made up.

## Consequences
- A weight change applies at the next read, with no release and no bulk write.
- `priorityScore` is a dead column; whether to remove it is a later schema decision for the F-005 owner (OI-F025-08).

## Alternatives
- Keep the stored score current: stale after each weight change, or a bulk rewrite by the hub administrator of rows
  they may not open.
- A Dataverse calculated column: cannot read the setting row; schema change.
