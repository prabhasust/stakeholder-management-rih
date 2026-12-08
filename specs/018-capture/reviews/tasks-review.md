# Independent review: tasks gate

Blocking findings: 4

Pass: 1. Feature F-018, 8 Dec 2026. Reviewed `tasks.md` and `analysis.md` against E05, the tasks list of
`prompts/author-self-check.md`, the spec, the test strategy and the design files.
Verdict: **Not ready**. Four rules could be broken in the build with every listed test still passing. Each fix is a few
lines in `tasks.md`. None changes the plan or the contract.

`check_gate.py --feature 018-capture --gate G3` passed (Observed). No tests were run, because nothing is built yet.

## Blocking

- `tasks.md` T039, T043, T045 (TS-21): **no test refuses a confirm that the user's access does not allow.** Nothing
  sends a team the user is not in, a level they are not cleared for, or `notes` or stakeholder views from a user without
  the column profile (FR-015, FR-042, FS-ACC-05, P7). TS-20 checks only that the screen masks the fields, and TS-27 only
  a note item. In F-016 the create decision and the hidden-text check sit in the door itself
  (`services/bff/src/api/interaction-write-doors.ts:142-145`, Observed), not in the writes that T043 extracts, so capture
  can miss both. T045 says only "F-016's rules".
  Fix: add the three direct-request cases to T039 (refused, logged, nothing saved, item still `new`). Name the F-006
  create decision and the hidden-text check in T045.

- `tasks.md` T039/T045 and T050/T051 (TS-21, TS-30, TS-36): **nothing tests what a confirm or an "Already recorded"
  close leaves behind.**
  (a) No test checks that the rate record turns `confirmed: true`. TS-36 reads only seeded history, so a build that never
  sets the flag passes, and real users would see their meetings as never confirmed (FR-027, FS-CAP-10). T051 does not
  mention the rate record at all.
  (b) No test checks that people, proposed fields, note text and shared identity are emptied on a confirmed or closed
  item (FR-020; `data-model.md` §2.2 and §2.3). Only dismissal is checked (TS-22).
  Fix: in T039 and T050, assert the emptied columns, and that `getMyCaptureRate` counts one more confirmed meeting after
  a confirm and after a close. Name both in T051.

- `tasks.md` T012, T022, T028, T038, T039, T060: **the constitution's kept-reply rule (P7) has no test** on the capture
  doors that keep replies. TS-04 and TS-21 prove only that a repeat gets the same reply. `analysis.md` H4 and the G4 pack
  report this, and it is still open.
  Fix: for `saveToCaptureInbox`, `addNotesToCaptureInbox`, `confirmCaptureItem`, `dismissCaptureItem` and
  `setCalendarMatching`: a repeat with the same key after the user loses the right is refused and logged, and the same
  key from another user gets no kept reply. Note that `once()` replays without deciding access
  (`register-write-doors.ts:96-103`, Observed), so each door must decide before calling it. Do not follow H4's door list
  as written: `runCalendarMatching` and `retryWaitingAttachments` take no Idempotency-Key. H4 also says no contract names
  `once()`, but the description at the top of `capture-bff.openapi.yaml` does.

- `tasks.md` T021, T023, T030: **the meeting proposal is not tested** (FR-011; Story 2 sc. 10). The people-matching test
  (TS-07) uses emails and one not-offered meeting. No test opens a meeting item and checks title, type "meeting", start
  and end, organiser and attendees with organisation, and unknown attendees. No test checks that the meeting's body is
  not stored (FR-019; P20). The store scan that threat T-12 promises is in no task: TS-24 checks the schema and TS-33
  the waiting rows.
  Fix: add a meeting-review case to T021 or T030 (CAP-C14), and a scan of the stored rows for the seeded body text after
  a save, a match and a confirm, for both email and meeting.

## Worth fixing

