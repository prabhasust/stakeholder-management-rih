# ADR-F033-06 — Session proposals in one table; AI through F-020's path behind one seam

**Status**: Proposed (architect and product owner decide at G3; DEC-F033-01, DEC-F033-02). **Source**: FR-022 to
FR-029; FS-KCS-01, FS-KCS-02; FS-AIG-03; Q2; manifest decision 1; constitution P3, P8.

## Context
A session needs proposals of four kinds kept until the participant decides each. Q2 says the AI is F-020's capture
path; F-020 is not merged and no proposal operation exists (**Observed**). Issues and state of play belong to F-022,
also not merged.

## Options considered
1. **Store proposals in `srih_aisuggestion`** — a per-field log of accepted, edited or rejected values; it has no
   "open" state, no kind and no source passage.
2. **A new table `srih_sessionproposal` (chosen)** with kind, values, source passage, status and the created record.
3. **F-033 adds its own AI operation to CON-11** — a second AI path (contrary to Q2 and P3).

## Decision
Option 2, with a seam `ProposalSource` (`services/bff/src/knowledge/proposal-source.ts`) that F-020's operation binds
to when merged; until then it answers `ai_unavailable` (FR-026). Accepting an issue or state-of-play proposal goes
through F-022's write doors when merged; until then `not_available_yet` (409). The FR-022, FR-023 and Story 6 sc. 18
tasks are held until F-020 merges.

## Consequences
- Sessions, documents, manual entry, spot-check and close work now; AI suggestions arrive with F-020 without a change
  here beyond the binding.
- E09 (AI review) and NFR-AI-11, NFR-AI-12 approvals apply when the binding is made.

## Reversal
Drop the table; sessions keep their counts.
