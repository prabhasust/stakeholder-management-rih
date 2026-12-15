# CR-F021-05 — Home (F-051): a registry for parts of the hero summary line

**Status**: Proposed (G3); decision DEC-F021-06 (product owner). **Owning feature**: F-051 (merged).

## Why
FR-031 asks for the hero line's commitment count ("2 commitments due this week"). Home has no hero line and no count
registry (**Observed**):
- `HomeBoard.tsx:18` draws only `HomeStats`, with stakeholder and organisation counts (`HomeCounts.tsx:32-39`).
- F-051 `families-ui.md:84` says "No summary line in this build (A-06)".

The card registry (`apps/web/src/shared/records/home-card-registry.ts:46`) takes card items, not a sentence.

## Change
- **Registry**: `home-summary-registry.ts` beside `home-card-registry.ts`, with
  `registerHomeSummaryPart({id, load: () => Promise<string | null>})`. `load` calls the feature's own door as the
  signed-in user.
- **Drawing**: `HomeBoard.tsx` draws one hero line from the parts that returned text, joined in plain English.
  - A part that returns null, is refused, or fails adds nothing.
  - With no part, no line is drawn and no space is kept.
- **F-021's part**: registered from `useMyCommitmentsSummary()` when Home's cards are drawn, as F-023's
  `useOpenRisksCard()` is (`HomeBoard.tsx:15`). It calls `getMyCommitmentsSummary` and returns
  "<n> commitment(s) due this week" when `dueThisWeek` > 0, otherwise null (Story 7 sc. 1).
- **F-051's documents**: its data model and `families-ui.md` say the same.

## Tests
TS-29: the count and the line for each seeded user, from the answer key; no line at 0; no line when the door fails.
TS-38: F-051's Home tests.

## Rollback
Revert with F-021. Home has no hero line again.
