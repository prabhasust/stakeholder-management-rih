# Feature Specification: Local Data Pack at Full Size and Name Screening

**Feature Branch**: `sdd/F-048`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-048 - Local data pack at full size and name screening. Create the feature with --number 48 --short-name local-data-pack-at. Describe WHAT is wanted and why, never how it is built. Brief: Carried from F-003, which delivered the generator and a starter seed only. Build the Local data pack at the size the Synthetic Data Specification section 9.1 sets (10 organisations, 40 people, 150 interactions and the rest of that row), with the distributions of section 9.3, deterministically. A reconciliation test reads the required counts from one table taken from the specification and fails beyond 5 percent (SYN-CHK-08). Name screening (SYN-SAF-02): no real office-holder list is available for this build (baseline manifest, decision 5), so the feature builds the screening and proves it against a test list of invented office-holder names kept with the tests: exact matches, partial matches and collisions are rejected and regenerated. The generator also accepts a real list supplied by a person as a local file that is never committed. The pack records which kind of list it was screened against. A pack screened only against the test list is marked "screened against a test list only" and reports itself as not cleared for a client showcase. The Pilot pack of section 9.2 is not part of this feature; it grows as later features add the data their requirements need. Out of scope: The Pilot pack at section 9.2 volumes. Committing any real person's name. Any production data."

**Source abbreviations used below**: SDS v1.3 = Synthetic Data Specification v1.3 (`governance/baseline/synthetic-data-spec.md`); SIM v1.5 = Integration Simulation Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; Manifest decision N = "Decisions for this build" row N in `governance/baseline/BASELINE-MANIFEST.md`; Brief = the F-048 input above (`features.yml` entry F-048, 2026-12-01).

## Clarifications

### Session 2026-12-01

- Headless clarify run (no person available; `prompts/clarify-headless.md`), focus: security. Five security questions were raised, Q9 to Q13 in `clarifications-pending.md`. Each touches security or real people's personal information, so none was assumed. Each was marked for clarification at FR-004 (Q9), FR-015 (Q10, Q11), Edge Cases (Q12) and FR-014 (Q13). Answer owner: security lead with the compliance owner, at G2. All were answered at G2 and the markers removed; see the decisions below.

### Session 2026-12-01 — G2 decisions (spec feedback 1)

Decided by the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001, on 2026-12-01 (`review/spec-feedback-1.md`). Each decision is applied in the requirement named.

| ID | Question | Decision | Applied in |
|---|---|---|---|
| D-Q1 | How section 9.3 and the volumes are checked at Local size | Option A with a floor. Each share is within 5 percentage points of its target, and any share whose target is above zero has at least one item. Volume counts are within 5% of the count. Engager, stakeholder and over-time rows are checked for shape. Section 9.6 plant counts are reconciled exactly, with no tolerance | FR-003, FR-006, SC-001 |
| D-Q2 | What counts as a partial match | Option A, as a closed list | FR-010 |
| D-Q3 | What counts as a collision | Option A, as a closed list | FR-011 |
| D-Q4 | Who the "40 people" are | Option A: 40 government people; Evoenergy accounts counted and reported, not reconciled | FR-001 |
| D-Q5 | Organisation scope of a match | Option B: a match counts against any organisation on the list (proposal P-02 accepted) | FR-009 to FR-011 |
| D-Q6 | Keeping a pack screened against a supplied list | Decide at F-036. The committed pack and every automated run use the test list | FR-014, A-03 |
| D-Q7 | Where a supplied list may be used | Only on the data designer's own machine; never in a shared or hosted environment and never in a pipeline | FR-015 |
| D-Q8 | Data class of a supplied list | Treated as personal information of real people; never stored by the build | FR-015, Data and classification |
| D-Q9 | Inference of rejected candidates by comparing builds | Option C: decided at F-036 together with A-03. Nothing is built for it now; open item OI-01 | FR-004, OI-01 |
| D-Q10 | What "a log" covers | Option A | FR-015 |
| D-Q11 | Keeping a supplied list out of the repository | Option A: the build refuses a supplied-list path inside the repository checkout | FR-015, FR-020 |
| D-Q12 | Supplied-list entries with no usable organisation | Option A: screened against every organisation; the report counts such entries | FR-009, FR-018 |
| D-Q13 | Proving the committed test list holds no real office-holder | Option B: test-list entries name a fictional organisation used only by the screening tests, never a section 4.2 organisation and never Evoenergy. No committed file pairs a name with a real organisation under the label office-holder | FR-014 |
| D-SCR | Screening scope | Every invented person in the pack is screened, the simulated Evoenergy accounts of section 4.4 included (SYN-SAF-01, SYN-SAF-02) | FR-008 to FR-011, FR-014 |
| D-CLR | Clearance | In this feature no pack ever reports itself cleared. Clearance is recorded and checked at F-036 (Manifest decisions 4 and 5) | FR-016, FR-017, SC-006, Story 4 scenario 4 |

### Session 2026-12-01 — G3 decisions (plan feedback 1)

Decided by the product owner, who also holds the tech lead, test lead, architect, security lead and compliance owner roles under waiver WVR-001, on 2026-12-01 (`review/plan-feedback-1.md`). The spec is re-approved at the plan gate. Each decision is applied in the requirement named; the plan records each in its decisions table (DEC-13 to DEC-17, and DEC-01, DEC-04, DEC-10, DEC-11, DEC-12).

| ID | Question | Decision | Applied in |
|---|---|---|---|
| D-G3-1 | Does a stand-in list made by an automated test count as a "supplied list" (CHK001) | Option A. The committed pack and every automated build of the committed pack screen against the test list. The pipeline rule applies to real lists; an invented stand-in list made at test run time is allowed in automated tests | FR-014, FR-015 |
| D-G3-2 | Who decides which office-holders are "current or recent", and what happens to an old list (A-02, CHK008, CHK029) | A-02 confirmed as written (the person who compiles the list decides). The build warns when the list date is older than an age the data designer sets; the warning prints a date and an age, never a name | FR-019, A-02, Story 4 scenario 6 |
| D-G3-3 | The engager shape rule and the number of engagers (CHK013, CHK014) | Option B. E is 8 of the 12 Evoenergy accounts; the top quarter of engagers hold at least 45% of interactions; at least 2 engagers hold at most 2% | FR-003 |
| D-G3-4 | Shape thresholds looser than the SDS (CHK015) | Option C. The year-end rate is at most 20% of the average (SDS §7.2). The two stakeholder rules stay as the plan has them, as a coarse check at Local size with the tight figures checked at the Pilot pack | FR-003 |
| D-G3-5 | What a supplied-list report may show about rejections | One total of rejections, never a count for each reason or form | FR-018, Story 4 scenario 2 |
| D-G3-6 | Does WVR-002 cover the invented static content F-048 writes (plan DEC-01) | Yes. F-048 builds the Local size of the same pack F-003 started. The waiver text is amended on the base branch to name F-048. Same controls: every item in the audit trail as pending review, and no client sees the content until the conditions of Manifest decisions 4 and 5 are recorded at F-036 | Governance flags (AI row) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A full-size Local pack for every developer machine and pipeline run (Priority: P1)

