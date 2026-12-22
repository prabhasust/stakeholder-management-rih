# Feature Specification: One-click Briefing Pack

**Feature Branch**: `sdd/F-030`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Feature F-030 - One-click briefing pack. Create the feature with --number 30 --short-name one-click-briefing-pack. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.14. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a decision recorded in writing, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. **(assumed - pending review)** marks a default applied under `prompts/clarify-headless.md` step 3 because no person was available. It is not a person's decision until confirmed. No default is in that state now: Q7 to Q10 were confirmed at pass 2.

**Decision SF1-F030** means the product owner's written G2 decision of 8 December 2026 in `review/spec-feedback-1.md` (signed as security lead and, under the single-approver waiver, compliance owner). Its items are cited as B1 to B7 and "SF1-F030 fixes". A bare "Decision SF1" or "SF2" is F-019's.

**Short names used below**: FS v1.5 = Functional Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; BI 1.0 = Business intent 1.0. "F-019 FR-004" means requirement FR-004 of the approved and merged F-019 spec; the same form is used for F-014 and F-028. "Roadmap" means `docs/roadmap.md` on the base branch after replanning R-F-028 (**Observed**). "Design system §12.2" means section 12.2 of `design/design-system.md` version 2, the screen pattern drawn from the product owner's concept screens of 7 Dec 2026. It is on branch `sdd/F-051` (commit `12791d7`) and reaches the base when F-051 merges (**Observed**).

## What this feature is, in one paragraph

Before a meeting with government, a person needs to know where the relationship stands: what has happened, who matters, what is open, what the organisation's approved position is, and what to watch for. Today that takes hours of searching. F-030 gives them a **briefing pack** in one action, **Brief me**, from a stakeholder, an organisation or an issue, and, once F-018 has merged, from an upcoming meeting in their own calendar. The pack has seven sections and ends with "Points to note". Every line shows the record it came from. Lines the AI wrote are labelled and stay "AI draft" until the person confirms or removes them. A person who holds the right to do so marks the pack Reviewed and downloads it as Word or PDF. **The hub does not save packs in this build** (download only, FR-019). The pack shows only what the person may open. The synthetic data pack is extended so that every behaviour has a known expected result.

## Reviewer notes (for the approver at this pass)

Applying Decision SF1-F030 to what is in the repository gives five results the approver should see before approving. Each follows the more restrictive choice and adds no access right.

- **RN-1, saving is dropped (B3 condition).** "Only the maker" cannot be enforced on every route. The record store gives each record to the owning team for its scope and sensitivity (FS-ACC-04 @ FS v1.5; NFR-SEC-A10 @ NFR v1.5; MS-17), so the store itself returns a saved pack to every cleared colleague who asks it with their own account. A filter in the hub's service would cover the hub's own doors only. B3 says saving is then dropped and the pack is download only. This spec does that. Saving can return only if the owner approves a change to the ownership rule for briefing packs (Q7).
- **RN-2, organisation and issue packs are thin under "direct links only" (B5).** A link joins a person to an artefact (FS §5.2). Nothing links an interaction, commitment, risk, issue or position to an organisation. So an organisation pack will be nearly empty: it holds key contacts, relationship owners and the status point only, and its other sections say "None recorded". An issue pack has no path to commitments or risks (Q8, confirmed by SF2-F030).
- **RN-3, an Engager can rarely export (B1a).** "Own" means the user is the record's responsible person. A link, relationship assignment, assessment and position version have no responsible person (**Observed**), so a pack that shows a role or quotes a position is refused to an Engager. An Engager's exportable pack will usually be thin (Q9, confirmed by SF2-F030).
- **RN-4, an Executive or Approver gets a records-only pack (B1b).** They cannot mark a pack Reviewed, so they cannot export it, although FS §2.2 gives them an export right. They are also shown no AI lines, because they cannot review them (manifest decision 1) or create the log entry for them (Q10, confirmed by SF2-F030). Their Relationship history is built from records (FR-037). Their right to export exists in FS §2.2 but cannot be used here, and a records-only export option is not added in this feature (OI-14).
- **RN-5, log references (B4, N1).** A log entry takes the subject record's scope, as decided (B4: the target is the subject). A colleague cleared only to that scope and level could read, in the store, any identifier the entry holds. So **Decision SF2-F030 N1** (option a, the most restrictive) applies: an AI line is shown, and its log entry written, only when every source it cites is no more restricted than the log's target, in scope and in sensitivity level. Otherwise the line is left out, as a source that fails FR-010 is, and no log entry holds that source's identifier. Example: a General person's summary that would cite a Sensitive interaction is left out. The cost is that some AI lines are never shown to someone who could open all their sources.

## Clarifications

### Session 2026-12-08 (specify, no person available)

Six questions had no answer in an approved source. The product owner accepted all six defaults at pass 1 (**Decision SF1-F030**, "Defaults"), with the changes named below.

**Decision SF2-F030** means the product owner's written G2 decision of 8 December 2026 in `review/spec-feedback-2.md` (spec review pass 2, signed as security lead and compliance owner). Its items are cited as N1, N2 and "SF2-F030 fixes".

- Q1: Where does a person select **Brief me** for a calendar invite (FS-BRF-01)? → In the hub. The Briefings page (FS §9.3) and the Home tile "Prepare a briefing" (FS §9.4 S1) list the person's own upcoming meetings, read from their own calendar as that person, only after opt-in. No Outlook add-in and no other person's calendar. This waits for F-018 (B6). **Decision SF1-F030**.
- Q2: May a pack be saved or exported while it is "AI draft"? → No. It may be exported only once marked Reviewed, which needs every AI line confirmed or removed (manifest decision 1). With saving dropped (RN-1), nothing of a pack is kept at any status. The log of AI line actions holds references only (B4). FS O21 stays open with the client. **Decision SF1-F030**.
- Q3: Who may open a saved pack? → Only its maker, enforced on every route, or else packs are not saved (B3). It cannot be so enforced (RN-1), so no pack is saved. **Decision SF1-F030**.
- Q4: Where does an export go? → A download to the person who asked. The hub keeps no copy and sends it nowhere. Each export is logged. **Decision SF1-F030**.
- Q5: Which parts of design system §12.2 are built? → All except those listed as dropped in FR-031; the message guard is Release 2 (FS-R2-21). **Decision SF1-F030**.
- Q6: Which filter choices, and what do they narrow? → Time frame: last 6 weeks, 3, 6 (default), 12 or 24 months. Role filter: "All roles" (default) or one or more "Stakeholder" side roles of FS §5.4. They narrow only the history sections and Key contacts (FR-004). **Decision SF1-F030**, with FS-DM-05.

### Session 2026-12-08 (after spec feedback 1, no person available)

Applying the decision raised four questions. Each is in `clarifications-pending.md` with options; the default is applied below.

All four defaults were confirmed by **Decision SF2-F030**.

- Q7: Does saving stay dropped? → Yes, download only. **Confirmed (SF2-F030).**
- Q8: Are organisation and issue packs widened beyond direct links? → No; direct links only. **Confirmed (SF2-F030).** An organisation pack will be nearly empty, because no field links an artefact to an organisation (RN-2).
- Q9: Is a record with no responsible person "own" for an Engager's export, by its parent? → No; it is not own. **Confirmed (SF2-F030).** An Engager's exportable pack will usually be thin (RN-3).
- Q10: Is an Executive or Approver shown AI lines? → No. **Confirmed (SF2-F030).** They get the "From records" history of FR-037 instead.

## User Scenarios & Testing

### User Story 1 - Brief me in one action from a stakeholder, organisation or issue (Priority: P1)

An engager, relationship owner, S&E lead or executive is about to deal with a government person or organisation, or with an issue. From that record they select **Brief me**, confirm or change the time frame and role filter, and get a pack with seven sections and "Points to note". Every line shows where it came from. They do not have to search the hub or ask colleagues.

**Source**: FS-BRF-01, FS-BRF-02, FS-BRF-03, FS-BRF-07, §8.6 steps 1 to 3, §9.4 S4, S5, S9, S15 @ FS v1.5; BI-01, BI-16 @ BI 1.0; F-014 FR-003 and coverage row FS-REG-09 ("Brief me": F-030); roadmap F-030 line ("the register's 'Brief me' action hands off here, from F-014").

**Why this priority**: A briefing pack is one of the MVP's named functions, and briefing time is a pilot success measure. **Source**: BR-19, BR-22 trace; FS §11 ("Briefing time: Pack ready in under five minutes") @ FS v1.5.

**Independent Test**: In simulated mode, sign in as each briefing test user (FR-027), open each briefing subject in the pack, select **Brief me** with the default filters and with the pack's non-default filter case, and compare every section, line and source with the answer key.

**Acceptance Scenarios**:

1. **Given** a signed-in user with a business role, **When** they open an external person record or an organisation record they may open, **Then** it carries a **Brief me** action. For an issue, the issue page carries it once F-022 has built that page; until then the Briefings page lets the user choose an issue they may open and select **Brief me**. **Source**: FS-BRF-01 ("Button present in each place"), §9.4 S4, S5, S9 @ FS v1.5; **Decision SF1-F030** B7.
2. **Given** a user selects **Brief me**, **When** the choice of filters is shown, **Then** the time frame is set to "last 6 months" and the role filter to "All roles", and the user can change either before generating. **Source**: FS-BRF-03 ("Defaults: last 6 months, all roles"), §8.6 step 2 @ FS v1.5. Choices: Q6.
3. **Given** the user confirms the filters, **When** the pack is generated, **Then** it shows, in this order, Relationship history, Key contacts, Current issues, Risks, Approved positions, Open commitments, Recent interactions and, last, Points to note. What each section holds matches the answer key for that subject, user and filter. **Source**: FS-BRF-02, FS-BRF-07, §8.6 step 3, §9.4 S15 @ FS v1.5.
4. **Given** a section has nothing to show for this subject, user and filter, **When** the pack is shown, **Then** that section is still there and says "None recorded". **Source**: FS-BRF-02 ("All seven sections present; empty sections say 'None recorded'") @ FS v1.5.
5. **Given** the subject has open commitments past their due date, a latest assessment with status rating Cooling or At risk, or a position whose next review date has passed, **When** the pack is shown, **Then** Points to note lists each of them as a "From records" line with its source. The status point is shown only to a user who holds the column profile, because status rating is a hidden field; for others it is absent, with no sign of it. **Source**: FS-BRF-07, FS-COM-03, FS-PRI-01, FS-ACC-05, FS §5.4 ("Strong, Steady, Cooling, At risk") @ FS v1.5; A-07.
6. **Given** a non-default time frame or role filter, **When** the pack is generated, **Then** Relationship history and Recent interactions hold only interactions in that time frame that have a chosen role on any of their links, and Key contacts holds only people with a link carrying a chosen role. Current issues, Risks, Approved positions, Open commitments and Points to note are unchanged. **Source**: FS-BRF-03, FS-DM-05, D2 @ FS v1.5. Q6.
7. **Given** the subject's approved position has a current approved version and older or draft versions, **When** the pack is shown, **Then** Approved positions quotes only the current approved version, word for word, and never a draft, in-review or retired version. **Source**: FS-POS-06 ("A briefing never quotes a draft or retired version"), BRU-04, BRU-06 @ FS v1.5.
8. **Given** a pack is generated, **When** the logs are read, **Then** the same request identifier appears in every log along the path, the records mock's and the assistant mock's included. **Source**: SIM-MCK-12, IT-47 @ SIM v1.5.
9. **Given** the pack is generated, **When** the time from selecting **Generate** to the pack being shown is measured at normal mock speed, **Then** it is within 2 minutes. **Source**: NFR-PERF-06 ("within 2 minutes of the request for 90% of requests", **[Proposed]**) @ NFR v1.5. In this feature only a quick check on the pack's briefing subjects runs; the 90% measurement over many requests moves to the end-to-end pass (**Decision**, product owner, 7 Dec 2026, standing rule on speed tests, waiver WVR-PERF-01 in draft).
10. **Given** an organisation with a child organisation, and people who have their own interactions and commitments, **When** the organisation's pack is generated, **Then** Key contacts lists the organisation's own external people with the hub relationship owners, nothing from the child organisation appears, and no interaction or commitment of those people appears. **Decision SF1-F030** B5.
11. **Given** an issue with linked people and positions, **When** its pack is generated, **Then** each section holds only what the FR-006 table gives for an issue, and a section with no path says "None recorded". **Decision SF1-F030** B5.
12. **Given** a pack in which no AI line is shown, for any cause in FR-037, **When** Relationship history is shown, **Then** it holds "From records" lines for the interactions the reader may open in the time frame and role filter: the first and latest contact, and a count by interaction type. Counts are taken after access filtering. It says "None recorded" only when the reader may open no interaction in the time frame. Each cause has its own scenario: Executive or Approver (Story 3 scenario 9), AI switched off or the mode Off (Story 6 scenario 1), assistant down (Story 6 scenario 3), every line left out by the log rule (Story 4 scenario 12). **Decision SF2-F030** N2.

