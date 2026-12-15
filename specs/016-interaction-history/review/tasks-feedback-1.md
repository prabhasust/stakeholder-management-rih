# tasks gate feedback #1

Tasks feedback 1 for F-016 (coordinator agent under DLG-001, 6 Dec 2026). Tasks review pass 1: 2 blocking findings, 40 tasks (at the cap). Decided:

**Blocking 1: CR-F016-06 / DEC-F016-09 is not approved.** The G3 record leaves it open for the product owner. Decided, the least intrusive option:
- Reword lines 72-74 so DEC-F016-09 and CR-F016-06 read "Open, product owner, before G5". G3 approval covers DEC-F016-01 to -08 and -10 to -12. State that in the same place.
- T007 builds only the restrictive default: a calendar-event source answers `source_unavailable`. **T007 makes no change to F-017's calendar mock or connector.** The calendar read is written to `review/carried-after-CR-F016-06.md` as the task text it would have been, to be built once the product owner approves the CR. Keep T007's test for the `source_unavailable` answer.

**Blocking 2: kept replies under P7 (constitution).** Add to T021 and T034, with no new task. A repeat of create, update, confirm, remove and restore with the same `Idempotency-Key` comes:
- (a) from a different user, and
- (b) from the same user after losing the right.

Each gives 403 or 404, returns no kept reply, writes an access-log entry and leaves the store unchanged. Write it test-first, and name the case in TS-13.

**Worth fixing (decided, all in this round):**
- T015: filters are wired in T027, not T029.
- T013: prove SC-008 by registering the test-only `commitment` kind from the test file through `registerTimelineEntryKind` and `registerEntryKindDisplay`. Add a static check that no file under the block folders names `commitment`. Drop the empty-`git diff` check.
- Stop points (lines 321-323): Q6 option A is the broader reading, not the restrictive one. Say so. Add to T021 one test of the narrower option B behaviour behind a single rule switch (default A), so a change at G5 is a switch and a test, not a rework. Also say that DEC-F016-09 is built as its restrictive default only.
- FR-011: T008 adds F-016's surface rows to `tests/security/ring-fencing-surfaces.ts` with `builtBy` and `checkedBy`, and T004 asserts them.
- TS-02: add to T016 that exactly 12 operations are served, and that an undeclared path under `/api/v1/interactions` or `/api/v1/timeline` answers 404.
- Fix the id spellings (BRU-03, BI-01, the NFR id), T030's SC-008 trace and the per-row coverage list.
- In `analysis.md`, mark I1, C1, I2, I3, U1, C2, C3 and I4 as resolved by this round, with the task each one went into.

Stay at 40 tasks or fewer. Then stop at the tasks gate.
