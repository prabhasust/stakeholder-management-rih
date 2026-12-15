# Clarifications pending — F-034 Administration

These questions were raised at specify on 2026-12-04, when no person was available to answer them.

**All six are decided: Q1 to Q5 by spec feedback 1, Q6 by spec feedback 3.** Spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04), written by the
coordinator agent acting for the product owner under the overnight delegation of 4 December 2026, is the
written decision for Q1 to Q5: option A for each. `spec.md` now carries each answer as "Decided, spec
feedback 1"; no `[NEEDS CLARIFICATION]` marker and no `(assumed - pending review)` mark is left.
The options below are kept as the record of what was weighed.

Spec feedback 2 (`review/spec-feedback-2.md`, 2026-12-05) repeats feedback 1 word for word; the same
decisions stand. They were made by a delegated agent, not a person, and the approver confirms them by
approving G2. Feedback 2's "Anything else" rule (apply the most restrictive option and record it as an
assumption) settles one new question, Q6, raised by the independent review's blocking finding. It is
applied in `spec.md` as assumption A-08, not as a person's decision.

Spec feedback 3 (`review/spec-feedback-3.md`, 2026-12-05; headed "Spec feedback 2" in its own text) is
from the same coordinator agent under the same delegation. It replaces the re-issued copy of feedback 1,
keeps every feedback 1 decision except item 8, which it narrows, and decides Q6 (option A). `spec.md`
now carries Q6 as "Decided, spec feedback 3". The approver confirms it by approving G2.

Still for a person: the F-034 entry in `features.yml` names only "FS section 6.19". Q1's decision adds
the access-report page, so a person updates that brief (the agent does not edit it).

## Q1 — Does F-034 add the access-report page and a Compliance Reviewer navigation item? (DECIDED: A)

**Why it matters**: F-008 built the access report behind a door and has no page for it. F-008's
decision D-Q4 (option A, product owner, 2026-12-01) reads: "F-034 (Administration) adds the page that
shows the access report; a person adds this to F-034's brief." The F-010 spec (D5) and the roadmap's
F-034 line repeat it. The F-034 brief in `features.yml` still says only "FS section 6.19". FS §9.3 has
no navigation item for audit or access reports. So today the SRIH Compliance Reviewer sees Home only.
That role is given "Audit, access reports" in FS §2.2, and FS-ACC-10's acceptance needs an access report.

| Option | Answer | Implications |
|---|---|---|
| A | Yes. F-034 adds a page that shows F-008's access report for a chosen period, and adds an "Access report" item for the SRIH Compliance Reviewer (under Care, next to Admin). The page offers F-008's export | Closes the F-008 and F-010 hand-offs. Adds a security-class surface (D14) and a navigation item outside FS §9.3, and adds a story to this feature. A person updates the brief |
| B | No. A small new feature, or F-036, carries the page | F-034 stays to its brief. The Compliance Reviewer has no page until that feature lands |
| C | Yes, the page only, reached from the Admin area by the Compliance Reviewer | Avoids a new navigation group, but mixes a reports surface into a configuration area that the Compliance Reviewer cannot otherwise open |

**Recommended option**: A, because it carries out the product owner's decision F-008 D-Q4.

**Decision (spec feedback 1, item 1)**: option A. F-034 adds an "Access report" page that shows F-008's
access report for a chosen period, with F-008's export, and an "Access report" navigation item under
Care for the SRIH Compliance Reviewer only. The page reads only through F-008's existing door; it adds no
new data and no new export path. The ring-fencing assessment (D14) covers it. The draft story is now
User Story 9 in `spec.md`, with FR-035, FR-036 and SC-011.

**Applied as an assumption (A-07, most restrictive)**: F-008 publishes no export of the access report
(its contract has only `GET /v1/security/access-report`). So the page shows an export control only once
F-008 publishes one, and F-034 builds none. Reviewer note: an export now would be a change request on
F-008, not an F-034 path. Spec feedback 2 repeats "with F-008's export"; F-008 still publishes none, so
A-07 is kept and the approver confirms it at G2.

Owner: product owner, with the security lead. Still for a person: update the F-034 brief in `features.yml`.

## Q2 — What may the hub administrator see in the usage report and on the success measures page?

**Why it matters**: FS-ADM-03 and FS-ADM-04 say administrators see usage and success measures. FS §2.2
gives the Hub Administrator configuration rights only and "no access to restricted records by default".
F-006 D5 puts what each role may read into classes: business record, report, configuration and
technical. Usage and measures are counted from business records in every scope and level, so a split
that is too fine could point to a single restricted record. Showing who was not active also amounts to
monitoring staff, which is a privacy question (NFR-PRV-02, DC-09).