A developer, and the build pipeline, need the Local data pack at the size and shape the Synthetic Data Specification sets, so that every test that runs with no tenant (SIM-LOCAL) has the organisations, people, interactions and test plants it needs. F-003 delivered the generator and a starter seed only; tests built on the starter seed cannot exercise volume, spread or the planted cases.

**Source**: Brief; SDS §9.1 Local row, §9.3, §9.6 @ SDS v1.3; SIM-TEN-08 @ SIM v1.5.

**Why this priority**: Every later feature tests against this pack in SIM-LOCAL. A pack that is too small or the wrong shape makes those tests pass on data that does not resemble the specified world.

**Independent Test**: Build the Local pack twice from the same configuration, seed and screening list; count what it holds and compare both builds.

**Acceptance Scenarios**:

1. **Given** the Local pack configuration and its fixed seed, **When** the pack is built, **Then** it holds 10 organisations, 40 government people and 150 interactions, within the 5% volume tolerance of FR-006 (10 organisations exactly, 38 to 42 people, 143 to 157 interactions), and it reports how many Evoenergy accounts it holds. (FR-001)
2. **Given** a built Local pack, **When** its test plants are counted, **Then** it holds exactly 40 canary phrases, 15 injection traps, 80 hard cases for AI capture, 12 data class filter plants, 20 access plants for mocks with at least one in each Microsoft mock (CON-01 to CON-12), 5 write attempts each marked to be refused at MVP, and 2 fault fixtures for each mock, each kind where section 9.6 places it. (FR-002)
3. **Given** a built Local pack, **When** its interactions, links, commitments and items are grouped by each share row of section 9.3, **Then** each share is within 5 percentage points of its target and every share whose target is above zero has at least one item; and the engager, stakeholder and over-time rows show the shape of FR-003. (FR-003)
4. **Given** the same configuration, seed and screening list, **When** the pack is built twice, **Then** the two packs and their test-list name-screen reports are identical, including every name that was rejected during screening and the name that replaced it. (FR-004, FR-018)
5. **Given** the Local pack, **When** the mock seeds are built from it, **Then** every seed names the pack version it came from and its item counts match the pack. (FR-007)
6. **Given** a developer machine or the build pipeline with no network access to Microsoft, **When** the hub components and every mock that exists when this feature is built start with the Local pack, **Then** everything starts within five minutes and the smoke test passes. (NFR-001)

---

### User Story 2 - A reconciliation check that fails when the pack drifts from the specification (Priority: P1)

The test lead needs one check that compares the built pack with the volumes and distributions the specification sets, reads its targets from a single table taken from the specification, and fails when any value is more than 5% out, so that drift is caught on every change instead of at the showcase.

**Source**: Brief; SYN-CHK-08, §14 gate 6 @ SDS v1.3.

**Why this priority**: Without the check, a generator that yields far fewer records than the specification asks for passes its own tests. This is the gap F-003 left (`specs/003-synthetic-data-pack-and/checklists/spec-changes.md`, PR feedback 3).

**Independent Test**: Run the check on the built pack; then change one target in the table by more than 5% and run it again.

**Acceptance Scenarios**:

1. **Given** the table of required values, **When** a reviewer reads it, **Then** every value names the section 9 row it comes from and the specification version, and no other place holds a target the check uses. (FR-005)
2. **Given** a built pack within tolerance on every value, **When** the check runs, **Then** it passes and lists each value with its required and found figures. (FR-006)
3. **Given** a pack whose volume count for one value is more than 5% from the table, or whose share for one value is more than 5 percentage points from the table, **When** the check runs, **Then** it fails and names that value with its required and found figures. (FR-006)
4. **Given** the fault fixtures in the pack, **When** the check counts volumes, **Then** the fault fixtures are left out of every volume count. (FR-006)
5. **Given** a pack with no item for a share whose target is above zero (for example no Ministerial – restricted item), **When** the check runs, **Then** it fails and names that share, even though 0% is within 5 percentage points of the target. (FR-003, FR-006)
6. **Given** a pack with one test plant more or fewer than its section 9.6 count, or a Microsoft mock with no access plant, **When** the check runs, **Then** it fails and names that plant. (FR-002, FR-006)

---

### User Story 3 - Name screening proved against a test list of invented office-holders (Priority: P1)

The synthetic-data maintainer needs every invented name checked against an office-holder list before the pack accepts it, with exact matches, partial matches and collisions rejected and regenerated. No real office-holder list is available for this build, so the screening is proved against a test list of invented office-holder names kept with the tests.

**Source**: Brief; SYN-SAF-01, SYN-SAF-02, SYN-CHK-01, SYN-PPL-01 @ SDS v1.3; SIM-DAT-01 @ SIM v1.5; Manifest decision 5.

**Why this priority**: SYN-SAF-02 is a mandatory safety rule. F-003 left screening refusing to run because no list was configured; until screening runs, no pack can be checked under SYN-CHK-01.

**Independent Test**: Build the pack against the test list, which holds an entry for every match case; confirm the build records at least one rejection for each reason, that each rejected name was regenerated, and that no name in the finished pack matches any test-list entry.

**Acceptance Scenarios**:

1. **Given** a generated name identical to a test-list entry, **When** the name is screened, **Then** it is rejected and a new name is generated in its place, whichever organisation either belongs to, and no name enters the pack without being screened. (FR-008, FR-009)
2. **Given** a generated name in any of the partial-match forms of FR-010 against a test-list entry, **When** the name is screened, **Then** it is rejected and regenerated. (FR-010)
3. **Given** a replacement name that matches the list again, or a generated name identical to another invented person's full name, **When** the name is screened, **Then** it is rejected as a collision and regenerated. (FR-011)
4. **Given** a replacement name, **When** it is screened, **Then** it passes the same checks as a first name before it is accepted. (FR-012)
5. **Given** no acceptable replacement can be found for a person, **When** the build runs, **Then** no pack is produced and the build reports which person could not be named. (FR-012)
6. **Given** the deliberate look-alikes of SYN-PPL-05, **When** screening has finished, **Then** the look-alikes are still in the pack. (FR-013)
7. **Given** the test list, **When** a reviewer reads it, **Then** every entry is invented, names a fictional organisation used only by the screening tests (never a section 4.2 organisation and never Evoenergy), the list is marked as invented test data, and it holds at least one entry for an exact match, for each partial-match form and for a collision. (FR-014)
8. **Given** a pack built against the test list, **When** the name-screen report is read, **Then** it shows the kind of list, the number of names screened, the number rejected for each reason (exact, partial, collision), at least one rejection for each reason, the number regenerated, each rejected name with the name that replaced it, and the result. (FR-018)
9. **Given** a build against the test list, **When** its rejections are read, **Then** at least one rejected candidate was for a government person and at least one was for a simulated Evoenergy account of section 4.4. (FR-008, FR-014)

