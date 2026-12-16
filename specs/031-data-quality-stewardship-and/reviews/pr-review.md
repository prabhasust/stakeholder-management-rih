# Independent review: pr gate

Pass: 2

Blocking findings: 4

Gate check: not run by me in this pass (the shell refused `check_gate.py`). I rely on the implementer's notes, which say G3 is STALE for `plan.md`, `threat-model.md`, `contracts/data-quality-bff.openapi.yaml`, `contracts/digest-notice-job.md` and `contracts/internal-person-status.md`, and G4 is STALE for `tasks.md` (ticks only). That is expected. The person re-approves them at this gate, together with the other features' files changed under the approved CRs (F-005 contract and seed schema, F-006 key schema, F-034 contract and schema) and the T140 list (`tests/system/door-inventory.test.ts`, `activity-no-digest.test.ts`, `role-lens-coverage.test.ts`, `tests/unit/shell/navigation-catalogue.test.ts`).

Evidence: **Observed** unless marked. I ran the commands named below in this session.

## Earlier findings (pass 1)
| Pass 1 finding | State |
|---|---|
| 103 tasks open, nine doors answer 501, no data quality code | **Fixed.** 121 of 143 tasks are ticked. `services/bff/src/data-quality/` has 11 modules and `apps/web/src/features/data-quality/` has the page, list, steward dialog and recertify button. `BUILT_DATA_QUALITY_DOORS` lists all nine operations. |
| `startSystem()` fails: no GEN-034 review record | **Fixed.** The GEN-034 and GEN-009-R24 records exist. `tests/system/data-quality-door-inventory.test.ts` and `tests/integration/data-quality-pack.test.ts` pass (2 of 4 files passed in my run). |
| `npm run generate` / `validate` fail on the pins | **Fixed** per the notes (generate, validate and reconcile pass; I did not re-run them). |
| FR-016, FR-020, FR-022, SC-008, SC-009, NFR-001 notice, DEC-F031-01 | **Not fixed.** See blocking item 2. |
| No clean baseline | **Partly fixed.** `npm run type-check` and `npm run lint` passed in my run. Build, the security scan and the full `npm test` have not run clean. See item 4. |

## Blocking
- Other features' tests fail on this branch (**Observed**, 9 failures). `tests/unit/capture-pack.test.ts` (1, line 293: the earlier-row comparison lists `PACK-PER-*` and `PACK-ORG-*` ids as changed), `tests/integration/activity-pack.test.ts` (2), `tests/system/relationship-priority.test.ts` (2: `fr_009`, `fr_020`), `tests/system/relationship-settings.test.ts` (1: `fr_010`), `tests/unit/assistant-seed.test.ts` (1: a question cites more than the 167 `sourceReferences` the F-019 schema allows), `tests/unit/framework-pack-items.test.ts` (2: `fr_041` pack version and `syn_seed_01`, "no earlier answer-key position changes"). The notes record the priority and pack failures as unexplained and not compared with `main`. The F-031 seed rows (`PACK-DQ-*`, changed `srih_nextreviewdate` and `modifiedon` on earlier organisations, extra people in the priority list) are the likely cause, and the earlier features' guards say earlier rows must not change. Approving would break FR-032-type "earlier features unchanged" guarantees of F-015, F-019, F-025 and F-026. The run has also edited other features' guards (`f031-earlier-rows.ts`, `capture-pack.test.ts`, `activity-pack.test.ts`, `role-lens-pack.test.ts`, `framework-pack-items.test.ts`) to tolerate F-031 and still fails. Fix: run the six files on `main`; if they pass there, place the F-031 rows so earlier positions, dates and counts do not move (or get a person's decision and a CR for each changed earlier row, as CR-F031-02 did for the steward column); raise the F-019 cap only by a CR.
- `specs/031-data-quality-stewardship-and/implementation-notes.md` ("Not built by decision DEC-F031-01 option A", "Final state"), `tasks.md` T086, T088, T089, T092 to T102, T132, T133: FR-016, FR-020, FR-022, SC-008, SC-009 and the notice part of NFR-001 are not built (13 tasks open). Nothing is sent to anyone, and the weekly notice job does not exist. The notes call this "decision DEC-F031-01 option A", but the notes also say the owner has not decided it. A person must decide before approval: either the scope is cut by a recorded change request and the spec, pack and release notes say the notices are out, or the tasks are built. Do not approve with the choice implied by the implementer.
- `specs/031-data-quality-stewardship-and/implementation-notes.md` ("Apply-feedback round", T115): `npm run test:perf:data-quality` on a quiet machine gives a 95th percentile of 4918 ms for the summary, 6232 ms for the list and 2878 ms for the digest, against the 3000 ms budget of NFR-002 / NFR-PERF (TS-43). T115 is unticked. This is a requirement missed, not a documentation gap. Fix: find why the door takes 1.3 to 3.7 s for one call (it is the door, not the page) and bring it under budget, or have a person accept a changed budget through a CR.
- No clean checks run for the final tree. The notes state that build, scan, the smoke browser set and the full `npm test` were not re-run after the last edit. Much of the work is not committed: 81 untracked files (the whole `apps/web/src/features/data-quality/` and the BFF code) and about 47 modified files. Seven tracked files in `test-results/` show as deleted. T138 (baseline) is open. Fix: in the G5 round, commit by task, then run build, lint, type check, the security scan, `npx vitest run --changed <base>`, the F-031 browser specs and the smoke set from WVR-E2E-01, and the single full `npm test` once. Record the result, with the failures above fixed or shown to fail on `main`.

