# Independent review: pr gate

Pass: 1

Blocking findings: 5

Gate check (G4 chain, run with `--gate G4`): G3 is STALE for `plan.md`, `threat-model.md`, `contracts/data-quality-bff.openapi.yaml`, `contracts/digest-notice-job.md` and `contracts/internal-person-status.md`; G4 is STALE for `tasks.md`. The stale G3 files are the ones tasks T005, T006 and T021 told the implementer to update, and `implementation-notes.md` lists them under "Plan documents updated". This is expected. The person re-approves G3 and G4 at this gate. Also re-approve the other features' files changed under the approved CRs: F-005 contract and seed schema, F-006 key schema, F-034 contract and schema.

Evidence: **Observed** unless marked otherwise. I read `implementation-notes.md` and `tasks.md`, counted the tasks, listed the changed files and ran three test files.

## Blocking
- `specs/031-data-quality-stewardship-and/tasks.md`: 40 of 143 tasks are ticked and 103 are open. There is no `services/bff/src/data-quality/` and no screen under `apps/web/src/features/data-quality/`. That folder holds only the generated `data-quality-types.ts`. `services/bff/src/api/data-quality-doors.ts` answers 501 for all 9 operations. The data quality page, the digest page, recertify, steward naming, the stale list and the settings read are therefore not built. Approving would sign off a feature whose user-facing requirements (FR-001 to FR-015, FR-018, and the Data quality and digest stories) do not exist. Fix: finish the open tasks, or have a person decide to ship a smaller scope. The gate pack and the spec must then say so.
- `tests/system/data-quality-door-inventory.test.ts`: it fails before its first test. `startSystem()` throws "The seed GEN-034 has no review record yet" (`mocks/shared/seed-review-check.ts`). I ran it: 1 file failed, 5 tests skipped. The 101 tasks proved by a system test (T034 onward) therefore have no passing evidence. Fix: a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml`, after the pack is regenerated so that the hash in the generation log matches the record. Then re-run the system tests.
- `data/synthetic/**` and `implementation-notes.md` ("Stopped: T030 and T033", "Fix-failures round"): `npm run generate` and `npm run validate` fail with `directory-changes-answer-key-invalid`. Three F-009 and F-006 schemas still pin `packVersion` const 2.30.0, while `pack.json` is 2.31.0. The roughly 70 changed files under `data/synthetic/` on disk come from a scratch run, not from `npm run generate`. The notes say so, and the notes say the pack tests that rebuild and compare fail. The generated pack is unverified, and `reconcile` has not run on a real generate. The F-009 change-record counts (14 against 17, with `CHG-DQ` against `CHG-SIM` ids) are also unresolved. Fix: a person decides the pin and count change, writes the `GEN-009-R24` review record, runs `npm run generate`, `validate` and `reconcile`, and the committed data comes from that run.
- Pack and spec requirements the notes record as not met: FR-016, FR-020, FR-022, SC-008, SC-009 and the notice part of NFR-001 (T123). FR-009's mover rule and SC-005 are partial. DEC-F031-01 is open, and the owner has not decided it. Approving at G5 would leave undecided something a person must decide. Fix: record the decision before approval, or reduce the scope explicitly through a change request.
- No clean baseline: the checks the AGENTS.md rule requires (build, test, lint, type check, security scan) have no passing run on this branch. T002 is not ticked. `npm test` stopped at the time limit, and the verification round (`.sdd-verify/verify.log`) failed on the pack and system suites. The notes record `type-check` with 2 errors outside this feature, which a later commit seems to have fixed (`3c8af098`). I did not re-run a full suite, so this is **Inferred**. Fix: after the items above, run build, lint, type check, the security scan and the WVR-E2E-01 test set once in the G5 round.

## Worth fixing
- T137 is open: 15 generated `*-types.ts` files from other features changed by one enum value, and `tsconfig.json` gained `"jsx": "react-jsx"`. Neither change is needed by F-031. Restore them, or approve keeping them.
- `test-results/interaction-store-calls.json` is a modified tracked test output. Check whether it belongs in the commit.
- Fail-first was not shown for T007 and T008. The notes say so, and the tests passed on their first run. RS-39 is checked by tests that a lone `confirmedOn` or `lastRecertifiedOn` is refused. That check is acceptable, but the approver should know about it.
- `tests/system/role-lens-coverage.test.ts`: `listDataQualityItems` sits on the F-015 pending list. The F-015 owner has to give it the lens or confirm the exclusion. Its markers `not-a-list` on `getDataQualitySummary` and similar doors rest on the implementer's own reading.
- `tests/unit/access-confirm-grant.test.ts` changes the F-014 rule so the data steward may approve a verified record. The same is true of F-006's independent key. CR-F031-03 approved this, and the extension limits it to `recertify` with every other role still refused. A security reviewer should still read this diff. The tests were extended, not weakened.
- The PR has no "How to read this change" note yet. The notes file has a section of that name, but it is out of date: items 1 to 14 are out of order and it omits the later T024 to T033 data work.
- `tests/unit/settings-catalogue-data-quality.test.ts`: one F-034 test, `us2_hidden_link`, times out at 5 s. The notes call it machine speed. That is **Inferred** and was not checked on the base branch.

## Checked and found sound
- No secrets, no region change, no Graph scope and no connector set to live in the files I read. The notes say that no service credential is used (ADR-F031-07). I did not scan the whole diff for real data (**Inferred** from the synthetic-data rules).
- Protected files: I found no change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/baseline/**` or `governance/approvals/**`. The implementer recorded the GEN-034 record as a human action and did not write it. It also declined to swap in the old seed to get round the check.
- `tests/integration/data-quality-pack.test.ts` and `data-quality-answer-key.test.ts`: both pass (28 tests, with 5 skipped in the system file). They assert specific counts and rules. But they read files written by the scratch run, so they prove the layout code, not the committed `npm run generate` output.
- The stops are honest. The notes label every stop as Blocked or Needs input and do not claim passes that did not happen. The ticks I sampled match the tests named.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-39 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Rule id | RS-39, RS-38 held | T010 |

Verdict: Not ready, 5 blocking. The feature is about 28% ticked, and its system evidence cannot run until a person writes the review records and fixes the pins.
