**Needs input**

# G6 pack — 029-assistant-interface-for-other — prepared by the converge agent (B09), round 2

Outcome: **tasks_appended** — 2 tasks (T041, T042) under Phase 14: Convergence.

## Gate check
The G4 check failed only on G3 STALE for five plan documents: `cost-model.md`, `quickstart.md`, `threat-model.md` and the interface contract (T002, T034, T035 told the implementer to update them), and `plan.md`. `plan.md` was not changed by an implement task. The sdd driver's renumber step (commit c2070364) changed one cell, architecture §35 to §38 in the P4 row. I carried on; a person re-approves all five at the code gate and should know about the `plan.md` one.

## Findings
| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | partial | HIGH | T034, FR-026, NFR-002 | The full `npm test` run left 30 failing files, and their names were not kept. Nobody has classified them as F-029's or not. | T041 |
| C2 | partial | MEDIUM | T035, GTE-ARCH-03 | The governance diff check ran against an old base (`7be428f9`). It now lists other features' packs and stops, so it proves nothing. One F-029 path remains for a person to rule on (the G1 stop note). | T042 |

Round 1's findings (T038, T039, T040) are done. The GEN-038 review record exists (GEN-038 and GEN-039 records are under `governance/approvals/004-sign-in-with-entra/`).

## Met / partial / missing
- **Met (Observed, simulated):** this session I ran `npx vitest run tests/integration/assistant-interface tests/contract/assistant-interface tests/unit/assistant-interface`. 21 files and 252 tests passed. Per `implementation-notes.md` (not re-run by me), build, lint, type-check, residency and graph-scopes passed in T040.
- **Partial:** T034 and T035, see C1 and C2.
- **Missing, none** against FR-001 to FR-029 in the F-029 test folders.
- **Extra, none found.**
- Open design points that need a person and are not tasks: the throttled-call refusal row (D-03, notes item 4), `askingAssistant` added to F-008's `DETAIL_KEYS` (T006), the real-verifier "no `oid`" case (item 13), the `GEN-009-R28` review record (item 25), and the circular import in `apps/web/src/shared/feed` (item 23, not F-029's).

## Mode of evidence
All evidence is from simulated mode (mocks) and is early warning only. Evidence for access rules, AI behaviour, report security and Microsoft platform limits counts only from real services in sandbox mode (NFR-INT-11). A person must still run:
- the T-HAND checks in `sandbox-handoff.md`
- the Spectral lint and the gitleaks scan (`not run`, not installed here)
- real timing, T-SPEED-01 (deferred under WVR-PERF-01)
- the browser smoke set and e2e (`not run` last round)
- the `uat.md` scenarios

## Human actions
1. Run `/speckit-implement` for T041 and T042, then converge again.
2. Rule on the open design points above and on the G1 stop note path (T042).
3. Re-approve the stale G3 plan documents, including the `plan.md` renumber, at the code gate.
4. Run the `uat.md` scenarios; the business owner signs.

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/tasks.md` | with Phase 14 | not computed |
| `specs/029-assistant-interface-for-other/implementation-notes.md` | current | not computed |
| `governance/approvals/029-assistant-interface-for-other/G3.yaml` | 2026-12-21 | not computed |
