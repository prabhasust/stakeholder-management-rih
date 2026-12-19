# Independent review: pr gate

Pass: 12

Blocking findings: 0

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for plan documents the tasks told the run to update, and G4 STALE because `tasks.md` changed (renumber merge-step commits). Observed by me this pass: the eight files below, run in one command (7 of 8 passed, then a vitest worker exited, which is a load crash, not an assertion) and the two that did not report, run alone (both pass). Build, lint, type check, scan, full suite and browser specs: **not run** (the coordinator runs the gate suite).

## Earlier findings (pass 11)
| Finding | Status |
|---|---|
| Worth fixing 1: round 13/14 work staged, not committed | **Fixed.** The log shows the F-031/F-042 base fit and key re-take committed. Round 15 work is now uncommitted (Worth fixing 1 below). |
| Worth fixing 2: `test-results/` and `replies.json` modified by runs | **Not fixed.** Still modified in the working tree (Worth fixing 2). |
| Worth fixing 3, 4 | Carried; not re-raised. |

## Blocking
None.

## Worth fixing
1. Round 15 work (items 1 to 5 of `pr-feedback-14.md`) is not committed: three files staged, the rest unstaged, plus `pr-feedback-14.md` untracked. `implementation-notes.md` says "nothing committed" and leaves it to the workflow. Fix: commit by cause, format `T### [FR-###] summary` (shell not-ready helper and its three tests; design screen list; F-031 set-aside; F-042 set-asides; seeds-before re-record; notes).
2. `test-results/interaction-store-calls.json`, `test-results/register-duplicate-timing.json` and `tests/fixtures/briefing-web/replies.json` are modified by test runs. Feedback item 7 says restore `test-results/`. Fix: `git checkout HEAD -- test-results tests/fixtures/briefing-web/replies.json` before committing.
3. `tests/integration/wider-backends-export-logging.test.ts` (T-EXP-03): the feedback said "leave F-030's out". The test instead keeps F-042's check as "its own ids fit in `IDS_PER_ENTRY`" and then expects `ceil(all ids / IDS_PER_ENTRY)` entries. F-042's "exactly one entry per table" is now true only for the non-F-030 part, and the second assertion is derived from the same ids it counts. It would still fail if a table's entries were duplicated or missing, so it is not hollow. Fix (optional): count entries for the ids that are not F-030's only, and expect exactly one, if the log can split by id; if it cannot, keep this and say so in the PR note.
4. `tests/unit/shell/components/PageErrorBoundary.test.tsx`: the `vi.mock` re-implements `allowedItemKeys` and `allowedGroups` from the package. If the real functions change (for example a new rule on roles), this test copy will not follow. Fix: add a comment that names the two functions it copies, or have the helper wrap the real ones with the test catalogue if the package allows.
5. `tests/e2e/design-screens.ts`: row 6 is put in `NOT_ON_THE_BASE`. The note says it was not run in a browser, and `design-screen-list.test.ts` passes. Fix: the browser spec that reads `NOT_ON_THE_BASE` (if any) runs in the coordinator's round; look at that result.
6. Carried from earlier passes: `risk-answer-key.json` set aside on an assumption; `replies.json` regenerating on each run; plan documents not reworded for the volume change; `not-a-list` markers; OI-F030-AI-WORDS; DEC-F030-19 caps.

## Checked and found sound
- Observed, each passing: route-decision, feature-pages, PageErrorBoundary, navigation-catalogue, design-screen-list, role-lens-key-f042-guard (all in one run); wider-backend-seeds 17/17 and messaging-seed 14/14 (alone). Not re-run by me: data-quality-reviews-due, wider-backends-export-logging, wider-backends-offline, earlier-keys-only-gain-briefing-ids, briefing-pack-seeds, f009-pack (I read the diff only; the notes record them passing, which I did not observe).
- Item 1: `tests/helpers/not-ready-catalogue.ts` builds a test-only item (`test-only-not-ready`, `built: false`, roles equal to the `briefings` row in `simulated.json`, which I checked). `packages/navigation-catalogue` and product settings are untouched. Every earlier assertion is kept; only the example item changed. The two real-catalogue assertions (`/admin`) stay on the real catalogue.
- Item 3: `data-quality-reviews-due.test.ts` removes F-030's ids from the set that is counted against 15, and does not change F-031's numbers or the other checks. The comment says why.
- Item 4: role-lens guard sets aside F-030's ids and its one subject surface only, and F-042's own id handling is unchanged. T-SEED-06 filters F-030's rows from the count but still compares to F-042's counts and its extra test item.
- Item 5: the comment in `messaging-seed.test.ts` names the feature that changed each of the six fingerprints, as asked; `seeds-before.json` has six changed hashes and the volumes block is unchanged.
- No change this round to `.github/`, `AGENTS.md`, `CLAUDE.md`, `governance/` or `packages/`; only test files, a test helper and notes. No credential-like value in the diff; fixture ids are obviously fake. No connector setting or region change. (I did not diff against the base branch, as the variable was not available to me.)
- gitleaks: the five generic-api-key findings in `tests/security/briefing-meetings.test.ts` are in history, not new in this round; the product owner decides.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| `risk-answer-key.json` is F-030's own change (rows 30001, 30002) | set aside from fr_026 byte check; ruling B still compares |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Page follows position | on, by the owner's ruling of 18 Dec 2026 |
| Role-lens markers | `not-a-list` / `no-six-type-records`, owner to confirm |
| Design screen row 6 | listed as not on the base because no menu item is left unbuilt |
