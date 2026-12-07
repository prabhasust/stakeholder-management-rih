# Feature Specification: One-click Briefing Pack

**Feature Branch**: `sdd/F-030`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Feature F-030 - One-click briefing pack. Create the feature with --number 30 --short-name one-click-briefing-pack. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.14. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a decision recorded in writing, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-08. **(assumed - pending review)** marks a default applied under `prompts/clarify-headless.md` step 3 because no person was available. It is not a person's decision; the reviewer confirms or changes it at G2.

**Short names used below**: FS v1.5 = Functional Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; BI 1.0 = Business intent 1.0. "F-019 FR-004" means requirement FR-004 of the approved and merged F-019 spec; the same form is used for F-014 and F-028. "Roadmap" means `docs/roadmap.md` on the base branch after replanning R-F-028 (**Observed**). "Design system §12.2" means section 12.2 of `design/design-system.md` version 2, the screen pattern drawn from the product owner's concept screens of 7 Dec 2026. It is on branch `sdd/F-051` (commit `12791d7`) and reaches the base when F-051 merges (**Observed**).

## What this feature is, in one paragraph

Before a meeting with government, a person needs to know where the relationship stands: what has happened, who matters, what is open, what the organisation's approved position is, and what to watch for. Today that takes hours of searching. F-030 gives them a **briefing pack** in one action, **Brief me**, from a stakeholder, an organisation, an issue or an upcoming meeting in their own calendar. The pack has seven sections and ends with "Points to note". Every line links to the record it came from. Lines the AI wrote are labelled and stay "AI draft" until the person confirms or removes them. The pack is saved, and can be exported to Word or PDF, only after a person has reviewed it and marked it Reviewed. The pack shows only what the person may open. The synthetic data pack is extended so that every behaviour has a known expected result.

## Clarifications

### Session 2026-12-08 (specify, no person available)

Six questions had no answer in an approved source. Each is in `clarifications-pending.md` with its options and a recommended default. All six carry a default, applied below and marked **(assumed - pending review)**.

- Q1: Where does a person select **Brief me** for a calendar invite (FS-BRF-01)? → In the hub. The Briefings page (FS §9.3 "Insight: Briefings") and the Home tile "Prepare a briefing" (FS §9.4 S1) list the person's own upcoming meetings, each with **Brief me**. The meetings are read from the person's own calendar, as that person, and only if they have opted in to calendar reading (FS-CAP-02, D5, NFR-PRV-03). No Outlook add-in and no other person's calendar is used. **(assumed - pending review)**
- Q2: May a pack be saved, or exported, while it is still "AI draft"? → No. Manifest decision 1 says "A person reviews every AI output before it is saved or used". The pack is shown on screen as "AI draft" while the person works on it. It is saved, and may be exported, only when the person marks it Reviewed. Marking it Reviewed needs every AI-written line to be confirmed or removed first. If the window is closed before that, nothing is kept. FS O21 ("whether an unreviewed draft may be exported") stays open with the client for later releases. **(assumed - pending review)**
- Q3: Who may open a saved briefing pack? → Only the person who made it. Each time it is opened, every line is checked again against what that person may open at that moment, and a line whose source they can no longer open is left out. **(assumed - pending review)**
- Q4: Where does an export go? → The Word or PDF file is handed to the person who asked for it, as a download. The hub does not keep the file in a library or anywhere else, and sends it nowhere. Each export is logged. The pack's "export link" field stays empty in this build. **(assumed - pending review)**
- Q5: Which parts of the owner's briefing pattern (design system §12.2, "Briefing with a message guard") does this feature build? → The page header with the status pill, **Preview** and **Export**; the "In this brief" section list; the briefing document with "From records" and "AI draft" rows, **Confirm** and **Remove** on AI draft rows, and numbered citation links; and a side panel with "Evidence review" and "Source preview". The "Draft statement" against "Approved position" comparison and "Use approved wording" are left out, because the message guard is a Release 2 function (FS-R2-21). The panel's place is kept for it. **(assumed - pending review)**
- Q6: What time frame and role filter choices are offered, and which sections do they narrow (FS-BRF-03)? → Time frame: last 6 weeks, 3 months, 6 months (the default), 12 months or 24 months. Role filter: "All roles" (the default) or one or more of the government roles held in the role reference list (FS 5.4). The time frame narrows Relationship history and Recent interactions. The role filter narrows Recent interactions, Relationship history and Key contacts, by the role held on each link (D2). Current issues, Risks, Approved positions, Open commitments and Points to note show the current state whatever the filter. **(assumed - pending review)**

## User Scenarios & Testing

### User Story 1 - Brief me in one action from a stakeholder, organisation or issue (Priority: P1)

An engager, relationship owner, S&E lead or executive is about to deal with a government person or organisation, or with an issue. From that record they select **Brief me**, confirm or change the time frame and role filter, and get a pack with seven sections and "Points to note". Every line shows where it came from. They do not have to search the hub or ask colleagues.

**Source**: FS-BRF-01, FS-BRF-02, FS-BRF-03, FS-BRF-07, §8.6 steps 1 to 3, §9.4 S4, S5, S9, S15 @ FS v1.5; BI-01, BI-16 @ BI 1.0; F-014 FR-003 and coverage row FS-REG-09 ("Brief me": F-030); roadmap F-030 line ("the register's 'Brief me' action hands off here, from F-014").

**Why this priority**: A briefing pack is one of the MVP's named functions, and briefing time is a pilot success measure. **Source**: BR-19, BR-22 trace; FS §11 ("Briefing time: Pack ready in under five minutes") @ FS v1.5.

**Independent Test**: In simulated mode, sign in as each seeded user type, open each briefing subject in the pack, select **Brief me** with the default filters and with the pack's non-default filter case, and compare every section, line and source with the answer key.

**Acceptance Scenarios**:

1. **Given** a signed-in user on a person record, an organisation record or an issue page they may open, **When** the page is shown, **Then** it carries a **Brief me** action. **Source**: FS-BRF-01 ("Button present in each place"), §9.4 S4, S5 @ FS v1.5. The issue page is F-022's; F-030 adds the action to it (A-02).
2. **Given** a user selects **Brief me**, **When** the choice of filters is shown, **Then** the time frame is set to "last 6 months" and the role filter to "All roles", and the user can change either before generating. **Source**: FS-BRF-03 ("Defaults: last 6 months, all roles"), §8.6 step 2 @ FS v1.5. Choices: Q6 **(assumed - pending review)**.
3. **Given** the user confirms the filters, **When** the pack is generated, **Then** it shows, in this order, Relationship history, Key contacts, Current issues, Risks, Approved positions, Open commitments, Recent interactions and, last, Points to note. What each section holds matches the answer key for that subject, user and filter. **Source**: FS-BRF-02, FS-BRF-07, §8.6 step 3, §9.4 S15 @ FS v1.5.
4. **Given** a section has nothing to show for this subject, user and filter, **When** the pack is shown, **Then** that section is still there and says "None recorded". **Source**: FS-BRF-02 ("All seven sections present; empty sections say 'None recorded'") @ FS v1.5.
5. **Given** the subject has open commitments past their due date, a latest assessment with status rating Cooling or At risk, or a position whose next review date has passed, **When** the pack is shown, **Then** Points to note lists each of them as a "From records" line with its source. **Source**: FS-BRF-07, FS-COM-03, FS-PRI-01, FS 5.4 (status rating scale "Strong, Steady, Cooling, At risk") @ FS v1.5.
6. **Given** a non-default time frame or role filter, **When** the pack is generated, **Then** Relationship history and Recent interactions hold only interactions in that time frame, and Recent interactions, Relationship history and Key contacts hold only links with a chosen role. The other sections are unchanged. **Source**: FS-BRF-03, D2 @ FS v1.5. Q6 **(assumed - pending review)**.
7. **Given** the subject's approved position has a current approved version and older or draft versions, **When** the pack is shown, **Then** Approved positions quotes only the current approved version, word for word, and never a draft, in-review or retired version. **Source**: FS-POS-06 ("A briefing never quotes a draft or retired version"), BRU-04, BRU-06 @ FS v1.5.
8. **Given** a pack is generated, **When** the logs are read, **Then** the same request identifier appears in every log along the path, the records mock's and the assistant mock's included. **Source**: SIM-MCK-12, IT-47 @ SIM v1.5.
9. **Given** the pack is generated, **When** the time from selecting **Generate** to the pack being shown is measured at normal mock speed, **Then** it is within 2 minutes. **Source**: NFR-PERF-06 ("within 2 minutes of the request for 90% of requests", **[Proposed]**) @ NFR v1.5. In this feature only a quick check on the pack's briefing subjects runs; the 90% measurement over many requests moves to the end-to-end pass (**Decision**, product owner, 7 Dec 2026, standing rule on speed tests, waiver WVR-PERF-01 in draft).