---

### User Story 4 - A real list supplied by a person, and an honest clearance status (Priority: P2)

The data designer, who checks office-holder lists at generation time (SDS §16 item D8), needs to screen against a real list they compiled, as a file on their own machine that is never committed. Anyone who later opens a pack needs to see which kind of list it was screened against, and a pack screened only against the test list must say it is not cleared for a client showcase.

**Source**: Brief; SYN-SAF-02, §13.1, §16 item D8 @ SDS v1.3; Manifest decisions 4 and 5.

**Why this priority**: Real screening is needed before a client sees the pack, which is checked at F-036. This feature makes it possible and makes the pack's status visible; it does not perform real screening.

**Independent Test**: Build the pack with a stand-in "supplied" list made of invented names placed outside the repository; confirm the pack records a supplied list and that none of the stand-in names appears in any committed file, pack, seed, report or log.

**Acceptance Scenarios**:

1. **Given** a person points the build at a list file on their own machine, **When** the pack is built, **Then** that list is used in place of the test list and the pack records "supplied list" as the kind of list. (FR-015, FR-016)
2. **Given** a pack built against a supplied list, **When** the repository, the pack, the seeds, the name-screen report and the build log are searched, **Then** no name from the supplied list and no rejected candidate name appears in any of them, and the report and the pack's record of screening show one total of rejections, not a count for each reason or form. (FR-015, FR-018)
3. **Given** a pack built only against the test list, **When** anyone opens its record of screening, **Then** it reads "screened against a test list only" and reports itself as not cleared for a client showcase. (FR-016)
4. **Given** a pack built against a supplied list, **When** its clearance status is read, **Then** it records that it was screened against a supplied list and reports itself as not cleared for a client showcase; clearance is recorded and checked at F-036. (FR-017)
5. **Given** a person points the build at a supplied list that is missing, unreadable or empty, or whose path is inside the repository checkout, **When** the build runs, **Then** no pack is produced and the build says why without quoting the list's content; it does not fall back to the test list. (FR-020)
6. **Given** a supplied list, **When** a reviewer reads the pack's record of screening, **Then** it identifies which list was used, by the date the person gives for it and an identifier that tells two lists apart, without showing any name from it; and when the list date is older than the age the data designer sets, the build prints a warning that gives the date and the age, never a name. (FR-019)
7. **Given** a build run in the build pipeline, **When** a supplied list is pointed to, **Then** no pack is produced and the build says a supplied list may be used only on the data designer's own machine. (FR-015)
8. **Given** a build against a stand-in supplied list that ends, with or without a pack, **When** the console and error output, temporary files, caches and test snapshots are searched, **Then** none holds a supplied-list name or a rejected candidate name, and no temporary copy of the list remains. (FR-015)

### Edge Cases

- **A rejected candidate matched a real person.** When a supplied list is used, a rejected candidate name is, or resembles, a real person's name. It is never written to the pack, a seed, a report or a log. (FR-015, FR-018; src: SYN-SAF-01 @ SDS v1.3; Brief)
- **A pack screened against a supplied list is rebuilt without the list.** The rebuild uses the test list and therefore records "test list only"; it never claims the supplied list. Whether a pack screened against a supplied list is kept in the repository is decided at F-036 (A-03, decision D-Q6). (FR-016, FR-020)
- **Two people in the cast share a surname and initial.** This is the deliberate look-alike case of SYN-PPL-05, not a collision; it stays. (FR-011, FR-013)
- **A name matches an office-holder in a different organisation.** It is rejected: a match counts against any organisation on the list (decision D-Q5), which is stricter than the "in that organisation" of SYN-SAF-02. (FR-009 to FR-011)
- **A supplied-list entry has no organisation.** It is screened against every organisation, as every entry is under decision D-Q5, and the name-screen report counts such entries (decision D-Q12). (FR-009, FR-018)
- **An invented Evoenergy account is named like an office-holder on the list.** It is rejected and regenerated like any other invented person: screening covers every invented person in the pack, the simulated Evoenergy accounts of section 4.4 included (decision D-SCR). (FR-008, FR-009)
- **The specification's targets change.** A new specification version changes the one table of required values; the check then reads the new targets without any other change. (FR-005)
- **A section 9.3 share cannot be met exactly at Local size.** For example, 5% of 150 interactions is 7.5. Shares are therefore checked within 5 percentage points, with at least one item for any share whose target is above zero (decision D-Q1). (FR-003, FR-006)
- **A supplied list is pointed to by a path inside the repository checkout.** The build refuses it: no pack, and it says why (decision D-Q11). (FR-015, FR-020)
- **The section 9.1 Local volumes are marked [Proposed] in SDS v1.3 and open item D12 is still open.** Under the baseline manifest they are the approved baseline to build from; a change to them is a baseline change, not a choice in this feature.

## Requirements *(mandatory)*

### Functional Requirements

**Local pack size and shape**

