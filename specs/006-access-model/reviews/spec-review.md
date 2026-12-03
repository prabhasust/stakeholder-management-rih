# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed `spec.md` as revised after spec gate feedback 1 and 2 (decisions D1 to D5), against `E01-spec-review.prompt.md`, the specify list in `prompts/author-self-check.md` and my pass-1 review. G0 and G1 pass (`check_gate.py --gate G1 --feature 006-access-model`, **Observed**: GATE CHECK PASSED, waiver WVR-001 noted). G2 was not checked, as it is the gate under review.

## Pass-1 findings

| Pass-1 finding | Status | Where it is now |
|---|---|---|
| Blocking 1: link scope contradicted the F-005 rule | **Fixed** | FR-014 and SC-008 now use the F-005 link rule with the composite scope `network-and-retail-facing` (D1). Story 3 scenario 5 gives a result for each link, and the new scenario 5a tests a link whose person stays in the old scope. Story 2 scenario 10 and the edge cases agree. |
| Blocking 2: two sources of truth for group membership | **Fixed** | D2 and FR-032: Entra groups from the token are the only source. FR-012, FR-031, the Key Entities and Story 3 scenarios 1 and 9 now say that the administrator edits only the mappings, not membership. |
| 39 vs 45 accounts not recorded | **Fixed** | D4, FR-019, Story 5 scenario 1 and SC-017 keep the larger set (43 observed), mark the extra accounts and record both baseline counts. |
| Export rights of reviewer, administrator and support admin undefined | **Fixed** | FR-004 sorts record kinds into four classes. Story 1 scenario 11 and SC-017 test them. |
| Unit of a logged read | **Fixed** | One entry per request, with a count (D5). FR-016, Story 4 scenarios 1 to 3 and SC-016. |
| Log failure vs the administrator's settings repair | **Fixed** | FR-017 and FR-028 carve out the repair under D5. Story 4 scenario 10 covers settings changes and scope or sensitivity changes. |
| F-012 job actions | **Fixed** | FR-025, A-09 and Story 6 scenario 2 map them to `edit` on configuration. The elevation part stays on the stand-in until F-008. |
| Graph permission and throttling | **Fixed (no longer applies)** | D2 removes the per-request directory call. The SYS-001 touchpoint row says so. |
| FR ordering | **Fixed** | FR-028 to FR-032 now come after FR-027. |
| NFR-002 had no test | **Fixed** | Story 1 scenario 16 and SC-015. |

## Blocking
None. I found no change that would build the wrong thing or weaken a control. The changes of this round conflict with no approved source that I checked.

## Worth fixing
- `spec.md` FR-017 / FR-028 / FR-031: the repair carve-out says only that a repair may complete without its log entry. It does not say that FR-031 (no self-grant) still applies, or that the repair is limited to making the settings readable and complete. While the settings are broken and the log is down, a repair could in principle also change a mapping that grants the administrator's own account access, and no entry would be blocked. Fix: add one sentence to FR-028 saying that FR-031 and FR-012's owning-team check still apply during a repair, and add the case to Story 4 scenario 10 or Story 3 scenario 9.
- `spec.md` FR-034: "every change of ... a user's mapping" is left over from the earlier design. Under D2 the hub holds no per-user mapping. Fix: change it to "a group mapping".
- `spec.md` Story 3 scenario 1 says a change reaches "users whose next token carries that group". FR-012 and SC-005 say "the next request". For a mapping change that is applied per request, the second is correct for users who already hold the group. Fix: make scenario 1 say "next request".
- `spec.md` FR-020 asks for "one user holding each of the nine roles alone", but the same sentence says the relationship owner is held with engager. Fix: say "each of the nine roles, the relationship owner together with engager".
- `spec.md` Sources used does not list `review/spec-feedback-2.md`, which the Status line cites. Fix: add it.
- `spec.md` FR-038 and Story 4 scenario 14: the receipt for a refused read of a nonexistent record has to name a record identifier in the log entry. The spec says the receipt is identical, but not that the entry's "record" field is also the same kind of value for a nonexistent record. This is for the plan, but one line in the scenario would remove the doubt.

## Assumed defaults for the approver (`(assumed - pending review)`)
Confirming these is done by approving G2. None contradicts an approved source, weakens a control or adds scope, so none is blocking.

| Q | Default applied | Note |
|---|---|---|
| Q1 | Log restricted reads, ring-fenced-scope reads and opinion-field returns; other reads go to Microsoft 365 audit | Now one entry per request (D5) |
| Q2 | Only an S&E lead changes scope or sensitivity; children and links follow | Link scope now by D1 |
| Q3 | Engager, Relationship Owner and S&E Lead hold the column profile | Placeholder (FS O3) |
| Q4 | "Own" is the responsible person; "shared" grants nothing | Restrictive |
| Q5 | Hub log part of "who saw what" here; Microsoft 365 join in F-008 | Consistent with F-008 |
| Q6 | Fail closed when settings are unreadable; administrator can repair | See the first worth-fixing item |
| Q7 | Totals, facets and cursors over visible records only | Restrictive |
| Q8 | Reads of the log are logged | Restrictive |
| Q9 | Administrator cannot grant their own account access | Now judged on the groups in the administrator's token |
| A-09 | Job actions are `edit` on configuration | Product owner to confirm |
| P-06 | Role identifier strings; `permission.change` for scope changes; receipts limited to logged decisions | The reviewer note on FR-038 is a sound narrowing |

## Checked and found sound
- **Pack matches files (Observed)**: the SHA-256 values in the G2 pack for `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` equal `shasum -a 256` of the files now. `grep` counts 0 `[NEEDS CLARIFICATION]` markers.
- **Decisions D1 to D5 are applied with owner and date** and are kept apart from the assumed defaults. The one deviation (FR-038 receipts limited to logged decisions) is flagged as a reviewer note for the person to widen.
- **Decisions are consistent across the spec**: D1 appears in FR-014, scenarios 5 and 5a, Story 2 scenario 10, the edge cases and SC-008. D2 appears in FR-001, FR-012, FR-032, Story 1 scenario 15, Story 3 scenarios 1 and 9, the SYS-001 row, SC-012 and the glossary of key entities. D5 appears in FR-004, FR-006, FR-016, FR-017 and SC-017.
- **Numbers from SIM §6.2 are restated** (20 engagers, 14 and 6, 8 relationship owners, and so on to 39 accounts, with the 43 observed).
- **Every requirement has an acceptance scenario and a success criterion.** New FR-033 to FR-038 map to Story 4 scenarios 12 to 14, Story 6 scenarios 3 and 5, SC-016 to SC-019.
- **No technology choices in requirements.** Touchpoints use catalogue ids (SYS-006/CON-08, SYS-001/CON-01, the `SecurityEventSender` port).
- **Governance flags are answered** and each "yes" names its assessment. No flag decides whether a legal obligation applies.
- **Scope is clear**: AI context rules (F-019) and document rules (F-007) are out of scope, as are nothing-sent-outside and the customer CRM.
- **Sandbox-only platform checks** (FR-037, SC-019) say "not run", never a pass, until a person runs them.