| Option | Answer | Implications |
|---|---|---|
| A | Whole-hub totals only: counts and percentages, no names, no records, no split by scope, sensitivity, organisation or person. "N of M pilot users active". A change request on F-006 adds a record kind for totals | Most restrictive. Meets FS-ADM-03 and FS-ADM-04 as written. An administrator can't chase a named inactive user from the hub |
| B | As A, plus a list of the pilot users not active in the week, by name | Lets the administrator follow up, but is a person-level view of staff activity. Needs a stronger privacy case |
| C | Totals split by scope and sensitivity | More insight, but a split can isolate a ring-fenced or restricted record (REG-001) |

**Recommended default**: A. **Decided, spec feedback 1: A.** Applied in FR-020, FR-022 and FR-028, Story 5 scenarios 3 and 4, and Story 6 scenario 8.
Owner: product owner, with the security lead and compliance owner.
If B is chosen, FR-020 and FR-022 change, and the D12 assessment covers a named list. If C is chosen, the D14
assessment must show that no cell reveals a record.

## Q3 — Does "groups" mean stakeholder groups? Does the admin area change F-006's access settings?

**Why it matters**: FS-ADM-01 lists "roles, groups". FS-REG-08 says "stakeholder groups, roles and
classifications", and FS §5.2 has a Stakeholder Group table. F-006 holds directory-group mappings as
access settings, in the same Setting table, and protects them with checks: fail closed, refusal of a
self-grant, impact preview and restore (F-006 FR-012, FR-028, FR-031; F-049). A generic settings
editor that reached those rows would go round F-006's checks.

| Option | Answer | Implications |
|---|---|---|
| A | "Groups" means stakeholder groups. The admin area never shows or changes access settings, and its setting door refuses them. They stay on F-006's doors | Most restrictive. No control weakened. The hub administrator still has no screen for access settings (carried to the next replanning, P-02) |
| B | As A, plus an access-settings section in the admin area that calls F-006's own doors and shows F-006's impact preview | Gives the administrator a screen. Adds a security-sensitive screen that the brief does not name, overlapping F-049 |
| C | "Groups" means directory-group mappings | Conflicts with FS-REG-08 and FS §5.2. Stakeholder groups would then have no editor |

**Recommended default**: A. **Decided, spec feedback 1: A.** Applied in FR-001, FR-013, Story 3 scenario 7, Story 4 scenario 4 and SC-010.
Owner: product owner, with the security lead.

## Q4 — Does F-034 build the editing of AI field modes listed on screen S18?

**Why it matters**: FS §9.4 S18 lists "AI field modes", and NFR-MNT-01 includes them in what
administrators change. Their requirements, FS-AIG-01 and FS-AIG-02, are in FS §6.15, which F-019
carries. Manifest decision 1 says Auto mode is not built in this build.

| Option | Answer | Implications |
|---|---|---|
| A | No. The admin area keeps a section that F-019 fills. A section no feature fills is not shown. F-034 stores no AI field mode | Matches the F-013 "slot" pattern. There is one owner for AI controls, and no AI behaviour is added here |
| B | F-034 builds the editor for Off and Suggest, and F-019 makes AI honour it | The S18 screen is complete sooner, but F-034 then owns part of FS §6.15, and both features change the AI controls |

**Recommended default**: A. **Decided, spec feedback 1: A.** Applied in FR-031 and Story 7 scenario 2. Owner: product owner.

## Q5 — Where does each success measure's value come from?

**Why it matters**: FS §11 names, for each measure, where it is measured: FS-CAP-10 (F-018), FS-ASK-01
(F-028), FS-BRF-01 (F-030), FS-COM-01 (F-021), FS-ACC-06 (F-019, F-028) and FS-ADM-03 (this feature).
F-034 depends on no feature in `features.yml`, so most of those features may not be merged when it is.
Two measures are judgements that a person makes: the six-week answer "checked as accurate" by a named client reviewer (the name is not repeated here; in the pack "who checked" is an invented seeded user, FR-027, FR-033),
and the permission tests. Constitution 1.4.0 P3 forbids a second definition of a shared measure.

| Option | Answer | Implications |
|---|---|---|
| A | F-034 works out "Use" and "Commitments" from records. Capture rate, briefing time and the AI-lines part of AI trust use the owning feature's published definition, showing "Not measured yet" and naming the feature until it is merged. The six-week check and the permission-test result are entered by the hub administrator as a kept, logged result | No second definition. The page works from day one and fills in as features merge. One small write is added: the manual results |
| B | F-034 works out every measure itself from records | Complete at once, but duplicates F-018's and F-030's definitions (P3) |
| C | Only "Use" is shown. The page shows the other measures as targets only | Simplest, but fails FS-ADM-04's acceptance, "each measure against its target" |

