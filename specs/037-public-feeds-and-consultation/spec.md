# Feature Specification: Public Feeds and Consultation Portal Connectors

**Feature Branch**: `sdd/F-037`

**Created**: 2026-12-04

**Status**: Draft, for review at G2.

**Input**: User description: "Feature F-037 - Public feeds and consultation portal connectors. Create the feature with --number 37 --short-name public-feeds-and-consultation. Describe WHAT is wanted and why, never how it is built. Brief: Connectors CON-15 and CON-16 with their mocks (SIM sections 5.4 and 5.5). Read only. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Live use. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a person's decision, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-04. Questions Q1 to Q5 (with Q1 settling the question raised in OI-02) were decided in spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04, the coordinator acting for the product owner under the overnight delegation of 4 December 2026); each is marked **Decision** with that reference. Spec feedback 2 (`review/spec-feedback-2.md`, 2026-12-05) repeats feedback 1 word for word and re-confirms each decision; it also settles the two points of review pass 2 (session "spec gate, feedback 2" below). No assumed default is left in this spec.

**Short names used below**: SIM = Integration Simulation Specification v1.5; SYN = Synthetic Data Specification v1.3; FS = Functional Specification v1.5; NFR = Non-Functional Specification v1.5; Catalogue = `governance/semantics/integration-catalogue.yaml` v2.7.0; CF = Connector framework standard v2.7.0; DC = Data classification and privacy standard v2.4.0. The **feeds mock** is the public directory and policy feeds mock (SIM 5.4, SYS-013). The **portal mock** is the consultation and submissions portal mock (SIM 5.5, SYS-023).

## Clarifications

### Session 2026-12-04 (specify, no person available)

Five questions had no answer in an approved source. Each was written to `clarifications-pending.md` with options and a recommended default. All five are now decided (session below).

### Session 2026-12-04 (spec gate, feedback 1)

Decided in `review/spec-feedback-1.md` by the coordinator acting for the product owner under the overnight delegation of 4 December 2026. Each choice keeps or strengthens a control and adds no data class, credential, service identity, scope or cost; the product owner may widen it later by change request.

- Q1 / OI-02: Which connector reads open consultations: CON-15 or CON-16? → **Decision** (option A, spec feedback 1 item 2): CON-15 reads all three feeds of SIM 5.4 (staff directory, policy items, consultations). CON-16 reads, from the portal mock, the receipt and status of a lodged submission and the consultation the submission answers. The portal mock gets no consultations interface; SIM 5.5 is used as written. This is a recorded decision, not one implied by approval. Two human-owned texts conflict with it and are updated by change request by their owners (OI-02); until then F-045 plans against CON-15 for consultations.
- Q2: What scope, sensitivity, responsible person and audience does a public item carry in a seed (SYN-SEED-02)? → **Decision** (option B, spec feedback 1 item 1): each directory entry, policy item and consultation carries one scope, Network, as the existing SYS-013 fault fixtures do (**Observed**: `data/synthetic/seeds/sys-013.json` items carry `"scope":"network"`), because each record belongs to one ring-fence scope (FS-ACC-03). Sensitivity General. Responsible person: the Network scope's data steward. Audience: only the reading connector's service identity; every other caller is refused. Retail-facing consumers need no access because only the service identity reads the mocks. A lodged submission keeps the scope of the hub user who lodged it, General, that user as responsible person, and the same audience. Whether a seed item's scope carries over to a hub record is for F-044 and F-045 to decide when they create one.
- Q3: Which data classes may the two connectors send, and how is what they read classed? → **Decision** (option A, spec feedback 1 items 4 and 12): they send only `public` values, the only class the Catalogue lists for SYS-013 and SYS-023: an organisation, a point in time, a status filter and the portal's own receipt identifier, and nothing else. They never send a person's name or any hub record. The receipt identifier is not published; it is classed `public` for sending only because it is the portal's own identifier, sent back to the portal that issued it. This is a point for the compliance owner at G2 and an open item for the Catalogue owner (OI-04). What they read is classed by DC: organisation names, policy items and consultations `public`; a person's name and position title in a directory entry `general-personal`; a submission's status `general`.
- Q4: How many items must each seed hold? → **Decision** (option A, spec feedback 1 item 12): a minimum per kind of item and per scenario, not the pilot volumes, as the product owner chose for the records seed in F-005 and as F-007 did for documents (FR-024).
- Q5: Who writes the new synthetic content (directory entries, policy items, consultation papers, submissions)? → **Decision** (option A, spec feedback 1 item 12): the pack generator, from the pack's screened cast, its organisations and fixed templates. No AI writes any content, and no waiver is asked; WVR-002 covers only F-003 and F-048 (FR-027).
- Consultation dates (spec feedback 1 item 5): the storyline B beat B4 consultation opens at T−8 months (SYN 6 beat B4) and closes at T+21 days (SYN 12.1 row 14). It also appears in the policy-items feed from its opening date.
- Consultation paper form (spec feedback 1 item 6): **Proposal** (owner: product owner): the paper is a PDF (SYN content type 12). A read returns the paper's reference (its link and metadata: title, file type, publication date), not the file body. The seed form and the real-interface form carry the same reference (SYN-PRN-09).
- Policy item (spec feedback 1 item 7): a new kind of item added to the pack from SIM 5.4; it is not a SYN content type. Its answer-key record is written before the item (SYN-KEY-01), so SYN-SEED-05 holds.
- Submission statuses (spec feedback 1 item 8): **Proposal** (owner: product owner): received, under review, closed.
- Submission drafts and review comments (content type 13, spec feedback 1 item 11): no feature carries them; open item OI-05 for the product owner (roadmap).
- Anything the feedback does not decide takes the most restrictive option and is recorded as an assumption (A-06).

### Session 2026-12-05 (spec gate, feedback 2)

`review/spec-feedback-2.md` has the same text as feedback 1 (only the title differs). Each of its 12 points was checked again against this spec and is still applied. It also answers the two "worth fixing" points of review pass 2 (`reviews/spec-review.md`):

- B4 consultation dates (review pass 2, first point): → **Decision** re-confirmed (spec feedback 2 item 5): the B4 consultation opens at T−8 months and closes at T+21 days, and it appears in the policy-items feed from its opening date. The showcase moment "A consultation opens" (SIM §8 step 14; SIM §7.2 `policy.publish`: "A consultation opens with a closing date") is shown by the `policy.publish` sample scenario of US4-16, which opens a consultation with a closing date during the run. It is not shown by the B4 seed consultation. **Reviewer note**: the reviewer's other reading (B4 paper as a T−8 months policy item, consultation opening near T) was not taken, because feedback 2 states the T−8 months opening again. The product owner may change it by change request.
- Same consultation in two feeds (review pass 2, second point): → **Assumption A-07** (most restrictive option, as the last paragraph of spec feedback 2 asks): the consultation shown in the policy-items feed is the same pack item, with the same item identifier, as in the consultations feed. It counts as one item and has one answer-key record, which names both reads. No second record exists that could disagree with the first (the risk given for Q1 option C).

## User Scenarios & Testing

### User Story 1 - Read changes from an approved public directory (Priority: P1)

The contact-updates feature (F-044) needs to know when a government official in an approved public directory changes role, moves between branches or leaves, so that it can put a suggestion in front of a data steward. It needs a connector that reads those changes, and only reads them, so that nothing in the hub changes without a person.

**Source**: CON-15, SIM 5.4 (Staff directory row and behaviour) @ SIM; FS-R2-14 @ FS; NFR-INT-04 @ NFR; SYS-013 @ Catalogue.

**Why this priority**: The pilot brings FS-R2-14 forward (baseline manifest decision 2) and F-044 depends on F-037. Showcase step 13 ("Someone has moved") rests on it. **Source**: BASELINE-MANIFEST decision 2; `features.yml` F-044; SIM section 8 step 13.

**Independent Test**: In simulated mode, read directory changes for an organisation since a point in time through CON-15, and compare what comes back with the answer key for the directory seed.

**Acceptance Scenarios**:

1. **Given** the feeds mock seeded from the pack, **When** CON-15 reads the people of one organisation changed since a point in time, **Then** it returns every directory entry of that organisation changed after that point and none changed before it, each with a stable item identifier, the person, the organisation, the branch, the position title, the change kind and the time of the change, plus the point from which the next read continues. **Source**: SIM 5.4 interface `GET /directory/people?org=&changedSince=` @ SIM; SIM-CON-05 ("lose no item") @ SIM.
2. **Given** the directory seed, **When** the changes it holds are read, **Then** there is at least one role change, one move between branches, one departure, one acting arrangement and one new arrival, and each is returned as that kind of change; the role change at T−5 days is among them. **Source**: SIM 5.4 behaviour ("a role change, a move between branches, a departure") @ SIM; SYN 7.3, SYN 6.3 beat C8, SYN 12.1 row 13 @ SYN.
3. **Given** a directory change, **When** CON-15 has read it, **Then** no hub record has changed; the connector has no operation that writes to the hub or to the directory. **Source**: SIM 5.4 behaviour ("Nothing updates by itself") @ SIM; NFR-INT-04 @ NFR; IT-50 @ SIM.
4. **Given** the feeds mock in its "person not in the hub" mode, **When** CON-15 reads changes, **Then** an entry for a pack person who is not among the people seeded into the records mock is returned like any other entry, unchanged. **Source**: SIM 5.4 ("a feed that returns a person not in the hub") @ SIM. What the hub then does is F-044's.
5. **Given** the feeds mock in its "contradicts a recently confirmed record" mode, **When** CON-15 reads changes, **Then** an entry whose position title differs from a record that the records seed marks as confirmed in the last days before T is returned unchanged, so that F-044 can flag it as conflicting. **Source**: SIM 5.4 ("a feed that contradicts a recently confirmed record"), IT-51 @ SIM. **Proposal**: "recently" is read from the records seed's confirmation date; how recent counts as conflicting is F-044's rule.
6. **Given** a `directory.change` step (role change, move or departure) played by the scenario engine, **When** CON-15 reads changes after the step's time, **Then** the change appears from its simulated time onward and not before. **Source**: SIM 5.4 ("The directory changes on a script"), SIM-RT-08 @ SIM; F-043 FR-020 and Clarification Q2 (Decision, product owner, 2026-12-01: each mock's feature adds its own intake).

