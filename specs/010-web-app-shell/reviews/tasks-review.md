# Independent review: tasks gate

Pass: 2
Blocking findings: 0

Reviewed the edited `tasks.md` (hash `749a4ee4df08`, matches `analysis.md` and the G4 pack, Observed) and `analysis.md` against pass 1, `tasks-feedback-1.md`, E05 and `prompts/author-self-check.md`. `check_gate.py --gate G3 --feature 010` passed (Observed; waiver WVR-001 noted). `check_traceability.py --feature 010 --stage tasks` passed (Observed).

## Earlier findings
- Blocking: phase order (T045/T046, T064, T068) — **fixed.** T045 and T046 now sit after T061 (L146–147). The hub-unavailable, 375/320 px and dark/contrast cases moved to T107 (L233), after T092. T064 and T068 cover only Phase 5 page kinds at 1280 and 1000 px in the light theme. Dependencies (L348–L355) and the Phase 4, 6, 7, 8 and 11 checkpoints claim only what each phase reaches. T107's dependencies (T076, T080, T090) all precede it.
- U1 (literal counts 70/45) — **fixed.** T034 and T035 read counts from the seed and `pack.json`. T037 stops for a G3 change request if F-008's cast conflicts with FR-026.
- C1 (guard tests) — **fixed.** T036, T055, T093, T094 are worded as guard tests. T045, T046 and T107 are worded as after-the-code verifications. T104 lists all seven as P10 gaps and claims failing-then-passing only for tasks seen to fail first.
- I2 (rollback) — **fixed.** T102 states that rollback returns to F-008's seed and that G3 carry-in 2 supersedes plan.md.
- I4 (Escape on the notice) — **fixed.** T083, T084 and T085 agree: Escape records nothing, only the "Read the notice to continue." panel shows, and the panel is tested and built. T023 and T024 cover the sentence.
- U2 (catalogue import) — **fixed.** `packages/navigation-catalogue/` is used by T009, T018, T020, T040 and T058. T093 scans that nothing imports from `apps/web/src`. The stop points list T009 and T040.
- G1 (hover), T031 (cites T028) — **fixed.**

## Blocking
None. The fixes introduced no new blocking defect.

## Worth fixing
- `tasks.md` T083–T085 (L214–L216), T045, T053, T064, T068 (and the other e2e specs): once T085 hides all hub content until the notice is accepted, every earlier end-to-end test that signs in on a fresh browser context sees the notice panel and not the shell. No task says how those tests get past it, such as setting `srih.privacyNoticeSeen=yes` in `tests/e2e/global-setup.ts` or `e2e-seed.ts` (T042) and unsetting it only for T084. Without this, T085 turns earlier green tests red. Fix: add that line to T042 or T085 and say that only T084 starts without the mark. An implementer can resolve this inside T085, so it is not blocking.
- `analysis.md` X1 stays open, correctly: F-008 is not merged (the generation log is at GEN-003, pack 2.2.0). Phases 1–2 can run, and T037 is the stop. The approver decides whether to approve G4 now.

## Checked and found sound
- Coverage: every FR, SC and cited NFR has a build task and a test task. Out-of-scope IDs name the owning feature. Traceability passes.
- Tests first: every behaviour task has a preceding failing-test task. Test tasks name an observable outcome. The tasks that cannot fail first are declared as P10 gaps.
- Access rules have both grant and refusal: T012, T014, T046 (refusal); T045, T088 (grant). Refusal text is identical for existing and missing records (T021, T046).
- No task writes a human-owned file. CI goes to `pipeline/proposed/` (T097). T106 limits `tasks.md` changes to ticking boxes.
- Synthetic data only. No fixture has `mode: live` (T004). No connector or mock is added, so E05 check 5 is n/a. Sandbox-only runs are named (H6, H9, T097).
- Unhappy paths are tested: backend down, 401/403, 429 with `Retry-After`, a throwing page, hostile token values, a hostile display name, a hostile `page=` value.
- The analysis counts are consistent: 107 tasks, 0 critical, X1 open.

## Assumed defaults for the approver
Nothing in `tasks.md` is marked `(assumed - pending review)`. Q1 (next unused generation id), Q2 (catalogue under `packages/`) and Q3 (H1–H9) were decided in feedback 1 and are recorded in the G4 pack.
