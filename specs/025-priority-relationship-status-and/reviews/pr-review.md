# Independent review: pr gate

Pass: 1

Blocking findings: 6

Gate state (Observed): `check_gate.py --gate G4` reports G3 STALE for `quickstart.md`, `threat-model.md`, `contracts/relationship-bff.openapi.yaml` and `contracts/relationship-screens-ui.md`, and G4 STALE for `tasks.md`. `implementation-notes.md` ("Plan documents updated") says the approved tasks T001 and T094 changed the four G3 files. Expected; the person re-approves them at this gate. The G4 stale cause needs a decision (see "Worth fixing", first item).

Tests run in this review (Observed): `tests/security/theme-threats.test.ts`, `tests/unit/register/count-by-organisation-type.test.ts` and `tests/system/relationship-budgets.test.ts` gave 5 failed and 33 passed. I started `npm run type-check` and it printed no result in the time available, so type-check and lint are **not run** here. Everything below about other suites comes from `implementation-notes.md` and is **Inferred**.

## Blocking
- `tasks.md` T090, T091, T095, T098 (open): `listNeedsAttention` is over its approved budget of 62 store calls and over the 3 s load budget (NFR-001, NFR-PERF-02, SC-007). I saw `relationship-budgets` fail for "the Home row's one call" and "the full list". The notes record 4.4 to 9.5 s, and 5.5 to 6.5 s for Home with its row. A required performance requirement is unmet and the fix is undecided. Fix: a person picks option (a), (b) or (c) from `implementation-notes.md` (recommended (b), a last-contact read in F-014's `contactOf`) and the fix lands. Or a person accepts a waiver or change request for this gate. Do not approve with the test red and no decision.
- `tasks.md` T099, with `tests/security/theme-threats.test.ts` ("T-51-07 ... writes the same entries") and `tests/unit/register/count-by-organisation-type.test.ts` (two tests): I saw all three fail. F-025 FR-008 (one access-log entry per request that returns assessment values) clashes with F-051 T-51-07 (the count read leaves the list's trace). Both are approved sources, and the person's G02 decision is missing. This touches the access log, a security control. Fix: the person decides, then the test or the count door is changed so both checks pass. Neither may be weakened.
- `tasks.md` T100: five F-016 timeline suites fail (`interaction-timeline`, `interaction-filters`, `interaction-organisation-timeline`, `interaction-timeline-every-user`, `earlier-features-on-pack-2-8`). Pack 2.16.0 puts F-025's interactions (ids from 9501) on people whose F-016 key lists none, which breaks FR-025 and SYN-KEY-01. These failures come from F-025's data and make an earlier feature red (Inferred, from the notes). Fix: the person chooses (a) or (b); the key generator counts the F-025 interactions, or they move to people F-016 does not read.
- `tasks.md` T101, T096: `npx vitest run tests/security`, `foundation-scan` and `gitleaks` were not run. FR-007, FR-008, FR-019, NFR-RF-01 and NFR-PRV-04 have no security-scan evidence. Fix: run them (a person runs gitleaks if it needs approval) and record Observed results.
- `tasks.md` T002, T097 and `implementation-notes.md` ("Full `npm test`"): the full `npm test` is not green. The notes list about 37 red files from the first run and name the F-016, T-51-07 and T090 failures as the ones left. The baseline was never recorded, because the run hit the 10-minute limit. The WVR-E2E-01 rule needs a full `npm test` in the G5 round. Fix: after the items above, run it once and record counts.
- `tasks.md` T102, `implementation-notes.md` (the P10 gaps): many tests were written after the code and never failed first. The notes admit this for the doors, the form, the pill, `relationship-request-limits`, `relationship-no-values-logged` and the priority, heat-map and needs-attention specs. Several of them guard refusals (413, 401, a value in a log line), so passing alone shows nothing. AGENTS.md says "a test must fail before the code makes it pass". Fix: T102 plants a regression in each of these guard tests, shows the failure and reverts. For the rest, a person accepts the gap at the gate, or the planted-failure run is repeated.

## Worth fixing
- `tasks.md` changed after G4 approval. Seven tasks (T098 to T104) are added after T097, and the notes use T090 and T091 in ways that could not be ticked. AGENTS.md lets the implementer tick boxes only. The person re-approves the file at this gate, so confirm the new tasks are intended. I could not tell whether the revision stage or the implementer wrote them.
- `implementation-notes.md` ("How to read this change"): it says "Filled in at T097" at the top while T097 is unticked, and item 6 points to `governance/packs/025-.../G5-pack.md`, which is untracked. Make sure the pack and the note match the final state. Several decisions the notes list as "taken by default" change other features' tests or contracts (F-014's register contract 1.2.0 and its tests, F-006's answer key, the `list-routes` row 27). They are listed, and none weakens a check, but the person should read that list.
- The working tree is uncommitted and dirty. 99 paths are modified, deleted or untracked, which includes deleted `test-results/*.json` reports and untracked new tests and docs. Commit as one task per commit, with `T### [FR-###]` messages. Do not commit generated test-output files by accident.
- `implementation-notes.md` T031 gap: an earlier note says the one-entry-per-request log was not implemented. A later note says `opinion-read-log.ts` and `relationship-access-log` (9 passed) cover it. That is consistent, but the T-51-07 clash comes from this same change. Check at T099 that the count door does not lose its trace.
- Open T103 (`f009-pack` R11 against R12) and T104 (one flaky browser spec). Both are small, and neither blocks by itself.

## Checked and found sound
- Human-owned files: the diff against HEAD for `governance/`, `.github`, `AGENTS.md` and `prompts/` is empty (Observed). The run did not touch protected files.
- The notes mark honestly every task that could not be ticked, and give Observed results. They do not say "done" where the checks did not pass.
- The plan documents the run changed are listed, as AGENTS.md requires. Nothing is hidden in the red-tests list.
- Access: the rule that an assessment cannot be created by a non-owner, plus the refusals for edit and delete, are tested at the rules level (25 tests) and through the doors (`relationship-refusals`, `relationship-ring-fence`), per the notes.
- No real data or live connector was seen in the paths I opened. I did not scan the pack in full (Not run).

## Assumed defaults for the approver
| Item | Default taken | Effect |
|---|---|---|
| DEC-F025-10 | (a) count 4 stakeholders over F-025's cases | Pilot pack unchanged for others |
| T013 | the problem reply carries no `reason`; the reason goes to the log | A person may fix the contract wording |
| T038 | Priority map is row 27 of F-051's table | Another feature's table is out of date |
| T020/T044/T068 | settings and 409 conventions as listed in the notes | Read the notes |

Verdict: Not ready, 6 blocking. Most are open decisions a person must make (T090 budget, T-51-07 clash, F-016 key clash) and checks that did not run.