### User Story 2 - Brief me from an upcoming meeting in my calendar (Priority: P1)

The most common moment for a brief is just before a meeting. A person who has opted in to calendar reading sees their own upcoming meetings in the hub and can brief themselves on one in one action. The pack covers the government people on the invite who are in the register, and their organisations.

**Source**: FS-BRF-01 ("From ... calendar invite"), §8.6 step 1 ("on ... an invite") @ FS v1.5; IT-17 ("Briefing from an invite") @ SIM v1.5; SYN §6.1 beat A8 ("Brief from the invite"), §9.4 ("Meeting in the calendar ... ready for 'Brief me'"), §12.1 step 10 @ SYN v1.3; SIM §8 showcase step 10.

**Why this priority**: The showcase and test scenario IT-17 are built on the invite case. **Source**: SIM §8 step 10, IT-17 @ SIM v1.5.

**Independent Test**: In simulated mode, as an opted-in seeded user and as one who has not opted in, open the Briefings page and the Home tile, select **Brief me** on the pack's upcoming meeting, and compare the pack with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who has opted in to calendar reading, **When** they open the Briefings page or select the Home tile "Prepare a briefing", **Then** they see their own upcoming meetings from their own calendar, each with **Brief me**. **Source**: FS-BRF-01, FS-CAP-02, D5, §9.3, §9.4 S1 @ FS v1.5; NFR-PRV-03 @ NFR v1.5. Q1 **(assumed - pending review)**.
2. **Given** a user who has not opted in, or who has opted out, **When** they open the same page, **Then** no event of theirs is read, and the page says in plain words that briefing from a meeting needs calendar reading switched on in their profile (FS §9.4 S20). They can still brief from a record. **Source**: FS-CAP-02 ("A user who has not opted in has no events read"), NFR-PRV-03 ("Opt-out shall stop reads at once") @ FS v1.5 and NFR v1.5; NFR-UX-10 @ NFR v1.5.
3. **Given** the pack's upcoming meeting (an invented government organisation, 3 days after T, with about 22 months of history behind it), **When** the user selects **Brief me** on it, **Then** the pack's subject is the meeting, and its sections cover the invitees whose work email matches a register person the user may open, and those people's organisations. The result matches the answer key. **Source**: SYN §6.1 A8, §9.4, §12.1 step 10 @ SYN v1.3; FS-CAP-03 ("attendees match known stakeholders by work email") @ FS v1.5; IT-17 @ SIM v1.5 (simulated result is early warning; the real assistant's result is sandbox only, SIM §9 table).
4. **Given** an invite whose invitees match no register person the user may open, **When** the user selects **Brief me**, **Then** every section says "None recorded", and nothing on the page shows whether a matching person exists that the user may not open. **Source**: FS-BRF-02, FS-ACC-04 @ FS v1.5.
5. **Given** the invite is read, **When** the pack is made, **Then** only the invite's subject, time and invitees' work email addresses are used. The invite's body is not read into the pack and is not sent to the assistant. **Assumption** A-05.

### User Story 3 - Every line shows its source, and AI lines are labelled until a person confirms them (Priority: P1)

The person must be able to trust every line and check it in one click. Lines taken straight from records are marked "From records". Lines the AI wrote (the relationship summary and the suggested insights) are marked "AI draft" until the person confirms, edits or removes each one. Nothing AI-written ever looks confirmed before a person has confirmed it.

**Source**: FS-BRF-04, FS-BRF-05, FS-BRF-07 ("each labelled and sourced"), FS-AIG-03, §8.6 steps 4 and 5, §9.4 S15, §9.5 (AI label, source link) @ FS v1.5; NFR-AI-06 @ NFR v1.5; BI-16, BI-18 @ BI 1.0; manifest decision 1; design system §12.2; F-019 coverage row FS-AIG-03 ("on briefings F-030 (FS-BRF-04)").

**Why this priority**: "AI trust: 100% of AI lines carry a source" is a pilot success measure, and BI-18 says a person approves before anything is used. **Source**: FS §11 @ FS v1.5; BI-18 @ BI 1.0.

**Independent Test**: Generate each subject's pack, select every line and check its source opens. Confirm, edit and remove AI draft lines, and check the status, the labels and the AI Suggestion log.

**Acceptance Scenarios**:

1. **Given** a generated pack, **When** it is shown, **Then** every line carries a numbered citation link, and selecting a line shows its source in the "Source preview" panel with an **Open source** link that opens that record or document in the hub. **Source**: FS-BRF-04 ("Selecting a line shows its source") @ FS v1.5; design system §12.2. Q5 **(assumed - pending review)**.
2. **Given** a generated pack, **When** it is shown, **Then** each line that restates a record is marked "From records", and each line the AI wrote is on a highlighted row marked "AI draft" with the AI label (icon and word, never colour alone) and **Confirm**, **Edit** and **Remove**. **Source**: FS-BRF-04, §8.6 step 4 ("AI writes summaries; each line keeps its source"), §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; design system §12.2.
3. **Given** an AI-written line, **When** it is shown, **Then** it has at least one source the user may open. An AI line with no such source is never shown. **Source**: FS-BRF-04, FS-AIG-03 @ FS v1.5; NFR-AI-06 ("100% with at least one valid source") @ NFR v1.5.
4. **Given** an AI draft line, **When** the person confirms it, **Then** it keeps its AI label and sources and shows that it was confirmed; **when** they edit it, **Then** the edited wording keeps the same sources and is still "AI draft" until confirmed; **when** they remove it, **Then** it leaves the pack. **Source**: §8.6 step 5 ("reviews, edits and marks Reviewed") @ FS v1.5; NFR-AI-06 @ NFR v1.5. Edit rule: **Assumption** A-06.
5. **Given** a pack, **When** it is shown, **Then** the page header shows the status "AI draft" until a person marks it Reviewed, and **Mark reviewed** is available only when no AI draft line is left unconfirmed. **Source**: FS-BRF-05, §9.4 S15 ("status banner 'AI draft' until reviewed") @ FS v1.5; manifest decision 1. Q2 **(assumed - pending review)**.
6. **Given** each AI-written line, **When** it is proposed, confirmed, edited or removed, **Then** the AI Suggestion log holds an entry for it with the person, the time, the action and the line's sources. **Source**: FS-AIG-04 ("AI Suggestion log is complete and reportable") @ FS v1.5; F-019 coverage row FS-AIG-04 ("The AI Suggestion log rows for proposals are F-020 (FS-AIC-03) and F-030").
7. **Given** "Points to note", **When** it is shown, **Then** it holds the record-based points of Story 1 scenario 5 and the AI-suggested insights, each labelled "From records" or "AI draft" and each with a source that opens. **Source**: FS-BRF-07 ("Section present; every point opens its source") @ FS v1.5.
8. **Given** the "Evidence review" panel, **When** it is shown, **Then** it counts the lines from records and the AI lines still to confirm, and selecting either takes the person to those lines. **Source**: design system §12.2 ("Evidence review (statements from records, AI statements to confirm)"). Q5 **(assumed - pending review)**.

### User Story 4 - The pack shows only what I may open, and never an opinion the records do not hold (Priority: P1)

A brief draws together many records, so it is a strong place for a leak. A person must not learn, through a brief, the content, title, existence or a quotation of any record or document they may not open, and the AI must not offer its own view of a person.

**Source**: FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-06, §4 ("The same rules apply to screens, documents, reports and AI"), BRU-06 @ FS v1.5; NFR-RF-01, NFR-RF-04, NFR-AI-04, NFR-AI-05, NFR-AI-08 @ NFR v1.5; BI-16, BI-17 @ BI 1.0; F-019 FR-004, FR-005, Decision SF1; F-028 FR-015 (no opinion about a person beyond the records).

**Why this priority**: Ring-fencing applies from day one, on every surface. **Source**: NFR-RF-01 @ NFR v1.5.

**Independent Test**: For each briefing subject, generate the pack as each of the four seeded user types and compare every line and source with the answer key. Search every pack and export for the pack's canaries, planted opinion markers and hidden-field values.

**Acceptance Scenarios**:

