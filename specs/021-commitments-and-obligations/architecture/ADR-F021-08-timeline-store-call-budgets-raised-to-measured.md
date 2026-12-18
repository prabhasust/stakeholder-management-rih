# ADR-F021-08: F-016's timeline store-call budgets set to the measured figures (person 10, organisation 11)

**Status**: Decision (product owner, 9 Dec 2026, about 22:35, "skip the read, raise to measured"). **Owner**: product owner.
**Date**: 2026-12-10. **Feature**: F-021 (changes F-016's budgets, which carry NFR-PERF-10).

## Context
- **Source:** F-016 `nfr-verification-plan.md`: a page of a person's timeline within 8 store calls, an organisation's
  within 14 (NFR-PERF-10). Checked by `tests/system/interaction-store-calls.test.ts` and
  `tests/system/interaction-organisation-timeline.test.ts`.
- **Observed (10 Dec 2026):** with F-021's commitments in the timeline, 16 and 33 calls.
- **Observed after CR-F021-12** (the interaction read skipped for commitment links): person **10**, organisation **11**.
  The remaining calls are the real reads: the commitment links, the commitments, their people, roles and organisations.

## Decision
1. The person budget becomes **10** and the organisation budget **11**, the measured figures. Nothing is added as headroom,
   so a later increase shows up as a failing test.
2. `getInteraction` (8) and `write` (6) are unchanged.
3. NFR-PERF-10 itself is unchanged; the 3-second load is measured in the WVR-PERF-01 end-to-end pass.

## Options considered
| Option | Pros | Cons |
|---|---|---|
| **A. Skip the read (CR-F021-12) and set budgets to measured (chosen)** | 16→10 and 33→11 calls; a person's page is honest | F-006's check for these links no longer covers draft interactions (CR-F021-12 says why that is safe) |
| B. Raise budgets only, to 16 and 33 | No access code change | A timeline pays 23 useless reads |
| C. Make the connector return the table of an artefact | Skip decided by the data, not the caller | Changes F-005's contract and mock; out of scope for a quick check |

## Consequences
- The organisation budget goes **down** (14 to 11): the organisation page now costs less than F-016 planned, because the
  commitment links are read once.
- Option C stays open as a follow-up if a second caller needs the skip.
