Blocked

`/speckit-analyze` found 1 critical finding (C1). A critical finding blocks G4. See section 4.

# G4 pack — F-032 Notifications — prepared by agent for human review

Approver: tech lead (held by the product owner under WVR-001; DLG-001 applies as at G3).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/032-notifications/tasks.md` | `b3c1e893aa797b752b194da8b64d1794d73ff41d85e05451a20b02b95f2975e1` |
| `specs/032-notifications/spec.md` (unchanged since G2) | `38f05b030ac210d0319c340486f4e4061838419721ac9cbfea39ff800209a1ad` |
| `specs/032-notifications/plan.md` (unchanged since G3) | `b673427f9ea6fa9d2279d28d1c95b2cf07f7322e4a8c7b778b531afe292b9f80` |

Hashes from `check_gate.py --hash` (**Observed**). If `tasks.md` is edited after this pack, re-hash it.

## 2. Summary

- 121 tasks in 13 phases: Setup (T001–T004), Foundational (T005–T028), then one phase per story, then Polish (T109–T121).
- Build order follows dependencies, not priority: Teams mock and seed (US8), answer key (US9), connector and send job (US7), modes (US10), list and choices (US6), then US2, US3, US4, US1, and the cross-cutting access pack (US5).
- Every test task precedes the task that implements it and says what a caller observes. Test ids are those of `test-strategy.md`.
- T-CTR-00 is the first task. The Spectral lint stays a person's job.
- No task writes a human-owned file. Catalogue listings and register entries are in "Hand-offs to a person" in `tasks.md`.

## 3. Trace coverage

**Observed**: `python3 governance/scripts/check_traceability.py --feature 032 --stage tasks` printed TRACEABILITY PASSED: requirements without tasks none, tasks without trace IDs none, IDs in tasks not in spec none. Out-of-scope baseline ids are recorded by T117.

## 4. Review results

`/speckit-analyze` ran on 2026-12-18. Full report: `specs/032-notifications/analysis.md`; a copy is in `governance/packs/032-notifications/analysis-report.md` (SHA-256 `ea3742f5da6a`). Result: **Critical Issues Count: 1**, plus 4 HIGH, 4 MEDIUM and 3 LOW. Coverage: 52/52 requirements have at least one task.

| ID | Severity | Summary |
|---|---|---|
| C1 | CRITICAL | T074 leaves out the plan's P21 picture state "capture summary shown". It also does not say the pictures come from the started system or name the light theme (plan.md:134, constitution P21). |
| I1 | HIGH | T055 and T056 must pass in Phase 5 (T064), but they need the doors from T080 (Phase 7) and the raise paths from Phases 8–11. |
| U1 | HIGH | OI-F032-SVC-OUTBOX is still open (**Observed** in the catalogue), so the job is refused at start. Tests that need the job running are not marked expected-blocked. |
| G1 | HIGH | G3 condition not met: plan.md:476 should read "six operations on five paths". The plan is unchanged and no task makes the edit. |
| I2, E1, I3, D1 | MEDIUM | Consulted users are blocked by the catalogue. CR-F032-03 follow-ups are missing (F-021 TS-15/TS-16, CON-08 `readReminderConsulted`). "Canberra" is hard-coded where spec A-02 says a time zone setting. The probe door ids are added twice (T044, T106). |
| F1, L1–L3 | LOW | BRU-008/BRU-012 used instead of BRU-08/BRU-12. T111 and T112 are both `[P]` but write the same file. A few tasks are mis-tagged. A few paths are left to find during implementation. |

Checks of the tasks stage: `author-self-check.md` tasks list applied.

## 5. Assumptions and open questions

- Phase order departs from priority order for dependency reasons (owner: tech lead; confirm at G4).
- T097 (consulted users) is expected-blocked until OI-F032-CONSULTED is closed. T035 (plants) stays red until US5 wiring. Owner: catalogue owner for the first.
- T084 and T114 leave exact paths to be found during implementation (DSAR procedure and notice; F-017 tests). They are recorded in `implementation-notes.md`.
- The job is refused at start until OI-F032-SVC-OUTBOX is listed in the catalogue (security lead, before G4 per the plan).
- Pack version target 2.32.0 is re-read at T002 (DEC-F032-13).

## 6. Changes since last approval

New: `tasks.md`. Spec and plan are unchanged. Tasks that later update plan documents (F-023 event contract, F-021 reminder contract, `nfr-verification-plan.md` results) will make G3 show STALE; AGENTS.md says to note and carry on.

## 7. Agent self-check

Followed A1, A4, A6. G3 check passed (**Observed**). Hook `speckit.govgates.trace` run (**Observed**). No stop events. INJECTION-SUSPECT: none. No build, lint, type-check or test command was run: this stage writes a task list only.

## 8. Recommendation

Agent's recommendation, not a decision: **reject G4 for now**. Revise `tasks.md` to fix C1 and I1, and preferably the MEDIUM and LOW items, then re-run `/speckit-analyze`. Separately, a person should close OI-F032-SVC-OUTBOX (U1) and make the plan.md:476 edit that G3 required (G1).

Waiting for human decision on G4.
