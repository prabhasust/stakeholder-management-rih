# Independent review: pr gate

Pass: 3

Blocking findings: 3

First item (expected, not a finding): the gate check reports G3 STALE for `plan.md`, `threat-model.md`, `contracts/data-quality-bff.openapi.yaml`, `contracts/digest-notice-job.md` and `contracts/internal-person-status.md`, and G4 STALE for `tasks.md`. **Observed** (`check_gate.py --gate G4`). All are covered by the approved tasks (T005, T006, T021) and the tick-only rule; `tasks.md` shows only box ticks in the diff. A person re-approves them at this gate, together with the other features' files changed under the approved CRs (F-005, F-006, F-034 contracts and schemas; `access-reads.ts`, `register-facts.ts`, `stakeholder-cards.ts`).

I relied on the earlier gates' records (G0 to G4 pass apart from the STALE items above). Evidence is **Observed** unless marked. I did not run build, lint, type check or the full suite in this pass; I rely on the implementer's notes for those (**Inferred**).

## Earlier findings (pass 2)
| Pass 2 finding | State |
|---|---|
| 1. Other features' tests fail | **Not fixed.** I re-ran capture-pack, activity-pack, framework-pack-items, relationship-settings and relationship-priority with a 60 s timeout: 5 files fail, 6 tests (see blocking 1). `assistant-seed` is fixed (notes; the 167 cap is untouched). Guard edits were mostly undone, with a named-id list kept as ruled. |
| 2. Notice scope undecided | **Fixed.** Recorded as owner decision DEC-F031-01 option A (pr-feedback-3 ruling 2). `implementation-notes.md` item 2 and `docs/release-notes/f-031.md` carry the "not met ... OI-F031-DEC01" wording. The G5 pack must carry it too. Not a finding now. |
| 3. Door speed (T115) | **Partly fixed, not met.** See blocking 2. |
| 4. No clean checks, uncommitted work | **Partly fixed.** Build, lint, type check reported passing; `--changed`, browser specs, smoke set not run. Work still uncommitted. See blocking 3. |

## Blocking
- Earlier features' guards are still red (**Observed**, 6 failing tests in 5 files): `tests/integration/activity-pack.test.ts` ("every earlier row of the records seed is unchanged", "earlier features' answer keys are unchanged"), `tests/unit/capture-pack.test.ts` (earlier ids differ), `tests/unit/framework-pack-items.test.ts` (`syn_seed_01` "no earlier answer-key position changes"), `tests/system/relationship-priority.test.ts` (`fr_009`) and `tests/system/relationship-settings.test.ts` (`fr_010`). Notes ("Round after pr-feedback-3", item 1) say F-031 must change earlier rows (steward column, `srih_nextreviewdate`, `modifiedon`, `srih_verified`, person status, new relationship assignments and links) because FR-025's exact counts need them, and that this needs DEC-F031-PACK-01. Ruling 1 allows leaving a test red only when a row truly must change and it is listed for the owner. The list is in the notes, but approving now would break the "earlier features unchanged" guarantees of F-015, F-025 and F-026 with no recorded decision. Also, "which of these also fail on the base" was **not run**, so the notes cannot show they are F-031's doing or not. Fix: the owner decides DEC-F031-PACK-01 (accept the earlier-row changes with a change request per affected guard, or relax FR-025's counts so F-031 uses only its own rows) before approval; and run the five files on the base to record which fail there too.
- NFR-002 / NFR-PERF-02 (T115) is not met on a shipped path. `implementation-notes.md` ("New finding for T115", fourth implement run): the S&E lead's `getDataQualitySummary?view=all` took 11.5 s cold, 5.0 s warm, 44 store calls (budget 40 in `nfr-verification-plan.md`), and the browser spec `tests/e2e/data-quality-page.spec.ts` had 6 of 9 failures, two of them because the lead's page stays on "Loading" past 5 s. The pr-feedback-3 round only measured the steward's view (2.5 s cold, 27 calls) and says T115 stays open; it does not mention the lead's view, so that finding is unanswered. The budget test measures only the steward, so it passes while the lead's view is over budget (a test that would not fail if the requirement were missed). WVR-PERF-01 waives load runs, not a single 11.5 s call. Fix: read fewer rows for the lead's stale count or cache within a request, bring one cold call under 3000 ms, extend `data-quality-budgets.test.ts` to the lead's `view=all`, re-run the F-031 browser spec; or the owner accepts a budget change through a CR.
- Final tree is not checked or committed. Notes ("Checks this round", item 4): `npx vitest run --changed` did not finish; the F-031 browser specs, the smoke set and the security scan were **not run**; commits by task were not made (staged and modified files remain in the tree: `git status` shows 25 changed files, including the `PACK-DQ` pack, the lens door and the three `services/bff/src` speed edits). Ruling 4 asked for these. Fix: commit by task (`T139 [FR-025]`, `T143 [FR-027]`, `T115 [NFR-002]`), leave `test-results/` out (two tracked files there still show modified), run `npx vitest run --changed <base>`, the F-031 browser specs one file at a time and the WVR-E2E-01 smoke set, and record the results. If the job truly cannot commit or run these, a person or the coordinator does it before G5.