## Worth fixing
- T137: restore the deleted `test-results/*` files and remove the untracked `test-results/data-quality-*` files; check `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` do not belong in the commit. The permission layer refused the restore, so a person runs it.
- T139: `listDataQualityItems` lists people, organisations, issues and positions and sits on the F-015 pending list in `tests/system/role-lens-coverage.test.ts`. The F-015 owner must give it the lens or confirm the exclusion.
- T142: the notes say `2.30.0` remains in `data/synthetic/directory/generation-log.json` and in test helpers. A person confirms the pins.
- `tests/unit/access-confirm-grant.test.ts`, `data/synthetic/access-answer-key.ts` and `role-rights.ts`: the data steward may now `approve` a verified record for `recertify` (CR-F031-03, approved at G4). The tests were extended, not weakened, but a security reviewer should read this diff.
- The "How to read this change" section in the notes is long and its item numbers jump (1 to 8, then 10). The pull request needs a short note that matches the final diff (RD-29).
- Fail-first was not shown for T007 and T008 (notes, pass 1). RS-39 is covered by refusal tests on a lone `confirmedOn` or `lastRecertifiedOn`. The approver should know.
- `tests/unit/settings-catalogue-data-quality.test.ts` passed in my run (the pass 1 timeout did not recur). It is load sensitive.

## Checked and found sound
- Nine doors are built and listed in `BUILT_DATA_QUALITY_DOORS`; the door inventory system test passes.
- `npm run type-check` exit clean and `npm run lint` clean (token-use 0 findings) in this session.
- `tests/integration/data-quality-pack.test.ts` passes, and the pack carries only the three F-031 answer-key files as changes under `data/synthetic/`.
- I found no secret, region change, Graph scope or connector set to live. No change to `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/baseline/**`. The two review records are human-written under `governance/approvals/` (not by the implementer, per the notes).
- The notes label every stop honestly (Blocked or Needs input) and do not claim passes that did not happen.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-39 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Rule id | RS-39, RS-38 held | T010 |

Verdict: Not ready, 4 blocking. The build is far along (about 85% ticked, the nine doors and the page exist), but earlier features' tests fail, the notice scope is undecided, the speed budget is missed, and the final tree has no clean check run.
