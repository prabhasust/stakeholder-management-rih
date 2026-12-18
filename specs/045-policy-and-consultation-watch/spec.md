# Feature Specification: Policy and Consultation Watch

**Feature Branch**: `sdd/F-045`

**Created**: 2026-12-18

**Status**: Draft, revised after spec feedback 1 (the coordinator under DLG-001), for review at G2.

**Input**: User description: "Feature F-045 - Policy and consultation watch. Create the feature with --number 45 --short-name policy-and-consultation-watch. Describe WHAT is wanted and why, never how it is built. Brief: FS-R2-19, brought into the pilot build. Policy changes and open consultations from approved public sources are listed and can be linked to issues and people. Uses the consultation portal connector (CON-16) and its mock. Read only. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: Submitting anything to a portal. Live use. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a person's recorded decision, with its reference), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-18. A default marked `(assumed - pending review)` was applied by the author under `prompts/clarify-headless.md` step 3 because no person was available; it is not a person's decision, and the person confirms or changes it at G2.

**Short names used below**: FS = Functional Specification v1.5; NFR = Non-Functional Specification v1.5; SIM = Integration Simulation Specification v1.5; SYN = Synthetic Data Specification v1.3; Catalogue = `governance/semantics/integration-catalogue.yaml` v2.7.0; DC = Data classification and privacy standard v2.4.0. The **watch list** is the list this feature adds. A **watch item** is one policy item or consultation in the hub's watch list. The **feeds mock** is the public directory and policy feeds mock (SIM 5.4, SYS-013, built by F-037). The **portal mock** is the consultation and submissions portal mock (SIM 5.5, SYS-023, built by F-037).

## Clarifications

### Decisions already made that this feature applies

