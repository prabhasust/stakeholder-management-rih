# Specification Analysis Report

**Feature:** F-011 Azure Hosting as Code (`011-azure-hosting-as-code`)
**Stage:** analyze, pass 2 (after tasks gate feedback 1), 2026-12-01
**Read-only result:** `spec.md` and `plan.md` were not modified. `tasks.md` was edited in place to apply `review/tasks-feedback-1.md`.
**Hashes checked (Observed, `shasum -a 256`):** `tasks.md` `166b462f8a13`, `spec.md` `9847645c67e2`, `plan.md` `8aff682d212a`. `data-model.md`, `test-strategy.md` and `contracts/commands.md` are unchanged since pass 1 (`a02a6b88ef1d`, `39d73923039b`, `f3b2230153a5`).
**Gate check:** G3 passed in pass 1 (WVR-001 noted); `plan.md` and `spec.md` have not changed since.

## Findings

Every finding of pass 1 is resolved in `tasks.md`. None is open.

| ID | Severity | Status | Where it is resolved |
|---|---|---|---|
| C1 | CRITICAL | Resolved | T010 now names the full ADR-004 subset (every keyword, including `properties`, `items`, `oneOf`, `$ref` to local `$defs`, `minLength`, `maxLength`, `maxProperties`, `propertyNames`, `additionalProperties` as a schema). T006 has a case for each. |
| H1 | HIGH | Resolved | T010 skips region fields; T020 says the region rule alone gives `region-not-australian` and `region-missing`; T013 asserts exactly one reason per bad region field. |
| M1 | MEDIUM | Resolved | [P] removed from T068, T072 and T073. "Parallel examples" lists the tasks that write `implementation-notes.md` as never parallel. |
| M2 | MEDIUM | Resolved | T005 adds `SharedAccessSignature=` and `Pwd=` (research R-10). |
| M3 | MEDIUM | Resolved by decision | Product owner: no new rule. T065, T067 and "Notes for the implementer" state that only the deployment preview (S-01) catches a registry size that cannot take a private route. |
| M4 | MEDIUM | Resolved | T067 says S-01 confirms the tag exemption list. T077 lists certificate-expiry alerting for the deployment feature. |
| M5 | MEDIUM | Resolved by decision | Product owner: ADR-001 to ADR-006 were accepted at G3. T070 records them as Accepted, citing `review/tasks-feedback-1.md`. |
| L1 | LOW | Resolved | "Notes for the implementer" records the split of `hosting-parameters.test.ts`. |
| L2 | LOW | Resolved | T063 is a guard test that passes from the start; the notes say so. |
| L3 | LOW | Resolved | T006 adds `retentionDays` 29 and 731 (refused), 30 and 730 (accepted), and a *client* profile with no retention. |
| L4 | LOW | Resolved | The "How to read this change" note is told to mention `docs/adr/`, `docs/runbook-f011.md` and `docs/release-notes/f-011.md`. |
| L5 | LOW | Carried | `spec.md` status line and the SC-005 to SC-006 paragraph are a person's or the approval tooling's to update (FUP-03, CHK037). Not a task defect. |

Critical Issues Count: 0

## Coverage Summary

All 35 requirements (27 FR, 8 SC) keep at least one task and one test task, as in pass 1; no task was added or removed (79 tasks). The Coverage table in `tasks.md` is unchanged and still holds.

| Requirement Key | Has Task? | Notes |
|---|---|---|
| FR-001 to FR-027 | Yes | FR-004 now matches ADR-004; FR-006 has one reason per region field; FR-007 tests every R-10 shape; FR-016 tests the 30 to 730 day range |
| SC-001 to SC-008 | Yes | Covered |

**Requirements without a task:** none.

## Constitution Alignment Issues

None. P10 (test first) is met for every behaviour change; T063 is a labelled guard test. P5 (contracts first) is met and T010 now matches the approved contract keywords. P15 (approved technology): ADR-001 to ADR-006 are accepted (product owner, feedback 1).

## Unmapped Tasks

None.

## Metrics

- Total Requirements: 35 (27 FR, 8 SC)
- Total Tasks: 79
- Coverage %: 100% (35 of 35)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

Approve G4 after review. Implementation may start once G4 is approved.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | G3-approved | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/tasks.md` | Draft for G4, after feedback 1 | `166b462f8a13` |
| `specs/011-azure-hosting-as-code/data-model.md` | G3-approved | `a02a6b88ef1d` |
| `specs/011-azure-hosting-as-code/test-strategy.md` | G3 plan | `39d73923039b` |
| `specs/011-azure-hosting-as-code/review/tasks-feedback-1.md` | Reviewer feedback | Not hashed |
| `specs/011-azure-hosting-as-code/reviews/tasks-review.md` | Independent review, pass 1 | Not hashed |
| `specs/011-azure-hosting-as-code/architecture/ADR-004-schema-subset-validator.md` | Accepted at G3 | Not hashed |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
