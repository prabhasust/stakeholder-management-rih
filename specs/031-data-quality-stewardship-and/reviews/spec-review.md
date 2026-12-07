# Independent review: spec gate

Blocking findings: 5

Pass: 1. Verdict: **Not ready**. Reviewed `spec.md` (SHA-256 `a47a159cc082`, matches the G2 pack), `clarifications-pending.md`, the checklist, the G02 draft and the G2 pack, using E01 and the specify list in `prompts/author-self-check.md`.

## Blocking

- **B1. `spec.md` FR-016, FR-019, FR-020 and "Integration touchpoints" (SYS-006 row: "read by the scheduled digest"): the digest needs a read of business records that is not approved.**
  - The digest runs with no user present.
  - `integration-catalogue.yaml` SYS-006 allows one such use of Dataverse: the directory sync writes internal people, "nothing else". SIM §3.2 says CON-08 acts as the signed-in user, and does not list it among the service connectors.
  - NFR-SEC-A11 and D19 require every service use to be listed with its reason.
  - The spec also does not say how "the recipient's access" is known with no token (F-006 D2 reads roles, scopes and clearance from the token), or how restricted and ring-fenced reads by the job are logged (FS-ACC-08, NFR-SEC-L01). No open item or flag mentions any of this.

  Fix: raise it as a decision for the product owner and security lead. The options include:
  - an approved, listed, read-only service use, with the catalogue change made by a person;
  - building the digest when the user opens it, as the user. This changes FS-DQ-05 delivery.

  State the access source and the logging rule as requirements, and cite NFR-SEC-A11 and D19 in the coverage table.

- **B2. `spec.md` Q1, FR-022, "Data and classification" and the touchpoint rows for CON-02 and CON-04: the default sends data classes that the target is not approved to receive.**
  - The spec allows text "at most sensitive" for mail **or Teams**, and makes Teams the default channel (Q5).
  - `integration-catalogue.yaml` SYS-003 (Teams) allows `general` only. Stakeholder names are `general-personal`.
  - NFR-INT-08 and NFR-INT-13 forbid passing data to a system not approved for it.
  - SYS-002 (mail) allows up to `sensitive`.

  Fix: limit the Teams text to what `general` allows (for example counts and a link, Q1 option D for Teams), or record that a person must change the catalogue before F-032. Add NFR-INT-08 to FR-022.

- **B3. `spec.md` Q2, Story 1 scenario 6, FR-003, and `review/G02-...md` option A: the "counts only" interim is not neutral.**
  - A count per record type over all records without a steward counts records the hub administrator may not open, including restricted and ring-fenced ones.
  - The spec forbids this elsewhere ("not even a count", FR-019). F-014 FR-002 says no surface may count a record the user may not open.
  - The administrator's own token returns no business record, so producing the count needs another unapproved service read (see B1).
  - The G02 draft says option A leaves F-006 unchanged. It does not.

  Fix: make the interim option C (the administrator sees nothing until G02 is decided; stewards and the S&E lead see the list). Otherwise put the real cost of option A in the G02 report (which records are counted, who reads them) for the security lead to decide now, not before G5.

- **B4. `spec.md` FR-001, FR-003, FR-004, FR-007, FR-009, FR-012, FR-025: internal people are not dealt with.**
  - Every requirement says "person", so it includes the client's own staff.
  - F-014 (G2 decision 1, FR-023, Story 7 scenario 5) gives internal people the hub-wide scope, directory fields only, no owners, and refuses any user change.
  - As written, a steward cannot be assigned to them: no scope update right covers them, and changes are refused. They would fill "No steward", which breaks "exactly 12". Every colleague with no interaction in 60 days would be flagged stale, and all four measures would count them.
  - "Mover" is also undecided. The spec says "moves to another unit"; F-009's movers are group and scope changes.
  - Nothing says when Moved or Left goes back to Active (a rejoiner, or a mover who is still a current colleague and is now flagged stale for good).

  Fix: say whether internal people are in or out of stewards, review dates, the contact-age stale rule, completeness and currency (recommended: out of all of them, with only the Moved or Left mark). Define which directory change sets Moved and what clears it. Update the FR-025 counts to match.

- **B5. `spec.md` Story 6 scenario 2, FR-017, FR-018: the digest content cannot be built or put in the answer key as written, and no question covers it.**
  - "Changes ... to the people and organisations" does not say what a change is: field edits, owner or steward changes, recertification, status, or linked commitments, issues, risks, positions and documents. Nor does it say where the change history comes from.
  - "New confirmed interactions" and "confirmed in the last 7 days" need a confirmation date. `interaction.schema.json` has only `occurredAt`, plus the common `createdOn` and `modifiedOn`.
  - "Overdue commitments" does not say which statuses are finished. `commitment.status` is free text, and F-014 Q2 left "which values count as open" to F-021 to F-024, none of which is built.

  Fix: add a clarification with a default that lists the change kinds, names the date that makes an interaction "new", and states the commitment statuses that stop it being overdue or due. Note the hand-off to F-021.