- **Which connector reads consultations** → **Decision** (F-037 spec, Clarification Q1, spec feedback 1 item 2, 2026-12-04, the coordinator acting for the product owner): CON-15 reads all three SIM 5.4 feeds, including policy items and open consultations. CON-16 reads, from the portal mock, only the receipt and status of a lodged submission and the consultation it answers. F-037 records that "until [OI-02 is closed] F-045 plans against CON-15 for consultations". **Observed**: `connectors/public-sources/port.ts` offers policy-item and open-consultation reads on the CON-15 port and a receipt read only on the CON-16 port. This feature therefore lists consultations read through CON-15 and uses CON-16 only as Q1 below sets out. OI-02 (the Catalogue SYS-023 `purpose` and this feature's roadmap brief still say CON-16 reads consultations) stays open with its owners and is due before this feature's plan.
- **Scope of public items in the mocks** → **Decision** (F-037 Q2): every policy item and consultation in the feeds mock is in the Network scope, General, with the Network scope's data steward as responsible person. F-037 left "whether a seed item's scope carries over to a hub record" to this feature (Q3 below).
- **No AI writes test content** → **Decision** (F-037 Q5) and BASELINE-MANIFEST decision 4: WVR-002 covers only F-003 and F-048, so pack additions here are built by script from pack items and fixed templates.

### Spec feedback 1 (coordinator under DLG-001, most restrictive option at every crossroads)

- **Link suggestions are worked out for the viewer** → **Decision** (ruling 1; NFR-SEC-A11): a suggestion (FR-006) is worked out on behalf of the viewing user, with that user's own access, at the moment they open a watch item or the watch list. No identity with no user present reads people or issues for this feature. A user sees a suggestion only for a person or Open issue they may open, in the item's scope. Because of this, a suggestion is **not stored** as a raised event. What is stored: a suggestion a user accepts becomes a link (audited, with that user as who); a suggestion a user rejects is remembered for the item and is not shown again to anyone (audited, with that user as who).
- **The watch read with no user present has one exact read and write set** → **Decision** (spec feedback 2, ruling 2, replacing the three jobs of feedback 1): it reads CON-15, its own stored watch items (only to match items across reads, FR-002) and its own read position. It writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position. It does not read or write receipts, receipt identifiers, people, issues, links or any other hub record, and it does not call CON-16. This is a service use that NFR-SEC-A11 says the Catalogue must list; SYS-006 `acts_as` lists two today and not this one: **not yet listed: open item OI-F045-SVC**.
- **Approved sources** → **Decision** (ruling 2): until a recorded approval exists for a real source, only the simulation's two mocks (the feeds mock and the portal mock from F-037) may be on the approved source list. Adding any other source is refused with a plain-English message and logged. "Approval of real sources" is an open item owned by the client (SIM Q7): OI-F045-SRC.
- **No re-check of suggestions** → **Decision** (ruling 3): a person or issue added after a watch item was stored is not found by any later re-check. It is linked by hand (FR-008). This is intended.
- **Other review points** → **Decision** (ruling 4): the receipt identifier has an input rule taken from F-037's CON-16 contract (FR-010, US3-6); the receipt status is labelled apart from a consultation's status on screen (US3-1); the `general` class of the receipt status is a point for the Catalogue owner next to OI-04 and no new decision is made here; REG-004 stays "to confirm"; the privacy-impact run P-03 is a named item for the plan gate.
- **Q1 to Q5** → **Decision** (ruling 5): the recorded defaults below stand. They are restrictive and weaken no control. OI-02 stays open with its owners and is not settled in this feature.

### Spec feedback 2 (coordinator under DLG-001, most restrictive option)

- **Receipt refresh moves to the viewing user** → **Decision** (ruling 1): a receipt's status is read through CON-16 on behalf of the user who opens the watched consultation (or the watch list row that shows it), with that user's own access, never by the no-user watch read. The status is shown with the time it was last checked. If the read fails, the last known status is shown and the page says in words that the check failed. Nothing is sent to the portal when no user is present. This keeps user-recorded data (receipt identifiers) away from the no-user job.
- **Exact read and write set of the no-user watch read** → **Decision** (ruling 2): as in the decision above; the same set is written in FR-001, the Actors and access table, the SYS-006 row and OI-F045-SVC.
- **Tests** → **Decision** (ruling 3): the request log shows no CON-16 call with no user present, and the store log shows no read of a person, issue, link or receipt by the service identity (US2-9, SC-002). A receipt status is refreshed only when a user opens it (US3-7).
- **Other points** → **Decision** (ruling 4): two users deciding one suggestion at once (US2-11); the FR-013 refusal log, the FR-014 accepted-link and rejected-suggestion records and the receipt record are audit records (who, when, what) that tests can find (FR-014, US4-5); the effect of a rejection across both items of a pair is marked a **Proposal** for the approver to confirm (US2-3, FR-007, P-01).
- **Test values**: this spec, its fixtures and its tests hold no credential-like values; where a placeholder is needed use an obvious fake such as "test-token-not-a-secret".

### Session 2026-12-18 (specify, no person available)

Five questions had no answer in an approved source. Each is in `clarifications-pending.md` with options and a recommended default. The default was applied as below; each is the most restrictive option, the cheapest to reverse and the closest to the baseline.

- Q1: What does this feature use CON-16 for, given Decision Q1 of F-037? → A person who has lodged a submission by hand at the portal may record the portal's receipt identifier against a watched consultation. The hub then reads that receipt's lodgement time and status through CON-16, on behalf of the user who opens the consultation and with that user's own access (spec feedback 2, ruling 1), and shows them with the time last checked. The hub never lodges, changes or withdraws anything at the portal. Due dates, owners and the submissions tracker (FS-R2-05) are not added. (assumed - pending review)
- Q2: What raises a link suggestion? → A fixed rule, not AI. For a watch item a user opens, the hub suggests to that user (a) each external person in the register whose organisation is the item's publishing organisation or one of its units, and (b) each Open issue linked to one of those people, limited to what that user may open (spec feedback 1, ruling 1). No AI reads, ranks or writes anything in this feature. (assumed - pending review)
- Q3: What scope and sensitivity does a watch item carry in the hub, and what may it link to? → The scope and sensitivity of the approved source it came from, held as a setting per source. In the simulation every source is set to Network and General, the values its feeds-mock item already carries. A watch item may be linked, and suggested, only to issues and people in the same scope. (assumed - pending review)
- Q4: Who may accept or reject a suggestion, and link or unlink? → A user whose role allows update across the scope (SRIH S&E Lead, SRIH Data Steward; FS 2.2) and who may open the watch item. For an issue link they must also be allowed to update that issue (F-022 FR-002). Everyone else who may open the item sees it read-only. (assumed - pending review)
- Q5: How often are the sources read? → The interval is a setting. **Proposal** (owner: product owner): once a day by default. A run can also be started by the scenario engine's `tick` event (SIM 7.2). (assumed - pending review)

## User Scenarios & Testing

### User Story 1 - See new policy changes and open consultations in one list (Priority: P1)

An S&E Lead needs to see, in one place, the policy and legislation changes and the open consultations that approved public sources have published, with each consultation's closing date. Then they do not miss a consultation that touches an issue they manage, and do not have to visit each government site.

**Source**: FS-R2-19 ("Policy and consultation watch") @ FS v1.5; SIM 5.4 Policy items and Consultations rows @ SIM v1.5; BASELINE-MANIFEST decision 2 (FS-R2-19 brought into the pilot build).

**Why this priority**: Listing is the first half of FS-R2-19 and the base for linking. Showcase step 14 ("A consultation opens") rests on it (SIM §8).

**Independent Test**: In simulated mode, with the feeds mock seeded from the pack, run the watch read once (no user present) and open the watch list as a seeded Network user; compare with the answer key.

**Acceptance Scenarios**:

1. **Given** the feeds mock seeded from the pack, **When** the watch read runs and a Network user opens the watch list, **Then** it shows every policy item and every open consultation in the seed that the answer key says this user sees, and nothing else. Each row shows the kind (Policy item or Consultation, in words and an icon), title, publishing organisation and publication date; a consultation also shows its opening date, its closing date and "Open" or "Closed". **Source**: FS-R2-19 @ FS; SIM 5.4 @ SIM; FS 9.5, FS 9.6 @ FS; NFR-UX-04 @ NFR.
2. **Given** the storyline B beat B4 consultation in the seed, **When** the watch list is opened at T, **Then** it shows that consultation as Open with a closing date 21 days after T, and its page shows its questions for response and a link to its consultation paper (a PDF). **Source**: SYN 6.2 beat B4, SYN 12.1 row 14 ("closing date at T+21 days"), SYN content type 12 @ SYN v1.3; F-037 FR-003.
3. **Given** the B4 consultation, which F-037 returns in both the policy-items read and the open-consultations read with one item identifier, **When** the watch list is opened, **Then** it appears once. **Source**: F-037 Assumption A-07; IT-72 @ SIM.
4. **Given** a consultation that is shown as Open, **When** its closing date passes in simulated time and the next watch read runs, **Then** it stays in the list, now marked "Closed", with its links kept. **Source**: SIM 5.4 Consultations row ("Open consultations with closing dates") @ SIM. **Proposal**: a closed consultation stays for history.
5. **Given** a `policy.publish` step that opens a consultation with a closing date, played by the scenario engine, **When** the next watch read runs (started by a `tick` event or on its interval), **Then** the consultation appears in the list as Open with the closing date the step gave, and not before the step's simulated time. **Source**: SIM 7.2 (`policy.publish`, `tick`), SIM §8 step 14 @ SIM; F-037 FR-021.
6. **Given** the watch list, **When** a user filters by kind, by publishing organisation, or by Open or Closed, or sorts by closing date, **Then** only matching items are shown, in that order. **Proposal**.
7. **Given** a user with no role in the hub, or a user with no access to the watch item's scope (a Retail-facing user in the simulation), **When** they open the watch list or a watch item's direct link, **Then** they see no watch item, no count and no title, by any route. **Source**: FS-ACC-01, FS-ACC-03, FS-ACC-04 @ FS; NFR-RF-01 @ NFR; DC-05 @ DC.

### User Story 2 - Link a policy change or consultation to the issues and people it affects (Priority: P1)

When a consultation opens, the S&E Lead needs the hub to suggest which issues and which government people it concerns, and to link it with one action, so that anyone opening the issue or the person sees the consultation. Nothing is linked unless a person accepts it. The suggestions a user sees are worked out for that user, with their own access, when they open the item; nothing reads people or issues while no user is present.

**Source**: FS-R2-19 ("linked to issues and people") @ FS v1.5; SIM 5.4 behaviour ("linked to issues and people by suggestion"), IT-52 ("New item linked by suggestion to issue and people") @ SIM v1.5; NFR-INT-04 ("suggestions only") @ NFR v1.5.

**Why this priority**: Linking is the second half of FS-R2-19 and the expected result of IT-52 and showcase step 14 ("Policy watch links it to an issue").

**Independent Test**: After a watch read, open each seeded watch item as each seeded user in the answer key, compare the suggestions shown, accept one and reject one, and observe the issue page, the person's page and the audit record.

**Acceptance Scenarios**:

1. **Given** a watch item whose publishing organisation (or one of its units) has external people in the register, **When** a user opens the item or the watch list, **Then** the hub works out, for that user and with that user's own access, a suggestion for each such person and each Open issue linked to one of them that the user may open and that is in the item's scope, exactly as the answer key lists for that user, and links nothing. **Source**: SIM 5.4 behaviour, IT-52 @ SIM; NFR-INT-04, NFR-SEC-A11 @ NFR; FS-REG-07 (units of an organisation) @ FS. **Q2** (assumed - pending review); spec feedback 1, ruling 1.
2. **Given** a suggestion that a user may see, **When** a user allowed by Q4 accepts it, **Then** the link is made, and it is audited with that user as who, and when. An accepted person link needs the user to choose exactly one role on the Stakeholder side; without one it is refused with a message naming the role. **Source**: FS-DM-01, FS-DM-04, FS-POS-02, FS-ACC-08 @ FS; NFR-DAT-01 @ NFR; F-022 FR-002.
3. **Given** a suggestion, **When** an allowed user rejects it, **Then** no link is made, the rejection is remembered for that watch item and that issue or person and audited with that user as who, and the same suggestion is not shown again to anyone, whoever opens the item later. **Source**: NFR-INT-04 @ NFR; IT-50 pattern ("record unchanged until a steward accepts") @ SIM; spec feedback 1, ruling 1. **Proposal** (for the approver to confirm, P-01): a rejection is final for that pair, and it hides the suggestion from every user. A pair is one watch item and one issue or person; the rejection changes nothing else about either.
4. **Given** a watch item, **When** an allowed user links it by hand to an issue or a person they may open in the same scope, **Then** the link is made and audited as in scenario 2; a link to a record they may not open, or in another scope, is refused with a plain-English message that reveals nothing about that record. **Source**: F-022 FR-002, FR-007; FS-ACC-03 @ FS. **Q3** (assumed - pending review).
5. **Given** a linked watch item, **When** a user opens the linked issue's page or the linked person's page, **Then** it lists the linked policy items and consultations they may open, each with its kind, title and, for a consultation, its closing date and Open or Closed. **Source**: FS-R2-19 @ FS; FS-POS-02 ("Issue page lists" its links), FS-REG-09 @ FS.
6. **Given** a link, **When** an allowed user removes it, **Then** it is removed from both pages and the removal is audited; the watch item itself is never deleted. **Source**: BRU-10 @ FS; NFR-DAT-01 @ NFR. **Proposal**.
7. **Given** a suggestion that names an issue a user may not open (another scope, or a sensitivity level above their clearance), **When** that user opens the watch item, **Then** they do not see that suggestion, its count or any trace of the issue. **Source**: FS-ACC-03, FS-ACC-04 @ FS; NFR-RF-01 @ NFR; DC-05 @ DC. **Observed**: the pack's F-022 issues are seeded at Sensitive (`data/synthetic/message-library-items.ts`), so clearance matters here.
8. **Given** a user without the rights of Q4 (for example an SRIH Executive), **When** they open a watch item, **Then** they see it and the links they may open, and no accept, reject, link or unlink action. **Source**: FS 2.2, FS-ACC-01, FS-ACC-02 @ FS. **Q4** (assumed - pending review).
9. **Given** a watch read with no user present, **When** it finishes, **Then** no issue, person, position or other existing hub record has changed, the request log of the portal mock shows no CON-16 call, and the store log of the watch read's identity shows no read of a person, issue, link or receipt (or of any hub record other than its own watch items and read position) and writes of watch items and its read position only. **Source**: NFR-INT-04 ("read-only, and suggestions only"), NFR-SEC-A11 @ NFR; SIM 5.4 ("Nothing updates by itself") @ SIM; spec feedback 1, ruling 1; spec feedback 2, rulings 2 and 3.
10. **Given** a watch item already stored, **When** a person or issue is added to the register afterwards (even one of the publishing organisation), **Then** the hub does not look again for it on the item's behalf, and no suggestion for it is shown for that item; an allowed user links it by hand (scenario 4). This is intended. **Source**: spec feedback 1, ruling 3.
11. **Given** two users who may both act (Q4) and who open the same suggestion, **When** both accept it, both reject it, or one accepts and one rejects, at the same time, **Then** exactly one decision takes effect (one link, or one remembered rejection, one audit record), and the other user is told in words that the suggestion was already decided, by whom (a role name is enough) and what the result was, and no second link or record is made. **Source**: NFR-DAT-01 @ NFR; FR-014 (a save received more than once takes effect once). **Proposal**.

### User Story 3 - See the status of a submission lodged by hand, and never lodge one (Priority: P2)

After someone has lodged a submission at the government's consultation portal themselves, the S&E Lead wants to see on the consultation that a submission was lodged, and the status the portal reports. The hub must never lodge, change or withdraw anything at a portal. The status is read when a user opens the consultation, with that user's own access; nothing is sent to the portal when no user is present.

**Source**: SIM 5.5 Consultation and submissions portal row (`GET /gov/submissions/{id}` "returns a receipt and status, which the hub's connector reads"; `POST /gov/submissions` "never called by the hub") @ SIM v1.5; CON-16, SYS-023 @ Catalogue v2.7.0; NFR-INT-13 @ NFR v1.5; brief ("Uses the consultation portal connector (CON-16) and its mock. Read only."; "Out of scope: Submitting anything to a portal"). **Q1** (assumed - pending review).

**Why this priority**: The brief names CON-16, and showcase step 14 ends with "a submission is tracked". The full tracker (FS-R2-05) is not in the pilot build, so this story shows only the receipt and status.

**Independent Test**: Lodge a pack submission at the portal mock by hand as a seeded user, record its receipt identifier against the consultation in the hub, and observe what the hub shows; change its status at the portal mock and open the consultation as another user; try identifiers of the wrong form; run a watch read with no user present; then look at the portal mock's request log.

**Acceptance Scenarios**:

1. **Given** a submission lodged by hand at the portal mock against a watched consultation, **When** an allowed user (Q4) records its receipt identifier on that consultation, **Then** the hub reads the receipt through CON-16, on behalf of that user and with that user's own access, and shows the receipt identifier, the lodgement date and time, and the status (Received, Under review or Closed, in words) with the time it was last checked, under a label that is not the consultation's own, for example "Submission: Closed" beside the consultation's "Open" or "Closed", and the recording is audited (who, when, what). **Source**: SIM 5.5 @ SIM; F-037 FR-005 and Proposal P-07 (statuses); NFR-DAT-01 @ NFR.
2. **Given** a receipt identifier the portal does not hold, **When** it is recorded, **Then** the hub says in plain words that the portal has no such receipt and what to do next, and stores nothing. **Source**: SIM-CON-04 ("not found") @ SIM; NFR-UX-10 @ NFR.
3. **Given** a receipt whose consultation, as the portal reports it, is not the watched consultation, **When** it is recorded, **Then** it is refused with a message naming the consultation the receipt belongs to. **Proposal**.
4. **Given** a recorded receipt whose status has changed at the portal mock (for example Received to Under review), **When** a user who may open the consultation opens it, or opens the watch list row that shows it, **Then** the hub reads the receipt through CON-16 on behalf of that user, with that user's own access, and shows the new status with the time it was last checked. **Source**: SIM 5.5 @ SIM; spec feedback 2, ruling 1. **Proposal**: refreshed each time a user opens it.
5. **Given** any screen or action of this feature, **When** it is used, **Then** it offers no way to lodge, change or withdraw a submission at a portal, and in a full simulated run the portal mock's request log holds no lodging or other write from the hub. **Source**: SIM 5.5 ("never called by the hub"), IT-127 @ SIM; NFR-INT-13 @ NFR; brief (out of scope).
6. **Given** a receipt identifier that is not `RCPT-` followed by exactly 8 capital letters or digits (13 characters in all), such as a pasted person's name, a title, an issue reference, an empty entry, or text of any other length or characters, **When** a user records it, **Then** it is refused before any call to the portal, with a message that says what form an identifier has and what to do next, that does not repeat the pasted text, and nothing is stored or sent. **Source**: F-037 CON-16 contract (`consultation-portal-mock.openapi.yaml`, receipt identifier pattern `^RCPT-[A-Z0-9]{8}$`); NFR-INT-08, NFR-UX-10 @ NFR; spec feedback 1, ruling 4. **Assumption**: a real portal's identifier form is unproven (SIM Q7).
7. **Given** a recorded receipt and a watch read that runs with no user present (on its interval or by a `tick` event), **When** it finishes, **Then** the portal mock's request log holds no call for that receipt and the shown status and "last checked" time are unchanged; **When** a user then opens the consultation, **Then** the receipt is read for that user and the status and time are refreshed. A receipt status is refreshed only when a user opens it. **Source**: NFR-SEC-A11, NFR-INT-04 @ NFR; spec feedback 2, rulings 1 and 3.

### User Story 4 - Read only approved public sources, and never lose or double an item when a source struggles (Priority: P2)

The product owner needs the watch to read only from public sources on the approved list, and, when a source is busy, slow, down or sends bad or repeated data, to tell users plainly, to miss nothing and to show no item or suggestion twice.

**Source**: FS-R2-19 ("Approved public sources only") @ FS v1.5; NFR-INT-03, NFR-INT-04, NFR-AVL-11 @ NFR v1.5; IT-71, IT-72, IT-73 @ SIM v1.5. F-037's coverage table gives the end-to-end part of IT-71 to IT-73 ("no duplicate suggestions", "one item in the hub") to this feature.

**Why this priority**: The connector rules are proved in F-037; this story proves them where users see the result.

**Independent Test**: Switch each fault mode on in the feeds mock and the portal mock, run the watch read, switch it off, run again, and compare the watch list and suggestions with the answer key.

**Acceptance Scenarios**:

1. **Given** the feeds mock throttled (HTTP 429 with a retry time), slow (a 10-second delay beyond the connector's time limit) or down, **When** the watch read runs, **Then** it stores nothing half-read, keeps its read position unchanged, and the watch list shows in words when the sources were last read successfully and that the latest read failed. **When** the source is back and the next read runs, **Then** every item missed is listed once, and its suggestions, worked out for each viewer when they open it, show each person or issue once. **Source**: NFR-INT-03 @ NFR; IT-71, SIM-MCK-05, SIM-CON-05 @ SIM; F-037 FR-013, FR-017.
2. **Given** the feeds mock sending the same item twice in one reply, or the same item again in a later read, **When** the watch read runs, **Then** the item is listed once and each of its suggestions shows once. **Source**: IT-72 @ SIM; NFR-INT-03 @ NFR; F-037 FR-015.
3. **Given** the feeds mock returning one malformed item among good ones, **When** the watch read runs, **Then** the good items are listed, the malformed item is not, and the failure is reported to UST support. **Source**: IT-73 @ SIM; NFR-AVL-11 ("failures alert UST support") @ NFR; F-037 FR-016.
4. **Given** a consultation re-published with a changed closing date (same item identifier), **When** the watch read runs, **Then** the one watch item shows the new closing date and keeps its links and suggestions. **Source**: F-037 edge case (same identifier, new date); NFR-INT-03 @ NFR.
5. **Given** the approved source list setting, **When** the watch is asked to read a source not on it, **Then** the read is refused before any call and the refusal is logged as an audit record (who, when, what), so a test can find it. In the simulation the list holds only the feeds mock and the portal mock. **Source**: FS-R2-19 ("Approved public sources only") @ FS; NFR-INT-04 @ NFR; F-037 FR-008.
6. **Given** the portal mock in any of the five fault modes, **When** a user opens a consultation with a recorded receipt and the hub reads the receipt on that user's behalf, **Then** the last known status stays shown with the time it was last checked, and the page says in words that the check failed and what to do next. **Source**: SIM-MCK-05, SIM-CON-08 @ SIM; NFR-UX-10 @ NFR.
7. **Given** a simulation environment, **When** CON-15 or CON-16 is set to live, **Then** the setting is refused and the watch read does not start. **Source**: NFR-INT-05 @ NFR; SIM-MCK-08, IT-42 @ SIM; brief ("Out of scope: Live use").
8. **Given** a full simulated run with watch reads, receipt refreshes, accepted suggestions and hand links, **When** the request logs of the feeds mock and the portal mock are read, **Then** every field received is one of the `public` values F-037 allows (organisation, point in time, status filter, receipt identifier), and no person's name, issue or other hub record identifier appears. **Source**: NFR-INT-08 @ NFR; SIM-MCK-10, IT-48 @ SIM; F-037 FR-010.
9. **Given** this feature's test evidence, **When** it is read, **Then** each result against the feeds mock or the portal mock is labelled as simulated early warning, and the evidence names what it cannot prove: the format, limits and processing location of real public sources, none of which is approved yet (SIM Q7). **Source**: NFR-INT-11 @ NFR; SIM §13 row "Real public sources", SIM-PRN-09 @ SIM.
10. **Given** a Hub Administrator, **When** they try to add to the approved source list any source other than the feeds mock and the portal mock (a real government address, for example), **Then** it is refused with a plain-English message saying that only the two simulated sources may be listed until a real source has a recorded approval and what to do next, the list is unchanged, and the refusal is logged as an audit record with who, when and what, so a test can find it. **Source**: NFR-INT-04 @ NFR; SIM Q7; FS-R2-19 @ FS; spec feedback 1, ruling 2.

### User Story 5 - Test every case from the synthetic data pack (Priority: P1)

A test author needs every case of this feature, and its expected result, to come from the synthetic data pack, so that tests compare against ground truth and no test data is written by hand.

**Source**: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01 to SYN-SEED-05, SYN-PRN-07 @ SYN v1.3; brief ("Test data for every requirement comes from the synthetic data pack ... never write test data by hand").

**Why this priority**: Without the expected suggestions per user, a list that shows too much or too little can still pass.

**Independent Test**: Rebuild the pack and seeds, count the cases of FR-022, and check that each has an answer-key record.

**Acceptance Scenarios**:

1. **Given** the pack, **When** it is checked, **Then** it holds at least one of each case in FR-022, generated by script from existing pack items, organisations and fixed templates, and a test fails if any case is missing. **Source**: SYN-PRN-07, SYN-PRN-10, SYN-CHK-18 @ SYN; brief.
2. **Given** each watch-related item, **When** its answer-key record is read, **Then** it was written before the item and names, for each seeded user who tests it, whether the user sees the item, the suggestions they see (issues and people, by identifier), and the outcome of each accept, reject, link, unlink and receipt action. **Source**: SYN-KEY-01, SYN-KEY-02, SYN-KEY-06 @ SYN.
3. **Given** the pack generator extended by this feature, **When** the seeds are inspected, **Then** the pack has a new minor version, every seed in `data/synthetic/seeds/` records it and was re-derived by script in the same change, the same configuration and seed rebuild the pack exactly, and every existing mock still starts from its re-derived seed, and the Local pack counts (10 organisations, 40 people, 150 interactions) still reconcile within 5%. **Source**: SYN-SEED-01, SYN-SEED-04, SYN-PRN-07, SYN 9.1, SYN-CHK-08 @ SYN; SIM-DAT-04 @ SIM.
4. **Given** the answer key, **When** the hub and the mocks are inspected, **Then** neither has loaded it. **Source**: SYN-KEY-04 @ SYN.
5. **Given** everything this feature adds to the pack, **When** it is read, **Then** it uses only invented people from the pack's screened cast, real organisation names under SYN section 3, no government, financial or health identifier, and carries the simulated-data marking. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10 @ SYN; SIM-DAT-01, SIM-DAT-02, SIM-DAT-09 @ SIM; FS-DM-07 @ FS.

### Edge Cases

- A watch item whose publishing organisation has no people in the register: listed with no suggestion; a person may still link it by hand. **Source**: Q2 rule.
- A person or issue added to the register after a watch item was stored: no re-check, so no suggestion is ever shown for it on that item; it is linked by hand (FR-008). This is intended. **Source**: spec feedback 1, ruling 3.
- Two users open the same watch item: each sees only the suggestions their own access allows, so the lists can differ. A suggestion one user rejects disappears for both. **Source**: spec feedback 1, ruling 1.
- Two users accept or reject the same suggestion at once: one decision takes effect and the other user sees the result in words (US2-11). **Proposal**.
- A receipt status read fails when a user opens the consultation: the last known status and its time stay, and the page says in words that the check failed (FR-010, US4-6). **Source**: NFR-UX-10.
- A watch read with no user present: receipts are not refreshed and CON-16 is not called (US3-7).
- An organisation that holds people but no Open issue: people are suggested, no issue is. Closed issues are never suggested. **Source**: F-022 FR-003 ("Only Open counts as open wherever another feature lists open issues").
- A person or issue is archived or moves out of the item's scope : it is no longer suggested and cannot be accepted. **Proposal**.
- An existing link to an issue that is later closed: the link stays, and the issue shows as Closed. **Proposal**.
- A consultation whose closing date is exactly the simulated now: shown as Closed. **Source**: F-037 edge case (not open).
- A consultation that has already closed when it is first read: F-037's open-consultations read does not return it. If it was first published as a policy item, it is listed as a policy item only. **Source**: F-037 FR-003.
- Text in a watch item that reads like an instruction: shown as plain text and never acted on. **Source**: A1 rule 6, A4 rule 5 (agent rules); no AI reads it in this feature.
- The same receipt identifier recorded twice on one consultation: kept once. **Proposal**.
- A receipt identifier of the wrong form, including a pasted name or other hub text: refused before any call, without repeating the text (FR-010, US3-6). **Source**: F-037 CON-16 contract.
- A watch read that starts while the previous one is still running: the second waits or is skipped; never two stores of one item. **Source**: NFR-INT-03 @ NFR.
- The consultation paper link: shown as a link to the paper's address at the source; the hub does not fetch or store the paper. **Source**: F-037 Proposal P-06 (paper read as its reference).

## Requirements

### Functional Requirements

#### Watch list

- **FR-001**: The hub MUST read, through CON-15, the policy items published since its last read position and the open consultations, from the sources on the approved source list only, on the interval set in a setting (Q5; **Proposal** once a day) and whenever a scenario-engine `tick` event asks for it. The read runs with no user present and its read and write set is exactly this. It reads CON-15, its own stored watch items (only to match items across reads, FR-002) and its own read position. It writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position. It MUST NOT read or write receipts, receipt identifiers, people, issues, links or any other hub record, and MUST NOT call CON-16. It MUST keep its read position and advance it only after a read has been stored in full. Acceptance: US1-1, US1-5, US2-9, US4-1. (src: FS-R2-19 @ FS v1.5; SIM 5.4 Policy items and Consultations rows, SIM 7.2 `tick` @ SIM v1.5; NFR-INT-03, NFR-INT-04, NFR-SEC-A11 @ NFR v1.5; F-037 FR-002, FR-003, FR-013 and Decision Q1; spec feedback 1, ruling 1)
- **FR-002**: Each policy item and consultation read MUST be stored once as a watch item, recognised across reads by its source item identifier. A consultation returned by both the policy-items read and the open-consultations read MUST be one watch item. A re-published item MUST update the one watch item (for example a changed closing date) and keep its links and remembered rejections. Acceptance: US1-3, US4-2, US4-4. (src: IT-72 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; F-037 FR-015, Assumption A-07)
- **FR-003**: The watch list MUST show, for each watch item the viewer may open: its kind (Policy item or Consultation) in words with an icon, title, publishing organisation and publication date; and for a consultation, its opening date, closing date and status, Open or Closed in words with an icon. A consultation MUST be Open while its closing date is after the simulated now, and Closed from then on; a closed consultation stays in the list with its links. The list MUST be filterable by kind, publishing organisation and Open or Closed, and sortable by closing date. Dates MUST be shown as "27 Nov 2026" in Canberra time. Acceptance: US1-1, US1-4, US1-6. (src: FS-R2-19, FS 9.5, FS 9.6 @ FS v1.5; SIM 5.4 Consultations row @ SIM v1.5; NFR-UX-04 @ NFR v1.5; Proposal for filters and the closed state)
- **FR-004**: A consultation's page MUST show its title, organisation, opening and closing dates, status, questions for response and a link to its consultation paper (a PDF, opened at its source address; the hub does not fetch or store the paper). Acceptance: US1-2. (src: SYN content type 12 ("Closing date; questions for response") @ SYN v1.3; F-037 FR-003 and Proposal P-06)
- **FR-005**: A watch item MUST carry, from the moment it is stored, the scope and sensitivity set for the approved source it came from (a setting per source). In the simulation every source is set to Network and General. Every list, page, count, filter value, link list and suggestion this feature adds MUST be worked out only over records the viewer may open, and MUST NOT return, name, count or link to any other record by any route, including a direct link. Every surface this feature adds MUST be added to the ring-fencing test pack and the canary sweep. Acceptance: US1-7, US2-7. (src: FS-ACC-01, FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-RF-01, NFR-SEC-D03 @ NFR v1.5; DC-01, DC-05 @ DC v2.4.0; F-037 Decision Q2; Q3 (assumed - pending review))

#### Link suggestions and links

- **FR-006**: When a user opens a watch item or the watch list, the hub MUST work out the link suggestions for that item on behalf of that user, with that user's own access, by the fixed rule of Q2 and not by AI: each external person in the register, in the item's scope, whose organisation is the item's publishing organisation or one of its units; and each Open issue, in the item's scope, linked to one of those people; in each case only a person or issue that user may open. No identity with no user present MAY read people or issues for this feature. A suggestion MUST NOT be stored as a raised event. What is stored: a suggestion a user accepts becomes a link (audited, with that user as who); a suggestion a user rejects is remembered for the item and MUST NOT be shown again to anyone (audited, with that user as who). Suggesting MUST NOT link anything or change any existing record. Suggestions are worked out when the item is opened and MUST NOT be re-checked later on the item's behalf: a person or issue added after the item was stored is linked by hand (FR-008); this is intended. Acceptance: US2-1, US2-3, US2-9, US2-10, US4-1, US4-2. (src: SIM 5.4 behaviour ("linked to issues and people by suggestion"), IT-52 @ SIM v1.5; NFR-INT-04, NFR-SEC-A11 @ NFR v1.5; FS-REG-07 @ FS v1.5; F-022 FR-003; Q2 (assumed - pending review); spec feedback 1, rulings 1 and 3)
- **FR-007**: A suggestion MUST be shown only to a user who may open both the watch item and the suggested issue or person, in the item's scope, and MUST NOT be shown if a user has rejected it. Users allowed by Q4 MUST be able to accept or reject it; others see it without those actions. Accepting MUST make the link; a person link MUST carry exactly one role on the Stakeholder side, chosen by the user, and MUST be refused without one. Rejecting MUST make no link, and a rejected suggestion MUST NOT be shown again to anyone (**Proposal** for the approver to confirm, P-01: the rejection hides the pair of watch item and issue or person from every user). When two users decide the same suggestion at once, exactly one decision MUST take effect and the other user MUST be told in words that it was already decided and what the result was. A suggestion whose issue or person is archived, closed or no longer in the item's scope MUST stop being shown and MUST NOT be accepted. Acceptance: US2-2, US2-3, US2-7, US2-8, US2-11. (src: FS-DM-01, FS-DM-04, FS-ACC-01 to FS-ACC-04, FS 2.2 @ FS v1.5; NFR-INT-04 @ NFR v1.5; F-022 FR-002; Q4 (assumed - pending review))
- **FR-008**: Users allowed by Q4 MUST be able to link a watch item by hand to an issue or an external person that they may open and that is in the item's scope, and to remove a link. For an issue link they MUST also be allowed to update the issue. A link to a record they may not open, or in another scope, MUST be refused with a plain-English message that reveals nothing about that record. A watch item MUST NOT be deleted by any role or service identity. Acceptance: US2-4, US2-6. (src: FS-POS-02, FS-DM-01, BRU-10 @ FS v1.5; F-022 FR-002, FR-007; Q3, Q4 (assumed - pending review))
- **FR-009**: An issue's page and a person's page MUST list the watch items linked to them that the viewer may open, each with its kind, title and, for a consultation, its closing date and Open or Closed. A watch item's page MUST list its linked issues and people that the viewer may open. Acceptance: US2-5. (src: FS-R2-19, FS-POS-02, FS-REG-09 @ FS v1.5)

#### Submission receipt (CON-16)

- **FR-010**: Users allowed by Q4 MUST be able to record, on a watched consultation, the receipt identifier the portal gave for a submission lodged by hand. The hub MUST then read the receipt through CON-16 on behalf of the user who opens the watched consultation (or the watch list row that shows it), with that user's own access, and show the receipt identifier, lodgement date and time, and status (Received, Under review or Closed, in words), with the time it was last checked, refreshing it each time a user opens it. The receipt status MUST NOT be read by the no-user watch read, and nothing is sent to the portal when no user is present. If the read fails, the last known status and its time MUST stay shown and the page MUST say in words that the check failed and what to do next. The receipt status MUST be labelled apart from a consultation's own status (for example "Submission: Closed"). The identifier MUST be `RCPT-` followed by exactly 8 capital letters or digits (13 characters), the form of F-037's CON-16 contract; anything else, including a pasted name or other hub text, MUST be refused before any call, with a message that does not repeat the text, and nothing sent or stored. A receipt the portal does not hold MUST be refused with a plain-English message and nothing stored; a receipt for another consultation MUST be refused with a message naming that consultation; the same receipt recorded twice MUST be kept once. Recording a receipt adds no due date, owner or tracking. Acceptance: US3-1 to US3-4, US3-6, US3-7, US4-6. (src: SIM 5.5 Consultation and submissions portal row, SIM-CON-04 @ SIM v1.5; CON-16, SYS-023 @ Catalogue v2.7.0; F-037 FR-005, Proposal P-07, CON-16 contract pattern; NFR-INT-08 @ NFR v1.5; spec feedback 1, ruling 4; NFR-UX-10 @ NFR v1.5; brief; Q1 (assumed - pending review); NFR-SEC-A11 @ NFR v1.5; spec feedback 2, ruling 1)
- **FR-011**: No screen, action, job or service identity of this feature MUST lodge, change or withdraw a submission, or write anything, at a portal or other public source. Acceptance: US3-5. (src: SIM 5.5 (`POST /gov/submissions` "never called by the hub"), IT-127 @ SIM v1.5; NFR-INT-13 @ NFR v1.5; brief ("Read only"; "Out of scope: Submitting anything to a portal"); F-037 FR-006, FR-007)

#### Failure handling, approved sources and modes

- **FR-012**: The five fault modes of each mock are: down; slow (10-second delay); throttled (HTTP 429 with a retry time); bad data; duplicate. When a read fails (throttled, timed out, unavailable), the hub MUST store nothing from that read, keep its read position, show on the watch list in words when the sources were last read successfully and that the latest read failed, and on the next successful read list every missed item once, with each suggestion showing once when a viewer opens it. A malformed item MUST be left out while the good items are stored, and the failure MUST be reported to UST support. When a receipt cannot be read for a user who opens the consultation, the last known status MUST stay shown with the time it was last checked, and the page MUST say in words that the check failed. Acceptance: US4-1 to US4-3, US4-6. (src: NFR-INT-03, NFR-AVL-11, NFR-UX-10 @ NFR v1.5; IT-71, IT-72, IT-73, SIM-MCK-05, SIM-CON-05 @ SIM v1.5; F-037 FR-012, FR-013, FR-016, FR-017)
- **FR-013**: The watch MUST read only from sources on the approved source list setting; any other source MUST be refused before a call and the refusal logged. Until a recorded approval exists for a real source, only the feeds mock and the portal mock (both from F-037) MAY be on the list: when a Hub Administrator tries to add any other source, it MUST be refused with a plain-English message and logged with who and when, and the list MUST stay unchanged. "Approval of real sources" is OI-F045-SRC, owned by the client (SIM Q7). Each connector's mode MUST stay simulated in every simulation environment; the live setting MUST be refused. Acceptance: US4-5, US4-7, US4-10. (src: FS-R2-19 @ FS v1.5; NFR-INT-02, NFR-INT-04, NFR-INT-05 @ NFR v1.5; SIM-MCK-08, IT-42, SIM Q7 @ SIM v1.5; F-037 FR-008, FR-014; brief ("Out of scope: Live use"); spec feedback 1, ruling 2)
- **FR-014**: Every watch item stored, suggestion accepted or rejected, link made or removed, receipt recorded, receipt status stored and approved-source refusal (FR-013, US4-5) MUST be audited with who, when and what changed. These are audit records that a test can find: the refusal log of FR-013, the accepted-link and rejected-suggestion records of FR-006 and the receipt record. Who is the service identity for a watch item stored by the watch read, and the user who acted for an accepted or rejected suggestion, a link or a recorded receipt, and the user who opened the consultation for a receipt status stored by a refresh. A suggestion shown is not an event and is not stored or audited. A save the hub receives more than once MUST take effect once. Acceptance: US2-2, US2-3, US2-6, US2-11, US3-1, US4-5, US4-10. (src: FS-ACC-08 @ FS v1.5; NFR-DAT-01 @ NFR v1.5; SIM-MCK-05 ("duplicate") @ SIM v1.5)
- **FR-015**: Every message this feature shows MUST say what happened and what to do next, in plain English, and MUST NOT show the word "scope". Status, kind and suggestion state MUST be shown with an icon and a word, never by colour alone. Watch item text MUST be shown as plain text and never acted on. Acceptance: US1-1, US3-2, US4-1. (src: FS 9.5, FS 9.6 @ FS v1.5; NFR-UX-04, NFR-UX-09, NFR-UX-10 @ NFR v1.5)
- **FR-016**: Every screen and route this feature adds MUST be served by the project's one start command in simulated mode, against the feeds mock and the portal mock, with no tenant, and reached by at least one test through it; every route that returns records MUST also be run by the access probe. Acceptance: US1-7, US2-7. (src: NFR-INT-07, NFR-INT-09 @ NFR v1.5; SIM-MCK-14, SIM-MCK-16, IT-109 @ SIM v1.5)
- **FR-017**: In simulated mode, showcase step 14 MUST be playable by the scenario engine and by hand: a `policy.publish` step opens a consultation with a closing date; the next watch read lists it as Open; the suggestion to link it to an issue is shown and accepted; and a receipt for a submission lodged by hand is recorded and its status shown. Acceptance: US1-5, US2-1, US2-2, US3-1. (src: SIM §8 step 14 ("Policy watch links it to an issue; a submission is tracked"), SIM 7.2 @ SIM v1.5; SYN 12.1 row 14 @ SYN v1.3; Q1 (assumed - pending review) for the receipt part)

#### Test data

- **FR-018**: The answer key MUST record, before each item is generated, for every watch-related case of FR-022 and each seeded user who tests it: whether the user sees the watch item; the suggestions worked out for them (issues and people, by identifier) and those they must not see, whether a rejection already made hides a suggestion from them, and what the watch read's own identity may and may not read or write (the exact set of FR-001, including that it never calls CON-16); the outcome of each accept, reject, hand link, unlink and receipt action; what the issue page and person page show; and the backends the item is seeded into (SYS-013, SYS-023, SYS-006) with the expected result of each test that uses it. The answer key MUST NOT be loaded into the hub or a mock. Acceptance: US5-2, US5-4. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3)
- **FR-019**: Every seed this feature changes MUST be built by script from the pack, carry each item's scope, sensitivity, responsible person and who may see it, keep dates as offsets from T re-based when the mocks start, record the pack version, and hold no item that is not in the pack except the fault fixtures. Acceptance: US5-3. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01 @ SYN v1.3)
- **FR-020**: Everything this feature adds to the pack MUST be synthetic, marked as simulated data, use only people from the pack's screened cast and real organisation names under SYN section 3, carry no government, financial or health identifier, and be built from existing pack items, organisations and fixed templates with no AI-written content. The pack MUST get a new minor version, and every seed MUST be re-derived from it in the same change. Two builds from the same configuration and seed MUST be identical. Items that earlier features' tests rely on MUST NOT be removed. Acceptance: US5-3, US5-5. (src: SYN-PRN-07, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-SEED-04 @ SYN v1.3; SIM-DAT-01, SIM-DAT-02, SIM-DAT-04, SIM-DAT-09 @ SIM v1.5; FS-DM-07 @ FS v1.5; NFR-SEC-D07 @ NFR v1.5; WVR-002; BASELINE-MANIFEST decision 4; F-037 Decision Q5)
- **FR-021**: The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5% after this feature's additions. Acceptance: US5-3. (src: SYN 9.1, SYN-CHK-08 @ SYN v1.3)
- **FR-022**: The pack generator MUST be extended, where the pack lacks them, so the Local pack covers at least one of each case below, generated by script, never by hand. Cases marked "(test)" are made by the test through the hub from inputs the generator produces:
  - a policy item and a consultation whose publishing organisation, or one of its units, has external people in the register, with at least one Open issue linked to one of those people (expected: person and issue suggestions);
  - the B4 consultation (open from T−8 months to T+21 days) with at least one suggested Open issue from storyline B, so that showcase step 14 links it to an issue;
  - the `policy.publish` sample consultation of F-037 (opening during the run), with its expected suggestions;
  - a watch item whose organisation has no people in the register (expected: no suggestion);
  - an organisation with people linked only to Closed issues (expected: people suggested, no issue);
  - a suggested issue at a sensitivity level above one seeded Network user's clearance (expected: hidden from that user, shown to a cleared user);
  - an issue and a person in the Retail-facing scope linked to the same organisation (expected: never suggested to a Network watch item, and a hand link refused);
  - a seeded Retail-facing user and a seeded user with no hub role (expected: no watch item visible);
  - a seeded S&E Lead and a seeded Data Steward (allowed to act) and a seeded Executive (read only) (Q4);
  - a suggestion rejected by one seeded user, then the same item opened by another allowed user and after a later watch read (test; expected: not shown again to anyone);
  - a person and an Open issue added to the register after a watch item was stored, with the item's organisation as their organisation (test; expected: no suggestion on that item, linkable by hand);
  - receipt identifiers of the wrong form: a pasted name from the pack's cast, a title, an empty entry, `RCPT-` with 7 and with 9 characters, and one with a lower-case letter (test; expected: each refused before any call to the portal mock);
  - a Hub Administrator adding a source other than the two mocks (test; expected: refused, list unchanged, logged);
  - a consultation that closes during the run (expected: Open, then Closed with links kept);
  - a submission lodged by hand at the portal mock against the B4 consultation, its receipt identifier, a receipt identifier the portal does not hold, and a receipt for another consultation (test);
  - a submission whose status changes between two openings of the consultation (test; expected: the new status and its time shown to the user who opens it; unchanged after a watch read with no user present, and no CON-16 call in the portal mock's request log for that read);
  - two seeded users who may act, deciding the same suggestion at once (test; expected: one decision takes effect, the other user is told it was already decided);
  - the portal mock in each fault mode while a user opens a consultation with a recorded receipt (test; expected: last known status and its time kept, a failure message in words);
  - the feeds mock's fault fixtures (one duplicate, one malformed) and each fault mode run (expected: one watch item, no duplicate suggestion, missed items caught up).

  A test MUST compare the produced cases with this list and fail if any is missing. Acceptance: US5-1. (src: SYN-PRN-10, SYN-CHK-18, SYN-CHK-19, SYN 6.2 beat B4, SYN 12.1 row 14, SYN 9.6 fault fixtures @ SYN v1.3; SIM §8 step 14 @ SIM v1.5; brief)

### Non-Functional Requirements

- **NFR-001**: The build and test runs of this feature MUST be in simulated mode. No connector is set to live, nothing signs in to a client tenant or a real public source or portal, and nothing is deployed. Acceptance: US4-7. (src: NFR-INT-02, NFR-INT-05, NFR-INT-07 @ NFR v1.5; SIM-ENV-04, SIM-ENV-05 @ SIM v1.5; brief ("Out of scope: Live use"))
- **NFR-002**: Results against the feeds mock and the portal mock MUST be treated as early warning only. The format, limits and processing location of real public sources are unproven until a source is approved (SIM §13, SIM Q7). Acceptance: US4-9. (src: NFR-INT-11 @ NFR v1.5; SIM §13 row "Real public sources", SIM-PRN-09 @ SIM v1.5)
- **NFR-003**: Watch items, links, suggestions and receipts MUST be stored only where the hub's records are stored, in Australia; nothing this feature adds sends hub data to a public source or portal other than the `public` values F-037 allows (organisation, point in time, status filter, receipt identifier). Acceptance: US4-8. (src: NFR-ARC-02, NFR-INT-08 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; F-037 FR-010, Decision Q3)

### Key Entities

- **Watch item**: A policy item or consultation read from an approved public source and held in the hub: kind, source item identifier, title, publishing organisation, publication date, link; for a consultation also opening date, closing date, questions for response, paper reference and Open or Closed. Carries one scope and one sensitivity (FR-005). **Source**: SIM 5.4; SYN content type 12; F-037 data. **Assumption**: the term "watch item" is new here (P-02).
- **Link suggestion**: A proposal, worked out for the viewing user by the fixed rule of Q2 when they open a watch item, to link it to one issue or one person. It is not stored. Only its outcome is: an accepted one becomes a watch link; a rejected one is remembered for the item and the issue or person, with who rejected it. **Source**: SIM 5.4 ("by suggestion"); NFR-INT-04; NFR-SEC-A11; spec feedback 1, ruling 1.
- **Watch link**: A link between a watch item and an issue, or between a watch item and a person carrying exactly one role. **Source**: FS-DM-01, FS-POS-02.
- **Submission receipt (as shown)**: A receipt identifier recorded on a consultation, with the lodgement date and time and the status read from the portal, and when it was last checked (read for a user who opened the consultation, never by the no-user watch read). **Source**: SIM 5.5; F-037 FR-005; spec feedback 2, ruling 1.
- **Approved source list** and **watch settings**: the sources the watch may read, each with its scope and sensitivity, and the read interval. **Source**: NFR-INT-04; Q3, Q5.
- **Read position**: Where the watch read continues from; advanced only after a full store. **Source**: F-037 FR-013.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every seeded user in the answer key, the watch items and suggestions they see match the answer key with 0 missing and 0 extra. (src: IT-52; SYN-KEY-06)
- **SC-002**: After a watch read, 0 existing issues, people, positions or other hub records have changed; 0 links exist that no person accepted or made; the request log of the portal mock shows 0 CON-16 calls while no user was present; the store log shows 0 reads of a person, issue, link or receipt by the watch read's service identity. (src: NFR-INT-04; NFR-SEC-A11; SIM 5.4)
- **SC-003**: Across each fault mode of the feeds mock and recovery, 0 items are missed and 0 watch items are duplicated, and no viewer sees a suggestion twice. (src: IT-71, IT-72, IT-73; NFR-INT-03)
- **SC-004**: In the ring-fencing test pack and canary sweep, 0 watch items, suggestions or links are shown to a user who may not open them, on every surface this feature adds. (src: NFR-RF-01; DC-05)
- **SC-005**: In a full simulated run, the portal mock's request log holds 0 lodgings or other writes from the hub. (src: IT-127; NFR-INT-13)
- **SC-006**: Showcase step 14 plays end to end in simulated mode with every step passing: consultation opens, is listed, is linked to an issue by accepted suggestion, and a recorded receipt shows its status. (src: SIM §8 step 14)
- **SC-007**: 100% of FR-022's cases exist in the pack with an answer-key record; two builds from the same configuration are identical; the Local pack counts reconcile within 5%. (src: SYN-PRN-07, SYN-CHK-08, SYN-KEY-01)
- **SC-008**: An S&E Lead can find a newly opened consultation and link it to a suggested issue in under 2 minutes in a usability walk-through on the showcase data. **Proposal** (owner: product owner); no baseline number exists.

## Assumptions

- **A-01 — Built on F-037, F-022, F-014 and F-012**: CON-15, CON-16, the feeds mock and the portal mock come from F-037; issues and issue links from F-022; people, organisations and units from F-014; scheduled jobs from F-012; the scenario engine from F-043. This feature builds no second connector, mock or job service. **Observed**: `connectors/public-sources/` and `mocks/sys-013-public-feeds/`, `mocks/sys-023-consultation-portal/` exist on this branch; `features.yml` F-045 `depends_on: [F-022, F-037]`.
- **A-02 — Placeholder scopes**: Network and Retail-facing are the simulation's placeholder scopes until the client supplies its rules. **Source**: SIM section 10.2 row "Scopes and restricted fields".
- **A-03 — Only Open issues are suggested**: F-022 FR-003 defines Open for "wherever another feature lists open issues"; Closed issues are not suggested. **Source**: F-022 FR-003.
- **A-04 — No new AI source**: watch items are not added as a source for the assistant (F-028) in this feature; adding them later is a change with its own AI review. **Assumption**.
- **A-05 — No notification**: no notification is sent when an item or suggestion appears; the notification list in FS section 6.17 has no such event. **Source**: FS-NOT-01 to FS-NOT-06 @ FS v1.5.

## Scope coverage (governed-sdd)

Every baseline ID the brief names, or that the listing, linking and receipt behaviour traces to, is listed. Each is covered (with requirement and acceptance scenario) or out of scope (with reason and the feature that carries it).

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario | Reason, or feature that carries it |
|---|---|---|---|---|
| FS-R2-19 | FS v1.5 §7 | Covered | FR-001 to FR-009, FR-013; US1, US2, US4-5 | - |
| CON-16 / SYS-023 | SIM v1.5 §3.2; Catalogue v2.7.0 | Covered in part | FR-010, FR-011; US3-1 to US3-7, US4-6 | Reading consultations through CON-16 (SYS-023 `purpose`, SIM §3.2) is not done: by F-037 Decision Q1 they are read through CON-15. The conflict is OI-02, open with its owners |
| CON-15 / SYS-013 | SIM v1.5 §3.2; Catalogue v2.7.0 | Covered (used) | FR-001, FR-002, FR-012, FR-013; US1-1, US4-1 | Built in F-037; used here for policy items and consultations |
| SIM 5.4 Policy items row | SIM v1.5 | Covered | FR-001 to FR-003; US1-1 | - |
| SIM 5.4 Consultations row | SIM v1.5 | Covered for FS-R2-19 | FR-001, FR-003, FR-004; US1-1, US1-2, US1-4 | The FS-R2-05 use (submissions tracker) is out of scope (OI-01) |
| SIM 5.4 behaviour ("linked to issues and people by suggestion") | SIM v1.5 | Covered | FR-006 to FR-009; US2-1 to US2-10 | - |
| SIM 5.4 Staff directory row; directory behaviour and its two fault modes | SIM v1.5 | Out of scope | - | Contact updates, FS-R2-14: F-044 |
| SIM 5.5 Consultation and submissions portal row | SIM v1.5 | Covered | FR-010, FR-011; US3-1 to US3-7 | - |
| SIM 7.2 `policy.publish`, `tick` | SIM v1.5 | Covered | FR-001, FR-017; US1-5 | - |
| SIM §8 step 14 | SIM v1.5 | Covered | FR-017; US1-5, US2-1, US2-2, US3-1 | "A submission is tracked" is shown as the receipt and status only (Q1); due date, owner and tracking are FS-R2-05 (OI-01) |
| IT-52 | SIM v1.5 | Covered | FR-006, FR-007; US2-1, US2-2 | - |
| IT-53 | SIM v1.5 | Covered in part | FR-010; US3-1 | "Receipt stored": covered. "Submission tracked with due date": FS-R2-05, no carrier (OI-01) |
| IT-71, IT-72, IT-73 (end to end) | SIM v1.5 | Covered | FR-002, FR-012; US4-1 to US4-3 | Connector part: F-037 |
| IT-127 | SIM v1.5 | Covered for this feature's surfaces | FR-011; US3-5 | Whole-landscape run: F-036 |
| IT-42 | SIM v1.5 | Covered | FR-013; US4-7 | - |
| IT-48, SIM-MCK-10 | SIM v1.5 | Covered for this feature's reads | NFR-003; US4-8 | Connector filter test: F-037 |
| IT-109 | SIM v1.5 | Covered for this feature's routes | FR-016; US1-7 | - |
| SIM-CON-04 | SIM v1.5 | Covered | FR-010; US3-2 | - |
| SIM-CON-05, SIM-MCK-05, SIM-CON-08 | SIM v1.5 | Covered at the hub | FR-012; US4-1, US4-6 | Connector proof: F-037 |
| SIM-MCK-08 | SIM v1.5 | Covered | FR-013; US4-7 | - |
| SIM-MCK-14, SIM-MCK-16 | SIM v1.5 | Covered | FR-016; US1-7 | - |
| SIM-DAT-01, 02, 04, 09 | SIM v1.5 | Covered | FR-020; US5-3, US5-5 | - |
| SIM-ENV-04, SIM-ENV-05 | SIM v1.5 | Covered | NFR-001; US4-7 | - |
| SIM-PRN-09; SIM §13 row "Real public sources" | SIM v1.5 | Covered | NFR-002; US4-9 | Proof when sources are approved (SIM Q7, the client) |
| SYN 6.2 beat B4 | SYN v1.3 | Covered for policy watch | FR-022; US1-2 | "Submission tracking (R2)": OI-01 |
| SYN 12.1 row 14 | SYN v1.3 | Covered | FR-022; US1-2 | - |
| SYN content type 12 | SYN v1.3 | Covered | FR-004; US1-2 | Seeded by F-037 |
| SYN content type 13 | SYN v1.3 | Covered in part | FR-010, FR-022; US3-1 | Final-form receipt only; drafts and review comments: OI-05 (F-037) |
| SYN-KEY-01, 02, 04, 06 | SYN v1.3 | Covered | FR-018; US5-2, US5-4 | - |
| SYN-SEED-01 to 05 | SYN v1.3 | Covered | FR-019; US5-3 | - |
| SYN-SEED-06 | SYN v1.3 | Out of scope | - | The assistant mock's seed: F-019 |
| SYN-PRN-07, SYN-PRN-10 | SYN v1.3 | Covered | FR-020, FR-022; US5-1, US5-3 | - |
| SYN-SAF-01, 02, 06, 09, 10 | SYN v1.3 | Covered | FR-020; US5-5 | Screening against a real list: BASELINE-MANIFEST decision 5 (F-036) |
| SYN-TIM-01 | SYN v1.3 | Covered | FR-019; US5-3 | - |
| SYN-CHK-08, 18, 19 | SYN v1.3 | Covered | FR-021, FR-022; US5-1, US5-3 | - |
| SYN 9.1 (Local pack counts) | SYN v1.3 | Covered | FR-021; US5-3 | - |
| SYN 9.6 fault fixtures | SYN v1.3 | Covered | FR-022; US4-2, US4-3 | - |
| FS-ACC-01 to FS-ACC-04 | FS v1.5 | Covered | FR-005, FR-007, FR-008; US1-7, US2-7, US2-8 | - |
| FS-ACC-08 | FS v1.5 | Covered | FR-014; US2-2, US2-3, US2-6 | - |
| FS-DM-01, FS-DM-04 | FS v1.5 | Covered | FR-007, FR-008; US2-2 | - |
| FS-DM-07 | FS v1.5 | Covered | FR-020; US5-5 | - |
| FS-POS-02 | FS v1.5 | Covered | FR-008, FR-009; US2-5 | - |
| FS-REG-07, FS-REG-09 | FS v1.5 | Covered | FR-006, FR-009; US2-1, US2-5 | - |
| FS 2.2 (security roles) | FS v1.5 | Covered | FR-007, FR-008; US2-8 | Q4 (assumed - pending review) |
| FS 9.5, FS 9.6 | FS v1.5 | Covered | FR-003, FR-015; US1-1 | - |
| BRU-10 | FS v1.5 | Covered | FR-008; US2-6 | - |
| FS-R2-05 | FS v1.5 | Out of scope | FR-010 shows a receipt only | Submissions tracker not brought into the pilot build (BASELINE-MANIFEST decision 2); no feature carries it (OI-01) |
| FS-R3-03 | FS v1.5 | Out of scope | - | Policy-to-people links with positions, ACT and national policy: Release 3 |
| FS-AIG-01 to 04 | FS v1.5 | Not applicable | - | No AI behaviour in this feature (Q2) |
| NFR-INT-02 | NFR v1.5 | Out of scope | NFR-001; FR-013 | Approval before live: Enterprise Architecture, Cyber Security, Information Management |
| NFR-INT-03 | NFR v1.5 | Covered | FR-001, FR-002, FR-012; US4-1, US4-2 | - |
| NFR-INT-04 | NFR v1.5 | Covered | FR-001, FR-006, FR-013; US2-9, US4-5, US4-10 | Approving the real list: the client (SIM Q7; OI-F045-SRC) |
| NFR-SEC-A11 | NFR v1.5 | Covered in part | FR-001, FR-006, FR-010, FR-014; US2-1, US2-9, US2-10, US3-7 | Listing the watch read, with its exact read and write set (reads CON-15, its own watch items and read position; writes watch items and read position only), as a third no-user service use of SYS-006: Catalogue owner and security lead (OI-F045-SVC), before the plan gate |
| NFR-INT-05 | NFR v1.5 | Covered | FR-013; US4-7 | - |
| NFR-INT-07, NFR-INT-09 | NFR v1.5 | Covered for this feature | FR-016, NFR-001; US1-7, US4-7 | - |
| NFR-INT-08 | NFR v1.5 | Covered | NFR-003; US4-8 | Connector filter proved in F-037 |
| NFR-INT-11 | NFR v1.5 | Covered | NFR-002; US4-9 | - |
| NFR-INT-13 | NFR v1.5 | Covered | FR-011; US3-5 | - |
| NFR-AVL-11 | NFR v1.5 | Covered | FR-012; US4-3 | Support alert route: F-012 |
| NFR-RF-01 | NFR v1.5 | Covered | FR-005; US1-7, US2-7 | - |
| NFR-SEC-D03 | NFR v1.5 | Covered | FR-005; US1-7 | - |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-020; US5-5 | - |
| NFR-DAT-01 | NFR v1.5 | Covered | FR-014; US2-2 | - |
| NFR-UX-04, NFR-UX-09, NFR-UX-10 | NFR v1.5 | Covered | FR-003, FR-015; US1-1, US3-2 | - |
| NFR-ARC-02 | NFR v1.5 | Covered | NFR-003; US4-8 | - |
| NFR-PRV-02 | NFR v1.5 | Covered | FR-006; US2-1 (a person is suggested only by their organisation, a work detail already held) | No new field about a person |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| SRIH S&E Lead, SRIH Data Steward | See the watch list; accept or reject suggestions; link and unlink; record a receipt (Q4) | The watch item's scope (Network in the simulation) and clearance for General; for an issue or person, that record's scope and clearance |
| SRIH Engager, Relationship Owner, Executive, Approver | See the watch list and the links they may open; no actions (Q4) | The watch item's scope and clearance |
| SRIH Hub Administrator | Sets the approved source list, each source's scope and sensitivity, and the read interval. Until a real source has a recorded approval, may list only the feeds mock and the portal mock; any other source is refused with a plain message and logged (FR-013) | Config only (FS 2.2) |
| Watch read (service identity, no user present) | Reads CON-15 on a schedule or on `tick`. **Least permission** (FR-001): it reads CON-15, its own stored watch items (only to match items across reads) and its own read position; it writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position. It does not read or write receipts, receipt identifiers, people, issues, links or any other hub record, does not call CON-16, and works out no suggestion | Create and update watch items in the source's scope and its read position; read its own watch items and read position; no read or write of any other hub record |
| Viewing user (receipt status) | Opening a watched consultation, or the watch list row that shows it, makes the hub read the recorded receipt's status through CON-16 on that user's behalf and show it with the time last checked (FR-010) | The user's own access to the consultation; nothing more |
| Viewing user (suggestions) | Suggestions are worked out for the user, with the user's own access, when they open a watch item or the watch list (FR-006) | The user's own scope and clearance; nothing more |
| Retail-facing user, user with no role, access probe | Refused; see nothing | None |
| Scenario engine (F-043) | Plays `policy.publish` and `tick` | Mock control only |
| Seeded hub user lodging by hand | Lodges a pack submission at the portal mock outside the hub | Not a hub action |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Watch item: title, organisation, dates, link, questions, paper reference | `public` (DC: "published policy title") | New | No |
| Watch item scope and sensitivity | `general` | New | No |
| Link suggestion outcome: a rejection remembered for the item (target, who decided, when); an accepted one is the watch link below. A suggestion shown is not stored | `general` | New | No; it names a person record already held |
| Watch link to a person, with role | `general` | New | Yes: links a person already in the register; no new field about the person |
| Watch link to an issue | `general` | New | No |
| Submission receipt identifier, lodgement time, status | `general` (the identifier is not published). The catalogue lists SYS-023 `data_classes` as `["public"]` only; the `general` class of the receipt status (F-037 Q3) is a point for the Catalogue owner next to OI-04, and no new decision is made here | New in the hub | No |
| Approved source list, source scope and sensitivity, read interval | `general` (settings) | New | No |
| Answer-key entries | Test data, never loaded | Extended | No |

The glossary (`governance/harness/glossary.yaml` v2.2.0) holds placeholders only for Stakeholder and Interaction. "Watch item", "link suggestion" and "watch link" are proposed for the glossary owner (P-02). Every new field is classified here for DC-02 approval at the plan.

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-013 Public directory and policy feeds (feeds mock in simulation) | CON-15 | Read: hub reads from source | Sent: point in time, status filter. Read: policy items, open consultations | Sent `public`; read `public` | R2, after NFR-INT-02 approval; not in this feature |
| SYS-023 Consultation and submissions portal (portal mock in simulation) | CON-16 | Read: hub reads from source, only on behalf of a user who opens the watched consultation or its watch list row, with that user's own access; never with no user present | Sent: receipt identifier. Read: receipt, lodgement time, status, consultation answered | Sent `public` (F-037 Q3, OI-04); read `public`, `general` | R2, after NFR-INT-02 approval; not in this feature |
| SYS-006 Records (records mock in simulation) | CON-08 | Read and write: the hub's own store | With a user present: issues and people that user may open, read to work out that user's suggestions; the links, remembered rejections and receipts that user makes. With no user present: reads its own stored watch items and its own read position; writes watch items and its read position only; no receipt, receipt identifier, person, issue, link or other hub record is read or written | `public`, `general`, `general-personal` (people already held, read for the viewing user only) | Existing (F-005). The no-user use is **not yet listed**: SYS-006 `acts_as` lists two uses and this is a third (NFR-SEC-A11); open item **OI-F045-SVC** |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-03 | No item lost or doubled; failures reported |
| NFR-INT-04 | Approved list (two mocks only until a real source is approved), read only, suggestions only |
| NFR-SEC-A11 | No identity with no user present reads people, issues, links or receipts, or calls CON-16; the no-user watch read reads CON-15, its own watch items and read position, and writes watch items and read position only, as a listed service use (OI-F045-SVC) |
| NFR-INT-05 | Live refused in simulation |
| NFR-INT-08 | Only `public` values sent to public sources |
| NFR-INT-11 | Mock results are early warning only |
| NFR-INT-13 | The hub never lodges at a portal |
| NFR-AVL-11 | Malformed items left out and reported to UST support |
| NFR-RF-01 | Watch list, suggestions and links on every surface follow ring-fencing |
| NFR-SEC-D03, NFR-SEC-D07 | Classified records; synthetic test data only |
| NFR-DAT-01 | Links, suggestions and receipts audited |
| NFR-UX-04, NFR-UX-09, NFR-UX-10 | Plain words, no colour-only signals, helpful errors |
| NFR-ARC-02 | Stored in Australia |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Watch list, watch item page, suggestions, and new lists on the issue and person pages. Ring-fencing and residency assessment (D14) before G3; every surface goes into the ring-fencing test pack and canary sweep (FR-005, FR-016) |
| Scores, ranks, profiles or records opinion about a person | No | No score, rank, opinion or new field about a person. The Q2 rule proposes linking a person because of their organisation; it ranks no one and decides nothing, and a person accepts or rejects it. Whether a rule-made suggestion about people counts under `REG-004` / DC-09 is for the compliance owner (listed below). **P-03** (named item for the plan gate): the privacy-impact run (the `privacy-impact` skill) is done at the plan gate, before G3 passes |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | CON-15 (SYS-013) and CON-16 (SYS-023): their connector specifications (D11) and mocks exist from F-037 (`connectors/public-sources/SPEC.md`, **Observed**); this feature adds no operation to either. CON-08 (SYS-006) for the hub's own records |
| Needs live use of a system the catalogue marks `not_approved` | No | Live use is out of scope. SYS-013 and SYS-023 are `status: "baseline"`; live needs NFR-INT-02 approval and the client's approved source list (SIM Q7) |
| The web app would call a service directly, not through the backend-for-frontend | No | Screens use the backend-for-frontend; reads are made by the watch job |
| Sends anything to a person or system outside the organisation | No | Only F-037's `public` query values and the portal's own receipt identifier, sent back to the portal that issued it. Nothing is lodged (FR-011) |
| Adds an AI behaviour, source or agent | No | Suggestions come from a fixed rule (Q2), not AI. Pack additions are built by script from pack items and fixed templates, with no AI-written content (FR-020; WVR-002 not extended). Watch items are not added as an assistant source (A-04). E09 is not triggered. If the person picks Q2 option B (AI suggestions), this flag becomes Yes and NFR-AI-11, NFR-AI-12 and E09 apply before G3 |
| Adds a licence, service or usage charge | No | Mocks run locally on synthetic data; no paid source. Cost model (D13) at plan states zero with its reason |
| Touches a regulatory obligation | Yes | Candidates for the compliance owner: `REG-001` (scope and sensitivity on every watch item, suggestion and link), `REG-002` (stored in Australia), `REG-003` (links between people and public items), `REG-004` (rule-made link suggestions about people: to confirm, not settled here), `REG-009` (no customer or health data), `REG-010` (no route to OT or market systems). Whether each applies is the compliance owner's call |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| Q1 | Assumption (assumed - pending review; stands, spec feedback 1 ruling 5) | CON-16 is used only to read the receipt and status of a submission lodged by hand, recorded on a watched consultation; no tracker | Product owner | G2 |
| Q2 | Assumption (assumed - pending review; stands, spec feedback 1 ruling 5) | Suggestions by a fixed organisation rule, worked out for the viewer; no AI | Product owner; compliance owner (REG-004) | G2 |
| Q3 | Assumption (assumed - pending review; stands, spec feedback 1 ruling 5) | Watch item scope and sensitivity from a per-source setting (Network, General in simulation); links only within the item's scope | Product owner; compliance owner | G2 |
| Q4 | Assumption (assumed - pending review; stands, spec feedback 1 ruling 5) | S&E Lead and Data Steward act; others read only | Product owner | G2 |
| Q5 | Assumption (assumed - pending review; stands, spec feedback 1 ruling 5); Proposal for the value | Read interval is a setting, once a day by default; `tick` runs it now | Product owner | G2 |
| A-01 to A-05 | Assumption | Built on F-037, F-022, F-014, F-012, F-043; placeholder scopes; only Open issues suggested; no new AI source; no notification | Tech lead | G3 |
| P-01 | Proposal | The edge-case behaviours and US scenarios marked **Proposal** (closed items stay; the effect of a rejection across both items of a pair: final, and it hides the suggestion from everyone, for the approver to confirm (US2-3, FR-007); unlink allowed; receipt for another consultation refused; receipt status refreshed each time a user opens it; two users deciding one suggestion at once (US2-11); SC-008 2-minute walk-through) | Product owner | G2 |
| P-02 | Proposal | Add "watch item", "link suggestion" and "watch link" to the glossary | Glossary owner | G3 |
| P-03 | Plan-gate item (named) | The privacy-impact run (`privacy-impact` skill) for person suggestions is done at the plan gate; the plan gate does not pass without it. REG-004 stays "to confirm" | Compliance owner | Plan gate (G3) |
| OI-01 | Open item (carried from F-037) | FS-R2-05 (submissions tracker) is not in the pilot build and no feature carries it, so IT-53 "tracked with due date" and step 14 "a submission is tracked" are covered only as receipt and status | Product owner | Replanning |
| OI-02 | Open item (carried from F-037) | Catalogue v2.7.0 SYS-023 `purpose: "Reads consultations and submissions"`, SIM v1.5 §3.2 row CON-16 and this feature's roadmap brief say CON-16 reads consultations. F-037 Decision Q1 says CON-15 does, and that is how it is built (**Observed**). This spec applies the decision. Owners update the texts by change request | Product owner; Catalogue owner | Before F-045 plan (as F-037 set) |
| OI-04 | Open item (carried from F-037) | The receipt identifier is sent to the portal classed `public` for sending only, though it is not published. Added point, no decision here: the catalogue's SYS-023 `data_classes` is `["public"]` only, yet the receipt status is `general` (F-037 Q3); the Catalogue owner may list `general` | Catalogue owner; compliance owner | G2 (compliance point) |
| OI-F045-SVC | Open item (spec feedback 1, ruling 1) | List the F-045 watch read as a third no-user service use of SYS-006, limited to this exact set: it reads CON-15, its own stored watch items (only to match items across reads) and its own read position; it writes only watch items (public data: publishing organisation, title, dates, status, source address) and its read position; it does not read or write receipts, receipt identifiers, people, issues, links or any other hub record, and does not call CON-16. **The plan gate will not pass while it is open** | Catalogue owner; security lead | Before the plan gate |
| OI-F045-SRC | Open item (spec feedback 1, ruling 2) | Approval of real sources: until a recorded approval exists for a real source, only the feeds mock and the portal mock may be on the approved source list. Not settled in this feature | Client (SIM Q7) | Before any real source is added (not this feature) |

### Terms used

"Issue", "Open", "Closed", "link", "role" are used as in F-022 and FS. "Suggestion", "data steward", "scope" and "sensitivity" are used as in FS and NFR. "Policy item", "consultation", "consultation paper" and "submission receipt" are used as in F-037, SIM 5.4 and 5.5.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `features.yml` | Roadmap | `3b3e0837f49a` |
| `specs/037-public-feeds-and-consultation/spec.md` | F-037, merged | `a241ec10b892` |
| `specs/022-issues-positions-and-message/spec.md` | F-022, merged | `a09a91dedfbf` |
| `connectors/public-sources/port.ts` | F-037 code | `953f13b1eaad` |
| `data/synthetic/public-sources-plan.ts` | F-037 code | `8f62816d6171` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | Preset | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
