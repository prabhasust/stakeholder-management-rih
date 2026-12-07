# Impact of spec feedback 1 — F-034 Administration

Ready for review

Feedback: `review/spec-feedback-1.md` (2026-12-04). This note lists what the spec change touches beyond
`spec.md` and `clarifications-pending.md`.

## Downstream feature artifacts

No `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md` or `tasks.md` exists yet for
F-034, so none is invalidated. The plan stage must carry:

| Spec change | What the plan must do |
|---|---|
| Story 9, FR-035, FR-036, SC-011 (access-report page, Q1 A) | Add the page and the Care navigation item for the Compliance Reviewer only; read through F-008's `GET /v1/security/access-report`; D14 covers the page; access probe and door inventory include it |
| A-07 (no export until F-008 publishes one) | No export control. If the product owner wants an export now, raise a change request on F-008, not an F-034 path |
| FR-017 `admin.action` | Raise CR-02 on F-006 (sender gains `admin.action`, SIM v1.5 §5.2) at G3, next to CR-01 |
| FR-017, FR-003 change log | Change log read by the SRIH Compliance Reviewer only; values are configuration-class (precedent F-006 FR-012) |
| FR-001, FR-002 | Only FS §5.2 fields; no new column on F-005's tables, so no schema change and no ADR for it. Status rating scale: no new values |
| FR-004 | Parent-in-same-list and cycle rule for stakeholder groups, topics and categories |
| FR-010 | Setting kinds include minutes and fixed text (replaced only as a whole); upper limits stated in the plan |
| FR-019 | Usage report shows Accepted, Edited, Rejected; "accepted (including edited)" = Accepted + Edited |
| FR-025 | Commitments = Open, In progress, Done, not archived; Cancelled left out. Use with M = 0 shows "No data for this period", "Not measured yet" |
| FR-033 | Generator adds commitments in each FS §8.4 state (one archived), one migrated legacy commitment without a due date, manual results with an invented "who checked", and reuses F-008's access-report pack entries |

## Other features and files (for a person)

| Item | Owner | Action |
|---|---|---|
| `features.yml` F-034 brief | Product owner | Add the access-report page (Q1 A) to the brief; the agent does not edit it |
| F-006 | Tech lead, security lead | CR-01 (totals record kind) and CR-02 (`admin.action` event type), both at G3 |
| F-008 | Product owner, security lead | Only if an export is wanted now: change request for an export door (A-07) |
| F-010 | — | No change: the shell already draws navigation by role (F-010 FR-006, F-006 FR-007) |
| `governance/packs/034-administration/G2-pack.md` | Agent | Updated to match the files as left |

# Impact of spec feedback 2 — F-034 Administration

Feedback: `review/spec-feedback-2.md` (2026-12-05). It repeats feedback 1 word for word, so every row above
still stands. One more change was made, under feedback 2's "Anything else" rule, to answer the blocking
finding of `reviews/spec-review.md` pass 2.

## Downstream feature artifacts

Still no `plan.md`, `tasks.md` or other plan-stage file for F-034, so none is invalidated. The plan stage
must also carry:

| Spec change | What the plan must do |
|---|---|
| A-08, CR-03 (FR-001, FR-002, FR-005; Story 1 scenarios 1 and 5; Story 2 scenario 7) | Propose where interaction types (name, active state, "internal only" mark) and the active state of each rating-scale value are held. Write the ADR and raise CR-03 on F-005 at G3. Plan no build of these two lists until CR-03 is decided. If it is refused, the product owner names the carrying feature and the spec's interaction-type and scale parts move there |
| NFR-INT-11 coverage row now "Out of scope" (sandbox evidence by a person, F-036) | Nothing new: the plan already runs in simulated mode only |
| FR-035, Story 9 scenario 2 restate the retention period (seven years by default, F-008 D-Q10) | Use F-008's retention setting; do not add a second one |

## Other features and files (for a person)

| Item | Owner | Action |
|---|---|---|
| F-005 | Tech lead, product owner | CR-03 with an ADR at G3 (A-08), next to CR-01 and CR-02 on F-006 |
| F-016 | Tech lead | Note only: if CR-03 changes how an interaction's type is held, F-016's interaction recording reads it from there |
| A-07 (export) | Product owner, security lead | Feedback 2 repeats "with F-008's export"; confirm A-07 at G2 or raise a change request on F-008 |

# Impact of spec feedback 3 — F-034 Administration

Feedback: `review/spec-feedback-3.md` (2026-12-05; headed "Spec feedback 2" in its own text). It decides
Q6 (option A) and narrows feedback 1 item 8. Assumption A-08 is now a decision.

## Downstream feature artifacts

There is still no `plan.md`, `tasks.md` or other plan-stage file for F-034, so none is invalidated. The
feedback 1 row above for "FR-001, FR-002" ("no new column on F-005's tables, so no schema change and no
ADR for it") now holds for roles, stakeholder groups, topics and categories only. The plan stage must also carry:

| Spec change | What the plan must do |
|---|---|
| A-08, Q6, CR-03 decided (FR-001, FR-002, FR-005) | Interaction types and rating-scale retirement stay in F-034. Propose the design for holding interaction types (name, active, internal only) and the active state of each rating-scale value. CR-03 is a schema change: write the ADR and raise CR-03 on F-005 at G3. This replaces the feedback 2 row's "if it is refused ... move there": if a person refuses CR-03 at G3, that person decides |
| FR-001 migration, Story 1 scenario 10 | Plan a migration of today's `srih_interactiontype` text and the `srih_setting` scale values (`statusRating.scale`, `sentiment.scale`) to the CR-03 storage, without loss. Add a test that compares types, scale values and the count of records for each value before and after |
| Story 8 scenario 1 | The answer key gains the count of records that carry each interaction type and scale value |

## Other features and files (for a person)

| Item | Owner | Action |
|---|---|---|
| F-005 | Tech lead, product owner | CR-03, a schema change with an ADR, at G3. Same owners; now a decision, not an assumption |
| F-016 | Tech lead | Note only: once CR-03 lands, F-016's interaction recording reads the type from the CR-03 storage |
| `governance/packs/034-administration/G2-pack.md` | Agent | Updated to match the files as left |