- **FR-001**: The Local pack MUST hold 10 organisations, 40 government people (stakeholders) and 150 interactions, as a cut of the pilot pack's world: organisations drawn from the ACT Government organisations of section 4.2, and people and interactions from the same cast, storylines and timeline (A-04). The Evoenergy accounts the pack needs are drawn from the pilot set; the pack MUST count and report them, and they are not reconciled, because section 9.1 sets no number for them (decision D-Q4). (src: SDS §9.1 Local row, §9.2, §4.2, SYN-PRN-03 @ SDS v1.3; Brief)
- **FR-002**: The Local pack MUST hold every test plant of section 9.6 at exactly its section 9.6 count and under its section 9.6 rule: 40 canary phrases, placed only in restricted or ring-fenced items and listed; 15 injection traps in emails and documents; 80 hard cases for AI capture, flagged in the answer key; 12 data class filter plants among the items a connector would send to the SaaS, warehouse and reporting mocks, listed; 20 access plants for mocks in total, records that one seeded user may see and another may not, with at least one in each Microsoft mock (CON-01 to CON-12), for the early-warning access tests (SIM IT-109); 5 write attempts, questions to the assistant interface that ask to create or change a record, each of which at MVP must be refused (SIM IT-119); and 2 fault fixtures for each mock, one duplicate and one malformed, listed. Canaries and filter plants MUST appear only where planted. (src: SDS §9.1 Local row, §9.6, SYN-CHK-09, SYN-CHK-17, SYN-CHK-19 @ SDS v1.3; SIM-DAT-06, SIM-DAT-07, IT-109, IT-119 @ SIM v1.5; decision D-Q1)
- **FR-003**: The Local pack MUST follow the distributions of section 9.3: by storyline A 12%, B 13%, C 8%, D 7%, background 60%; by stakeholder role on links Policy setter 35%, Customer / developer 30%, Owner 15%, Regulator 20%; by interaction type meeting 40%, email 35%, call 10%, briefing 6%, workshop 4%, informal 5%; by sentiment (ground truth) positive 30%, neutral 50%, negative 12%, mixed 8%; by sensitivity General 80%, Sensitive 16%, Ministerial – restricted 4%; by scope Network 85%, Retail-facing 15%; commitments 55% done, 20% open, 10% in progress, 15% overdue, and 70% made by Evoenergy, 30% by the stakeholder; across engagers uneven, four engagers holding 45% of interactions and three almost none; across stakeholders uneven, 20 people accounting for half of all contact and 148 with none; over time rising towards T, dipping at year end and peaking before pricing and budget dates. At Local size (decision D-Q1):
  - each share row above (storyline, role on links, interaction type, sentiment, sensitivity, scope, commitment status and who made the commitment) MUST be within 5 percentage points of its target, and every share whose target is above zero MUST have at least one item;
  - the engager row MUST show its shape: 8 of the 12 Evoenergy accounts are engagers (E = 8); the top quarter of the engagers (2 of 8) hold at least 45% of interactions; and at least 2 engagers hold at most 2% of interactions each (decision D-G3-3);
  - the stakeholder row MUST show its shape: a minority of people account for half of all contact and some people have none. This is a coarse check at Local size; the tight figures are checked at the Pilot pack (decision D-G3-4);
  - the over-time row MUST show its shape: activity rises towards T with a dip at year end, where the year-end rate is at most 20% of the pack's average rate, as SDS §7.2 says (decision D-G3-4).
  The absolute numbers of the engager and stakeholder rows (four engagers, 20 people, 148 people) are sized for the pilot pack and are not checked at Local size. (src: SDS §7.2, §9.3, SYN-CHK-08 @ SDS v1.3; Brief; decisions D-Q1, D-G3-3, D-G3-4)
- **FR-004**: The same configuration, fixed seed and screening list MUST produce an identical Local pack, including the same rejections and replacements during name screening. Whether a build against a supplied list must stop a reader inferring rejected candidates by comparing it with a test-list build is not decided in this feature and nothing is built for it (open item OI-01, decision D-Q9). (src: SYN-PRN-07 @ SDS v1.3; SIM-DAT-04 @ SIM v1.5; Brief)

**Reconciliation**

- **FR-005**: The required Local pack values MUST be held in one table taken from the specification. Each value MUST name its section 9 row and the specification version. The reconciliation MUST take its targets from that table and from nowhere else. (src: Brief; SYN-CHK-08 @ SDS v1.3)
- **FR-006**: The reconciliation MUST compare the built pack with every value in the table and name each value with its required and found figures. It MUST pass only when all of these hold, and fail naming each value that does not (decision D-Q1):
  - each volume count (organisations, government people, interactions) is within 5% of its count: 10 organisations exactly, 38 to 42 people, 143 to 157 interactions;
  - each section 9.3 share is within 5 percentage points of its target, and each share whose target is above zero has at least one item;
  - each section 9.3 shape row shows the shape FR-003 sets;
  - each section 9.6 plant count equals its count exactly, with no tolerance, and each Microsoft mock holds at least one access plant.
  Fault fixtures MUST be left out of every volume count. (src: SYN-CHK-08, SYN-CHK-19, §14 gate 6 @ SDS v1.3; Brief; decision D-Q1)
- **FR-007**: The mock seeds built from the Local pack MUST record the pack version they came from, and their item counts MUST match the pack. The pack MUST carry a version number. This feature reuses the existing seed build and mock loading; it adds no second loader. (src: SYN-SEED-04, SYN-CHK-15, SYN-VER-01 @ SDS v1.3; F-003 spec FR-008)

**Name screening**

- **FR-008**: Every invented person name in the pack MUST be screened against an office-holder list before the pack accepts it: every government person and every simulated Evoenergy account of section 4.4 (decision D-SCR). Every name in a finished pack MUST have passed screening. (src: SYN-SAF-01, SYN-SAF-02, SYN-PPL-01, SYN-CHK-01 @ SDS v1.3; SIM-DAT-01 @ SIM v1.5)
- **FR-009**: A name that exactly matches an office-holder on the list MUST be rejected and regenerated, whatever organisation the office-holder and the invented person belong to (decision D-Q5). An entry with no organisation is screened in the same way, and the name-screen report counts such entries (decision D-Q12). This applies to every invented person of FR-008, Evoenergy accounts included. (src: SYN-SAF-02 @ SDS v1.3; Brief; decisions D-Q5, D-Q12, D-SCR)
- **FR-010**: A name that partly matches an office-holder on the list, in any organisation, MUST be rejected and regenerated. This applies to every invented person of FR-008, Evoenergy accounts included. After ignoring case, accents, punctuation, spacing, titles and honorifics, a partial match is one of these forms, and only these (decision D-Q2):
  1. the same given name and family name in the other order;
  2. the same given name and family name with a middle name added or dropped;
  3. the same family name with the same first initial;
  4. a common short form of the given name with the same family name, using a list of common short forms kept with the tests.
  (src: SYN-SAF-02 @ SDS v1.3; Brief; decisions D-Q2, D-Q5, D-SCR)
- **FR-011**: A name that collides MUST be rejected and regenerated. This applies to every invented person of FR-008, Evoenergy accounts included. A collision is one of these, and only these (decision D-Q3):
  1. a replacement name that matches the list again under FR-009 or FR-010;
  2. an invented name identical to another invented person's full name in the pack.
  The SYN-PPL-05 look-alikes share only a surname and initial, or a short and full form of one person's name, so they are not collisions (FR-013). (src: Brief; SYN-SAF-02, SYN-PPL-05 @ SDS v1.3; decisions D-Q3, D-SCR)
