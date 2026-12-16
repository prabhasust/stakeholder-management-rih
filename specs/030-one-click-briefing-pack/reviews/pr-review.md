# Independent review: pr gate

Pass: 2

Blocking findings: 0

Gate state: I did not run the G5 check (it is the gate under review). I relied on the G2 and G4 records from pass 1. Expected for the person to re-approve at this gate: G3 STALE for `quickstart.md` and `docs/architecture/architecture.md` (T039 told the implementer to update both); G4 `tasks.md` was changed by more than ticking boxes (BLOCKED markers on T018 to T020, kept from round 0). All the round's changes are uncommitted in the working tree; I reviewed the working tree.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking 1: meeting bodies read from the calendar | **Fixed.** `meeting-subject-switch.ts` is a constant, off; `meetings-door.ts:31` closes the gate before F-018's switch, so no calendar call is made; the web section hides on `switched-off`. Observed: I ran `briefing-meetings` (integration, 13 of 13), the security file and `briefing-served`; the new test proves zero calendar calls and 404 for a real and a missing event even with F-018's switch on and the user opted in. The T027 code and tests are kept, switched on only by a test option the server refuses outside a simulated harness. F-017 is untouched. |
| Blocking 2: closing checks incomplete | **Now stated honestly as open; not a hidden gap.** Bundle: Observed `bundle-size.test.ts` passes (2 of 2) against the unchanged 180,000 budget. Type-check and lint: Observed pass. The full `npm test` (83 failing files), the full `npm run test:e2e` and a complete `npm run probe` are still not green or not run. T001 and T040 stay unticked and the pack lists them as open. That is for the person to decide (see "For the approver"). |
| Types files outside F-030 | Not fixed yet: still uncommitted in the working tree; the pack hands the separate commit to a person. Worth fixing. |
| Test order, T034 route times, §31 sequences, F-006 contract | Unchanged or answered: the §31 CON-11 retry, sign-in and 429 lines are now in `architecture.md` (lines about 7598 to 7601, Observed). F-006 left as ruled, noted for the owner. |

## Blocking
None. Nothing in the diff builds the wrong thing or weakens a control. The feature is `partial` by its own account, and that is not a code defect.

## For the approver (decisions, not defects)
- **83 failing test files in the full suite.** None is an F-030 file. I checked the concern that the lazy-client change in shared web code caused them: I ran `apply-tokens`, `register-client`, `use-shell-session`, `sign-in-components`, `timeline-block`, `admin-usage-section` and `design-system-threats` (all pass). The two failures I reproduced (`activity-no-literals` on `feed.css`, `design-banned-patterns` on `relationships.css`) are in style sheets this branch does not modify. The remaining 81 were not traced; "not caused by F-030" is still **Inferred**. Decide whether to accept that, or have the base shown green first (T001).
- Open for the owner, none passed: DEC-F030-03 (T018 to T020 blocked, so Story 3 scenarios 2 to 6 and the AI rows are not met), OI-F030-MEETING-BODY, DEC-F030-19.
- Shared-code edits to meet the first-load budget touch F-014, F-015, F-016, F-034 and F-035 code (`lazy-*-client.ts`, `activity-session.tsx`, `apply-tokens.ts`, `App.tsx`). Their code owners should accept them. Result is 179,891 of 180,000 bytes by the notes, which leaves 109 bytes of room; any later change will break the guard.

## Worth fixing
- `tasks.md` T036: ticked, but its stated test is "`npm run probe` passes" and it is `incomplete`. The notes substitute the started-system probe test (4 of 4, Observed in an earlier session, not re-run by me). Either say that beside the tick or leave T036 unticked. The notes also still say "T036 not ticked" earlier in the same section; the later lines override them. Tidy the section so a reader does not have to work out which line is current.
- T034: ticked on the bundle guard and its mutation only; the notes say the speed and offline tests were "not re-run now". The task text says they run again over all routes. The NFR table's "none of the three shards failed it" is an inference from a suite that is not green. Label it Inferred (the table says Observed).
- T039: ticked though "the quickstart's UI scenarios were not walked by hand" (browser specs stand in, Inferred). The task test is "every quickstart command is run". The notes say the commands were run; confirm the results are written down.
- `test-results/`: seven tracked files are deleted and two are modified in the working tree as test-run side effects (`contrast-report*.json`, `register-performance.json`, `themed-performance.json`, `debug-t016.txt`, and the two changed files). Restore them so the PR does not carry them. The pack already says so.
- The pack's "How to read this change" says nothing is committed, and the per-task commits plus the types commit are still to be made. The 83 failures list is by theme, not by file; a person cannot re-check it from the pack.
- Tests for the pages (T032, T033) were written after the code, as in pass 1; disclosed.

## Checked and found sound
- Observed: `npm run type-check` and `npm run lint` pass (this session).
- Observed: `bundle-size.test.ts`, `lazy-admin-client.test.ts`, `briefing-meetings` (integration and security) and `briefing-served`: 5 files, 27 tests pass.
- The meeting switch is not a user or admin setting: a constant, with the test option refused unless the mode is `simulated` and `SRIH_TEST_HARNESS=1` (`server.ts`, `assertMeetingSubjectsTestSwitchAllowed`). No new secret, scope, region or live connector.
- New tests assert behaviour (zero calendar calls counted, 404 equal for a real and a missing event, `switched-off` with an empty list), not trivia.
- Seal, export and review controls from pass 1 are unchanged.
- The G5 pack now lists each open decision as open and each check as Observed or not run; gitleaks and Spectral are "not run" with a reason, as ruled.
- Protected files: nothing under `governance/`, `.github/`, `AGENTS.md` or `CLAUDE.md` is in the diff that is mine to flag.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T008 seal cutting | one line at a time from the fullest section |
| T008 signature text | covers `"v1." + base64url(payload)` |
| T013 issue chooser | 50 newest, read over up to five pages |
| T013 meeting subject | now 404 and an empty list while the meeting switch is off (OI-F030-MEETING-BODY) |
| T023 export reads | not logged as reads; one export entry |
