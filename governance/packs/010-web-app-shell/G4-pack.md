# G4 pack — 010-web-app-shell — task list, prepared by agent for human review

**Ready for review** — with one point a person must settle first (section 5, X1). This pack is not an approval. Tasks feedback 1 has been applied (section 4b). `/speckit.analyze` was re-run (2026-12-03): **Critical Issues Count: 0**, one HIGH finding open (X1). Full report: `governance/packs/010-web-app-shell/analysis-report.md` (same text as `specs/010-web-app-shell/analysis.md`).

## 1. What you are approving

Hash computed in this session with `shasum -a 256`; re-run `python3 governance/scripts/check_gate.py --hash` before approving.

| File | SHA-256 |
|---|---|
| `specs/010-web-app-shell/tasks.md` | `749a4ee4df08ff09f5e56f26034e6b91dda0799ed77e764af7ed16971ebf8f59` |

If `tasks.md` changes again, recompute it. No plan document was changed in this step (the plan changes that follow from the feedback are listed in `specs/010-web-app-shell/review/impact.md`). G3 should still be valid (Observed: `check_gate.py --feature 010 --gate G3` passed); the one expected stale case is `docs/architecture/architecture.md` once T098 runs (AGENTS.md).

## 2. Summary in five lines

1. 107 tasks in 12 phases (Observed: `grep -c` of task lines). Phase 1 setup, Phase 2 foundational, Phases 3 to 11 one per user story (US8, US2, US1, US3, US4, US5, US6, US7, US9), Phase 12 polish and closing tasks. Task numbers were not changed: T045 and T046 now sit after T061, and the new closing verification T107 sits after T092.
2. Every behaviour task is preceded by a task that writes a failing test that says what a caller sees. Seven tasks cannot be seen to fail first and are reported as P10 gaps, not as failing-then-passing: guard tests T036, T055, T093, T094 and after-the-code verifications T045, T046, T107.
3. The story order follows build dependencies: the answer key and seeds (US8) come first because FR-027 requires every shell test to sign in a seeded user. The MVP is US8 up to T041, then US2 and US1, proved by T045, T046 and T053 after T061.
4. No task writes a human-owned file. CI additions are written under `pipeline/proposed/` (T097). No new npm package is installed; the navigation catalogue is a shared module under `packages/` (T020).
5. Two stop points: T037 (F-008 must be merged and its cast must fit FR-026) and H2 (review record for the changed seed before any end-to-end test signs in a seeded user).

## 3. Trace coverage

- **Observed**: `python3 governance/scripts/check_traceability.py --feature 010 --stage tasks` → TRACEABILITY PASSED (no requirement without a task, no task without a trace ID, no ID outside the spec), re-run after the feedback edits.
- Covered: FR-001 to FR-031 and the NFR and baseline IDs the spec cites. Out of scope and carried elsewhere, shown in tasks.md "Coverage": FS-ROL-01 to FS-ROL-04 (F-015), FS-ACC-10 (F-008), SIM-DAT-09 (F-003). SC-001 to SC-008 map to tasks in the Coverage table and to test-strategy.md section 3.

## 4. Review results

- No independent E-review has run on the task list. Still needed before G4: E-review for tasks.
- Author self-check (`prompts/author-self-check.md`, "Tasks and analyze") was applied again after the feedback: tests first (exceptions reported as P10 gaps); every test task says what a caller observes; no task writes a human-owned file (the shared catalogue is under `packages/`); each task names ids, files and test; task numbers in Dependencies and Parallel sections match the list; one critical count (0), in one place.
- **Inferred, not Observed**: that each task's file path matches the repository layout. The setup script `.specify/scripts/bash/setup-tasks.sh` was not executable and could not be run, so the feature folder and template were taken by hand.

## 4a. Analysis result (`/speckit.analyze`, re-run 2026-12-03)

Critical Issues Count: 0