## Worth fixing
- T139 (`listDataQualityItems` lens): the notes say the test was written after the code, and the lens keeping people and organisations unfiltered is an ASSUMPTION (the owner's ruling text was not in the implementer's inputs). The approver should confirm it matches F-015 FR-004.
- `tests/unit/access-confirm-grant.test.ts`, `data/synthetic/access-answer-key.ts`, `role-rights.ts`: the data steward may `approve` a verified record for `recertify` (CR-F031-03). A security reviewer reads this diff at merge.
- Fail-first was not shown for T007, T008, T043 to T047, T061, T139 (notes, honest). RS-39 is covered by refusal tests on a lone `confirmedOn` or `lastRecertifiedOn`.
- T142: `2.30.0` pins remain in `generation-log.json` (history) and test helpers, each justified in notes item 7. A person confirms.
- T138: no clean full-suite baseline exists (the base run timed out twice). The cloud gate suite is the planned evidence.
- Many load-sensitive 5 s tests (e.g. `fr_009`, `fr_010` took 54 s here). Do not read a timeout as an assertion failure; the owner should read the red list above after the base comparison.
- `implementation-notes.md` has one short "How to read this change" section as ruled, but its step 2 says earlier rows are changed, and step 3 lists the speed work as done while T115 is open. It needs to match the final diff in the PR note (RD-29).

## Checked and found sound
- Nine doors built and listed; the DEC-F031-01 option A scope cut is recorded and consistent across notes and release notes. No notice code exists, as decided.
- `tasks.md` diff is ticks only (one line added in the diff header context, no rewritten tasks). 21 tasks open: 17 notice tasks (owner decision), T115, T137, T138, T142, T143.
- `assistant-seed` fix keeps the F-019 cap of 167 and drops F-031's own meetings from the six-week question instead.
- Guard edits to other features now use a named list of 146 `PACK-DQ-` ids (`tests/support/f031-pack-items.ts`), compared with the pack in `data-quality-pack.test.ts`, matching F-020 and F-033 practice; `f031-earlier-rows.ts` is deleted.
- Store-call reduction is real in the steward's summary (61 to 27 calls) and does not change a reply shape; the defaults of the three shared files are unchanged.
- No secret, region change, Graph scope or connector set to live found. No change to `AGENTS.md`, `CLAUDE.md`, `.github/**` or `governance/baseline/**` by this run.

## Assumed defaults for the approver
| Item | Default | Note |
|---|---|---|
| Digest "7 days" | 7 Canberra calendar days | T014 |
| Door body limit | 2,000 characters | T021 |
| RS-39 judged on the write | `confirmedOn` only with status confirmed | T007 to T011 |
| Review state from the stored date only | no dependence on `review.months.*` | T061 |
| Lens keeps role-linked issues and positions, leaves people and organisations | F-015 FR-004 reading | T139 |

Verdict: Not ready, 3 blocking. The notice scope is now a recorded owner decision and the build is mostly in place, but earlier features' guards are red pending DEC-F031-PACK-01, the lead's summary view misses its speed budget, and the final tree is uncommitted with the browser, smoke and `--changed` checks not run.
