# Independent review: tasks gate

Blocking findings: 1

Pass: 2. Review prompt: `governance/prompts/reviews/E05-test-adequacy-review.prompt.md` (2.7.0). This pass checked each
pass-1 finding against `tasks.md` as it stands now (working tree: 40 tasks, hash `tasks.md` as on disk), the edits that
tasks feedback 1 (`review/tasks-feedback-1.md`) made to `spec.md`, `plan.md`, `data-model.md` and `test-strategy.md`,
and what those edits broke.
Checks run by the reviewer (**Observed**):
- `check_gate.py --baseline` → PASSED.
- `check_traceability.py --feature 014 --stage tasks` → PASSED (no requirement without a task, no task without a trace
  id, no unknown id).
- `check_gate.py --feature 014 --gate G3` → FAILED: G2 STALE (`spec.md`), G3 STALE (`plan.md`, `data-model.md`). This is
  the expected result of feedback item 1, which told the author to record DEC-F014-15 in those files. It is not a
  finding. **First item for the approver**: re-approve `spec.md` (G2) and `plan.md` and `data-model.md` (G3) with G4.
  The changed text is listed in `checklists/spec-changes.md` (SCH-24, SCH-25), plan "Decisions and waivers" DEC-F014-15
  and `data-model.md` §2 "Seed population". G4 was not run, as the review rules require.
- Hashes in the `tasks.md` "Sources used" table for `spec.md` (`1e71128b6969`), `plan.md` (`8d33847d4d4f`),
  `test-strategy.md` (`495fc7706354`), `data-model.md` (`9255715fe899`) and `threat-model.md` (`11f91938523a`) match the
  files on disk.
- Human-owned files: the only `governance/` file an F-014 commit touched outside the gate packs and the approval
  records is `governance/semantics/integration-catalogue.yaml` (commit `8d1e204`). That commit is a person's, on the base
  branch `chore/sdd-factory-setup`, so it was not made by this run. Not a finding.

## Blocking

- `tasks.md` T013 (`tests/system/register-pack-internal-people.test.ts`: "internal person records number exactly the
  identity-seed accounts"), T030 (TS-31: "each identity-seed account has exactly one internal person"), and the same
  words in `spec.md` Clarifications DEC-F014-15 (line 49), `data-model.md` §2 "Seed population", `test-strategy.md`
  TS-31 and TS-37. These texts contradict `spec.md` FR-023 and SC-007 (and `contracts/internal-people-sync.md` line 12),
  which give one internal person per **hub user account**, taken from F-009's membership record. The identity seed is
  not limited to hub users. `data/synthetic/seeds/sys-001.json` (pack 2.5.0) holds 70 user accounts: `accountKind`
  `hub_user_active` 43, `gov_sim_mailbox` 25, `disabled_leaver` 1 and `no_hub_group` 1 (**Observed**, counted). The fix
  for pass-1 finding 1 added an exact-count assertion, so the problem is now sharper. A sync built correctly to FR-023
  writes about 43 internal people, and T013's new assertion (70) fails. An implementer who instead makes the test pass
  would write 25 government simulated mailboxes as internal people of the client. That puts government stakeholders on
  the client's side, in the hub-wide internal scope that every user can read, and breaks FR-023, SC-007 and the
  internal/external split that DEC-F014-15 itself depends on. This is the same class of defect as pass-1 finding 1:
  as written, the test cannot pass with correct code. Because `tasks.md` may only be ticked during implement, the
  implementer cannot fix the wording.
  Fix: in T013, T030, TS-31, TS-37, `data-model.md` §2 and the DEC-F014-15 sentence in the spec Clarifications, replace
  "identity-seed account(s)" with "hub user account(s) in the identity seed (F-009's membership record)". Have T013 and
  T030 also assert that the `gov_sim_mailbox`, `no_hub_group` and `disabled_leaver` accounts get no internal person.
  For the leaver, the assertion should follow `data-model.md` §2 ("an account that leaves is not changed here", F-031):
  the answer key states whether the leaver is in the membership record at pick-up, and the test asserts that. This is
  a wording correction back to FR-023 and SC-007, not a new decision.

## Worth fixing

- `tasks.md` lines 356–363 ("Sources used"): `tasks.md` still has an uncommitted change in the working tree (the
  Sources table rows for `spec.md`, `plan.md`, `test-strategy.md`, `data-model.md` and `tasks-feedback-1.md`).
  `traceability.md` is now tracked. Commit `tasks.md` before approving so that the approved hash is in history (pass-1
  item, now partly fixed; the author says `prompts/apply-feedback.md` rule 4 forbids it from committing).
- `tasks.md` line 363: the hash for `review/tasks-feedback-1.md` is given as "see G4 pack" rather than a hash (A4 rule
  "Sources used"). Fix: give its first 12 characters.

## Earlier findings (pass 1)

| # | Finding | Status |
|---|---|---|
| B1 | T013 FR-029 population (40 cast vs 52) | **Fixed**: DEC-F014-15 recorded in spec Clarifications, FR-029, plan, data-model §2, TS-37; T013/T014/T031 reworded. The fix introduced the new blocking finding above (identity-seed accounts vs hub user accounts). |
| B2 | TS-40 scope and NFR-002 (dialogs, responsive, reading level) | **Fixed**: T015 and the TS-40 row cover the owner picker and owner flows, the tree and move dialog, the archive confirm and Confirm record dialogs in their open state, and a responsive pass at 1280/1024/375 px, which fall inside the FS 9.7 bands (≥1200, 768–1199, <768; `functional-spec.md` §9.7, checked). T022/T026/T029/T033 name their TS-40 parts. T038 records RC-F014-RL, and the agent never marks it passed. |
| W1 | T016 read doors 501 / TS-03, TS-05 | Fixed (T016; T019 and T026 "passes" lines) |
| W2 | US9 and the "all 19" TS-02 claim | Fixed (moved to T040; T015, T016 and Dependencies agree) |
| W3 | T025 move refusal and cross-scope move | Fixed |
| W4 | T020 no-owner responsible person | Fixed (TS-17, before and after a primary owner is assigned) |
| W5 | T004 fault modes on `getUserAccount` | Fixed |
| W6 | Request id per new CON-08 operation and changed CON-01 call | Fixed (T003 `record-store-f014-request-id.test.ts`, T004) |
| W7 | F-013 door-inventory "confirm unchanged" | Fixed (T015) |
| W8 | Commit `tasks.md` and `traceability.md` | Partly fixed (see Worth fixing) |
| W9 | SC-010 pipeline step | Fixed (T038 writes `pipeline/proposed/ci-f014-additions.yml` and a hand-off note; nothing under `.github/`) |

## Checked and found sound

- Task count is 40, with one CR per build task, and every new assertion sits inside an existing task.
- The DEC-F014-15 cast numbers are right: `data/synthetic/persons/cast-plan.json` has 40 `personKind: "government"` and
  12 `"evoenergy"` entries (**Observed**). T013's "external person records = 40" and "Local people count over the
  government population" can pass.
- The fixes changed no test into a weaker one. Refusal assertions were added, not removed (T025, T020). No task now
  writes a human-owned file. The reading-level check is left to a person at G5.
- The coverage table rows for FR-029, NFR-002 and SC-010 agree with the task bodies. The Dependencies and Parallel
  examples sections agree with the moved TS-02 claim.
- No assumed defaults are pending in `spec.md`, so there is no table of assumed defaults for the approver.
  DEC-F014-15 was decided by the coordinator agent for the product owner under the 5 Dec 2026 delegation. The approver
  confirms it by re-approving `spec.md` and `plan.md` (see the first item above).