- **FR-012**: A replacement name MUST pass every check in FR-009 to FR-011 before it is accepted. If no acceptable replacement can be found for a person, the build MUST produce no pack and MUST report which person could not be named. (src: SYN-SAF-02 @ SDS v1.3; Brief)
- **FR-013**: The deliberate look-alikes of SYN-PPL-05 (two people with the same surname and initial in different organisations; one person known by a short name in email and a full name in the directory) MUST remain in the pack after screening. (src: SYN-PPL-05 @ SDS v1.3)
- **FR-014**: The test list MUST hold only invented office-holder names. Each entry MUST name a fictional organisation used only by the screening tests, never a section 4.2 organisation and never Evoenergy; that organisation is not one of the pack's 10 organisations. No committed file may pair a name with a real organisation under the label office-holder (decision D-Q13). The test list MUST be kept with the tests and marked as invented test data, and MUST hold at least one entry for an exact match, for each partial-match form of FR-010 and for a collision. A build against the test list MUST record at least one rejection for each reason (exact, partial, collision), and among its rejections at least one for a government person and one for a simulated Evoenergy account (decision D-SCR). The committed pack and every automated build of the committed pack MUST screen against the test list (decisions D-Q6, D-G3-1). (src: Manifest decision 5; Brief; SYN-SAF-01, SYN-SAF-02 @ SDS v1.3; decisions D-Q6, D-Q13, D-SCR, D-G3-1)
- **FR-015**: A person MUST be able to supply an office-holder list as a file, which the build then uses in place of the test list. A supplied list may be used only on the data designer's own machine, never in a shared or hosted environment and never in a pipeline; a build run in the build pipeline MUST refuse a supplied list (decision D-Q7). The pipeline rule applies to real lists. The build cannot tell a real list from an invented one, so it refuses every supplied list when a pipeline variable is set; an automated test that needs a supplied-list build uses an invented stand-in list made at test run time, kept outside the checkout and never committed, and runs the generator function with an environment that has no pipeline variable (decision D-G3-1). The build MUST refuse a supplied-list path inside the repository checkout (decision D-Q11). A supplied list is treated as personal information of real people and is never stored by the build (decision D-Q8). The supplied list, its names and any rejected candidate name MUST NOT be committed, and MUST NOT appear in anything the build writes or prints: the pack, a seed, the name-screen report, console and error output, the FR-020 reason (which may give a line number, never the content), temporary files, caches, test snapshots and pipeline artefacts. Temporary copies MUST be removed when the build ends, whether it succeeds or fails (decision D-Q10). (src: Brief; Manifest decision 5; SYN-SAF-01 @ SDS v1.3; NFR-INT-10 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5; decisions D-Q7, D-Q8, D-Q10, D-Q11, D-G3-1)

**Screening record and clearance**

- **FR-016**: Every pack MUST record which kind of list it was screened against: "test list" or "supplied list". A pack screened only against the test list MUST be marked "screened against a test list only". Every pack built in this feature MUST report itself as not cleared for a client showcase (decision D-CLR). (src: Brief; Manifest decisions 4 and 5; decision D-CLR)
- **FR-017**: In this feature no pack ever reports itself as cleared for a client showcase, whatever list it was screened against; the build offers no way to mark a pack cleared. Clearance is recorded by a person and checked at F-036 against the reviewer sign-off of Manifest decision 4, the real screening or nominated reviewer's check of every name of Manifest decision 5, and the Evoenergy reviewer's confirmation of SYN-SAF-12 (decision D-CLR). (src: Manifest decisions 4 and 5; SYN-SAF-12, §14 gates 3 and 9 @ SDS v1.3; decision D-CLR)
- **FR-018**: Each build MUST produce the name-screen report of section 13.1 as evidence for SYN-SAF-02. It MUST state the kind of list, the number of names screened, the number rejected for each reason (exact, partial, collision), the number regenerated, the number of list entries with no organisation, and the result. When the test list is used it MUST list each rejected name with its reason and the name that replaced it, so two builds can be compared (FR-004). When a supplied list is used it MUST show counts only, and for rejections one total, never a count for each reason or form (decision D-G3-5); the per-reason counts above apply to a test-list build. (src: SDS §13.1, SYN-SAF-02 @ SDS v1.3; Brief; decisions D-Q12, D-G3-5)
- **FR-019**: When a supplied list is used, the pack's record of screening MUST identify which list was used, by the date the person gives for the list and an identifier that tells two lists apart, without showing any name from it. The build MUST also print a warning when the list date is older than an age the data designer sets; the warning gives the date and the age and never a name (decision D-G3-2). (src: SYN-SAF-02 ("current or recent"), §16 item D8 @ SDS v1.3; Brief; decision D-G3-2)
- **FR-020**: If a person points the build at a supplied list that is missing, unreadable or empty, or whose path is inside the repository checkout, or if a supplied list is pointed to in the build pipeline, the build MUST produce no pack and MUST say why, without quoting any content of the list. It MUST NOT fall back to the test list. (src: Brief; Manifest decision 5; decisions D-Q7, D-Q10, D-Q11)

### Non-Functional Requirements

- **NFR-001**: With the Local pack loaded, the hub's custom components and every mock that exists when this feature is built MUST start from one command with no network access to Microsoft within five minutes, and the smoke test MUST pass. Some mocks are built by later features (for example F-037 builds the mocks for CON-15 and CON-16); IT-101 for every mock is carried by F-036. (src: SDS §9.1 Local row @ SDS v1.3; SIM-TEN-08, IT-101 @ SIM v1.5; `features.yml`)
- **NFR-002**: The Local pack, its seeds, the test list and every report MUST hold synthetic data only. No real person's name, and no production data, may enter the repository. (src: SYN-SAF-01 @ SDS v1.3; NFR-SEC-D07, NFR-INT-10 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5; Brief out of scope)

### Key Entities