- **Observed**: `check_gate.py --feature 010 --gate G3` passed; `check_gate.py --baseline` passed; `check_traceability.py --stage tasks` passed. All 31 FRs and 8 SCs have tasks (100%).
- **HIGH, open**: **X1** H1 is not met (Observed at the first run: the generation log ends at GEN-003, pack 2.2.0; no F-008 approval folder). Implement will stop at T037. Decide whether to approve now and run Phases 1–2 only.
- **Resolved by the feedback**: I1, I2, I3, C1, U1, I4, U2, G1 (see section 4b).
- **LOW**: 8 wording and ordering points; spec rewording is deferred to its next change.

## 4b. How tasks feedback 1 was applied (`specs/010-web-app-shell/review/tasks-feedback-1.md`)

| # | Feedback | Where in tasks.md |
|---|---|---|
| 1 | Phase order, option a | T045 and T046 moved after T061. The hub-unavailable, 375 px and 320 px cases of T064 and the dark, contrast, 375 px and 320 px cases of T068 are in one closing task, T107, after T092. Dependencies and the Phase 4, 6, 7, 8 and 11 checkpoints claim only what they reach. T044 now also tests `RefusedPage`, so T050 has a failing test before it |
| 2 | Seed counts (U1) | T034 and T035 read counts from the seed and `data/synthetic/config/pack.json`, no literal. T037 stops for a G3 change request if F-008's cast conflicts with FR-026 |
| 3 | Guard tests (C1) | T036, T055, T093, T094 worded as guard tests and recorded as P10 gaps (T045, T046, T107 too, because they are written after the code). T104 claims failing-then-passing only for tasks seen to fail first |
| 4 | Rollback (I2) | T102 states rollback returns to F-008's seed (pack 2.3.0, F-008's generation), not GEN-004 on pack 2.2.0 |
| 5 | Escape on the notice (I4), decided | T083, T084, T085 (and T023, T024 for the panel sentence): Escape records no acceptance; only a "Read the notice to continue." panel that reopens the notice is shown; no hub content until accepted |
| 6 | Catalogue import (Q2), decided | Shared module `packages/navigation-catalogue/` (T020); the web app, the backend loader (T009) and the pack generator (T040) import it from there; T093 scans that nothing imports from `apps/web/src`. No new npm dependency |
| 7 | T075 hover; T031 cites T028 | Done |
| 8 | Q1 next unused generation id; Q3 H1 to H9 confirmed | T041 already uses the next unused id; Q1 and Q3 closed below |

Two points the feedback did not give, for the reviewer: (a) the action label "Read the notice" on the notice panel is a PROPOSAL (the sentence is from the feedback; tests assert one action that reopens the notice); (b) the notice-panel sentence and the new catalogue path are not yet in `data-model.md` or `plan.md`; they are listed in `review/impact.md` for the next plan change.

## 5. Assumptions and open questions

| ID | Point | Owner | Status |
|---|---|---|---|
| X1 | H1 is not met: F-008 is not merged. Approve G4 now and run Phases 1–2, or wait | Tech lead | Open |
| Q1 | Generation id of the F-010 seed | Tech lead | Decided: next unused id (T041) |
| Q2 | Where the catalogue lives | Tech lead | Decided: `packages/navigation-catalogue/` |
| Q3 | H1 to H9 are for people; none blocks a task before the one shown in tasks.md | Owners in tasks.md | Confirmed as listed |

## 6. Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `specs/010-web-app-shell/plan.md` | G3-approved | `5d9c0a90b723` |
| `specs/010-web-app-shell/data-model.md` | G3-approved | `f894eed7d926` |
| `specs/010-web-app-shell/tasks.md` | This pack | `749a4ee4df08` |
| `governance/approvals/010-web-app-shell/G3.yaml` | 2026-12-03 | `dfc590decfa8` |
| `governance/packs/010-web-app-shell/analysis-report.md` | Analyze re-run 2026-12-03 | this step |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
