# Clarifications pending — F-014 Stakeholder register and organisation structure

Raised at specify, 2026-12-04, with no person available. Defaults were the most restrictive, cheapest
to reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3).

**All five are now decided** by spec gate feedback 1 (`review/spec-feedback-1.md`, 2026-12-04: product
owner; also security lead and architect under WVR-001). That file is the written decision for Q1 to Q5.
No `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line is left in `spec.md`.

## Q1 — Which identity writes internal people to the record store when no user is present?

**Why it mattered**: FS-REG-05 says the client's own people are created from the directory and cannot be
created by hand, and FS-DM-09 says "the directory sync keeps the pair in step". D19 and NFR-SEC-A11 allow
work with no user present, naming "directory sync", to use a service identity with the least permission,
"listed with its reason in the connector inventory". SIM 3.2 and the integration catalogue (SYS-006
`acts_as`) listed CON-08 as acting only as the signed-in user. Constitution P6 allows a listed,
least-privilege service identity.

| Option | Answer | Implications |
|---|---|---|
| A | A listed service identity with the least permission: create and update people of type Internal only, nothing else | Matches D19, NFR-SEC-A11 and P6. Needs the catalogue and SIM 3.2 entries (human-owned) |
| B | Each user's own internal person is created as that user, at their first sign-in | Does not meet "sync from the directory" |
| C | A hub administrator runs the sync as themselves | Weakens F-006 FR-006 |

**Decided: A** (spec feedback 1 item 1). The service identity may create and update people of type
Internal only, nothing else, and is refused to user tokens. The catalogue owner has added this use to
SYS-006 `acts_as` on the base branch; it reaches this branch when the base is merged in before the plan
gate. The SIM 3.2 inventory text is updated by its owner at the next baseline refresh (carried to G7);
D19 already allows the use. **Applied** in FR-023, Story 7 scenario 4, SC-007, Integration touchpoints,
Actors and access, Scope coverage (D19, NFR-SEC-A11, constitution P6), P-01.

## Q2 — Which record page sections does this feature fill?

**Why it mattered**: FS-REG-09 asks for one page with details, owners, roles seen, timeline, open
commitments, issues, risks, documents and latest assessment. The timeline belongs to F-016, and
commitments, issues, risks, documents and assessments to F-021 to F-025.

| Option | Answer | Implications |
|---|---|---|
| A | F-014 fills details, owners and roles seen, and shows read-only lists of linked items; timeline (F-016) and latest assessment (F-025) are added by their features | Useful page at once; no opinion field |
| B | Details, owners and roles seen only | Thin page until five later features merge |
| C | Every section | Duplicates F-016 and brings in opinion fields |

**Decided: A, changed** (spec feedback 1 item 2):
- (a) The record page lists the linked commitments, issues, risks and documents the user may open, each
  with its stored status and date and no "open" filter; documents show document type and document date,
  not status. Which values count as "open" is defined by F-021 to F-024, each of which may then add the
  filter.
- (b) An organisation's page, card, linked lists and "last contact" are worked out over the people of the
  organisation and its units that the user may open, as A-06 does for the people list. This is an
  assumption owned by the product owner (A-06).
- (c) Roles seen is shown on a person's page only, not on an organisation's page.

**Applied** in FR-001, FR-003, FR-004, FR-017, Story 1 scenarios 3 and 6, A-06, FR-031, Scope coverage
row FS-REG-09.

## Q3 — Does this feature build the administrator's screens for groups, roles and classifications?

| Option | Answer | Implications |
|---|---|---|
| A | F-014 builds the screens and the behaviour | F-034 must reuse them |
| B | F-014 delivers the behaviour; F-034 builds the admin screens | One admin area |

**Decided: B.** Spec feedback 1 is the written decision for Q1 to Q5 and changes nothing here; the
independent review found the default sound. **Applied** in FR-026, Story 9, Scope coverage rows
FS-REG-08 and FS-ADM-01.

## Q4 — Who may confirm an unverified record?

| Option | Answer | Implications |
|---|---|---|
| A | Any user holding SRIH Data Steward who may update the record | Matches FS 2.2; works for records with no named steward |
| B | Only the record's named steward | Depends on F-031 |
| C | Any user who may update the record | Weakens "a steward confirms" |

**Decided: A.** Spec feedback 1 is the written decision for Q1 to Q5 and changes nothing here; the
independent review found the default sound. **Applied** in FR-025, Story 8 scenario 2.

## Q5 — Is the primary relationship owner the responsible person?

| Option | Answer | Implications |
|---|---|---|
| A | Yes: the responsible person is always the current primary owner | One accountable person; "own" rights follow ownership |
| B | No: two independent fields | Confusing; the owner may lack "own" rights |

**Decided: A** (spec feedback 1 item 3), with these effects:
- (i) the creating user is the primary owner by default, and a user whose create right is "own"
  (SRIH Engager) may only name themselves;
- (ii) secondary owners get no "own" rights;
- (iii) only a user who may update the stakeholder may change its primary owner, and the change is audited.

**Applied** in FR-012, FR-013, FR-014, Story 3 scenarios 5, 7, 8, 9, SC-003, Actors and access.

## Other decisions in spec feedback 1

- Item 4 (units): a person in a unit points at the unit record; the duplicate check treats two people as
  in the same organisation when they share the same top organisation, units included. Applied as A-08,
  FR-007, FR-008, FR-019, Story 2 scenario 3, FR-030 item 5. A Reviewer note in A-08 flags the effect of
  an "ACT Government" root record.
- Item 5: "the name that applied on the day" (SYN 7.4, SYN-ORG-04) is carried by F-016. Applied in
  FR-021 and the Scope coverage row.
- Item 6: FR-020 uses the most restrictive form; D14 confirms it. Applied in FR-020, Story 5 scenario 4,
  SC-005.
- Item 7: Actors rows restated. Item 8: terms marked "Proposed for the glossary". Item 9: NFR-001
  measurement labelled Proposal.

assumed=0 open=0
