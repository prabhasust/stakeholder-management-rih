# Impact of plan gate feedback 1 (F-021)

**Ready for review.**

Changed by the feedback (spec changes are also in `checklists/spec-changes.md`, SCH-03):

| Artifact | Why |
|---|---|
| `spec.md` (FR-015, Story 4 sc. 11, FR-032 item 10a, SC-003, Data table, P-03; "62" → "64" in item 11) | Above general, a reminder carries reference and link only. This narrows G2 condition 1, which the G2 record approved in the wider form (kind kept). G3 re-approves the spec as changed (DEC-F021-12) |
| `contracts/commitment-reminders.md`, `contracts/commitment-answer-key.schema.json`, `data-model.md` §4 and §8 | `Reminder.kind` and `days` become nullable; `ReminderCommitment.title` is nullable (two-step read) |
| `test-strategy.md` (TS-16, TS-18), `quickstart.md`, pack cases `COM-REM-SENSITIVE`, `COM-REM-RESTRICTED` | Expected content is reference and link only |
| `connector-impact.md`, ADR-F021-04, `research.md` R-05, CR-F021-01 part F, CR-F021-06, `docs/architecture/architecture.md` | DEC-F021-01 option A, narrowed: two-step read |
| `threat-model.md` (T-10, T-11, F1), `ring-fencing-residency.md`, `privacy-assessment.md` P-02 | Controls and tests restated |
| `plan.md`, `checklists/open-items.md` | Decisions DEC-F021-02 to -12, -14, -15 recorded as accepted; plan date and G2 date; WVR-PERF-01 wording |

Downstream, not yet existing: `tasks.md` and `analysis.md` do not exist at this gate. The answer key and pack
(`COM-REM-*`) are built at implement and must follow the nullable `kind` and `days`.

Reviewer notes:
- The plan date was 2026-12-08, before the G2 record (2026-12-09). It is now 2026-12-09.
- `integration-catalogue.yaml` is not edited by the agent. DEC-F021-01 is decided, but the owner's listing is still
  needed before G4; FR-016 and TS-18 stay Open until then.
- (Tasks gate feedback 1 is recorded at the end of this file.)
- WVR-PERF-01: the plan says the speed rule applies under the owner's standing decision of 7 Dec 2026, and that the
  recorded waiver (owner, expiry, compensating control) is pending with the owner. I added a proposed compensating
  control in the plan for the owner to confirm or change.

# Impact of tasks gate feedback 1 (F-021)

Changed: `tasks.md` (103 tasks; T098, T099, T106 to T109 added) and `analysis.md` (regenerated; critical count 0, stated once).

Still to change by a person at the next plan edit (the tasks gate edits `tasks.md` only):
- `test-strategy.md` TS-18, `plan.md` DEC-F021-01 and Summary 5, `checklists/open-items.md`: they say the reminder read is blocked until listed. The catalogue now lists it (two-step, read only), and `tasks.md` builds it.
- `plan.md` WVR-PERF-01 wording: the waiver is approved, not pending.
- `plan.md` documentation tree: add `sandbox-handoff.md`, `runbook.md`, `release-notes-draft.md`.
- `spec.md` FR-015: `notRemindedCount` is an answer-level count (owner accepted). Whether to log a spec-change entry is the owner's call; no spec text was changed here.

Reviewer note: the new task numbers are not in phase order (T085 and T106 sit in Phase 2). Renumbering all earlier tasks would break every cross-reference, so their IDs are unchanged.

# Impact of pr gate feedback 2 (F-021, 10 Dec 2026)

Changed: the source and tests under review (see `implementation-notes.md`, "Round 2 of the code gate"), and three new plan documents: `architecture/CR-F021-12-links-to-commitments-skip-the-interaction-read.md`, `architecture/CR-F021-13-has-hidden-links-takes-a-commitment.md`, `architecture/ADR-F021-08-timeline-store-call-budgets-raised-to-measured.md`.

Other features' files this round touches (each in a change request; a person re-approves at the code gate):
- F-006 `services/bff/src/access/access-reads.ts`: a new optional `ReadOptions` (CR-F021-12). Callers that do not pass it behave as before.
- F-016: the person and organisation timeline store-call budgets (8 and 14 become 10 and 11, ADR-F021-08); the overlay contract `specs/016-interaction-history/contracts/record-store-hidden-links.openapi.yaml` gains one path for a commitment, and the port `hasHiddenLinks` takes an optional table (CR-F021-13).
- F-005 connector `hasHiddenLinks` and the records mock route (CR-F021-13).

Still to change by a person at the next plan edit:
- `plan.md`, `data-model.md` section 7 and `research.md` R-12 say `madeTo` takes "hidden or none" from `hasHiddenLinks`: now true as written. `plan.md` lists the change requests and ADRs: add CR-F021-12, CR-F021-13 and ADR-F021-08.
- F-016 `nfr-verification-plan.md` NFR-PERF-10: person 10, organisation 11.
