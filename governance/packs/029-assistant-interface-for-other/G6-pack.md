**Needs input**

# G6 pack — 029-assistant-interface-for-other — prepared by the converge agent (B09)

Outcome: **tasks_appended** — 3 tasks (T038 to T040) under Phase 13: Convergence.

## Gate check
The G4 check failed only on G3 STALE for plan documents the tasks tell the implementer to update (cost-model, quickstart, threat-model, interface contract: T002, T034, T035). That is expected; a person re-approves them. I carried on.

## Findings
| ID | Gap | Severity | Source | Evidence (**Observed**, simulated mode) | Task |
|---|---|---|---|---|---|
| C1 | partial | HIGH | T021, FR-001, SC-001 | `ask.test.ts`: 4 loop tests time out at 5,000 ms, also when the file runs alone | T038 |
| C2 | partial | HIGH | T022, FR-010 | `access.test.ts` T-AUTH-02 times out at 5,000 ms | T039 |
| C3 | partial | MEDIUM | T034, T035 | Work is present (R-29-05 and the eighth leaves-out item found) but the boxes are unticked; no passing full run this session | T040 |
| C4 | blocked | HIGH | T012, T014 | The started-system test fails: GEN-038 has no review record | none; person action |

## Met / partial / missing
Observed passing: contract tests, sc001-sweep (80 asks), bad-request, faults, read-only, log-entries, no-text-kept, withheld, class-and-name, and client-mock apart from the started-system step. The first run of the three feature test folders passed 243 of 252 tests (5 failed, 4 skipped). I found no constitution violation. The only extra work is the schema widenings already listed in `implementation-notes.md` (items 9 and 10).

## Mode of evidence
All evidence is from simulated mode (mocks). Evidence for access rules, AI behaviour and report security counts only from real services in sandbox mode (NFR-INT-11). A person must still run:
- the T-HAND checks in `sandbox-handoff.md`
- the Spectral lint and the gitleaks scan (`not run`)
- real timing, T-SPEED-01 (deferred under WVR-PERF-01)
- the browser smoke set and e2e (`not run`)

## Human actions
1. Write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-038.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R28.yaml` (human-owned).
2. Run `/speckit-implement` for T038 to T040, then converge again.
3. Re-approve the stale G3 plan documents at the code gate.
4. Run the `uat.md` scenarios; the business owner signs.

## Sources used
| Path | Version | Hash (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/tasks.md` | with Phase 13 | not computed |
| `specs/029-assistant-interface-for-other/implementation-notes.md` | current | not computed |
