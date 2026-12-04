# Spec changes made at the plan stage — F-013

**Ready for review.** Every change below was made to `spec.md` at the plan stage, as the G2 approval record
(`governance/approvals/013-record-screens-framework/G2.yaml`, 2026-12-04) requires: "the plan stage applies them to
spec.md before planning (approving the plan gate re-approves the spec as changed)". The G2 record covers the spec at
SHA-256 `169a5981ac32…`; the changed spec's hash is in `governance/packs/013-record-screens-framework/G3-pack.md`.
Nothing here is the agent's own decision: each line names the G2 item it applies.

## Mandatory changes (G2 conditions)

| # | G2 item | Where in `spec.md` | Change |
|---|---|---|---|
| SCH-01 | Condition 1 (blocking 1: FS-ACC-08, DC-08, F-006 port) | FR-032 | Each read door runs F-006's merged read sequence (decide, store call, `canSee` and masking, `loggedReadOf`, `AccessLog.write`), reusing F-006's code with no second logging path; one entry per request for restricted, ring-fenced or opinion-field reads; fail closed with `log_unavailable`; General-only reads as F-006 holds them. Sources FS-ACC-08, DC-08 and the F-006 port added |
| SCH-02 | Condition 1 | Story 6 scenario 6 (new); SC-011 (new) | A restricted read is logged once; with the log unwritable the read is refused with `log_unavailable` and returns no value |
| SCH-03 | Condition 1 | Scope coverage | New rows FS-ACC-08 (rule carried by F-006) and DC-08 |
| SCH-04 | Condition 1 | Data and classification row "Records returned by read doors"; Integration touchpoints row SYS-006 | `sensitive` and `restricted` added to the data classes |
| SCH-05 | Condition 2 (blocking 2: Q2 option a) | FR-028; Story 4 scenario 12; Clarifications; "Other flags for plan"; Assumptions row Q1 to Q5 | No generic write door; no merged write door is used; F-006's scope-change door is not the proving ground; Story 4 scenarios 2 to 11 proved through the started system's records mock at the backend-for-frontend level, recorded as a P10 gap carried to F-014's first write door |
| SCH-06 | Condition 3 (smaller feature) | User Story 5; FR-029; FR-040; FR-041; Key Entities "Framework answer-key entry"; coverage rows FS §9.4, FS-INT-04, design reference §1.3, SYN-TIM-01; governance flag "Adds a surface" | Story 5 and FR-029 moved to F-016 (identifiers kept, marked moved); timeline answer-key entries and timeline pack items removed; the record page keeps a timeline slot (FR-016) |

## "Worth fixing" items decided at G2

| # | G2 item | Where | Change |
|---|---|---|---|
| SCH-07 | Idempotency key, request identifier and cursor are class general; a cursor carries no query text | Data and classification | Class changed from `security` to `general`; the cursor rule stated |
| SCH-08 | List view state is general-personal | Data and classification; Key Entities | Class changed to `general-personal`; table-or-cards choice added to the view state |
| SCH-09 | The list block offers a user toggle between table and cards (FS §9.4 S3) | FR-008; Story 2 scenario 13 (new) | Toggle added with a scenario |
| SCH-10 | Timeline entries keep a place for people and role chips | User Story 5 (moved note) | Handed to F-016 with the timeline (condition 3) |
| SCH-11 | The record header shows status as a pill (design reference §5 decision 1) | FR-016; Story 3 scenario 1; coverage row design reference §5 decision 1 | Status pill added to the header |
| SCH-12 | The list block keeps places for personal filters, charts and Excel export (F-027, F-033) | FR-011; coverage row FS §9.8 | Places added; a place no feature fills is not shown |
| SCH-13 | Cite SYN-TIM-01 for T | FR-041; coverage row SYN-TIM-01 | T is now used only by the timeline items that moved; SYN-TIM-01 is cited where they are handed to F-016 |
| SCH-14 | Show that F-005's `searchRecords` supports a one-table, chosen-fields search, or raise a CR; restate the 10,000 cursor limit | FR-012 | 10,000 limit restated; the plan raises CR-F013-01 on F-005 (`plan.md`, `architecture/CR-F013-01-record-store-port-sort-and-table-search.md`) |
| SCH-15 | Label new terms "Proposed (glossary)" | Terms used | Relabelled |
| SCH-16 | Cite NFR-UX-02 | NFR table; coverage row NFR-UX-02 | Added; device matrix carried by F-010 and F-036 |

## Accepted proposals carried in (G2 "Carry into the plan")

| # | G2 item | Where | Change |
|---|---|---|---|
| SCH-17 | "Why can I see this?" slot in the action bar (roadmap X2, BI-17) | FR-043 (new); Story 3 scenario 9 (new); Assumptions row P-01; coverage row BI-17 | Slot only; content by a later feature |
| SCH-18 | Keyboard command palette hook (Ctrl+K) (roadmap X1, BI-04) | FR-044 (new); Story 3 scenario 10 (new); Assumptions row P-02; coverage row BI-04 | Hook only; capture actions by F-034 or later |

## Changes made at the tasks stage (G3 decisions)

| # | G3 item | Where | Change |
|---|---|---|---|
| SCH-19 | Item 4 (DEC-F013-01): Story 4 proof widened to scenarios 2 to 11 through the records mock, accepted | Clarifications, "G2 decisions" Q2 bullet | "scenarios 9 and 11" made "scenarios 2 to 11", matching FR-028 and Story 4 scenario 12. This widening was the plan's reading of G2; the approver accepted it at G3 |

## Defaults confirmed (no text change beyond the Clarifications session)

Q1 A, Q3 A, Q4 A, Q5 A, A-03 and A-04 are confirmed by the product owner at G2. The Clarifications section records
them in a new session "G2 decisions".

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/013-record-screens-framework/G2.yaml` | 2026-12-04 | see G3 pack |
| `specs/013-record-screens-framework/reviews/spec-review.md` | Pass 1 | see G3 pack |
| `specs/013-record-screens-framework/spec.md` | before the change | `169a5981ac32` |