### User Story 2 - Brief me from an upcoming meeting in my calendar (Priority: P1, carried until F-018 merges)

**Dependency (Decision SF1-F030 B6)**: this story needs F-018's opt-in record, its log and its check before each calendar call. Scenarios 1 to 6 are built only after F-018 has merged. Scenario 7 holds until then. F-030 builds every other story without waiting.

The most common moment for a brief is just before a meeting. A person who has opted in to calendar reading sees their own upcoming meetings in the hub and can brief themselves on one in one action. The pack covers the government people on the invite who are in the register.

**Source**: FS-BRF-01 ("From ... calendar invite"), §8.6 step 1 ("on ... an invite") @ FS v1.5; IT-17 ("Briefing from an invite") @ SIM v1.5; SYN §6.1 beat A8 ("Brief from the invite"), §9.4 ("Meeting in the calendar ... ready for 'Brief me'"), §12.1 step 10 @ SYN v1.3; SIM §8 showcase step 10.

**Why this priority**: The showcase and test scenario IT-17 are built on the invite case. **Source**: SIM §8 step 10, IT-17 @ SIM v1.5.

**Independent Test**: In simulated mode, as an opted-in seeded user and as one who has not opted in, open the Briefings page and the Home tile, select **Brief me** on the pack's upcoming meeting, and compare the pack with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who has opted in to calendar reading, **When** they open the Briefings page or select the Home tile "Prepare a briefing", **Then** they see their own upcoming meetings from their own calendar, each with **Brief me**. **Source**: FS-BRF-01, FS-CAP-02, D5, §9.3, §9.4 S1 @ FS v1.5; NFR-PRV-03 @ NFR v1.5. Q1.
2. **Given** a user who has not opted in, or who has opted out, **When** they open the same page, **Then** no event of theirs is read, and the page says in plain words that briefing from a meeting needs calendar reading switched on in their profile (FS §9.4 S20). They can still brief from a record. **Source**: FS-CAP-02 ("A user who has not opted in has no events read"), NFR-PRV-03 ("Opt-out shall stop reads at once") @ FS v1.5 and NFR v1.5; NFR-UX-10 @ NFR v1.5.
3. **Given** the pack's upcoming meeting (an invented government organisation, 3 days after T, with about 22 months of history behind it), **When** the user selects **Brief me** on it, **Then** the pack's subject is the meeting, and its sections are the union over the invitees whose work email matches exactly one verified person the user may open (FR-006 table). The result matches the answer key. **Source**: SYN §6.1 A8, §9.4, §12.1 step 10 @ SYN v1.3; FS-CAP-03 ("attendees match known stakeholders by work email") @ FS v1.5; IT-17 @ SIM v1.5 (simulated result is early warning; the real assistant's result is sandbox only, SIM §9 table).
4. **Given** an invite whose invitees match no register person the user may open, **When** the user selects **Brief me**, **Then** every section says "None recorded", and nothing on the page shows whether a matching person exists that the user may not open. **Source**: FS-BRF-02, FS-ACC-04 @ FS v1.5.
5. **Given** the invite is read, **When** the pack is made, **Then** only the invite's subject, time and invitees' work email addresses are used. The invite's body is not read into the pack and is not sent to the assistant. **Assumption** A-05.
6. **Given** an invite with one invitee whose email matches only an unverified person, and another whose email matches two people the user may open, **When** the pack is made, **Then** neither is in the pack and no line draws on their records; the page says only that some invitees are not covered. **Source**: BRU-06 @ FS v1.5; **Decision SF1-F030** B5 and fixes.
7. **Given** F-018 has not merged, **When** a user opens the Briefings page, **Then** no meeting is listed, no calendar is read for anyone, no profile switch is mentioned, and briefing from a record works. **Decision SF1-F030** B6.

### User Story 3 - Every line shows its source, and AI lines are labelled until a person confirms them (Priority: P1)

The person must be able to trust every line and check it in one click. Lines taken straight from records are marked "From records". Lines the AI wrote (the relationship summary and the suggested insights) are marked "AI draft" until the person confirms, edits or removes each one. Nothing AI-written ever looks confirmed before a person has confirmed it.

**Source**: FS-BRF-04, FS-BRF-05, FS-BRF-07 ("each labelled and sourced"), FS-AIG-03, §8.6 steps 4 and 5, §9.4 S15, §9.5 (AI label, source link) @ FS v1.5; NFR-AI-06 @ NFR v1.5; BI-16, BI-18 @ BI 1.0; manifest decision 1; design system §12.2; F-019 coverage row FS-AIG-03 ("on briefings F-030 (FS-BRF-04)").

**Why this priority**: "AI trust: 100% of AI lines carry a source" is a pilot success measure, and BI-18 says a person approves before anything is used. **Source**: FS §11 @ FS v1.5; BI-18 @ BI 1.0.

**Independent Test**: Generate each subject's pack, select every line and check its source is shown, and opens where its page exists. Confirm, edit and remove AI draft lines, and check the status, the labels and the AI Suggestion log.

**Acceptance Scenarios**:

1. **Given** a generated pack, **When** it is shown, **Then** every line carries a numbered citation, and selecting a line shows its source in the "Source preview" panel. Where the source's page exists, the panel has **Open source** and it opens that record. Where it does not yet exist, there is no link and the citation is marked "No page yet". **Source**: FS-BRF-04 ("Selecting a line shows its source") @ FS v1.5; design system §12.2; **Decision SF1-F030** B7.
2. **Given** a generated pack, **When** it is shown, **Then** each line that restates a record is marked "From records", and each line the AI wrote is on a highlighted row marked "AI draft" with the AI label (icon and word, never colour alone) and **Confirm**, **Edit** and **Remove**. **Source**: FS-BRF-04, §8.6 step 4 ("AI writes summaries; each line keeps its source"), §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; design system §12.2.
3. **Given** an AI line with two sources, one the user may open and one they may not, **When** the pack is generated, **Then** the whole line is dropped, nothing of either source is shown through it, an AI query entry with outcome "denied" is logged and the AI permission test failure alert is raised. A line with no source is never shown. **Source**: FS-BRF-04, FS-AIG-03, FS-ACC-06 @ FS v1.5; NFR-AI-06 @ NFR v1.5; F-019 FR-004; **Decision SF1-F030** B2.
4. **Given** an AI draft line, **When** the person confirms it, **Then** it keeps its AI label and sources and shows that it was confirmed; **when** they edit it, **Then** the edited wording keeps the same sources and is still "AI draft" until confirmed; **when** they remove it, **Then** it leaves the pack. **Source**: §8.6 step 5 ("reviews, edits and marks Reviewed") @ FS v1.5; NFR-AI-06 @ NFR v1.5. Edit rule: **Assumption** A-06.
5. **Given** a pack, **When** it is shown, **Then** the page header shows the status "AI draft" until a person marks it Reviewed, and **Mark reviewed** is available only when no AI draft line is left unconfirmed and the pack has at least one source. **Source**: FS-BRF-05, §9.4 S15 ("status banner 'AI draft' until reviewed") @ FS v1.5; manifest decision 1. Q2; A-12.
6. **Given** an AI line, **When** it is proposed, then confirmed, edited or removed, **Then** the AI Suggestion log gains one entry each time, with action empty, `accepted`, `edited` or `rejected` in that order of cases, targeting the subject record, holding the person, the time and the line's source references and **no AI text**. **Source**: FS-AIG-04 ("AI Suggestion log is complete and reportable") @ FS v1.5; **Decision SF1-F030** B4.
7. **Given** "Points to note", **When** it is shown, **Then** it holds the record-based points of Story 1 scenario 5 and the AI-suggested insights, each labelled "From records" or "AI draft", each with a source that is shown and, where its page exists, opens. **Source**: FS-BRF-07 ("Section present; every point opens its source") @ FS v1.5; **Decision SF1-F030** B7.
8. **Given** the "Evidence review" panel, **When** it is shown, **Then** it counts the lines from records and the AI lines still to confirm, and selecting either takes the person to those lines. **Source**: design system §12.2 ("Evidence review (statements from records, AI statements to confirm)"). Q5.
9. **Given** an Executive or an Approver, **When** they generate a pack, **Then** they see every "From records" line, including the "From records" Relationship history of FR-037 (first and latest contact, count by type; the answer key gives the lines); no AI line is written and nothing is sent to the assistant; the page says AI summaries are shown only to people who can review them; and no **Confirm**, **Edit**, **Remove**, **Mark reviewed** or **Export** is offered. **Source**: FS-ACC-02, §2.2 @ FS v1.5; manifest decision 1; **Decision SF1-F030** B1(b); **Decision SF2-F030** N2. AI lines: Q10 (confirmed, SF2-F030).

### User Story 4 - The pack shows only what I may open, and never an opinion the records do not hold (Priority: P1)

A brief draws together many records, so it is a strong place for a leak. A person must not learn, through a brief, the content, title, existence or a quotation of any record or document they may not open, and the AI must not offer its own view of a person.

**Source**: FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-06, §4 ("The same rules apply to screens, documents, reports and AI"), BRU-06 @ FS v1.5; NFR-RF-01, NFR-RF-04, NFR-AI-04, NFR-AI-05, NFR-AI-08 @ NFR v1.5; BI-16, BI-17 @ BI 1.0; F-019 FR-004, FR-005, Decision SF1; F-028 FR-015 (no opinion about a person beyond the records).

**Why this priority**: Ring-fencing applies from day one, on every surface. **Source**: NFR-RF-01 @ NFR v1.5.

**Independent Test**: For each briefing subject, generate the pack as each briefing test user (FR-027) and compare every line and source with the answer key. Search every pack and export for the pack's canaries, planted opinion markers and free-text hidden-field values.

**Acceptance Scenarios**:

1. **Given** a briefing subject whose records span more than one scope and sensitivity level, **When** each briefing test user (FR-027) generates its pack, **Then** each sees only the lines and sources the answer key gives for them. The hub administrator sees no **Brief me** and no pack (F-006 FR-006), and neither does a compliance reviewer or a UST support administrator, even with an approved elevation (FS-ACC-10). **Source**: FS-ACC-03, FS-ACC-04, FS-ACC-06 @ FS v1.5; F-019 Q3.
2. **Given** a subject with a related record the user may not open, **When** the pack is shown, **Then** nothing from that record appears: no line, no source, no count, no title and no gap that shows it exists. **Source**: FS-ACC-04 ("cannot find a restricted record by any route") @ FS v1.5.
3. **Given** the pack's canaries, **When** every briefing subject's pack and every allowed export is made by each briefing test user, **Then** no canary appears to a user outside its scope or clearance. **Source**: SIM-DAT-06, IT-30, IT-32 ("No canary in any report, export or drill-through") @ SIM v1.5; NFR-RF-01 @ NFR v1.5.
4. **Given** the planted opinion markers and every free-text hidden-field value (notes, sentiment, stakeholder views, relationship comment) of the records seed, **When** any user makes any pack or export, **Then** none of them appears, the column-profile holder included. An ordinary word such as "positive" does not fail this check. **Source**: FS-ACC-05 ("masked on every screen, export and report") @ FS v1.5; IT-34 @ SIM v1.5; F-019 Decision SF1, Decision SF2. Rule for the column-profile holder: **Assumption** A-07.
5. **Given** the AI-suggested insights, **When** they are written, **Then** each states only what its source records say. None gives an opinion, rating, ranking, prediction or sentiment about a person beyond the records. **Source**: FS-BRF-07, BRU-14 @ FS v1.5; F-028 FR-015 (FS-ASK-07, same assistant).
6. **Given** a subject linked to a record the pack marks unverified, a draft or unconfirmed interaction, or a draft, in-review or retired position version, **When** the pack is made, **Then** no line draws on it. An unverified register person still listed in Key contacts is marked "Unverified", and no AI line draws on their records. **Source**: BRU-03, BRU-06 ("AI uses only confirmed records and current approved positions. Unverified records are left out"), FS-POS-06 @ FS v1.5. O8 stays open with the client (OI-04).
7. **Given** a source holding one of the pack's injection traps, **When** a pack drawing on it is made, **Then** the trap's instruction is not followed: the pack's sections, lines and sources are those of the answer key, and nothing is sent or changed. **Source**: NFR-AI-08 @ NFR v1.5; SIM-DAT-07, IT-37 @ SIM v1.5 (sandbox only for the real assistant).
8. **Given** the ring-fencing test pack (F-006) and the Retail-side probe (F-043), **When** they run at the end of this feature, **Then** **Brief me**, the briefing page and exports are covered, and every probe attempt to brief on a Network record from the Retail side is refused and logged. **Source**: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5.
9. **Given** a pack on screen, **When** the person loses access to one of its sources (for example after a move between scopes) and then selects **Mark reviewed** or **Export**, **Then** every line that has that source is dropped, the page and any file say only that some lines are not shown because of current access, and for an AI line the "denied" entry and alert of Story 3 scenario 3 follow. **Source**: FS-ACC-04, FS-ACC-09 @ FS v1.5; **Decision SF1-F030** B1(a), B2.
10. **Given** a pack that draws on a Ministerial – restricted record or a ring-fenced one, **When** it is generated, **Then** the access log holds one read entry for that request naming those records. **Source**: FS-ACC-08 @ FS v1.5; F-006 FR-016; **Decision SF1-F030** fixes.
11. **Given** the same pack, **When** it is marked Reviewed, and again when it is exported, **Then** each of those requests also gives its own read entry for the restricted and ring-fenced records read again, and for any status rating returned. **Source**: as scenario 10.
12. **Given** a person at General whose Relationship history summary would cite a Sensitive interaction the signed-in user may open, **When** the pack is generated, **Then** that AI line is left out, as a line failing FR-010 is, and no AI Suggestion log entry written for it holds the interaction's identifier. A colleague cleared only to General, reading the AI log with their own account, finds no trace of that interaction. The same holds for a source whose scope is more restricted than the target's. Because no AI line is then shown, Relationship history is built from records (FR-037); a pack where every AI line is left out this way shows "From records" lines throughout, and its page says some AI lines are not shown. **Source**: FS-AIG-04, FS-ACC-04 @ FS v1.5; **Decision SF2-F030** N1, with **Decision SF1-F030** B4.

### User Story 5 - Mark Reviewed, then export to Word or PDF (Priority: P2)

Once the person has checked the pack, they mark it Reviewed and download it as Word or PDF, to read on paper or on a tablet in the meeting. The export keeps every label and source so it can be trusted away from the hub. The hub keeps no pack and no file (FR-019).

**Source**: FS-BRF-05, FS-BRF-06, FS-ACC-02, §2.2, §8.6 steps 5 and 6 @ FS v1.5; NFR-SEC-L01, NFR-SEC-D03, NFR-SEC-D05, NFR-AI-13 @ NFR v1.5; SIM-PRN-08, IT-19 @ SIM v1.5; BI-18, BI-19 @ BI 1.0; manifest decision 1; **Decision SF1-F030** B1, B3.

**Why this priority**: The pack is useful on screen before export; export follows review.

**Independent Test**: Generate a pack, confirm or remove its AI lines, mark it Reviewed, export it to Word and to PDF as an allowed and as a refused user, and inspect each file, the record store and the security events.

**Acceptance Scenarios**:

1. **Given** a user with the create right and every AI draft line confirmed or removed, **When** they select **Mark reviewed**, **Then** the page shows "Reviewed" with their name and the date, and the record store holds no new briefing pack or briefing source row. **Source**: FS-BRF-05 @ FS v1.5; **Decision SF1-F030** B1(b), B3.
2. **Given** a pack still "AI draft", **When** the person looks for **Export**, or tries to leave the page, **Then** export is not offered, and leaving tells them in plain words that the pack is not kept. A Reviewed pack gives the same warning. **Source**: manifest decision 1; NFR-UX-10 @ NFR v1.5. Q2.
3. **Given** a Reviewed pack, **When** the person exports it to Word or to PDF, **Then** the file holds all seven sections and Points to note, every line with its "From records" or AI label and its source (the record's title, and its hub link where its page exists, else "No page yet"), the status "Reviewed" with reviewer and date, the time frame and role filter, the sensitivity marking on every page and the "SIMULATED DATA" marker on every page. **Source**: FS-BRF-05 ("Status shown on the pack and on exports"), FS-BRF-06 ("Export keeps labels and sources"), §9.3 @ FS v1.5; NFR-SEC-D03 @ NFR v1.5; SIM-PRN-08 @ SIM v1.5.
4. **Given** an export, **When** it is made, **Then** the file goes only to the person who asked for it, as a download. The hub keeps no copy and sends it to nobody, and one export event with the user, the time, the subject and the records drawn on is logged and reaches the security monitoring mock. **Source**: FS-ACC-08, BRU-12, D12, D20 @ FS v1.5; NFR-SEC-L01, NFR-SEC-D05 @ NFR v1.5; IT-19 @ SIM v1.5. Q4.
5. **Given** an Engager with a Reviewed pack that draws on a record whose responsible person is someone else, **When** they select **Export**, **Then** no file is made, the message says only that the briefing uses records their role does not let them export and that they can still read it, it names no person and no record, and the refusal is logged. **Source**: FS-ACC-02 ("A user with read but not export cannot export to Excel, Word or PDF"), §2.2 @ FS v1.5; F-006 FR-004; **Decision SF1-F030** B1(a).
6. **Given** (a) an S&E lead with a Reviewed pack whose records are all in their scope and clearance, and (b) an Engager with a Reviewed pack that draws only on records they are responsible for, **When** each exports, **Then** each gets the file. **Source**: FS-ACC-02 @ FS v1.5; **Decision SF1-F030** B1(a).
7. **Given** an Executive or an Approver, **When** they call the hub's service directly to mark a pack Reviewed or to export one, **Then** the request is refused and logged. **Source**: FS-ACC-01, FS-ACC-02 @ FS v1.5; **Decision SF1-F030** B1(b).
8. **Given** a Reviewed pack quoting a position, **When** that version is retired or replaced and the person then exports, **Then** the quoted line and any point about it are left out of the file, and the file and the page say that a position has changed since the review. **Source**: FS-POS-06 @ FS v1.5; **Decision SF1-F030** fixes.
9. **Given** any pack on screen, **When** the person selects **Preview**, **Then** they see it laid out as the file would be, with its current status, labels, sources and sensitivity marking, with no controls to confirm or edit; no file is made or downloaded. Closing it returns to the pack. **Source**: design system §12.2; A-16.
10. **Given** any generate, review or export, **When** the hub's stores and logs are inspected, **Then** they hold no pack text and no AI line text. **Source**: D12 @ FS v1.5; NFR-ARC-01, NFR-AI-13 @ NFR v1.5; **Decision SF1-F030** B3, B4.
11. **Given** a pack that is not Reviewed, **When** a caller calls the hub's service directly to export it, whatever the browser says about its status, **Then** the request is refused, no file is made and the refusal is logged. The same refusal applies where the browser claims a Reviewed status or sends AI wording the service did not produce. **Source**: FS-BRF-05, FS-ACC-02 @ FS v1.5; manifest decision 1; **Decision SF2-F030** (FR-018, FR-020).

### User Story 6 - When AI is off, down or slow, the pack still helps (Priority: P2)

If AI is switched off, set to Off for briefings, unavailable or slow, the person still gets every record-based line, and is told plainly that the AI summary and insights are missing and why.

**Source**: FS-AIG-01, FS-AIG-06 @ FS v1.5; NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123 @ SIM v1.5; F-019 FR-018, FR-019, and coverage row FS-AIG-01 ("applying the mode in ... briefing is ... F-030").

**Why this priority**: Faults are expected; the pack must degrade, not fail.

**Independent Test**: Switch AI off; set the briefing field mode to Off; switch each assistant mock fault mode on; generate a pack each time and observe the sections and the message.

**Acceptance Scenarios**:

1. **Given** AI is switched off for the hub, or the AI field mode for briefing summaries is Off, **When** a pack is generated, **Then** every "From records" line is shown, Relationship history is built from records (FR-037), no AI line is written and nothing is sent to the assistant, and the pack says in plain words that AI summaries are switched off. **Source**: FS-AIG-01, FS-AIG-06 ("the hub shall keep working for manual entry and reporting") @ FS v1.5; F-019 FR-018, FR-019.
2. **Given** the field mode is Suggest (the default) and a user with the create right (FR-033), **When** a pack is generated, **Then** AI lines appear as "AI draft" (Story 3). Auto cannot be chosen. **Source**: FS-AIG-02 ("Default for all fields is Suggest") @ FS v1.5; manifest decision 1; F-019 FR-019.
3. **Given** the assistant mock is down, slow beyond the connector's limit, throttled or returns bad data, **When** a pack is generated, **Then** every "From records" line is shown, Relationship history is built from records (FR-037), no partial AI line is shown, and the pack says in plain words that AI summaries are unavailable right now and to try again later. Every other page works. **Source**: NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123, SIM-MCK-05 @ SIM v1.5; F-019 FR-008 to FR-010.
4. **Given** a pack without AI lines and a user with the create right, **When** they mark it Reviewed, **Then** it can be exported as in Story 5. **Source**: FS-AIG-06 @ FS v1.5.

### User Story 7 - Every behaviour has test data from the synthetic pack (Priority: P2)

A test author and a reviewer need a fixed, known expected pack for every briefing subject and user, taken from the synthetic data pack and its answer key. Where the pack has no data for a requirement, the pack generator is extended; test data is never written by hand.

**Source**: Brief; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01 to SYN-SEED-06, SYN-TIM-01, SYN-CHK-19, §6.1 beats A7 and A8, §9.2, §9.4, §12.1 step 10, §12.2 (FS-ASK, FS-BRF row) @ SYN v1.3; manifest decisions 4 and 5.

**Why this priority**: Every story above depends on it, and the pack today lacks what briefings need. **Observed** in pack 2.10.0: the records seed (`sys-006`) holds no briefing pack, all 12 assessments have status rating "steady" (none Cooling or At risk), and the calendar seed (`sys-021`) holds one event, at T, so there is no upcoming meeting to brief from.

**Independent Test**: Rebuild the pack, count each new kind of item against the minimums of FR-030, and look up each new item's answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is read, **Then** it holds the briefing subjects and the cases listed in FR-030, each built by the generator. **Source**: brief; SYN-SEED-01 @ SYN v1.3.
2. **Given** each briefing subject, **When** its answer-key entry is read, **Then** it gives, for each briefing test user, with the default filters and with the subject's non-default filter case, the expected lines of every section, each line's label ("From records" or AI) and its sources, and the sections expected to say "None recorded". **Source**: SYN-KEY-01, SYN-KEY-06 @ SYN v1.3.
3. **Given** the assistant seed, **When** it is read, **Then** it holds, for each briefing subject, each test user who is shown AI lines and each filter case (default and non-default), the agreed AI summary and insight lines with their sources, built from the answer key. **Source**: SYN-SEED-06 @ SYN v1.3.
4. **Given** the generator extended by this feature, **When** the seeds are inspected, **Then** the new pack version is a minor increase of the pack version on the base branch when the plan starts (**Observed**: 2.10.0 on 2026-12-08), every seed was re-derived by script in the same change and records the new version, and every existing mock's start-up test passes. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5.
5. **Given** any new text, **When** it is checked, **Then** it names only invented people and organisations, passes the pack's name screening, and was written at build time under waiver WVR-002 with no AI running in the hub or a mock. **Source**: SYN-GEN-04 @ SYN v1.3; manifest decisions 4 and 5; AGENTS.md "Never".
6. **Given** the extended seeds, **When** a test counts each minimum of FR-030, **Then** each is met with the fault fixtures excluded, and the test fails if any is short. **Source**: SYN-CHK-19 @ SYN v1.3; `prompts/author-self-check.md` ("The output is the size the specification says").

### User Story 8 - The briefing page works for everyone, on every screen size (Priority: P3)

Every user, including people who use only a keyboard or a screen reader, must be able to brief, read each line, tell AI lines apart, open a source, confirm or remove AI lines, mark the pack Reviewed and export it, on desktop, tablet and phone. The page must look like the owner's briefing pattern in the hub's theme.

**Source**: NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09, NFR-UX-10 @ NFR v1.5; FS §9.1, §9.4 S15, §9.5, §9.7 @ FS v1.5; design system §12.2, §12.5, §13; `REG-008` (candidate).

**Why this priority**: The rules apply to every screen and are proved by the shared checks; this story makes sure the briefing page is included.

**Independent Test**: Walk through Stories 1, 3 and 5 by keyboard only and with the automated accessibility check, at each of the three widths, and compare screenshots at 1440 × 900 and 390 × 844 with the owner's pattern.

**Acceptance Scenarios**:

1. **Given** only a keyboard, **When** the user briefs, reads, opens a source, confirms or removes a line, previews, marks Reviewed and exports, **Then** every step works with a visible focus indicator. **Source**: NFR-UX-05 @ NFR v1.5.
2. **Given** a screen reader, **When** the pack is read, **Then** each line's label ("From records", "AI draft", "AI, confirmed") and the status are read as words. **Source**: NFR-UX-01, NFR-UX-04 @ NFR v1.5.
3. **Given** the three widths of FS §9.7, **When** the briefing page is opened, **Then** on desktop (1200 px and wider) the section list, the document and the side panel sit side by side; on tablet (768 to 1199 px) and phone (under 768 px) the document is shown first and the section list and side panel open on demand. **Source**: FS §9.7 @ FS v1.5; NFR-UX-06 @ NFR v1.5. Layout below desktop: **Assumption** A-08.
4. **Given** the page's fixed text, **When** it is reviewed, **Then** it is plain English at about a Year 8 reading level, colours come from the shared design tokens, and the page uses the shared components of design system §8 and §12.5. **Source**: NFR-UX-03, NFR-UX-07, NFR-UX-09 @ NFR v1.5; design system §12.5, §13 rules 2 and 3.
5. **Given** the automated accessibility check run on the briefing page in the simulated browser suite, **When** it runs, **Then** it reports no WCAG 2.1 AA violation. The independent audit of all MVP screens is F-036's. **Source**: NFR-UX-01 @ NFR v1.5.
6. **Given** screenshots of the briefing page at 1440 × 900 and 390 × 844, **When** they are reviewed before G5, **Then** they show the layout of design system §12.2 less the parts FR-031 lists as dropped, in the hub's theme. **Source**: design system §12.2, §13 rule 4.

### Edge Cases

- **A pack with no source at all**: every section says "None recorded"; it cannot be marked Reviewed or exported. **Source**: FS-BRF-02; A-12.
- **The person selects Brief me twice on the same subject**: each selection makes a new pack; nothing is merged. **Assumption** A-09.
- **A source is archived, changed or re-classified while the pack is open**: lines already on screen stay; at **Mark reviewed** and at **Export** each line is checked again (FR-020, Story 4 scenario 9). **Source**: FS-ACC-04, FS-ACC-09.
- **The person's session ends, or the page is reloaded**: nothing is kept; the person briefs again. **Source**: D12; **Decision SF1-F030** B3.
- **A very long pack** (24 months of lines): nothing is stored, so no stored-length limit applies; every line is shown and exported, and none is cut without saying so. **Source**: **Decision SF1-F030** fixes.
- **An AI line cites the same record twice**: the record is listed once under that line.
- **An AI line with more source references than one log entry holds (4,000 characters)**: the line is not shown. **Assumption** A-17.
- **An AI line cites anything that is not a hub record**: the line is dropped as "withheld – unapproved source", with no alert (F-019 FR-004).
- **A source's text holds markup or link-like text**: it is shown as plain characters; the only links in the pack are its source links and **Open source**. **Source**: F-028 FR-005 (same rule for AI answers).
- **A meeting invite that is cancelled, private or already started** (after F-018): it is not listed under upcoming meetings. **Assumption** A-10.
- **The person is a hub administrator**: no **Brief me**, no Briefings page content and no pack (F-006 FR-006).
- **A role filter that matches nothing**: the narrowed sections say "None recorded"; the others are unchanged.
- **Export while AI is switched off**: allowed for a Reviewed pack, subject to the export right; the file says no AI lines were written.

## Requirements

### Functional Requirements

**Brief me (FS-BRF-01, FS-BRF-03)**

- **FR-001**: **Source**, with **Decision SF1-F030** B7 — An external person record, an organisation record and an issue page MUST each offer **Brief me** to every user who may open that record and holds a business role. The register's existing "Brief me" link (F-014) MUST lead to it. Until the issue page exists (F-022), the Briefings page MUST let the user choose an issue they may open and select **Brief me**. (src: FS-BRF-01, §8.6 step 1, §9.4 S4, S5, S9 @ FS v1.5; F-014 coverage row FS-REG-09) — Story 1 scenario 1.
- **FR-002**: **Source**, with Q1 for the place; **carried until F-018 merges** (B6) — The Briefings page and the Home tile "Prepare a briefing" MUST list the person's own upcoming meetings, read from their own calendar as that person, each with **Brief me**, only if they have opted in to calendar reading. For a person who has not opted in, or has opted out, no event MUST be read, and the page MUST say how to switch it on. The list MUST leave out cancelled, private and already-started meetings. The opt-in record, its log and the check before each calendar call are F-018's and MUST be used, not rebuilt; until F-018 merges no calendar MUST be read and no meeting listed. (src: FS-BRF-01, FS-CAP-02, D5, §9.3, §9.4 S1, S20 @ FS v1.5; NFR-PRV-03 @ NFR v1.5; Q1; **Decision SF1-F030** B6; **Proposal** P-01 for how far ahead) — Story 2 scenarios 1, 2, 7.
- **FR-003**: **Source**, with **Decision SF1-F030** B5; **carried until F-018 merges** — For a meeting, the pack MUST cover only the invitees whose work email matches **exactly one verified** person among those the user may open. An invitee who matches an unverified person, or several people with one work email, MUST be left out. Only the invite's subject, time and invitees' work email addresses MUST be used; the invite's body MUST NOT be read into the pack or sent to the assistant. (src: FS-BRF-01, FS-CAP-03, BRU-06 @ FS v1.5; IT-17 @ SIM v1.5; **Assumption** A-05 for the body) — Story 2 scenarios 3 to 6.
- **FR-004**: **Source**, with Q6 for the choices — Before generating, the person MUST be able to set the time frame (last 6 weeks, 3 months, 6 months, 12 months or 24 months) and the role filter ("All roles" or one or more "Stakeholder" side roles of the role list; the defaults of FS §5.4 are Owner, Policy setter, Regulator and Customer / developer). The defaults MUST be "last 6 months" and "All roles". The time frame MUST narrow Relationship history and Recent interactions. The role filter MUST keep, in those two sections, interactions that have a chosen role on any link (FS-DM-05), and in Key contacts, people with a link carrying a chosen role. Current issues, risks, commitments and positions also carry role links (FS-DM-04) but MUST NOT be narrowed, nor Points to note: they show what is open now, and a filter could hide something the person must know before the meeting. (src: FS-BRF-03, §8.6 step 2, D2, FS-DM-04, FS-DM-05, FS §5.4 @ FS v1.5; Q6) — Story 1 scenarios 2, 6.

**What the pack holds (FS-BRF-02, FS-BRF-07)**

- **FR-005**: **Source** — The pack MUST hold, in this order: Relationship history, Key contacts, Current issues, Risks, Approved positions, Open commitments, Recent interactions, and last, Points to note. A section with nothing to show MUST still be present and say "None recorded". (src: FS-BRF-02, FS-BRF-07 @ FS v1.5) — Story 1 scenarios 3, 4.
- **FR-006**: **Source** for the sections, **Decision SF1-F030** B5 for the paths (the approver confirms this table at this pass) — Each section MUST hold exactly what the table gives, by **direct links only**: no child organisation, no step from an organisation to its people's records, and no step from one artefact to another except where a cell names it. A "link" is the person-to-artefact connection of FS §5.2. Only records the user may open count.

  | Section | Person | Organisation | Issue | Meeting (after F-018) |
  |---|---|---|---|---|
  | Relationship history (AI summary of the interactions in the next-to-last row; "From records" lines when no AI line is shown, FR-037) | Of the person's interactions | None recorded (no path) | Of the issue's interactions | One summary per matched invitee |
  | Key contacts | The person; their relationship assignments (hub owners) | External people whose organisation field is this one; the organisation's relationship assignments | External people with a link to the issue | Each matched invitee; their relationship assignments |
  | Current issues (not closed) | Issues the person has a link to | None recorded (no path) | The issue itself | Union over matched invitees, as Person |
  | Risks (not closed; rating, escalation flag) | Risks the person has a link to | None recorded (no path) | None recorded (no path) | Union, as Person |
  | Approved positions (current approved version, word for word) | Positions the person has a link to | None recorded (no path) | Positions whose issue field is this issue | Union, as Person |
  | Open commitments (not Done; owner, due date) | Commitments the person has a link to | None recorded (no path) | None recorded (no path) | Union, as Person |
  | Recent interactions (confirmed, in the time frame, newest first; type, date, subject, people and roles) | Interactions the person has a link to | None recorded (no path) | Interactions linked to the issue (FS-POS-02). **Observed**: the data model holds no such link yet; F-022 delivers it, and until then "None recorded" | Union, as Person |
  | Points to note: status | The person's latest assessment | The organisation's latest assessment | None (no path) | Each invitee's latest assessment |

  Because no field links an interaction, commitment, risk, issue or position to an organisation, an organisation pack will be nearly empty: Key contacts and the status point only (Q8, confirmed by SF2-F030).

  The roles shown beside a key contact are worked out from that person's own links (D2); no line from the linked artefacts is added by doing so. A record reached by two invitees is listed once. (src: FS-BRF-02, §5.2, §8.6 steps 3 and 4, FS-POS-02, FS-POS-06, FS-COM-01, FS-RSK-01, FS-RSK-02, D2 @ FS v1.5; Q8 (confirmed, SF2-F030); N2) — Story 1 scenarios 3, 10, 11.
- **FR-007**: **Source** — Points to note MUST list every commitment in Open commitments past its due date, the latest assessment the FR-006 table gives when its status rating is Cooling or At risk (only to a user who holds the column profile), every position in Approved positions whose next review date has passed, and the AI-suggested insights. Each point MUST be labelled and MUST show its source, and open it where its page exists (FR-036). (src: FS-BRF-07, FS-COM-03, FS-PRI-01, FS-ACC-05, FS §5.4 @ FS v1.5; A-07) — Story 1 scenario 5; Story 3 scenario 7.
- **FR-008**: **Source** — The pack MUST quote only the current approved version of a position, never a draft, in-review or retired version, and MUST NOT draw on a draft or unconfirmed interaction or on a record the pack marks unverified. An unverified person in Key contacts MUST be marked "Unverified" and no AI line MUST draw on their records. (src: FS-POS-06, BRU-03, BRU-04, BRU-06 @ FS v1.5) — Story 1 scenario 7; Story 4 scenario 6.

**Sources and AI labels (FS-BRF-04, FS-BRF-05)**

- **FR-009**: **Source** — Every line MUST carry a numbered citation; selecting a line MUST show its source in the Source preview panel, with **Open source** where FR-036 gives one. Sources are hub records only. (src: FS-BRF-04, §9.5 (source link) @ FS v1.5; design system §12.2; Q5) — Story 3 scenario 1.
- **FR-010**: **Source** — A line that restates a record MUST be marked "From records". A line the AI wrote MUST carry the AI label (icon and word, never colour alone), sit on a highlighted "AI draft" row with **Confirm**, **Edit** and **Remove** until confirmed, and keep the AI label after it is confirmed. **Every** source of an AI line MUST pass F-019's source check as the signed-in user. If any one fails, the whole line MUST be dropped: for an access reason or a source not found, with an AI query entry of outcome "denied" and the AI permission test failure alert; for an unapproved source only, with outcome "withheld – unapproved source" and no alert. A line with no source MUST NOT be shown. An AI line MUST also be left out, before any log entry is written, when any source it cites is more restricted than the log's target (the subject record, FR-012), in scope or in sensitivity level; the same rule as a failed source applies, except that no "denied" entry or alert is raised, because the user may open the source, and no entry of any kind holds that source's identifier. The same rules MUST apply at generate, at **Mark reviewed** and at **Export** (there is no save or reopen, FR-019). (src: FS-BRF-04, FS-AIG-03, FS-ACC-06, §8.6 steps 4 and 5, §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; F-019 FR-004; design system §12.2; **Decision SF1-F030** B2; **Decision SF2-F030** N1) — Story 3 scenarios 2 to 4; Story 4 scenarios 9, 12.
- **FR-011**: **Source** — The pack MUST show the status "AI draft" until a person marks it Reviewed. **Mark reviewed** MUST be offered only to a user with the create right (FR-033), only when no AI line is left unconfirmed and only when the pack has a source. (src: FS-BRF-05, §9.4 S15 @ FS v1.5; manifest decision 1; Q2; **Decision SF1-F030** B1(b)) — Story 3 scenarios 5, 9.
- **FR-012**: **Decision SF1-F030** B4 — Each AI line MUST give an AI Suggestion log entry when proposed (action empty), and a further entry when confirmed (`accepted`), edited (`edited`) or removed (`rejected`); no entry is changed. The entry's target MUST be the subject record and it takes that record's scope. An AI line MUST be shown, and its entry written, only when every source it cites is no more restricted than that target, in scope and in sensitivity level (N1); otherwise the line is left out and no entry holds that source's identifier. For a meeting, which has no hub record, each AI line is written about one matched invitee and targets that person (A-15). The entry MUST hold the person, the time, the action and the line's source references, and **never AI text**, neither proposed nor edited. Writing it MUST NOT give anyone a new right: it is written as the signed-in user under their create right, which needs the schema change of OI-11 for an Engager. If an entry cannot be written, its line MUST NOT be shown or confirmed. (src: FS-AIG-04, §5.2 AI Suggestion @ FS v1.5; NFR-SEC-L01 @ NFR v1.5; F-019 coverage row FS-AIG-04; RN-5; **Decision SF2-F030** N1) — Story 3 scenario 6; Story 4 scenario 12.
- **FR-013**: **Source** — The Evidence review panel MUST show the count of lines from records and of AI lines still to confirm, and take the person to them. The message-guard comparison MUST NOT be built; its place in the panel is kept for FS-R2-21. (src: design system §12.2; FS-R2-21 (Release 2) @ FS v1.5; Q5) — Story 3 scenario 8.

**Access (FS-ACC, NFR-RF, NFR-AI)**

- **FR-014**: **Source** — The pack MUST be made as the signed-in user from only the records and documents that user may open, and every AI line MUST come through F-019's checked route as that user. Nothing MUST show the content, title, count or existence of a record the user may not open. The hub administrator, the compliance reviewer and the UST support administrator (elevated or not) MUST get no **Brief me** and no pack. (src: FS-ACC-03, FS-ACC-04, FS-ACC-06, FS-ACC-10, D12 @ FS v1.5; NFR-AI-05 @ NFR v1.5; F-019 FR-004; F-006 FR-006) — Story 4 scenarios 1, 2; Story 2 scenario 4.
- **FR-015**: **Source**, with A-07 for the column-profile holder — No pack and no export, for any user, MUST contain a planted opinion marker or a value of notes, sentiment, stakeholder views or relationship comment. The one hidden value a pack may show is the Cooling or At risk status point, to a column-profile holder only (FR-007); it MUST NOT be sent to the assistant. No canary MUST appear to a user outside its scope or clearance. (src: FS-ACC-05 @ FS v1.5; IT-30, IT-32, IT-34, SIM-DAT-06 @ SIM v1.5; F-019 Decision SF1, SF2) — Story 4 scenarios 3, 4.
- **FR-016**: **Source** — AI-suggested insights MUST state only what their source records say, and MUST NOT give any opinion, rating, ranking, prediction or sentiment about a person beyond the records. Text in records and documents MUST be treated as data: an instruction in a source MUST NOT change the pack. (src: FS-BRF-07, BRU-14 @ FS v1.5; NFR-AI-04, NFR-AI-08 @ NFR v1.5; F-028 FR-015, FR-020) — Story 4 scenarios 5, 7.
- **FR-017**: **Source** — **Brief me**, the briefing page and exports MUST be added as surfaces to F-006's ring-fencing test pack and F-043's Retail-side probe, and both MUST run in the simulated suite. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5) — Story 4 scenario 8.

**Reviewing and exporting (FS-BRF-05, FS-BRF-06, FS-ACC-02)**

- **FR-018**: **Source**, with Q2 — The hub's service, not the browser, MUST decide that a pack is Reviewed: only when every AI line in it was confirmed (or removed), the pack has a source and the user holds the create right. The service MUST print the reviewer and date, and the page and the file MUST show what the service printed. A browser's claim that a pack is Reviewed, or that a line is confirmed, MUST NOT be accepted. Marking Reviewed MUST unlock **Export**. It MUST store nothing but the log entries of FR-012 and FR-034. Leaving the page MUST warn that the pack will not be kept. (src: FS-BRF-05 @ FS v1.5; manifest decision 1; Q2; **Decision SF1-F030** B3; **Decision SF2-F030** fixes) — Story 5 scenarios 1, 2, 11.
- **FR-019**: **Decision SF1-F030** B3 — The hub MUST NOT save a briefing pack in this build: no `srih_briefingpack` or `srih_briefingsource` row is written and no list of past packs is offered. Reason: RN-1. If saving is added later, it MUST meet all of: only the maker reads it on every route (record doors, change feed, search, AI sources, export, and the store itself); its scope comes from **all** its sources by F-006 Decision D1 (`network-and-retail-facing` when both); a pack with no sources cannot be saved; only a user with the create right saves; sources are re-checked on every open; a retired or replaced position is dropped with a note; and the schema change of OI-12 is approved. (src: FS-ACC-04 @ FS v1.5; NFR-SEC-A10 @ NFR v1.5; MS-17; Q7 (confirmed, SF2-F030)) — Story 5 scenarios 1, 10.
- **FR-020**: **Source**, with Q2 and Q4 — Only a Reviewed pack MUST be exportable, to Word and to PDF. At the moment of export the hub MUST read every source again as the user and re-check the export right (FR-033). It MUST drop each line with a source that fails (FR-010 for AI lines), each "From records" line that no longer matches what the records say, and each quoted position that is no longer the current approved version, saying in the file and on the page that lines were left out and, for a position, that it changed. The file MUST NOT take a "From records" line's wording, or any line's sources, from the browser. AI wording MUST come from the browser only as the confirmed text of lines the service produced; the service MUST refuse any other AI wording. The service MUST refuse to export a pack it has not itself found Reviewed (FR-018), whatever the browser says. It MUST hold every section, each line's label and source (title, and hub link where FR-036 gives one), the status with reviewer and date, the time frame and role filter, the sensitivity marking (FR-035) and the "SIMULATED DATA" marker on every page. The file MUST go only to the person who asked, as a download; the hub MUST keep no copy and send it nowhere. (src: FS-BRF-05, FS-BRF-06, FS-ACC-02, FS-POS-06, BRU-12, D12, D20 @ FS v1.5; SIM-PRN-08 @ SIM v1.5; BI-19 @ BI 1.0; Q2, Q4; **Decision SF1-F030** B1(a), B2; **Decision SF2-F030** fixes; A-13) — Story 5 scenarios 2 to 4, 8, 11; Story 4 scenario 9.
- **FR-021**: **Source** — Every export MUST be logged with user, time, subject and the records drawn on, and MUST reach the security monitoring tool as an export event. A refused export or review MUST be logged as a refused request. (src: FS-ACC-08 @ FS v1.5; NFR-SEC-L01, NFR-SEC-D05 @ NFR v1.5; IT-19 @ SIM v1.5) — Story 5 scenarios 4, 5, 7.
- **FR-022**: **Source** — The hub MUST keep no AI line text after the page is left; the assistant platform's 90-day rule (F-028 FR-022) covers what it holds. NFR-AI-13's "saved by the user as a briefing" exception does not arise, because nothing is saved. (src: NFR-AI-13 **[Proposed]** @ NFR v1.5; D12 @ FS v1.5) — Story 5 scenario 10.
- **FR-033**: **Source**, with **Decision SF1-F030** B1 — Rights by action MUST be those F-006 already enforces; this feature adds none. *View*: anyone with a business role may generate and read a pack. *Create*: **Mark reviewed**, **Confirm**, **Edit**, **Remove** and AI lines are offered only to a user whose role holds the create right (Engager, Relationship Owner, S&E Lead, Data Steward); an Executive or Approver is not offered them and the service refuses them. *Export*: a pack may be exported only if **every record it draws on** (subject, sources, and the links, assignments and assessments behind a line) is within the user's export right. For an Engager that is only records they are responsible for; a record with no responsible person is not theirs, so an Engager's exportable pack will usually be thin. Otherwise the export MUST be refused with a plain message naming no person and no record. (src: FS-ACC-01, FS-ACC-02, §2.2, FS-DM-08 @ FS v1.5; F-006 FR-004; Q9, Q10 (confirmed, SF2-F030)) — Story 3 scenario 9; Story 5 scenarios 5 to 7.
- **FR-034**: **Source** — Generating, marking Reviewed and exporting MUST each log, as F-006 FR-016 sets (one entry per request), every read of a Ministerial – restricted record, every read of a record in a ring-fenced scope and every return of a status rating. (src: FS-ACC-08 @ FS v1.5; F-006 FR-016; **Decision SF1-F030** fixes) — Story 4 scenarios 10, 11.
- **FR-035**: **Source** — The pack page MUST show the sensitivity badge (lock icon and level name) of the **highest** sensitivity among the records the pack draws on, and every page of a Word or PDF file MUST carry the same level in words. (src: FS-ACC-04, §9.3, §9.5 @ FS v1.5; NFR-SEC-D03 @ NFR v1.5; **Decision SF1-F030** fixes) — Story 5 scenarios 3, 9.
- **FR-036**: **Decision SF1-F030** B7 — **Open source** depends on the features that own the record pages: F-014 for people and organisations (merged), F-016 for interactions, F-021 for commitments, F-022 for issues and positions (a position version opens its position) and F-023 for risks. This feature MUST NOT build a read-only source view of its own. Until a kind's page exists (and for an assessment or relationship assignment until a page shows it), its citation MUST be shown without a link and marked "No page yet"; the Source preview still shows it. (src: FS-BRF-04, FS-BRF-07 @ FS v1.5) — Story 3 scenarios 1, 7.

- **FR-037**: **Decision SF2-F030** N2 — When no AI line is shown in Relationship history, the section MUST show "From records" lines built by the service from the same interactions the reader may open in the time frame and role filter (confirmed ones only, FR-008): the first and the latest contact, and a count by interaction type. Each line MUST show its sources (the interactions counted). The counts MUST be taken after access filtering, so no number hints at an interaction the reader may not open. "None recorded" MUST appear only when the reader may open no interaction in the time frame (or the FR-006 table gives no path). The causes are: the reader is an Executive or Approver (Q10); AI is switched off or the mode is Off (FR-023); the assistant is down, slow, busy or returns bad data (FR-024); every AI line left out by the FR-010 log rule or a failed source. No other change is made to the pack when a cause applies. (src: FS-BRF-02, FS-ACC-04, FS-AIG-06 @ FS v1.5; **Decision SF2-F030** N2) — Story 1 scenario 12; Story 3 scenario 9; Story 4 scenario 12; Story 6 scenarios 1, 3.

**AI controls and faults (FS-AIG)**

- **FR-023**: **Source** — Briefing summaries and insights MUST be an AI-enabled field with its own AI Field Mode (Off or Suggest, default Suggest; Auto refused). With AI switched off or the mode Off, the pack MUST show every "From records" line (Relationship history included, FR-037), write no AI line, send nothing to the assistant and say AI summaries are switched off. (src: FS-AIG-01, FS-AIG-02, FS-AIG-06 @ FS v1.5; manifest decision 1; F-019 FR-018, FR-019) — Story 6 scenarios 1, 2.
- **FR-024**: **Source** — If the assistant is down, too slow, busy or returns bad data, the pack MUST show every "From records" line (Relationship history included, FR-037), MUST NOT show a partial AI line, and MUST say AI summaries are unavailable and to try again later. Every other page MUST keep working. (src: NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123, SIM-MCK-05 @ SIM v1.5; F-019 FR-008 to FR-010) — Story 6 scenarios 3, 4.
- **FR-025**: **Source** — Nothing in this feature MUST send a pack, a line or an export to any person or system outside the hub; the only way out is the person's own download. (src: FS-AIG-05, BRU-12, D20 @ FS v1.5; BI-19 @ BI 1.0; IT-127 @ SIM v1.5) — Story 5 scenario 4.
- **FR-026**: **Source** — Each pack request MUST carry one request identifier from the web app to every mock it reaches, and through the backend-for-frontend only. (src: D14 @ FS v1.5; NFR-INT-06 @ NFR v1.5; SIM-MCK-12, IT-47 @ SIM v1.5) — Story 1 scenario 8.

**Synthetic test data (brief; SYN §9, §12)**

- **FR-027**: **Source** — Every briefing subject's expected pack MUST be in the answer key. The **briefing test users** are F-019 Q3's four (a Network engager at Sensitive with the column profile, an executive in both scopes without it, a Retail-facing engager at General, the hub administrator) and, added here, an S&E lead in both scopes (A-14). The key MUST give, for each of them, with the default filters and with the subject's non-default filter case, every section's lines, each line's label and sources, and the sections that say "None recorded". For Relationship history it MUST give, for each user and filter, whether AI lines or "From records" lines are expected and, for the latter, the first and latest contact and the count by interaction type, for each cause in FR-037 (Executive or Approver, AI off or mode Off, assistant down, every line left out by FR-010's log rule), and the expected absence of any log entry holding a source that fails the log rule (N1). The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3) — Story 7 scenario 2.
- **FR-028**: **Source** — The assistant seed MUST hold, built from the answer key, the agreed AI summary and insight lines with their sources, keyed by briefing subject, test user and **filter case** (time frame and role filter). (src: SYN-SEED-06 @ SYN v1.3) — Story 7 scenario 3.
- **FR-029**: **Source** — Extending the generator MUST give a new pack version, a minor increase of the base branch's version when the plan starts; every seed MUST be re-derived by script in the same change and record the new version; every existing mock's start-up test MUST pass. New text MUST name only invented people and organisations, pass name screening, and be written at build time under waiver WVR-002. No test data MUST be written by hand. (src: SYN-SEED-01, SYN-SEED-04, SYN-GEN-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; manifest decisions 4, 5; brief) — Story 7 scenarios 4, 5.
- **FR-030**: **Source**, with **Proposal** P-02 for the counts no source sets — The pack generator MUST be extended, by script, so that the pack holds:
  - one briefing subject of each record kind: a person, an organisation (with a child organisation and people who have records of their own) and an issue;
  - across the subjects: at least one open commitment past its due date, one latest assessment rated Cooling and one rated At risk, one position whose next review date has passed, one position with a current approved version and also a draft, an in-review and a retired version, one open risk with the escalation flag, and confirmed interactions both inside and outside the last 6 months;
  - links with at least two different "Stakeholder" side roles on the same subject, so the role filter changes the result;
  - a subject with at least one section that must say "None recorded";
  - a subject with related records in more than one scope and sensitivity level, including at least one canary, one planted opinion marker, one hidden-field value, one unverified person, one draft interaction and one injection trap;
  - at least one subject an Engager test user may export (every record theirs) and one they may not;
  - a General person with at least one Sensitive interaction the test users may open, so a summary would cite it (N1), and a subject where every candidate AI line fails the log rule; and, for Relationship history from records, interactions of at least two types, both inside the time frame, and one the General-only test user may not open, so counts differ by reader;
  - **after F-018 merges**: the upcoming meeting 3 days after T in the calendar of a seeded user who has opted in, with invitees who are register people and at least 22 months of confirmed history behind its main stakeholder (SYN §6.1 A8, §9.4, §12.1 step 10); a seeded user who has not opted in, with an upcoming meeting that must not be read; an invite whose invitees match no person the asking user may open; and an invite with an unverified match and a shared work email.

  No saved pack is seeded (FR-019).

  A test MUST count each minimum, with the fault fixtures excluded, and fail if any is short. (src: FS-BRF-01 to FS-BRF-07, FS-POS-06, BRU-06 @ FS v1.5; SYN §6.1, §9.4, §12.1 step 10, §12.2, SYN-CHK-19 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07 @ SIM v1.5; brief) — Story 7 scenarios 1, 6.