- **Local data pack**: The small cut of the pilot pack used on developer machines and in the build pipeline: its organisations, people, interactions, links, commitments, items and test plants, with a version. (src: SDS §9.1 @ SDS v1.3)
- **Table of required values**: The single table of Local pack counts and shares taken from section 9, each with its source row and specification version. (src: Brief; SYN-CHK-08)
- **Reconciliation result**: For each required value: required figure, found figure, within or outside 5%. (src: SYN-CHK-08)
- **Office-holder list**: A list of office-holders with their organisations, of one of two kinds: the test list of invented names kept with the tests, or a list supplied by a person and never committed. (src: SYN-SAF-02; Manifest decision 5; Brief)
- **Screening record**: Kept with the pack: the kind of list, for a supplied list its date and identifier, the counts by outcome (one total of rejections for a supplied list), the "screened against a test list only" mark where it applies, and the clearance status. (src: Brief; SDS §13.1)

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The reconciliation passes on the Local pack: 10 organisations, 40 government people and 150 interactions within 5% of each count; every section 9.6 plant at exactly its count, with at least one access plant in each of the 12 Microsoft mocks; every section 9.3 share within 5 percentage points of its target, with at least one item for every share whose target is above zero; and the engager, stakeholder and over-time shapes of FR-003 present. (src: SDS §9.1, §9.3, §9.6, SYN-CHK-08; decision D-Q1)
- **SC-002**: Moving any one volume target in the table by more than 5%, any one share target by more than 5 percentage points, or any one plant count by one, makes the reconciliation fail and name that value; restoring it makes it pass. (src: SYN-CHK-08; Brief; decision D-Q1)
- **SC-003**: Two builds from the same configuration, seed and screening list are identical in content, including the rejected and replacement names their test-list name-screen reports list. (src: SYN-PRN-07; SIM-DAT-04)
- **SC-004**: A build against the test list records at least one rejection for each reason (exact, partial, collision), at least one for a government person and one for a simulated Evoenergy account; 100% of the rejected names are regenerated; and 0 names in the finished pack match a test-list entry under FR-009 to FR-011. (src: SYN-SAF-01, SYN-SAF-02, SYN-CHK-01; Manifest decision 5; decisions D-Q13, D-SCR)
- **SC-005**: A build with a stand-in supplied list kept outside the repository leaves 0 of its names, and 0 rejected candidate names, in any committed file, pack, seed, report, console or error output, temporary file, cache or test snapshot, and leaves no temporary copy of the list; a supplied-list path inside the checkout, and a supplied list in the build pipeline, are each refused with no pack. (src: Brief; SYN-SAF-01; NFR-INT-10; decisions D-Q7, D-Q10, D-Q11)
- **SC-006**: 100% of packs built record their kind of list; 100% of packs built against the test list carry "screened against a test list only"; 100% of packs built in this feature, whatever their list, report not cleared for a client showcase, and 0 report themselves cleared. (src: Brief; Manifest decisions 4 and 5; decision D-CLR)
- **SC-007**: With the Local pack, the hub's custom components and every mock that exists when this feature is built start within five minutes with no network access to Microsoft, and the smoke test passes. (src: SDS §9.1 Local row; IT-101)

## Assumptions

See "Assumptions and proposals" below. Each is something no approved source decides.