## Worth fixing

- **NFR-DAT-09 is claimed more widely than it is met** (coverage table, A-02, P-01).
  - Only steward and stakeholder-owner parts are reassigned.
  - A leaver's interactions and documents have no carrier at all. The roadmap entries for F-021 to F-023 do not carry leaver reassignment.
  - F-009 P-01 asked for open commitments, owned relationships and drafts, for leavers **and movers**, for the manager. The spec drops most of that without saying so.

  Fix: mark the ID "covered in part", list what is dropped, and name a carrier for each part. The approver confirms.
- **Baseline figures are missing from FR-025 and the coverage table.**
  - SYN §9.4 "Unverified migrated records: 14": the page builds the Unverified list, and the pack plan holds only a few unverified records.
  - SYN §9.4 "Commitments due this week: 6, of which 2 overdue": this feeds the digest.
  - SYN §9.5 "Stakeholder with no primary owner: 6".

  Fix: add each, or mark it out of scope with its carrier.
- **SC-002 and Story 2 scenario 2, "the seeded data steward".** SIM §6.2 has two data stewards, one per scope, and FR-025 spreads the 12 over both scopes. One steward therefore cannot be shown all 12. Fix: name which steward, and give the expected count per user.
- **Story 9 scenario 1** says "every minimum in FR-022". It means FR-025.
- **FR-014** is garbled: "person, organisation, position title, ...; organisation, organisation type, ...". Fix: write "person: organisation, position title, ...", and the same for each type.
- **Due today against overdue.** FR-005 lists a review "on or before today" as due. The position flag, FR-017 and FS-POS-07 say "past" or "overdue", and FR-025 counts one due on T among the "overdue" 9. Fix: say whether a record due today is overdue, for the list, the flag and the digest.
- **Requirements with no acceptance scenario for part of them:**
  - FR-006: recertify from the record page; refusal on an archived record.
  - FR-020: start by `tick`.
  - Edge cases A-10 (settings unreadable) and A-11 (two recertifications at once).
- **Story 8 scenario 4 and FR-022.** The fixed line "1 restricted item changed" is wrong for a restricted item that is overdue or due next. Fix: give wording for each section.
- **Integration touchpoints.** If the schedule or `tick` goes through SYS-007 / CON-09 (F-012), list it.
- **F-032 hand-over.** Story 8 scenario 5 cites the `features.yml` F-032 entry, which mentions neither the digest nor mail, and F-032 does not depend on F-031. OI-02 covers the brief; add the dependency to it.

## Assumed defaults for the approver

| Q | Default applied | Reviewer's view |
|---|---|---|
| Q1 | F-032 sends; mail or Teams text holds up to `sensitive` | Leaving sending to F-032 is sound. The Teams content is B2 |
| Q2 | Hub administrator sees counts only (interim) | B3 |
| Q3 | Steward holds Data Steward; Data Steward or S&E Lead assign; Data Steward recertifies | Sound, apart from internal people (B4) |
| Q4 | Local pack holds 9, 12, 5, 3 and the boundary cases | Sound, but figures are missing (see above) |
| Q5 | Owner or steward stakeholders; 7 days back and ahead; Teams, Monday | Sound for windows and day. Teams default is affected by B2; content is B5 |
| Q6 | No issue review date; no recalculation; completeness lists as settings | Sound |

## Checked and found sound

- G1 and the baseline hashes pass (`check_gate.py --gate G1`, `--baseline`, run in this review). The G2 pack hashes for `spec.md`, the clarifications and the checklist match the files.
- FS-DQ-01 to 06, FS-NOT-05, FS-POS-07, the §5.4 defaults (6 months, 3 months, 60 days) and the Monday 7:00 am default are carried correctly. FS-DQ-05 is honestly marked "covered in part".
- The FS-DQ-01 against F-006 FR-006 difference was found and raised, not silently decided.
- Out of scope is stated (FS-R2-03, R2-14, PRI-05). Nothing brings in CRM, media or portals, and nothing is sent outside the organisation. The AI flag "No" is consistent with FR-023.
- Per-viewer stale flags (FR-008) and re-applying access when the digest is opened (FR-021) protect hidden records.
- No `[NEEDS CLARIFICATION]` markers were left, and the open items for the schema changes (OI-03, OI-04) have owners and a gate.
- Not checked: the traceability script was not run, and the hashes in "Sources used" were not all recomputed.
