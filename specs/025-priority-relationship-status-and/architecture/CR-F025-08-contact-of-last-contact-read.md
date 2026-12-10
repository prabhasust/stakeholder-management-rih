# CR-F025-08 — F-014 `contactOf`: read the linked interactions first (the coordinator's "CR-F025-04")

**Status**: Proposed, for the code gate (G5). **Owning feature**: F-014 (merged; owner: product owner). Internal change; **no
public interface change** (no contract, no response field, no setting). **Needed by**: NFR-001, NFR-PERF-02, SC-007 (T090).
Decision: PR feedback 1, item 1, option (b). The pr feedback called this CR-F025-04; that number was already used (Home reason
words), so this record is CR-F025-08. Source: `review/pr-feedback-1.md` item 1.

## Why

`contactOf` (`services/bff/src/register/register-facts.ts`) read each person's links, then the interactions the links point at.
F-006 checks every link it returns against the interaction behind it (is it another user's draft?). With nothing known about the
interactions, it reads each one by itself, one store call per link artefact. **Observed** (log limit lifted for the count):
`listNeedsAttention` made 232 store calls against its budget of 62, and the register list of 25 cards made 209.

## Change

`contactOf` now first reads the interactions the people are linked to (`linkedPersonIn`, 30 people a read, `status` and
`responsiblePerson`), tells F-006 who owns each draft (`rememberDraftOwners`, as F-016 does), then reads the links. A link to an
interaction that read did not return, or to another kind of record, is asked for by id as before. The answer is the same:
contact is a link date on a confirmed interaction the user may open.

## Store calls, Observed (records mock, holder, Local pack)

| Door | Before | After | Budget |
|---|---|---|---|
| `listNeedsAttention` (pageSize 5; the full list reads the same) | 232 | 39 | 62 (unchanged) |
| `listStakeholders`, pageSize 25, holder | 209 | 32 | F-014's own; F-025 adds at most 3 for a holder |

Tests: `tests/unit/register-contact-reads.test.ts` (read order, 30 at a time, unchanged answer), `tests/system/relationship-budgets.test.ts`
(9 passed), `tests/unit/register-card-batching.test.ts` (stub reader gains `listAll` and `request`).

The 3-second quick loads are recorded, not a gate (WVR-PERF-01): see `implementation-notes.md`.
