# spec gate feedback #2

Spec feedback 1 (coordinator agent, acting for the product owner under the overnight delegation of 4 December 2026). This is the written decision for Q1 to Q5, A-03, A-06 and every finding in reviews/spec-review.md. Revise spec.md so that no "assumed - pending review" line is left and the only open item is the catalogue entry in decision 1, written as an open item (not a [NEEDS CLARIFICATION] marker in an FR). This is the only spec reject: apply everything below in this round. Every choice below keeps or strengthens a control; none adds a data class, credential, scope, cost or service identity.

Blocking findings:
1. Q1 (data classes for SYS-015, SYS-024, SYS-019): PARK the approval itself. Approving data classes edits integration-catalogue.yaml (human-owned) and is a data-handling decision for the architect and compliance owner. Do not decide it here. In the spec: take the catalogue as it stands (data_classes empty = none approved, so every field is held back, NFR-INT-08). Record one open item OI for the architect and compliance owner, carrying the Q1 options and the reviewer's recommended option B (simulated and sandbox only; live needs a fresh NFR-INT-02 decision), due before G3 (plan). Remove the [NEEDS CLARIFICATION] from FR-013; FR-013 says: a field is passed only to a target whose catalogue entry lists its class; until the entry exists, IT-69, IT-116 and IT-117 are expected to hold every field back. Keep P-01 as a Proposal only.
2. Residency of SYS-015 and SYS-019 (catalogue shows a placeholder, not Australia): add it to the OI in decision 1 for the catalogue owner. In FR-013 and Story 5 scenario 4, state that a connector whose target location is unrecorded or a placeholder is refused when it is enabled (constitution P7, SIM-MCK-11, NFR-INT-08). Never treat the placeholder as Australia.
3. SYS-024 restricted content (FR-006, Story 2 scenario 1, FR-013, P-01): the most restrictive option. CON-20 replies leave out `restricted` and `opinion` content even where the web app would show it to that user. Change FR-006 and Story 2 scenario 1 to say so, and say the answer key (FR-032) and the canary test (Story 2 scenario 4) record this.

Worth fixing, decided:
4. FR-028: say "each stakeholder organisation (not Evoenergy)" so the count is exactly 10 accounts; 40 contacts stay.
5. A-03 and A-06: add both to clarifications-pending.md as questions with options, mark them "(assumed - pending review)" no longer needed: decide them as written here. A-03: the app client has no down, slow or throttled faults in this feature. A-06: "two" means at least two records that one user may not see and another may. Keep both as assumptions in the spec and list them in the defaults table.
6. FR-025, FR-034, SC-006, Story 5 scenario 4: for CON-19 and CON-21 the filter test checks what the connector passes to the hub from a reply the test supplies (as in Story 1 scenario 4); for CON-20 it checks the reply to the app client. The planted items are fixtures inside the test, not new seed items in the pack (FR-030). Reword SC-006 so it is not true by default.
7. FR-007 and Actors table: cite NFR-SEC-A11 and the connector inventory (D19) as well, and note the catalogue owner makes that entry.
8. FR-008, FR-018, Story 3: define "handed on" as "returned to the caller of the read operation". The record of handed-on identifiers is the only thing kept.
9. Governance flags, REG-003: name the privacy assessment for this feature as the one to be drafted before G3 (privacy-impact skill), covering contacts' work details and submitter names.
10. Story 1 scenario 2 and FR-028: use the same wording, "at least two access-plant records".
11. Q2 to Q5: the recommended defaults stand as decided (Q2 option B, Q3 option A, Q4 option A, Q5 option A).

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
