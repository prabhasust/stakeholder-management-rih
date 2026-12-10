<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — `specs/024-documents-and-correspondence/uat.md`

**Status: Needs input.** DRAFT by the agent. The feature is not built far enough to run these (27 of 108 tasks ticked at the second convergence). People run them after the Phase 12 and open tasks are done, and only the business owner signs. Steps are outlines from `spec.md` user stories; the persona names and test data come from the F-024 synthetic pack (Phase 3, not yet generated). **ASSUMPTION:** each scenario is refined against the story's Acceptance Scenarios (`spec.md` lines 48, 101, 143, 166, 185, 203, 227) once the pack and the answer key exist.

## Scenarios
| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-024-01 | US1, FR-001 to FR-005 | Staff user with edit rights on a record | Open a record, choose to upload, pick a file, give a title and type, submit | The document appears in the record's documents tab with its labels; sending the same upload again adds nothing | Synthetic record and file from the answer key |
| UAT-024-02 | US1, FR-003, FR-004 | Same | Upload a file that is too large, of a disallowed type, or with the labels service down | A clear refusal or a "label not applied" state with a retry; no half-saved document | Refusal cases of FR-027 item 12 |
| UAT-024-03 | US2, FR-011 to FR-015, FR-022 | Users in each role and scope | Open the documents tab and a document page for records they may and may not see | Only permitted documents are listed and opened; order is newest first; masked or hidden otherwise | Seeded users and records |
| UAT-024-04 | US2, FR-017 | Any user | Follow a document source from an assistant answer or "View source" | Opens the hub document page, not the raw store address | Incoming-link cases |
| UAT-024-05 | US3, FR-009, FR-010 | Staff user | Link one document to a second record and to a person, then end a link | Links show on both sides and respect scope and sensitivity; an unlike-scope link is refused | `DOC-MULTI` |
| UAT-024-06 | US4, FR-007, FR-008 | Staff user; hub administrator | Tag a document with an active type and topic; administrator edits the lists | Retired values are not offered; list changes are logged | Settings pack |
| UAT-024-07 | US5, FR-016 | Key users | Open "Edit in Microsoft 365" from a document page | Link shows only for users who may edit and opens in a new tab (sandbox only) | Sandbox tenant files |
| UAT-024-08 | US6, FR-018 to FR-021 | Responsible person; S&E Lead; Data Steward | Hand a document over; remove one as each role; read the history | Hand-over and removal follow the role rules (soft delete versus archive); every write has a history row | Removal and history cases |
| UAT-024-09 | US7, FR-027, FR-028 | Test lead | Run the answer-key replay | Every case has an entry and passes; nothing outside tests loads the key | Document answer key |

## Results (filled by the people who ran them)
| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-024-01 to 09 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).
