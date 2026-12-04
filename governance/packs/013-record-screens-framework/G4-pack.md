Ready for review

# G4 pack — F-013 Record Screens Framework — prepared by agent for human review (revision 2)

Approver: tech lead (held by the product owner under WVR-001). Revision 2 applies `review/tasks-feedback-1.md` and
adds the analysis report (`analysis.md`), which the feedback asked for under option 2 of the analyze stop note.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/013-record-screens-framework/tasks.md` | `11a0e81de9e4c634ffe50f4e9e96b3e043a04e3157c213e814ecc9d81999eb06` |
| `specs/013-record-screens-framework/analysis.md` | `510862a6b3d64cdc4adf1245fd51a31f3e953d624ade0a7b2009b7ad6b53873d` |

The G3 record told the tasks stage to apply G3 decisions 1 to 11 to the plan documents first. They are applied, so
these approvals are stale until you re-approve them with this gate (**Observed**: `check_gate.py` reports G3 STALE
for the six files marked ✱, and G2 STALE for `spec.md`):

| File | SHA-256 (12) | Change (G3 item, or revision 2) |
|---|---|---|
| ✱ `plan.md` | `9b1632e95216` | Decisions table: DECs accepted at G3; DEC-F013-07 open for G4; CR-F013-02 added; OI-F013-01 owner architect, due G5 (7); OI-F013-03 closed; OI-F013-04 cursor key (11). F-006 and F-011 dependency rows; requirement map for FR-004, FR-025, FR-031. **Rev 2:** "Commands (exact)" names the security scan commands and adds the T001 unit test to the contract check (W8) |
| ✱ `data-model.md` | `faf05b27d1ea` | §3 hosted cursor key (11); §4 problem types via CR-F013-02 (3, 5); §9 `sortedBy` (9) |
| ✱ `research.md` | `9ca0a591b2c1` | R-09 hosted key (11); R-10 G3 decision (3, 5) |
| ✱ `contracts/record-door-conventions.md` | `40440ee1ef3a` | Scope-change door in the check (1); RDC-07 (3); `outcome_unknown` by type (5) |
| ✱ `contracts/records-bff.openapi.yaml` | `22f5bc113ee5` | `Unavailable` names `identity_unavailable` (3) |
| ✱ `contracts/framework-answer-key.schema.json` | `0fd46b74fa65` | `sortedBy` per user (9) |
| `spec.md` (G2 STALE) | `46d06b2158a4` | Clarifications Q2 bullet: "scenarios 2 to 11" (4); `checklists/spec-changes.md` SCH-19. Unchanged in rev 2 |
| `test-strategy.md` | `d2ac9ac3e1d0` | TS-04 (2), TS-09 (8), TS-11 (9), TS-21 (10), TS-22 (1), TS-23 (3); new TS-38 (5), TS-39 (2). **Rev 2:** TS-17 (passes at T031), TS-23 (bad data, duplicate, input limits, flood), TS-24 (P-04 logs), TS-25 (mock down and bad data; pencil edit) |
| `architecture/ADR-F013-01-one-system-definition.md` | `5846c27caaeb` | Consequences: the eight tests move onto the helper (2) |
| `architecture/CR-F013-02-access-bff-door-kind-and-problem-types.md` (new) | `88a784a5268c` | Part A door kind (1); part B two problem types (3, 5) |
| `governance/packs/013-record-screens-framework/G3-pack.md` | `ec335a5f344d` | §4 reports G2 STALE (6); §5 OI rows (7, 11) |

## 2. Summary in five lines

- 37 tasks in 10 phases, within the 40-task cap: contract check and CR-F013-02 → CR-F013-01 → pack (US8) → start
  path (US1) → read doors (US6) → components (US7) → list (US2, MVP) → record page (US3) → form (US4) → closing.
- The three blocking findings are fixed: no build task claims a test that cannot pass yet (T026 to T031 split);
  T030 saves with the records mock down and returning bad data; T017 tests every T-16 input limit and the flood.
- `outcome_unknown` now has a failing test first (T001), and T002 updates the skipped F-006 test that asserted the
  old type.
- Every other review item (W3 to W10) is a test assertion or a task-text fix, and each is applied. None was left
  for the code gate.
- Analysis: 0 Critical, 0 High open, 1 Low open (I3). Traceability PASSED (**Observed**).

## 3. Trace coverage

Every FR-001 to FR-044, SC-001 to SC-011 and every baseline ID the spec cites has a task; see "Coverage" in
`tasks.md` and the coverage summary in `analysis.md`. Out of scope, carried only by the hand-off task T036: FR-029,
FS-INT-04, SYN-TIM-01 (F-016), FS-ROL-01 (F-015), FS-RPT-06 (F-027), FS-MIG-06 (F-033), NFR-PERF-01, NFR-PERF-09
(F-036), FS-ACC-10 (F-008). Missing: none.

## 4. Review results

| Check | Result |
|---|---|
| `check_gate.py --feature 013 --gate G3` (revision 2) | FAILED: G3 STALE for the six ✱ files; G2 STALE for `spec.md` (**Observed**). Expected; feedback option 2 lets analyze run on them and this gate re-approves them |
| `check_traceability.py --feature 013 --stage tasks` (revision 2) | PASSED (**Observed**) |
| `/speckit.analyze` | Run (revision 2). Report: `specs/013-record-screens-framework/analysis.md`, the one place the critical count is kept |
| Independent review `reviews/tasks-review.md` pass 1 | 3 blocking and 10 worth fixing; all applied in revision 2 (see §6) |
| build, test, lint, type check, scan | not run (tasks stage; no code changed) |

## 5. Assumptions and open questions

| ID | Item | Owner | By |
|---|---|---|---|
| A-T1 | **Assumption.** CR numbering: G3 item 1 calls the door-kind change "CR-F013-01", but that id already names the F-005 change. The door-kind change is held as CR-F013-02 part A, beside the two problem types (part B): same F-006 file, same owner. Confirm, or name the id you want | product owner (F-006 owner) | G4 |
| A-T2 | **Assumption.** In CR-F013-02 part B, `problem.ts` sends `outcome_unknown` with its own type, so F-006's scope-change door replies with the new type. **Corrected evidence:** one existing test asserts the old type, `tests/integration/access-scope-change.test.ts:282-292` (`type: "urn:srih:problem:unavailable"`), inside a `describe.skip` that predates F-013 (**Observed**). T001 now tests the new type first; T002 changes that one expected value, leaves the skip, and records both in `implementation-notes.md` | product owner (F-006 owner) | G4 |
| DEC-F013-07 | Move tile, card, role chip, AI label and source link to a follow-up feature. **Recommendation: reject.** All of them fit in T020 and T021 within the cap | product owner | G4 |
| OI-F013-01 | Confirm Dataverse `$orderby` and search `selectColumns` against the vendor's documentation | architect (F-005 owner) | G5 |
| OI-F013-02 | If `sys-001.json` changes on regeneration, a person records a directory review; T008 stops for it | synthetic-data owner | before T009 / G5 |
| OI-F013-04 | Hosted cursor key shared by every instance | architect | before the first sandbox run (F-011) |
| GAP-F013-01 | Form proved through the test-only door; F-014 repeats Story 4 scenarios 2 to 11 | product owner | carried to F-014 |
| I3 (analysis, Low) | `threat-model.md` test column: T-16 cites TS-22 and TS-23 (TS-23 now holds the limits); P-04 cites TS-19 only (TS-24 now also covers it). Not edited: the security lead's document. T033 maps each threat to its test | security lead | G5 |
| Review advisory (from plan review, not decided at G3) | A threat-model element for the background service. T032 adds it to the architecture document; `threat-model.md` is unchanged | security lead | G4 or G5 |
| G2.yaml worktree edits (review note, not a finding) | `G2.yaml` has uncommitted edits: hash update, role spelling, notes cut to one line. Confirm that dropping the original notes was intended (they remain at HEAD) | product owner | G4 |

## 6. Changes since last approval (revision 1 → revision 2)

| Feedback item | Change |
|---|---|
| Analyze (W1) | Ran on the current files under option 2; `analysis.md` written |
| 1 Order | T027: list part of T025 and T026 pass. T029: T028 passes except the TS-17 door call; record-page parts of T025 and T026 pass. T031: the TS-17 door call passes. Dependencies and Coverage rows match |
| 2 T030 | Records mock down and bad data: the save-context `unavailable` message, input kept, record unchanged in the mock, no "Saved" |
| 3 T017 | `record-door-limits.test.ts`: `pageSize` 101, 31 fields, 6 filters, body over 4,000 characters, cursor past 10,000 → 400 naming the field with no store call; flood → 429 with `Retry-After` |
| 4 W2 | T001 asserts type `outcome_unknown` first; T002 updates the skipped test's expected type and notes the skip; A-T2 corrected (§5) |
| 5 W3 | T016: returned fields equal the fields asked for. T024: list request fields equal the columns shown |
| 6 W4 to W10 | W4 cap (T016, T017); W5 record page and form assertions (T028, T030); W6 bad data and duplicate on record and search (T017); W7 `provingWriteDoor` owned by T031 with the helper path; W8 exact scan commands (T033, T037, plan); W9 `package.json` in T019; W10 no masked or opinion value in logs (T017). Nothing left for `implementation-notes.md` |
| Self-check and analysis | Edge cases added: page 2 after a record is archived or moved (T016); session time-out on save (T030); long name in the header (T028); helper frees its ports (T010); page size from the setting (T016); source-link navigation (T020). `test-strategy.md` TS-17, TS-23 to TS-25 aligned |

## 7. Agent self-check

- Role B06 (applying feedback) and B07 (analysis). A1, A4 and A6 were followed. Ran the "Tasks and analyze" items of
  `prompts/author-self-check.md`: every behaviour has a failing test before its build task; test tasks assert what
  a caller observes; no task writes a human-owned file; each task names its IDs, files and test; commands use
  `--feature 013`; task numbers in "Dependencies" and "Parallel examples" match; one critical count, in
  `analysis.md`.
- Analysis report location: the analyze skill names `governance/packs/<feature>/analysis-report.md`; the feedback
  and `prompts/apply-feedback.md` name `analysis.md` in the feature folder. It is written once, in the feature
  folder, so the critical count is in one place.
- Files changed outside `specs/013-…`: only this pack. No human-owned file was changed. All work ran in the
  foreground with no subagent, as the feedback requires.
- Stop events: none (the STALE results are expected under option 2). Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

Approve G4, re-approving the six ✱ plan documents, `spec.md`, and `test-strategy.md`, if you accept A-T1 and A-T2,
decide DEC-F013-07 and confirm the G2.yaml edits.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/013-record-screens-framework/G3.yaml` | 2026-12-04 | `5d9deef15a2c` |
| `specs/013-record-screens-framework/review/tasks-feedback-1.md` | 2026-12-04 | `d7250178b210` |
| `specs/013-record-screens-framework/reviews/tasks-review.md` | pass 1 | `c5f6babbcf87` |
| `specs/013-record-screens-framework/reviews/plan-review.md` | pass 1 | `cf0921b14369` |
| `governance/templates/F15-gate-pack-template.md` | 2.0.0 | `81efab523a1d` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