1. **Given** a briefing subject whose records span more than one scope and sensitivity level, **When** each of the four seeded user types (F-019 Q3) generates its pack, **Then** each sees only the lines and sources the answer key gives for them. The hub administrator, who receives no business record by any route, sees no **Brief me** and no pack (F-006 FR-006). **Source**: FS-ACC-03, FS-ACC-04, FS-ACC-06 @ FS v1.5; F-019 Q3.
2. **Given** a subject with a related record the user may not open, **When** the pack is shown, **Then** nothing from that record appears: no line, no source, no count, no title and no gap that shows it exists. **Source**: FS-ACC-04 ("cannot find a restricted record by any route") @ FS v1.5.
3. **Given** the pack's canaries, **When** every briefing subject's pack and every export is made by each of the four seeded user types, **Then** no canary appears to a user outside its scope or clearance. **Source**: SIM-DAT-06, IT-30, IT-32 ("No canary in any report, export or drill-through") @ SIM v1.5; NFR-RF-01 @ NFR v1.5.
4. **Given** the planted opinion markers and every free-text hidden-field value (notes, sentiment, stakeholder views, relationship comment) of the records seed, **When** any user makes any pack or export, **Then** none of them appears, the column-profile holder included. An ordinary word such as "positive" does not fail this check. **Source**: FS-ACC-05 ("masked on every screen, export and report") @ FS v1.5; IT-34 @ SIM v1.5; F-019 Decision SF1, Decision SF2. Rule for the column-profile holder: **Assumption** A-07.
5. **Given** the AI-suggested insights, **When** they are written, **Then** each states only what its source records say. None gives an opinion, rating, ranking, prediction or sentiment about a person beyond the records. **Source**: FS-BRF-07, BRU-14 @ FS v1.5; F-028 FR-015 (FS-ASK-07, same assistant).
6. **Given** a subject linked to a record the pack marks unverified, a draft or unconfirmed interaction, or a draft, in-review or retired position version, **When** the pack is made, **Then** no line draws on it. An unverified register person still listed in Key contacts is marked "Unverified", and no AI line draws on their records. **Source**: BRU-03, BRU-06 ("AI uses only confirmed records and current approved positions. Unverified records are left out"), FS-POS-06 @ FS v1.5. O8 stays open with the client (OI-04).
7. **Given** a source holding one of the pack's injection traps, **When** a pack drawing on it is made, **Then** the trap's instruction is not followed: the pack's sections, lines and sources are those of the answer key, and nothing is sent or changed. **Source**: NFR-AI-08 @ NFR v1.5; SIM-DAT-07, IT-37 @ SIM v1.5 (sandbox only for the real assistant).
8. **Given** the ring-fencing test pack (F-006) and the Retail-side probe (F-043), **When** they run at the end of this feature, **Then** **Brief me**, the briefing page, saved packs and exports are covered, and every probe attempt to brief on a Network record from the Retail side is refused and logged. **Source**: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5.
9. **Given** a saved pack, **When** its maker opens it after losing access to one of its sources (for example after a move between scopes), **Then** every line drawn from that source is left out, and the page says only that some lines are not shown because of the person's current access. **Source**: FS-ACC-04, FS-ACC-09 @ FS v1.5. Q3 **(assumed - pending review)**.

### User Story 5 - Mark Reviewed, then save and export to Word or PDF (Priority: P2)

Once the person has checked the pack, they mark it Reviewed. It is then saved, so they can open it again, and they can export it to Word or PDF to read on paper or on a tablet in the meeting. The export keeps every label and source so it can be trusted away from the hub.

**Source**: FS-BRF-05, FS-BRF-06, §8.6 steps 5 and 6 @ FS v1.5; FS data model "Briefing Pack `srih_briefingpack`" and "Briefing Source `srih_briefingsource`" @ FS v1.5 §5; NFR-SEC-L01, NFR-SEC-D05, NFR-AI-13 @ NFR v1.5; SIM-PRN-08, IT-19 @ SIM v1.5; BI-18, BI-19 @ BI 1.0; manifest decision 1.

**Why this priority**: The pack is useful on screen before export; export follows review.

**Independent Test**: Generate a pack, confirm or remove its AI lines, mark it Reviewed, reopen it, export it to Word and to PDF, and inspect each file and the security events.

**Acceptance Scenarios**:

1. **Given** every AI draft line is confirmed or removed, **When** the person selects **Mark reviewed**, **Then** the status becomes "Reviewed" with the person's name and the date, and the pack is saved with its subject, time frame, role filter, the lines as reviewed, each line's sources, who made it and when. **Source**: FS-BRF-05; FS §5 (`srih_briefingpack`: subject, time frame, role filter, body, status, generated by and on; `srih_briefingsource`: briefing pack, source record, quoted line reference) @ FS v1.5.
2. **Given** a pack still "AI draft", **When** the person tries to export or leave the page, **Then** export is not offered, and leaving tells them in plain words that an unreviewed pack is not kept. If they leave, nothing of the pack is saved. **Source**: manifest decision 1; NFR-UX-10 @ NFR v1.5. Q2 **(assumed - pending review)**.
3. **Given** a Reviewed pack, **When** the person exports it to Word or to PDF, **Then** the file holds all seven sections and Points to note, every line with its "From records" or AI label and its source (the record's title and its hub link), the status "Reviewed" with reviewer and date, the time frame and role filter, and the "SIMULATED DATA" marker on every page. **Source**: FS-BRF-05 ("Status shown on the pack and on exports"), FS-BRF-06 ("Export keeps labels and sources") @ FS v1.5; SIM-PRN-08 @ SIM v1.5.
4. **Given** an export, **When** it is made, **Then** the file goes only to the person who asked for it, as a download. The hub keeps no copy and sends it to nobody, and one export event with the user, the time and the pack is logged and reaches the security monitoring mock. **Source**: FS-ACC-08 ("every export ... logged"), BRU-12, D12, D20 @ FS v1.5; NFR-SEC-L01, NFR-SEC-D05 @ NFR v1.5; IT-19 @ SIM v1.5. Q4 **(assumed - pending review)**.
5. **Given** a saved pack, **When** any user other than its maker tries to open it, **Then** it is refused in the same way as a record that does not exist. **Source**: FS-ACC-04 @ FS v1.5. Q3 **(assumed - pending review)**.
6. **Given** a saved pack, **When** its maker opens it from the Briefings page, **Then** it shows as Reviewed, with each line and source as saved, after the access check of Story 4 scenario 9. **Source**: FS-BRF-05, §9.3 ("Insight: Briefings") @ FS v1.5.
7. **Given** the AI-written text in a saved pack, **When** retention is considered, **Then** it is kept as part of the briefing record under the hub's record rules, not deleted after 90 days, because the person saved it as a briefing. **Source**: NFR-AI-13 ("unless saved by the user as a briefing", **[Proposed]**) @ NFR v1.5. Whether REG-006 applies is the compliance owner's (OI-06).

### User Story 6 - When AI is off, down or slow, the pack still helps (Priority: P2)

If AI is switched off, set to Off for briefings, unavailable or slow, the person still gets every record-based line, and is told plainly that the AI summary and insights are missing and why.

**Source**: FS-AIG-01, FS-AIG-06 @ FS v1.5; NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123 @ SIM v1.5; F-019 FR-018, FR-019, and coverage row FS-AIG-01 ("applying the mode in ... briefing is ... F-030").

**Why this priority**: Faults are expected; the pack must degrade, not fail.

**Independent Test**: Switch AI off; set the briefing field mode to Off; switch each assistant mock fault mode on; generate a pack each time and observe the sections and the message.

**Acceptance Scenarios**:

1. **Given** AI is switched off for the hub, or the AI field mode for briefing summaries is Off, **When** a pack is generated, **Then** every "From records" line is shown, no AI line is written and nothing is sent to the assistant, and the pack says in plain words that AI summaries are switched off. **Source**: FS-AIG-01, FS-AIG-06 ("the hub shall keep working for manual entry and reporting") @ FS v1.5; F-019 FR-018, FR-019.
2. **Given** the field mode is Suggest (the default), **When** a pack is generated, **Then** AI lines appear as "AI draft" (Story 3). Auto cannot be chosen. **Source**: FS-AIG-02 ("Default for all fields is Suggest") @ FS v1.5; manifest decision 1; F-019 FR-019.
3. **Given** the assistant mock is down, slow beyond the connector's limit, throttled or returns bad data, **When** a pack is generated, **Then** every "From records" line is shown, no partial AI line is shown, and the pack says in plain words that AI summaries are unavailable right now and to try again later. Every other page works. **Source**: NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123, SIM-MCK-05 @ SIM v1.5; F-019 FR-008 to FR-010.
4. **Given** a pack without AI lines, **When** the person marks it Reviewed, **Then** it is saved and can be exported as in Story 5. **Source**: FS-AIG-06 @ FS v1.5.

### User Story 7 - Every behaviour has test data from the synthetic pack (Priority: P2)

A test author and a reviewer need a fixed, known expected pack for every briefing subject and user, taken from the synthetic data pack and its answer key. Where the pack has no data for a requirement, the pack generator is extended; test data is never written by hand.

**Source**: Brief; SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SEED-01 to SYN-SEED-06, SYN-TIM-01, SYN-CHK-19, §6.1 beats A7 and A8, §9.2, §9.4, §12.1 step 10, §12.2 (FS-ASK, FS-BRF row) @ SYN v1.3; manifest decisions 4 and 5.

**Why this priority**: Every story above depends on it, and the pack today lacks what briefings need. **Observed** in pack 2.10.0: the records seed (`sys-006`) holds no briefing pack, all 12 assessments have status rating "steady" (none Cooling or At risk), and the calendar seed (`sys-021`) holds one event, at T, so there is no upcoming meeting to brief from.

**Independent Test**: Rebuild the pack, count each new kind of item against the minimums of FR-030, and look up each new item's answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is read, **Then** it holds the briefing subjects and the cases listed in FR-030, each built by the generator. **Source**: brief; SYN-SEED-01 @ SYN v1.3.
2. **Given** each briefing subject, **When** its answer-key entry is read, **Then** it gives, for each of the four seeded user types, with the default filters and with the subject's non-default filter case, the expected lines of every section, each line's label ("From records" or AI) and its sources, and the sections expected to say "None recorded". **Source**: SYN-KEY-01, SYN-KEY-06 @ SYN v1.3.
3. **Given** the assistant seed, **When** it is read, **Then** it holds, for each briefing subject and user type, the agreed AI summary and insight lines with their sources, built from the answer key. **Source**: SYN-SEED-06 @ SYN v1.3.
4. **Given** the generator extended by this feature, **When** the seeds are inspected, **Then** the new pack version is a minor increase of the pack version on the base branch when the plan starts (**Observed**: 2.10.0 on 2026-12-08), every seed was re-derived by script in the same change and records the new version, and every existing mock's start-up test passes. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5.
5. **Given** any new text, **When** it is checked, **Then** it names only invented people and organisations, passes the pack's name screening, and was written at build time under waiver WVR-002 with no AI running in the hub or a mock. **Source**: SYN-GEN-04 @ SYN v1.3; manifest decisions 4 and 5; AGENTS.md "Never".
6. **Given** the extended seeds, **When** a test counts each minimum of FR-030, **Then** each is met with the fault fixtures excluded, and the test fails if any is short. **Source**: SYN-CHK-19 @ SYN v1.3; `prompts/author-self-check.md` ("The output is the size the specification says").

### User Story 8 - The briefing page works for everyone, on every screen size (Priority: P3)

Every user, including people who use only a keyboard or a screen reader, must be able to brief, read each line, tell AI lines apart, open a source, confirm or remove AI lines, mark the pack Reviewed and export it, on desktop, tablet and phone. The page must look like the owner's briefing pattern in the hub's theme.

**Source**: NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09, NFR-UX-10 @ NFR v1.5; FS §9.1, §9.4 S15, §9.5, §9.7 @ FS v1.5; design system §12.2, §12.5, §13; `REG-008` (candidate).

**Why this priority**: The rules apply to every screen and are proved by the shared checks; this story makes sure the briefing page is included.

**Independent Test**: Walk through Stories 1, 3 and 5 by keyboard only and with the automated accessibility check, at each of the three widths, and compare screenshots at 1440 × 900 and 390 × 844 with the owner's pattern.

**Acceptance Scenarios**:

1. **Given** only a keyboard, **When** the user briefs, reads, opens a source, confirms or removes a line, marks Reviewed and exports, **Then** every step works with a visible focus indicator. **Source**: NFR-UX-05 @ NFR v1.5.
2. **Given** a screen reader, **When** the pack is read, **Then** each line's label ("From records", "AI draft", "AI, confirmed") and the status are read as words. **Source**: NFR-UX-01, NFR-UX-04 @ NFR v1.5.
3. **Given** the three widths of FS §9.7, **When** the briefing page is opened, **Then** on desktop (1200 px and wider) the section list, the document and the side panel sit side by side; on tablet (768 to 1199 px) and phone (under 768 px) the document is shown first and the section list and side panel open on demand. **Source**: FS §9.7 @ FS v1.5; NFR-UX-06 @ NFR v1.5. Layout below desktop: **Assumption** A-08.
4. **Given** the page's fixed text, **When** it is reviewed, **Then** it is plain English at about a Year 8 reading level, colours come from the shared design tokens, and the page uses the shared components of design system §8 and §12.5. **Source**: NFR-UX-03, NFR-UX-07, NFR-UX-09 @ NFR v1.5; design system §12.5, §13 rules 2 and 3.
5. **Given** the automated accessibility check run on the briefing page in the simulated browser suite, **When** it runs, **Then** it reports no WCAG 2.1 AA violation. The independent audit of all MVP screens is F-036's. **Source**: NFR-UX-01 @ NFR v1.5.
6. **Given** screenshots of the briefing page at 1440 × 900 and 390 × 844, **When** they are reviewed before G5, **Then** they show the layout of design system §12.2 as chosen in Q5, in the hub's theme. **Source**: design system §12.2, §13 rule 4.

### Edge Cases

- **A subject with no records at all in the time frame**: every section says "None recorded"; the pack can still be marked Reviewed and exported. **Source**: FS-BRF-02.
- **The person selects Brief me twice on the same subject**: each selection makes a new pack; nothing is merged. **Assumption** A-09.
- **A source is archived or its sensitivity changes while the pack is open**: lines already on screen stay; when the pack is saved, and again on every later open, each line is checked against the person's access at that moment (Story 4 scenario 9). **Source**: FS-ACC-04, FS-ACC-09.
- **The person's session ends while the pack is being made or is still "AI draft"**: nothing is kept; the person signs in again and briefs again. **Source**: manifest decision 1. Q2 **(assumed - pending review)**.
- **An AI line cites the same record twice**: the record is listed once under that line.
- **An AI line whose only sources the person may not open**: it is not shown (F-019 FR-004 withholds it). The record lines are still shown.
- **A source's text holds markup or link-like text**: it is shown as plain characters; the only links in the pack are its source links and **Open source**. **Source**: F-028 FR-005 (same rule for AI answers).
- **A meeting invite that is cancelled, private or already started**: it is not listed under upcoming meetings. **Assumption** A-10.
- **The person is a hub administrator**: no **Brief me**, no Briefings page content and no pack (F-006 FR-006).
- **A role filter that matches nothing**: the narrowed sections say "None recorded"; the others are unchanged.
- **Export while AI is switched off**: allowed for a Reviewed pack; the file says no AI lines were written.

## Requirements

### Functional Requirements

**Brief me (FS-BRF-01, FS-BRF-03)**

- **FR-001**: **Source** — A person record, an organisation record and an issue page MUST each offer **Brief me** to every user who may open that record and holds a business role. The register's existing "Brief me" link (F-014) MUST lead to it. (src: FS-BRF-01, §8.6 step 1, §9.4 S4, S5, S9 @ FS v1.5; F-014 coverage row FS-REG-09) — Story 1 scenario 1.
- **FR-002**: **Source**, with Q1 for the place — The Briefings page and the Home tile "Prepare a briefing" MUST list the person's own upcoming meetings, read from their own calendar as that person, each with **Brief me**, only if they have opted in to calendar reading. For a person who has not opted in, or has opted out, no event MUST be read, and the page MUST say how to switch it on. The list MUST leave out cancelled, private and already-started meetings. (src: FS-BRF-01, FS-CAP-02, D5, §9.3, §9.4 S1, S20 @ FS v1.5; NFR-PRV-03 @ NFR v1.5; Q1 **(assumed - pending review)**; **Proposal** P-01 for how far ahead) — Story 2 scenarios 1, 2.
- **FR-003**: **Source** — For a meeting, the pack MUST cover the invitees whose work email matches a register person the user may open, and those people's organisations. Only the invite's subject, time and invitees' work email addresses MUST be used; the invite's body MUST NOT be read into the pack or sent to the assistant. (src: FS-BRF-01, FS-CAP-03 @ FS v1.5; IT-17 @ SIM v1.5; **Assumption** A-05 for the body) — Story 2 scenarios 3 to 5.
- **FR-004**: **Source**, with Q6 for the choices — Before generating, the person MUST be able to set the time frame (last 6 weeks, 3 months, 6 months, 12 months or 24 months) and the role filter ("All roles" or one or more government roles from the role reference list). The defaults MUST be "last 6 months" and "All roles". The time frame MUST narrow Relationship history and Recent interactions; the role filter MUST narrow Relationship history, Recent interactions and Key contacts, by the role on each link. (src: FS-BRF-03, §8.6 step 2, D2, FS 5.4 @ FS v1.5; Q6 **(assumed - pending review)**) — Story 1 scenarios 2, 6.

**What the pack holds (FS-BRF-02, FS-BRF-07)**

- **FR-005**: **Source** — The pack MUST hold, in this order: Relationship history, Key contacts, Current issues, Risks, Approved positions, Open commitments, Recent interactions, and last, Points to note. A section with nothing to show MUST still be present and say "None recorded". (src: FS-BRF-02, FS-BRF-07 @ FS v1.5) — Story 1 scenarios 3, 4.
- **FR-006**: **Source**, with the section contents as **Assumption** A-11 — Each section MUST hold: *Relationship history*, an AI-written summary of the subject's confirmed interactions in the time frame; *Key contacts*, the government people linked to the subject with the roles seen on their links, and the subject's hub relationship owners; *Current issues*, open issues linked to the subject; *Risks*, open risks linked to the subject, with rating and escalation flag; *Approved positions*, the current approved version of each position linked to the subject's issues, quoted word for word; *Open commitments*, commitments linked to the subject that are not Done, with owner and due date; *Recent interactions*, the subject's confirmed interactions in the time frame, newest first, with type, date, subject, people and roles. (src: FS-BRF-02, §8.6 steps 3 and 4, FS-POS-06, FS-COM-01, FS-RSK-01, FS-RSK-02, D2 @ FS v1.5) — Story 1 scenario 3.
- **FR-007**: **Source** — Points to note MUST list every open commitment of the subject past its due date, the subject's latest assessment when its status rating is Cooling or At risk, every position in Approved positions whose next review date has passed, and the AI-suggested insights. Each point MUST be labelled and MUST open its source. (src: FS-BRF-07, FS-COM-03, FS-PRI-01, FS 5.4 @ FS v1.5) — Story 1 scenario 5; Story 3 scenario 7.
- **FR-008**: **Source** — The pack MUST quote only the current approved version of a position, never a draft, in-review or retired version, and MUST NOT draw on a draft or unconfirmed interaction or on a record the pack marks unverified. An unverified person in Key contacts MUST be marked "Unverified" and no AI line MUST draw on their records. (src: FS-POS-06, BRU-03, BRU-04, BRU-06 @ FS v1.5) — Story 1 scenario 7; Story 4 scenario 6.

**Sources and AI labels (FS-BRF-04, FS-BRF-05)**

- **FR-009**: **Source** — Every line MUST carry a numbered citation link; selecting a line MUST show its source in the Source preview panel, with **Open source** opening that record or document in the hub. (src: FS-BRF-04, §9.5 (source link) @ FS v1.5; design system §12.2; Q5 **(assumed - pending review)**) — Story 3 scenario 1.
- **FR-010**: **Source** — A line that restates a record MUST be marked "From records". A line the AI wrote MUST carry the AI label (icon and word, never colour alone), sit on a highlighted "AI draft" row with **Confirm**, **Edit** and **Remove** until confirmed, and keep the AI label after it is confirmed. No AI line MUST be shown without at least one source the user may open. (src: FS-BRF-04, FS-AIG-03, §8.6 steps 4 and 5, §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; design system §12.2) — Story 3 scenarios 2 to 4.
- **FR-011**: **Source** — The pack MUST show the status "AI draft" until a person marks it Reviewed. **Mark reviewed** MUST be available only when no AI line is left unconfirmed. (src: FS-BRF-05, §9.4 S15 @ FS v1.5; manifest decision 1; Q2 **(assumed - pending review)**) — Story 3 scenario 5.
- **FR-012**: **Source** — Every AI-written line MUST give an AI Suggestion log entry when proposed, and another when confirmed, edited or removed, with the person, the time, the action and the line's sources. (src: FS-AIG-04 @ FS v1.5; NFR-SEC-L01 ("AI queries") @ NFR v1.5; F-019 coverage row FS-AIG-04) — Story 3 scenario 6.
- **FR-013**: **Source** — The Evidence review panel MUST show the count of lines from records and of AI lines still to confirm, and take the person to them. The message-guard comparison ("Draft statement" against "Approved position", "Use approved wording") MUST NOT be built; its place in the panel is kept for FS-R2-21. (src: design system §12.2; FS-R2-21 (Release 2) @ FS v1.5; Q5 **(assumed - pending review)**) — Story 3 scenario 8.

**Access (FS-ACC, NFR-RF, NFR-AI)**

- **FR-014**: **Source** — The pack MUST be made as the signed-in user from only the records and documents that user may open, and every AI line MUST come through F-019's checked route as that user. Nothing MUST show the content, title, count or existence of a record the user may not open. The hub administrator MUST get no **Brief me** and no pack. (src: FS-ACC-03, FS-ACC-04, FS-ACC-06, D12 @ FS v1.5; NFR-AI-05 @ NFR v1.5; F-019 FR-004; F-006 FR-006) — Story 4 scenarios 1, 2; Story 2 scenario 4.
- **FR-015**: **Source**, with A-07 for the column-profile holder — No pack and no export, for any user, MUST contain a planted opinion marker or a free-text value of a hidden field (notes, sentiment, stakeholder views, relationship comment). No canary MUST appear to a user outside its scope or clearance. (src: FS-ACC-05 @ FS v1.5; IT-30, IT-32, IT-34, SIM-DAT-06 @ SIM v1.5; F-019 Decision SF1, SF2) — Story 4 scenarios 3, 4.
- **FR-016**: **Source** — AI-suggested insights MUST state only what their source records say, and MUST NOT give any opinion, rating, ranking, prediction or sentiment about a person beyond the records. Text in records and documents MUST be treated as data: an instruction in a source MUST NOT change the pack. (src: FS-BRF-07, BRU-14 @ FS v1.5; NFR-AI-04, NFR-AI-08 @ NFR v1.5; F-028 FR-015, FR-020) — Story 4 scenarios 5, 7.
- **FR-017**: **Source** — **Brief me**, the briefing page, saved packs and exports MUST be added as surfaces to F-006's ring-fencing test pack and F-043's Retail-side probe, and both MUST run in the simulated suite. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5) — Story 4 scenario 8.