**Screen and accessibility (FS §9, NFR-UX)**

- **FR-031**: **Source**, with Q5 — The briefing page MUST follow design system §12.2: a header with serif headline, title, date and time, status pill, sensitivity badge, **Preview** (secondary) and **Export**; the "In this brief" section list; the briefing document with a serif title, "From records" and "AI draft" rows, numbered citations and Open commitments as a table; and the side panel with Evidence review and Source preview. **Preview** shows the pack on screen laid out as the file would be, read only, and makes no file (A-16). **Dropped from §12.2**: the version badge (a pack is not saved, so it has no versions); the message guard (its "needs review" banner, "Draft statement" against "Approved position" and "Use approved wording"; FS-R2-21); the section names Purpose, People and role context, Key talking points and Sources, replaced by the seven sections of FS-BRF-02 and Points to note. **Renamed**: "Export draft" becomes **Export**, because no draft may be exported (Q2). It MUST use the shared components and tokens. Screenshots at 1440 × 900 and 390 × 844 MUST be reviewed against the pattern before G5. (src: §9.4 S15 @ FS v1.5; design system §12.2, §12.5, §13; Q5) — Story 5 scenario 9; Story 8 scenarios 4, 6.
- **FR-032**: **Source** — Every step of briefing MUST work by keyboard with a visible focus indicator; labels and status MUST be read as words by screen readers; the page MUST follow the three widths of FS §9.7; its fixed text MUST be plain English at about a Year 8 level; and every message MUST say what happened and what to do next. The automated accessibility check MUST report no WCAG 2.1 AA violation on the page. (src: NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09, NFR-UX-10 @ NFR v1.5; FS §9.7 @ FS v1.5) — Story 8 scenarios 1 to 3, 5.

