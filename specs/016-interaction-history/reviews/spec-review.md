# Independent review: spec gate

Pass: 2

Blocking findings: 0

Relied on: G0 and G1 pass (`check_gate.py`, run in this session); baseline hashes match (`--baseline` passed). `spec.md` SHA-256 starts `5e899892bce6`, equal to the G2 pack. G2 itself was not checked (it is the gate under review).

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: archive and soft delete misstated (A-06, Story 3 sc. 10, FR-014, BRU-10 row) | **Fixed.** A-06 now cites FS 2.2 (S&E Lead "Soft delete", Data Steward "Archive") and BRU-10. FR-035, Story 11, SC-013 and FR-031 item 14 are added. Story 3 sc. 10 now limits itself to hard delete. Hard delete is never offered. |
| Q6 "Owned stakeholders" reading | Fixed. Q6 is in `clarifications-pending.md` with options A and B and a default; FR-014 and Story 3 sc. 12 apply it. |
| One sentence: only a draft's owner reads or updates a draft | Fixed in FR-014, FR-019, FR-020 and Story 4 sc. 7. |
| Future-dated draft shows in "Upcoming and overdue" for its owner only | Fixed in FR-009 and Story 8 sc. 3. |
| Pack holds overdue commitments for the Story 8 test | Fixed and checked: `data/synthetic/seeds/sys-006.json` holds 3 commitments with `srih_status` "overdue". FR-031 item 10 adds the generator step for upcoming ones. |
| Proposed glossary terms (access probe, canary sweep, one start command) | Fixed. Each is defined in FR-011 or FR-029 and listed under "Terms used". |
| A-05 (F-013 Story 5 text not in checkout) | Unchanged by decision. The approver compares it. |

## Blocking
None.

## Worth fixing
- `spec.md` Story 11 sits before Story 10 in the file, and SC-013 sits before SC-012. Numbering is out of order but nothing is broken. Fix: reorder when next edited.
- `spec.md` Story 3 sc. 10 and Story 11 sc. 10 state the same hard-delete rule. Harmless; Story 3 sc. 10 could point to Story 11 instead.
- `spec.md` FR-035 lets the restoring role "list the interactions it archived or soft deleted in its scope". This is a labelled Proposal and a new surface, so the plan must add it to the ring-fencing test pack and canary sweep (FR-011 already says every surface this feature adds must be). The plan should name it.
- `spec.md` FR-035 and Story 11 sc. 4: "only the role that took the action can reverse it" means a person who changes role cannot restore their own earlier action. This is a decided consequence of review pass 1; the plan should say how the role is recorded.

## Assumed defaults for the approver (not blocking)
| Q | Default applied | Contradicts a source or weakens a control? |
|---|---|---|
| Q1 | The block holds any dated kind; interactions are upcoming, never overdue | No |
| Q2 | Three action places filled by F-021 to F-023; unfilled places hidden | No |
| Q3 | System entries supported by the block; none added here | No |
| Q4 | Confirmed interactions stay editable by users with an update right, audited, never back to Draft | No |
| Q5 | An organisation's timeline includes all units below it, each interaction once | No |
| Q6 | "Owned stakeholders" means interactions of stakeholders the Relationship Owner owns, plus interactions they own | No. It is the literal reading of FS 2.2. The narrower option B is stated. |

Q1 to Q5 were accepted at pass 1. Q6 is new and pending.

## Checked and found sound
- The pack counts (11 stories, 35 FRs, 3 NFRs, 13 SCs) match the file.
- FR-035 and Story 11 match FS 2.2: soft delete for S&E Lead only, archive for Data Steward only, both "in scope", with no hard delete, as BRU-10 supports. Drafts are covered: only the owner may archive or soft delete, and only when the owner holds one of the two roles (Story 11 sc. 6 and 7).
- Archived and soft-deleted interactions leave every surface and stay in the change history. The restore list is the one exception, shown to the acting role only.
- The new FR-031 item 14 has matching answer-key coverage in FR-032, and SC-013 is measurable.
- The fixes did not change FR-001 to FR-034 in a way that conflicts with each other. The draft rule reads the same in FR-007, FR-014, FR-019, FR-020 and Story 4.
- Every cited baseline ID has a Scope coverage row, including the corrected BRU-10 row.
- No technology choices are made in the requirements. Out-of-scope items are named with carrying features (A-07).
- Governance flags are answered, and each "yes" names its assessment. Touchpoints use SYS and CON ids; no direct web-to-service call and nothing is sent outside the organisation.
- Manifest decisions 1 to 6 are applied. No `[NEEDS CLARIFICATION]` marker remains (`assumed=6 open=0`).