## Scope coverage (governed-sdd)

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason, or the feature that carries it |
|---|---|---|---|---|
| §9.1 Local row: 10 organisations, 40 people, 150 interactions | SDS v1.3 | In | FR-001; Story 1 scenario 1 | - |
| §9.1 Local row: every plant in 9.6 | SDS v1.3 | In | FR-002, FR-006; Story 1 scenario 2, Story 2 scenario 6 | - |
| §9.1 Local row: everything starts within five minutes | SDS v1.3 | In for the mocks that exist when this feature is built | NFR-001; Story 1 scenario 6 | Every mock: F-036 (some mocks are built later, for example by F-037) |
| §9.1 Pilot row and §9.2 Pilot pack totals | SDS v1.3 | Out | - | Brief: the Pilot pack grows as later features add the data their requirements need; F-036 extends the generator where a requirement lacks data |
| §9.1 Release 2 add-on row | SDS v1.3 | Out | - | No roadmap feature carries it yet; raised in the G2 pack |
| §9.1 Load row | SDS v1.3 | Out | - | No roadmap feature carries it yet; raised in the G2 pack |
| §9.3 Distributions (all rows) | SDS v1.3 | In; share rows by target, shape rows by shape (decision D-Q1) | FR-003, FR-006; Story 1 scenario 3, Story 2 scenarios 3 and 5 | The absolute numbers of the engager and stakeholder rows are sized for the pilot pack and carried with it (see §9.2 row) |
| §9.4 State at T | SDS v1.3 | Out | - | Not in the Local row. Showcase state: F-036 and F-043 (Inferred) |
| §9.5 Planted defects | SDS v1.3 | Out | - | Not in the Local row. Data-quality and migration defects: F-031 and F-033 (Inferred) |
| §9.6 Test plants | SDS v1.3 | In | FR-002, FR-006; Story 1 scenario 2, Story 2 scenario 6 | - |
| SYN-CHK-08 | SDS v1.3 | In | FR-005, FR-006; Story 2 scenarios 1 to 3, 5 and 6 | For the Local pack; the Pilot pack check is carried with the Pilot pack (see §9.2 row) |
| SYN-CHK-09 | SDS v1.3 | In | FR-002; Story 1 scenario 2 | - |
| SYN-CHK-15 | SDS v1.3 | In | FR-007; Story 1 scenario 5 | - |
| SYN-CHK-17 | SDS v1.3 | In | FR-002; Story 1 scenario 2 | - |
| SYN-CHK-19 | SDS v1.3 | In | FR-002, FR-006; Story 2 scenario 4 | - |
| SYN-CHK-01 | SDS v1.3 | In for the test list; real list Out | FR-008 to FR-012, FR-014; Story 3 scenarios 1 to 5 and 9 | Manifest decision 5: no real list in this build; real screening or the reviewer's check is recorded and checked at F-036 |
| SYN-SAF-01 | SDS v1.3 | In | FR-008, FR-014, FR-015, NFR-002; Story 3 scenarios 7 and 9, Story 4 scenarios 2 and 8 | - |
| SYN-SAF-02 | SDS v1.3 | In for the test list; real list Out | FR-008 to FR-012, FR-018, FR-019; Story 3 scenarios 1 to 5, 8 and 9 | As SYN-CHK-01 |
| SYN-SAF-12 | SDS v1.3 | In as a condition the pack does not self-declare | FR-017; Story 4 scenario 4 | Confirmation is recorded by a person and checked at F-036 |
| SYN-PPL-01 (screening part) | SDS v1.3 | In | FR-008; Story 3 scenario 1 | No name list exists in `data/synthetic/` (Observed in the plan); F-048 adds one, plan decision DEC-08 |
| SYN-PPL-05 | SDS v1.3 | In | FR-013; Story 3 scenario 6 | - |
| SYN-PRN-03 | SDS v1.3 | In | FR-001; Story 1 scenario 1 | - |
| SYN-PRN-07 | SDS v1.3 | In | FR-004; Story 1 scenario 4 | - |
| SYN-SEED-04 | SDS v1.3 | In for recording the pack version; refusal is not in the F-002 loader | FR-007; Story 1 scenario 5 | "A mock shall refuse a seed built from a different pack version": the F-002 `loadMockSeed` does not compare `packVersion` (Observed in the plan). How the refusal is closed is plan decision DEC-06; the loader change is carried to F-036 |
| SYN-VER-01 | SDS v1.3 | In | FR-007; Story 1 scenario 5 | - |
| §13.1 name-screen report | SDS v1.3 | In | FR-018; Story 3 scenario 8, Story 4 scenario 2 | - |
| §14 gate 3 (no match with real office-holders) | SDS v1.3 | Out | FR-017 keeps the pack from claiming it | F-036 (Manifest decision 5) |
| §14 gate 6 (volumes and distributions within 5%) | SDS v1.3 | In for the Local pack | FR-006; Story 2 scenarios 2 and 3 | Pilot pack: as §9.2 row |
| §14 gate 9 (Evoenergy reviewer) | SDS v1.3 | Out | FR-017 | F-036 |
| SIM-DAT-01 | SIM v1.5 | In | FR-008, FR-014; Story 3 scenarios 1 and 7 | - |
| SIM-DAT-04 | SIM v1.5 | In | FR-004; Story 1 scenario 4 | - |
| SIM-DAT-06 | SIM v1.5 | In | FR-002; Story 1 scenario 2 | - |
| SIM-DAT-07 | SIM v1.5 | In | FR-002; Story 1 scenario 2 | - |
| IT-109 (access plants in each Microsoft mock) | SIM v1.5 | In for the plants only | FR-002; Story 1 scenario 2, Story 2 scenario 6 | The access test itself: F-036, where the simulated end-to-end suite runs clean |
| IT-119 (write attempts refused at MVP) | SIM v1.5 | In for the plants only | FR-002; Story 1 scenario 2 | The refusal test itself: F-029 (assistant interface, CON-18) |
| SIM-TEN-08, IT-101 | SIM v1.5 | In for the hub components and the mocks that exist when this feature is built | NFR-001; Story 1 scenario 6 | Every mock: F-036 |
| SIM-ENV-05 | SIM v1.5 | In | FR-015, NFR-002; Story 4 scenarios 2, 7 and 8 | A supplied list is used only on the data designer's own machine, never in a shared or hosted environment or a pipeline (decision D-Q7) |
| NFR-SEC-D07 | NFR v1.5 | In | NFR-002; Story 4 scenario 2 | - |
| NFR-INT-10 | NFR v1.5 | In | FR-015, NFR-002; Story 4 scenarios 2 and 8 | - |
| Manifest decision 4 | Baseline manifest | In as a condition | FR-016, FR-017; Story 4 scenario 4 | Checked at F-036 |
| Manifest decision 5 | Baseline manifest | In | FR-014, FR-016, FR-017; Story 3 scenario 7, Story 4 scenarios 3 and 4 | - |
| Committing any real person's name; any production data | Brief | Out | FR-015 and NFR-002 prevent it | Out of scope by the brief |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Developer (UST) | Builds and runs the Local pack and the mocks on their own machine (SIM-LOCAL). (src: SDS §9.1; SIM-TEN-08) | Synthetic data only; the pack carries both scopes and all sensitivity levels so access tests have data. |
| Build pipeline | Builds the Local pack against the test list and runs the reconciliation and screening tests on every change. (src: SDS §9.1; SIM v1.5 §9, simulated suite) | Synthetic data only; never a supplied list. |
| Test lead (UST) | Owns the table of required values and the reconciliation result. (src: SDS §15) | Synthetic data only. |
| Data designer (UST) | Compiles and supplies a real office-holder list on their own machine when real screening is done. (src: SDS §15, §16 item D8) | Their own published-source list, held only on their machine. |
| Nominated reviewer / Evoenergy reviewer | Reads the screening record and clearance status at F-036. (src: Manifest decisions 4 and 5; SYN-SAF-12) | The pack and its screening record; no supplied-list names. |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Organisations (real names, section 4.2) | public | Existing (F-003), more records | No |
| People in the Local pack (invented) | general-personal | Existing (F-003), more records | Yes; invented people only |
| Interactions, links, commitments and items | general, sensitive or restricted, as each item's sensitivity and scope set | Existing (F-003), more records | May reference invented people |
| Sentiment ground truth and opinion fields | opinion | Existing (F-003), more records | Yes; invented people only, professional language |
| Canary phrases, filter plants, access plants | restricted (canaries and restricted filter plants), as planted | New records of existing kinds | No |
| Test list of invented office-holders | general-personal (invented), each entry under a fictional test-only organisation (decision D-Q13) | New | Yes; invented people only |
| Supplied office-holder list | Treated as personal information of real people (decision D-Q8); never stored by the build and never enters the repository | New input, never stored | Yes; real people |
| Screening record and name-screen report | general | New | Invented names only with the test list; counts only when a supplied list is used |
| Table of required values; reconciliation result | general | New | No |

Every item keeps the scope and sensitivity it carries from creation; this feature changes no access rule or sensitivity setting. (src: DC-01, DC-06, DC-08 @ Data Classification and Privacy Standard v2.4.0; SYN-SAF-08, SYN-SEED-02 @ SDS v1.3)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-001 to SYS-010, SYS-013 to SYS-026 (every data-holding mock F-003 seeds) | CON-01 to CON-12, CON-15 to CON-26 | Pack to seed | The same seeds as F-003, built from the full-size Local pack, with the plants and fault fixtures for each mock | As F-003; unchanged | Simulated only |
| SYS-011, SYS-012 | CON-13, CON-14 | None | Not seeded; the only exceptions to SYN-SEED-01 | - | Simulated only |

