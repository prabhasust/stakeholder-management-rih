# G6 pack: F-045 Policy and consultation watch

**Needs input.** Converge appended Phase 11 (T114 to T118) to `tasks.md`. Five gaps remain, and each waits on a person. All checks below were run by me this session unless marked otherwise.

## Gate check
`check_gate.py --feature 045 --gate G4`: G3 STALE for `plan.md` only. T112 told the implementer to update it, so this is expected. A person re-approves at the code gate. The G5 PRs were not confirmed merged (the feature is still on branch `sdd/F-045`); a person must confirm this.

## Classification (Observed unless noted)
| Area | Result |
|---|---|
| 110 of 113 tasks ticked | Met in simulation: list, item, suggestions, links, receipts, job, source rule, probe, showcase, a11y, speed, pictures (per `implementation-notes.md`; not all re-run now) |
| NFR-001 / FR-006 store budgets | **Partial.** `store-budgets.test.ts` 5 failed (list 14 vs 10, accept 32 vs 13, link 23 vs 6, 50 rows 21 vs 11, item 18 vs 9). T114 |
| FR-016 contract conventions | **Contradicts.** `record-door-conventions` sc_010: 14 findings. T115 |
| FR-009 F-034 settings contract | **Contradicts.** `admin-live-replies` fr_009: 45 differences. T116 |
| FR-020 `--changed` run | **Partial.** Not completed on an idle machine. T117 |
| Spectral lint, secret scan | **Missing, not run.** A person's (H4). T118, T113 |
| `policy-watch-contract-files` (T-CTR-01) | Met: passed this session |
| Full `npm test`, full e2e | not run (coordinator ruling 6) |
| Extra | None found beyond the `policy-watch` area enum added to F-006's contract and the 19→20 navigation row change in F-010 schemas, both already listed for re-approval |

## Evidence mode
All evidence is simulated (mocks). Access rules, ring-fencing, CON-16 receipt reads, real source format and Dataverse enforcement count only from sandbox (NFR-INT-11); a person must run these. See `sandbox-handoff.md` and `uat.md` (UAT-02, UAT-04, UAT-05).

## Next
`/speckit-implement` on T114 to T118 after the rulings: budgets (product owner), contract fixes (spec/contract owner), Spectral findings (H4).

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/045-policy-and-consultation-watch/tasks.md | branch, with Phase 11 | not computed |
| specs/045-policy-and-consultation-watch/implementation-notes.md | branch | not computed |
