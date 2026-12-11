<!-- id: F15 | version: 2.0.0 | owner: tech-lead | stage: implement | status: draft -->
# G5 pack — 035-activity-feed-and-light — prepared by agent for human review (PARTIAL)

**Needs input.** Not every task is ticked, so this is a progress pack, not a request to approve the feature. One task group is blocked on a decision only a person can take (the navigation item, section 4).

## 1. What changed

Done and ticked in this and the earlier runs: foundations and the pack (T001 to T024), the doors that write an activity entry with each change (T034, T037, T038), the feed card (T042), and the whole follow story: the `followRecord`, `stopFollowing`, `getRecordSocial` and `listFollowing` doors, the registry that lets the person, organisation and commitment pages draw registered header actions and tabs, the Follow control, and the Following page (T044 to T049). Task state is in `specs/035-activity-feed-and-light/tasks.md`; the log, assumptions and gaps are in `implementation-notes.md`.

Built but not ticked: the feed page (T036, T043) and the door-inventory test (T025), because their navigation part waits on section 4; T050 and T052, whose test files pass but do not cover every case of the task.

Not started: T026 to T030 (the other read doors), T051, T053 to T084 (sensitivity, masking, notice, mentions, noted marks, the record Activity tab, closing tasks).

## 2. How to read this change

1. Back end, in order: `services/bff/src/activity/door-entries.ts` and `interaction-entries.ts` (the entries written with a change), the changed doors in `services/bff/src/api/register-*.ts`, `commitment-removal-doors.ts`, `interaction-write-doors.ts` and `capture/confirm-capture.ts`, then `api/activity-write-doors.ts` and `api/activity-social-doors.ts` (follow and its reads), routed from `api/activity-doors.ts`.
2. Front end: `apps/web/src/shared/feed/` (card), `shared/records/record-header-actions.ts` with `RegisteredHeaderActions.tsx` (the registry), the three record pages (a few lines each), then `apps/web/src/features/activity/`.
3. Tests: `tests/system/activity-*.test.ts`, `tests/unit/record-header-actions.test.ts`, `tests/e2e/activity-*.spec.ts` (run with `npm run test:e2e:activity`).

## 3. Checks, all Observed in this session unless marked

| Check | Result |
|---|---|
| build (`npm run build`) | passed |
| type check, lint (incl. token-use) | passed, 0 findings |
| `tests/system/activity-follow`, `-feed`, `-door-inventory`, `-request-limits`, `-never-appear`, `-party-only`, `-writes-doors` | pass, except `door-inventory` "the navigation item feed is built" (section 4) |
| `access-probe-activity` | fails only for the two read doors not built yet (`activity-record`, `activity-colleagues`) |
| `apps/web` unit tests | 60 files, 442 tests passed |
| `npm run test:e2e:activity` | 15 passed, 1 skipped (the navigation test, `test.fixme`) |
| residency, graph scopes | passed (0 region problems, 0 scope problems; 12 locations unrecorded, as before) |
| security scan | not run: no scan command is defined in this repository |
| full `npm test` | see `implementation-notes.md` for the result of the last full run |

Existing failures, found with F-035's header actions switched off, so not caused by this feature: `register-accessibility.spec.ts` (person and organisation pages), `register-badges.spec.ts` (restricted record), `framework-record-page.spec.ts` (quick create).

## 4. Decisions for a person

1. **Navigation item `feed`** (CR-F035-05 A, B). F-010's environment-profile contract allows exactly 15 navigation rows, so "Activity feed" cannot be listed under My work without changing that contract (15 to 16 rows and the item enum). That is a change to another feature's public interface, so it is yours to decide. Recommendation: raise the limit and list the item; until then `/feed`, `/feed/following` and the Follow control work, reached by address and in-app links.
2. Restore the tracked `test-results/*.json` files that test runs rewrote or removed (they are not part of this change).
3. A re-approval of `tasks.md` is needed at G5: the ticks are the only change to it.

## 5. Open gaps (full list in `implementation-notes.md`)

Several tests were written after the code they check (no failing run): the feed page e2e, the `FeedCard` test, the never-appear and party-only system tests, the pages-unchanged e2e. The follow test does not cover the mover case, a restart that loses kept replies, or access removed between two sends of one key.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/035-activity-feed-and-light/tasks.md` | as left by this run | not computed |
| `specs/035-activity-feed-and-light/implementation-notes.md` | as left by this run | not computed |