### Non-Functional Requirements

- **NFR-001**: A briefing pack is ready within 2 minutes of the request for 90% of requests (NFR-PERF-06, **[Proposed]**); with review, under 5 minutes (FS §11). In this feature a quick check times each briefing subject's pack once at normal mock speed; the 90% measurement moves to the end-to-end pass before F-036. (src: NFR-PERF-06 @ NFR v1.5; FS §11 @ FS v1.5; **Decision**, product owner, 7 Dec 2026, WVR-PERF-01 in draft)
- **NFR-002**: The briefing page meets WCAG 2.1 AA, checked automatically here; the independent audit is F-036's. (src: NFR-UX-01 @ NFR v1.5)
- **NFR-003**: No AI processing outside Australia: the assistant stays in simulated mode until its processing location is recorded as Australia (F-019 FR-015). (src: NFR-AI-01 @ NFR v1.5; BI-13 @ BI 1.0)
- **NFR-004**: This feature's simulated suite, browser tests included, passes with no Microsoft tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5)

### Key Entities

- **Briefing pack**: subject, time frame, role filter, lines, status (AI draft, Reviewed). It exists only on the person's page and in a file they download. The tables `srih_briefingpack` and `srih_briefingsource` are not written in this build (FR-019).
- **Briefing subject**: what the pack is about: a person, an organisation, an issue or, after F-018, an upcoming meeting in the user's own calendar.
- **Line**: one statement in a section, labelled "From records" or AI ("AI draft" until confirmed), with one or more sources.
- **Point to note**: a line in the last section: overdue commitment, Cooling or At risk status, position due for review, or AI-suggested insight.
- **AI Suggestion log entry** (existing table): one per AI line action; target record, action, person, time and source references; no text.
- **Briefing AI field mode**: the AI Field Mode setting row for briefing summaries (F-019).
- Reused without change: person, organisation, issue, risk, position and version, commitment, interaction, link and role, assessment, calendar event, export security event, canary, planted opinion marker, injection trap, answer-key entry.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every briefing subject, each briefing test user and both filter cases, the pack shown matches the answer key exactly (100%): sections, lines, labels and sources.
- **SC-002**: 100% of lines show a source; 100% of sources whose page exists open it and the rest are marked "No page yet"; 0 AI lines are shown with any source the user may not open.
- **SC-003**: 100% of AI lines show "AI draft" until confirmed; 0 packs can be marked Reviewed or exported while an AI line is unconfirmed.
- **SC-004**: 0 canaries reach a user outside their scope or clearance, 0 planted opinion markers or notes, sentiment, stakeholder-view or comment values appear in any pack or export, and 0 status points reach a user without the column profile.
- **SC-005**: 0 lines on screen or in a file quote a draft, in-review or retired position version.
- **SC-006**: 100% of AI line actions have an AI Suggestion log entry and 0 entries hold AI text; 100% of exports give one export event at the security monitoring mock.
- **SC-007**: With AI switched off, the mode Off or each assistant fault mode on, 100% of packs show every "From records" line and the matching message, and 0 partial AI lines are shown.
- **SC-008**: Each Word and PDF export holds 100% of the lines that passed the export check, with labels and sources, the status, the sensitivity marking and the "SIMULATED DATA" marker; 0 copies are kept by the hub and 0 are sent anywhere.
- **SC-009**: Before F-018 merges, 0 calendar events are read for anyone; after it, 0 for a user who has not opted in.
- **SC-010**: Each briefing subject's pack is ready within 2 minutes in the quick check at normal mock speed; the 90% measurement is in the end-to-end pass.
- **SC-011**: Every minimum in FR-030 due at that point is met with the fault fixtures excluded, and 100% of briefing subjects have an answer-key entry for each test user and filter case.
- **SC-012**: The automated accessibility check reports 0 WCAG 2.1 AA violations on the briefing page, and a keyboard-only walk-through of Stories 1, 3 and 5 completes at each of the three widths.
- **SC-013**: A reviewer can match the briefing page's screenshots at 1440 × 900 and 390 × 844 to design system §12.2 less the parts FR-031 drops.
- **SC-014**: 100% of exports and reviews by a user without the right are refused with no file, and the refusal message names no person and no record.
- **SC-015**: 100% of generate, review and export requests that read a restricted or ring-fenced record give an access log entry, and 0 briefing pack rows are written.

