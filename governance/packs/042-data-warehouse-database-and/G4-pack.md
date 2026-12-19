# G4 pack — 042-data-warehouse-database-and — prepared by agent for human review

**Blocked** — the analysis found 4 Critical issues. Under the analyze skill, any Critical finding blocks G4. Recommendation: **reject**, and send the work back to plan (G3 change), then tasks.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/042-data-warehouse-database-and/tasks.md` (38 tasks, not yet committed) | `73c235fddcdf` |
| `specs/042-data-warehouse-database-and/plan.md` (G3, unchanged) | `b7f7ad35a989` |
| `specs/042-data-warehouse-database-and/spec.md` (unchanged) | `676f9f6fcbe9` |
| `specs/042-data-warehouse-database-and/analysis.md` (this analysis; copy in `analysis-report.md`) | — |

## 2. Summary in five lines

1. The tasks cover every FR and SC by content. FR-007a has work in T023/T024 but no ID tag.
2. The constitution in this checkout is **1.6.0**. Its P10 answer-key rule applies from G4. The tasks do not meet it (D1, D2).
3. The plan is stale against the merged base. Routing ids R12–R14 and ports 3448–3450 are already used by other features (C1, I2). The base pack is 2.31.0, not 2.10.0 (I3).
4. The tasks move the pack bump to the end, against plan decision DEC-F042-01 ("early") (I1).
5. The contract lint has still not run (G1).

## 3. Trace coverage

- Covered: FR-001 to FR-030, FR-007b, SC-001 to SC-014. NFR and SIM IDs are as listed in `tasks.md` "Coverage".
- Missing ID tag: **FR-007a** (U1).
- Not built here, with their reasons in T038: NFR-INT-02, NFR-INT-11, NFR-INT-12, SIM-CON-09, SIM-MCK-02, SYN-SEED-06, SYN-EXT-05, NFR-AI-11, NFR-AI-12.

## 4. Review results (Critical and High)

| ID | Severity | Finding |
|---|---|---|
| D1 | CRITICAL | No answer-key test counts its cases and fails on zero (constitution 1.6.0 P10). The plan's Constitution Check was made against 1.4.0. |
| D2 | CRITICAL | T-EXP-02, T-RP-09 and T-DCF-01 use made-up or run-time records instead of answer-key items (P10 1.6.0). |
| C1 | CRITICAL | T008 adds routing rules R12–R14, but those ids already exist on the base (SYS-013, SYS-023, SYS-020). This would define the ids twice (P3) or overwrite merged routing. |
| I1 | CRITICAL | T035 places the pack bump last, which contradicts plan DEC-F042-01. |
| I2 | HIGH | Ports 3448/3449/3450 are already used by the SaaS, Reports and consultation-portal mocks, so T001 would stop. |
| I3 | HIGH | The pack recorded as "Observed 2.10.0" is actually 2.31.0 on the base. |
| U1 | HIGH | FR-007a is not tagged in any task. |
| G1 | HIGH | Spectral contract lint not run (P5). |

There are 4 Medium and Low findings; see `analysis-report.md`. No E-review was run at this stage.

## 5. Assumptions and open questions

- OI-02 (vendor test system, product owner), OI-03 (identity with no user present, architect) and OI-04 (decision-3 shortfall, product owner) remain open as in the plan. None blocks G4.
- Question for the product owner: should the run-time records of T-EXP-02 and T-RP-09 be generated into the answer key, or do you rule that these are not "tests that check seeded records" (D2)?
- Question for the tech lead: should the pack bump stay early, as the plan says, or move late, as the tasks propose (I1)? If late, the plan must change.

## 6. Changes since last approval

First submission at G4.

## 7. Agent self-check

- Read-only for spec, plan and tasks. The only files written are `S/analysis.md` (required by `prompts/analyze-report.md`), this pack and `analysis-report.md`.
- G3 gate check passed (**Observed**). No `before_analyze` or `after_analyze` hooks in `.specify/extensions.yml`.
- Base facts in findings C1, I2 and I3 are **Observed** in this checkout: `seed-routing.json`, `mocks/*/server.ts`, `pack.json`.
- `check_traceability.py --stage tasks` was **not run**: the session's permissions refused it.
- Stop events: none. Injection suspects: none.

## 8. Recommendation (agent's, not a decision)

**Reject G4.** Return to plan (G3 change) for C1, I2, I3, I1 and the 1.6.0 Constitution Check, then to tasks for D1, D2 and U1. Have a person run the Spectral lint (G1).