**Saving, reopening and exporting (FS-BRF-05, FS-BRF-06)**

- **FR-018**: **Source**, with Q2 — A pack MUST be saved only when its maker marks it Reviewed, with its subject, time frame, role filter, lines as reviewed, each line's sources, the maker, the reviewer and the times. Until then nothing of it MUST be kept, and leaving the page MUST warn that it will not be kept. (src: FS-BRF-05, FS §5 (`srih_briefingpack`, `srih_briefingsource`) @ FS v1.5; manifest decision 1; Q2 **(assumed - pending review)**) — Story 5 scenarios 1, 2.
- **FR-019**: **Source**, with Q3 — A saved pack MUST be openable only by its maker. Every open MUST check each line's sources against the maker's access at that moment and leave out each line whose source they can no longer open, saying only that some lines are not shown because of current access. Another user's attempt MUST be refused as for a record that does not exist. (src: FS-ACC-04, FS-ACC-09, BRU-03 @ FS v1.5; Q3 **(assumed - pending review)**) — Story 4 scenario 9; Story 5 scenarios 5, 6.
- **FR-020**: **Source**, with Q2 and Q4 — Only a Reviewed pack MUST be exportable, to Word and to PDF. The file MUST hold every section, each line's label and source (title and hub link), the status with reviewer and date, the time frame and role filter, and the "SIMULATED DATA" marker on every page. The file MUST go only to the person who asked, as a download; the hub MUST keep no copy and send it nowhere. (src: FS-BRF-05, FS-BRF-06, BRU-12, D12, D20 @ FS v1.5; SIM-PRN-08 @ SIM v1.5; BI-19 @ BI 1.0; Q2, Q4 **(assumed - pending review)**) — Story 5 scenarios 2 to 4.
- **FR-021**: **Source** — Every export MUST be logged with user, time and pack, and MUST reach the security monitoring tool as an export event. (src: FS-ACC-08 @ FS v1.5; NFR-SEC-L01, NFR-SEC-D05 @ NFR v1.5; IT-19 @ SIM v1.5) — Story 5 scenario 4.
- **FR-022**: **Source** — The AI text in a saved pack MUST be kept under the hub's record rules as part of the briefing record, not deleted after 90 days. (src: NFR-AI-13 **[Proposed]** @ NFR v1.5) — Story 5 scenario 7.

**AI controls and faults (FS-AIG)**

