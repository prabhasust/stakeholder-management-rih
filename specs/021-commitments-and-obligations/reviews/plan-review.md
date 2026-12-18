# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02, E03 and `prompts/author-self-check.md`, as pass 2: I checked each pass-1 finding and what plan gate feedback 1 changed (`review/plan-feedback-1.md`, `review/impact.md`). I did not re-read text that has not changed. G1 and G2 are relied on as recorded (`governance/approvals/021-commitments-and-obligations/G2.yaml`, dated 2026-12-09, spec hash `9c3694f2d906`). The G3 record does not exist yet, which is expected.

## First item: what changed in `spec.md` since G2
`checklists/spec-changes.md` SCH-01 to SCH-07 (as in pass 1), with SCH-03 and SCH-04 now carrying feedback 1: above general, a reminder carries reference and link only (no kind, no days, no title, no due date). This narrows G2 condition 1, which the G2 record approved in the wider form. It removes data and adds no scope. The person re-approves the spec at G3 (DEC-F021-12). I checked the narrowing is in FR-015, Story 4 scenario 11, SC-003, FR-032 item 10a, P-03 and the data table. "62" becomes "64" in item 11 and P-06; the other "62"s are in the old spec review.

## Pass-1 findings
| Finding | Status |
|---|---|
| Reminder kind/days above general | **Fixed.** `commitment-reminders.md` R-5 and `Reminder` make `kind`, `days`, `title`, `dueDate` null unless general. `data-model.md` §4 matches. The answer-key schema makes `kind` and `days` nullable. Test TS-16, threat T-10 and F1, ring-fencing and privacy P-02 are restated. The quickstart names both pack cases |
| Service read takes restricted titles | **Fixed in the documents.** `ReminderCommitment.title` is nullable; two-step read in `connector-impact.md`, ADR-F021-04, `commitment-reminders.md`, RS-23. Catalogue listing is still the owner's job before G4 (below) |
| WVR-PERF-01 "no new waiver" | **Fixed.** `plan.md` lines 187-196, 508 and 592-596 say the rule applies under the standing decision of 7 Dec 2026 and that the recorded waiver is pending with the owner. The proposed compensating control is marked for the owner |
| DEC-F021-01 open | **Decided** (option A, narrowed). FR-016 and TS-18 stay Open until the catalogue lists the use. Not blocking |
| Dates | **Fixed.** Plan date and G2 date are both 2026-12-09, matching `G2.yaml` |
| OpenAPI not machine-parsed; seed count not re-counted | Unchanged and not raised again; the first task parses the file (TS-01) |

## Blocking
- None.

## Worth fixing
- `spec.md` line 108 (Story 4 scenario 5) and line 312 (Reminder entity): both still say a reminder holds "reference, title, due date, the reminder kind and the recipients" with no "general only" qualifier. Scenario 11, FR-015 and SC-003 now say the opposite for commitments above general. A reader of scenario 5 alone would build the wide form. Fix: add "for a general commitment" to both, as FR-015 does.
- `connector-impact.md`: the proposed catalogue wording is the text the owner pastes into `integration-catalogue.yaml`. Until that is done, `commitment-reminders.md` and CR-F021-06 correctly mark FR-016 as not satisfied. Fix: the owner lists it before `tasks.md` is approved, so TS-18 is not written as blocked.
- `plan.md` and `open-items.md`: DEC-F021-13 stays "Open" for the waiver record only. Fix: the owner records WVR-PERF-01 with owner, expiry and compensating control, or accepts at G3 that it is pending.
- Repeated from pass 1: `G2.yaml` holds the conditions in `notes` and `conditions: []`; the plan reads them from the notes, which is reasonable.

## Checked and found sound
- All pass-1 sound items still hold; the feedback touched text only, and no new package, service, door or scope was added.
- The narrowing fails closed: a non-general reminder is reference and link only, and `mayOpen` still decides every recipient. The service reads no title, description or closure note for a non-general commitment.
- The answer-key schema requires `kind` and `days` but permits null, so the pack can express "no kind, no days"; `titleShown` stays a boolean.
- Human-owned files: `git status` shows only `specs/…`, and `docs/architecture/architecture.md`. No file under `governance/`, `AGENTS.md`, `.github/` or the catalogue was changed. The agent-context step was skipped.
- Feedback items 1 to 5 are all applied; items 4 (DEC-F021-02 to -12, -14, -15 accepted) are recorded in `plan.md`.

## Assumed defaults for the approver

| Item | Default (assumed, pending approval) |
|---|---|
| DEC-F021-05 | Navigation title "Commitments" |
| DEC-F021-07 | A user holding only Relationship Owner cannot own a commitment |
| DEC-F021-08 | The cancel reason is held in `closureNote` |
| DEC-F021-09 | Reopen empties the note and close facts; history keeps them |
| DEC-F021-10 | Order by due date; cap 1,000; limits 20, 20, 40, 200 |
| DEC-F021-11 | Pack 2.15.0 names and regeneration of the three stored "overdue" statuses |
| DEC-F021-12 | Approving G3 re-approves the changed `spec.md` |
| DEC-F021-14 | Message wording M-01 to M-23 |

The owner accepted these in feedback 1. None contradicts an approved source, weakens a control or adds scope.