### User Story 2 - Read published policy items and open consultations (Priority: P1)

The policy and consultation watch (F-045) needs the policy and legislation changes and the open consultations, with their closing dates, that approved public sources have published, so that a person can link them to issues and people.

**Source**: CON-15, SIM 5.4 (Policy items and Consultations rows) @ SIM; FS-R2-19 @ FS; NFR-INT-04 @ NFR. **Decision** Q1 (spec feedback 1).

**Why this priority**: The pilot brings FS-R2-19 forward and F-045 depends on F-037. Showcase step 14 ("A consultation opens") rests on it. **Source**: BASELINE-MANIFEST decision 2; `features.yml` F-045; SIM section 8 step 14; SYN 12.1 row 14.

**Independent Test**: In simulated mode, read policy items since a point in time and open consultations through CON-15, and compare with the answer key.

**Acceptance Scenarios**:

1. **Given** the feeds mock, **When** CON-15 reads policy items since a point in time, **Then** it returns every policy item published after that point and none before it, each with a stable item identifier, title, publishing organisation, publication time and link, plus the point from which the next read continues. **Source**: SIM 5.4 interface `GET /policy/items?since=` @ SIM; SIM-CON-05 @ SIM.
2. **Given** consultations in the feeds mock that are open and others that have closed, **When** CON-15 reads open consultations, **Then** it returns only those whose closing date is after the simulated now, each with a stable item identifier, title, organisation, opening date, closing date, the questions for response and the reference of its consultation paper (link, title, file type PDF, publication date), not the file body. **Source**: SIM 5.4 interface `GET /policy/consultations?status=open` @ SIM; SYN content type 12 ("PDF via policy mock"; "Closing date; questions for response") @ SYN. **Proposal** (owner: product owner; spec feedback 1 item 6): the paper is returned as a reference.
3. **Given** the consultations seed, **When** it is read at T, **Then** it holds a consultation that opened at T−8 months and closes at T+21 days, with its paper, and a policy-items read from a point before T−8 months returns that consultation as a policy item dated at its opening, with the same item identifier as in the consultations read. **Source**: SYN 6 beat B4 ("T−8 months", "Discussion paper released"), SYN 12.1 row 14 ("Paper in the policy mock with closing date at T+21 days") @ SYN; **Decision** spec feedback 1 item 5, re-confirmed in spec feedback 2 item 5; **Assumption** A-07 (same item identifier).
4. **Given** a `policy.publish` step with a closing date, **When** CON-15 reads after the step's time, **Then** the policy item or consultation appears from its simulated time onward, with the closing date the step gave, and an open consultation drops out of the open list once its closing date has passed in simulated time. **Source**: SIM 5.4 ("appear on the scenario timeline"), SIM-RT-08 @ SIM; F-043 FR-020 and Q2 (Decision).
5. **Given** a policy item or consultation, **When** CON-15 has read it, **Then** no issue, person or link in the hub has changed; linking is by suggestion, in F-045. **Source**: SIM 5.4 ("linked to issues and people by suggestion") @ SIM; NFR-INT-04 @ NFR.

### User Story 3 - Read a submission's receipt and status from the consultation portal, and never lodge one (Priority: P2)

Once a person has lodged a submission at a government consultation portal, the hub needs to read the receipt and the status the portal gives it, so that the submission can be tracked. The hub must never be the party that lodges anything at the portal.

**Source**: CON-16, SIM 5.5 (Consultation and submissions portal row) @ SIM; SYS-023 @ Catalogue; NFR-INT-13 @ NFR. **Decision** Q1 (spec feedback 1).

**Why this priority**: The connector and its mock are in the pilot build (baseline manifest decision 2), and F-043's lodging steps need the portal mock (F-043 Q1, Decision). The tracker that uses CON-16 (FS-R2-05) is not brought forward, so no product function uses it yet; it is shown working in the integration console (F-047). **Source**: BASELINE-MANIFEST decisions 2 and 3; F-043 Clarification Q1 (Decision, product owner, 2026-12-01).

**Independent Test**: Lodge a pack submission at the portal mock as a seeded user, then read its receipt and status through CON-16; then try to lodge through CON-16 and as its service identity.

**Acceptance Scenarios**:

1. **Given** a submission lodged at the portal mock, **When** CON-16 reads it by its receipt identifier, **Then** it returns the receipt (identifier and lodgement time), the status the portal reports, and the consultation the submission answers. **Source**: SIM 5.5 interface `GET /gov/submissions/{id}` ("returns a receipt and status, which the hub's connector reads") @ SIM. **Proposal**: the consultation reference in the receipt (Q1).
2. **Given** a receipt identifier the portal does not hold, **When** CON-16 reads it, **Then** it gets the shared "not found" error. **Source**: SIM-CON-04 @ SIM.
3. **Given** CON-16's list of operations, **When** it is read, **Then** it offers no way to lodge, change or withdraw a submission. **Source**: SIM 5.5 (`POST /gov/submissions` "never called by the hub") @ SIM; brief ("Read only").
4. **Given** the portal mock, **When** a lodging is sent with the CON-16 service identity, **Then** the portal mock refuses it and records the refusal in its request log. **Source**: SIM 5.5 @ SIM; NFR-INT-13 @ NFR; IT-127 @ SIM. **Proposal**: the refusal makes a wrong call visible rather than silent.
5. **Given** a seeded hub user, **When** they lodge a pack submission at the portal mock by hand, **Then** the portal mock records it with a new receipt and a status, and CON-16 can then read both. **Source**: SIM 5.5 ("used by a person or the scenario engine to lodge") @ SIM; F-043 plan decision CHK026 (lodging by hand is F-037's requirement and test).
6. **Given** a `user.action` step with the lodge-submission action, **When** the scenario engine plays it with the portal mock in the run, **Then** the step succeeds, and CON-16 can read the receipt and status of the lodged submission. **Source**: F-043 FR-021, Story 3 scenario 5, Clarification Q2 (Decision); SIM-RT-08 @ SIM.
7. **Given** a full simulated scenario run, **When** the portal mock's request log is read, **Then** it holds no lodging and no other write from the hub: every write came from a seeded user or the scenario engine. **Source**: IT-127 @ SIM; NFR-INT-13 @ NFR.

### User Story 4 - Develop against feeds and portal mocks seeded from the synthetic data pack (Priority: P1)

A developer building contact updates or policy watch, with no tenant and no internet, needs a feeds mock and a portal mock that behave like the interfaces in SIM 5.4 and 5.5, hold the directory entries, policy items, consultations and submissions from the synthetic data pack, and react to the scenario engine, so that F-044, F-045 and the pilot readiness runs can be built and tested in simulated mode.

**Source**: SIM 5.4, SIM 5.5, SIM-MCK-01 to SIM-MCK-18 @ SIM; SYN-SEED-01 to SYN-SEED-05, SYN 8.3 closing note ("Public feeds (CON-15) and the consultation portal (CON-16) are already covered by content types 12, 13 and 21") @ SYN; NFR-INT-09 @ NFR; CF-17 @ CF.

**Why this priority**: Neither connector can be built or proven until its mock exists (CF-17). **Observed**: `mocks/` holds no feeds mock and no portal mock, and `data/synthetic/seeds/sys-013.json` and `sys-023.json` each hold only their 2 fault fixtures and no directory entry, policy item, consultation or submission.

**Independent Test**: Start all mocks with one command and no network; read each seed's pack version, items and access fields; read through each connector; reset; observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the feeds mock and the portal mock are ready within five minutes, holding their seeded items. **Source**: SIM-MCK-14 (marked **[Proposed]** in SIM v1.5), IT-101 @ SIM; CF-18 @ CF.
2. **Given** each mock, **When** its interface description is read, **Then** it is an OpenAPI file in the repository that describes the operations of SIM 5.4 (feeds mock) or SIM 5.5 (portal mock), and the connector's contract file is the same file. **Source**: SIM-MCK-01, SIM-CON-03 @ SIM.
3. **Given** each seed, **When** it is inspected, **Then** it was built by script from the pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN; SIM-PRN-08 @ SIM; FS-ACC-03 @ FS. **Decision** Q2 (spec feedback 1) for the values: one scope per item, Network for public items.
4. **Given** a seed built from a different pack version, **When** the mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ SYN.
5. **Given** each seed and the pack, **When** they are compared, **Then** every seed item is a pack item of content type 21 (directory entries), 12 (consultation papers), 13 (submissions) or the new policy-item kind, every item has an answer-key record, and there is no item that is not in the pack except the 2 fault fixtures of that mock; the item counts match the pack. **Source**: SYN-SEED-05, SYN-KEY-01, SYN-CHK-15, SYN 8 content types 12, 13, 21 @ SYN; SIM 5.4 Policy items row @ SIM (the policy-item kind; **Decision** spec feedback 1 item 7).
6. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** every change time, publication time, opening date, closing date and lodgement time is re-based to the simulation's current day, so a consultation closing at T+21 days is still open and still closes 21 days after T. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN.
7. **Given** a token from the mock identity service for the CON-15 or CON-16 service identity, **When** it reads its mock, **Then** it gets the items the seed says that identity may see; **Given** any other token (a hub user's token for a read, a retail-side probe user, a token issued by a real identity service, or none), **When** it reads, **Then** it is refused and nothing is returned. **Source**: SIM-MCK-04, SIM-MCK-16, SIM-MCK-18 @ SIM; CF-20 @ CF; NFR-INT-10 @ NFR. **Decision** Q2 (spec feedback 1).
8. **Given** each mock, **When** each of the five fault modes is switched on (down, slow with a 10-second delay, throttled with HTTP 429, bad data, duplicate), **Then** it behaves as that mode says, and the feeds mock also offers its two modes of SIM 5.4 (a person not in the hub; a contradiction of a recently confirmed record). **Source**: SIM-MCK-05, SIM 5.4 fault modes @ SIM; CF-14 @ CF.
9. **Given** each mock during a run, **When** its request log is read, **Then** every request is there with its request identifier and every field received; **When** it is reset, **Then** it returns to its seed state; **When** its status page is opened, **Then** it shows what it has received. **Source**: SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-12, SIM-MCK-15 @ SIM; CF-15 @ CF.
10. **Given** each mock, **When** its description is read, **Then** it states its own version, that it copies the SIM v1.5 section 5.4 or 5.5 interface because no real public source is approved yet (SIM Q7), and that it is reviewed when a real source is approved. **Source**: SIM-MCK-17, SIM section 13 row "Real public sources", SIM section 16 Q7 @ SIM.
11. **Given** a seeded item, **When** its real-interface form and its mock-seed form are compared, **Then** their content and expected result are the same. **Source**: SYN-PRN-09, SYN-CHK-16 @ SYN; SIM-DAT-10 @ SIM.
12. **Given** the size of each seed, **When** it is counted, **Then** it holds at least the minimums of FR-024, and a test fails if any is short. **Source**: SYN 8, 9.6, 12.1, SYN-CHK-18, SYN-PRN-10 @ SYN; SIM 5.4 @ SIM. **Decision** Q4 (spec feedback 1).
13. **Given** every seeded item, **When** it is read, **Then** it uses only invented people from the pack's screened cast, addresses in the two simulation domains, real organisation names under SYN section 3, no government, financial or health identifier, and carries "SIMULATED DATA"; a consultation paper or submission carries "SIMULATED DATA – NOT A REAL COMMUNICATION" in its footer. **Source**: SIM-DAT-01, SIM-DAT-02, SIM-DAT-03, SIM-DAT-09 @ SIM; SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10 @ SYN; FS-DM-07 @ FS.
14. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the pack has a new version (the minor increase of the version on the base branch when the plan starts; **Observed** 2.5.0 in this checkout), every seed in `data/synthetic/seeds/` records it and was re-derived by script in the same change, the same configuration and seed rebuild the pack exactly, and every existing mock still starts from its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04, SYN-PRN-07 @ SYN; SIM-DAT-04, SIM-MCK-14 @ SIM.
15. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** neither mock is in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM; NFR-INT-10 @ NFR; CF-17 @ CF.
16. **Given** a sample scenario for each scenario-engine event these mocks take (`directory.change`, `policy.publish`, `user.action` lodge-submission), **When** it is played in the local profile, **Then** each step reaches its mock and the run passes; no step reports "target not present". The `policy.publish` sample opens a consultation with a closing date during the run, which is the showcase step 14 moment. **Source**: F-043 FR-011 and Clarification Q2 (Decision: each mock's feature adds its intake and a sample scenario that proves it); SIM §7.2 `policy.publish`, SIM §8 step 14 @ SIM.

### User Story 5 - Know the expected result of every connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the feeds mock or the portal mock, that it is seeded there and what each connector test that uses it should observe, so that tests compare against ground truth.

**Source**: SYN-KEY-06, SYN-KEY-04 @ SYN.

**Why this priority**: Without the expected result, a read that returns too much or too little can still pass. It follows Story 4 because it describes the seeded items.

**Independent Test**: For every item in the two seeds, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the feeds or portal seed, **When** its answer-key entry is read, **Then** it names the backends it is seeded into (SYS-013 or SYS-023, and the records mock SYS-006 where the same person or record is seeded there), and every connector test that uses it with that test's expected result. **Source**: SYN-KEY-06 @ SYN.
2. **Given** a directory change, **When** its entry is read, **Then** it names the change kind, the reads that must return it (organisation and point in time) and those that must not. **Source**: SYN-KEY-06 @ SYN; SIM 5.4 @ SIM.
3. **Given** a consultation, **When** its entry is read, **Then** it names its closing date as an offset from T and whether an open-consultations read at T returns it. **Source**: SYN-KEY-06 @ SYN.
4. **Given** a fault fixture or a SIM 5.4 fault-mode item, **When** its entry is read, **Then** it names the fault and the expected outcome of the connector read (FR-015 to FR-017, Story 1 scenarios 4 and 5). **Source**: SYN-KEY-06, SYN 9.6 fault fixtures @ SYN; SIM 5.4 @ SIM.
5. **Given** the answer key, **When** the hub and the mocks are inspected, **Then** the answer key is loaded into neither; only tests and reviewers use it. **Source**: SYN-KEY-04 @ SYN.

### User Story 6 - Never lose or double a public item when a source struggles (Priority: P2)

A job reading a public source when it is busy, slow, down, returning bad data or repeating itself needs the connector either to return each item exactly once or to report plainly that the read failed, so that the contact-updates and policy-watch features never miss a change and never raise the same suggestion twice.

**Source**: NFR-INT-03, NFR-AVL-11 @ NFR; SIM-CON-05, SIM-MCK-05, IT-71, IT-72, IT-73 @ SIM; CF-04, CF-08, CF-10 @ CF.

**Why this priority**: The rules come from F-002's framework; this story proves them for these two connectors.

**Independent Test**: Switch each fault mode on in each mock and observe what the connector returns to its caller.

**Acceptance Scenarios**:

1. **Given** the feeds mock throttled (HTTP 429 with a retry time), **When** CON-15 reads changes, **Then** it waits at least the retry time before trying again; if a retry succeeds, each change is returned once; if the retries run out, the caller gets the shared "throttled" error and the point to continue from is unchanged, so the next read returns the same changes once. **Source**: IT-71, SIM-MCK-05, SIM-CON-05 @ SIM; NFR-INT-03 @ NFR.
2. **Given** the feeds mock sending the same item twice in one reply, **When** CON-15 reads, **Then** the item is returned once and the duplicate is reported. **Source**: IT-72 @ SIM; NFR-INT-03 @ NFR.
3. **Given** the feeds mock returning one malformed item among good ones, **When** CON-15 reads, **Then** the good items are returned, the malformed item is rejected and reported as "bad data" with its position, and the connector goes on to the next read. **Source**: IT-73 @ SIM; NFR-AVL-11 @ NFR.
4. **Given** either mock in slow mode (10-second delay) and a per-call time limit shorter than 10 seconds, **When** the connector reads, **Then** the caller gets the shared "timed out" error and is not given a partial result as complete. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM.
5. **Given** either mock down and calls failing for the set period, **When** the connector reads, **Then** it stops calling that mock for a while, the caller gets the shared "unavailable" error, and once the mock is back a read from the unchanged point returns every item missed meanwhile, once. **Source**: SIM-CON-05 @ SIM; NFR-INT-03 @ NFR.
6. **Given** the portal mock in each of the five fault modes, **When** CON-16 reads a receipt, **Then** it behaves as scenarios 1 to 5 describe for a single read. **Source**: SIM-CON-08 @ SIM.

### User Story 7 - Read only approved sources, switch mode by setting, refuse live and send nothing but public values (Priority: P3)

A person preparing the client environment needs each connector to read only from sources on an approved list, to change target by one setting with no change to the package, to refuse the live setting in every simulation environment, and to send only public values to a public source.

**Source**: NFR-INT-04, NFR-INT-05, NFR-INT-08, NFR-INT-13 @ NFR; SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, SIM-PRN-04, IT-40 to IT-42, IT-47 to IT-49 @ SIM; CF-09, CF-12 @ CF.

**Why this priority**: Live use is out of scope, but the controls that stop it and keep the connector honest are proved now.

**Independent Test**: Change the settings in a simulation environment and observe which reads are made, refused or filtered.

**Acceptance Scenarios**:

1. **Given** the approved source list setting, **When** CON-15 or CON-16 is asked to read a source not on it, **Then** it refuses before any call is made, with the shared "not allowed" error. In the simulation the list names the feeds mock and the portal mock only. **Source**: NFR-INT-04 ("an approved list") @ NFR; FS-R2-14, FS-R2-19 ("approved public sources only") @ FS.
2. **Given** a simulation environment, **When** either connector's mode is set to live, **Then** the setting is refused and the connector does not start. **Source**: SIM-MCK-08, IT-42 @ SIM; NFR-INT-05 @ NFR.
3. **Given** the mode setting, **When** it is read, **Then** each connector offers simulated and live and no sandbox, because neither backend has one; that is recorded in the connector specification, with proof in the client's Test environment. **Source**: SIM 3.2 sandbox column ("None"), SIM-SBX-03 @ SIM; SYS-013, SYS-023 `sandbox: "none"` @ Catalogue.
4. **Given** each connector's target address, **When** it is changed by setting, **Then** the connector reads from the new target with no change to the package. **Source**: SIM-PRN-04, IT-41 @ SIM.
5. **Given** a read with a field whose class is not `public` added to it (for example a stakeholder's name or a hub record identifier), **When** it is sent, **Then** the field is dropped before sending and the drop is logged, and the mock's request log shows that it never arrived. **Source**: NFR-INT-08 @ NFR; SIM-MCK-10, IT-48 @ SIM; CF-09 @ CF; SYS-013, SYS-023 `data_classes: ["public"]` @ Catalogue. **Decision** Q3 (spec feedback 1).
6. **Given** a target whose processing location is recorded outside Australia, **When** the connector is enabled, **Then** it cannot be. **Source**: SIM-MCK-11, IT-49 @ SIM; NFR-INT-08 @ NFR; CF-12 @ CF.
7. **Given** a read started with a request identifier, **When** it reaches the mock, **Then** the same identifier is in the connector's log and the mock's request log. **Source**: SIM-MCK-12, IT-47 @ SIM.
8. **Given** each connector, **When** it is asked for its health and its list of operations, **Then** it answers with the shared interface, and every failure is one of the shared errors. **Source**: SIM-CON-04 @ SIM; CF-01, CF-08 @ CF.

### Edge Cases

- A read with no point in time, or a point in the future: refused as "bad data" naming the field; nothing is read. **Proposal**.
- An organisation the source does not know: an empty result, not an error. **Proposal**.
- A directory entry with an empty position title, or a departure with no new position: returned as is; deciding what it means is F-044's. **Proposal**.
- An acting arrangement that starts and ends inside one read window: both changes are returned, in time order. **Source**: SYN 7.3 ("Acting arrangements start or end") @ SYN.
- A consultation whose closing date is exactly the simulated now: not open. **Proposal**.
- A consultation re-published with a changed closing date: returned with the same item identifier and the new date, so the consumer sees one consultation. **Proposal**.
- Text in a feed item that reads like an instruction: returned unchanged and never acted on by the connector or the mock; feed content is data. **Source**: A1 rule 6 and A4 rule 5 (agent rules); NFR-AI-08 @ NFR applies to the assistant, not to this feature.
- A submission lodged at a consultation that has closed: the portal mock records it with the status "received", like any other lodging, and CON-16 reads it like any other. **Proposal** (statuses received, under review, closed; owner: product owner; spec feedback 1 item 8).
- The scenario engine plays a change into a mock that is down: the step is recorded as "target error" by the engine (F-043 FR-011), and nothing is half-applied in the mock. **Source**: F-043 FR-011.

## Requirements

### Functional Requirements

#### Public directory and policy feeds (CON-15)

- **FR-001**: CON-15 MUST read, from an approved public directory, the people of a named organisation changed since a point in time, and return for each change: a stable item identifier, the person, the organisation, the branch, the position title, the change kind (role change, move between branches, departure, acting arrangement start or end, new arrival) and the time of the change, with the point from which the next read continues. A read from that point returns every later change once and nothing earlier. Acceptance: US1-1, US1-2, US1-6, US6-1, US6-5. (src: SIM 5.4 Staff directory row and behaviour; SIM-CON-05 @ SIM v1.5; SYN 7.3 @ SYN v1.3; FS-R2-14 @ FS v1.5)
- **FR-002**: CON-15 MUST read the policy items published since a point in time, each with a stable item identifier, title, publishing organisation, publication time and link, with the point from which the next read continues. Acceptance: US2-1, US2-4. (src: SIM 5.4 Policy items row @ SIM v1.5; FS-R2-19 @ FS v1.5)
- **FR-003**: CON-15 MUST read the open consultations: those whose closing date is after the simulated now. Each is returned with a stable item identifier, title, organisation, opening date, closing date, the questions for response and the reference of its consultation paper (a PDF; the read returns its link, title, file type and publication date, not the file body; **Proposal**, owner product owner). Acceptance: US2-2, US2-3, US2-4. (src: SIM 5.4 Consultations row @ SIM v1.5; SYN content type 12, SYN 12.1 row 14 @ SYN v1.3; FS-R2-19 @ FS v1.5; Decision Q1, spec feedback 1)
- **FR-004**: CON-15 MUST return what the source says, unchanged, including an entry for a person the hub does not hold and an entry that contradicts a hub record. It makes no match to hub records and no access decision; the suggestion, the match and the conflict flag are F-044's and F-045's. Acceptance: US1-4, US1-5. (src: SIM 5.4 behaviour and fault modes, IT-50, IT-51 @ SIM v1.5; CF-04 @ CF v2.7.0)

#### Consultation and submissions portal (CON-16)

- **FR-005**: CON-16 MUST read a lodged submission by its receipt identifier and return the receipt (identifier and lodgement time), the status the portal reports, and the consultation the submission answers. A receipt the portal does not hold gives "not found". Acceptance: US3-1, US3-2, US3-5, US3-6. (src: SIM 5.5 Consultation and submissions portal row @ SIM v1.5; SIM-CON-04 @ SIM v1.5; Decision Q1, spec feedback 1)
- **FR-006**: CON-16 MUST offer no operation that lodges, changes or withdraws a submission. The portal mock MUST refuse a lodging made with the CON-16 service identity and log the refusal. Acceptance: US3-3, US3-4, US3-7. (src: SIM 5.5 ("never called by the hub"), IT-127 @ SIM v1.5; NFR-INT-13 @ NFR v1.5; brief "Read only")

#### Both connectors

- **FR-007**: Each connector MUST NOT have an operation that writes to the hub, to a public source or to the portal. A read changes nothing in the hub; every change from a public source reaches a hub record only through a person, in F-044 or F-045. Acceptance: US1-3, US2-5, US3-3. (src: NFR-INT-04 ("read-only, and suggestions only") @ NFR v1.5; SIM 5.4 ("Nothing updates by itself") @ SIM v1.5; brief)
- **FR-008**: Each connector MUST read only from sources on an approved source list held as a setting, and MUST refuse any other source before calling it. In the simulation the list holds the feeds mock and the portal mock only. Acceptance: US7-1. (src: NFR-INT-04 @ NFR v1.5; FS-R2-14, FS-R2-19 @ FS v1.5; SIM section 10.2 row "Directory and policy feed addresses" @ SIM v1.5)
- **FR-009**: Each connector MUST act as the service, with the least permission that does the job, because public data is read on a schedule with no user present. Acceptance: US4-7, US7-8. (src: SIM 3.2 "acts as" and service-identity table row "CON-15, CON-16 Public sources", SIM-CON-06 @ SIM v1.5; NFR-SEC-A06, NFR-SEC-A11 @ NFR v1.5)
- **FR-010**: Each connector MUST send only `public` values (an organisation, a point in time, a status filter, the portal's own receipt identifier) and MUST drop and log any other field before sending. It never sends a person's name or a hub record. The receipt identifier is not published; it is classed `public` for sending only because it is the portal's own identifier, sent back to the portal that issued it (a point for the compliance owner at G2; OI-04). What it reads MUST be classed as DC sets out: organisation names, policy items and consultations `public`; a person's name and position title `general-personal`; a submission's status `general`. Acceptance: US7-5. (src: NFR-INT-08 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; CF-09 @ CF v2.7.0; DC class table @ DC v2.4.0; SYS-013, SYS-023 @ Catalogue v2.7.0; Decision Q3, spec feedback 1)
- **FR-011**: Each connector MUST offer the shared interface: a health check, a list of its operations, and the shared error list (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). Acceptance: US7-8. (src: SIM-CON-04 @ SIM v1.5; CF-01, CF-08 @ CF v2.7.0)
- **FR-012**: Each connector MUST set a time limit on each call, retry with growing waits, honour the retry time the source gives, stop calling a source that keeps failing for a set period, and lose no item. The values are the connector's limits, stated in its specification at the plan. Acceptance: US6-1, US6-4, US6-5, US6-6. (src: SIM-CON-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; CF-10 @ CF v2.7.0)
- **FR-013**: A read that fails MUST leave the point to continue from unchanged, so that the next read returns the missed items once. The connector holds no state between calls other than tokens and that point, which it returns to its caller. Acceptance: US6-1, US6-5. (src: NFR-INT-03 @ NFR v1.5; IT-71 @ SIM v1.5; CF-04 @ CF v2.7.0)
- **FR-014**: Each connector's mode MUST be chosen by one setting; the options are simulated and live, with no sandbox; a simulation environment MUST refuse live. Each target address MUST be a setting. Acceptance: US7-2, US7-3, US7-4. (src: SIM-MCK-08, SIM-PRN-04, SIM-SBX-03, SIM 3.2 sandbox column, IT-41, IT-42 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; SYS-013, SYS-023 @ Catalogue v2.7.0)
- **FR-015**: An item that appears twice in one reply MUST be returned once, with the duplicate reported. Every item MUST carry a stable identifier so that a consumer can recognise it across reads. Acceptance: US6-2. (src: IT-72 @ SIM v1.5; NFR-INT-03 @ NFR v1.5)
- **FR-016**: A malformed item MUST be rejected and reported as "bad data" without stopping the read: the other items in the reply are returned. A malformed reply as a whole gives "bad data". Acceptance: US6-3. (src: IT-73 @ SIM v1.5; NFR-AVL-11 @ NFR v1.5)
- **FR-017**: A slow, down or throttled source MUST give the caller "timed out", "unavailable" or "throttled", never a partial result presented as complete. Acceptance: US6-1, US6-4, US6-5. (src: SIM-MCK-05, SIM-CON-05 @ SIM v1.5)
- **FR-018**: Each connector MUST record its target's processing location, and MUST NOT be enabled where it is recorded outside Australia. It MUST carry one request identifier into the mock's request log. Acceptance: US7-6, US7-7. (src: SIM-MCK-11, SIM-MCK-12, IT-47, IT-49 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; CF-12 @ CF v2.7.0)
- **FR-019**: Each connector MUST have a written specification: operations, the permission it uses and why, the data classes it may send, its limits, how each source error is handled, its modes, its target's processing location and what the simulation cannot prove (including that no real public source is approved yet). It MUST have a contract file for the part of the interface it uses, the field mapping in one place with a test, contract tests, a test for each of the five fault types, a data-class filter test and a request-identifier test. Acceptance: US4-2, US6-1 to US6-6, US7-5, US7-7. (src: SIM-CON-02, SIM-CON-03, SIM-CON-07, SIM-CON-08, SIM section 13 row "Real public sources" @ SIM v1.5; CF-03, CF-13, CF-16 @ CF v2.7.0)

#### Mocks

- **FR-020**: The feeds mock MUST offer the three reads of SIM 5.4 (people changed since a point for an organisation; policy items since a point; open consultations) and the two fault modes of SIM 5.4 (a person not in the hub; a contradiction of a recently confirmed record). The portal mock MUST offer the lodging and the receipt-and-status read of SIM 5.5. Lodging MUST be accepted from a seeded hub user or the scenario engine and refused from the CON-16 service identity. Acceptance: US1-1 to US1-5, US2-1 to US2-3, US3-1 to US3-5, US4-8. (src: SIM 5.4, SIM 5.5 @ SIM v1.5; F-043 plan decision CHK026)
- **FR-021**: Each mock MUST take the scenario engine's events for it and show their effect from the event's simulated time: the feeds mock takes `directory.change` (role change, move, departure) and `policy.publish` (with closing date); the portal mock takes `user.action` lodge-submission. A sample scenario for each MUST be added and pass in the local profile. Acceptance: US1-6, US2-4, US3-6, US4-16. (src: SIM 5.4, SIM §7.2 `policy.publish`, SIM-RT-01, SIM-RT-08 @ SIM v1.5; F-043 FR-011, FR-020, FR-021 and Clarification Q2 (Decision, product owner, 2026-12-01))
- **FR-022**: Each mock MUST follow the common mock rules: an OpenAPI file in the repository; a key or token required, accepting only mock-issued tokens; the five fault modes (down; slow, 10-second delay; throttled, HTTP 429 with a retry time; bad data; duplicate); a request log tests can read, carrying the request identifier and every field received; a reset to its seed; a status page; its own version and the version of the interface it copies (SIM v1.5 sections 5.4 and 5.5); start with the one command, with no tenant and no internet, within five minutes (SIM-MCK-14, marked **[Proposed]** in SIM v1.5); never deployed to a client environment; never real data; no credential that works on a real system; mock code apart from connector code. Acceptance: US4-1, US4-2, US4-7 to US4-10, US4-15. (src: SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-12 to SIM-MCK-15, SIM-MCK-17, SIM-MCK-18, SIM-CON-10, SIM-PRN-13 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-14, CF-15, CF-17, CF-18, CF-20 @ CF v2.7.0)
- **FR-023**: Each mock MUST check the caller's token and return only what the seed says that caller may see: the reading connector's service identity sees every seeded item; every other caller is refused and given nothing. This is a working copy of the rules for development, not evidence. Acceptance: US4-7. (src: SIM-MCK-16 @ SIM v1.5; NFR-INT-11 @ NFR v1.5; CF-21 @ CF v2.7.0; Decision Q2, spec feedback 1)

#### Seeds and answer key

- **FR-024**: The feeds seed and the portal seed MUST be built by script from the pack, and MUST hold at least:
  - feeds seed, directory: a current directory entry for every government person in the pack's cast; at least one role change, one move between branches, one departure, one acting arrangement and one new arrival; a role change at T−5 days (the showcase step 13 case, storyline C beat C8); one entry for the "person not in the hub" mode and one for the "contradiction" mode, both built from pack people;
  - feeds seed, policy: at least one policy item published before T−42 days and one after (so a read from a point in between returns one and not the other); at least one consultation (storyline B beat B4) that opens at T−8 months and closes at T+21 days, so it is open at T, with a consultation paper (content type 12, a PDF, held as its reference) and questions for response, and that also appears in the policy-items feed from its opening date, as the same pack item with the same item identifier and one answer-key record naming both reads (Assumption A-07); at least one consultation already closed at T; every policy item is of the new policy-item kind taken from SIM 5.4 (not a SYN content type), with its answer-key record written before the item (SYN-KEY-01), so SYN-SEED-05 holds;
  - portal seed: at least one submission (content type 13, final form) lodged against a seeded consultation, with a receipt and a status, and submissions in at least two of the statuses received, under review and closed (**Proposal**, owner product owner);
  - each seed: its 2 fault fixtures (one duplicate, one malformed), left out of the volume counts.

  A test compares the counts with these minimums and fails if any is short. Acceptance: US2-3, US4-5, US4-12. (src: SYN 8 content types 12, 13, 21, SYN 7.3, SYN 9.6 fault fixtures, SYN 12.1 rows 13 and 14, SYN 6 beats B4 and C8, SYN-KEY-01, SYN-CHK-18, SYN-CHK-19, SYN-PRN-10 @ SYN v1.3; SIM 5.4 @ SIM v1.5; Decision Q4 and spec feedback 1 items 5 to 8) **Proposal**: the T−42 days split, chosen to match the six-week window of SYN 6.5.
- **FR-025**: Every seed item MUST carry its scope, sensitivity, responsible person and who may see it, with exactly one scope per item (FS-ACC-03): a directory entry, policy item or consultation is in the Network scope, General, with the Network scope's data steward as responsible person; a submission keeps the scope of the hub user who lodged it, General, and that user as responsible person; the audience in the mock is only the reading connector's service identity, and every other caller is refused. Whether a seed item's scope carries over to a hub record is decided by F-044 and F-045 when they create one. Dates MUST be offsets from T, re-based when the mocks start. Each seed MUST record its pack version, and each mock MUST refuse a seed from another version. A seed MUST hold no item that is not in the pack except its fault fixtures. Each item's seed form and real-interface form MUST have the same content and expected result. Acceptance: US4-3 to US4-6, US4-11. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-PRN-09, SYN-CHK-15, SYN-CHK-16 @ SYN v1.3; SIM-MCK-15, SIM-MCK-16, SIM-DAT-10 @ SIM v1.5; FS-ACC-03 @ FS v1.5; Decision Q2, spec feedback 1)
- **FR-026**: For every item seeded into the feeds mock or the portal mock, the answer key MUST record which backends it is seeded into and the expected result of each connector test that uses it, including the fault fixtures and the SIM 5.4 fault-mode items. The answer key MUST NOT be loaded into the hub or a mock. Acceptance: US5-1 to US5-5. (src: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3)
- **FR-027**: Everything this feature adds to the pack MUST be synthetic, marked as simulated data, use only people from the pack's screened cast and addresses in the two simulation domains, carry no government, financial or health identifier, and be rebuilt exactly by the same configuration and seed. It MUST be built from existing pack items, the pack's organisations and fixed templates, with no AI-written content, because waiver WVR-002 covers only F-003 and F-048. The pack MUST get a new minor version, and every seed MUST be re-derived from it in the same change. Acceptance: US4-13, US4-14. (src: SYN-PRN-01, SYN-PRN-07, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-04 @ SYN v1.3; SIM-DAT-01 to SIM-DAT-04, SIM-DAT-09, SIM-PRN-08 @ SIM v1.5; FS-DM-07 @ FS v1.5; NFR-SEC-D07 @ NFR v1.5; WVR-002; BASELINE-MANIFEST decisions 4 and 5; Decision Q5, spec feedback 1)

### Non-Functional Requirements

- **NFR-001**: The build and test runs of this feature MUST be in simulated mode. No connector is set to live, nothing signs in to a client tenant or any real public source, and nothing is deployed. Acceptance: US7-2, US4-15. (src: NFR-INT-02, NFR-INT-05, NFR-INT-07, NFR-INT-10 @ NFR v1.5; SIM-ENV-04, SIM-ENV-05 @ SIM v1.5; brief "Out of scope: Live use")
- **NFR-002**: Mock results MUST be treated as early warning only. Each connector specification states what the simulation cannot prove: the format, limits and processing location of real public sources, which are not yet approved. Acceptance: US4-10. (src: NFR-INT-11 @ NFR v1.5; SIM section 13 row "Real public sources", SIM-PRN-09 @ SIM v1.5; CF-16 @ CF v2.7.0)
- **NFR-003**: The mocks MUST run on the local machine or in an Australian region. Acceptance: US4-1, US7-6. (src: NFR-ARC-02 @ NFR v1.5; SIM-MCK-02 @ SIM v1.5)
- **NFR-004**: The pack additions, seeds and answer-key entries MUST rebuild identically from the same configuration and seed. Acceptance: US4-14. (src: SYN-PRN-07 @ SYN v1.3; SIM-DAT-04 @ SIM v1.5)

### Key Entities

- **Directory entry**: A government official's entry in an approved public directory: person, organisation, branch, position title, valid from. **Source**: SYN content type 21; SIM 5.4.
- **Directory change**: A change to a directory entry: role change, move between branches, departure, acting arrangement start or end, new arrival, with its time. **Source**: SIM 5.4; SYN 7.3.
- **Policy item**: A published policy or legislation change: title, organisation, publication time, link. A new kind of pack item, not a SYN content type. **Source**: SIM 5.4; **Decision** spec feedback 1 item 7.
- **Consultation**: A government consultation: title, organisation, opening date, closing date, questions for response, consultation paper (a PDF, read as its reference; **Proposal**). **Source**: SIM 5.4; SYN content type 12.
- **Submission receipt**: What the portal gives back for a lodged submission: receipt identifier, lodgement time, status, the consultation answered. Status is one of received, under review, closed. **Source**: SIM 5.5; SYN content type 13. **Proposal**: the consultation reference; the status values (owner: product owner).
- **Read position**: The point from which the next read of a feed continues, returned to the caller with every read. **Source**: SIM 5.4 (`changedSince`, `since`); NFR-INT-03.
- **Approved source list**: A setting naming the public sources each connector may read. **Source**: NFR-INT-04.
- **Feeds seed / portal seed**: The pack-built starting state of each mock. **Source**: SYN-SEED-01.
- **Answer-key connector-test entry**: For an item, the backends it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every read in the connector tests, the items returned match the answer key with 0 missing and 0 extra. (src: SYN-KEY-06; IT-50, IT-52)
- **SC-002**: With each mock throttled, down, slow, duplicating or sending bad data, 0 items are lost and 0 are returned twice across the read and the read that follows recovery. (src: IT-71 to IT-73; NFR-INT-03)
- **SC-003**: In a full simulated run, the portal mock holds 0 writes from the hub, and 0 hub records change because of a read. (src: IT-127; NFR-INT-04, NFR-INT-13)
- **SC-004**: 0 fields of a class other than `public` arrive at either mock. (src: IT-48; NFR-INT-08)
- **SC-005**: Both mocks are ready within five minutes of the one start command, with no tenant and no internet. (src: SIM-MCK-14, marked **[Proposed]** in SIM v1.5; IT-101)
- **SC-006**: 100% of items in both seeds carry scope, sensitivity, responsible person and who may see it; each seed's pack version and counts match the pack; each seed meets every minimum in FR-024; each mock has exactly 2 fault fixtures; 100% of seeded items have an answer-key entry. (src: SYN-SEED-02, SYN-SEED-04, SYN-CHK-15, SYN-CHK-19, SYN-KEY-06)
- **SC-007**: For each connector, the five fault-type tests, the data-class filter test and the request-identifier test pass, and the live setting is refused in 100% of simulation environments. (src: SIM-CON-08; IT-42)
- **SC-008**: The three sample scenarios (`directory.change`, `policy.publish`, lodge-submission) pass with 0 steps reported "target not present". (src: F-043 FR-011, Q2)

## Assumptions

- **A-01 — Framework reuse**: F-002 supplies the connector and mock framework (modes, errors, retries, request identifiers, seed loading, reset, fault modes, status page, mock tokens, one start command); F-003 and F-048 supply the pack generator, the Local pack and its screened cast; F-043 supplies the scenario engine and its events. This feature builds no second framework. **Source**: `features.yml`; **Observed**: F-002, F-003, F-043 and F-048 are merged on `main`.
- **A-02 — Placeholder scopes**: Scopes are the placeholders of the simulation (Network, Retail-facing) until the client supplies its rules. **Source**: SIM section 10.2 row "Scopes and restricted fields".
- **A-03 — Schedules belong to the consumers**: How often each feed is read is set by the jobs of F-044 and F-045 on F-012's background service; this feature provides the reads and their manual use. **Source**: SIM 3.2 ("Public data is read on a schedule"); `features.yml` F-012, F-044, F-045.
- **A-04 — One government directory**: The government's own staff directory in SIM 5.5 is the source of the people feed in SIM 5.4 (SIM 5.5: "Feeds the public directory mock in 5.4"); it has no separate interface. **Source**: SIM 5.5 Staff directory row; SIM section 3 diagram.
- **A-05 — Request limits**: SYS-013 and SYS-023 have no request limit in the Catalogue. Each connector gets its own limiter with a test-only limit; any headroom measure moves to F-036, as F-007 did for SYS-004. **Source**: CF-07; Catalogue v2.7.0.
- **A-06 — Fault fixtures follow the same access rule**: the feedback does not say what the re-derived fault fixtures carry. The most restrictive option is applied: they keep one scope, Network, and General, as today (**Observed** in `data/synthetic/seeds/sys-013.json`), and the mock lets only the reading connector's service identity read them, like every other seed item (FR-023). Source for the rule to apply the most restrictive option: spec feedback 1, last paragraph.
- **A-07 — One consultation, one item**: no source says whether the B4 consultation in the policy-items feed is the same item as in the consultations feed. The most restrictive option is applied (spec feedback 2, last paragraph). It is one pack item with one item identifier, returned by both reads. It is counted once in the pack and seed counts (US4-5) and has one answer-key record naming both reads (SYN-KEY-06). No second copy exists that could disagree with it.
- The other assumptions and proposals are listed with owners below.

## Scope coverage (governed-sdd)

Every baseline ID the brief names, or that CON-15, CON-16 and their mocks trace to, is listed. Each is covered (with requirement and acceptance scenario) or out of scope (with reason and the feature that carries it).

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario | Reason, or feature that carries it |
|---|---|---|---|---|
| CON-15 / SYS-013 | SIM v1.5 §3.2; Catalogue v2.7.0 | Covered | FR-001 to FR-004, FR-007 to FR-019; US1, US2, US6, US7 | - |
| CON-16 / SYS-023 | SIM v1.5 §3.2; Catalogue v2.7.0 | Partial | FR-005 to FR-019; US3, US6-6, US7 | "Reads consultations": by Decision Q1, open consultations are read by CON-15 (FR-003); CON-16 reads only the consultation a submission answers (FR-005). The SYS-023 `purpose` text and the F-045 description conflict with the decision until changed by change request (OI-02) |
| SIM 5.4 Staff directory row | SIM v1.5 | Covered | FR-001, FR-020, FR-021; US1-1, US1-2, US1-6 | - |
| SIM 5.4 Policy items row | SIM v1.5 | Covered | FR-002, FR-020; US2-1, US2-4 | - |
| SIM 5.4 Consultations row | SIM v1.5 | Covered | FR-003, FR-020; US2-2, US2-3 | - |
| SIM 5.4 behaviour (suggestions, steward) | SIM v1.5 | Covered for the read | FR-004, FR-007; US1-3, US2-5 | Raising and deciding suggestions: F-044 (directory), F-045 (policy, consultations) |
| SIM 5.4 fault modes (person not in hub; contradiction) | SIM v1.5 | Covered | FR-004, FR-020, FR-024; US1-4, US1-5 | How the hub flags them: F-044 |
| SIM 5.5 Consultation and submissions portal row | SIM v1.5 | Covered | FR-005, FR-006, FR-020, FR-021; US3-1 to US3-7 | - |
| SIM 5.5 Staff directory row | SIM v1.5 | Covered | A-04, FR-001; US1-1 | - |
| SIM 5.5 rows Government mail and calendar, Government-hosted meetings, Correspondence | SIM v1.5 | Out of scope | - | Not CON-15 or CON-16. Played by F-043 into the mail and calendar mocks (F-017) and the Teams mock (F-032) |
| SIM 5.5 closing rule (no real government address, system or person) | SIM v1.5 | Covered | FR-027; US4-13 | - |
| SIM 3.2 service-identity row "CON-15, CON-16 Public sources" | SIM v1.5 | Covered | FR-009; US4-7 | - |
| SIM-CON-01 | SIM v1.5 | Covered | FR-001 to FR-019; US1-1, US2-1, US3-1 | Certification before live: SIM-CON-09 below |
| SIM-CON-02, SIM-CON-03 | SIM v1.5 | Covered | FR-019; US4-2 | - |
| SIM-CON-04 | SIM v1.5 | Covered | FR-011; US3-2, US7-8 | - |
| SIM-CON-05 | SIM v1.5 | Covered | FR-012, FR-013, FR-017; US6-1 to US6-6 | - |
| SIM-CON-06 | SIM v1.5 | Covered | FR-009; US4-7 | - |
| SIM-CON-07, SIM-CON-08 | SIM v1.5 | Covered | FR-019; US6-1 to US6-6, US7-5, US7-7 | Sandbox runs: none exists (SIM-SBX-03) |
| SIM-CON-09 | SIM v1.5 | Out of scope | - | Certification before live is a person's act at a client (NFR-INT-12); live is out of scope |
| SIM-CON-10 | SIM v1.5 | Covered | FR-022; US4-15 | - |
| SIM-MCK-01 | SIM v1.5 | Covered | FR-022; US4-2 | - |
| SIM-MCK-02 | SIM v1.5 | Out of scope | NFR-003 (Australia only); US4-1 | Deploying the mock hub to Azure: F-011 |
| SIM-MCK-03 | SIM v1.5 | Covered | FR-014; US7-4 | Code connector only; no flow calls these mocks |
| SIM-MCK-04 to SIM-MCK-07 | SIM v1.5 | Covered | FR-020, FR-022; US4-7 to US4-9 | - |
| SIM-MCK-08 | SIM v1.5 | Covered | FR-014; US7-2, US7-3 | - |
| SIM-MCK-09 | SIM v1.5 | Covered in part | FR-019 | No sandbox exists; parity is proved in the client's Test environment (SIM-SBX-03) |
| SIM-MCK-10 to SIM-MCK-12 | SIM v1.5 | Covered | FR-010, FR-018, FR-022; US4-9, US7-5 to US7-7 | - |
| SIM-MCK-13 to SIM-MCK-18 | SIM v1.5 | Covered | FR-020 to FR-023, FR-025; US4-1 to US4-15 | - |
| SIM-M365-01 to SIM-M365-06 | SIM v1.5 | Out of scope | - | Microsoft mocks only; these are not Microsoft services (SIM A11) |
| SIM-PRN-04 | SIM v1.5 | Covered | FR-014; US7-4 | - |
| SIM-PRN-08 | SIM v1.5 | Covered | FR-027; US4-3, US4-13 | Screens: not in this feature |
| SIM-PRN-13 | SIM v1.5 | Covered | FR-022; US4-15 | - |
| SIM-DAT-01 to SIM-DAT-04, SIM-DAT-09 | SIM v1.5 | Covered | FR-027; US4-13, US4-14 | - |
| SIM-DAT-10 | SIM v1.5 | Covered | FR-025; US4-11 | - |
| SIM-RT-08 | SIM v1.5 | Covered | FR-021; US1-6, US2-4, US3-6, US4-16 | - |
| SIM-SBX-03 | SIM v1.5 | Covered | FR-014, FR-019; US7-3 | - |
| SIM-ENV-04, SIM-ENV-05 | SIM v1.5 | Covered | NFR-001; US7-2, US4-1 | - |
| SIM §13 row "Real public sources" | SIM v1.5 | Covered | FR-019, NFR-002; US4-10 | Proof when sources are approved (SIM Q7, the client) |
| IT-40 | SIM v1.5 | Out of scope | - | Applies to connectors with a sandbox; these have none |
| IT-41, IT-42 | SIM v1.5 | Covered | FR-014; US7-2, US7-4 | - |
| IT-47, IT-48, IT-49 | SIM v1.5 | Covered | FR-010, FR-018; US7-5 to US7-7 | - |
| IT-50 | SIM v1.5 | Covered for the read | FR-001, FR-007; US1-1, US1-3 | Suggestion raised and held until a steward accepts: F-044 |
| IT-51 | SIM v1.5 | Covered for the read | FR-004; US1-5 | Flagging as conflicting: F-044 |
| IT-52 | SIM v1.5 | Covered for the read | FR-002, FR-003; US2-1, US2-2 | Linking by suggestion to issue and people: F-045 |
| IT-53 | SIM v1.5 | Covered in part: reading consultations and the receipt | FR-003, FR-005; US2-2, US3-1, US3-6 | "Submission tracked with due date; receipt stored" needs FS-R2-05, which no feature carries (OI-01) |
| IT-71, IT-72, IT-73 | SIM v1.5 | Covered at the connector | FR-012, FR-013, FR-015, FR-016; US6-1 to US6-3 | "No duplicate suggestions" and "one item in the hub" end to end: F-044, F-045 |
| IT-101 | SIM v1.5 | Covered for these two mocks | FR-022; US4-1 | Whole-suite run: F-036 |
| IT-127 | SIM v1.5 | Covered for the portal mock | FR-006; US3-4, US3-7 | Mail, Teams, SaaS and reporting mocks: their features; full run F-036 |
| SIM §8 steps 13 and 14 | SIM v1.5 | Covered for the data and the reads | FR-021, FR-024; US1-1, US2-3, US4-16 (step 14 "A consultation opens" played by the `policy.publish` sample) | What the audience sees: F-044, F-045 |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | Covered | FR-024, FR-025; US4-3 to US4-6, US4-12 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed: F-019. Neither mock here is the assistant |
| SYN-KEY-06 | SYN v1.3 | Covered | FR-026; US5-1 to US5-4 | - |
| SYN-KEY-04 | SYN v1.3 | Covered | FR-026; US5-5 | - |
| SYN content types 12, 13, 21 | SYN v1.3 | Covered in part | FR-003, FR-005, FR-024; US2-3, US4-5 | Content type 13 final form and receipt: covered. Drafts and review comments (Word and PDF): no feature carries them (OI-05) |
| SYN-KEY-01 | SYN v1.3 | Covered for the items this feature adds | FR-024; US4-5 | - |
| FS-ACC-03 | FS v1.5 | Covered for seed items | FR-025; US4-3 | The scope of a hub record made from a seed item: F-044, F-045 |
| SYN 7.3 (people change over time) | SYN v1.3 | Covered at minimum | FR-001, FR-024; US1-2 | Pilot volumes (45, 25, 15, 30 over 24 months): the Pilot pack, not built in this build (F-048 out of scope) |
| SYN 9.6 fault fixtures | SYN v1.3 | Covered | FR-024; US4-12, US5-4 | - |
| SYN 9.6 access plants | SYN v1.3 | Out of scope | - | Defined for the Microsoft mocks (IT-109); public items have one audience (Q2) |
| SYN 12.1 rows 13, 14; SYN 6 beats B4 (T−8 months), C8 (T−5 days) | SYN v1.3 | Covered | FR-024; US1-2, US2-3 | Submission tracking named in beat B4: OI-01 |
| SYN-PRN-07, SYN-PRN-09, SYN-PRN-10 | SYN v1.3 | Covered | FR-024, FR-025, FR-027, NFR-004; US4-11, US4-12, US4-14 | - |
| SYN-SAF-01, 02, 06, 09, 10 | SYN v1.3 | Covered | FR-027; US4-13 | Screening against a real list: BASELINE-MANIFEST decision 5 (F-036) |
| SYN-TIM-01 | SYN v1.3 | Covered | FR-025; US4-6 | - |
| SYN-CHK-15, 16, 18, 19 | SYN v1.3 | Covered | FR-024, FR-025; US4-5, US4-11, US4-12 | - |
| FS-R2-14 | FS v1.5 | Covered for the read | FR-001, FR-008; US1 | The function (suggestion, steward decision): F-044 |
| FS-R2-19 | FS v1.5 | Covered for the read | FR-002, FR-003, FR-008; US2 | The function (listing, linking): F-045 |
| FS-R2-05 | FS v1.5 | Out of scope | FR-005 provides the read | Submissions tracker not brought into the pilot build (BASELINE-MANIFEST decision 2); no feature carries it (OI-01) |
| FS-DM-07 | FS v1.5 | Covered | FR-027; US4-13 | - |
| NFR-INT-01 | NFR v1.5 | Covered | NFR-001; US7-2 | Not live at MVP |
| NFR-INT-02 | NFR v1.5 | Out of scope | NFR-001; US7-2 | Approval before live: Enterprise Architecture, Cyber Security, Information Management |
| NFR-INT-03 | NFR v1.5 | Covered | FR-012, FR-013, FR-015; US6 | - |
| NFR-INT-04 | NFR v1.5 | Covered | FR-007, FR-008; US1-3, US2-5, US7-1 | Approving the real list: the client (SIM Q7) |
| NFR-INT-05 | NFR v1.5 | Covered | FR-014; US7-2, US7-3 | - |
| NFR-INT-07 | NFR v1.5 | Covered for CON-15, CON-16 | FR-001 to FR-019; US1-1, US2-1, US3-1 | - |
| NFR-INT-08 | NFR v1.5 | Covered | FR-010, FR-018; US7-5, US7-6 | - |
| NFR-INT-09, NFR-INT-10 | NFR v1.5 | Covered | FR-022; US4-1, US4-15 | - |
| NFR-INT-11 | NFR v1.5 | Covered | FR-023, NFR-002; US4-7, US4-10 | - |
| NFR-INT-12 | NFR v1.5 | Out of scope | - | Certification before live, at a client |
| NFR-INT-13 | NFR v1.5 | Covered | FR-006, FR-007; US3-4, US3-7 | - |
| NFR-AVL-11 | NFR v1.5 | Covered at the connector | FR-016; US6-3 | Support alerting on job failure: F-012 |
| NFR-ARC-02 | NFR v1.5 | Covered | NFR-003; US4-1, US7-6 | - |
| NFR-SEC-A06, NFR-SEC-A11 | NFR v1.5 | Covered | FR-009; US4-7 | - |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-027; US4-13 | - |
| NFR-PRV-01 | NFR v1.5 | Out of scope | FR-010 limits what is sent and how people fields are classed | Privacy review of contact updates: F-044 |
| BI-21 | Business intent 1.0 | Out of scope | FR-011 (health, operations) | The integration console: F-047 |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| CON-15 service identity | Reads the three feeds of the feeds mock on a schedule | None in the hub; may read every seeded public item in the feeds mock |
| CON-16 service identity | Reads receipts and status from the portal mock; may never lodge | None in the hub; may read every seeded receipt in the portal mock |
| Seeded hub user (engager) | Lodges a submission at the portal mock by hand | Their own scope; General |
| Scenario engine (F-043) | Plays directory changes, publications and lodgings into the mocks | Mock control only |
| Network scope data steward (seed value) | Named as responsible person for every directory entry, policy item and consultation (Decision Q2) | The Network scope |
| Developer, test lead | Run the mocks, seeds and connector tests locally | Synthetic data only |
| Retail-side probe user, any other caller | Refused by both mocks | None |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Directory entry: person name, position title | `general-personal` (Q3) | New | Yes: invented officials' work details |
| Directory entry: organisation, branch, change kind, time | `public` | New | No |
| Policy item | `public` | New | No |
| Consultation, consultation paper | `public` | New | No |
| Submission receipt identifier | `public` for sending only: not published, but the portal's own identifier sent back to the portal that issued it (Decision Q3; compliance owner point at G2; OI-04) | New | No |
| Submission status, lodgement time | `general` | New | No |
| Read position | `public` | New | No |
| Approved source list | `general` (setting) | New | No |
| Answer-key entries | Test data, never loaded | Extended | No |

The glossary (`governance/harness/glossary.yaml` v2.2.0) holds placeholders only for Stakeholder and Interaction; the terms above are taken from SIM 5.4 and 5.5 and are proposed for the glossary owner (P-04).

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-013 Public directory and policy feeds (mock in simulation) | CON-15 | Read: hub reads from source | Sent: organisation, point in time, status filter. Read: directory changes, policy items, open consultations | Sent `public`; read `public`, `general-personal` | R2, after NFR-INT-02 approval; not in this feature |
| SYS-023 Consultation and submissions portal (mock in simulation) | CON-16 | Read: hub reads from source | Sent: receipt identifier. Read: receipt, status, consultation answered | Sent `public`; read `public`, `general` | R2, after NFR-INT-02 approval; not in this feature |
| SYS-006 Records (mock) | CON-08 | None at run time | Seeds share pack people and the confirmed record used by the contradiction mode | - | Existing (F-005) |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-03 | No item lost or doubled when a source struggles |
| NFR-INT-04 | Approved list, read-only, suggestions only |
| NFR-INT-05 | Mode by setting; live refused in simulation |
| NFR-INT-07 | A connector for every backend, proven in simulated mode |
| NFR-INT-08 | Only `public` values sent; location recorded |
| NFR-INT-09, NFR-INT-10 | Mocks for every backend; never at a client |
| NFR-INT-11 | Mock access rules are early warning only |
| NFR-INT-13 | The hub never lodges at the portal |
| NFR-AVL-11 | Malformed items rejected and reported; reads continue |
| NFR-ARC-02 | Mocks run locally or in Australia |
| NFR-SEC-A06, NFR-SEC-A11 | Service identity with least permission |
| NFR-SEC-D07 | Synthetic test data only |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Two feeds and each mock's status page. Ring-fencing and residency assessment (D14) before G3. Items carry one scope (Network for public items) and General in the seed, and the mocks refuse every caller but the reading service (FR-023, FR-025) |
| Scores, ranks, profiles or records opinion about a person | No | Directory entries hold invented officials' work details (`general-personal`), no opinion and no score. **Proposal** P-03: run the privacy-impact skill at plan for the directory read; the NFR-PRV-01 review of contact updates is F-044's |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | Connector specification (D11) for CON-15 and CON-16; both mocks are built in this feature before the connectors (CF-17) |
| Needs live use of a system the catalogue marks `not_approved` | No | Live use is out of scope. SYS-013 and SYS-023 are `status: "baseline"`; live needs NFR-INT-02 approval and the client's approved source list (SIM Q7) |
| The web app would call a service directly, not through the backend-for-frontend | No | Reads are made by the connectors for scheduled jobs |
| Sends anything to a person or system outside the organisation | No | Only `public` query values to a public source. The hub never lodges (FR-006) |
| Adds an AI behaviour, source or agent | No | No AI runs in the hub, a connector or a mock, and nothing the feature produces is written, decided or suggested by an AI: the pack additions are built by script from the screened cast, the pack's organisations and fixed templates (FR-027), and WVR-002 is not extended and no waiver is asked (Decision Q5, spec feedback 1). The E09 assessment is therefore not triggered. If the plan finds agent-written content is needed, this flag becomes Yes, E09 is needed, and the product owner must first decide on a waiver; the work stops until then |
| Adds a licence, service or usage charge | No | Mocks run locally on synthetic data; no paid source. Cost model (D13) at plan states zero with its reason |
| Touches a regulatory obligation | Yes | Candidates for the compliance owner: `REG-001` (scope and sensitivity carried on every seeded item), `REG-002` (location recorded; mocks in Australia), `REG-003` (people's work details read from a directory), `REG-009` (no customer or health data generated), `REG-010` (no route to OT or market systems). Whether each applies is the compliance owner's call |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| Q1 | Decision (spec feedback 1, 2026-12-04) | CON-15 reads all three SIM 5.4 feeds, consultations included; CON-16 reads receipt, status and the consultation answered; no portal consultations interface | Product owner (decided) | Done |
| Q2 | Decision (spec feedback 1, 2026-12-04) | Public items: one scope, Network; General; the Network scope's data steward responsible; read by the reading connector's service identity only, every other caller refused. Submissions keep the lodger's scope. A hub record's scope is F-044's and F-045's to decide | Product owner (decided) | Done |
| Q3 | Decision (spec feedback 1, 2026-12-04) | Only `public` values sent, nothing else; people fields read are `general-personal`; status `general`; receipt identifier `public` for sending only (not published; the portal's own identifier) | Product owner (decided); compliance owner reviews the receipt-identifier basis | G2 |
| Q4 | Decision (spec feedback 1, 2026-12-04) | Seed minimums of FR-024, not pilot volumes | Product owner (decided) | Done |
| Q5 | Decision (spec feedback 1, 2026-12-04) | Content from templates and pack items; no AI writes any content; no waiver asked | Product owner (decided) | Done |
| A-01 to A-05 | Assumption | Framework reuse; placeholder scopes; schedules belong to consumers; one government directory; limiter with test-only limit | Tech lead | G3 |
| A-06 | Assumption | Fault fixtures keep Network and General and are read only by the service identity (most restrictive) | Tech lead | G3 |
| A-07 | Assumption | The B4 consultation is one pack item with one item identifier in both the policy-items and consultations feeds, with one answer-key record naming both reads (most restrictive) | Product owner; test lead | G3 |
| B4 dates | Decision (spec feedback 1 item 5, re-confirmed in spec feedback 2 item 5) | B4 consultation open T−8 months to T+21 days; showcase step 14 is played by the `policy.publish` sample (US4-16). Reviewer note: review pass 2's other reading was not taken | Product owner (decided) | Done |
| P-01 | Proposal | The T−42 days split for policy items (FR-024) | Test lead | G3 |
| P-06 | Proposal | The consultation paper is a PDF (content type 12); a read returns its reference (link, title, file type, publication date), not the file body; seed and real-interface forms match (SYN-PRN-09) | Product owner | G3 |
| P-07 | Proposal | Submission statuses: received, under review, closed (FR-024, late-lodging edge case) | Product owner | G3 |
| P-02 | Proposal | Receipts carry the consultation answered (FR-005); refusal of a lodging by the CON-16 identity (FR-006) | Architect | G3 |
| P-03 | Proposal | Run the privacy-impact skill at plan for the directory read | Compliance owner | G3 |
| P-04 | Proposal | Add Directory entry, Directory change, Policy item, Consultation, Submission receipt to the glossary | Glossary owner | Before F-044 specify |
| P-05 | Proposal | The edge-case behaviours marked **Proposal** above | Tech lead | G3 |
| OI-01 | Open item | FS-R2-05 (submissions tracker) is not in the pilot build and no feature carries it, so IT-53 "submission tracked with due date; receipt stored" and showcase step 14 "a submission is tracked" have no carrier. A roadmap question for a person | Product owner | Replanning |
| OI-02 | Open item | Decision Q1 (CON-15 reads consultations) conflicts with two human-owned texts: Catalogue v2.7.0 SYS-023 `purpose: "Reads consultations and submissions"`, and `features.yml` F-045 description "Uses the consultation portal connector (CON-16) and its mock". SIM v1.5 §3.2 row CON-16 ("Reads consultations and submissions") says the same as the Catalogue. Their owners update them by change request. Until then F-045 plans against CON-15 for consultations | Product owner; Catalogue owner | Before F-045 plan |
| OI-03 | Open item | Real approved public sources and their formats (SIM Q7) | Client | Before live |
| OI-04 | Open item | The submission receipt identifier is classed `public` for sending only, though it is not published (DC v2.4.0 `public` = "Already published"). The Catalogue owner may list `general` for SYS-023 instead; until then nothing else is sent | Catalogue owner; compliance owner | G2 (compliance point); Catalogue change at the owner's choice |
| OI-05 | Open item | Content type 13 submission drafts and review comments (Word and PDF) have no carrying feature. A roadmap question, as OI-01 | Product owner | Replanning |

### Terms used

Terms come from SIM 5.4 and 5.5 and SYN content types 12, 13 and 21. "Suggestion", "data steward", "scope" and "sensitivity" are used as in FS and NFR.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | Unversioned | `91a1c1d7b4cf` |
| `features.yml` | Roadmap | `1e6a6a679132` |
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, merged | `cd55dda472ea` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-1.md` | Feedback 1 | `b842005ab3e2` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-2.md` | Feedback 2 | `d9a620f83772` |
| `specs/037-public-feeds-and-consultation/reviews/spec-review.md` | Review 2 | `900422043da9` |
| `data/synthetic/seeds/sys-013.json` | Pack 2.5.0 | `a8668ffd8e3e` |
| `data/synthetic/seeds/sys-023.json` | Pack 2.5.0 | `70ce4222b40b` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | Preset | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