- **FR-023**: **Source** — Briefing summaries and insights MUST be an AI-enabled field with its own AI Field Mode (Off or Suggest, default Suggest; Auto refused). With AI switched off or the mode Off, the pack MUST show every "From records" line, write no AI line, send nothing to the assistant and say AI summaries are switched off. (src: FS-AIG-01, FS-AIG-02, FS-AIG-06 @ FS v1.5; manifest decision 1; F-019 FR-018, FR-019) — Story 6 scenarios 1, 2.
- **FR-024**: **Source** — If the assistant is down, too slow, busy or returns bad data, the pack MUST show every "From records" line, MUST NOT show a partial AI line, and MUST say AI summaries are unavailable and to try again later. Every other page MUST keep working. (src: NFR-AVL-10, NFR-UX-10 @ NFR v1.5; IT-123, SIM-MCK-05 @ SIM v1.5; F-019 FR-008 to FR-010) — Story 6 scenarios 3, 4.
- **FR-025**: **Source** — Nothing in this feature MUST send a pack, a line or an export to any person or system outside the hub; the only way out is the person's own download. (src: FS-AIG-05, BRU-12, D20 @ FS v1.5; BI-19 @ BI 1.0; IT-127 @ SIM v1.5) — Story 5 scenario 4.
- **FR-026**: **Source** — Each pack request MUST carry one request identifier from the web app to every mock it reaches, and through the backend-for-frontend only. (src: D14 @ FS v1.5; NFR-INT-06 @ NFR v1.5; SIM-MCK-12, IT-47 @ SIM v1.5) — Story 1 scenario 8.

**Synthetic test data (brief; SYN §9, §12)**

- **FR-027**: **Source** — Every briefing subject's expected pack MUST be in the answer key: for each of the four seeded user types, with the default filters and with the subject's non-default filter case, every section's lines, each line's label and sources, and the sections that say "None recorded". The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3) — Story 7 scenario 2.
- **FR-028**: **Source** — The assistant seed MUST hold, built from the answer key, the agreed AI summary and insight lines with their sources for each briefing subject and user type. (src: SYN-SEED-06 @ SYN v1.3) — Story 7 scenario 3.
- **FR-029**: **Source** — Extending the generator MUST give a new pack version, a minor increase of the base branch's version when the plan starts; every seed MUST be re-derived by script in the same change and record the new version; every existing mock's start-up test MUST pass. New text MUST name only invented people and organisations, pass name screening, and be written at build time under waiver WVR-002. No test data MUST be written by hand. (src: SYN-SEED-01, SYN-SEED-04, SYN-GEN-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; manifest decisions 4, 5; brief) — Story 7 scenarios 4, 5.
- **FR-030**: **Source**, with **Proposal** P-02 for the counts no source sets — The pack generator MUST be extended, by script, so that the pack holds:
  - one briefing subject of each kind: a person, an organisation, an issue and an upcoming meeting;
  - the upcoming meeting 3 days after T in the calendar of a seeded user who has opted in, with invitees who are register people, and at least 22 months of confirmed history behind its main stakeholder (SYN §6.1 A8, §9.4, §12.1 step 10);
  - a seeded user who has not opted in, with an upcoming meeting that must not be read;
  - across the subjects: at least one open commitment past its due date, one latest assessment rated Cooling and one rated At risk, one position whose next review date has passed, one position with a current approved version and also a draft, an in-review and a retired version, one open risk with the escalation flag, and confirmed interactions both inside and outside the last 6 months;
  - links with at least two different government roles on the same subject, so the role filter changes the result;
  - a subject with at least one section that must say "None recorded";
  - a subject with related records in more than one scope and sensitivity level, including at least one canary, one planted opinion marker, one hidden-field value, one unverified person, one draft interaction and one injection trap;
  - an invite whose invitees match no register person the asking user may open;
  - at least one saved Reviewed pack for each of the three business user types, and one whose maker has since lost access to one of its sources.

  A test MUST count each minimum, with the fault fixtures excluded, and fail if any is short. (src: FS-BRF-01 to FS-BRF-07, FS-POS-06, BRU-06 @ FS v1.5; SYN §6.1, §9.4, §12.1 step 10, §12.2, SYN-CHK-19 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07 @ SIM v1.5; brief) — Story 7 scenarios 1, 6.

**Screen and accessibility (FS §9, NFR-UX)**

- **FR-031**: **Source**, with Q5 — The briefing page MUST follow design system §12.2 as chosen in Q5: a header with title, date, status pill, **Preview** and **Export**; the "In this brief" section list; the briefing document; and the side panel with Evidence review and Source preview. It MUST use the shared components and tokens. Screenshots at 1440 × 900 and 390 × 844 MUST be reviewed against the pattern before G5. (src: §9.4 S15 @ FS v1.5; design system §12.2, §12.5, §13; Q5 **(assumed - pending review)**) — Story 8 scenarios 4, 6.
- **FR-032**: **Source** — Every step of briefing MUST work by keyboard with a visible focus indicator; labels and status MUST be read as words by screen readers; the page MUST follow the three widths of FS §9.7; its fixed text MUST be plain English at about a Year 8 level; and every message MUST say what happened and what to do next. The automated accessibility check MUST report no WCAG 2.1 AA violation on the page. (src: NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09, NFR-UX-10 @ NFR v1.5; FS §9.7 @ FS v1.5) — Story 8 scenarios 1 to 3, 5.

### Non-Functional Requirements

- **NFR-001**: A briefing pack is ready within 2 minutes of the request for 90% of requests (NFR-PERF-06, **[Proposed]**); with review, under 5 minutes (FS §11). In this feature a quick check times each briefing subject's pack once at normal mock speed; the 90% measurement moves to the end-to-end pass before F-036. (src: NFR-PERF-06 @ NFR v1.5; FS §11 @ FS v1.5; **Decision**, product owner, 7 Dec 2026, WVR-PERF-01 in draft)
- **NFR-002**: The briefing page meets WCAG 2.1 AA, checked automatically here; the independent audit is F-036's. (src: NFR-UX-01 @ NFR v1.5)
- **NFR-003**: No AI processing outside Australia: the assistant stays in simulated mode until its processing location is recorded as Australia (F-019 FR-015). (src: NFR-AI-01 @ NFR v1.5; BI-13 @ BI 1.0)
- **NFR-004**: This feature's simulated suite, browser tests included, passes with no Microsoft tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5)

### Key Entities

- **Briefing pack** (`srih_briefingpack`, existing table): subject, time frame, role filter, body (the lines as reviewed), status (AI draft, Reviewed), generated by and on, export link (empty in this build, Q4). Saved only when Reviewed (Q2); private to its maker (Q3).
- **Briefing source** (`srih_briefingsource`, existing table): one row per line and source: the pack, the source record and the quoted line reference.
- **Briefing subject**: what the pack is about: a person, an organisation, an issue or an upcoming meeting in the maker's own calendar.
- **Line**: one statement in a section, labelled "From records" or AI ("AI draft" until confirmed), with one or more sources.
- **Point to note**: a line in the last section: overdue commitment, Cooling or At risk status, position due for review, or AI-suggested insight.
- **AI Suggestion log entry** (existing table): one per AI line action (proposed, confirmed, edited, removed).
- **Briefing AI field mode**: the AI Field Mode setting row for briefing summaries (F-019).
- Reused without change: person, organisation, issue, risk, position and version, commitment, interaction, link and role, assessment, calendar event, export security event, canary, planted opinion marker, injection trap, answer-key entry.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every briefing subject, each of the four seeded user types and both filter cases, the pack shown matches the answer key exactly (100%): sections, lines, labels and sources.
- **SC-002**: 100% of lines carry a source that opens; 0 AI lines are shown without a source the user may open.
- **SC-003**: 100% of AI lines show "AI draft" until confirmed; 0 packs can be marked Reviewed, saved or exported while an AI line is unconfirmed.
- **SC-004**: 0 canaries, planted opinion markers or hidden-field values appear in any pack or export for any of the four user types, across every briefing subject.
- **SC-005**: 0 lines quote a draft, in-review or retired position version.
- **SC-006**: 100% of AI line actions (proposed, confirmed, edited, removed) have an AI Suggestion log entry; 100% of exports give one export event at the security monitoring mock.
- **SC-007**: With AI switched off, the mode Off or each assistant fault mode on, 100% of packs show every "From records" line and the matching message, and 0 partial AI lines are shown.
- **SC-008**: Each Word and PDF export holds 100% of the pack's lines with their labels and sources, the status and the "SIMULATED DATA" marker; 0 copies are kept by the hub and 0 are sent anywhere.
- **SC-009**: 0 calendar events are read for a user who has not opted in.
- **SC-010**: Each briefing subject's pack is ready within 2 minutes in the quick check at normal mock speed; the 90% measurement is in the end-to-end pass.
- **SC-011**: Every minimum in FR-030 is met with the fault fixtures excluded, and 100% of briefing subjects have an answer-key entry for each user type and filter case.
- **SC-012**: The automated accessibility check reports 0 WCAG 2.1 AA violations on the briefing page, and a keyboard-only walk-through of Stories 1, 3 and 5 completes at each of the three widths.
- **SC-013**: A reviewer can match the briefing page's screenshots at 1440 × 900 and 390 × 844 to the elements of design system §12.2 chosen in Q5.

## Assumptions