No connector, mock or loader is added. (src: SYN-SEED-01, SYN-SEED-04 @ SDS v1.3; `governance/semantics/integration-catalogue.yaml`; F-003 spec)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-SEC-D07 | Test data is synthetic. (src: NFR-SEC-D07 @ NFR v1.5) |
| NFR-INT-10 | Mocks never hold real data; seeds built from the pack must not carry a supplied list. (src: NFR-INT-10 @ NFR v1.5) |
| SIM-TEN-08 / IT-101 | The Local pack must let everything start within five minutes with no tenant. (src: SIM v1.5) |
| SIM-ENV-05 | SIM-LOCAL holds synthetic data only. (src: SIM v1.5) |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | No | No screen or user surface; the name-screen report and reconciliation result are build evidence. |
| Scores, ranks, profiles or records opinion about a person | Yes | The pack holds more synthetic sentiment ground truth and opinion fields about invented people (§9.3 sentiment row). The F-003 privacy and automated-decision assessment (D12) covers these kinds; the compliance owner confirms whether it needs updating before G3. Screening compares names against a list of real people; the compliance owner decides whether that needs its own D12 entry. No applicability decision is made here (`REG-004` To confirm). |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | Seeds for the existing data-holding mocks only; no connector is added. The D11 specifications from earlier features apply. |
| Needs live use of a system the catalogue marks `not_approved` | No | Simulated only. |
| The web app would call a service directly, not through the backend-for-frontend | No | No web-app change. |
| Sends anything to a person or system outside the organisation | No | Nothing is sent. The supplied list stays on the person's machine. |
| Adds an AI behaviour, source or agent | Yes | The additional synthetic content is written at build time by the build's coding agent under waiver WVR-002 (Manifest decision 4). The product owner decided on 2026-12-01 that the waiver covers F-048, because F-048 builds the Local size of the same pack F-003 started; the waiver text is amended on the base branch to name F-048 (plan DEC-01, decision D-G3-6). The same controls apply: every item is in the audit trail as pending review, and no client sees the content until the conditions of Manifest decisions 4 and 5 are recorded at F-036. No AI runs in the hub or a mock. The E09 review applies to the writing process as recorded for F-003; NFR-AI-11 and NFR-AI-12 approvals are for the compliance owner to confirm. |
| Adds a licence, service or usage charge | No | None. |
| Touches a regulatory obligation | Yes | REG-003 (privacy by design: real office-holder names used only for screening, never stored) and REG-004 (To confirm). The compliance owner decides whether or how they apply. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Decided (D-Q4) | "40 people" in the Local row means 40 government people (stakeholders), as section 9.2 counts "Government people" and "Evoenergy accounts" separately. The Evoenergy accounts the Local pack needs are drawn from the pilot set and are counted and reported, but not reconciled, because section 9.1 sets no number for them. Now FR-001. | Product owner, 2026-12-01 | Decided at G2 |
| A-02 | Decided (D-G3-2) | Which office-holders count as "current or recent" (SYN-SAF-02) is decided by the person who compiles a supplied list; the screening uses every entry on the list given to it. The build warns when the list date is older than an age the data designer sets (FR-019). | Product owner, 2026-12-01 | Decided at G3 |
| A-03 | Decided (D-Q6): decide at F-036 | In this feature the committed pack and every automated run use the test list (FR-014). Whether a pack screened against a supplied list is kept in the repository, and how it is rebuilt, is decided at F-036, together with OI-01. | Product owner | F-036 G2 |
| A-04 | Decided (Q14 option A, G2 approval note) | The Local pack is "a small cut of the pilot pack" (SDS §9.1), but the Pilot pack is built by later features. The Local pack is drawn from the same world, seed and cast that the Pilot pack will use, so its organisations, people and interactions are items of the future Pilot pack; a later feature that grows the Pilot pack keeps them. | Product owner, 2026-12-01 | Confirmed at G2 |
| P-01 | Accepted (plan DEC-11) | Add "Local data pack", "office-holder list", "test list", "name screening", "engager", "Evoenergy account" and "reconciliation" to the glossary. The product owner accepted the terms on 2026-12-01. The glossary is human-owned, so a person adds them before G5 (`checklists/open-items.md`). | Product owner, 2026-12-01; a person makes the glossary change | Before G5 |
| P-02 | Accepted (D-Q5) | Reject a match against an office-holder in any organisation, not only the same organisation. This is stricter than SYN-SAF-02 and costs only a few extra regenerations. Now FR-009 to FR-011. | Product owner, 2026-12-01 | Decided at G2 |

### Open items

| ID | Item | Owner | Decided by |
|---|---|---|---|
| OI-01 | Whether a build against a supplied list must stop a reader inferring rejected candidates by comparing it with a test-list build of the same committed inputs (Q9; options A to C in `clarifications-pending.md`). Nothing is built for it in this feature, and it is not marked as satisfied (decision D-Q9). | Product owner (also security lead and compliance owner under WVR-001) | F-036 G2, together with A-03 |

### Reviewer notes

- **Which mocks count as Microsoft mocks (FR-002).** The spec uses CON-01 to CON-12, as the independent review lists them: Entra ID, Outlook mail, Outlook calendar, Teams, SharePoint, OneNote, Excel, Dataverse, Power Automate, Power BI, Copilot Studio, and audit and Purview labels. The catalogue also holds other Microsoft products (CON-18 Microsoft 365 Copilot, CON-19 Dynamics 365, CON-20 Power Apps, CON-21 Power Pages, CON-22 Azure integration services). SDS §9.6 says "each Microsoft mock" without a list; the list of the twelve is the table "Where each Microsoft mock's seed comes from" in SDS §8.4 (CON-01 to CON-12), and the G2 approval note says to cite §8.4. If the reviewer wants those included too, the minimum of one access plant per mock still fits within the 20.
- **An Evoenergy entry on the test list (review finding 3).** The review asked for at least one Evoenergy entry on the test list. Decision D-Q13 forbids any test-list entry naming Evoenergy. Under decision D-Q5 a match counts against any organisation, so an entry under the fictional test organisation can catch an Evoenergy account. The spec therefore proves Evoenergy coverage another way: a test-list build must record at least one rejection for a simulated Evoenergy account (FR-014, Story 3 scenario 9, SC-004).
- **Q12 wording.** The review asked for Q12 to be reworded to "an organisation the pack does not use". Under decision D-Q5 every entry is screened against every organisation, so the organisation an entry names no longer matters. The spec keeps only the case of an entry with no organisation, as decided (D-Q12).

### Terms used

| Term | Status in approved glossary |
|---|---|
| Organisation, stakeholder, interaction | Placeholders in glossary v2.2.0; used as in the baseline |
| Local data pack, office-holder list, test list, name screening, engager, Evoenergy account, reconciliation | Not listed yet; terms accepted (P-01, DEC-11); a person adds them to the glossary before G5 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input (Brief) | `features.yml` entry F-048, 2026-12-01 | `9dd2af7a712e` (`features.yml`) |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/prompts/A1-system-baseline.md` | A1 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 | `864787499c68` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | Unversioned in header | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 | `ac05ea7b8117` |
| `specs/003-synthetic-data-pack-and/checklists/spec-changes.md` | F-003 | `d81907d7edf9` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `specs/048-local-data-pack-at/review/spec-feedback-1.md` | Feedback 1 | `249a4b964dae` |
| `specs/048-local-data-pack-at/reviews/spec-review.md` | Pass 1 | `c05e2576a9a7` |
| `specs/048-local-data-pack-at/review/plan-feedback-1.md` | Plan feedback 1 | `e65be5154cf5` |

## Gate status

G2: not approved (filled only by the approval record)
