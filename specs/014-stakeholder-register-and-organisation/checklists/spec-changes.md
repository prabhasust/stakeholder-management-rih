# Spec changes made at the plan stage — F-014

**Ready for review.** Every change below was made to `spec.md` at the plan stage, as the G2 approval record
(`governance/approvals/014-stakeholder-register-and-organisation/G2.yaml`, 2026-12-04, notes) requires: "the plan
stage writes them into spec.md (FR-006, FR-008, FR-012, FR-014, FR-023, FR-030, FR-031, A-08) as its first step,
before designing, and lists spec.md under 'Plan documents updated'". The G2 record covers the spec at SHA-256
`58622277dd98…` (commit `d66aa01`). The changed spec's hash is in
`governance/packs/014-stakeholder-register-and-organisation/G3-pack.md`. Each line names the G2 decision it applies.
Where the agent chose wording beyond the decision's text, the line says **Agent wording** so the approver can check it.

| # | G2 item | Where in `spec.md` | Change |
|---|---|---|---|
| SCH-01 | All | Clarifications, new "Session 2026-12-04 (G2 approval)" | Records decisions 1 to 4 and where each is applied |
| SCH-02 | Decision 1 (internal people) | FR-006 | A new external person or organisation takes the user's scope and level; an internal person carries the hub-wide scope and sensitivity "general" |
| SCH-03 | Decision 1 | FR-014 | Internal people are not stakeholders for FR-012 to FR-014: no primary or secondary owner, no relationship assignment, no owners on page or card; responsible person is the paired hub user, none until a pair exists |
| SCH-04 | Decision 1 | FR-023 | Sensitivity "general"; the hub-wide internal scope every signed-in hub user may read but not change; directory fields only (name, position title, unit, work email, work phone); the F-006 change-request rule if no such scope exists; responsible person as SCH-03 |
| SCH-05 | Decision 1 | Story 7 scenario 5 (new) | Any user who may view business records in either scope finds an internal person with sensitivity "general", directory fields only, no owners, the paired hub user as responsible person; every change or archive by a user is refused |
| SCH-06 | Decision 1 | FR-030 item 10 | The expected internal person carries the hub-wide scope, "general", directory fields only, no relationship assignment, the paired hub user as responsible person |
| SCH-07 | Decision 1 | FR-031 | The answer key records, per internal person, its scope, level, fields, no owners, its responsible person, and that every seeded user who may view business records finds it and may not change or archive it |
| SCH-08 | Decision 1 | SC-007; SC-003 ("0 internal people have an owner") | Measures added for SCH-02 to SCH-05 |
| SCH-09 | Decision 2 (duplicates and hidden organisations) | Terms paragraph ("top organisation") | Top organisation is worked out, for a given user, over the organisations that user may open, as FR-020 shows them |
| SCH-10 | Decision 2 | FR-008 | Same rule in the requirement: an organisation the user may not open never makes two people "the same organisation" |
| SCH-11 | Decision 2 | FR-020 | The D14 confirmation now also covers the duplicate warning |
| SCH-12 | Decision 2 | FR-030 item 5; Story 2 scenario 9 (new); SC-002 | Duplicate case whose only shared ancestor is hidden; expected: no warning |
| SCH-13 | Decision 2 | FR-031 | Duplicate outcome "worked out over the hierarchy as that user sees it" (**Agent wording**) |
| SCH-14 | Decision 3 (A-08 settled) | A-08; Assumptions table row A-08 | "Reviewer note … may instead" removed; A-08 marked settled with decisions 2 and 3; the "ACT Government" effect restated as a fact for users who may open the root |
| SCH-15 | Decision 4 (primary owner) | FR-012 | Only a user whose update right covers the stakeholder by scope (SRIH S&E Lead, SRIH Data Steward) may assign or change the primary owner; an SRIH Engager and an SRIH Relationship Owner are refused even on a stakeholder they own. Secondary owners: any user who may update the stakeholder. Naming SRIH Relationship Owner as refused applies FS 2.2 "Owned stakeholders" (not "by scope") under decision 4 (**Agent wording**, decision 4 names only the Engager) |
| SCH-16 | Decision 4 | Story 3 scenario 9 (changed), scenario 10 (new); SC-003 | Refusal by scope rule; Engager who owns the stakeholder refused; SC-003 counts Engager and Relationship Owner primary changes as 0 |
| SCH-17 | Decision 4 | Actors and access rows Engager, Relationship owner, S&E lead, Data steward | Who may change a primary owner, and who may add or end secondary owners |
| SCH-18 | Decisions 1 and 4 | Scope coverage rows FS-REG-05, FS-REG-06 | Scenario ranges and decision references updated |

