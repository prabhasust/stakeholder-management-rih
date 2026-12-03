# Independent review: pr gate

Pass: 2

**Ready for review.** Reviewer: independent agent, read-only (E06 code review, `prompts/independent-review.md` later-pass rules). Branch `sdd/F-007` at `bd66299` plus the uncommitted working-tree files of PR feedback 1 (`review/pr-feedback-1.md`). What I read: the earlier review, the feedback, and the diff of every changed and new code and test file.

Blocking findings: 0

## First: stale approvals (expected, for the approver)

`check_gate.py --feature 007-document-store-connector --gate G4` (**Observed**, this session) gives the same result as pass 1:
- **G3 STALE**: `plan.md` and `contracts/document-store-graph.openapi.yaml` (1.1.0). These are the approved-task edits listed in pass 1. PR feedback 1 accepted them as built ("Accepted as built … G3 re-approval of plan.md … and document-store-graph.openapi.yaml 1.1.0").
- **G4 STALE**: `tasks.md`. This round changed ticks only: T096–T099 changed `[ ]` → `[x]`, and T100 stays unticked (diffed).
- `check_gate.py --baseline` PASSED (**Observed**). WVR-001 (single approver) is in force.

## Earlier findings (pass 1)

| # | Pass-1 finding | Status | What I checked |
|---|---|---|---|
| B1 | A timed-out DELETE that SharePoint applied leaves the file nowhere, with no `IncompleteMove` | **Fixed** | `move-across-scopes.ts` lines 77–78, 105–111: `deleteSent` is set before the DELETE is sent. After that, the guard's 404 means `removed`, and the code records `remove_old_item` and goes on to promote. A 404 with no DELETE sent is still `bad_data` `from`, so the move's own record decides, as FR-006 says. Catch path lines 124–129: if the budget ends after the DELETE was sent, one read decides; a 404 makes the move `held_unreachable` with `failedStep: promote`. The outer repeat (connector line ~433) then promotes from that journal. Mock: `LateReply` in `faults.ts`, and `server.ts` step 7. The `socket.destroyed` bail-out is removed, so a write under `slow` is now applied as Story 6 s2 describes. Tests: `document-store-move-late-reply.test.ts` (DELETE case: `moved`, 1 DELETE, one file) and `document-store-move-remove-late.test.ts` (`held_unreachable`, journal includes `remove_old_item`). Both have first-failing runs recorded in notes §9. The extra read in the catch path runs after the 840,000 ms move limit. It is bounded by the 30,000 ms call budget, so the answer still comes inside the 15-minute FS-ACC-07 limit (Inferred) |
| B2 | T097: a failed fields update skips the label | **Fixed** | New `extra-fields.ts` checks the name pattern, the 255-character limit, the plain-value rule and the 20-field limit before any call. `storeDocument` lines 187–193 now call `applyLabel` even when the fields update failed, and return the fields failure (never `stored`). T-DCF-02 has 4 cases, including a repeat that completes with one file, the fields set and the label applied. The 20-field limit has no case of its own (see Worth fixing) |
| B3 | T096: the non-plain drop has no test | **Fixed** | T-DCF-01 (T096) case: a `sensitive` object value is named in `omittedFieldNames`. Its name and value are absent from the log, the file and the list item fields. The failing run with the drop removed is recorded in notes §4 and §9 |
| B4 | T098: `npm run probe` never runs the document doors | **Fixed** | `package.json` `probe` runs `probe.ts`, whose entry point calls `runProbeCli`. That function now calls `runDocumentDoorProbe` (`document-door-run.ts`), and `documents.result === "fail"` makes the whole run fail, exit 1. The CLI tests check both scopes' users, all four doors and every attempt `refused`. A test-only leak gives `result=fail`, exit 1. F-043's `ProbeReport` is unchanged; the document doors write a separate report. The reason (F-043's contract has `additionalProperties: false`) is recorded as a reviewer note; a person may prefer one report |
| B5 | Spectral not run at its G5 deadline | **Fixed by decision** | Feedback item 5 moved the deadline to G7 (no new dependency). Recorded in notes §4d, notes §9 and G6 pack line 71 as an H-item for the tech lead |
| W | `retryCount` always 0 | Fixed | `CallNotes` counts the repeats of each Graph request in `guarded`, and the repeats of a move step through `MoveBudget.onRepeat`. A retried request inside `repeatStep` is not counted twice (`once` policy gives `attempts - 1 = 0`). Two tests: throttled store → 1, promote failing twice → 2 |
| W | Gateway loses the journal when the event or alert fails | Fixed | `tryReport` sends the event and the alert separately and logs a failure by operation name only (the test asserts the error text is not logged). The result is always returned. Two tests |
| W | Mock less faithful than SharePoint (slow write dropped) | Fixed | As B1. T-FLT-02 now sees the late upload applied once, and the repeat answers `stored` with one file |
| W | Timed-out `copyItem` repeated blindly | Fixed | `copyIntoStaging` calls `findStagedCopy` before every repeat. Test: one `copyItem`, `moved`, one file |
| W | RD-03/RD-04 sizes with no reason given | Fixed | Reasons are in notes §7, as the feedback allowed (no split this round) |
| W | `quick-xor-hash.ts` header wrong | Fixed | Now names the one use (store-once same-bytes check) |
| W | Line 85 formatting | Fixed | |
| W | `implementation-notes.md` status line and §4a T080 out of date | Fixed | |
| W | Bundled WIP commits | Accepted as built (feedback) | |
| W | T099 (C4) | Fixed | The SYS-010 store learns of run-created items additively (`addRunCreatedDocument`, `registerRunCreatedDocument`, the store's `onFileAdded` hook). F-008's contract and its seeded rows are unchanged. The audit test checks the store, within-library and cross-scope lists end to end |
| W | T100 (C5) | **Not fixed; a person decides** | 16 of 16 full runs and 6 of 6 runs alone passed. No cause found, and the task is left unticked. The approver decides whether to tick it (G6 pack line 70) |
| W | Security scan not run | Carried to G7 (feedback) | |

## Blocking

None.

## Worth fixing

- **OQ-F007-LOWER (new; raised by the implementer, implementation notes §8, G6 pack line 69): the approver must assign it.** When a document moves to a **lower** sensitivity level, CON-12 is asked to lower its label with no justification text, and F-008's SYS-010 mock (as Graph) refuses that.
  - As built, a move to a lower level within one library ends `moved_label_not_applied`. A move to a lower level across scopes is held at `apply_label` with `old_item_reachable` and never completes.
  - This fails closed: the old item stays the file's one place, and FR-006 and FR-035 hold. So it is not blocking at G5.
  - It does mean FS-ACC-07 cannot be met for any move to a lower level until someone decides. That case comes from F-006's cascade.
  - Fix: the product owner chooses option (a), (b) or (c) from notes §8 and records the owner and the deadline (before the first sandbox run) in the G5 approval.
- **`document-store-connector.ts` lines 187–193: when both steps fail, the label failure is lost.** If the fields update and the label call both fail, the caller gets only the fields failure's category, and the label failure is never reported.
  - FR-035 holds: the caller is not told the store fully succeeded.
  - But if the fields update fails every time (for example a column that real SharePoint does not have, giving 400 on every repeat), every repeat answers a failure. The file then stays stored and labelled in SharePoint with no hub pointer.
  - The implementer recorded this case (notes §9, reviewer note). `connector-specification.md` §5 does not cover it.
  - Fix: a person states the intended answer in the connector specification at the next plan change. The sandbox run should confirm that the list columns exist ([Confirm] in notes §8).
- **`tests/integration/document-store-data-class.test.ts` T-DCF-02: the 20-field limit has no test.** `extra-fields.ts` line 44 drops fields past 20 and names them, but no case sends 21 kept fields, so the rule has never been seen failing (constitution P10, same class as pass-1 B3). Fix: add a 21-field case and record its first failing run.
- **The plan documents now lag behind the code** (listed by the implementer in `review/impact.md`). They are:
  - `mock-specification.md`: the `lateReply` setting, and the slow write that is still applied.
  - `test-strategy.md`: the new meaning of T-FLT-02, and the T-MCK-09 note.
  - `connector-specification.md`: the `ListItemFields` fit, the both-fail case above, and the move rules for a 404 after this call's DELETE and for a repeated copy.

  This changes nothing that gets built. Fix: a person updates them at the next plan change, or accepts the notes at this gate.

## Assumed defaults (for the approver to confirm by approving)

Unchanged from pass 1, and accepted as built in PR feedback 1: Q1, Q3, Q4, Q5, Q6, Q7 and Q8. None contradicts an approved source as built.

## Checked and found sound

- **Protected files.** The only working-tree change under `governance/` is `governance/packs/007-document-store-connector/G6-pack.md`, a pack the run is meant to write. Nothing changed under `.github/`, `prompts/`, `.specify/memory/`, `governance/standards|harness|baseline|approvals|decisions/**`, `AGENTS.md` or `CLAUDE.md` (git status).
- **No dependency added**: no change to `package.json` or the lock file.
- **Identity.** The new code uses only the user's Graph operations: `graphFor(context, …)` for the fields update, the delete guard and `isGone`. The probe's documents run builds the connector in simulated mode with user tokens and no service credential.
- **Logging.** The new gateway log carries the operation name, request id and outcome only. The probe's document report holds persona, door and result only, and has no item ids, because a restricted document's Graph id is a restricted pack value. The content guard checks the report before it is written.
- **Tests assert behaviour.** Each new test would fail if its fix were removed: a bare `bad_data`, a second `copyItem`, a missing label call, `retryCount` 0, a missing `documentDoors=fail`, or a missing 02 event. Notes §4 and §9 record a first failing run for each (Inferred from the record; I did not re-run them).
- **Checks.** The implementer recorded these as **Observed** after the last code edit:
  - build, lint and type-check exit 0;
  - five full `npm test` runs, of which four had 0 failures and one had load time-outs in F-006 tests that passed alone;
  - `npm run probe`: `documentDoors=pass`, overall `incomplete` (F-043's doors are `not-tested`, accepted at G4);
  - `check_residency.py` and `check_graph_scopes.py` passed;
  - `check_traceability.py` fails only on the six carried IDs.

  **Not run by me:** I tried to run the changed test files with vitest, but this session's permissions refused it. I re-ran only the gate check and the baseline check.

## Sources used

| Path | Version / hash |
|---|---|
| `prompts/independent-review.md` | read in this session |
| `governance/prompts/reviews/E06-code-review.prompt.md` | v2.4.0 |
| `specs/007-document-store-connector/spec.md` (FR-006, FR-010, FR-035) | as at `bd66299` |
| `specs/007-document-store-connector/review/pr-feedback-1.md` | working tree |
| `specs/007-document-store-connector/implementation-notes.md`, `tasks.md`, `review/impact.md` | working tree |
| `governance/packs/007-document-store-connector/G6-pack.md` | working tree |
| `governance/baseline/BASELINE-MANIFEST.md` | `check_gate.py --baseline` PASSED |
