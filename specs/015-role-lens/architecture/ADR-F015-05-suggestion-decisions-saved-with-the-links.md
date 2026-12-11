# ADR-F015-05 — Suggestion decisions are saved by F-016's save, in the same change set as the links

**Status**: Built in simulated mode at the implement stage (11 Dec 2026); was Proposed at plan stage. Approval stays with its approvers at G5. **Source**: FR-011, FR-013, FR-014, Story 5 sc. 2 to 5, 8, 9; research R-12.

## Context
No link may exist for a suggestion until a person confirms or changes it; the link and the outcome must be saved
together or not at all; "AI confirmed" may be recorded only for a shown suggestion confirmed unchanged; this feature
builds no second role form and no new route that creates a link (FR-013).

## Decision
- `updateInteraction` (draft only) accepts `LinkInput.suggestion` and `InteractionChange.rejectedSuggestions`
  (CR-F015-01 part C). The door re-reads the shown suggestions of the stored draft, refuses an undecided one with F-016's
  form sentence (`suggestion_not_decided`) and an unknown or not-shown id with one body naming nothing
  (`suggestion_not_shown`).
- The number of suggestions **shown** is capped, `max(0, floor((39 - K - K0) / 2))` (at most 19), so one save that
  decides all of them, with the draft's `K` links and up to 20 topic writes, fits the 60-write change set (research
  R-12). Partial saves are not allowed.
- A retry whose earlier send may have applied answers `outcome_unknown`, never "not shown".
- The door derives each new link's `roleSource` (`ai-confirmed` when the row's role equals the suggested role, else
  `user`); the body never carries it.
- The link writes and the suggestion updates (`action`, `user`, `time`) go into F-016's one change set (`applyLogged`),
  all or none; a failed save leaves the entry pending and makes no link.

## Options considered
1. **Extend F-016's save (chosen)**: one save, one change set, one place that creates links.
2. A separate "accept suggestion" door: a second route that creates links (FR-013 forbids) and two writes that can
   half-succeed.
3. Let the browser send the role source: a caller could claim "AI confirmed" (FR-014 forbids).

## Consequences
F-016's save reads the AI settings and the suggestions on each draft save (one settings read, one suggestion list read).
A confirmed interaction's save does not read them.
