# G4 pack — 034-administration — prepared by agent for human review

**Needs input.** Built from F15 2.0.0. The agent prepared this pack and does not approve it. The base branch is still to be merged (section 5).

## 1. What you are approving

| Path | SHA-256 (12) |
|---|---|
| `specs/034-administration/tasks.md` | `0635325dc9e9` |
| `specs/034-administration/traceability.md` | regenerated in this round |
| `specs/034-administration/analysis.md` (same text as `governance/packs/034-administration/analysis-report.md`) | see the file |

Unchanged since their approval (**Observed**: hashes equal G2/G3): `spec.md` `b3e4a85065f0`, `plan.md` `ceb6d5ddbe74`, `data-model.md` `b157d6b40dd6`, `threat-model.md` `4cbc24c98eb9`.

## 2. Summary in five lines

1. 40 tasks (the cap) in 12 phases. The six G3 conditions come first (T001–T006).
2. Tests follow WVR-E2E-01 each round, with the access, ring-fence and security tests in full.
3. Added from your feedback: a planted delay (T039), store-call budgets (T025, T030, T033) and the hidden-link case for the retired-role filter (T014, T015, T025).
4. All pass 1 "worth fixing" items are applied; one in a different way (section 5).
5. Analysis: **0 critical**, 3 high, 1 medium, 8 low.

## 3. Trace coverage

- **Observed:** `check_traceability.py --feature 034 --stage tasks` printed `TRACEABILITY PASSED`.
- **In part, as the approved plan states:** FR-003 and FR-005 (assessments and topics), FR-009 (`ai.enabled`), FR-024 (Use target at 100), SC-008 (speed quick check only), and US9 scenario 4 (no F-006 log entry).

## 4. Review results

Pass 1 independent review (`reviews/tasks-review.md`): 3 blocking.

| Finding | Where it is fixed |
|---|---|
| B1 test rules | `tasks.md` "Rules for every task", "Before T001", T040. **The merge itself is not done** |
| B2 speed checks | T039 (planted delay); T025, T030, T033 (budgets) |
| B3 hidden link | T014, T015, T025 |

| Analysis ID | Severity | Asked of you |
|---|---|---|
| I1 | HIGH | Accept: the admin area refuses, rather than opens read-only, when the access settings are unreadable |
| I2 | HIGH | Accept: US9 scenario 4 is met in part |
| M1 | HIGH | Have the base branch merged |
| U2 | MEDIUM | Say in the G4 note that G3 accepted the ADRs |

## 5. Assumptions and open questions

| Item | Owner | When |
|---|---|---|
| **Base merge.** The commit and merge were refused by the agent's permissions. Plan-stage files are staged. Steps in `review/impact.md` | Product owner or coordinator | Before implement |
| **Reviewer note 1** (`tasks.md`): no seeded administrator-with-business-role is added; T018 gives the role for one test run, because a seeded one would break F-010's coverage test | Product owner | G4 |
| **Reviewer note 2:** F-013 and out-of-scope ids stay named in T024 and T040 text, because the traceability check requires them | Product owner | G4 |
| ASSUMPTION (analysis V1): F-051's Home chart need not mark a retired organisation type | Product owner | G4 |
| WVR-PERF-01 record still reads "Needs input" | Product owner | By G5 |
| DEC-F034-07 retention of usage marks and results; R-34-01, R-34-02 | Compliance owner | Before any sandbox run |
| DEC-F034-14 AI spend cap; DEC-F034-15 AI controls screens | Product owner | Next replanning |

## 6. Changes since last approval

This is still the first G4. Since pass 1: `tasks.md`, `analysis.md`, `traceability.md`, `review/impact.md` and this pack.

## 7. Agent self-check

- Checks run (**Observed**): traceability passed; artifact hashes compared.
- Not run: any test suite (planning only, per the feedback); the G3 gate check (applying feedback is not a gated stage).
- No file under `governance/` other than this pack and `analysis-report.md` was edited.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Have the base merged, then approve G4. In the note, accept I1 and I2, confirm U2, and accept or reject Reviewer note 1.
