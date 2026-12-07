# Independent review: pr gate

Pass: 2

Blocking findings: 0

**Ready for review.** No code defect blocks approval. Three things need your explicit answer (first section under "Worth
fixing"), and one leftover test file should be deleted before merge.

Reviewed: the working tree of `sdd/F-016`, mainly the changes since `05f125d` (the fixes), with `E06-code-review.prompt.md`.
Three read-only reviewers read the backend, the screens, and the tests and data.

Run in this review (**Observed**, simulated mode): type check and lint passed; 29 selected test files, 427 tests, passed
(the new fix tests, interaction and timeline unit tests, and `register-list-search`). Not run: the full suite, build,
browser tests, `gitleaks`, residency and Graph scope checks.

## Earlier blocking findings (pass 1)

| # | Finding | Now |
|---|---|---|
| 1 | Hidden columns could be written | Fixed |
| 2 | Retries not safe | Fixed |
| 3 | Reload lost typed values | Fixed. One narrow warning gap, listed below |
| 4 | Links the editor cannot read | Fixed as decided (refused). It depends on CR-F016-09, still Proposed |
| 5 | All teams and levels offered | Fixed |
| 6 | Several access-log entries per request | Fixed |
| 7 | False or missing screen information | Fixed, all four items |
| 8 | Accessibility | Fixed as decided. Small gaps listed below |
| 9 | Filter proof too small | Fixed. Counted 69 combinations (was 27): person in 18, owner in 24, keyword in 18, `to` in 24 |
| 10 | Tests claimed more than they checked | Fixed |

## Blocking

None.

## Worth fixing

### Decide at this gate

- **CR-F016-09 and ADR-F016-09 are still Proposed**, and the code depends on them. The real store would need a rule that
  can see every link, to answer yes or no. That is an elevated read inside the store, close to what the 8 Dec feedback
  set out to avoid. Fix: the architect and security lead accept or reject it in writing. In a real store, confirm and
  date change stay refused until it exists.
- **The full test run is not green** (G5 pack section 7). In `records-offline`, `register-list-search.test.ts:82` was
  listed a card that is not in the seed, in two full runs. It passed in this review, outside that wrapper. The cause is
  unknown and it is a list of stakeholders. Fix: accept it as a named open risk, or capture the printed card first.
- **Re-approve:** `check_gate.py --gate G4` (Observed) reports G3 stale for `data-model.md`, `plan.md`, `research.md`,
  `threat-model.md`, `contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml` and
  `contracts/timeline-building-block.md`, and G4 stale for `tasks.md`. All are expected. Also confirm `hiddenFields` in
  the CR-F016-08 reply, and F-006's owner should agree the log changes (`several_tables`; query by record id only).

### Before merge

- `tests/system/zz-measure-f016.test.ts`: a temporary measurement test is still there and is in the snapshot commits. Its
  header says "Deleted after the run", and so do the implementation notes. `npm test` collects it; it creates up to 300
  people, has a 10-minute limit and mostly prints counts. Fix: delete it.
- `test-results/`: one file modified and three deleted in the working tree. Fix: as G5 pack section 7 says (restore three,
  keep `debug-t016.txt` deleted), and check what the snapshot commits carry.
- `main` is 35 commits ahead. What you approve is the code before that merge. Fix: after the rebase, run the whole suite
  and browser tests again, and run `gitleaks`, which has never been run on this change.

### Code

- `connectors/record-store/record-store-connector.ts:406-416` (confirmed): `hasHiddenLinks` has no mode gate, so sandbox
  sends the call. CR-F016-09 and the ADR say a store without the function answers "unavailable"; the real reply depends
  on the store's error, and a 404 would likely read as "record not found" (Inferred). It still refuses. Fix: use
  `runSimulatedOnly`, as `listAbove` does, with a test.
- `apps/web/src/features/interactions/reapply-typed-values.tsx:43, 61-63`: Source is compared by what the form holds, and
  the view gives only the source type. If someone else swaps one email or document for another of the same type and you
  also changed Source, Reload does not report it, and saving replaces theirs without warning. Fix: whenever the user
  changed Source, say that saving replaces the source held now.
- `reapply-typed-values.tsx:41-42`: when both changed People or Topics the user is warned but not shown the other values.
  Fix: list the names.
- `services/bff/src/api/interaction-write-doors.ts:346-351` with `interaction-messages.ts:180` (reviewer): a retried edit
  after someone else's change says the outcome is unknown and offers no Reload. Fix: offer Reload there.
- `apps/web/src/shared/timeline/Timeline.tsx:331` (reviewer): on the last page "Show more" is removed and keyboard focus
  is lost. `SourceChooser.tsx:84-96`: with a pasted link, a refusal focuses the list instead of the paste box.

### Tests

- Silent skips remain in a few places (reviewer): `interaction-source-choice.test.ts:54` (checked only when
  `complete === true`), `interaction-removal.test.ts:61-65` (a 403 passes as "absent"),
  `interaction-canary-sweep.test.ts:189`, `interaction-pack-items.test.ts:232-233`. Fix: require at least one checked
  case, and 200 where the user holds the right.
- `interaction-change-history.test.ts:66-85`: no source change is made, so its old and new values are untested. Fix: add
  one.
- `interaction-safe-retries.test.ts:99-105`: a retried change expects "outcome unknown", while the file header says a
  retry answers with the change made. Fix: correct the header.

### Carried over from pass 1, still open

- Organisation first page: 41 store calls against 14 at 300 people (T069 unticked; WVR-PERF-01 record pending).
- Calendar-event sources cannot be set or opened (left to release).
- A draft with no people cannot be found again (OI-F016-20, product owner).
- The change history does not say which topic changed (product owner).
- `mocks/ring-fence-probe/door-registry.ts:80` still refers to "later tasks".
- `InteractionForm.tsx` is still large (RD-03, RD-06, advisory; not required by the feedback).

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| Q6 (confirm or change before G5) | A Relationship Owner updates interactions of owned stakeholders as well as their own |
| Q1 to Q5 | Never overdue; follow-up places hidden; system entries look different; confirmed stays confirmed; organisation timeline includes units below |
| DEC-F016-07, -09, -12 | Engager "shared" read as own only; calendar events unavailable; `/interactions` holds only restore links |
| Build | Restore accepts no `If-Match`; ids of a new interaction come from caller and `Idempotency-Key`; a type can only be retired; 20 people per query; record header only; bad filters named `filters.<name>`; RS-20 kept in the mock |
| Deleted source document | The owner is told "no longer available", because the store gives one reply for removed and hidden |

## Checked and found sound

- Hidden text fields are refused on create and update, `null` included, before any replay.
- Retry ids include the caller, so one user's key cannot reach another's record.
- With the access log down, no read path was found that returns restricted data without its entry.
- A hidden-summary keyword search gap found by the builder is closed (`textSkips`).
- The pass 1 smaller items are done: store failure no longer read as "owns nobody", "now" in the cursor, impossible dates
  refused, removed-list paging and notice, 60-write message, separate retry keys, `complete: false`, "Log one", fixed
  test clock for F-009, timelines compared for every seeded user.
- The fix round added no dependency; under human-owned paths it changed only this feature's G5 pack.
- Pass 1's counts of the seeded rows were not repeated; the fixes changed the answer key, not the pack's records.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` (from the G5 pack) |
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` (from the G5 pack) |
| `specs/016-interaction-history/review/pr-feedback-1.md` | 8 Dec 2026 | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