**Recommended default**: A. **Decided, spec feedback 1: A.** Applied in FR-025 to FR-027, and Story 6 scenarios 4 to 7.
The "Commitments" measure is also decided (spec feedback 1, item 2): every commitment in state Open,
In progress or Done (FS §8.4) that is not archived; Cancelled is left out. The same words are in FR-025,
Story 6 scenario 4, the Key Entities and the answer key.
Owner: product owner.

## Q6 — Where are interaction types and the state of rating-scale values held? (DECIDED: A, spec feedback 3)

**Why it matters**: FS-ADM-01 names interaction types and rating scales, and FS-ADM-02 says values are
retired, not deleted. F-005's data model has no interaction-type table (only the `srih_interactiontype`
field on an interaction) and holds each rating scale as one setting row whose value is its list of names
(**Observed**). So an interaction type's active state and "internal only" mark, and a scale value's
active state, have nowhere to be held. The spec said "no schema change"; for these lists that was not
true (independent review, pass 2, blocking). AGENTS.md requires an ADR and a G3 change request for a
schema change.

| Option | Answer | Implications |
|---|---|---|
| A | Keep FS-ADM-01's scope. Where these are held is change request CR-03 on F-005, with an ADR, decided at G3. "No field is added" is stated for roles, stakeholder groups, topics and categories only | FS-ADM-01 is met in full if CR-03 is accepted. No schema change happens without the ADR and a person's G3 decision |
| B | Take interaction-type editing and rating-scale retirement out of F-034, and name the feature that carries them | No change to F-005 now, but FS-ADM-01 and FS-ADM-02 are met only in part, and a person must name the carrier |
| C | Hold them inside the existing setting rows, with an encoding of the state in the value | No schema change, but the encoding is defined by no approved source, and old interactions keep only a text type |

**Recommended default**: A, because it keeps the baseline scope and leaves the storage decision to a
person at G3. **Applied as assumption A-08** (spec feedback 2, "Anything else": most restrictive option,
recorded as an assumption) in FR-001, FR-002, Story 1 scenarios 1 and 5, Story 2 scenario 7, the Key
Entities, the Data classes table and CR-03.

**Decision (spec feedback 3, items 1 to 3)**: option A.
1. Scope stays as FS-ADM-01 names it: interaction types (add, rename, retire, reinstate, "internal only"
   mark) and retiring a rating-scale value remain in F-034.
2. Their storage is change request CR-03 on F-005, next to CR-01 and CR-02: a place to hold interaction
   types (name, active, internal only) and the active state of each rating-scale value, decided at G3
   with an ADR. The spec states the need and the CR; the plan proposes the design. Existing data must keep
   reading: today's `srih_interactiontype` text and the `srih_setting` scale values migrate without loss.
3. Feedback 1 item 8's "no field is added to F-005's tables, so there is no schema change" is narrowed to
   roles, stakeholder groups, topics and categories. CR-03 is a schema change needing an ADR (AGENTS.md).

Applied in FR-001, FR-002, Story 1 scenarios 1, 5 and 10 (10 is the migration check), Story 2 scenario 7,
Story 8 scenario 1, the Key Entities, the Data classes table, A-08, Q6 and CR-03. A-08 is now a decision.
If a person refuses CR-03 at G3, that person decides where these parts go.
Owner: product owner (decision, confirmed by approving G2); tech lead with the product owner (CR-03, G3).

## Decisions table

| Question | Decision (spec feedback 1; Q6 spec feedback 3) | Why | What would change under another option |
|---|---|---|---|
| Q1 | A: "Access report" page and navigation item for the Compliance Reviewer (Story 9, FR-035, FR-036) | Carries out F-008 D-Q4 | B: no page here. C: the page reached from Admin |
| Q2 | Whole-hub totals only; no names | Most restrictive; FS-ADM-03 and FS-ADM-04 are met as written | B: a named list and a D12 case. C: a split by scope and level, with a D14 proof |
| Q3 | Stakeholder groups; access settings not touched | Keeps F-006's controls whole | B: an access-settings section through F-006's doors. C: a conflict with FS-REG-08 |
| Q4 | A section that F-019 fills | One owner for AI controls | B: F-034 edits Off and Suggest |
| Q5 | Use and Commitments computed here; the rest from their owners or manual results | No second definition (P3) | B: duplicate definitions. C: FS-ADM-04 is not met |
| Q6 | A (spec feedback 3): scope kept; storage is CR-03 on F-005, a schema change with an ADR, at G3; existing data migrates without loss | Keeps FS-ADM-01's scope; no schema change without the ADR and a person's G3 decision | B: out of scope, carrier named by a person. C: an encoding no source defines |