- Order, Phases 2 and 3: T005, T012 and T016 use answer-key cases (CAP-C13, C30, C36) that T019 and T020 create later.
  T009 says "T006 passes", but the shared `iCalUId` comes from `sys-021.json`, which has none today (Observed) and gets
  it at T020. T050's "attachments stored once" (TS-30) needs T055, in the next story. Fix: move T019 and T020 ahead of
  Phase 2's tests (they need T007's tables for the store seeds), or say in each task which assertions go green later.
- T039/T043: Story 3 sc. 19 says "View source" on a confirmed meeting reads unavailable. No test asserts it, nor
  `no_source` for a note, although T043 changes `source-view.ts`.
- T038/T039: no door-level test that another user's item id gets the missing-item 404 on `confirmCaptureItem` and
  `dismissCaptureItem` (Story 3 sc. 12). T005 tests the store. No test for `item_closed` (confirm, dismiss or source of
  a closed item) or for a stale `If-Match` on dismiss.
- T030/T053: the limits of threat T-18 are not all asserted: at most 20 meeting re-reads in 7 days, at most 10 files per
  retry request, and a second retry request answering `running`.
- T038, T077: these tests (TS-23, TS-44) assert an absence, so they pass before any code. Plant the fault and see them
  fail once, as T071 does. `tasks.md` "Rules that apply to every task" requires a failing run.
- T006: no data class filter test for CalendarPort 1.1.0's new `sharedIdentity` (E05 check 5). T004 has one for records
  only.
- T080: the sandbox note names parity for the calendar only (TS-46). FR-033 and Story 10 sc. 5 also need the
  record-store, mail and document contract tests run by a person. Add them, and threat T-25's registration check.
- `analysis.md` M1: do not offer "seeded rows carry §8 labels". G3-approved `data-model.md` §3 and TS-25 fix opt-in rows
  at `hub-wide` and `general`. Choosing otherwise at G4 would contradict the plan. Nothing needs deciding here beyond
  DEC-F018-27 itself.
- `analysis.md` M2, M3, M4: agreed. Name "Add person" in T049, and name FR-001, FR-038, FR-006 to FR-009, IT-06, "Add
  me" and meeting "View source" in T081's check.
- `analysis.md` states the critical count twice (lines 11 and 86). The self-check asks for one place.

## Assumed defaults for the approver

These follow the G3 approval and are not findings.

| Default | What ships |
|---|---|
| DEC-F018-27 interim | Calendar matching is built but off |
| DEC-F018-05 interim | No meeting can be saved by hand |
| DEC-F018-13 interim | No Outlook add-in, so no email can be saved from Outlook |
| OI-02, OI-10 | No app registration change; real-store owner rule not proved |
| T003 (**Proposal**) | A file removed from the email ends "could not be stored", counted, with one alert |
| T003 (**Proposal**) | New words for `matching_off` and for files not stored yet |

With these, only pasted notes and seeded items reach the inbox in a normal start.

## Checked and found sound

- Every TS-01 to TS-49 is named by a task, and test tasks come before their build tasks, apart from the order points
  above.
- The G3 bindings are carried: per-operation security and Spectral (T001, T002), and the four plan-review points (T003).
- The TS-49 arithmetic in T003 and T040 is right: 60, 60, 60, 60, 54 without a rate record, and 55 last with one.
- No task builds `readChosenEvent` or the add-in, or turns the matching switch on.
- No task writes a human-owned file. The CI change goes under `pipeline/proposed/`.
- No test is skipped or weakened without a recorded interim. Data comes from the generator; the 250-file mail port is
  the one named in the test strategy.
- Owner-only refusals at the store, role refusals at the doors, fail-closed access logging and the five fault modes each
  have a test task.

## Sources used

| Path | Version |
|---|---|
| `specs/018-capture/tasks.md`, `analysis.md` | Draft for G4 (working tree) |
| `specs/018-capture/spec.md` (read to the scope coverage table) | G2-approved |
| `specs/018-capture/test-strategy.md`, `data-model.md`, `threat-model.md`, `contracts/` | G3 |
| `.specify/memory/constitution.md` (P7) | Working tree |
| `governance/prompts/reviews/E05-test-adequacy-review.prompt.md` | 2.7.0 |