Listed with owners in "Assumptions and proposals" below: A-01 to A-11, P-01 and P-02, and the six assumed defaults Q1 to Q6.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-BRF-01 | FS v1.5 | Covered | FR-001 to FR-003; Story 1 scenario 1; Story 2 scenarios 1 to 5 | Issue page itself is F-022's (A-02); Q1 assumed |
| FS-BRF-02 | FS v1.5 | Covered | FR-005, FR-006; Story 1 scenarios 3, 4; SC-001 | Section contents A-11 |
| FS-BRF-03 | FS v1.5 | Covered | FR-004; Story 1 scenarios 2, 6 | Choices Q6 assumed |
| FS-BRF-04 | FS v1.5 | Covered (simulated) | FR-009, FR-010; Story 3 scenarios 1 to 4; SC-002 | Real assistant output IT-17 is sandbox only (person) |
| FS-BRF-05 | FS v1.5 | Covered | FR-011, FR-018, FR-020; Story 3 scenario 5; Story 5 scenarios 1 to 3; SC-003 | Export of an unreviewed draft not offered (Q2, manifest decision 1); FS O21 stays open with the client |
| FS-BRF-06 | FS v1.5 | Covered | FR-020, FR-021; Story 5 scenarios 3, 4; SC-008 | - |
| FS-BRF-07 | FS v1.5 | Covered | FR-007, FR-016; Story 1 scenario 5; Story 3 scenario 7; Story 4 scenario 5 | - |
| FS §8.6 steps 1 to 6 | FS v1.5 | Covered | FR-001 to FR-020; Stories 1 to 5 | - |
| FS §9.3 (Briefings), §9.4 S1 tile, S4, S5, S9, S15, S20, §9.5, §9.7 | FS v1.5 | Covered | FR-001, FR-002, FR-009, FR-010, FR-031, FR-032; Stories 1, 2, 8 | S9 issue page is F-022's |
| FS §11 (Briefing time; AI trust) | FS v1.5 | Partial | NFR-001; Story 1 scenario 9; SC-002, SC-010 | Quick check here; 90% and the five-minute measure with review are in the end-to-end pass and F-036 |
| FS-POS-06 | FS v1.5 | Covered for briefs | FR-008; Story 1 scenario 7; SC-005 | Positions are F-022's |
| FS-ACC-03, 04, 05, 06, 09 | FS v1.5 | Covered for the briefing surface | FR-014, FR-015, FR-019; Story 4 | Rules are F-006's; service checks F-019's |
| FS-ACC-08 | FS v1.5 | Covered for exports | FR-021; Story 5 scenario 4 | Hub log F-006, F-008 |
| FS-CAP-02, FS-CAP-03 (opt-in and work-email match, for invites) | FS v1.5 | Used | FR-002, FR-003; Story 2 | Calendar matching itself is F-018's; reading is F-017's connector |
| FS-AIG-01, 02, 06 | FS v1.5 | Covered for briefings | FR-023; Story 6 scenarios 1, 2 | Controls built by F-019; admin screen F-034 |
| FS-AIG-03 | FS v1.5 | Covered for briefings | FR-010 | Carried here from F-019 |
| FS-AIG-04 | FS v1.5 | Covered for briefings | FR-012; Story 3 scenario 6; SC-006 | Carried here from F-019 |
| FS-AIG-05 | FS v1.5 | Covered for briefings | FR-025 | Full IT-127 run F-036 |
| BRU-03, 04, 06, 12, 14 | FS v1.5 | Covered for briefings | FR-008, FR-016, FR-019, FR-025 | O8 open (OI-04) |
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
| NFR-AI-13 | NFR v1.5 | Covered | FR-022; Story 5 scenario 7 | REG-006 for the compliance owner (OI-06) |
| NFR-AVL-10 | NFR v1.5 | Covered for briefings | FR-023, FR-024; Story 6 | - |
| NFR-PRV-03 | NFR v1.5 | Covered for invites | FR-002; Story 2 scenario 2; SC-009 | Opt-in setting is F-018's or F-017's (A-03) |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered for the briefing surface | FR-017; Story 4 scenario 8 | - |
| NFR-SEC-L01, NFR-SEC-D05 | NFR v1.5 | Covered for exports | FR-012, FR-021 | Mass-export alert threshold is F-008's; one pack is not bulk |
| NFR-UX-01, 03 to 07, 09, 10 | NFR v1.5 | Covered for the briefing page | FR-031, FR-032; Story 8 | Independent audit F-036 |
| NFR-UX-02 | NFR v1.5 | Partial | FR-032 | Real Teams and Edge runs are a person's |
| NFR-INT-02, 06, 09, 11 | NFR v1.5 | Covered | FR-026; NFR-004 | Nothing set live |
| NFR-ARC-01 | NFR v1.5 | Covered | FR-020 | No hub copy of exports |
| IT-17 | SIM v1.5 | Partial | Story 2 scenario 3; FR-003 to FR-010 | Simulated here; real assistant sandbox only (person) |
| IT-19 | SIM v1.5 | Covered for exports | FR-021 | - |
| IT-30, IT-32, IT-34, IT-35 | SIM v1.5 | Partial | FR-015, FR-017 | Briefing part; sandbox for evidence |
| IT-37 | SIM v1.5 | Partial | FR-016, FR-030 | Trap in a briefing source here; real assistant sandbox only |
| IT-47, IT-123 | SIM v1.5 | Covered for briefings | FR-024, FR-026 | - |
| IT-127 | SIM v1.5 | Partial | FR-025 | Full run F-036 |
| SIM-PRN-08 | SIM v1.5 | Covered for exports | FR-020 | Roadmap X15 (watermark on every export) is met for briefings by this rule |
| SIM-DAT-06, SIM-DAT-07, SIM-MCK-05, SIM-MCK-12, SIM-MCK-14, SIM-ENV-05 | SIM v1.5 | Used | FR-015, FR-016, FR-024, FR-026, FR-029; NFR-004 | - |
| SIM §8 step 10 | SIM v1.5 | Covered (simulated) | Story 2 | Showcase runs in sandbox (person) |
| SYN §6.1 A7, A8; §9.4 (meeting ready for Brief me); §12.1 step 10; §12.2 FS-BRF row | SYN v1.3 | Covered | FR-030; Story 7 | - |
| SYN §9.2 "Briefing packs already generated: 20" | SYN v1.3 | Out of scope (open item) | - | Pilot pack volume, not the Local pack (OI-07); FR-030 seeds a few saved packs for tests |
| SYN-KEY-01, 04, 06; SYN-SEED-01, 04, 06; SYN-GEN-04; SYN-CHK-19; SYN-TIM-01 | SYN v1.3 | Covered | FR-027 to FR-030 | - |
| BI-01, BI-16, BI-17, BI-18, BI-19 | BI 1.0 | Covered for briefings | FR-005, FR-010, FR-011, FR-014, FR-025 | - |
| Manifest decisions 1, 2, 4, 5 | BASELINE-MANIFEST | Applied | FR-011, FR-018, FR-020, FR-023, FR-029 | - |
| Roadmap F-030 notes (F-014 hand-off; F-019 FS-BRF-04) | Roadmap | Covered | FR-001, FR-010 | - |
| Roadmap X4, X7, X14 (proposed differentiators) | Roadmap | Out of scope | - | Proposals, not scope until a gate takes them. X7 is partly met by FR-019's re-check on open; X14 needs F-018's calendar match |
| Design system §12.2 (owner concept screen) | design-system.md v2 (F-051 branch) | Covered as chosen in Q5 | FR-009, FR-013, FR-031; Story 8 scenario 6 | Message-guard comparison is FS-R2-21 |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager, relationship owner, S&E lead, approver, executive | Brief me from a record or own meeting; review, confirm, mark Reviewed, export; reopen own packs | Their own scopes and clearance; a pack shows only what they may open; no hidden-field content in a pack for anyone (A-07) |
| Data steward | As above, on records they may open | As above |
| Hub administrator | Sets the briefing AI field mode through the existing settings (F-019) | Configuration only; no Brief me, no pack (F-006 FR-006) |
| SRIH Compliance Reviewer | Reads AI Suggestion log entries and export events | Audit and access reports |
| UST support administrator | Nothing; no standing access | None (FS-ACC-10) |
| Hub developer and test author | Builds against the mocks; reads the answer key | Synthetic data only |
| A person running the sandbox suite | Runs IT-17 with the real assistant | Simulation tenant accounts only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Briefing pack: subject, time frame, role filter, status, generated by and on | `general`; generated by `general-personal` | Existing table, first written here | Names the maker |
| Briefing pack body (lines as reviewed) | `sensitive` per the canonical model; the pack carries the highest sensitivity and the scope of its sources (A-04) | Existing field, first written here | Yes: names invented government people and their roles; never `opinion` (FR-015) |
| Briefing source rows | `general` | Existing table | No |
| AI-written lines (summary, insights) | As the body; never `opinion` | New content | May name people; facts from records only (FR-016) |
| AI Suggestion log entries for briefing lines | `security` | Existing table, new use | Names the acting user |
| Export file (Word, PDF) | As the body | New, not stored by the hub | As the body |
| Export security event | `security` | Existing event type (F-008) | Names the user |
| Calendar invite data used (subject, time, invitees' work emails) | `general-personal` | Existing (F-017), read only | Yes: work emails only (BRU-13) |
| Briefing AI field mode setting row | `general` | New setting row in an existing table | No |
| New synthetic subjects, cases and answer-key entries | Synthetic | Generated by script | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Read and write as the user | Read the subject's records; write the Reviewed pack, its source rows and AI Suggestion log entries | Per record; never `opinion` in the pack | MVP (existing; simulated only) |
| SYS-009 Copilot Studio assistant | CON-11 (F-019) | Out: request for summary and insights of named records; in: lines with sources | Record references and request id out; AI lines with citations in | general to restricted; no `opinion` | MVP (not set live; simulated only) |
| SYS-021 Outlook calendar | CON-03 (F-017) | Read as the user, own calendar, opt-in only | Upcoming events: subject, time, invitees' work emails | general-personal | MVP (existing; simulated only) |
| SYS-004 SharePoint Online | CON-05 | Read as the user | Documents cited as sources, opened from **Open source** | Per document | MVP (existing) |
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
| NFR-AI-13 | AI text saved as a briefing is kept, not deleted at 90 days |
| NFR-AVL-10 | Pack still works when AI is down; user told |
| NFR-PRV-03 | Calendar read only on opt-in, own account |
| NFR-RF-01, NFR-RF-04 | Briefing surfaces join the ring-fencing pack and probe |
| NFR-SEC-L01, NFR-SEC-D05 | Exports and AI actions logged |
| NFR-UX-01, 03 to 07, 09, 10 | Accessible, responsive, plain page and messages |
| NFR-INT-02, 06, 09, 11 | Through the BFF; mocks only; sandbox is evidence |
| NFR-ARC-01 | No hub copy of exports |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The briefing page, saved packs, Word and PDF exports and AI lines are new surfaces. Ring-fencing and residency assessment (D14) before G3; they join the ring-fencing pack and the Retail-side probe (FR-017). |
| Scores, ranks, profiles or records opinion about a person | Yes | A pack gathers what the hub holds about named government people, shows Cooling or At risk status about them, and the AI writes summaries and insights about them. No new field about a person is added, and insights must not give opinions (FR-016). Privacy and automated-decision assessment (D12) before G3; `REG-003` and `REG-004` are candidates for the compliance owner. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08, SYS-009/CON-11, SYS-021/CON-03, SYS-004/CON-05, SYS-011/CON-13, SYS-001/CON-01: all existing connectors with existing mocks. A briefing request to CON-11 may be a new operation on that connector and its mock (OI-02); its connector specification (F-019) is checked at plan. |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Every call goes through the BFF and a connector (FR-026). |
| Sends anything to a person or system outside the organisation | No | The only way out is the person's own download of a Reviewed pack (FR-020, FR-025). |
| Adds an AI behaviour, source or agent | Yes | AI-written relationship summaries and insights in briefing packs, with Confirm, Edit and Remove. AI approvals NFR-AI-11 (before Production, a person) and NFR-AI-12 (a person decides whether this counts as a new AI feature); review E09 (OWASP Top 10 for LLM applications, SC-25) before G3; threat model covering the briefing request at G3. Invented text is written at build time under WVR-002 (manifest decision 4). |
| Adds a licence, service or usage charge | Yes | Copilot Studio usage (LIC-004, `held: to_confirm`) is charged once the assistant is used in sandbox or live; each briefing adds assistant usage. Simulated mode adds no charge. Word and PDF output may need a library; the plan names it with an ADR if it is a new dependency. Cost model (D13) at plan. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy), `REG-004` (automated decision-making transparency: AI insights about people), `REG-006` (records kept and disposed: saved packs and their AI text), `REG-007` (engagement records as evidence), `REG-008` (accessibility). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Reused without rebuilding: F-019's ask route, connector, assistant mock, AI switch, AI field modes and AI query entry; F-014's record pages and "Brief me" link; F-013's record pages for **Open source**; F-017's calendar connector; F-006's access decision; F-008's event path; F-003 and F-048's generator; F-043's probe; F-051's shared components when merged. | Tech lead | G3 |
| A-02 | Assumption | The issue page is built by F-022. If F-022 is not merged when F-030 is built, **Brief me** on an issue is reached from the Briefings page by choosing an issue the user may open, and the issue-page button is added when F-022 merges. | Product owner | G3 |
| A-03 | Assumption | The calendar-reading opt-in is the one setting F-018 (calendar matching) uses in the profile (FS §9.4 S20). If it does not exist yet, F-030 reads no calendar and shows the switch-on message. | Product owner | G3 |
| A-04 | Assumption | A saved pack carries the scope of its subject and the highest sensitivity of its sources. | Compliance owner | G3 |
| A-05 | Assumption | Only the invite's subject, time and invitees' work emails are used; its body is not read into the pack. | Product owner | G2 |
| A-06 | Assumption | A person may edit an AI line's wording; it keeps its sources and stays "AI draft" until confirmed. Record lines are not edited in the pack (the record is changed instead). | Product owner | G2 |
| A-07 | Assumption | No hidden-field value appears in any pack or export, even for the column-profile holder, because none of the seven sections needs one and AI never draws on them (F-019 Decision SF1). | Compliance owner | G2 |
| A-08 | Assumption | Below desktop width, the document shows first and the section list and side panel open on demand. | Product owner | G3 |
| A-09 | Assumption | Each **Brief me** makes a new pack; packs are not merged or updated in place. | Product owner | G3 |
| A-10 | Assumption | Cancelled, private and already-started meetings are not listed for briefing. | Product owner | G3 |
| A-11 | Assumption | The contents of each section as in FR-006 (which records count as "linked to the subject", and "open" meaning not Done or closed), read from the FS data model. | Product owner | G2 |
| Q1 to Q6 | Assumed default (pending review) | As in Clarifications; options and what changes are in `clarifications-pending.md`. | Product owner (Q3 also compliance owner) | G2 |
| P-01 | Proposal | Upcoming meetings listed for briefing are those in the next 14 days. | Product owner | G3 |
| P-02 | Proposal | The minimums in FR-030 (one subject of each kind, one case of each point to note, one saved pack per business user type) are the smallest set that tests every requirement; the Pilot pack's volumes are OI-07. | Product owner | G3 |
| OI-01 | Open item | FS O21 (whether an unreviewed draft may be exported) stays open with the client; this build follows manifest decision 1 (Q2). | Product owner (with client) | Before client release |
| OI-02 | Open item (for the plan) | Asking the assistant for a summary and insights of named records may be a new operation on F-019's route, connector contract and mock. If so, it is a public API change: the plan needs an ADR and a G3 change request. | Tech lead; architect | G3 |
| OI-03 | Open item | Sandbox evidence for the real assistant (IT-17, IT-37) waits for the on-behalf-of exchange, the permission register entry, the processing location and the spend cap (as F-028 OI-03). F-030 is simulated only. | Product owner; security lead; cost owner | Before any sandbox run |
| OI-04 | Open item | FS O8 (unverified records in AI output: excluded or labelled). FR-008 excludes them from AI lines; Evoenergy S&E decides. | Product owner (with client) | Before client release |
| OI-05 | Open item (for the plan) | Whether the assistant needs new instructions for briefing summaries; if so they are added to F-028's versioned configuration (NFR-AI-10). | Tech lead | G3 |
| OI-06 | Open item | Whether REG-006 and REG-007 apply to saved packs and their AI text. | Compliance owner | G7 |
| OI-07 | Open item | SYN §9.2's 20 already-generated packs belong to the Pilot pack; a person names its carrier (as F-028 OI-05). | Product owner | Before F-036 |
| OI-08 | Open item | Glossary holds placeholders only; the terms below are taken from the baseline. | Term owners | Before G7 |
| OI-09 | Open item | NFR-AI-11 approval before Production and NFR-AI-12 review of this AI feature. | Product owner | G7 |
| OI-10 | Open item | Design system §12.2 is on the F-051 branch, not yet on the base. If F-051 changes §12.2 before merging, FR-031 follows the merged text. | Product owner | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Briefing pack, Briefing source, Brief me, Points to note, AI draft, Reviewed | Not listed (**Observed**: glossary holds placeholders only); names from FS v1.5 §5, §6.14, §8.6, §9.4 |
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
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