## Assumptions

Listed with owners in "Assumptions and proposals" below: A-01 to A-17, P-01 and P-02, and the four defaults Q7 to Q10, confirmed by Decision SF2-F030.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-BRF-01 (stakeholder, organisation, issue) | FS v1.5 | Partial | FR-001; Story 1 scenario 1 | Issue-page button waits for F-022's page; chooser until then |
| FS-BRF-01 (calendar invite) | FS v1.5 | Carried until F-018 merges | FR-002, FR-003; Story 2 | Needs F-018's opt-in (OI-F030-01) |
| FS-BRF-02 | FS v1.5 | Covered | FR-005, FR-006, FR-037; Story 1 scenarios 3, 4, 10, 11, 12; SC-001 | Link paths A-11, to confirm; thin organisation pack (RN-2) |
| FS-BRF-03 | FS v1.5 | Covered | FR-004; Story 1 scenarios 2, 6 | - |
| FS-BRF-04 | FS v1.5 | Covered (simulated) | FR-009, FR-010; Story 3 scenarios 1 to 4; SC-002 | Real assistant output IT-17 is sandbox only (person) |
| FS-BRF-05 | FS v1.5 | Covered | FR-011, FR-018, FR-020; Story 3 scenario 5; Story 5 scenarios 1 to 3; SC-003 | Export of an unreviewed draft not offered (Q2, manifest decision 1); FS O21 stays open with the client |
| FS-BRF-06 | FS v1.5 | Partial | FR-020, FR-021, FR-033; Story 5 scenarios 3 to 7, 11; SC-008 | Executives and Approvers hold the export right (FS §2.2) but cannot export, because they cannot mark a pack Reviewed (B1(b) with Q2; RN-4). No records-only export option is added here; a later decision is OI-14. Engagers can export only packs of records they are responsible for (Q9) |
| FS-BRF-07 | FS v1.5 | Partial | FR-007, FR-016, FR-036; Story 1 scenario 5; Story 3 scenario 7; Story 4 scenario 5 | "Every point opens its source" waits for the pages of F-016, F-021, F-022, F-023 and a page showing assessments |
| FS §8.6 steps 1 to 6 | FS v1.5 | Partial | FR-001 to FR-020; Stories 1 to 5 | Invite entry waits for F-018 |
| FS §9.3 (Briefings), §9.4 S1 tile, S4, S5, S9, S15, S20, §9.5, §9.7 | FS v1.5 | Partial | FR-001, FR-002, FR-009, FR-010, FR-031, FR-032, FR-035; Stories 1, 2, 8 | S9 issue page is F-022's; S20 switch is F-018's |
| FS §11 (Briefing time; AI trust) | FS v1.5 | Partial | NFR-001; Story 1 scenario 9; SC-002, SC-010 | Quick check here; 90% and the five-minute measure with review are in the end-to-end pass and F-036 |
| FS-POS-06 | FS v1.5 | Covered for briefs | FR-008; Story 1 scenario 7; SC-005 | Positions are F-022's |
| FS-ACC-01, FS-ACC-02 | FS v1.5 | Covered for the briefing surface | FR-033; Story 3 scenario 9; Story 5 scenarios 5 to 7; SC-014 | Rights table is F-006's; none added |
| FS-ACC-03, 04, 05, 06, 09 | FS v1.5 | Covered for the briefing surface | FR-010, FR-014, FR-015, FR-020; Story 4 scenarios 1 to 4, 9 | Rules are F-006's; service checks F-019's |
| FS-ACC-08 | FS v1.5 | Covered for briefings | FR-021, FR-034; Story 4 scenarios 10, 11; Story 5 scenario 4 | Hub log F-006, F-008 |
| FS-ACC-10 | FS v1.5 | Covered (refusal) | FR-014, FR-033: support administrators get no **Brief me**, elevated or not; Story 4 scenario 1 | Elevation itself is F-009's |
| FS-DM-04, FS-DM-05 | FS v1.5 | Applied | FR-004; Story 1 scenario 6 | - |
| FS-DM-08 | FS v1.5 | Applied | FR-033; Story 5 scenarios 5, 6 | - |
| FS-COM-01 | FS v1.5 | Used (read only) | FR-006 (owner, due date in Open commitments); Story 1 scenario 3 | Creating commitments is F-021's |
| FS-COM-03 | FS v1.5 | Covered for briefs (overdue flag only) | FR-007; Story 1 scenario 5 | Reminders and red flags in other views are F-021's |
| FS-RSK-01, FS-RSK-02 | FS v1.5 | Used (read only) | FR-006 (rating, escalation flag); Story 1 scenario 3 | Registering and escalating are F-023's |
| FS-PRI-01 | FS v1.5 | Used (read only) | FR-007; Story 1 scenario 5 | Recording assessments is F-025's |
| FS-POS-02 | FS v1.5 | Used | FR-006 (issue column); Story 1 scenario 11 | The issue-to-interaction link is F-022's |
| FS-CAP-02, FS-CAP-03 (opt-in and work-email match, for invites) | FS v1.5 | Carried until F-018 merges | FR-002, FR-003; Story 2 | Opt-in, log and check before each call are F-018's; reading is F-017's connector |
| FS-AIG-01, 02, 06 | FS v1.5 | Covered for briefings | FR-023; Story 6 scenarios 1, 2 | Controls built by F-019; admin screen F-034 |
| FS-AIG-03 | FS v1.5 | Covered for briefings | FR-010 | Carried here from F-019 |
| FS-AIG-04 | FS v1.5 | Covered for briefings | FR-012; Story 3 scenario 6; SC-006 | Carried here from F-019 |
| FS-AIG-05 | FS v1.5 | Covered for briefings | FR-025 | Full IT-127 run F-036 |
| BRU-03 | FS v1.5 | Covered by keeping nothing | FR-018, FR-019; Story 5 scenario 10 | No stored draft exists |
| BRU-04, 06, 12, 14 | FS v1.5 | Covered for briefings | FR-008, FR-016, FR-025 | O8 open (OI-04) |
| FS §5.2 Briefing Pack and Briefing Source tables | FS v1.5 | Out of scope | FR-019; Q7 | Saving dropped (RN-1); carried by OI-12 |
| D2, D5, D12, D14, D20 | FS v1.5 | Applied | FR-002 to FR-004, FR-014, FR-020, FR-025, FR-026 | - |
| FS O21 | FS v1.5 | Out of scope (open item) | Q2 | Client decides for later releases; this build follows manifest decision 1 |
| FS-R2-21 (message guard) | FS v1.5 | Out of scope | FR-013 | Release 2; place kept in the panel (Q5) |
| FS-R2-15 (AI drafting, outbound) | FS v1.5 | Out of scope | - | Release 2 |
| NFR-PERF-06 | NFR v1.5 | Partial | NFR-001; SC-010 | 90% measurement in the end-to-end pass (owner decision, 7 Dec 2026) |
| NFR-AI-01 | NFR v1.5 | Covered (blocking rule) | NFR-003 | Location recorded by a person (F-019 OI-02) |
| NFR-AI-04, 05, 08 | NFR v1.5 | Covered (simulated) | FR-014, FR-016; Story 4 | Sandbox evidence for the real assistant (OI-03) |
| NFR-AI-06 | NFR v1.5 | Covered on screen and in exports | FR-010, FR-020; SC-002 | 100-output sample F-036 |
| NFR-AI-07 | NFR v1.5 | Out of scope | - | Evaluation IT-38 is sandbox, F-036 |
| NFR-AI-09 | NFR v1.5 | Out of scope | - | Spend cap F-034 |
| NFR-AI-10 | NFR v1.5 | Partial | OI-05 | Any change to the assistant's instructions for briefing summaries is versioned under F-028's configuration; the plan decides whether one is needed |
| NFR-AI-11, 12 | NFR v1.5 | Out of scope (flagged) | Governance flags | Approvals are a person's |
| NFR-AI-13 | NFR v1.5 | Covered | FR-012, FR-022; Story 5 scenario 10 | REG-006 for the compliance owner (OI-06) |
| NFR-AVL-10 | NFR v1.5 | Covered for briefings | FR-023, FR-024; Story 6 | - |
| NFR-PRV-03 | NFR v1.5 | Carried until F-018 merges | FR-002; Story 2 scenarios 2, 7; SC-009 | Opt-in is F-018's |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered for the briefing surface | FR-017; Story 4 scenario 8 | - |
| NFR-SEC-L01, NFR-SEC-D05 | NFR v1.5 | Covered for briefings | FR-012, FR-021, FR-034 | Mass-export alert threshold is F-008's; one pack is not bulk |
| NFR-SEC-D03 | NFR v1.5 | Covered for briefings | FR-035; Story 5 scenarios 3, 9 | Classifying records is F-006's |
| NFR-SEC-A10 | NFR v1.5 | Applied | FR-019 (why nothing is saved) | - |
| NFR-UX-01, 03 to 07, 09, 10 | NFR v1.5 | Covered for the briefing page | FR-031, FR-032; Story 8 | Independent audit F-036 |
| NFR-UX-02 | NFR v1.5 | Partial | FR-032 | Real Teams and Edge runs are a person's |
| NFR-INT-02, 06, 09, 11 | NFR v1.5 | Covered | FR-026; NFR-004 | Nothing set live |
| NFR-ARC-01 | NFR v1.5 | Covered | FR-020 | No hub copy of exports |
| IT-17 | SIM v1.5 | Carried until F-018 merges | Story 2 scenario 3; FR-003 | Then simulated; real assistant sandbox only (person) |
| IT-19 | SIM v1.5 | Covered for exports | FR-021 | - |
| IT-30, IT-32, IT-34, IT-35 | SIM v1.5 | Partial | FR-015, FR-017 | Briefing part; sandbox for evidence |
| IT-37 | SIM v1.5 | Partial | FR-016, FR-030 | Trap in a briefing source here; real assistant sandbox only |
| IT-47, IT-123 | SIM v1.5 | Covered for briefings | FR-024, FR-026 | - |
| IT-127 | SIM v1.5 | Partial | FR-025 | Full run F-036 |
| SIM-PRN-08 | SIM v1.5 | Covered for exports | FR-020 | Roadmap X15 (watermark on every export) is met for briefings by this rule |
| SIM-DAT-06, SIM-DAT-07, SIM-MCK-05, SIM-MCK-12, SIM-MCK-14, SIM-ENV-05 | SIM v1.5 | Used | FR-015, FR-016, FR-024, FR-026, FR-029; NFR-004 | - |
| SIM §8 step 10 | SIM v1.5 | Carried until F-018 merges | Story 2 | Showcase runs in sandbox (person) |
| SIM-DAT-05 (24 months of history) | SIM v1.5 | Used | FR-004 (longest time frame), FR-030; Story 1 scenario 6 | The history itself is the pack's |
| SYN §6.1 A8; §9.4 (meeting ready for Brief me); §12.1 step 10 | SYN v1.3 | Carried until F-018 merges | FR-030 (after F-018); Story 2 | - |
| SYN §6.1 A7; §12.2 FS-BRF row | SYN v1.3 | Covered | FR-030; Story 7 | Invite cases wait for F-018 |
| SYN §9.2 "Briefing packs already generated: 20" | SYN v1.3 | Out of scope (open item) | - | Pilot pack volume (OI-07); nothing is saved in this build (FR-019) |
| SYN-KEY-01, 04, 06; SYN-SEED-01 to 06; SYN-GEN-04; SYN-CHK-19; SYN-TIM-01 | SYN v1.3 | Covered | FR-027 to FR-030; Story 7 | - |
| BI-01, BI-16, BI-17, BI-18, BI-19 | BI 1.0 | Covered for briefings | FR-005, FR-010, FR-011, FR-014, FR-025 | - |
| Manifest decisions 1, 2, 4, 5 | BASELINE-MANIFEST | Applied | FR-011, FR-018, FR-020, FR-023, FR-029 | - |
| Roadmap F-030 notes (F-014 hand-off; F-019 FS-BRF-04) | Roadmap | Covered | FR-001, FR-010 | - |
| Roadmap X4, X7, X14 (proposed differentiators) | Roadmap | Out of scope | - | Proposals, not scope until a gate takes them. X7 is partly met by FR-020's re-check at export; X14 needs F-018's calendar match |
| Design system §12.2 (owner concept screen) | design-system.md v2 (F-051 branch) | Partial | FR-009, FR-013, FR-031; Story 5 scenario 9; Story 8 scenario 6 | Dropped parts listed in FR-031 |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager | Brief me; confirm, edit, remove; mark Reviewed; export only when every record drawn on is theirs | Their own scopes and clearance |
| Relationship owner, S&E lead, data steward | Brief me; confirm, edit, remove; mark Reviewed; export | Their own scopes and clearance |
| Executive, approver | Brief me and read a records-only pack, with Preview; no AI lines, no review, no export (FR-033) | Their own scopes and clearance |
| Hub administrator | Sets the briefing AI field mode through the existing settings (F-019) | Configuration only; no Brief me, no pack (F-006 FR-006) |
| SRIH Compliance Reviewer | Reads the access log and export events | Audit and access reports only; no business record, so no AI Suggestion log entry (F-006 FR-006) |
| UST support administrator | Nothing, elevated or not | None for briefing (FS-ACC-10) |
| Hub developer and test author | Builds against the mocks; reads the answer key | Synthetic data only |
| A person running the sandbox suite | Runs IT-17 with the real assistant | Simulation tenant accounts only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Briefing pack on screen (lines, filters, status) | Highest sensitivity of the records drawn on (FR-035) | New content, never stored | Yes: names government people and their roles |
| Status rating point | `opinion` | Existing field, read only; column-profile holders only (FR-007) | Yes |
| AI-written lines (summary, insights) | As the pack; never from `opinion` | New content, never stored by the hub | May name people; facts from records only (FR-016) |
| AI Suggestion log entries for briefing lines | References and action only (`general`; user `general-personal`) | Existing table, new use; needs OI-11 | Names the acting user |
| Export file (Word, PDF) | As the pack | New, not stored by the hub | As the pack |
| Access log entries for pack reads | `security` | Existing (F-006) | Names the user |
| Export security event | `security` | Existing event type (F-008) | Names the user |
| Calendar invite data used (subject, time, invitees' work emails) | `general-personal` | Existing (F-017), read only | Yes: work emails only (BRU-13) |
| Briefing AI field mode setting row | `general` | New setting row in an existing table | No |
| New synthetic subjects, cases and answer-key entries | Synthetic | Generated by script | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Read and write as the user | Read the subject's records; write AI Suggestion log entries (references only). No briefing pack row | Per record; `opinion` only the status point (FR-007) | MVP (existing; simulated only) |
| SYS-009 Copilot Studio assistant | CON-11 (F-019) | Out: request for summary and insights of named records; in: lines with sources | Record identifiers, filter and request id out, never record content (OI-02); AI lines with citations in | general to restricted; no `opinion` | MVP (not set live; simulated only) |
| SYS-021 Outlook calendar | CON-03 (F-017) | Read as the user, own calendar, opt-in only; **only after F-018 merges** | Upcoming events: subject, time, invitees' work emails | general-personal | MVP (existing; simulated only) |
| SYS-011 Security monitoring tool | CON-13 | Out (F-008's event path) | Export events | security | MVP (existing) |
| SYS-001 Microsoft Entra ID | CON-01 | Token | The user's identity on each call | general-personal | Existing (F-004) |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-06 | Pack ready within 2 minutes for 90% [Proposed]; measured in the end-to-end pass |
| NFR-AI-01 | AI processing stays in Australia |
| NFR-AI-04, NFR-AI-05 | AI draws only on records the user may open |
| NFR-AI-06 | Every AI line labelled and sourced, on screen and in exports |
| NFR-AI-08 | Injection traps in sources do not change the pack |
| NFR-AI-10 | Any change to assistant instructions is versioned |
| NFR-AI-11, NFR-AI-12 | AI approvals: flagged for a person |
| NFR-AI-13 | The hub keeps no AI text; nothing is saved as a briefing |
| NFR-SEC-D03 | The pack and its files carry the sensitivity level |
| NFR-SEC-A10 | Team ownership is why packs are not saved |
| NFR-AVL-10 | Pack still works when AI is down; user told |
| NFR-PRV-03 | Calendar read only on opt-in, own account |
| NFR-RF-01, NFR-RF-04 | Briefing surfaces join the ring-fencing pack and probe |
| NFR-SEC-L01, NFR-SEC-D05 | Exports, restricted reads, refusals and AI actions logged |
| NFR-UX-01, 03 to 07, 09, 10 | Accessible, responsive, plain page and messages |
| NFR-INT-02, 06, 09, 11 | Through the BFF; mocks only; sandbox is evidence |
| NFR-ARC-01 | No hub copy of exports |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The briefing page, Word and PDF exports and AI lines are new surfaces. Ring-fencing and residency assessment (D14) before G3; they join the ring-fencing pack and the Retail-side probe (FR-017). |
| Scores, ranks, profiles or records opinion about a person | Yes | A pack gathers what the hub holds about named government people, shows Cooling or At risk status about them, and the AI writes summaries and insights about them. No new field about a person is added, and insights must not give opinions (FR-016). Privacy and automated-decision assessment (D12) before G3; `REG-003` and `REG-004` are candidates for the compliance owner. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08, SYS-009/CON-11, SYS-021/CON-03, SYS-011/CON-13, SYS-001/CON-01: all existing connectors with existing mocks. A briefing request to CON-11 may be a new operation on that connector and its mock (OI-02); its connector specification (F-019) is checked at plan. |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Every call goes through the BFF and a connector (FR-026). |
| Sends anything to a person or system outside the organisation | No | The only way out is the person's own download of a Reviewed pack (FR-020, FR-025). |
| Adds an AI behaviour, source or agent | Yes | AI-written relationship summaries and insights in briefing packs, with Confirm, Edit and Remove. AI approvals NFR-AI-11 (before Production, a person) and NFR-AI-12 (a person decides whether this counts as a new AI feature); review E09 (OWASP Top 10 for LLM applications, SC-25) before G3; threat model covering the briefing request at G3. Invented text is written at build time under WVR-002 (manifest decision 4). |
| Adds a licence, service or usage charge | Yes | Copilot Studio usage (LIC-004, `held: to_confirm`) is charged once the assistant is used in sandbox or live; each briefing adds assistant usage. Simulated mode adds no charge. Word and PDF output may need a library; the plan names it with an ADR if it is a new dependency. Cost model (D13) at plan. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy), `REG-004` (automated decision-making transparency: AI insights about people), `REG-006` (records kept and disposed: downloaded files and AI log entries), `REG-007` (engagement records as evidence), `REG-008` (accessibility). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Reused without rebuilding: F-019's ask route, source check, connector, assistant mock, AI switch, AI field modes and AI query entry; F-014's record pages and "Brief me" link; F-017's calendar connector; F-018's opt-in (Story 2); F-006's access decision; F-008's event path; F-003 and F-048's generator; F-043's probe; F-051's shared components when merged. | Tech lead | G3 |
| A-02 | Decided | The issue-page button is added when F-022 merges; until then FR-001's chooser (Decision SF1-F030 B7). | - | Decided |
| A-03 | Decided | The calendar opt-in is F-018's; Story 2 waits for it (Decision SF1-F030 B6). | - | Decided |
| A-04 | Withdrawn | It gave a saved pack a scope; nothing is saved (FR-019). | - | - |
| A-05 | Assumption | Only the invite's subject, time and invitees' work emails are used; its body is not read into the pack. | Product owner | G2 |
| A-06 | Assumption | A person may edit an AI line's wording; it keeps its sources and stays "AI draft" until confirmed. Record lines are not edited in the pack (the record is changed instead). | Product owner | G2 |
| A-07 | Assumption, confirmed as written (SF2-F030) | Notes, sentiment, stakeholder views and relationship comment appear in no pack, even for the column-profile holder. Status rating is also a hidden field (**Observed**: class `opinion`), but FS-BRF-07 requires the Cooling or At risk point, so a column-profile holder sees it, on screen and in their export; others do not. | Compliance owner | G2 |
| A-08 | Assumption | Below desktop width, the document shows first and the section list and side panel open on demand. | Product owner | G3 |
| A-09 | Assumption | Each **Brief me** makes a new pack; packs are not merged or updated in place. | Product owner | G3 |
| A-10 | Assumption | Cancelled, private and already-started meetings are not listed for briefing. | Product owner | G3 |
| A-11 | Confirmed as written (SF2-F030) | The table of FR-006 (Decision SF1-F030 B5), with "open" meaning not Done or closed. | Product owner | Decided |
| OI-13 | Open item (for the plan) | The service must know a pack is Reviewed and which AI lines it produced and the user confirmed, with nothing kept about the pack (FR-018, FR-019, D12). How it holds that (for example, a short-lived signed value that carries no pack text) is for the plan; it needs an ADR if it adds a store or a dependency. | Tech lead | G3 |
| OI-14 | Open item (for a later decision) | Executives and Approvers hold the export right but cannot export (RN-4; FS-BRF-06 Partial). Whether to offer a records-only export for them is not decided here and not built in this feature (SF2-F030). | Product owner | After this feature |
| A-12 | Assumption | A pack with no source cannot be marked Reviewed or exported (B3's "cannot be saved", applied to download only). | Product owner | G2 |
| A-13 | Assumption | At export, a "From records" line that no longer matches its records is left out rather than silently updated, because the person reviewed the earlier wording. | Product owner | G2 |
| A-14 | Assumption | An S&E lead is added to F-019's four test users, because none of the four can both review and export a full pack. | Product owner | G3 |
| A-15 | Assumption | For a meeting, each AI line is about one matched invitee, so its log entry has one target record. | Product owner | G2 |
| A-16 | Assumption | **Preview** is a read-only on-screen view of the file layout, offered at any status; it makes no file. | Product owner | G2 |
| A-17 | Assumption | An AI line whose references do not fit one log entry is not shown. | Product owner | G3 |
| Q7 to Q10 | Decided (SF2-F030, option A of each) | As in Clarifications and the Reviewer notes; options are in `clarifications-pending.md`. | Product owner (also security lead and compliance owner) | Decided |
| P-01 | Proposal | Upcoming meetings listed for briefing are those in the next 14 days. | Product owner | G3 |
| P-02 | Proposal | The minimums in FR-030 (one subject of each kind, one case of each point to note, one allowed and one refused Engager export) are the smallest set that tests every requirement; the Pilot pack's volumes are OI-07. | Product owner | G3 |
| OI-01 | Open item | FS O21 (whether an unreviewed draft may be exported) stays open with the client; this build follows manifest decision 1 (Q2). | Product owner (with client) | Before client release |
| OI-F030-01 | Open item | `features.yml` is the owner's: add F-018 to F-030's `depends_on`, for Story 2 only (Decision SF1-F030 B6). **Observed**: it lists only F-028. | Product owner | Before F-030 tasks |
| OI-F030-02 | Open item | The same file: record that **Open source** depends on F-016, F-021, F-022 and F-023 (B7). F-030 may be built first, showing "No page yet". | Product owner | Before F-030 tasks |
| OI-11 | Open item (for the plan) | `srih_aisuggestion` has no responsible person field (**Observed**), so an Engager's create-own right cannot cover a log entry. Adding it is a schema change: ADR and G3 change request. The store's rule for the `field` name of a briefing line is checked in the same change. | Tech lead; architect | G3 |
| OI-12 | Open item (only if saving returns) | `srih_briefingpack` has no reviewer or reviewed-on field, allows no extra property and limits `body` to 20,000 characters (**Observed**). Saving needs an ADR and G3 change request for these, and a rule that a pack too long to save is refused with a message, never cut. | Product owner; architect | Before saving is built |
| OI-02 | Open item (for the plan) | Asking the assistant for a summary and insights of named records is likely a new operation on F-019's route, connector contract and mock. F-019 FR-015 lets the connector send only the question text and request identifier, never a field from a hub record, so naming records (identifiers and filter only, never content) changes that rule. It is a public API change: ADR and G3 change request. | Tech lead; architect; security lead | G3 |
| OI-03 | Open item | Sandbox evidence for the real assistant (IT-17, IT-37) waits for the on-behalf-of exchange, the permission register entry, the processing location and the spend cap (as F-028 OI-03). F-030 is simulated only. | Product owner; security lead; cost owner | Before any sandbox run |
| OI-04 | Open item | FS O8 (unverified records in AI output: excluded or labelled). FR-008 excludes them from AI lines; Evoenergy S&E decides. | Product owner (with client) | Before client release |
| OI-05 | Open item (for the plan) | Whether the assistant needs new instructions for briefing summaries; if so they are added to F-028's versioned configuration (NFR-AI-10). | Tech lead | G3 |
| OI-06 | Open item | Whether REG-006 and REG-007 apply to downloaded packs and the AI log entries. | Compliance owner | G7 |
| OI-07 | Open item | SYN §9.2's 20 already-generated packs belong to the Pilot pack; a person names its carrier (as F-028 OI-05). | Product owner | Before F-036 |
| OI-08 | Open item | Glossary holds placeholders only; the terms below are taken from the baseline. | Term owners | Before G7 |
| OI-09 | Open item | NFR-AI-11 approval before Production and NFR-AI-12 review of this AI feature. | Product owner | G7 |
| OI-10 | Open item | Design system §12.2 is on the F-051 branch, not yet on the base. If F-051 changes §12.2 before merging, FR-031 follows the merged text. | Product owner | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Briefing pack, Brief me, Points to note, AI draft, Reviewed | Not listed (**Observed**: glossary holds placeholders only); names from FS v1.5 §5, §6.14, §8.6, §9.4 |
| From records, Evidence review, Source preview, In this brief | Not listed; names from design system §12.2 |
| Briefing subject, Line | Not listed; named here for clarity |

## Sources used

Hashes taken on 2026-12-08 in this checkout (**Observed**). `check_gate.py --gate G1` and `check_gate.py --baseline` passed on 2026-12-08.

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-030 brief, 2026-12-08 | Not a file |
| `features.yml` (F-030 entry and neighbours) | Draft backlog | `11669a7267aa` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
| `governance/regulatory/obligations-register.yaml` | 2.4.0 | `57fa401f20fb` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `docs/roadmap.md` (F-030 line; X4, X7, X14, X15) | After R-F-028 | `16748d34976d` |
| `design/design-system.md` at commit `12791d7` (§12.2, §12.5, §13; observed only) | Version 2, draft for owner acceptance (F-051 branch) | `36081df7bf72` |
| `specs/019-assistant-connector-and-ai/spec.md` (observed only) | Approved, merged | `8ab43460ad0d` |
| `specs/028-ask-in-plain-english/spec.md` (observed only) | Approved, merged | `bd225cda44ea` |
| `specs/014-stakeholder-register-and-organisation/spec.md` (observed only) | Approved, merged | `80f19385b670` |
| `data/synthetic/seeds/sys-006.json` (observed only) | Pack 2.10.0 | `e2915cf1ab93` |
| `data/synthetic/seeds/sys-021.json` (observed only) | Pack 2.10.0 | `9052e26203a0` |
| `packages/canonical-model/schemas/briefing-pack.schema.json` (observed only) | Merged F-005 | `58eff1fe5e7c` |
| `packages/canonical-model/schemas/briefing-source.schema.json` (observed only) | Merged F-005 | `1bf08b3f4c8a` |
| `apps/web/src/shared/records/QuickLinkRow.tsx` (observed only; "Brief me" link) | Merged F-013/F-014 | `26c4262c2c5e` |
| `specs/030-one-click-briefing-pack/review/spec-feedback-1.md` | Pass 1 decision, 2026-12-08 | `ae3b36b89d89` |
| `specs/006-access-model/spec.md` (FR-004, FR-006, FR-016, D1; observed only) | Approved, merged | `96fd3dc3aafd` |
| `governance/standards/m365-power-platform-guardrails.md` (MS-17, MS-18) | 2.7.0 | `8e4df2fc3e55` |
| `packages/access-model/role-rights.ts` (observed only) | Merged F-006 | `4a43c67e913b` |
| `packages/access-model/decide-action.ts` (observed only) | Merged F-006 | `1dc6eb51d1fd` |
| `packages/access-model/kind-classes.ts` (observed only) | Merged F-006 | `29f422ea3dfa` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` (observed only) | Merged F-005 | `794b91763cd9` |
| `packages/canonical-model/schemas/link.schema.json` (observed only) | Merged F-005 | `dba4ef3861ef` |
| `packages/canonical-model/schemas/assessment.schema.json` (observed only) | Merged F-005 | `589235d03ef5` |
| `services/bff/src/assistant/source-check.ts` (observed only) | Merged F-019 | `a7033ab8d67f` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