### Plan gate feedback 1 (5 Dec 2026)

`review/plan-feedback-1.md` records decisions for the coordinator agent acting for the product owner. The changes it
needs in `spec.md`:

| # | Feedback item | Where in `spec.md` | Change |
|---|---|---|---|
| SCH-19 | Item 1 (DEC-F014-12), item 3 (DEC-F014-13) | Clarifications, new "Session 2026-12-05 (plan gate feedback 1)" | Records both decisions and where each is applied; says FR-012, FR-021 and Story 3 sc. 9 text is unchanged and how they are met |
| SCH-20 | Item 1 | FR-014 | Only a user who may assign a primary owner under FR-012 may name another at create; any other user, including SRIH Engager and SRIH Relationship Owner, names only themselves (**Agent wording** of the decision) |
| SCH-21 | Item 1 | Story 3 sc. 7; SC-003; Actors and access row Relationship owner | Sc. 7 refuses an SRIH Engager or SRIH Relationship Owner naming another at create; SC-003 counts that as 0; the Actors row says the Relationship Owner names only themselves |
| SCH-22 | Item 3 | Data and classification, new row | Organisation earlier name (public) and date of rename (general), a new field |
| SCH-23 | Item 14 | A-01 | Records seed count corrected to 7 organisation rows and 8 person rows, counted from `data/synthetic/seeds/sys-006.json` (distinct ids), the same count as research R-15 |

Not changed: the "Gate status" line (filled only by an approval record), and every requirement not named above.

### Plan gate feedback 2 (5 Dec 2026)

`review/plan-feedback-2.md` needs **no change** to `spec.md`:
- FR-020 stays as written ("MUST confirm before G3"). The compliance owner and the security lead record the D14
  confirmation in the G3 approval record (item 2, option (a)); plan OI-F014-10 is due at G3. The earlier note here,
  that plan feedback 1 item 16 moved the confirmation to G5, is withdrawn.
- Removing the history door (item 1) leaves FR-012, FR-021, FR-025 and Story 3 sc. 9 as written: they are met from
  the owner assignments, the stored earlier name and the CON-08 history-values contract test. The Clarifications
  line for DEC-F014-13 ("the raw history is shown to the SRIH Compliance Reviewer only") still holds: no other user
  sees it, and no F-014 door returns it.

### Plan gate feedback 3 (5 Dec 2026)

`review/plan-feedback-3.md` needs **no change** to `spec.md`. Filling the history values only for a separate audit
call context (CR-F014-01 part B, RS-19, TS-44) is design; it makes the DEC-F014-13 Clarifications line ("the raw
history is shown to the SRIH Compliance Reviewer only") enforced rather than relied on, and leaves FR-012, FR-021,
FR-025 and Story 3 sc. 9 as written.

### Tasks gate feedback 1 (5 Dec 2026)

`review/tasks-feedback-1.md` blocking item 1 records DEC-F014-15 (coordinator agent for the product owner). The
changes it needs in `spec.md`:

| # | Feedback item | Where in `spec.md` | Change |
|---|---|---|---|
| SCH-24 | Blocking 1 (DEC-F014-15) | Clarifications, new "Session 2026-12-05 (tasks gate feedback 1)" | Records the decision: "each person of the cast" in FR-029 is the government cast only (40, SYN 9.1); client staff become internal people only through the directory sync, one per hub user account in the identity seed (F-009's membership record); the Local people count reconciles on the government population |
| SCH-25 | Blocking 1 (DEC-F014-15) | FR-029 | "one person record for each person of the government cast"; client staff not seeded as person records, internal people only through the sync (FR-023); src adds SYN 9.1 and DEC-F014-15 (**Agent wording** of the decision) |

Not changed: FR-023, FR-011, SC-007 and SC-011 (they already say "exactly one" internal person per account, made by
the sync, and "Local pack counts reconcile within 5%"), and every requirement not named above.
