# Independent review: pr gate

Pass: 4

Blocking findings: 0

Scope and method. I read the round-3 change (staged: `mocks/record-store/store.ts`, new `tests/integration/records-canberra-day.test.ts`, `implementation-notes.md`, `review/pr-feedback-3.md`) against the Pass 3 review and pr-feedback-3. **Observed:** the diffs and `canberraDateOf`. **Inferred:** every test result; this review environment refused to run vitest and depcruise, so the figures are the implementer's. G3 and G4 staleness are as in Pass 3 (contract, `tasks.md` ticks); a person re-approves them. I touched no file except this review.

## Earlier findings: status
| Pass 3 finding | Status |
|---|---|
| `register-list-and-pages.spec.ts` red 3 of 7 | **Fixed (by evidence).** The coordinator ran it 7 of 7 on the base and on `sdd/F-021` (26 s, 29 s); the cloud failure was machine speed. Recorded in the notes. `contactOf`'s per-row reads are a follow-up under WVR-PERF-01. |
| Due-state a day off (UTC day vs Canberra day) | **Fixed.** `daysFromPackAnchor` now uses `canberraDateOf(simulationNow)` (`store.ts:122-123`), the same function the doors use. The new test builds the mock at 22:00 UTC and 02:00 UTC next day and asserts the same due date, and a second test asserts a 24 h step across Canberra midnight. Both would fail on the old UTC code (the notes show them failing first). Door suites passed at 21:5x UTC; see the first item below for the 02:00 run. |
| Other red files "not run alone" | **Not fixed, no longer blocking.** See below. |

## Blocking
None.

## Worth fixing
- **Suites not run at the early clock.** `commitment-list`, `commitment-board` and `commitment-page` were run only in the 21:5x UTC window. The 02:00 UTC case rests on the mock unit test (Inferred). A person re-runs the three suites at another hour, as the notes already say.
- **Still-unexplained reds from Pass 3.** `interaction-timeline` fr_009/fr_001, `interaction-request-id`, `commitment-offline` (2), `access-offline`, `register-offline`, `access-mock-parity`, `identity-seed-review`, `start-command` and `local-start-simulation-failure` are still "not run alone" with Inferred causes. pr-feedback-3 did not ask for them, so I do not block. The G5 round that runs the full `npm test` must run each alone and report it, or the approver accepts them knowingly. `interaction-timeline` was guessed to share the clock cause; that is now testable.
- **`test-results/`**: six tracked files are still deleted in the working tree. Run `git restore test-results` and commit none. The notes say a person does it.
- **Notes' check line**: round 3 reports build, lint and type check only (security scan and rest of smoke set not run). That is acceptable under WVR-E2E-01 but must be complete in the G5 pack, with T113 and T114 from the coordinator.
- **Owner decisions are recorded**: CR-F021-12 accepted as written, two access-log read entries accepted, `fs_acc_08` stays, squash on merge. The Pass 3 suggestion of a test that only one file sets `artefactsAreCommitmentIds` is still open and cheap.
- T120 stays unticked (pre-F-021 start time needs a person). Commits are `wip(...)`; use `T### [FR-###]` where a task is done, and add the "How to read this change" note to the pull request.
- Plan documents still for a person to update: `plan.md`, `data-model.md` section 7, `research.md` R-12, F-016 `nfr-verification-plan.md`.

## Checked and found sound
- `mocks/record-store/store.ts`: the import of `packages/commitment-rules/canberra-date` is a pure function with no I/O; other mocks already import from `packages/`. `Date.parse("YYYY-MM-DD")` is UTC midnight, matching the anchor arithmetic. The change is one line and does not touch access rules.
- The new test asserts real behaviour (equal dates across the UTC day boundary; exactly 24 h across Canberra midnight) and uses synthetic seed data only.
- Earlier-pass fixes (CR-F021-13 fail-closed `madeToOf`, T111 budgets, T118 build-once, T119 shared picker, door-inventory 429) are unchanged by this round.
- No secret, real data, live connector, region change or Graph scope appears in the round-3 files.
