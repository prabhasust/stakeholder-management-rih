# Independent review: pr gate

Pass: 7

Blocking findings: 0

First item (expected, not a finding): G3 is STALE for plan documents the tasks told the implementer to update (T122 to T125, T133, contract 1.9.0, CR-F032-10, answer-key schema). G4 is STALE because `tasks.md` changed by more than ticking boxes (Phase 15, T135 to T138). A person re-approves both at this gate. I did not run the G5 check. I did not check human-owned files against the base variables.

## Earlier findings (pass 6 and feedback 7)
- Blocking, capture-observability fr_043: **Fixed.** Observed: `tests/system/capture-observability.test.ts` run alone, 15 of 15 pass. The cause given in the note is credible: `scripts/start-background-simulated.ts` `notificationJobs` anchored the job at start-up, and its first run's 11 sends crowded the 100-entry records mock log. The anchor is now one minute ahead. The test and the log are unchanged, as feedback 7 required. The note's correction of the earlier wrong explanation is present.
- Item 1, `test-results/`: **Not fixed.** `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` are still modified against HEAD. See Worth fixing 1.
- Item 2, uncommitted work: now the work is committed apart from this round's edits (5 paths and the new `pr-feedback-7.md`).
- Item 3 and 4 (generated notifications, port 3455 in T039/T043/T055): **Fixed.** Both are recorded in `implementation-notes.md` for the owner to confirm, as ruled.
- Item 5, not-run checks: still not run by me; see Worth fixing 4.

What the fix changed: Observed: `notifications-start`, `notifications-owner-change`, `notifications-escalation`, `notifications-reminders`, `notifications-positions` and `start-helper-guard` pass together (6 files), so nothing that relied on a start-up run broke.

## Blocking
None.

## Worth fixing
1. `test-results/` is still modified. Run `git checkout HEAD -- test-results` as the last step and commit nothing under it. Tests rewrite these files, so do it after the last test run. `specs/032-notifications/evidence/notification-delivery.json` is also rewritten by tests each run; it is expected to change.
2. The fix removes a symptom, not the fragility: the test still passes only while fewer than 100 records mock requests are logged between its calls and its read. Any later feature that sends many records calls at start-up will bring the failure back. Not blocking, since feedback 7 forbade changing the test or the log; record it for the owner.
3. The note says `document-store-calls` role-filter (34 against 25) and `local-start-simulation` FR-030 (`sys-016`) fail on the base. It says these were inferred or recorded in round 4; I did not run them on the base. The coordinator should confirm both on the base before G5, since the gate suite will show them.
4. Not run by me: full `npm test`, `--changed`, the browser smoke set, e2e, lint, type check, gitleaks, the dependency scan. The note reports build, lint and type-check passing (Observed by the author, not by me).
5. Cross-feature edits for owner re-approval (carried from pass 6): F-013 `ProvingPage.tsx` (new `ProvingContent.tsx`) and `canberra-date.ts`, with the earlier cross-feature files. The notifications live in `data/synthetic/generated/teams-notifications.json`, not `seeds/`; the owner confirms at approval.

## Checked and found sound
- Observed: capture-observability 15 of 15; six notification test files pass after the anchor change.
- The code change this round is one line plus a comment, in `scripts/start-background-simulated.ts`; no test, mock or log changed. It matches the ruling and nothing more.
- Teams mock stays on loopback; the sender reaches Teams only through CON-04; no Graph scope, real data, secret or live connector seen in the diff I read.
- No new access plant (from pass 6).

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| Notifications held in `generated/teams-notifications.json`, not as pack items | Yes | note, round of 2026-12-19 |
| Access kind of F-032 tables | `business` | T138 |
| Pack version | 2.34.0, contract 1.9.0 | feedback 5 |
| Teams mock port | 3458 (tasks.md still says 3455) | CR-F032-10 |
| Reminder check anchored 24 h ahead, and send job anchored 1 minute ahead, at start-up in simulated mode | Yes | note, rounds 4 and 5 |
