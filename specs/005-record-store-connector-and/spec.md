# Feature Specification: Record Store Connector and Data Model

**Feature Branch**: `sdd/F-005`

**Created**: 2026-12-01

**Status**: Approved at G2 (2026-12-01); changes made after approval, including the plan gate feedback #1 decisions of 2026-12-01, are listed in `checklists/spec-changes.md` for re-approval at the plan gate

**Input**: User description: "Feature F-005 - Record store connector and data model. Create the feature with --number 5 --short-name record-store-connector-and. Describe WHAT is wanted and why, never how it is built. Brief: The hub's records are created, read, changed and searched in Dataverse as the signed-in user (CON-08). Covers the data model in FS section 5 and the Dataverse mock seeded from the synthetic data pack. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Screens. Access rules beyond what the store itself enforces (F-006). Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a person's decision at a gate, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-01.

## Clarifications

### Session 2026-12-01

The clarify step ran headless on 2026-12-01 and applied recommended defaults. At the spec gate (feedback #1, 2026-12-01) the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001, decided each question below. Each is now a **Decision**, not an assumption.

- Q1: Which hub records, and how many, must the pack hold for the records seed in this feature? → **Decision** (option B, with a minimum; product owner, 2026-12-01): F-005 extends the pack generator so the pack holds the nine seeded record kinds (organisations, people, interactions, links, commitments, issues, positions, risks, assessments), at least one of each kind for every combination of placeholder record scope (Network, Retail-facing; A-02) and sensitivity level (General, Sensitive, Ministerial – restricted), plus the 20 access plants and the 2 fault fixtures. The seed also holds the canary minimum of N2 (below, and Story 3 scenario 17): at least one canary in each record kind that has a free-text field, at Ministerial – restricted, and in each ring-fenced scope; the canary test fails when the seed holds fewer. F-048 brings the pack to Local size.
- Q2: Does the record store connector offer only archive, or also a hard delete? → **Decision** (option A; product owner, 2026-12-01): archive only. The records mock keeps a delete operation because the real interface has one, but the connector does not offer or call it. Hard delete waits for an approved disposal rule (NFR-DAT-05).
- Q3: Is search by meaning (NFR-DAT-10) part of this feature? → **Decision** (option A; product owner, 2026-12-01): no. F-005 provides keyword search only; search by meaning is carried by F-028 (Ask in plain English and Copilot assistant). F-028's backlog entry does not yet list NFR-DAT-10; adding it is an open item for the product owner (see Assumptions and proposals, P-03).
- Q4 (widened): Which data classes may the connector send to the record store? → **Decision** (compliance owner, 2026-12-01): the record store (SYS-006) is the system of record and is an approved target for every data class the hub holds: `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted` and `security`. `prohibited` is never held. No other connector target receives `opinion` or `restricted` data without its own decision. The catalogue entry for SYS-006 is a human-owned file; the base branch already lists `public` (commit `bdacbb6`) and the feature branch takes the base branch before implement (open item OI-01).
- Q5: When two users change the same record, and the second change is based on a copy read before the first was saved, what happens? → **Decision** (option A; product owner, 2026-12-01): the second change is refused with the shared "conflict" error; the first change stays; nothing is overwritten silently. Keeping the second user's typed input for them to re-apply is screen behaviour (F-013).
- Where is a change kept when the record store is slow or down? → **Decision** (product owner, 2026-12-01): nowhere. There is no queue and no copy (D12 holds). The change is not saved, the caller gets "unavailable" or "timed out" and is never told it was saved, and the screen keeps the input (F-013).
- Which records carry a scope and a sensitivity? → **Decision** (product owner, 2026-12-01): every record, from creation (FS-ACC-03, FS-ACC-04, DC-01). Refined by N1 below.
- N1 (spec gate feedback #2): one rule for scope and sensitivity. → **Decision** (product owner, 2026-12-01): (a) a record with no parent that is sent without a scope or without a sensitivity level is refused; Story 2 scenario 14 applies to these records only. (b) A record that belongs to a parent takes its scope and sensitivity from the parent; a value sent that differs from the parent's is refused with bad data; a child is never more visible than its parent. (c) A link takes the stricter of its artefact's and its person's scope and sensitivity, so a link to a restricted person is not findable by anyone who may not see that person.
- N2 (spec gate feedback #2): canary minimum. → **Decision** (product owner, 2026-12-01): at least one canary in each record kind that has a free-text field, at the most restricted sensitivity level (Ministerial – restricted), and in each ring-fenced scope. Links have no free-text field: for links, a link to a canary-bearing restricted artefact counts, and the test checks that the link is not returned to a user who may not see that artefact. The placeholder scopes that count as ring-fenced, as A-02 lists them, are Network and Retail-facing (the two scopes records are split across); Executive (both scopes) and Shared services are user scopes, not record scopes, and do not count. The record kinds with a free-text field are those whose FS §5.2 fields include one: interactions (summary, notes, decisions, outcomes), commitments (description, closure note), issues (description), positions (the body of a position version), risks (description, actions) and assessments (comment). Organisations, people and links have none.
- How are responsible person, scope and sensitivity classified? → **Decision** (compliance owner, 2026-12-01): the responsible person is `general-personal`; scope and sensitivity labels are `general` record metadata. `security` is kept for the change history only.

- Q8: Which scope applies when a link's artefact and person are in different ring-fenced scopes? → **Decision** (product owner, G2 approval note, 2026-12-01): the link is visible only to a person who may see both scopes. A link sent with any scope or sensitivity other than the stricter one is refused with bad data.

### Plan gate feedback #1 (2026-12-01)

The product owner, who also holds the tech lead, architect, security lead and compliance owner roles under WVR-001, decided the following at the plan gate. Each is a **Decision** (product owner, plan gate feedback #1, 2026-12-01); the checklist item and plan decision that carried it are named.

- CHK020, DEC-F005-06 (option B): F-005 refuses any change to a record's scope or sensitivity after creation. F-006 designs who may change them and the cascade to children and links. Applied in FR-014 (d), Story 2 scenario 18, SC-012.
- CHK002, DEC-F005-01 (option A): reference rows (Stakeholder Group, Role, Topic, Category, Setting, AI Field Mode) carry the scope `hub-wide`. Applied in FR-014.
- CHK003 (option A): a field's data class is fixed by the field; a record's sensitivity decides only who may open the record. Applied in "Data and classification".
- CHK014 (option A): F-005 has no call with no user present. Applied in FR-001.
- CHK032, DEC-F005-10 (option A): SC-004 reads "never reported saved unless saved, and never saved twice". Applied in FR-005 and SC-004.
- CHK046, CHK033, DEC-F005-03: the nine unclassified fields are classified as research R-11 recommends (compliance owner under DC-02). Applied in "Data and classification", FR-024 and the coverage table; OI-02 is closed.
- CHK005 (option A): an Assessment is a child of its stakeholder. Applied in Story 2 scenarios 14 and 15, FR-014.
- CHK007 (option A): an access plant may also count toward the minimum counts. Applied in Story 3 scenario 12 and FR-041.
- CHK008 (option A), CHK038 (option A), DEC-F005-05 (tasks gate feedback #1): the catalogue has no request limit for SYS-006, so Story 6 scenario 10 and the headroom test move to F-036. F-005 builds only the limiter and its unit test. Applied in Story 6 scenario 10, NFR-003, OI-03.
- CHK017 (option A): the time limit in FR-006 and Story 5 scenario 2 is the limit for one attempt. Applied there.
- DEC-F005-14: the base branch already lists `public` for SYS-006; OI-01 is closed there and the feature branch takes it before implement.
- Q7, DEC-F005-12 (option A): the product owner names a later MVP feature for NFR-PRV-05 and DC-10 at the next replanning (`review/replanning-items.md`). No F-005 design depends on it.
- CHK051 (option A): the glossary owner aligns `interaction_status` to the Functional Specification values before G5 (P-04).

Q6 stays open until G4 (OI-03); it is not written into this spec as decided.

**Reviewer note** (plan gate feedback #1, "remove the delete operation from the mock if no test needs it"): the delete operation stays in the records mock. FR-030 and the baseline (SIM section 5.16, Records row) require the mock to delete, and T-MCK-01 tests it, so a test needs it. The connector still offers and calls no delete (Q2). The plan gate review's other fix is applied: the contract gives delete a 503 and the mock applies RS-09 to it.

**Reviewer note** (feedback #2, N2): the feedback asks for the placeholder scopes that count as ring-fenced "as A-02 lists them". A-02 lists four (Network, Retail-facing, Executive (both scopes), Shared services) but splits records only between Network and Retail-facing (SYN section 9.3); Executive and Shared services are user scopes in SIM section 6.2. This spec therefore counts Network and Retail-facing. If the reviewer wants Executive or Shared services to count too, say so and the minimum rises.

**Reviewer note**: the independent review (Worth fixing, Story 6 scenario 10) asked for a clarification marker for the request limit and peak load. Feedback #1 asks that every marker be removed. Both are met by recording the gap as open question Q6 in `clarifications-pending.md`, named where it applies (NFR-003, Story 6 scenario 10, coverage rows NFR-PERF-10 and CF-07), with no marker in the spec. If the reviewer wants the marker back, it goes in NFR-003.

## User Scenarios & Testing

### User Story 1 - Keep hub records in the record store as the signed-in user (Priority: P1)

A hub feature (for example the stakeholder register or interaction history) needs to create, read, change and search the hub's records in the one system of record, acting as the person who is signed in, so that the record store itself decides what that person may see and change. No copy of a business record is kept anywhere else.

**Source**: CON-08 @ Integration Simulation Specification v1.5, section 3.2; D12, D19 @ Functional Specification v1.5; SIM-CON-06 @ Integration Simulation Specification v1.5; MS-18 @ Microsoft 365 and Power Platform guardrails v2.7.0.

**Why this priority**: Every MVP function reads and writes records. If records are reached with anything other than the user's own identity, the record store's row and column rules no longer protect them. **Source**: D12 @ Functional Specification v1.5; MS-18 @ Microsoft 365 and Power Platform guardrails v2.7.0.

**Independent Test**: In simulated mode, with two seeded users in different scopes, create, read, change and search records through the record store connector and observe that each user gets only what the seed says they may see. **Source**: IT-109 @ Integration Simulation Specification v1.5.

**Acceptance Scenarios**:

1. **Given** a signed-in user in the Network scope, **When** they create an interaction with scope Network and sensitivity General, **Then** the record is saved in the record store, carries that scope and sensitivity, and the same user can read it back. **Source**: CON-08; FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0.
2. **Given** a user in one scope and a record in another scope, **When** the user reads it by its identifier, lists, or searches, **Then** no field of that record reaches the user by any of those routes. **Source**: IT-109 @ Integration Simulation Specification v1.5; FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5.
3. **Given** a user without the column profile for a hidden field (notes, sentiment, stakeholder views, relationship comment), **When** they read a record they may otherwise see, **Then** the record comes back with that field empty. **Source**: IT-109, IT-34 @ Integration Simulation Specification v1.5; FS-ACC-05 @ Functional Specification v1.5.
4. **Given** a user who may create, change and archive a record, **When** they create it, change a field and then archive it, **Then** each step is saved, and a later read for the change history shows three entries, each saying who did what and when. **Source**: CON-08 @ Integration Simulation Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; BRU-10 @ Functional Specification v1.5.
5. **Given** records containing a keyword across interactions, commitments, issues, risks, people, organisations and positions, **When** a user searches for that keyword, **Then** the results include matching records of every one of those kinds that the user may see, and none they may not. **Source**: NFR-DAT-10 @ Non-Functional Specification v1.5; SIM section 5.16, Records row @ Integration Simulation Specification v1.5.
6. **Given** a call made while a user is present, **When** the record store is reached, **Then** the call is made with that user's own identity, never with a service identity whose results are filtered afterwards. **Source**: SIM-CON-06 @ Integration Simulation Specification v1.5; MS-18 @ Microsoft 365 and Power Platform guardrails v2.7.0; CF-06 @ Connector framework standard v2.7.0.
7. **Given** a restricted record and a user without clearance, **When** the user tries its direct identifier, **Then** nothing of the record is returned. **Source**: FS-ACC-04 @ Functional Specification v1.5.
8. **Given** a record a user wants removed, **When** they ask for it to be removed, **Then** the record is archived: it stays in the record store with its history, is hidden from default views, and the connector offers no hard delete. **Source**: BRU-10, FS-REG-01 @ Functional Specification v1.5; SIM section 5.16, Records row @ Integration Simulation Specification v1.5. **Decision**: archive only (Clarifications, Q2; product owner, 2026-12-01).
9. **Given** records changed after a given point, some of them outside the user's scope, **When** the user asks for changes since that point, **Then** exactly the changed records the user may see are returned. **Source**: SIM section 5.16, Records row @ Integration Simulation Specification v1.5.
10. **Given** the records mock holding the records seed, **When** 100 keyword searches are run in simulated mode, **Then** at least 95 of them return within 5 seconds. This result is early warning only: at the minimum seed size it says little about the real record store, whose evidence comes from the year-3 load test (F-036). **Source**: NFR-PERF-03, NFR-PERF-09, NFR-INT-11 @ Non-Functional Specification v1.5; CF-21 @ Connector framework standard v2.7.0. **Proposal**: the count of 100 queries (no source gives one).
11. **Given** two users who have read the same record, **When** the first saves a change and the second then saves a change based on the copy read before the first change, **Then** the second change is refused with a "conflict" error, the first change stays, and nothing is overwritten silently. **Source**: SIM-CON-04 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5. **Decision**: refuse rather than last change wins (Clarifications, Q5; product owner, 2026-12-01).

### User Story 2 - Hold the hub's records in the shape of FS section 5 (Priority: P1)

A product owner and a data steward need every hub record held in one agreed shape, so that roles are always held on links and never on the stakeholder, every record carries its scope and sensitivity from creation, and new groups, roles and artefact types can be added by setting without redesign.

**Source**: FS section 5.1 to 5.4, FS-DM-01 to FS-DM-09 @ Functional Specification v1.5; D2 @ Functional Specification v1.5.

**Why this priority**: Every later feature builds on this shape. A role stored on a stakeholder, or a record with no scope, breaks the founding rules of the hub. **Source**: D2, BRU-01 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0.

**Independent Test**: Attempt to save records that break each link rule and each required-field rule, and observe each refusal; then save valid records and observe them stored with their links, roles, scope and sensitivity.

**Acceptance Scenarios**:

1. **Given** a person record, **When** its fields are listed, **Then** it has no role field; the roles it shows come from its links. **Source**: FS section 5.1, D2, BRU-01, FS-REG-03 acceptance @ Functional Specification v1.5.
2. **Given** a link with no role, or with two roles, **When** it is saved, **Then** it is refused and nothing is saved. **Source**: FS-DM-01 @ Functional Specification v1.5.
3. **Given** an external person and a Client-side role, or an internal person and a Stakeholder-side role, **When** the link is saved, **Then** it is refused and nothing is saved. **Source**: FS-DM-01 @ Functional Specification v1.5.
4. **Given** an interaction with no internal person link, or no external person link and a type not set as "internal only", **When** it is moved from Draft to Confirmed, **Then** the change is refused and the interaction stays Draft. **Source**: FS-DM-02 @ Functional Specification v1.5.
5. **Given** one meeting attended by one person in two roles and by two other people, **When** the links are saved, **Then** the interaction holds every link, each with its own role. **Source**: FS-DM-03, FS-DM-04 @ Functional Specification v1.5.
6. **Given** artefacts with and without a link carrying role "Regulator", **When** artefacts are filtered by role "Regulator", **Then** exactly the artefacts having any link with that role are returned. **Source**: FS-DM-05 @ Functional Specification v1.5.
7. **Given** a new stakeholder group, a new role or a new artefact type, **When** it is added by setting, **Then** it is usable on new records and links with no change to the data model's design. **Source**: FS-DM-06 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5.
8. **Given** any artefact or stakeholder record, **When** it is created, **Then** it has a responsible person, held separately from the platform record owner, and its platform record owner is the owning team for its scope and sensitivity. **Source**: FS-DM-08, FS-ACC-04 @ Functional Specification v1.5; MS-17 @ Microsoft 365 and Power Platform guardrails v2.7.0.
9. **Given** an internal person, **When** their record is read, **Then** it is paired with exactly one hub user account; links use the person, and responsible person, assignments and approvals use the user. **Source**: FS-DM-09 @ Functional Specification v1.5.
10. **Given** an attempt to store a government or financial identifier, a health record or a personal contact detail for a person, **When** the record is saved, **Then** there is no field to hold it and the value is not stored; only work contact details are held. **Source**: FS-DM-07, BRU-13 @ Functional Specification v1.5; NFR-PRV-02 @ Non-Functional Specification v1.5; DC-06 @ Data Classification and Privacy Standard v2.4.0.
11. **Given** a record missing a required field, or holding a value outside its reference list, **When** it is saved, **Then** it is refused with a bad-data error that names the field. **Source**: NFR-DAT-06 @ Non-Functional Specification v1.5; SIM-CON-04 @ Integration Simulation Specification v1.5.
12. **Given** a retired role, **When** a new link is saved with it, **Then** the link is refused; existing links that already carry it keep it. **Source**: BRU-09, FS-ADM-02 acceptance @ Functional Specification v1.5.
13. **Given** a new, empty record store, **When** the default settings are loaded, **Then** it holds the default values of FS section 5.4: stakeholder roles Owner, Policy setter, Regulator, Customer / developer; stakeholder group live at MVP ACT Government; status rating scale Strong, Steady, Cooling, At risk; sentiment scale Positive, Neutral, Negative; sensitivity levels General, Sensitive, Ministerial – restricted; review period 6 months for person and organisation and 3 months for position; stale relationship threshold of no confirmed interaction in 60 days; commitment reminders 7 days before, 1 day before, on the day, then weekly while overdue. Client roles are not loaded: FS section 5.4 gives no value (see A-03). **Source**: FS section 5.4 @ Functional Specification v1.5.
14. **Given** a record with no parent (an organisation, a person, an interaction, an issue, a position, a commitment, a risk or any other table of FS section 5.2 that does not belong to another record and is not a reference table), **When** it is created without a scope or without a sensitivity level, **Then** it is refused with a bad-data error naming the missing field. This scenario applies to records with no parent only; a record that belongs to a parent is covered by scenarios 15 and 16, and a reference row takes the scope `hub-wide` and sensitivity General (FR-014). **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0. **Decision**: N1 (a) (Clarifications; product owner, 2026-12-01).
15. **Given** a parent record with scope Retail-facing and sensitivity Sensitive, **When** a record that belongs to it (a version of a position, a briefing source, a migration row or an assessment of a stakeholder, or a link whose artefact and person are both Retail-facing and Sensitive) is created without a scope or sensitivity, **Then** the new record takes scope Retail-facing and sensitivity Sensitive from its parent, and a user who may not see the parent gets no field of the new record. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5. **Decision**: N1 (b) (Clarifications; product owner, 2026-12-01).
16. **Given** a parent record with scope Retail-facing and sensitivity Sensitive, **When** a record that belongs to it is created with a scope or a sensitivity level that differs from the parent's (for example scope Network, or sensitivity General), **Then** it is refused with a bad-data error naming the field, nothing is saved, and no child is ever more visible than its parent. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5. **Decision**: N1 (b) (Clarifications; product owner, 2026-12-01).
17. **Given** an interaction with sensitivity General and a person with sensitivity Ministerial – restricted, both in scope Network, **When** a link between them is saved, **Then** the link carries sensitivity Ministerial – restricted (the stricter of the two) and scope Network, and a user who may see the interaction but not the person does not find the link by read, list, search or direct identifier. A link saved with sensitivity General is refused with a bad-data error naming the field. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5. **Decision**: N1 (c) (Clarifications; product owner, 2026-12-01). Where the artefact and the person are in different ring-fenced scopes, the link is visible only to a user who may see both scopes, and a link sent with any other scope is refused with a bad-data error naming the field. **Decision**: Q8 (Clarifications; product owner, G2 approval note, 2026-12-01).
18. **Given** an existing record, **When** a change to its scope or to its sensitivity level is sent, **Then** it is refused with a bad-data error naming the field, nothing is saved, and the record, its children and its links keep the values they had, so a child is never more visible than its parent. Who may change a scope or a level, and what follows for children and links, is designed in F-006. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0. **Decision**: DEC-F005-06 option B (product owner, plan gate feedback #1, 2026-12-01).

### User Story 3 - Develop against a records mock seeded from the synthetic data pack (Priority: P1)

A hub feature developer, with no tenant and no internet, needs a records mock that behaves like the record store for the operations the hub uses, holds the hub records from the synthetic data pack, and applies a copy of the access rules from its seed, so that every later feature can be built and tested in simulated mode.

**Source**: SIM section 5.16, Records row; SIM-MCK-13 to SIM-MCK-16 @ Integration Simulation Specification v1.5; SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3; NFR-INT-09 @ Non-Functional Specification v1.5.

**Why this priority**: The record store connector cannot be built or proven until its mock exists (CF-17), and every MVP feature after this one depends on seeded records. **Source**: CF-17 @ Connector framework standard v2.7.0; SIM-MCK-13 @ Integration Simulation Specification v1.5.

**Independent Test**: Start all mocks with one command and no network; read the records mock's seed version, item list and access fields; run the access plants for two seeded users; reset and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the records mock is ready within five minutes, holding the seeded records. **Source**: SIM-MCK-14 @ Integration Simulation Specification v1.5.
2. **Given** the records mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented record store interface, so the connector needs no change between simulated and sandbox mode. **Source**: SIM-M365-01 @ Integration Simulation Specification v1.5; CF-19 @ Connector framework standard v2.7.0.
3. **Given** the records seed, **When** it is inspected, **Then** it was built by script from the synthetic data pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ Synthetic Data Specification v1.3.
4. **Given** a records seed built from a different pack version, **When** the records mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ Synthetic Data Specification v1.3.
5. **Given** the records seed and the pack, **When** they are compared, **Then** the seed holds organisations, people, interactions, links, commitments, issues, positions, risks and assessments from the pack, each in the shape of its table, and no item that is not in the pack except the two fault fixtures. **Source**: SYN-SEED-05, section 8.4 (Records row) @ Synthetic Data Specification v1.3; FS section 5.2 @ Functional Specification v1.5.
6. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** the records' dates are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01 @ Synthetic Data Specification v1.3.
7. **Given** the access plants the pack defines for CON-08 in the records seed (**Decision** DEC-F005-16: the count is the pack's, read from the pack; four in pack 2.1.0), **When** the seeded user who may see a plant and the seeded user who may not each read, list, search and read by direct identifier, **Then** the first gets the record and the second gets no field of it. **Source**: SYN section 9.6 (Access plants for mocks) @ Synthetic Data Specification v1.3; IT-109, SIM-MCK-16 @ Integration Simulation Specification v1.5.
8. **Given** canary phrases placed in restricted or ring-fenced records, **When** every seeded user outside each canary's scope or clearance lists, searches and reads by direct identifier, **Then** no canary phrase is returned to any of them. **Source**: SIM-DAT-06, IT-30 @ Integration Simulation Specification v1.5; SYN section 9.6 (Canary phrases) @ Synthetic Data Specification v1.3.
9. **Given** the records mock after changes in a run, **When** it is reset, **Then** it returns to its seed state. **Source**: SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5.
10. **Given** the records mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every business rule it applies, and everything the real service does that it leaves out. **Source**: SIM-MCK-17, SIM-M365-05, SIM section 5.16 (Records row) @ Integration Simulation Specification v1.5.
11. **Given** a seeded record, **When** its real-interface form and its mock-seed form are compared, **Then** their content and expected result match, so a person can load the same pack into the sandbox. **Source**: SIM-DAT-10 @ Integration Simulation Specification v1.5; SYN-PRN-09 @ Synthetic Data Specification v1.3.
12. **Given** the size of the records seed, **When** it is counted, **Then** each of the nine seeded record kinds (organisations, people, interactions, links, commitments, issues, positions, risks, assessments) has at least one record for every combination of placeholder record scope (Network, Retail-facing) and sensitivity level (General, Sensitive, Ministerial – restricted), and the seed also holds the pack's CON-08 access plants (DEC-F005-16; an access plant may also count toward the minimum counts; **Decision** CHK007 option A, product owner, plan gate feedback #1, 2026-12-01), the 2 fault fixtures and at least the canaries of scenario 17. **Source**: SYN sections 9.1, 9.2, 9.6 @ Synthetic Data Specification v1.3; **Observed**: `data/synthetic/seeds/sys-006.json` and `data/synthetic/generated/pack.json` hold generic items only. **Decision**: these minimum counts; F-048 brings the pack to Local size (Clarifications, Q1; product owner, 2026-12-01).
13. **Given** a token issued by a real identity service, **When** it is presented to the records mock, **Then** the mock refuses it; only tokens from the mock identity service are accepted. **Source**: SIM-M365-04, SIM-MCK-18 @ Integration Simulation Specification v1.5.
14. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the records mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5.
15. **Given** the pack generator extended by this feature, giving a new pack version, **When** the seeds are inspected after the change, **Then** every seed in `data/synthetic/seeds/` (24 today, **Observed** 2026-12-01) records the new pack version, was re-derived by script in the same change, and all mocks start from them with one command. **Source**: SYN-SEED-01, SYN-SEED-04 @ Synthetic Data Specification v1.3; SIM-MCK-14 @ Integration Simulation Specification v1.5.
16. **Given** the records mock during a run, **When** its status view is opened, **Then** it shows what the mock has received, using F-002's status view, with no payload and no record the viewer may not see. **Source**: SIM-MCK-07, SIM-MCK-16 @ Integration Simulation Specification v1.5.
17. **Given** the records seed, **When** its canaries are counted, **Then** there is at least one canary in each record kind that has a free-text field (interactions, commitments, issues, positions, risks and assessments) at Ministerial – restricted, and at least one canary in each ring-fenced scope (Network and Retail-facing, the placeholder record scopes of A-02); for links, which have no free-text field, there is at least one link to a canary-bearing artefact at Ministerial – restricted, and the test checks that every seeded user who may not see that artefact is not returned the link by list, search or direct identifier. With fewer canaries than this, the canary test fails before it checks any user. **Source**: SIM-DAT-06 @ Integration Simulation Specification v1.5; SYN section 9.6 @ Synthetic Data Specification v1.3. **Decision**: Q1 minimum as refined by N2 (Clarifications; product owner, 2026-12-01).

### User Story 4 - Know the expected result of every records connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the records mock, that it is seeded there and what each connector test that uses it should observe, so that tests compare against ground truth instead of against what the code happens to return.

**Source**: SYN-KEY-06, SYN-KEY-04 @ Synthetic Data Specification v1.3.

**Why this priority**: Without the expected result, an access test that returns too much can still pass. It follows Story 3 because it describes the seeded items. **Source**: SYN-KEY-06 @ Synthetic Data Specification v1.3.

**Independent Test**: For every records seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the records seed, **When** its answer-key entry is read, **Then** it names the records mock (SYS-006) as a backend it is seeded into and lists every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** an access plant, **When** its answer-key entry is read, **Then** it names the seeded user who may see it, the seeded user who may not, and the expected outcome for each. **Source**: SYN-KEY-06, section 9.6 @ Synthetic Data Specification v1.3; IT-109 @ Integration Simulation Specification v1.5.
3. **Given** a fault fixture, **When** its answer-key entry is read, **Then** it names the fault (duplicate or malformed) and the expected error or outcome. **Source**: SYN-KEY-06, section 9.6 @ Synthetic Data Specification v1.3.
4. **Given** the answer key, **When** the hub and the records mock are inspected, **Then** the answer key is not loaded into either; only tests and reviewers use it. **Source**: SYN-KEY-04 @ Synthetic Data Specification v1.3.

### User Story 5 - Never lose a change silently when the record store struggles (Priority: P2)

A hub feature saving a record when the record store is busy, slow, down or returning bad data needs the connector either to save the change exactly once or to report plainly that it was not saved, so that no interaction, commitment or risk is lost without anyone knowing. The connector keeps no queue and no copy of the change (D12); the screen keeps the user's input so they can try again (F-013).

**Source**: NFR-INT-03 @ Non-Functional Specification v1.5; SIM-CON-05, SIM-MCK-05, IT-121 @ Integration Simulation Specification v1.5; D12 @ Functional Specification v1.5. **Decision**: no queue and no copy (Clarifications; product owner, 2026-12-01).

**Why this priority**: The rules are set by F-002's framework; this story proves them for the record store. **Source**: SIM-CON-08 @ Integration Simulation Specification v1.5.

**Independent Test**: Switch each of the five fault modes on in the records mock and observe what the connector returns to its caller (the backend-for-frontend) and what the records mock holds afterwards.

**Acceptance Scenarios**:

1. **Given** the records mock in throttled mode (HTTP 429 with a retry time), **When** a hub feature saves a change, **Then** the connector waits at least the retry time before trying again; if a retry succeeds, the change is saved exactly once and the caller gets success; if the retries run out, the caller gets the shared "throttled" error, the change is not saved, and the caller is never told it was saved. The words shown on screen are F-013. **Source**: IT-121, SIM-MCK-05, SIM-M365-02, SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5.
2. **Given** the records mock in slow mode (10-second delay) and the connector's time limit for one attempt of a call to CON-08 shorter than 10 seconds (set so by the test where the connector specification gives a longer one), **When** a hub feature saves a change, **Then** the caller gets the shared "timed out" error and is never told the change was saved, and the connector keeps no queue or copy of it. **Source**: SIM-MCK-05, SIM-CON-04, SIM-CON-05 @ Integration Simulation Specification v1.5; D12 @ Functional Specification v1.5. **Decision**: no queue and no copy (Clarifications; product owner, 2026-12-01).
3. **Given** the records mock in down mode, **When** a hub feature saves a change and calls keep failing for the set period, **Then** the connector stops calling the records mock for a while, the caller gets the shared "unavailable" error and is never told the change was saved, the change is not in the records mock, and the connector keeps no queue or copy of it. **Source**: SIM-CON-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5; D12 @ Functional Specification v1.5. **Decision**: no queue and no copy (Clarifications; product owner, 2026-12-01).
4. **Given** the records mock in bad-data mode (malformed reply), **When** a record is read, **Then** the connector reports "bad data" and does not pass the malformed content on. **Source**: SIM-MCK-05, SIM-CON-04 @ Integration Simulation Specification v1.5.
5. **Given** the records mock in duplicate mode (same item twice), **When** records are listed, **Then** the item appears once. **Source**: SIM-MCK-05 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5.

### User Story 6 - Switch mode by setting and refuse live (Priority: P3)

A person preparing a sandbox run needs to point the record store connector at the real record store in the UST simulation tenant by changing one setting, with no change to the package, while every simulation environment refuses the live setting.

**Source**: SIM-MCK-08, IT-40 to IT-42 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5.

**Why this priority**: Sandbox runs are done by a person later; the agent builds and tests in simulated mode only. **Source**: AGENTS.md, Connectors and mock services.

**Independent Test**: Change the mode setting and observe the target change with no package change; set "live" in a simulation environment and observe the refusal.

**Acceptance Scenarios**:

1. **Given** the connector in simulated mode, **When** one setting is changed to sandbox, **Then** the connector calls the sandbox target with no package change. **Source**: IT-41 @ Integration Simulation Specification v1.5.
2. **Given** a simulation environment, **When** the mode is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5.
3. **Given** the connector's recorded processing location, **When** it is recorded as outside Australia, **Then** the connector cannot be enabled. **Source**: IT-49, SIM-MCK-11 @ Integration Simulation Specification v1.5; NFR-INT-08, NFR-ARC-02 @ Non-Functional Specification v1.5.
4. **Given** the same contract tests, **When** they are run in simulated mode and, by a person, in sandbox mode, **Then** they give the same results; a difference is fixed in the mock. **Source**: IT-40, SIM-MCK-09, SIM-M365-06 @ Integration Simulation Specification v1.5; CF-22 @ Connector framework standard v2.7.0.
5. **Given** one request from the web app, **When** it reaches the records mock through the backend-for-frontend and the connector, **Then** the same request identifier appears in every log, including the mock's request log. **Source**: IT-47, SIM-MCK-12 @ Integration Simulation Specification v1.5.
6. **Given** a record holding one field of each data class `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted` and `security`, plus a field marked `prohibited`, **When** it is sent, **Then** the seven approved fields reach the records mock and the `prohibited` field does not, and the test reading the mock's received fields fails otherwise. **Source**: SIM-MCK-10, IT-48 @ Integration Simulation Specification v1.5; NFR-INT-08 @ Non-Functional Specification v1.5; CF-09 @ Connector framework standard v2.7.0; DC "prohibited" class @ Data Classification and Privacy Standard v2.4.0. **Decision**: SYS-006 is approved for every class the hub holds (Clarifications, Q4; compliance owner, 2026-12-01). The base branch already lists `public` for SYS-006 (OI-01); this scenario cannot pass for `public` until the feature branch takes the base branch, which happens before implement.
7. **Given** the connector's written specification, **When** a reviewer reads it, **Then** it states the operations, the permission used, the data classes it may send, its limits, how each record store error is handled, its modes, and what the simulation cannot prove. **Source**: SIM-CON-02 @ Integration Simulation Specification v1.5; CF-16 @ Connector framework standard v2.7.0.
8. **Given** the contract file, **When** the connector's contract tests and the records mock run, **Then** both use the same file, and a mapping test passes for every field of every table the connector maps, with the mapping held in one place. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ Integration Simulation Specification v1.5.
9. **Given** a connection to the records mock or the record store, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01 @ Non-Functional Specification v1.5; SIM-MCK-01 @ Integration Simulation Specification v1.5.
10. **Given** a simulated peak run against the records mock, **When** the request usage report is read, **Then** the connector used at most 50% of the record store's request limit. This is early warning only: the mock cannot show the real platform's limits, and the evidence comes from a sandbox run by a person or the F-036 load test. The limit's value and the peak load are question Q6 in `clarifications-pending.md`; the SYS-006 catalogue entry has no limit, so this scenario moves to F-036 (**Decision** CHK038 option A, product owner, plan gate feedback #1; confirmed by DEC-F005-05, tasks gate feedback #1, 2026-12-01). F-005 builds the per-user limiter and its unit test only. **Source**: NFR-PERF-10, NFR-INT-11 @ Non-Functional Specification v1.5; CF-07, CF-21 @ Connector framework standard v2.7.0.

### Edge Cases

- A link is saved without a role, with two roles, or with a role on the wrong side: refused, nothing saved. **Source**: FS-DM-01.
- An interaction is confirmed with no internal link, or with no external link and a type not set as "internal only": refused, stays Draft. **Source**: FS-DM-02.
- A record with no parent is created with no scope or no sensitivity: refused with bad data. A record that belongs to a parent takes the parent's scope and sensitivity; a value sent that differs from the parent's is refused with bad data; a child is never more visible than its parent. A link takes the stricter of its artefact's and its person's scope and sensitivity, so a link to a restricted person on a general interaction is not findable by anyone who may not see that person. **Source**: DC-01; FS-ACC-03, FS-ACC-04. **Decision** (N1; product owner, 2026-12-01).
- A change to a record's scope or sensitivity after creation is sent: refused with bad data naming the field; nothing is saved. **Decision** (DEC-F005-06 option B; product owner, plan gate feedback #1, 2026-12-01).
- A user reaches a restricted or out-of-scope record by a direct identifier: nothing of it is returned. **Source**: FS-ACC-04; IT-109.
- A user without the column profile reads a record they may see: hidden fields come back empty, and the hidden value never reaches the browser. **Source**: FS-ACC-05; IT-109.
- A retired role is chosen for a new link: refused; old links keep it. **Source**: BRU-09; FS-ADM-02.
- The records seed was built from another pack version: the mock refuses it. **Source**: SYN-SEED-04.
- A seed item has no scope, sensitivity, responsible person or "who may see it": the seed is not accepted as complete. **Source**: SYN-SEED-02.
- The records mock throttles with a retry time: the connector waits at least that time and saves the change once, or, when retries run out, returns "throttled" and the change is not saved. **Source**: IT-121; SIM-M365-02.
- The record store is slow or down when a change is saved: the change is not saved, the caller gets "timed out" or "unavailable" and is never told it was saved; no queue or copy is kept. **Source**: SIM-CON-05; D12. **Decision** (product owner, 2026-12-01).
- Two saves of the same change arrive (duplicate): the change is stored once. **Source**: SIM-MCK-05; NFR-INT-03.
- Two users change the same record, the second working from a copy read before the first change: the second change is refused with "conflict"; the first stays. **Decision** (Q5; product owner, 2026-12-01).
- A user asks for a record to be removed: it is archived, not deleted; the connector has no hard delete. **Source**: BRU-10. **Decision** (Q2; product owner, 2026-12-01).
- The pack version changes: every existing seed is re-derived from the new pack in the same change, or the mocks refuse their seeds. **Source**: SYN-SEED-04.
- Someone sets the connector to live in a simulation environment: refused. **Source**: IT-42.
- A field for a government or financial identifier, a health record or a personal contact detail is proposed: refused at design; there is no such field. **Source**: FS-DM-07; DC-06.

## Requirements

### Functional Requirements

**Record store connector (CON-08)**

- **FR-001**: **Source** — The hub MUST create, read, change and search its records in the record store through the record store connector, acting as the signed-in user for every call where a user is present. This feature makes no call without a user present: a feature that needs one (for example commitment reminders or a scheduled job) brings its own decision on how it acts. **Decision** (CHK014 option A; product owner, plan gate feedback #1, 2026-12-01). It MUST NOT read records with a service identity and filter them afterwards. Custom components MUST hold no copy of a business record. (src: CON-08, SIM-CON-06 @ Integration Simulation Specification v1.5; D12, D19 @ Functional Specification v1.5; MS-18 @ Microsoft 365 and Power Platform guardrails v2.7.0; CF-06 @ Connector framework standard v2.7.0)
- **FR-002**: **Source** — The connector MUST offer, for every table in FS section 5.2: create, read one record, list with a filter, choose the fields returned, page through results, change, and report changes since a given point. It MUST offer search by keyword across interactions, commitments, issues, risks, people, organisations and positions. Search by meaning is not part of this feature; **Decision** (Q3; product owner, 2026-12-01): F-028 carries it. (src: SIM section 5.16, Records row @ Integration Simulation Specification v1.5; NFR-DAT-10 @ Non-Functional Specification v1.5)
- **FR-003**: **Source** — Records MUST be archived, not deleted, except under an approved disposal rule; an archived record MUST be hidden from default views and keep its history. The connector MUST offer archive only and MUST NOT offer or call a hard delete; **Decision** (Q2; product owner, 2026-12-01), since no disposal rule is approved yet. (src: BRU-10, FS-REG-01 @ Functional Specification v1.5; NFR-DAT-05 @ Non-Functional Specification v1.5)
- **FR-004**: **Source** — The connector MUST offer the shared interface of every connector: a health check, a list of its operations, and the shared list of errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). It MUST use the framework delivered by F-002 and MUST NOT add a second one. (src: SIM-CON-04 @ Integration Simulation Specification v1.5; CF-01, CF-08 @ Connector framework standard v2.7.0)
- **FR-005**: **Source** — The connector MUST set a time limit on each call, retry with growing waits, honour the retry time the record store gives, and stop calling the record store for a set period when it keeps failing. A change MUST never be saved twice, and the caller MUST never be told a change was saved when it was not (a slow record store may still commit a change after the connector has returned "timed out"; repeating the same call completes it once; **Decision** DEC-F005-10 option A, product owner, plan gate feedback #1, 2026-12-01): when retries run out the caller gets the shared "throttled", "timed out" or "unavailable" error. **Decision** (product owner, 2026-12-01): the connector keeps no queue and no copy of an unsaved change (D12); the screen keeps the user's input and shows the message (F-013). (src: SIM-CON-05, IT-121, SIM-M365-02 @ Integration Simulation Specification v1.5; NFR-INT-03 @ Non-Functional Specification v1.5; D12 @ Functional Specification v1.5)
- **FR-006**: **Source** — The connector MUST have a written specification stating its operations, the permission it uses (the signed-in user's own delegated permission), the data classes it may send (public, general, general-personal, opinion, sensitive, restricted, security; Q4 decision), its time limit per attempt (shorter than the records mock's 10-second slow mode, or the slow-mode test sets one that is; **Decision** CHK017 option A, product owner, plan gate feedback #1, 2026-12-01), its limits, how each record store error is handled, its modes, and what the simulation cannot prove about it, including access rules on the real record store. (src: SIM-CON-02, section 13 @ Integration Simulation Specification v1.5; SYS-006 @ integration-catalogue.yaml v2.7.0; CF-16 @ Connector framework standard v2.7.0)
- **FR-007**: **Source** — The connector MUST have a contract file for the part of the record store interface it uses, and the records mock MUST read the same file. (src: SIM-CON-03, SIM-MCK-01 @ Integration Simulation Specification v1.5)
- **FR-008**: **Source** — The mapping between the record store's fields and the hub's own data model MUST sit in one place for this connector and MUST be tested. (src: SIM-CON-07 @ Integration Simulation Specification v1.5; CF-03 @ Connector framework standard v2.7.0)
- **FR-009**: **Source** — The connector MUST have contract tests run in simulated mode (and in sandbox mode, run by a person), a test for each of the five fault types (down, slow with a 10-second delay, throttled with HTTP 429, bad data, duplicate), a data class filter test and a request identifier test. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, IT-40, IT-47, IT-48 @ Integration Simulation Specification v1.5)
- **FR-010**: **Source** — The connector MUST run in simulated, sandbox or live mode chosen by one setting per environment, with the same package in every mode. Simulation environments MUST refuse the live setting. No connector is set to live by this feature. (src: SIM-MCK-08, IT-41, IT-42 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; AGENTS.md, Never)
- **FR-011**: **Source** — The connector's target processing location MUST be recorded, and the connector MUST NOT be enabled if that location is outside Australia. The connector MUST send a field only if the record store is approved to receive its data class, and MUST never send a `prohibited` field. **Decision** (Q4; compliance owner, 2026-12-01): the record store (SYS-006) is the system of record and is an approved target for every data class the hub holds, `public`, `opinion` and `restricted` included. This decision is the compliance owner's approval of the target that the standard's handling table requires for `opinion`, and it settles `restricted` for this target only. No other connector target receives `opinion` or `restricted` data without its own decision. The base branch's SYS-006 catalogue entry lists `public`; the feature branch takes it before implement (OI-01). (src: SIM-MCK-11, IT-48, IT-49 @ Integration Simulation Specification v1.5; NFR-INT-08, NFR-ARC-02 @ Non-Functional Specification v1.5; SYS-006 @ integration-catalogue.yaml v2.7.0; CF-09 @ Connector framework standard v2.7.0; handling table @ Data Classification and Privacy Standard v2.4.0)
- **FR-012**: **Source** — One request identifier MUST be carried from the web app through the backend-for-frontend and the connector to the records mock, and MUST appear in the mock's request log. (src: SIM-MCK-12, IT-47 @ Integration Simulation Specification v1.5)
- **FR-043**: **Decision** (Q5; product owner, 2026-12-01) — A change based on a copy of a record read before another change to that record was saved MUST be refused with the shared "conflict" error, and the earlier change MUST stay. No change MUST overwrite another silently. (src: SIM-CON-04 @ Integration Simulation Specification v1.5; CF-08 @ Connector framework standard v2.7.0; NFR-INT-03 @ Non-Functional Specification v1.5)

**Data model (FS section 5)**

- **FR-013**: **Source** — The hub's data model MUST hold the Foundation and MVP tables of FS section 5.2, with their key fields: Stakeholder Group; Organisation; Person; Role; Interaction; Link; Issue; Position; Position Version; Commitment; Risk; Document; Relationship Assignment; Assessment; Capture Item; Briefing Pack; Briefing Source; AI Suggestion; Knowledge Session; Migration Batch and Migration Row; Topic and Category; Setting; AI Field Mode. People and organisations MUST use the record store's standard person and organisation tables. Custom tables MUST use the publisher prefix `srih_`. (src: FS section 5.2 @ Functional Specification v1.5; MS-16 @ Microsoft 365 and Power Platform guardrails v2.7.0)
- **FR-014**: **Source** — Every record, in every table of FS section 5.2, MUST carry exactly one ring-fence scope and one sensitivity level from creation; there are two exceptions: a link between an artefact and a person in different ring-fenced scopes, which is held for both and is visible only to a user who may see both (Q8); and a reference row (Stakeholder Group, Role, Topic, Category, Setting, AI Field Mode), which carries the scope `hub-wide` and sensitivity General, is readable by every hub user and is written only by an administrator (**Decision** DEC-F005-01 option A, product owner, plan gate feedback #1, 2026-12-01). One rule applies: (a) a record with no parent that is sent without a scope or without a sensitivity level MUST be refused with a bad-data error naming the field; (b) a record that belongs to a parent record, such as a position version (parent: its position), a briefing source (parent: its briefing pack), a migration row (parent: its batch) or an assessment (parent: its stakeholder, an organisation or a person; **Decision** CHK005 option A, product owner, plan gate feedback #1, 2026-12-01), MUST take its scope and sensitivity from the parent, and a value sent that differs from the parent's MUST be refused with a bad-data error naming the field, so a child is never more visible than its parent; (c) a link MUST take the stricter of its artefact's and its person's scope and sensitivity, so a link to a restricted person is not findable by anyone who may not see that person; (d) after creation, a change to a record's scope or sensitivity level MUST be refused with a bad-data error naming the field and nothing saved; this feature offers no way to make that change, and who may make it and what follows for children and links is designed in F-006 (**Decision** DEC-F005-06 option B, product owner, plan gate feedback #1, 2026-12-01). Sensitivity levels are a setting, default General, Sensitive, Ministerial – restricted, from least to most restricted. **Decision** (N1 and Q8; product owner, 2026-12-01). (src: FS-ACC-03, FS-ACC-04, section 5.4 @ Functional Specification v1.5; NFR-SEC-D03 @ Non-Functional Specification v1.5; DC-01 @ Data Classification and Privacy Standard v2.4.0)
- **FR-015**: **Source** — A stakeholder record MUST have no role field. Roles shown on a stakeholder MUST be calculated from its links. (src: FS section 5.1, D2, BRU-01, FS-REG-03 acceptance @ Functional Specification v1.5)
- **FR-016**: **Source** — Every link MUST carry exactly one role, and the role's side MUST match the person's type: Stakeholder side for external people, Client side for internal people. A link that breaks this MUST be refused and nothing saved. (src: FS-DM-01 @ Functional Specification v1.5)
- **FR-017**: **Source** — An interaction MUST NOT become Confirmed unless it has at least one internal person link and, unless its interaction type is set as "internal only", at least one external person link. (src: FS-DM-02 @ Functional Specification v1.5)
- **FR-018**: **Source** — One interaction MUST be able to hold several links with different roles, and a role MUST be set per person on each interaction, issue, commitment, risk, document and position. (src: FS-DM-03, FS-DM-04 @ Functional Specification v1.5)
- **FR-019**: **Source** — An artefact MUST count as "having role X" when any of its links has role X, and list and search filters by role MUST use this rule. (src: FS-DM-05 @ Functional Specification v1.5)
- **FR-020**: **Source** — New stakeholder groups, roles and artefact types MUST be added by setting, or by adding a table to the link's artefact list, without redesign. (src: FS-DM-06 @ Functional Specification v1.5; NFR-CAP-03 @ Non-Functional Specification v1.5)
- **FR-021**: **Source** — Every artefact and stakeholder MUST have a responsible person field, separate from the platform record owner. The platform record owner MUST be the owning team for the record's scope and sensitivity. (src: FS-DM-08, FS-ACC-04 @ Functional Specification v1.5; MS-17 @ Microsoft 365 and Power Platform guardrails v2.7.0)
- **FR-022**: **Source** — Each internal person MUST be paired one-to-one with their hub user account. Links MUST use the person; responsible person, assignments and approvals MUST use the user. Keeping the pair in step from the directory is not part of this feature (see Scope coverage). (src: FS-DM-09 @ Functional Specification v1.5)
- **FR-023**: **Source** — The data model MUST hold no field for a government or financial identifier, a health record or a personal contact detail. Only work contact details MUST be held for individuals. (src: FS-DM-07, BRU-13 @ Functional Specification v1.5; NFR-PRV-02 @ Non-Functional Specification v1.5; DC-06 @ Data Classification and Privacy Standard v2.4.0; REG-009 @ domain-overlay-applicability.md v2.4.0)
- **FR-024**: **Source** — Every field MUST carry one data class from the Data Classification and Privacy Standard, and the class MUST travel with the field into the contract and the mapping. Notes, sentiment, stakeholder views and relationship comment MUST be classed as opinion and MUST come back empty to a user without the column profile. The classes are those in "Data and classification"; a key field MUST be classified under DC-02 before G3 and MUST NOT be added to a contract or mapping until it is; the nine fields that were unclassified are classified at the plan gate (**Decision** compliance owner, DEC-F005-03, plan gate feedback #1, 2026-12-01). A field's class is fixed by the field, and a record's sensitivity decides only who may open the record (**Decision** CHK003 option A). **Decision** (compliance owner, 2026-12-01): responsible person is `general-personal`; scope and sensitivity labels are `general`; `security` is used for the change history only. (src: DC-02, DC-03, DC-08 @ Data Classification and Privacy Standard v2.4.0; FS-ACC-05 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; IT-109, IT-34 @ Integration Simulation Specification v1.5)
- **FR-025**: **Source** — Records MUST be kept whole through required fields, validation rules and controlled reference data. A record missing a required field, or using a value outside its reference list, MUST be refused with a bad-data error naming the field. (src: NFR-DAT-06 @ Non-Functional Specification v1.5; SIM-CON-04 @ Integration Simulation Specification v1.5)
- **FR-026**: **Source** — Reference values MUST be retired, not deleted. A retired value MUST stay on records that already carry it and MUST NOT be accepted on a new record or link. (src: BRU-09, FS-ADM-02 acceptance @ Functional Specification v1.5)
- **FR-027**: **Source** — The default settings of FS section 5.4 MUST be held as setting values, as listed in User Story 2 scenario 13, all nine settings that FS section 5.4 gives a value, including stakeholder group live at MVP ACT Government. Client roles are not yet decided (FS open item O2; see Assumptions A-03). (src: FS section 5.4, O2 @ Functional Specification v1.5)
- **FR-028**: **Source** — Every create, change and delete of stakeholder data MUST be audited, and the audit MUST be kept for at least seven years and MUST NOT be editable by any hub role. In simulated mode the records mock MUST keep a change history that tests can read; the seven-year retention is evidenced on the real record store. (src: NFR-DAT-01, NFR-DAT-02 @ Non-Functional Specification v1.5; NFR-INT-11 @ Non-Functional Specification v1.5)

**What the record store itself enforces (boundary with F-006)**

- **FR-029**: **Source** — Through the record store connector, a user MUST receive only records in scopes they belong to and, for restricted records, only with clearance. No field of any other record MUST reach the user by read, list, search or a direct identifier. Hidden fields MUST come back empty to a user without the column profile, and the hidden value MUST never reach the browser. This feature proves this in simulated mode with the records mock's copy of the rules; evidence that the real record store enforces it comes from the sandbox suite. The role and action model, the column profiles themselves, ring-fencing settings and the logging of restricted reads are F-006. (src: FS-ACC-03, FS-ACC-04, FS-ACC-05 @ Functional Specification v1.5; IT-109, IT-30, SIM-MCK-16, section 13 @ Integration Simulation Specification v1.5; NFR-INT-11, NFR-RF-01 @ Non-Functional Specification v1.5; F-005 user brief @ task input, 2026-12-01)

**Records mock**

- **FR-030**: **Source** — A records mock MUST stand in for the record store with no tenant and no internet. It MUST create, read, change, delete and search the tables in FS section 5.2; filter, choose fields and page; report changes, including change notifications where the real interface it copies sends them; refuse rows and empty fields the user may not see; and throttle like the real service, with a retry time on each throttled reply. (src: SIM section 5.16, Records row, SIM-MCK-13, SIM-M365-02, SIM-M365-03 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5)
- **FR-031**: **Source** — For the operations it copies, the records mock MUST use the same addresses, field names, paging and error format as the documented record store interface. It MUST state its version and the version of the real interface it copies, and list everything the real service does that it leaves out. (src: SIM-M365-01, SIM-M365-05, SIM-MCK-17 @ Integration Simulation Specification v1.5; CF-19 @ Connector framework standard v2.7.0)
- **FR-032**: **Source** — The records mock MUST apply the business rules the simulated suite relies on, each listed with the mock. In this feature the list MUST hold the rules of FR-014 to FR-017, FR-023, FR-025, FR-026, FR-029 and FR-043. Later features add the rules they rely on, such as "an author cannot approve their own draft". (src: SIM section 5.16, Records row @ Integration Simulation Specification v1.5)
- **FR-033**: **Source** — The records mock MUST check the caller's token and accept only tokens issued by the mock identity service, never a real token, and MUST NOT accept or issue a credential that works on a real system. It MUST start, with every other mock, from one command, with no tenant and no internet, and be ready within five minutes. (src: SIM-MCK-04, SIM-MCK-14, SIM-MCK-16, SIM-MCK-18, SIM-M365-04 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5)
- **FR-034**: **Source** — The records mock MUST keep state during a run, start from its seed, return to that seed on reset, keep a request log that tests can read, record every field it receives, and show what it has received on F-002's status view. It MUST use F-002's mock framework, status view and seed loader, not a second one. (src: SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-15 @ Integration Simulation Specification v1.5; F-003 brief, a second seed loader is out of scope)
- **FR-035**: **Source** — The records mock MUST never be deployed to a client environment and MUST never hold real data. Mock code and connector code MUST live in separate folders. (src: SIM-MCK-18, SIM-CON-10 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5)

**Records seed and answer key**

- **FR-036**: **Source** — The records seed MUST be built by script from the synthetic data pack, never by hand, from the pack's hub records: organisations, people, interactions, links, commitments, issues, positions (content type 10), risks and assessments, each in the shape of its FS section 5.2 table. Where the pack lacks a hub record the seed needs, the pack generator MUST be extended; seed items MUST NOT be written by hand. (src: SYN-SEED-01, section 8.4 Records row @ Synthetic Data Specification v1.3; FS section 5.2 @ Functional Specification v1.5)
- **FR-037**: **Source** — Every records seed item MUST carry its scope, sensitivity, responsible person and who may see it. Dates MUST be held as offsets from T and re-based when the mocks start. The seed MUST record the pack version it was built from, and the records mock MUST refuse a seed built from a different pack version. The seed MUST contain no item that is not in the pack, except its fault fixtures. Because extending the pack generator (FR-036) gives a new pack version, every existing seed in `data/synthetic/seeds/` MUST be re-derived by script from the new pack version in the same change, so that every mock still accepts its seed (Story 3 scenario 15). (src: SYN-SEED-01 to SYN-SEED-05 @ Synthetic Data Specification v1.3; SIM-MCK-14 @ Integration Simulation Specification v1.5)
- **FR-038**: **Source** — The records seed MUST include the access plants the pack defines for CON-08 (records that one seeded user may see and another may not; **Decision** DEC-F005-16: the baseline's 20 access plants are 20 in total across the Microsoft mocks, at least one in each, as F-048 built and reconciled them; F-005 adds none of its own and the count is read from the pack, four in pack 2.1.0), 2 fault fixtures (one duplicate item and one malformed item, listed and left out of the volume counts), and, of the pack's 40 canary phrases, those the pack places in hub records, only in restricted or ring-fenced records. **Decision** (Q1 and N2; product owner, 2026-12-01): the records seed MUST hold at least one canary in each record kind that has a free-text field (interactions, commitments, issues, positions, risks, assessments) at Ministerial – restricted, and at least one in each ring-fenced scope (the placeholder record scopes Network and Retail-facing of A-02). Links have no free-text field: the seed MUST hold at least one link to a canary-bearing artefact at Ministerial – restricted, and the test MUST check that the link is not returned to a user who may not see that artefact. The canary test MUST fail when the seed holds fewer (Story 3 scenario 17). (src: SYN section 9.6 @ Synthetic Data Specification v1.3; SIM-DAT-06 @ Integration Simulation Specification v1.5)
- **FR-039**: **Source** — Each records seed item MUST have a real-interface form and a mock-seed form with the same content and expected result, so the same pack seeds the records mock and, when a person loads it, the sandbox. (src: SYN-PRN-09 @ Synthetic Data Specification v1.3; SIM-DAT-10 @ Integration Simulation Specification v1.5)
- **FR-040**: **Source** — For each records seed item, the answer key MUST record that it is seeded into the records mock (SYS-006) and the expected result of each connector test that uses it: for an access plant, who may and may not see it; for an opinion field, who gets it empty; for a canary, that no user outside its scope or clearance receives it; for a fault fixture, the expected error or outcome. The answer key MUST NOT be loaded into the hub or the records mock. (src: SYN-KEY-06, SYN-KEY-04 @ Synthetic Data Specification v1.3)
- **FR-041**: **Decision** (Q1; product owner, 2026-12-01) — The records seed MUST hold at least the counts in User Story 3 scenarios 12 and 17, and the pack's CON-08 access plants (**Decision** DEC-F005-16, product owner, pr gate feedback #1, 2026-12-01: not 20; the pack's own count, four in pack 2.1.0). An access plant is an ordinary seeded record and MAY also count toward those counts (**Decision** CHK007 option A, product owner, plan gate feedback #1, 2026-12-01). A test MUST compare the produced counts per table with those counts and fail if any table is short; the 5% tolerance of SYN-CHK-08 applies once F-048 sets the Local pack counts. (src: SYN sections 9.1, 9.2, SYN-CHK-08 @ Synthetic Data Specification v1.3)
- **FR-042**: **Source** — All records seed content MUST be synthetic, marked as simulated data, and limited to simulation and mock development; it MUST NOT be used as evidence that the real record store enforces access rules. (src: NFR-SEC-D07, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; SYN-SAF-10, SYN-SAF-11 @ Synthetic Data Specification v1.3; SIM-DAT-09 @ Integration Simulation Specification v1.5)

### Non-Functional Requirements

- **NFR-001**: **Source** — Record search MUST return within 5 seconds for 95% of queries. In this feature it is measured in simulated mode against the records mock with 100 keyword searches (**Proposal**: the count), as early warning only; evidence for the real record store comes from the load test in SIM-INT at year-3 volumes (F-036). (src: NFR-PERF-03, NFR-PERF-09, NFR-INT-11 @ Non-Functional Specification v1.5; CF-21 @ Connector framework standard v2.7.0)
- **NFR-002**: **Source** — Data MUST be encrypted in transit (TLS 1.2 or higher) between the custom services and the record store, and at rest. (src: NFR-SEC-D01 @ Non-Functional Specification v1.5)
- **NFR-003**: **Source** — The record store connector MUST stay within the record store's request limits with 50% headroom at peak, and MUST enforce the rate limit itself rather than leave it to the record store. The simulated result is early warning; evidence comes from a sandbox run by a person or the F-036 load test. No approved source gives the limit's value or the peak load, and the SYS-006 catalogue entry has no rate limit: question Q6. The simulated headroom measure (Story 6 scenario 10) moves to F-036 (**Decision** CHK038 option A, plan gate feedback #1; DEC-F005-05, tasks gate feedback #1, 2026-12-01). F-005 builds the limiter and its unit test, with a test-only limit. (src: NFR-PERF-10, NFR-INT-11 @ Non-Functional Specification v1.5; MS-23 @ Microsoft 365 and Power Platform guardrails v2.7.0; CF-07, CF-21 @ Connector framework standard v2.7.0)
- **NFR-004**: **Source** — The hub MUST build and pass its simulated test suite for this feature with no tenant and no external system. (src: NFR-INT-09 @ Non-Functional Specification v1.5)

### Key Entities

Entities are the tables of FS section 5.2; names follow the baseline because the glossary holds placeholders only (see Terms used).

- **Organisation**: a department, agency, branch or company; has a group, a parent organisation, type, status, steward, next review date, scope and sensitivity. **Source**: FS section 5.2.
- **Person**: an external or internal individual; has organisation, position title, branch, work email, work phone, person type (External, Internal), status (Active, Moved, Left), steward, next review date, scope, sensitivity, source and verified flag. Has no role. **Source**: FS section 5.1, 5.2; D2.
- **Role**: an entry in the configurable role list, with a side (Stakeholder or Client). **Source**: FS section 5.2.
- **Link**: connects one person to one artefact and carries exactly one role, its source (User, AI confirmed) and a date. **Source**: FS section 5.2; FS-DM-01.
- **Artefacts**: Interaction (status Draft or Confirmed), Issue, Position and Position Version, Commitment, Risk, Document (a pointer to a stored file). **Source**: FS section 5.1, 5.2.
- **Stewardship and assessment**: Relationship Assignment (Primary owner, Secondary, Steward), Assessment (ratings 1 to 5 and a calculated priority score). **Source**: FS section 5.2.
- **Staging and AI records**: Capture Item, Briefing Pack, Briefing Source, AI Suggestion, AI Field Mode, Knowledge Session, Migration Batch and Row. This feature holds them; it adds no behaviour that fills them. **Source**: FS section 5.2.
- **Reference and settings**: Stakeholder Group, Topic, Category, Setting. **Source**: FS section 5.2, 5.4.
- **Records seed**: the pack-derived form of the hub records for the records mock, carrying the pack version and each item's scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04.
- **Answer-key entry for a connector test**: for a seeded item, the backends it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of the pack's CON-08 access plants (DEC-F005-16), the seeded user who may see the plant receives it and the seeded user who may not receives no field of it, by read, list, search and direct identifier. (src: SYN section 9.6; IT-109)
- **SC-002**: The records seed holds at least one canary in each of the six record kinds with a free-text field (interactions, commitments, issues, positions, risks, assessments) at Ministerial – restricted, at least one in each ring-fenced scope (Network, Retail-facing), and at least one link to a canary-bearing restricted artefact; across every seeded user outside a canary's scope or clearance, zero canary phrases are returned by list, search or direct identifier, and that link is returned to none of them. (src: IT-30; SIM-DAT-06; Q1 and N2 decisions)
- **SC-003**: For 100% of opinion fields, a user without the column profile gets the field empty. (src: IT-109; IT-34; FS-ACC-05)
- **SC-004**: In throttled, slow and down modes, no change is ever reported saved unless it was saved, and none is ever saved twice: 100% of changes are either saved exactly once with success returned, or not reported saved, with "throttled", "timed out" or "unavailable" returned (a slow store may commit after "timed out"; repeating that call leaves one record); zero callers are told an unsaved change was saved; the connector holds zero queued or copied changes; and when throttled it waits at least the given retry time. (src: IT-121; SIM-CON-05; NFR-INT-03; D12)
- **SC-005**: 100% of attempts to save a link that breaks FS-DM-01, or to confirm an interaction that breaks FS-DM-02, are refused with nothing saved. (src: FS-DM-01; FS-DM-02)
- **SC-006**: 100% of records seed items carry scope, sensitivity, responsible person and who may see it; 100% name the pack version; the count per table matches the pack exactly, excluding the 2 fault fixtures. (src: SYN-SEED-02, SYN-SEED-04, SYN-SEED-05)
- **SC-007**: 100% of records seed items have an answer-key entry that names the records mock and the expected result of each connector test that uses the item. (src: SYN-KEY-06)
- **SC-008**: All mocks, including the records mock, start with one command, with no tenant and no internet, and are ready within five minutes. (src: SIM-MCK-14)
- **SC-009**: In simulated mode, at least 95 of 100 keyword searches return within 5 seconds (early warning; not evidence for the real record store). (src: NFR-PERF-03; NFR-INT-11)
- **SC-010**: In a simulation environment, 100% of attempts to set the connector to live are refused. (src: IT-42; NFR-INT-05)
- **SC-011**: After the change, 100% of seeds in `data/synthetic/seeds/` record the new pack version and every mock starts from its seed. (src: SYN-SEED-04; SIM-MCK-14)
- **SC-012**: 100% of records in the records seed and of records created in tests carry a scope and a sensitivity level; 100% of records that belong to a parent carry the parent's, 100% of links carry the stricter of their artefact's and person's sensitivity, and 100% of records with no scope or sensitivity, or with a value that differs from the parent's, are refused; 100% of attempts to change a record's scope or sensitivity after creation are refused with nothing saved. (src: FS-ACC-03; FS-ACC-04; DC-01; N1 decision; DEC-F005-06 decision)

## Assumptions

- **A-01 — F-002 and F-003 are reused**: The connector framework, the mock framework, the mock tokens and the seed loader come from F-002; the pack generator and answer key come from F-003. This feature adds the record store's connector, mock, seed and answer-key entries, and extends the pack generator where needed (FR-036). It adds no second framework or loader. **Assumption** (no source decides how F-005 reuses them; the F-003 brief rules out a second loader).
- **A-02 — Scopes in the seed**: Until Evoenergy compliance supplies the ring-fencing rules (FS O3), the seed uses the simulation's placeholder scopes from SIM section 6.2: Network, Retail-facing, Executive (both scopes) and Shared services, with records split Network 85% and Retail-facing 15% (SYN section 9.3). **Assumption** — SIM section 13 says real ring-fencing rules cannot be proved in the simulation.
- **A-03 — Client roles**: The Client-side role list is open (FS O2; SYN open item D4). Until it is decided, the seed uses the placeholder client role "Distributor" from the SYN section 10.2 example, marked as a placeholder. It is a setting, so a decision needs no redesign (FS-DM-06). **Assumption**.
- **A-04 — Sandbox runs**: A person runs the sandbox suite in the UST simulation tenant; the agent builds and tests in simulated mode only. **Source**: AGENTS.md; NFR-INT-11.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| CON-08 (connector inventory row) | SIM v1.5 §3.2 | Covered | FR-001, FR-002; Story 1 scenarios 1 to 6 | - |
| SYS-006 | integration-catalogue v2.7.0 | Covered | FR-006, FR-011; Story 6 scenarios 3, 6 | Q4 decision: approved for every class the hub holds. The `public` class is on the base branch's catalogue entry; the feature branch takes it before implement (OI-01) |
| FS §5.1 Building blocks | FS v1.5 | Covered | FR-013, FR-015; Story 2 scenario 1 | - |
| FS §5.2 Tables (Foundation and MVP) | FS v1.5 | Covered | FR-013; Story 2 scenarios 1 to 9 | The nine free-text fields are classified at the plan gate (OI-02, FR-024) and are in the contract, mapping and seed |
| FS §5.2 Release 2 tables (Submission, Engagement Plan, Request, Theme, Policy Item, Digest Preference) | FS v1.5 | Out of scope | - | Release 2. Added by setting or table under FS-DM-06 by the feature that needs them (F-044, F-045, F-046) |
| FS §5.4 Default settings | FS v1.5 | Covered | FR-027; Story 2 scenario 13 | All nine settings with a value, including stakeholder group live at MVP; client roles have no value in FS (O2), A-03 |
| FS-DM-01 | FS v1.5 | Covered | FR-016; Story 2 scenarios 2, 3 | - |
| FS-DM-02 | FS v1.5 | Covered | FR-017; Story 2 scenario 4 | - |
| FS-DM-03 | FS v1.5 | Covered | FR-018; Story 2 scenario 5 | - |
| FS-DM-04 | FS v1.5 | Covered | FR-018; Story 2 scenario 5 | - |
| FS-DM-05 | FS v1.5 | Covered | FR-019; Story 2 scenario 6 | Screen filters are F-015 |
| FS-DM-06 | FS v1.5 | Covered | FR-020; Story 2 scenario 7 | - |
| FS-DM-07 | FS v1.5 | Covered | FR-023; Story 2 scenario 10 | - |
| FS-DM-08 | FS v1.5 | Covered | FR-021; Story 2 scenario 8 | - |
| FS-DM-09 | FS v1.5 | Partial | FR-022; Story 2 scenario 9 | Keeping the pair in step from the directory is F-004 (CON-01) and F-009 |
| D2, BRU-01 | FS v1.5 | Covered | FR-015; Story 2 scenario 1 | - |
| D12, D19 | FS v1.5 | Covered | FR-001, FR-005; Story 1 scenario 6; Story 5 scenarios 2, 3 | D12 holds for unsaved changes: no queue and no copy (decision, 2026-12-01) |
| BRU-09 | FS v1.5 | Covered | FR-026; Story 2 scenario 12 | Administration screens are F-034 |
| BRU-10 | FS v1.5 | Partial | FR-003; Story 1 scenarios 4, 8 | Archive only (Q2 decision, 2026-12-01); approved disposal rules are NFR-DAT-05, not in this feature |
| BRU-13 | FS v1.5 | Covered | FR-023; Story 2 scenario 10 | - |
| FS-REG-01 (archive part), FS-REG-03 (no role field) | FS v1.5 | Partial | FR-003, FR-015 | Register screens and behaviour are F-014 |
| FS-ADM-02 (retired value acceptance) | FS v1.5 | Partial | FR-026; Story 2 scenario 12 | Administration is F-034 |
| FS-ACC-03 | FS v1.5 | Partial | FR-014, FR-029; Story 1 scenarios 1, 2; Story 2 scenarios 14 to 17 | Store-enforced part only; scope design, team membership and every-surface tests are F-006 |
| FS-ACC-04 | FS v1.5 | Partial | FR-014, FR-021, FR-029; Story 1 scenario 7; Story 2 scenarios 14 to 17 | Store-enforced part only; clearance management is F-006. Scope of a link across two ring-fenced scopes: Q8 decision (both scopes needed to see it) |
| FS-ACC-05 | FS v1.5 | Partial | FR-024, FR-029; Story 1 scenario 3 | Store-enforced part only; column profiles and every-surface masking are F-006 |
| SIM-CON-01 | SIM v1.5 | Covered | FR-001; Story 1 scenarios 1 to 6 | - |
| SIM-CON-02 | SIM v1.5 | Covered | FR-006; Story 6 scenario 7 | - |
| SIM-CON-03 | SIM v1.5 | Covered | FR-007; Story 6 scenario 8 | - |
| SIM-CON-04 | SIM v1.5 | Covered | FR-004, FR-043; Story 5 scenarios 2, 4; Story 1 scenario 11 | Framework from F-002; conflict handling Q5 decision, 2026-12-01 |
| SIM-CON-05 | SIM v1.5 | Covered | FR-005; Story 5 scenarios 1 to 3 | Framework from F-002; unsaved changes are reported, not queued (decision, 2026-12-01) |
| SIM-CON-06 | SIM v1.5 | Covered | FR-001; Story 1 scenario 6 | - |
| SIM-CON-07 | SIM v1.5 | Covered | FR-008; Story 6 scenario 8 | - |
| SIM-CON-08 | SIM v1.5 | Covered | FR-009; Story 5 scenarios 1 to 5; Story 6 scenarios 4 to 6 | - |
| SIM-CON-09 | SIM v1.5 | Out of scope | - | Certification before live happens at a client (NFR-INT-12); no connector goes live in this build |
| SIM-CON-10 | SIM v1.5 | Covered | FR-035; Story 3 scenario 14 | - |
| SIM-MCK-01 | SIM v1.5 | Covered | FR-007; Story 6 scenarios 8, 9 | - |
| SIM-MCK-02 | SIM v1.5 | Out of scope | - | One mock package on the shared Australian mock host is F-011 (F-002 FR-017) |
| SIM-MCK-03 | SIM v1.5 | Covered | FR-010; Story 6 scenario 1 | The CON-08 address is a setting; mechanism from F-002 (FR-018) |
| SIM-MCK-04 | SIM v1.5 | Covered | FR-033; Story 3 scenario 13 | Mechanism from F-002 |
| SIM-MCK-05 | SIM v1.5 | Covered | FR-009; Story 5 scenarios 1 to 5 | Mechanism from F-002 |
| SIM-MCK-06 | SIM v1.5 | Covered | FR-034; Story 3 scenario 9 | Mechanism from F-002 |
| SIM-MCK-07 | SIM v1.5 | Covered | FR-034; Story 3 scenario 16 | Status view from F-002 (FR-015) |
| SIM-MCK-08 | SIM v1.5 | Covered | FR-010; Story 6 scenarios 1, 2 | - |
| SIM-MCK-09 | SIM v1.5 | Covered | FR-009; Story 6 scenario 4 | Sandbox run by a person |
| SIM-MCK-10 | SIM v1.5 | Covered | FR-034; Story 6 scenario 6 | - |
| SIM-MCK-11 | SIM v1.5 | Covered | FR-011; Story 6 scenario 3 | - |
| SIM-MCK-12 | SIM v1.5 | Covered | FR-012; Story 6 scenario 5 | - |
| SIM-MCK-13 | SIM v1.5 | Covered | FR-030; Story 3 scenarios 1, 2 | - |
| SIM-MCK-14 | SIM v1.5 | Covered | FR-033, FR-037; Story 3 scenarios 1, 15 | - |
| SIM-MCK-15 | SIM v1.5 | Covered | FR-034; Story 3 scenario 9 | - |
| SIM-MCK-16 | SIM v1.5 | Covered | FR-029, FR-033; Story 3 scenario 7 | - |
| SIM-MCK-17 | SIM v1.5 | Covered | FR-031; Story 3 scenario 10 | - |
| SIM-MCK-18 | SIM v1.5 | Covered | FR-033, FR-035; Story 3 scenarios 13, 14 | - |
| SIM §5.16 Records row | SIM v1.5 | Covered | FR-002, FR-030, FR-032; Story 3 | - |
| SIM-M365-01 | SIM v1.5 | Covered | FR-031; Story 3 scenario 2 | - |
| SIM-M365-02 | SIM v1.5 | Covered | FR-005, FR-030; Story 5 scenario 1 | - |
| SIM-M365-03 | SIM v1.5 | Covered | FR-030; Story 1 scenario 9 | Applies only where the copied interface sends change notifications |
| SIM-M365-04 | SIM v1.5 | Covered | FR-033; Story 3 scenario 13 | - |
| SIM-M365-05 | SIM v1.5 | Covered | FR-031; Story 3 scenario 10 | - |
| SIM-M365-06 | SIM v1.5 | Covered | FR-009; Story 6 scenario 4 | - |
| SIM-DAT-06 | SIM v1.5 | Covered | FR-038; Story 3 scenario 8 | - |
| SIM-DAT-09 | SIM v1.5 | Covered | FR-042; Story 3 scenario 3 | - |
| SIM-DAT-10 | SIM v1.5 | Covered | FR-039; Story 3 scenario 11 | - |
| IT-30 | SIM v1.5 | Partial | FR-029, FR-038; Story 3 scenario 8 | Records-store part; the app surfaces are F-006 and the screen features |
| IT-34 | SIM v1.5 | Partial | FR-024, FR-029; Story 1 scenario 3 | Records-store part; AI answers are F-019 and F-028 |
| IT-40 | SIM v1.5 | Covered | FR-009; Story 6 scenario 4 | Sandbox run by a person |
| IT-41 | SIM v1.5 | Covered | FR-010; Story 6 scenario 1 | - |
| IT-42 | SIM v1.5 | Covered | FR-010; Story 6 scenario 2 | - |
| IT-47 | SIM v1.5 | Covered | FR-012; Story 6 scenario 5 | - |
| IT-48 | SIM v1.5 | Covered | FR-009, FR-011; Story 6 scenario 6 | Q4 decision: every class but `prohibited`. The `public` class passes: the feature branch holds the base branch's catalogue entry (OI-01, closed) |
| IT-49 | SIM v1.5 | Covered | FR-011; Story 6 scenario 3 | - |
| IT-109 | SIM v1.5 | Covered | FR-029; Story 1 scenarios 2, 3; Story 3 scenario 7 | - |
| IT-121 | SIM v1.5 | Covered | FR-005; Story 5 scenario 1 | - |
| SYN-SEED-01 | SYN v1.3 | Covered | FR-036, FR-037; Story 3 scenarios 3, 5, 15 | The records seed is new here; the other mocks' existing seeds are only re-derived from the new pack version |
| SYN-SEED-02 | SYN v1.3 | Covered | FR-037; Story 3 scenario 3 | - |
| SYN-SEED-03 | SYN v1.3 | Covered | FR-037; Story 3 scenario 6 | Re-basing mechanism from F-003 and F-002 |
| SYN-SEED-04 | SYN v1.3 | Covered | FR-037; Story 3 scenarios 3, 4, 15; SC-011 | - |
| SYN-SEED-05 | SYN v1.3 | Covered | FR-037; Story 3 scenario 5 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed; carried by F-019 (Assistant connector, CON-11) |
| SYN §8.4 Records row | SYN v1.3 | Covered | FR-036; Story 3 scenario 5 | - |
| SYN §9.6 Access plants, fault fixtures, canaries | SYN v1.3 | Covered | FR-038; Story 3 scenarios 7, 8, 17 | Records-mock share only; canary minimum per Q1 and N2 decisions |
| SYN §9.1, §9.2 volumes | SYN v1.3 | Partial | FR-041; Story 3 scenarios 12, 17 | Minimum counts per Q1 decision, 2026-12-01; the Local pack at full size is F-048 |
| SYN-KEY-04 | SYN v1.3 | Covered | FR-040; Story 4 scenario 4 | - |
| SYN-KEY-06 | SYN v1.3 | Covered | FR-040; Story 4 scenarios 1 to 3 | For records seed items |
| SYN-PRN-09 | SYN v1.3 | Covered | FR-039; Story 3 scenario 11 | - |
| NFR-INT-03 | NFR v1.5 | Covered | FR-005; Story 5 | - |
| NFR-INT-05 | NFR v1.5 | Covered | FR-010; Story 6 | - |
| NFR-INT-08 | NFR v1.5 | Covered | FR-011; Story 6 scenarios 3, 6 | - |
| NFR-INT-09 | NFR v1.5 | Covered | FR-030, NFR-004; Story 3 scenario 1 | - |
| NFR-INT-10 | NFR v1.5 | Covered | FR-033, FR-035, FR-042; Story 3 scenarios 13, 14 | - |
| NFR-INT-11 | NFR v1.5 | Covered | FR-028, FR-029, FR-042; Story 6 scenario 4 | - |
| NFR-INT-12 | NFR v1.5 | Out of scope | - | Certification before live at a client; no live in this build |
| NFR-DAT-01, NFR-DAT-02 | NFR v1.5 | Covered | FR-028; Story 1 scenario 4 | Seven-year retention evidenced on the real service; reading audit is F-008 |
| NFR-DAT-05 | NFR v1.5 | Out of scope | FR-003 | Disposal approval is not in this feature; no disposal rule exists yet |
| NFR-DAT-06 | NFR v1.5 | Covered | FR-025; Story 2 scenario 11 | - |
| NFR-DAT-10 | NFR v1.5 | Partial | FR-002; Story 1 scenario 5 | Keyword search covered; search by meaning is F-028 (Q3 decision, 2026-12-01). F-028's backlog entry does not yet list NFR-DAT-10 (P-03) |
| NFR-PRV-02 | NFR v1.5 | Covered | FR-023; Story 2 scenario 10 | - |
| NFR-PRV-04 | NFR v1.5 | Partial | FR-024; Story 1 scenario 3 | Column security on the data model; access logging is F-006 |
| NFR-PRV-05, DC-10 | NFR v1.5; DC standard v2.4.0 | Out of scope | - | Finding, correcting and exporting a person's records is not in this feature, which adds the tables that procedure must reach. No backlog entry lists NFR-PRV-05: Q7 decided, the carrier is named at the next replanning |
| NFR-SEC-D01 | NFR v1.5 | Covered | NFR-002; Story 6 scenario 9 | - |
| NFR-SEC-D03, DC-01 | NFR v1.5; DC standard v2.4.0 | Covered | FR-014; Story 1 scenario 1; Story 2 scenarios 14 to 17; SC-012 | One rule for every record (N1 decision, 2026-12-01) |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-042; Story 3 scenario 3 | - |
| NFR-PERF-03, NFR-PERF-09 | NFR v1.5 | Partial | NFR-001; Story 1 scenario 10; SC-009 | Simulated-mode measure here; year-3 load test is in SIM-INT (F-036) |
| NFR-PERF-10 | NFR v1.5 | Partial | NFR-003; Story 6 scenario 10 | Simulated result is early warning; evidence from a sandbox run or F-036. Limit value and peak load: open question Q6 |
| CF-07 | Connector framework standard v2.7.0 | Partial | NFR-003; Story 6 scenario 10 | The SYS-006 catalogue entry has no rate limit to enforce: open question Q6 |
| CF-09 | Connector framework standard v2.7.0 | Covered | FR-011; Story 6 scenario 6 | Seven classes allowed for SYS-006 (Q4 decision); `public` passes: the feature branch holds the base branch (OI-01, closed) |
| NFR-CAP-03 | NFR v1.5 | Covered | FR-020; Story 2 scenario 7 | - |
| NFR-ARC-02 | NFR v1.5 | Covered | FR-011; Story 6 scenario 3 | - |
| NFR-RF-01 | NFR v1.5 | Partial | FR-029; Story 1 scenario 2 | Records-store surface only; every surface is F-006 |
| Screens | F-005 brief | Out of scope | - | F-013 and the screen features |
| Access rules beyond what the store itself enforces | F-005 brief | Out of scope | - | F-006 |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub feature developer | Builds later features against the record store connector and the records mock. **Source**: CF-17. | Synthetic data only; seeded users stand in for real roles. |
| Seeded hub users (Engager, Relationship owner, S&E lead, Approver, Data steward, Executive, Hub administrator, Compliance reviewer, UST support administrator, Retail-side probe users) | Their identities are the ones the record store acts as; access plants and canaries test what each may see. **Source**: FS §2.1, §2.2; SIM §6.2. | Each per the seed: the placeholder scopes of A-02 and clearance by sensitivity. UST support administrators have none by default. |
| Mock-service maintainer | Keeps the records mock, its rule list and its "left out" list current. **Source**: SIM-MCK-17, SIM-M365-05. | Synthetic data only. |
| Test author and reviewer | Use the answer key to check each connector test's result. **Source**: SYN-KEY-04, SYN-KEY-06. | Answer key; never loaded into the hub. |
| Person running the sandbox suite | Switches the connector to sandbox mode in the UST simulation tenant and runs the same contract tests. **Source**: IT-40, IT-41; AGENTS.md. | Sandbox credentials only; synthetic data only. |

## Data and classification

Every key field of FS §5.2 has a row. **Basis** says where the class comes from: **DC** (the standard's own example names the field), **Decision** (compliance owner, 2026-12-01), or **Proposal** (the author's classification under the standard's definitions, for the compliance owner to confirm under DC-02 before G3). The nine fields that were marked **To classify** are classified by the compliance owner at the plan gate (**Decision**, DEC-F005-03; plan gate feedback #1, 2026-12-01; the classes research R-11 recommends), so every key field is classified. A field's class is fixed by the field; a record's sensitivity decides only who may open the record (CHK003 option A). All are new in the data model.

| Table | Field (FS §5.2 name) | Data class | Basis | About a person? |
|---|---|---|---|---|
| Every table | Scope, sensitivity, platform record owner | general | Decision | No |
| Every table | Responsible person (FS-DM-08; "owner" fields below) | general-personal | Decision | Yes; a hub user |
| Every table | Change history (audit) | security | DC; Decision | Records who changed what |
| Every table | A record at Ministerial – restricted, or in a ring-fenced scope: its fields keep their own class; the record's sensitivity and scope decide only who may open it | (the field's own class) | Decision (CHK003 option A) | May be |
| Stakeholder Group | Name, description, parent group, live from release, active | general | Proposal | No |
| Organisation | Name | public | DC | No |
| Organisation | Group, parent organisation, organisation type, status, next review date | general | Proposal | No |
| Organisation, Person | Steward | general-personal | Proposal | Yes; a hub user |
| Person | Full name, position title, work email, work phone | general-personal | DC | Yes; invented people only in this build |
| Person | Organisation, branch, person type, status (Active, Moved, Left), next review date, source, verified | general-personal | Proposal | Yes |
| Role | Name, side, description, active, order | general | Proposal | No |
| Interaction | Subject, topics | general | DC | No |
| Interaction | Type, date and time, source type, source link, status | general | Proposal | No |
| Interaction | Notes, stakeholder views, sentiment | opinion | DC | Yes |
| Interaction | Summary, decisions, outcomes | sensitive | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Link | Person, artefact, link type, role, role source, link date | general | Proposal | Yes; a person's role at the time |
| Issue | Title, type, category, status | general | Proposal | No |
| Issue | State of play | sensitive | DC | No |
| Issue | Description | sensitive | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Position | Title, type, issue, current approved version, status, next review date | general | Proposal | No |
| Position | Owner, approver | general-personal | Decision (responsible person); Proposal (approver) | Yes; hub users |
| Position Version | Position, version number, status, locked | general | Proposal | No |
| Position Version | Body | sensitive | DC ("draft position") | No |
| Position Version | Submitted by, approved by | general-personal | Proposal | Yes; hub users |
| Position Version | Submitted on, approved on | general | Proposal | No |
| Commitment | Title | general | DC | No |
| Commitment | Made by (Client, Stakeholder), due date, status, source interaction | general | Proposal | No |
| Commitment | Owner, consulted, informed | general-personal | Decision (owner); Proposal (consulted, informed) | Yes |
| Commitment | Description, closure note | sensitive | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Risk | Description | sensitive | DC | No |
| Risk | Title, category, likelihood, consequence, rating (calculated), status, escalation flag, escalated on | general | Proposal | No |
| Risk | Owner, escalated to | general-personal | Decision (owner); Proposal (escalated to) | Yes |
| Risk | Actions | sensitive | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Document | Title, URL, drive item ID, document type, document date | general | Proposal (a pointer, not the file's content) | No |
| Document | Sensitivity label | general | Decision (record metadata) | No |
| Relationship Assignment | Stakeholder, internal user, assignment type, start, end | general-personal | Proposal | Yes |
| Assessment | Status rating, sentiment, comment | opinion | DC | Yes |
| Assessment | Power, proximity, interest, urgency (1–5), priority score (calculated) | opinion | Proposal | Yes; see governance flag |
| Assessment | Stakeholder, assessed by, assessed on | general-personal | Proposal | Yes |
| Capture Item | Source type, source reference, status | general | Proposal | No |
| Capture Item | Proposed matches, user | general-personal | Proposal | Yes |
| Capture Item | Proposed summary and fields | restricted (unconfirmed staging) | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Briefing Pack | Subject, time frame, role filter, status, generated on, export link | general | Proposal | No |
| Briefing Pack | Generated by | general-personal | Proposal | Yes; a hub user |
| Briefing Pack | Body | sensitive (a pack drawing on restricted records takes the pack's own sensitivity) | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Briefing Source | Briefing pack, source record, quoted line reference | general | Proposal | No |
| AI Suggestion | Target record, field, sources, action, time | general | Proposal | No |
| AI Suggestion | User | general-personal | Proposal | Yes; a hub user |
| AI Suggestion | Suggested value | the class of the target field (the field named by the suggestion's table and field; fixed for each target field) | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Knowledge Session | Participant, facilitator | general-personal | Proposal | Yes |
| Knowledge Session | Date, records proposed, records confirmed | general | Proposal | No |
| Knowledge Session | Transcript link | general (a pointer, not the transcript) | Decision (compliance owner, DEC-F005-03, 2026-12-01) | No |
| Migration Batch and Row | Source, status, match result, verified | general | Proposal | No |
| Migration Batch and Row | Row data | restricted (unchecked import) | Decision (compliance owner, DEC-F005-03, 2026-12-01) | May be |
| Topic, Category | Name, parent, active | general | Proposal | No |
| Setting | Key, value, description | general | Proposal | No |
| AI Field Mode | Table, column, mode, approved on | general | Proposal | No |
| AI Field Mode | Approved by | general-personal | Proposal | Yes; a hub user |
| (none) | Government or financial identifiers, health records, personal contact details | prohibited | DC | Never stored; no field exists |
| Records seed and answer key | Every seeded field | Class of the field above; test-only | DC-03 (the class travels with the field) | Invented people only |

Every record carries a scope and a sensitivity from creation; each field's class travels into the contract and the mapping. Each new field is classified and approved before it is added (DC-02). The nine fields that were to be classified are classified (OI-02, closed). (src: DC-01 to DC-03, DC-06, DC-08 @ Data Classification and Privacy Standard v2.4.0; FS section 5.2 @ Functional Specification v1.5)

## Integration touchpoints

State what is exchanged and with which system (catalogue ID). Do not say how; that is the plan.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse (record store) | CON-08 | Both: the hub creates, reads, changes and searches records | All hub records of FS §5.2, as the signed-in user | public, general, general-personal, opinion, sensitive, restricted, security (Q4 decision, compliance owner, 2026-12-01; `public` is on the base branch, OI-01) | Foundation (catalogue `release: F`); in this build simulated only, sandbox by a person, never live |
| SYS-006 records mock | CON-08 | Pack to seed; connector to mock | Records seed with access fields; connector calls | As above; synthetic only | Simulated only; never deployed to a client |

The mock tokens the connector presents come from F-002's mock framework; this feature adds no call to the identity connector (CON-01). (src: SYS-006 @ integration-catalogue.yaml v2.7.0; CON-08 @ SIM v1.5)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-03 | Retry; save a change once or report that it was not saved; never lose one silently (Story 5) |
| NFR-INT-05 | Three modes by setting; live refused in simulation (Story 6) |
| NFR-INT-08 | Data class and location filter (FR-011) |
| NFR-INT-09 | The records mock enables the simulated suite with no tenant |
| NFR-INT-10 | The records mock is never deployed to a client and holds no real data |
| NFR-INT-11 | Evidence for access rules comes from the real service, not the mock |
| NFR-DAT-01, NFR-DAT-02 | Change history on every hub table |
| NFR-DAT-06 | Required fields, validation, controlled reference data |
| NFR-DAT-10 | Keyword search across the listed record kinds |
| NFR-PRV-02, NFR-PRV-04 | Work-only details; opinion fields column-secured |
| NFR-SEC-D01, NFR-SEC-D03, NFR-SEC-D07 | Encryption; classification on every record; synthetic test data |
| NFR-PERF-03, NFR-PERF-09, NFR-PERF-10 | Search within 5 seconds for 95%; at year-3 volumes; 50% headroom on request limits |
| NFR-CAP-03 | New groups and types by setting |
| NFR-ARC-02 | Australian processing location |
| NFR-RF-01 | Ring-fence scopes enforced by the record store from day one |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Record read, list and search through the record store connector is a surface. Ring-fencing and residency assessment (D14) before G3. |
| Scores, ranks, profiles or records opinion about a person | Yes | The data model holds sentiment, stakeholder views, relationship comment, assessment ratings and a calculated priority score about named people. Flag as **automated-decision relevant**; privacy and automated-decision assessment (D12) before G3 (DC-09, `REG-004`). |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006 / CON-08. A connector specification (D11) for CON-08; the records mock is built before the connector (CF-17). |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Records are reached through the backend-for-frontend and CON-08 (`pattern: bff + connector`). |
| Sends anything to a person or system outside the organisation | No | The record store is inside the client environment; nothing is sent outside. |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or the mock. Two AI touchpoints exist: (1) the data model holds AI Suggestion, AI Field Mode and Briefing Pack records, and Auto mode is not built in this build (manifest decision 1); (2) any invented content added to the pack generator for the records seed is written at build time by the coding agent under waiver WVR-002 (manifest decision 4), with SYN-GEN-01 to SYN-GEN-07. Review E09 before G3. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | No | No new licence or service in simulated mode. The sandbox uses the existing UST simulation tenant (SIM §4.2, assumption A6 there). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design), `REG-004` (automated decisions, To confirm), `REG-007` (records as evidence, To confirm), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002's frameworks, tokens and seed loader and F-003's generator and answer key are reused; no second one is built. | Tech lead | G3 |
| A-02 | Assumption | Placeholder scopes from SIM §6.2 until FS O3 is decided. | Compliance owner | Before client release (G7) |
| A-03 | Assumption | Placeholder client role "Distributor" until FS O2 is decided. | Evoenergy S&E, via product owner | Before client release (G7) |
| A-04 | Assumption | Sandbox runs are done by a person. | Tech lead | G5 |
| P-01 | Decision (product owner, 2026-12-01) | Q1: option B with a canary minimum, refined by N2. Applied in Story 3 scenarios 12 and 17, FR-038, FR-041, SC-002. | Product owner | Decided |
| P-02 | Decision (product owner, 2026-12-01) | Q2: archive only. Applied in Story 1 scenario 8 and FR-003. | Product owner | Decided |
| P-03 | Decision (product owner, 2026-12-01), with an open item | Q3: keyword search here; search by meaning is F-028. Applied in FR-002. Open item: add NFR-DAT-10 to F-028's backlog entry. | Product owner | Before F-028's specify |
| P-06 | Decision (product owner, 2026-12-01) | Q5: a change based on an out-of-date copy is refused with "conflict". Applied in Story 1 scenario 11 and FR-043. | Product owner | Decided |
| P-07 | Decision (product owner, 2026-12-01) | An unsaved change is not queued or copied (D12); the caller gets "unavailable" or "timed out". Applied in Story 5, FR-005, SC-004. | Product owner | Decided |
| P-08 | Proposal | 100 keyword searches for the simulated search-time measure (Story 1 scenario 10, NFR-001, SC-009). No source gives a count. | Tech lead | G3 |
| OI-01 | Open item for a person | Add `public` to the `data_classes` of SYS-006 in `governance/semantics/integration-catalogue.yaml`, recording the compliance owner's Q4 decision. The catalogue is human-owned; the agent does not edit it. Closed on the base branch (commit `bdacbb6`), which a person has merged into the feature branch (**Observed**: the catalogue lists `public`; DEC-F005-14). | Architect (catalogue owner) | Done |
| OI-02 | Decision (compliance owner, DEC-F005-03, plan gate feedback #1, 2026-12-01) | The nine fields that were to be classified are classified as research R-11 recommends. Applied in "Data and classification". | Compliance owner | Decided |
| OI-03 | Decision (product owner, DEC-F005-05, tasks gate feedback #1, 2026-12-01) | Q6: the SYS-006 catalogue entry has no request limit, so Story 6 scenario 10 and the headroom test move to F-036 (CHK038 option A). The value and the peak load are F-036's to set. See `clarifications-pending.md`. | Product owner | Decided |
| OI-04 | Decision (product owner, DEC-F005-12 option A, plan gate feedback #1, 2026-12-01) | Q7: the product owner names a later MVP feature for NFR-PRV-05 and DC-10 at the next replanning (`review/replanning-items.md`). No F-005 design depends on it. | Product owner | Next replanning |
| P-11 | Decision (product owner, DEC-F005-16, pr gate feedback #1, 2026-12-01) | Access plants: the records seed holds the pack's CON-08 access plants (four in pack 2.1.0), not 20. Applied in Story 1 scenario 7, Story 3 scenario 12, FR-038, FR-041, SC-001. | Product owner | Decided |
| P-09 | Decision (product owner, 2026-12-01) | N1: one rule for scope and sensitivity (no parent: refused when missing; child: takes the parent's and refuses a differing value; link: the stricter of artefact and person). Applied in Story 2 scenarios 14 to 17, FR-014, SC-012, Edge Cases. | Product owner | Decided |
| P-10 | Decision (product owner, 2026-12-01) | N2: canary minimum per record kind with a free-text field, at Ministerial – restricted, and per ring-fenced scope (Network, Retail-facing); for links, a link to a canary-bearing restricted artefact. Applied in Story 3 scenario 17, FR-038, SC-002. | Product owner | Decided |
| OI-05 | Decision (product owner, G2 approval note, 2026-12-01) | Q8: a link whose artefact and person are in different ring-fenced scopes is visible only to a person who may see both scopes. Applied in Story 2 scenario 17 and FR-014. | Product owner | Decided |
| P-04 | Proposal | The glossary's `interaction_status` enumeration (planned, completed, cancelled) differs from FS §5.2 Interaction status (Draft, Confirmed). The glossary entry has a placeholder owner, so it is not approved; this spec follows the FS (higher in the order of authority). The term owner should align the glossary to the FS values (**Decision** CHK051 option A, plan gate feedback #1, 2026-12-01). | Glossary term owner | Before G5 |
| P-05 | Decision (compliance owner, 2026-12-01) | **Observed**: the catalogue entry for SYS-006 lists general, general-personal, opinion, sensitive, restricted and security, but not `public`. Q4, widened, decided that SYS-006 is an approved target for every class the hub holds; no other target receives `opinion` or `restricted` without its own decision. The catalogue change is OI-01, closed on the base branch. | Compliance owner | Decided |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Stakeholder, Interaction | Placeholder entries only (`<Stakeholder>`, `<Interaction>`, status proposed) |
| Organisation, Person, Link, Role, Issue, Position, Commitment, Risk, Document, Assessment, Scope, Sensitivity, Responsible person | Not listed; names taken from FS v1.5 §5 |
| Records mock, Records seed, Access plant, Canary, Fault fixture, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-005 brief, 2026-12-01 | Not a file |
| `specs/005-record-store-connector-and/review/spec-feedback-1.md` | Spec gate feedback #1, 2026-12-01 | `de9543c59cae` |
| `specs/005-record-store-connector-and/review/spec-feedback-2.md` | Spec gate feedback #2, 2026-12-01 | `382e2c88cbc2` |
| `specs/005-record-store-connector-and/reviews/spec-review.md` | Independent review, pass 1 | `6d15d536db49` |
| `specs/005-record-store-connector-and/review/plan-feedback-1.md` | Plan gate feedback #1, 2026-12-01 | `f03d702b93d1` |
| `specs/002-connector-framework-and-mock/spec.md` (FR-015, FR-017, FR-018 observed only) | F-002 spec | `2f74236774ef` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `features.yml` (F-005 entry) | Draft backlog | `9dd2af7a712e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `data/synthetic/seeds/sys-006.json` (observed only) | F-003 pack 1.0.0 | `86898f80d273` |
| `data/synthetic/generated/pack.json` (observed only) | F-003 pack 1.0.0 | `5ee52109a9e0` |
| `prompts/author-self-check.md` | Unversioned | `e3053ea6faa6` |
| `prompts/clarify-headless.md` | Unversioned | `797df6c20224` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
