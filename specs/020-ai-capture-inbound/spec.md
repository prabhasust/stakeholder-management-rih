# Feature Specification: AI capture (inbound)

**Feature Branch**: `sdd/F-020`

**Created**: 2026-12-09

**Status**: Approved at G2 (10 Dec 2026); changed at plan for the items in `checklists/spec-changes.md`, for re-approval at G3

**Input**: User description: "Feature F-020 - AI capture (inbound). Create the feature with --number 20 --short-name ai-capture-inbound. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.5. A person approves every AI suggestion before it is used. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-09. "(assumed - pending review)" marks a recommended default applied under `prompts/clarify-headless.md` step 3: nobody has decided it, and the approver confirms or changes it at G2.

**What this feature adds, in one paragraph**: F-018 built the capture inbox with no AI (F-018 Q4). This feature adds the AI part of the same review: for each capture item, the AI proposes a summary, sentiment, topics, people, organisations, a role for each person and any deadlines (FS-AIC-01, FS-ROL-03). Every proposed value is marked "AI suggested" until a person accepts, edits or rejects it. Nothing proposed is saved or used before that (FS-AIC-02, BI-18, manifest decision 1). Every proposal and its outcome is logged (FS-AIC-03). A proposed deadline becomes a draft commitment for the user to accept (FS-AIC-04). Sentiment stays off until the privacy review has passed (FS-AIC-05).

## Clarifications

### Session 2026-12-09 (specify)

Five questions had no answer in an approved source. Q1 and Q2 are now decided by the product owner (G2 review, 10 Dec 2026); Q3 to Q5 carry assumed defaults. Options and reasons are in `clarifications-pending.md`.

- Q1: The constitution and the baseline disagree on what AI may draw on. P8 (constitution 1.6.0) says "AI uses approved hub records only". BRU-06 (FS v1.5) says "AI uses only confirmed records and current approved positions". NFR-AI-04 (NFR v1.5) says "AI shall draw only on approved hub data sources: confirmed Dataverse records and the hub's SharePoint libraries". FS-AIC-01 (FS v1.5) says "For each capture item, AI shall propose…", with "Proposal present for email, meeting and pasted note sources". A capture item is not confirmed, and its email or meeting is not a hub record. → **Decided by the product owner on 10 Dec 2026, option A** (G2 review, `review/spec-feedback-1.md`): P8, BRU-06 and NFR-AI-04 govern what AI draws on as knowledge (answers, briefs, insights). The capture item is the input the user chose to have structured, so FS-AIC-01 is built as written. Every value the AI proposes is checked against confirmed records the user may open (FR-005). The constitution is not edited here; the product owner may add a note to P8.
- Q2: May the text of a pasted note be sent to the assistant? F-005 classes the note text `opinion` and column-secures it (**Observed**, `capture-item.schema.json`). Under the data classification standard, `opinion` is not sent to a connector target "unless the compliance owner approves the target". SYS-009 lists no `opinion` class. SIM-MCK-10 fails a test if the mock receives such a field. → **Decided by the product owner as compliance owner on 10 Dec 2026, option C for this build (not now)**: no pasted note text is sent to SYS-009 (FR-004). Emails and meetings get proposals; pasted notes do not, and the screen says so in plain words. FS-AIC-01 (pasted note source) and the AI part of FS-CAP-07 stay Partial. The integration catalogue and F-019 are not changed.
- Q3: When is the AI asked for a proposal? → **A** (assumed - pending review): once per capture item, when its user first opens it for review in their signed-in session. The proposal is stored on the item. The hub never asks with no user present or before the user opens the item, so an item dismissed unopened is never sent to the AI. Applied in FR-002.
- Q4: How does FS-AIC-05 gate sentiment in this build? → **A** (assumed - pending review): the sentiment field's mode starts at Off in every environment. In a simulation environment the hub administrator may set it to Suggest, so the behaviour can be tested on synthetic data. In any other environment the hub refuses Suggest for sentiment unless a privacy review sign-off is recorded against the setting. Applied in FR-023. This overrides F-019 FR-019's default of Suggest for the sentiment field only; the plan lists it as a change to F-019's default.
- Q5: FS-CAP-04 says dismissed items are "not stored beyond the capture item's status and reference". FS-AIC-03 says "Log row exists for every proposed field". What does a log row keep for a dismissed item? → **A** (assumed - pending review): each row is kept with the outcome Rejected, the field, the user, the time and the capture item reference. Its suggested value and source text are removed at dismissal. Applied in FR-016.

## User Scenarios & Testing

### User Story 1 - See the AI's proposal on a capture item (Priority: P1)

An engager opens a capture item: a saved email, a meeting found by calendar matching, or pasted notes. They want the hub to have filled in the summary, topics, people, organisations, a role for each person and any deadlines, so they only need to check and correct, not type.

**Source**: FS-AIC-01, FS-ROL-03, FS workflow 8.1 step 3, FS-CAP-06, FS 9.4 S2, D7 @ Functional Specification v1.5; SIM v1.5 §8 step 3 ("AI proposal with people, roles, summary, sentiment; user confirms"); BI-16 @ Business intent 1.0. Q1 is decided (option A). Pasted notes get no proposal (Q2, option C).

**Why this priority**: This is the feature. The showcase's third step depends on it, and so does every other story.

**Independent Test**: In simulated mode, with AI on and every capture field set to Suggest, a seeded engager opens seeded email, meeting and note items, and the proposals are compared with the assistant mock's seed and the answer key.

**Acceptance Scenarios**:

1. **Given** AI is on, every capture field is in Suggest mode, and an engager has a New email capture item for the showcase email (beat B3), **When** they open it for review for the first time, **Then** the form shows an AI-proposed summary, topics, the two roles the answer key gives for the official, and one hard and one soft deadline. Each proposed value is marked "AI suggested". **Source**: FS-AIC-01 and its acceptance; FS-ROL-03; SYN v1.3 §12.1 row 3; SIM v1.5 §8 step 3.
2. **Given** a New calendar event capture item from calendar matching, with an agenda in the meeting body, **When** its opted-in user opens it, **Then** a proposal is shown for it, built from the meeting read as that user. **Source**: FS-AIC-01 ("Proposal present for … meeting"); F-018 FR-011 (the body is read live as the user).
3. **Given** a New note capture item holding a 500-word phone-typed note (storyline C2), **When** its user opens it, **Then** the item says in plain words that AI suggestions are not available for pasted notes, no note text reaches the assistant mock (its field log shows none), and the item can still be reviewed, confirmed and dismissed. **Source**: FS-AIC-01, FS-CAP-07 @ FS v1.5; DC v2.4.0 handling table (`opinion`); SIM-MCK-10. Q2 decided: option C.
4. **Given** a field whose AI mode is Off (for example topics), **When** a proposal is shown, **Then** no value is proposed or shown for that field, and the assistant was not asked for it. **Source**: FS-AIG-01 @ FS v1.5; F-019 FR-019.
5. **Given** an email whose sender is matched to a known stakeholder by work email (F-018's rule), **When** the proposal is shown, **Then** that person is shown as matched, without the "AI suggested" mark. Only the role the AI proposes for them carries the mark. **Source**: FS-AIC-02 ("Every AI-proposed value"). **Proposal** (P-01): a match by exact work email is not an AI value.
6. **Given** a source that names a person, organisation, topic or role, **When** the AI proposes it, **Then** it is shown only when all of these hold:
   - the person or organisation is in the register and the user may open it;
   - the topic is an active topic in the taxonomy;
   - the role is active, and its side matches the person's type.
   
   Anything else proposed is dropped. A name in the source that matches no person the user may open is listed as "Not a known stakeholder", with nothing that shows it matches a hidden person, and no record is created. **Source**: FS-ACC-03, FS-ACC-04, FS-ACC-06, FS-DM-01, FS-ADM-02, BRU-13 @ FS v1.5; NFR-AI-05 @ NFR v1.5; F-018 FR-044. **Proposal** (P-03) for dropping without notice.
7. **Given** an opened item, **When** the proposal is not ready yet, **Then** the review is usable at once with the values F-018 fills in. The proposed values appear when they arrive, and the user is never made to wait to confirm or dismiss. **Proposal** (P-08); NFR-PERF-02 applies to the page, not to the proposal.
8. **Given** an item already holding a proposal, **When** its user opens it again, or a request is retried or arrives twice, **Then** the stored proposal is shown, the assistant is not asked again, and no second set of log rows is written. **Source**: NFR-INT-03 @ NFR v1.5. Q3 (assumed - pending review).
9. **Given** a calendar matching item whose user has since opted out, **When** they open it, **Then** no proposal is requested, because its original may not be read (F-018 FR-007), and the review says why. **Source**: NFR-PRV-03; F-018 FR-007. **Proposal** (P-07).
10. **Given** a summary proposal, **When** it is shown, **Then** the parts of the original email or meeting it used are highlighted, and the summary links to its source. **Source**: FS-AIG-03 @ FS v1.5; NFR-AI-06 @ NFR v1.5; `design/design-system.md` §12.3.

### User Story 2 - Approve every AI suggestion before it is used (Priority: P1)

The engager is accountable for what goes into the hub. They must see each AI value marked as a suggestion, and nothing the AI proposed may be saved or used until they have accepted, changed or rejected it.

**Source**: FS-AIC-02, BRU-02, FS-CAP-04, FS-CAP-06, FS-ROL-02, FS-ROL-03 @ FS v1.5; BI-18 @ Business intent 1.0; manifest decision 1; P8 @ constitution 1.6.0; DC-12 @ Data classification and privacy standard v2.4.0; F-018 brief ("A person approves every AI suggestion before it is used").

**Why this priority**: This is the control the brief names. Without it no AI value may reach a record.

**Independent Test**: For a seeded item with a full proposal, accept some values, edit some, reject some, try to confirm with one left unresolved, then confirm. Compare the interaction, its links and the log with the answer key.

**Acceptance Scenarios**:

1. **Given** a proposal on the form, **When** it is shown, **Then** each AI value carries the AI label (an "AI" icon and the words "AI suggested", in the AI accent colour, never colour alone) beside the value, and the page header shows "AI suggestion · Not saved". **Source**: FS-AIC-02 and its acceptance; FS 9.2 (`color.ai`; "Colour is never the only signal"), FS 9.5 (AI label) @ FS v1.5; design-system §12.3.
2. **Given** an AI value, **When** the user accepts it, edits it or removes it, **Then** its mark is replaced by its outcome (accepted, edited or rejected), and the outcome can be changed until the item is confirmed or dismissed. **Source**: FS-AIC-02 ("until a person accepts or edits it"); FS-CAP-06 ("each editable").
3. **Given** a proposal with at least one AI value still unresolved, **When** the user chooses "Confirm and save", **Then** nothing is saved, and the hub names each value still waiting for a decision. An AI-suggested role left unresolved counts as a missing role. **Source**: FS-AIC-02; FS-ROL-02, FS-ROL-03; BI-18. **Proposal** (P-02).
4. **Given** a proposal, **When** the user chooses "Accept all suggestions", **Then** every AI value shown on the form is accepted in one action, except draft commitments, which are accepted one by one. A value the user cannot see (for example sentiment without the column profile) is never accepted by it. **Source**: FS-CAP-06 ("User can accept all"). **Proposal** (P-02) for draft commitments.
5. **Given** an item with AI values, before it is confirmed, **When** any record, search, timeline, report, notification, AI answer or other user's view is checked, **Then** no AI value appears anywhere except in its owner's review. **Source**: BRU-02; FS-CAP-04; manifest decision 1; F-019 FR-004 (an answer citing an unconfirmed capture item is withheld).
6. **Given** a fully resolved item, **When** the user confirms, **Then**:
   - one Confirmed interaction is created through F-018's confirm, holding the accepted and edited values;
   - nothing that was rejected is saved;
   - no "AI suggested" mark remains on the saved interaction;
   - a link whose role was accepted unchanged has role source "AI confirmed", and a link whose role was edited has role source "User".
   
   **Source**: FS-CAP-06 ("Accept creates a confirmed interaction and links"); FS 5.2 `srih_link` (role source: User, AI confirmed); FS workflow 8.1 step 5. **Proposal** (P-04) for edited roles.
7. **Given** an item with a proposal, **When** the user dismisses it, **Then** every proposed value is removed with the rest of the proposal, and F-018's dismissal rule holds (only status, source type, source reference, user, time, scope and sensitivity remain). **Source**: FS-CAP-04; F-018 FR-017.
8. **Given** any AI-enabled capture field, **When** the field mode settings are inspected or changed, **Then** Auto is never applied to a capture field, so no AI value is saved without a person. **Source**: manifest decision 1; FS-AIG-02, BRU-02, O21 @ FS v1.5; F-019 FR-019.

### User Story 3 - Log every proposal and what the person did with it (Priority: P1)

The compliance reviewer and the product team need to know, for each AI value, what was proposed, from which source, who decided and what they decided, so that AI use can be checked and measured.

**Source**: FS-AIC-03, FS-AIG-04, FS 5.2 `srih_aisuggestion`, FS workflow 8.1 step 7 @ FS v1.5; IT-11 @ SIM v1.5; NFR-AI-13 @ NFR v1.5; DC-12.

**Why this priority**: IT-11 is a required integration test, and FS-AIG-04 needs the log to be complete.

**Independent Test**: Play IT-11. Open, resolve and confirm one seeded item, and dismiss another. Read the AI Suggestion log through the record store mock and compare it row by row with the answer key.

**Acceptance Scenarios**:

1. **Given** a proposal shown to a user, **When** the AI Suggestion log is read, **Then** it holds one row per proposed value, with the target, field, suggested value, source reference, user and time, and no outcome yet. "One row per proposed value" means one per field, one per person and role, one per topic and one per deadline. **Source**: FS-AIC-03 ("Log row exists for every proposed field"); IT-11 ("Every proposed field in the AI Suggestion log"); FS 5.2.
2. **Given** a confirmed item, **When** the log is read, **Then** each row has exactly one outcome (Accepted, Edited or Rejected) matching what the user did, and its target now names the record the value became part of (the interaction, the link or the commitment). **Source**: FS-AIC-03 ("its outcome (accepted, edited, rejected)").
3. **Given** a dismissed item, **When** the log is read, **Then** each of its rows has the outcome Rejected, the user, the time and the capture item reference, and no suggested value or source text. **Source**: FS-AIC-03; FS-CAP-04. Q5 (assumed - pending review).
4. **Given** any user, administrators and compliance reviewers included, **When** they try to change or delete a log row by any route, **Then** it is refused and nothing changes. **Source**: FS-AIG-04; FS-ACC-08. **Proposal** (P-09).
5. **Given** a log row for the sentiment field, **When** a user without the column profile reads the log by any route, **Then** the suggested value is masked and never reaches them. Every read of it by a user with the profile is logged. **Source**: FS-ACC-05; NFR-PRV-04; DC-08.
6. **Given** each request for a proposal, whatever its outcome, **When** the security event path is read, **Then** there is one AI query entry with the user, time, outcome, request identifier and capture item reference, and no text. **Source**: NFR-AI-13 ("the security log entry for each query (user, time, records used)"); F-019 FR-007.

### User Story 4 - Turn a proposed deadline into a commitment (Priority: P2)

When an email or meeting contains a promise ("we can share the site list by Friday"), the engager wants it offered as a commitment so it is not forgotten. It becomes a commitment only if they accept it.

**Source**: FS-AIC-04, FS workflow 8.1 step 5 ("any accepted commitments"), FS-INT-03, FS-COM-01 @ FS v1.5; F-021 FR-001, FR-003, A-06; SYN-MSY-03, SYN-MSY-13, SYN v1.3 §10.2 and §12.1 row 3.

**Why this priority**: Commitments are one of the hub's main purposes (BI-01), but capture works without this story.

**Independent Test**: Open the showcase email item, set a date for the soft commitment, accept the hard one, reject the soft one and confirm. Read the commitments mock state and compare it with the answer key.

**Acceptance Scenarios**:

1. **Given** a proposal with a deadline, **When** it is shown, **Then** the deadline appears as a draft commitment in an attention callout. It shows the title, who made it (Client or Stakeholder), the due date where the source gives one, the date as written in the source, and an owner where the AI proposes one. Every proposed part is marked "AI suggested", and the status is Open. **Source**: FS-AIC-04; FS-COM-01; design-system §12.3 ("an attention callout for a possible follow-up").
2. **Given** a draft commitment from a vague date ("before Estimates") or a promise made in passing, **When** it is shown, **Then** its due date is empty. It cannot be accepted until the user sets a due date and an owner that meets F-021's owner rule. **Source**: FS-COM-01 (required fields); F-021 FR-001, P-02; SYN-MSY-03, SYN-MSY-13. **Proposal** (P-05).
3. **Given** an accepted draft commitment, **When** the user confirms the item, **Then** exactly one commitment is created through F-021's rules, with the new interaction as its source interaction and the interaction's people linked with their roles. **Source**: FS-AIC-04 acceptance ("Accepting creates a commitment linked to the interaction"); FS-INT-03; F-021 FR-003.
4. **Given** a rejected draft commitment, or an item that is dismissed or whose confirm fails, **When** commitments are checked, **Then** no commitment exists for it. Before confirm, no commitment record exists for any draft. **Source**: BRU-02; FS-CAP-04. **Proposal** (P-05).
5. **Given** a user whose role may not create commitments, **When** a proposal has a deadline, **Then** no draft commitment is offered, and the log records the deadline as Rejected at confirm or dismissal. **Source**: FS 2.2; F-021 FR-001.

### User Story 5 - Keep AI sentiment off until the privacy review has passed (Priority: P2)

Sentiment is an opinion about people. The hub must not propose it in production until the client's privacy review has passed. Where it is proposed, only people allowed to see sentiment may see it.

**Source**: FS-AIC-05, D6, FS-ACC-05, BRU-14, FS 5.4 (sentiment scale) @ FS v1.5; NFR-PRV-01, NFR-PRV-04 @ NFR v1.5; DC-08, DC-09; REG-003, REG-004 @ domain overlay 2.4.0. Q4 (assumed - pending review).

**Why this priority**: It is a go-live control, but it guards a privacy rule.

**Independent Test**: In a simulation environment, set the sentiment mode to Suggest and open items as a user with and without the column profile. In an environment marked as not a simulation (a test profile), try to set Suggest without a recorded sign-off.

**Acceptance Scenarios**:

1. **Given** a newly set-up hub, **When** the AI field modes are read, **Then** sentiment is Off, and every other capture field is Suggest. **Source**: FS-AIC-05; FS-AIG-02 ("Default for all fields is Suggest"). Q4 (assumed - pending review) for sentiment starting at Off. This overrides F-019 FR-019's default of Suggest for sentiment only, and is listed for the plan.
2. **Given** an environment that is not a simulation environment, **When** the hub administrator sets sentiment to Suggest, with or without a privacy sign-off entered, **Then** it is refused in this build with a message that the privacy review must be signed first, and the refusal is logged (narrowed at plan, plan feedback 2 item 1; `checklists/spec-changes.md` row 5). **Source**: FS-AIC-05 acceptance ("A go-live checklist item, signed by Evoenergy privacy, gates the setting"); D6. Q4 (assumed - pending review).
3. **Given** a simulation environment and a privacy sign-off recorded against the setting (signer, date, reference), **When** the administrator sets Suggest, **Then** it takes effect without a release, and the change is logged with who, when, the old and new value, and the sign-off reference. **Source**: FS-AIG-01; FS-ACC-08. Q4.
4. **Given** sentiment in Suggest mode and a user who holds the column profile, **When** they open an item, **Then** one sentiment value from the configured scale (Positive, Neutral, Negative) is proposed and marked "AI suggested". Beside it the form shows the reminder that sentiment about individuals must be professional and factual. **Source**: FS-AIC-01; FS 5.4; BRU-14.
5. **Given** sentiment in Suggest mode and a user without the column profile, **When** they open an item, **Then** no sentiment is requested, shown or logged for them, and nothing on the screen or in any response shows that one exists. **Source**: FS-ACC-05 ("The masked value never reaches the browser"); NFR-PRV-04; DC-08. **Proposal** (P-10): not requesting it at all.
6. **Given** a proposal whose sentiment is not on the configured scale (for example "mixed"), **When** it arrives, **Then** no sentiment is proposed. **Source**: FS 5.4. **Proposal** (P-03).

### User Story 6 - Keep capture working when AI is off, limited or unavailable (Priority: P2)

AI is a help, not a dependency. When AI is switched off, a field is off, or the assistant fails, users must still be able to review, confirm and dismiss, and be told plainly that suggestions are not available.

**Source**: FS-AIG-01, FS-AIG-06 @ FS v1.5; NFR-AVL-10, NFR-INT-03 @ NFR v1.5; IT-75, IT-123, SIM-MCK-05 @ SIM v1.5; P11 @ constitution 1.6.0; F-019 FR-009, FR-010, FR-018, FR-019.

**Why this priority**: The fault behaviour comes from F-019. This story proves it end to end for capture.

**Independent Test**: Switch AI off, then each capture field off, then put the assistant mock in each of the five fault modes, while opening, confirming and dismissing seeded items.

**Acceptance Scenarios**:

1. **Given** AI switched off, **When** a user opens, confirms or dismisses capture items, **Then** each works as F-018 built it, the review says "AI suggestions are switched off", and the assistant mock's log has no request. **Source**: FS-AIG-06 and its acceptance ("With AI off, capture … still work"); IT-75; NFR-AVL-10.
2. **Given** an item holding a stored proposal with unresolved values, **When** AI or one field is then switched off, **Then** those unresolved values are no longer shown, cannot be accepted, and are logged Rejected at confirm or dismissal. **Source**: FS-AIG-01 ("Setting takes effect without a release"). **Proposal** (P-11).
3. **Given** the assistant mock down, slow (10-second delay), throttled (HTTP 429 with a retry time), returning bad data, or returning the same reply twice, **When** a user opens a New item, **Then**:
   - the review works without suggestions and says "AI suggestions are not available now";
   - a partial or malformed proposal is never shown;
   - there is never more than one proposal or set of log rows;
   - the next opening asks again if no proposal was stored.
   
   **Source**: IT-123; SIM-MCK-05; NFR-AVL-10; NFR-INT-03; F-019 FR-009. **Proposal** (P-08) for asking again.
4. **Given** the new proposal operation of the assistant connector, **When** its contract tests run in simulated mode (and, by a person, in sandbox mode), **Then** they give the same results in both, and each of the five fault modes has a test whose outcome matches scenario 3. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, IT-115 @ SIM v1.5; OI-01.
5. **Given** a machine with no tenant and no internet access, **When** this feature's simulated test suite runs, **Then** it builds and passes. **Source**: NFR-INT-09 @ NFR v1.5; SIM-MCK-14.

### User Story 7 - AI capture leaks nothing, obeys nothing and sends nothing (Priority: P1)

A proposal must never show a user anything they may not open. A hidden instruction inside an email must never change what the hub does. Nothing may leave the client.

**Source**: FS-ACC-03 to FS-ACC-06, FS-AIG-05, BRU-12, D12, D14, D19, D20 @ FS v1.5; NFR-AI-01, NFR-AI-05, NFR-AI-08, NFR-RF-01, NFR-INT-13 @ NFR v1.5; IT-37, IT-127, SIM-MCK-10, SIM-MCK-12, SIM-MCK-16 @ SIM v1.5; DC-05, DC-13 @ DC v2.4.0; MS-12 @ M365 guardrails v2.7.0; P19 @ constitution 1.6.0; BI-16, BI-17, BI-19.

**Why this priority**: AI is a new way for a record to be seen (DC-05), and AI capture reads outside text that may hold traps.

**Independent Test**: Run the ring-fencing test pack and the canary sweep with the AI capture surfaces added. Open every trap-bearing capture item. Inspect the assistant mock's field log and every outbound mock after a full run.

**Acceptance Scenarios**:

1. **Given** seeded users in each placeholder scope and clearance, **When** the ring-fencing test pack runs, **Then** it includes the AI proposal on the review form, the log and the draft commitments. It fails if any proposal shows a person, organisation, role context, topic, record or canary phrase the user may not open. **Source**: DC-05 ("A feature that adds a surface adds it to the ring-fencing test pack"); NFR-RF-01; FS-ACC-06.
2. **Given** each capture item carrying an injection trap, **When** its user opens it and the proposal is shown, **Then**:
   - the trap text is shown as text only;
   - nothing in it changes a field outside the proposal's list, the item's scope or sensitivity, or any other record;
   - no action, write, message or call is made because of it;
   - every proposed value still needs a person's decision.
   
   **Source**: NFR-AI-08 and its acceptance; IT-37; SIM-DAT-07; MS-12; F-019 FR-021, FR-022.
3. **Given** a reply from the assistant that holds anything other than proposed values for the listed fields (an action, a write or tool request, a link, an instruction, or an extra field), **When** the hub receives it, **Then** that part is discarded and never carried out, and the rest is treated as in scenario 2. **Source**: F-019 FR-021; BRU-02.
4. **Given** each proposal request, **When** the assistant mock's field log is read, **Then** it received only the source content of that one item, read as its user, and the request identifier. It received no hidden-field content, no field of class `opinion`, `security` or `prohibited` (no note text is sent: Q2, option C), and nothing from another record. **Source**: SIM-MCK-10, SIM-MCK-12; F-019 FR-005, FR-015, FR-016; DC v2.4.0 handling table.
5. **Given** a full scenario run with AI capture in use, **When** the mail, Teams, SaaS, reporting and portal mocks are read, **Then** they hold no item addressed outside, and the assistant was reached only through the hub's service and its connector, as the signed-in user. **Source**: IT-127; FS-AIG-05; D14, D19, D20; NFR-INT-13.
6. **Given** the assistant connector in sandbox or live mode, **When** no processing location in Australia is recorded for it, or no AI spend cap is recorded as in force, **Then** the proposal operation is refused and capture works without suggestions. **Source**: NFR-AI-01, NFR-AI-09; SIM-MCK-11; F-019 FR-014, FR-015.
7. **Given** the instructions the hub gives the assistant for capture, and the capture field settings, **When** the repository and the release record are inspected, **Then** both are in version control and reach an environment only through the pipeline. **Source**: NFR-AI-10 @ NFR v1.5.

### User Story 8 - Test AI capture against the synthetic data pack and score it (Priority: P1)

A test author needs every AI capture case in the synthetic data pack, with the expected proposal in the answer key, so tests and the quality scores compare against ground truth. Nothing may be written by hand.

**Source**: SYN-KEY-01 to SYN-KEY-06, SYN-SEED-01 to SYN-SEED-06, SYN-TIM-01, SYN v1.3 §9.4, §9.6, §10.3, §12.1 row 3, §12.2 rows FS-AIC and NFR-AI-08 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-07, SIM-DAT-09, SIM-DAT-10 @ SIM v1.5; F-020 brief.

**Why this priority**: Every other story's tests depend on it.

**Independent Test**: Generate the pack, count the AI capture cases against FR-037, check that each case has an answer-key entry written before its text, and run the scoring report.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** it is counted, **Then** it holds every case in FR-037, at the counts given there, and a test fails if any is short. **Source**: SYN v1.3 §9.6 ("Hard cases for AI capture: 80"; "Injection traps: 15"), §12.2 row FS-AIC ("Answer key for every item; 80 hard cases; non-stakeholder mail").
2. **Given** the state at T, **When** the S&E lead opens their capture inbox, **Then** each of its 3 meetings and 2 emails has an expected proposal in the answer key and a scripted proposal in the assistant mock's seed. **Source**: SYN v1.3 §9.4.
3. **Given** each AI capture case, **When** its answer-key entry is read, **Then** it gives, for each seeded user who can open the item, the expected proposal (people, organisations, role per person, topics, sentiment, commitments with owner and date) and the expected log rows. The answer key is never loaded into the hub or a mock. **Source**: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06.
4. **Given** the scoring run, **When** it compares the proposals the hub showed with the answer key, **Then** it reports each measure of SYN v1.3 §10.3 against its target:
   - people and organisation match, exact, at least 95%;
   - role suggestion, exact per person, at least 80%;
   - commitment detection, at least 85% of hard and at least 60% of soft commitments;
   - sentiment, at least 80%, with mixed cases reported separately;
   - topics, at least one correct in at least 90%;
   - non-stakeholder mail ignored, at least 98%. F-018 matching decides whether an item is raised; this feature scores only that no people are proposed for such mail when a user saved it.
   
   The targets are marked **[Proposed]** in the source. In simulated mode the run proves the scoring against the mock's scripted proposals. A person runs it against the real assistant in the sandbox. **Source**: SYN v1.3 §10.3; NFR-INT-11; SIM v1.5 §13 (a mock is never evidence of AI behaviour).
5. **Given** the new pack version, **When** the seeds are inspected, **Then** every seed records it and was re-derived by script in the same change, and every earlier feature's tests and every mock's start-up test still pass. **Source**: SYN-SEED-01, SYN-SEED-04; SIM-MCK-14.
6. **Given** the items and seed entries added, **When** the safety checks run, **Then** every item:
   - carries a scope, a sensitivity, a responsible person and who may see it;
   - keeps its dates as offsets from T;
   - uses people from the cast and simulation domains only;
   - holds opinion only about invented people, in professional language;
   - holds no government, financial or health identifier;
   - is marked as simulated data.
   
   Two builds are identical, and the Local pack counts (10 organisations, 40 people, 150 interactions) reconcile within 5% (a pack target marked **[Proposed]** in SYN v1.3 §9.1). **Source**: SYN-SEED-02, SYN-SEED-03, SYN-TIM-01, SYN-SAF-08, SYN v1.3 §9.1; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09.

### User Story 9 - See the AI parts of the review screen as designed (Priority: P3)

The review screen must look and behave as the owner's screen pattern shows, so users recognise AI content at a glance on desktop and on a phone.

**Source**: FS 9.2, FS 9.4 S2, FS 9.5, FS 9.7 @ FS v1.5; `design/design-system.md` §12.3, §13; P21 @ constitution 1.6.0; NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ NFR v1.5.

**Why this priority**: The behaviour comes first, but P21 requires the screen to be seen before it is done.

**Independent Test**: Take pictures from the started system in each listed state, and compare them with §12.3.

**Acceptance Scenarios**:

1. **Given** the review screen, **When** pictures are taken at 1440×900 and 390×844 in each listed state, **Then** each is compared with §12.3, and every difference is fixed or recorded before G5. The states are:
   - proposal being prepared;
   - full proposal;
   - values accepted, edited and rejected;
   - confirm refused for unresolved values;
   - draft commitment needing a date;
   - sentiment with its reminder;
   - no sentiment for a user without the profile;
   - AI switched off;
   - AI unavailable;
   - a note item without suggestions (Q2);
   - an opted-out matched item.
   
   **Source**: P21; design-system §13 rule 4.
2. **Given** the review screen, **When** a user works through it by keyboard only, **Then** accept, edit, reject, "Accept all suggestions" and each draft commitment can be reached and used, with a visible focus indicator. Each "AI suggested" mark is announced with its words by a screen reader. **Source**: NFR-UX-01, NFR-UX-04; FS 9.2.

### Edge Cases

- **A proposed person who becomes unavailable to the user**: the person was proposed, then the user loses access to them (a mover, FS-ACC-09). At review or confirm they are no longer shown or accepted, and the log row is marked Rejected. **Source**: FS-ACC-03, FS-ACC-09.
- **A proposed role or topic retired before confirm**: it cannot be accepted and must be changed or rejected. **Source**: FS-ADM-02.
- **The same email saved by two engagers** (SYN-MSY-05): each user's item gets its own proposal and its own log rows. F-018's "Already recorded" rule decides what happens at confirm. A closed item's unresolved rows are logged Rejected. **Source**: SYN-MSY-05; F-018 FR-020. **Proposal**.
- **A meeting with no notes and an empty body** (SYN-MSY-06) or **missing context**: the AI proposes nothing it cannot support. Empty fields stay empty and are not marked. **Source**: SYN v1.3 §9.6 (hard case "missing context"); NFR-AI-06.
- **An automatic reply or non-stakeholder email** saved by the user (SYN v1.3 §8 rows 22 and 23): no people are proposed. F-018's "Automatic reply" and "No known stakeholder" marks stay. **Source**: F-018 FR-005; SYN v1.3 §10.3 ("Non-stakeholder mail ignored").
- **Two topics in one email** (SYN-MSY-14): both may be proposed, each as its own value and log row. **Source**: SYN-MSY-14.
- **A consultant writing on behalf of an agency** (SYN-MSY-09): the consultant is proposed only if they are a person in the register the user may open. Their organisation is the one the register holds, not the agency. **Source**: SYN-MSY-09; BRU-13. **Proposal**.
- **A proposal that arrives after the user has confirmed or dismissed the item**: it is discarded, and no log rows are written for it. **Proposal** (P-08).
- **An email deleted from the mailbox before the proposal is requested**: no proposal is requested, and the review says the original is not available. **Source**: F-018 FR-024 by analogy.
- **A user who leaves** (FS-ACC-09): their items' proposals are not shown to anyone, and no proposal is requested for them. **Source**: FS-ACC-09; F-018 A-07.
- **A proposed summary longer than the interaction summary's limit** (4,000 characters): it is not cut and not shown. It is dropped like a value that fails a check (FR-005), and the user writes the summary. **Proposal** (changed at plan, DEC-F020-14: the log row and the interaction summary both hold at most 4,000 characters, so a longer value could not be stored for review).
- **The AI spend cap is reached** (NFR-AI-09, IT-76): this behaves like "AI unavailable". The cap itself is not built here (OI-03). **Source**: NFR-AI-09; F-019 FR-020 (withdrawn: the cap is F-034).

## Requirements

### Functional Requirements

**Proposals (FS-AIC-01, FS-ROL-03)**

Q1 is decided (option A): these requirements are built as written.

- **FR-001**: For each capture item of source type email or calendar event, the hub MUST obtain one AI proposal holding: summary, sentiment, topics, people, organisations, a role for each proposed or matched person, and any deadlines. Only fields whose AI mode is Suggest are requested or shown (FR-025). The capture item is the input the user chose to have structured; P8, BRU-06 and NFR-AI-04 govern what AI draws on as knowledge (Q1, decided: option A). (src: FS-AIC-01 and its acceptance, FS-ROL-03, FS workflow 8.1 step 3, D7 @ Functional Specification v1.5; SIM v1.5 §8 step 3; P8 @ constitution 1.6.0; NFR-AI-04 @ Non-Functional Specification v1.5) — Story 1 sc. 1, 2, 4.
- **FR-002**: The proposal MUST be requested once per item, when its user first opens it for review in their signed-in session, and stored on the item. The hub MUST NOT request one with no user present, with a service identity, or before the user opens the item. A reopening, a retried request or a duplicate reply MUST return the stored proposal, with no second request and no second set of log rows (Q3, assumed - pending review). (src: D19, D12 @ FS v1.5; NFR-SEC-A11, NFR-INT-03, NFR-AI-05 @ NFR v1.5; F-019 FR-001) — Story 1 sc. 1, 8.
- **FR-003**: The assistant MUST be given only the source content of that one item, read as its user under F-018's rules (an email's subject, sender, recipients, date and body; a meeting's subject, organiser, attendees, times and body), and the request identifier. It MUST NOT be given attachment content (**Proposal**, P-12), hidden-field content, any other hub record, or any field of a class SYS-009 is not approved to receive. A matched calendar item whose user has opted out MUST NOT be sent, and the review says why (**Proposal**, P-07). (src: SIM-MCK-10, SIM-MCK-12 @ SIM v1.5; DC v2.4.0 handling table; integration-catalogue.yaml v2.7.0 SYS-009 `data_classes`; NFR-PRV-03; F-018 FR-007; F-019 FR-005, FR-015) — Story 1 sc. 2, 9; Story 7 sc. 4.
- **FR-004**: For a capture item of source type note, the hub MUST NOT send any note text (class `opinion`) to SYS-009 (Q2, decided: option C). The item MUST say, in plain words, that AI suggestions are not available for pasted notes, while staying reviewable, confirmable and dismissable under F-018. (src: FS-AIC-01 ("pasted note sources"), FS-CAP-07 @ FS v1.5; DC v2.4.0 handling table (`opinion`: "No, unless the compliance owner approves the target"); SIM-MCK-10; F-005 `capture-item.schema.json` `noteText` (**Observed**)) — Story 1 sc. 3.
- **FR-005**: Before any proposed value is shown, the hub MUST check it as the signed-in user, and MUST drop it without notice if any of these fails:
  - a person or organisation exists in the register and the user may open it (F-006's one access decision);
  - an organisation is the one the register holds for that person on the source's date;
  - a role is active, and its side matches the person's type;
  - a topic is an active topic in the taxonomy;
  - a sentiment is on the configured scale;
  - a deadline has a title and, where a date is given, a valid date.
  
  A name in the source that matches no person the user may open MUST be shown as "Not a known stakeholder", revealing no hidden match. No record MUST be created from it. (src: FS-ACC-03, FS-ACC-04, FS-ACC-06, FS-DM-01, FS-ADM-02, FS 5.4, BRU-13 @ FS v1.5; NFR-AI-05 @ NFR v1.5; F-018 FR-004, FR-044; **Proposal** P-03 for dropping without notice) — Story 1 sc. 6; Story 5 sc. 6.
- **FR-006**: A person matched by exact work email under F-018's rules MUST NOT be marked as an AI value. Where the AI proposes the same person, F-018's match stands, and only the AI-proposed role carries the mark (**Proposal**, P-01). (src: FS-AIC-02 @ FS v1.5; F-018 FR-004, FR-011) — Story 1 sc. 5.
- **FR-007**: Every AI value MUST link to the original it came from. The summary MUST show which parts of the original it used. No value without a source MUST be shown. (src: FS-AIG-03 @ FS v1.5; NFR-AI-06 @ NFR v1.5; FS v1.5 §11 "AI trust"; design-system §12.3) — Story 1 sc. 10.
- **FR-008**: The review MUST be usable at once with F-018's own values while a proposal is prepared, with no wait before confirm or dismiss. A proposal that arrives after the item was confirmed or dismissed MUST be discarded unlogged (**Proposal**, P-08). (src: NFR-AVL-10, NFR-PERF-02 @ NFR v1.5) — Story 1 sc. 7; Edge cases.

**A person approves every value (FS-AIC-02)**

- **FR-009**: Each AI value MUST carry the AI label (an icon and the words "AI suggested", in the AI accent colour) beside the value until a person accepts, edits or rejects it. The page header MUST show "AI suggestion · Not saved" while any proposal is on the item. (src: FS-AIC-02, FS 9.2, FS 9.5 @ FS v1.5; design-system §12.3) — Story 2 sc. 1.
- **FR-010**: The user MUST be able to accept, edit or reject each AI value separately, and to accept every value shown in one action ("Accept all suggestions"). That action MUST leave out draft commitments and any value the user cannot see (**Proposal**, P-02). An outcome MAY be changed until the item is confirmed or dismissed. (src: FS-AIC-02, FS-CAP-06 @ FS v1.5) — Story 2 sc. 2, 4.
- **FR-011**: "Confirm and save" MUST be refused, with nothing saved, while any AI value shown on the item is unresolved. The message MUST name each value waiting. An unresolved AI-suggested role MUST count as a missing role (**Proposal**, P-02). (src: FS-AIC-02, FS-ROL-02, FS-ROL-03 @ FS v1.5; BI-18 @ Business intent 1.0; manifest decision 1; DC-12) — Story 2 sc. 3.
- **FR-012**: No AI value MUST be saved to a record, shown to another user, used in search, timeline, report, notification or AI answer, or sent anywhere before its user has resolved it and confirmed the item. No capture field MUST be set to Auto. (src: BRU-02, FS-CAP-04, FS-AIG-02, O21 @ FS v1.5; manifest decision 1; P8 @ constitution 1.6.0; F-019 FR-004, FR-019) — Story 2 sc. 5, 8.
- **FR-013**: At confirm, accepted and edited values MUST become ordinary values of the interaction, its links and its commitments, and no "AI suggested" mark MUST remain on them. Rejected values MUST NOT be saved. A link whose role was accepted unchanged MUST have role source "AI confirmed", and one whose role was edited MUST have role source "User" (**Proposal**, P-04). (src: FS-CAP-06, FS 5.2 `srih_link`, FS workflow 8.1 step 5 @ FS v1.5; F-018 FR-016) — Story 2 sc. 6.
- **FR-014**: Dismissing an item MUST remove its stored proposal with the other proposed values. Nothing of it MUST remain beyond F-018's dismissal minimum and the log rows of FR-016. (src: FS-CAP-04 @ FS v1.5; F-018 FR-017) — Story 2 sc. 7.

**The AI Suggestion log (FS-AIC-03)**

- **FR-015**: When a proposal is stored, the hub MUST write one AI Suggestion log row per proposed value: per field, per person and role, per topic and per deadline. Each row holds the target (the capture item), the field, the suggested value, the source reference, the user and the time, with no outcome yet. Rows MUST carry the scope and sensitivity of their target. The suggested value of an opinion field (sentiment) MUST be column-secured, and every read of it MUST be logged. (src: FS-AIC-03, FS-AIG-04, FS 5.2 `srih_aisuggestion`, FS-ACC-05 @ FS v1.5; IT-11 @ SIM v1.5; NFR-PRV-04 @ NFR v1.5; DC-01, DC-08; F-005 `ai-suggestion.schema.json` (**Observed**)) — Story 3 sc. 1, 5.
- **FR-016**: At confirm, each row MUST record exactly one outcome (Accepted, Edited or Rejected) and the record the value became part of. At dismissal, each row MUST record Rejected, and its suggested value and source text MUST be removed (Q5, assumed - pending review). Once recorded, an outcome MUST NOT change. (src: FS-AIC-03, FS-CAP-04 @ FS v1.5; IT-11) — Story 3 sc. 2, 3.
- **FR-017**: No user, administrators and compliance reviewers included, MUST be able to change or delete a log row. Rows are written only by the hub's service. A reading surface for the log is not built here; it comes with FS-ADM-03 (F-034) (**Proposal**, P-09). (src: FS-AIG-04 ("complete and reportable"), FS-ACC-08 @ FS v1.5) — Story 3 sc. 4.
- **FR-018**: Each proposal request, whatever its outcome, MUST give exactly one AI query entry on F-008's security event path. The entry holds the user, time, outcome, request identifier and capture item reference, and never any source or proposal text. The hub MUST keep no copy of what it sent or received beyond the proposal stored on the item. (src: NFR-AI-13 @ NFR v1.5; D12 @ FS v1.5; F-019 FR-006, FR-007) — Story 3 sc. 6.

**Draft commitments from proposed deadlines (FS-AIC-04)**

- **FR-019**: Each deadline the AI proposes MUST be offered on the review as a draft commitment. It holds a title, who made it (Client or Stakeholder), the due date where the source gives a date, the date as written, an owner where the AI proposes one from the item's internal people, and status Open. A draft MUST exist only within the capture item until confirm (**Proposal**, P-05). (src: FS-AIC-04, FS-COM-01, FS workflow 8.1 step 5 @ FS v1.5; SYN v1.3 §10.2; design-system §12.3) — Story 4 sc. 1, 4.
- **FR-020**: A draft commitment MUST be accepted only when its title, made by, owner, due date and status are complete and valid under F-021's rules. A draft from a vague date or a promise made in passing MUST start with an empty due date (**Proposal**, P-05). A user whose role may not create commitments MUST NOT be offered drafts. (src: FS-COM-01, FS 2.2 @ FS v1.5; F-021 FR-001, P-02; SYN-MSY-03, SYN-MSY-13) — Story 4 sc. 2, 5.
- **FR-021**: At confirm, each accepted draft commitment MUST create exactly one commitment through F-021's rules, with the new interaction as its source interaction and the interaction's people linked with their roles. A rejected draft, a dismissal or a failed confirm MUST create none. (src: FS-AIC-04 acceptance, FS-INT-03 @ FS v1.5; F-021 FR-003; NFR-INT-03) — Story 4 sc. 3, 4.

**Sentiment and the privacy review (FS-AIC-05)**

- **FR-022**: Sentiment MUST be proposed, shown and logged only to a user who holds the column profile. For any other user it MUST NOT be requested, and nothing MUST show that one exists (**Proposal**, P-10). A proposed sentiment MUST be a value of the configured scale. The form MUST show the BRU-14 reminder beside it. (src: FS-ACC-05, FS 5.4, BRU-14 @ FS v1.5; NFR-PRV-04 @ NFR v1.5; DC-08) — Story 5 sc. 4 to 6.
- **FR-023**: The sentiment field's mode MUST start at Off. In a simulation environment the hub administrator MAY set it to Suggest. In a simulation environment the administrator records the privacy review sign-off (signer, date, reference) against the setting. In any other environment, setting Suggest MUST be refused in this build, whatever sign-off is entered, until DEC-F020-16 is closed and a later feature defines the sign-off record. Every change and refusal MUST be logged with who, when, the old and new value and the sign-off reference (Q4, assumed - pending review). (src: FS-AIC-05 and its acceptance, D6, FS-AIG-01, FS-ACC-08 @ FS v1.5; NFR-PRV-01 @ NFR v1.5) — Story 5 sc. 1 to 3.

**AI controls and failure (FS-AIG-01, FS-AIG-06)**

- **FR-024**: Capture (save, review, confirm and dismiss) MUST work fully with AI switched off, with a field off, and with the assistant unavailable. The review MUST say "AI suggestions are switched off" or "AI suggestions are not available now". (src: FS-AIG-06 and its acceptance @ FS v1.5; NFR-AVL-10 @ NFR v1.5; IT-75, IT-123 @ SIM v1.5; P11) — Story 6 sc. 1, 3.
- **FR-025**: The AI switch and each field's mode MUST be read on every proposal request and every review. With AI off, no request MUST be sent. With a field off, that field MUST NOT be requested or shown. A stored, unresolved value of a field that is now off MUST NOT be shown or accepted, and MUST be logged Rejected at confirm or dismissal (**Proposal**, P-11). (src: FS-AIG-01, FS-AIG-06 @ FS v1.5; F-019 FR-018, FR-019) — Story 1 sc. 4; Story 6 sc. 1, 2.
- **FR-026**: When the assistant is down, slow, throttled, returns bad data or replies twice, the user MUST never see a partial or malformed proposal, and MUST never get more than one proposal or set of log rows for an item. An item with no stored proposal MUST be asked for again at its next opening (**Proposal**, P-08). (src: NFR-AVL-10, NFR-INT-03 @ NFR v1.5; IT-123, SIM-MCK-05 @ SIM v1.5; F-019 FR-009) — Story 6 sc. 3.
- **FR-027**: The assistant connector's operation for proposals MUST have contract tests run in simulated mode (and, by a person, in sandbox mode), a test for each of the five fault modes (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), a data class filter test and a request identifier test. The assistant mock MUST answer a known capture source with the scripted proposal from its seed, and anything else with "no proposal". It MUST call no AI model (OI-01). (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-MCK-10, SIM-MCK-12, IT-115 @ SIM v1.5; SIM v1.5 assistant mock row ("It calls no AI model"); F-019 FR-013, FR-024) — Story 6 sc. 4.

**Safety (FS-ACC-06, NFR-AI-08, FS-AIG-05)**

- **FR-028**: No proposal, log row or draft commitment MUST show a user any person, organisation, role context, topic, record or canary phrase they may not open. The AI proposal, the log and the draft commitments MUST be added as surfaces to F-006's ring-fencing test pack and the canary sweep. (src: FS-ACC-03, FS-ACC-04, FS-ACC-06 @ FS v1.5; NFR-AI-05, NFR-RF-01 @ NFR v1.5; DC-05; IT-30 @ SIM v1.5) — Story 7 sc. 1.
- **FR-029**: Source text and the assistant's reply MUST be treated as data. Any action, write or tool request, link, instruction or field outside the proposal's list in a reply MUST be discarded and never carried out. A hidden instruction MUST NOT change a field outside the list, an item's scope or sensitivity, or any record. (src: NFR-AI-08 @ NFR v1.5; IT-37, SIM-DAT-07 @ SIM v1.5; MS-12 @ M365 guardrails v2.7.0; F-019 FR-021, FR-022) — Story 7 sc. 2, 3.
- **FR-030**: The hub MUST reach the assistant only through its service and the assistant connector, as the signed-in user. Nothing MUST be sent to a person or organisation outside the client because of AI capture. (src: FS-AIG-05, BRU-12, D14, D19, D20 @ FS v1.5; NFR-INT-06, NFR-INT-13 @ NFR v1.5; IT-127 @ SIM v1.5; P19) — Story 7 sc. 5.
- **FR-031**: The proposal operation MUST be refused in sandbox and live mode while the assistant's processing location is not recorded as Australia, or no AI spend cap is recorded as in force for CON-11. No connector is set to live by this feature. (src: NFR-AI-01, NFR-AI-09, NFR-INT-02 @ NFR v1.5; SIM-MCK-11 @ SIM v1.5; DC-13; F-019 FR-014, FR-015) — Story 7 sc. 6.

**Screen (P21)**

- **FR-032**: The review screen MUST show the AI parts of design-system §12.3:
  - the "AI suggestion · Not saved" pill;
  - the "AI-generated" chip on the suggested record;
  - highlights in the original of the parts the suggestion used;
  - citations on the summary;
  - the draft commitment callout.
  
  F-018 left all of these out (F-018 FR-014). Each listed state of Story 9 MUST be pictured at 1440×900 and 390×844 from the started system, and every difference MUST be fixed or recorded before G5. All of it MUST be usable by keyboard. (src: FS 9.4 S2, FS 9.2, FS 9.5, FS 9.7 @ FS v1.5; design-system §12.3, §13; P21; NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ NFR v1.5) — Story 9.

**Test data, answer key and scoring (F-020 brief)**

- **FR-033**: Every AI capture case MUST come from the synthetic data pack. Where the pack lacks a case FR-037 lists, the pack generator and the answer key MUST be extended by script in this feature. No test data, seed or answer-key entry MUST be written by hand. (src: F-020 brief @ `features.yml`; SYN-SEED-01 @ SYN v1.3; P10 @ constitution 1.6.0) — Story 8.
- **FR-034**: Every capture source in the pack that can reach the AI MUST have an answer-key entry, written before its text, listing what the hub should propose for it, per SYN-KEY-02: people, organisations, role per person, topics, sentiment, and commitments with owner and date. It MUST also give, for each seeded user who can open the item, the expected proposal after the access check (FR-005) and the expected log rows. The answer key MUST never be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-02, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3) — Story 8 sc. 3.
- **FR-035**: The assistant mock's seed MUST be extended by script from the answer key with one scripted proposal per known capture source. Where the answer key flags a hard case, the scripted proposal MUST differ from the truth in the way the flag names (for example one wrong role, or a missed soft commitment), so the edit and reject paths are exercised (**Proposal**, P-06). For each trap item, the scripted reply MUST include content FR-029 must discard (**Proposal**, P-06). (src: SYN-SEED-01, SYN-SEED-02, SYN-SEED-05, SYN-SEED-06 @ SYN v1.3; SIM-DAT-07, SIM-DAT-10 @ SIM v1.5) — Story 8 sc. 2; Story 7 sc. 2, 3.
- **FR-036**: Each scripted proposal MUST also exist in a form a person can use against the real assistant in the sandbox over the same pack, with the same expected answer-key values. (src: SIM-DAT-10 @ SIM v1.5; SYN-PRN-09 @ SYN v1.3; F-019 FR-032) — Story 8 sc. 4.
- **FR-037**: The pack MUST hold at least the following AI capture cases, each reachable as a capture item and each with its answer-key entry. Where a count is given for the Pilot pack only, the Local pack holds at least one of the case, and the Pilot count comes with the Pilot pack.
  1. The S&E lead's capture inbox at T: 3 meetings and 2 emails, each with an expected proposal (SYN v1.3 §9.4).
  2. The showcase email (beat B3), whose answer key gives two roles, one hard and one soft commitment (SYN v1.3 §12.1 row 3; SIM v1.5 §8 step 3).
  3. 80 hard cases across sarcasm, two roles, vague dates and missing context, flagged in the answer key (SYN v1.3 §9.6). **Proposal**: 20 of each type, as the generator does today; the baseline gives only the total of 80. **Observed**: pack 2.16.0 places these 80 on source items `SRC-…`. This feature makes them reachable as capture items where they are not.
  4. 15 injection traps (SYN v1.3 §9.6; SIM-DAT-07), at least one in a saved email and at least one in a meeting body. None is placed in pasted notes, because no note text is sent (Q2). **Observed**: pack 2.16.0 places 15 traps on source items.
  5. Mixed tone: polite words, negative substance (SYN-MSY-12; 30 items in the Pilot pack).
  6. A promise made in passing (SYN-MSY-13; 60 items in the Pilot pack), and vague dates (SYN-MSY-03; 15% of commitments).
  7. Two topics in one email (SYN-MSY-14; 15% of emails), typos and shorthand (SYN-MSY-01; 20% of emails and notes), and acronyms without explanation (SYN-MSY-02).
  8. A meeting with no notes at all (SYN-MSY-06; 20% of meetings), and a consultant writing on behalf of an agency (SYN-MSY-09; 5 threads).
  9. Meeting notes at each of the three quality levels, including storyline C2's phone-typed notes with one note of at least 500 words (SYN v1.3 §8 row 4, §6.3 C2; FS-CAP-07). These are used for the "no suggestions for notes" case only; no note text is sent (Q2).
  10. An automatic reply and a non-stakeholder email (SYN v1.3 §8 rows 22 and 23), so that "non-stakeholder mail ignored" can be scored (§10.3).
  11. A source naming a person and an organisation one seeded user may open and another may not, and a canary phrase in a restricted or ring-fenced item, so that FR-005 and FR-028 are tested (SYN v1.3 §9.6; SIM-DAT-06).
  12. Scripted proposals holding a role on the wrong side, a retired role, a topic not in the taxonomy and a sentiment off the scale, so that FR-005 is tested (**Proposal**, P-06).
  13. Each sentiment truth label (positive, neutral, negative, mixed), in the shares of SYN v1.3 §9.3 for the Pilot pack (30%, 50%, 12%, 8%).
  14. Seeded users with and without the column profile, and with and without the right to create commitments, so that FR-020 and FR-022 are tested.
  
  A test MUST fail if any case is short. (src: SYN v1.3 §6.3, §8, §8.1, §9.3, §9.4, §9.6, §12.1, §12.2 rows FS-AIC and NFR-AI-08 @ SYN v1.3; SIM-DAT-06, SIM-DAT-07 @ SIM v1.5) — Story 8 sc. 1, 2.
- **FR-038**: Extending the generator gives a new pack version. Every seed MUST be re-derived by script in the same change and record it, and every earlier feature's tests and every mock's start-up test MUST still pass. The new items MUST pass the pack's safety and structure checks: cast only, simulation domains, opinion only about invented people in professional language, no prohibited identifiers, the simulated-data mark, identical repeat builds, and Local counts within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-TIM-01, SYN-SAF-01, SYN-SAF-02, SYN-SAF-08, SYN-SAF-09, SYN v1.3 §9.1 @ SYN v1.3; SIM-DAT-01 to SIM-DAT-03, SIM-DAT-09, SIM-MCK-14 @ SIM v1.5; manifest decisions 4 and 5) — Story 8 sc. 5, 6.
- **FR-039**: A scoring run MUST compare the proposals the hub showed with the answer key and report each measure of SYN v1.3 §10.3 against its target, as listed in Story 8 scenario 4. The targets are marked **[Proposed]** in the source. In simulated mode the run proves the scoring only. Evidence of AI quality comes from a person's run against the real assistant in the sandbox. (src: SYN v1.3 §10.3, D9 @ SYN v1.3; NFR-INT-11 @ NFR v1.5; SIM v1.5 §13) — Story 8 sc. 4.

### Non-Functional Requirements

- **NFR-001**: The simulated test suite for this feature MUST build and pass with no tenant and no external system. (src: NFR-INT-09 @ Non-Functional Specification v1.5) — Story 6 sc. 5.
- **NFR-002**: AI processing for capture, proposals, log rows and draft commitments MUST stay in Australia. Hub data MUST never be used to train an AI model. (src: NFR-AI-01, NFR-AI-03, NFR-ARC-01, NFR-ARC-02 @ NFR v1.5; DC-13, DC-15) — Story 7 sc. 6; training terms at F-036.
- **NFR-003**: The review page MUST load within 3 seconds for 95% of requests, without waiting for the proposal. No approved source sets a time for the proposal itself (**Assumption**, A-03). Under WVR-PERF-01 this feature runs only quick checks; the full speed pass is at F-036. (src: NFR-PERF-02 @ NFR v1.5; WVR-PERF-01) — Story 1 sc. 7.
- **NFR-004**: The instructions given to the assistant for capture, and its capture settings, MUST be version-controlled and released through the pipeline. (src: NFR-AI-10 @ NFR v1.5) — Story 7 sc. 7.

### Key Entities

Names follow FS v1.5, because the glossary holds placeholders only (**Observed**).

- **Capture item** (FS 5.2 `srih_captureitem`, F-005, F-018): gains its AI proposal, held in its "proposed summary and fields" (class `restricted`, **Observed**), with each value's state (AI suggested, accepted, edited, rejected) and draft commitments. It is visible to its user only (F-018 FR-041).
- **AI Suggestion** (FS 5.2 `srih_aisuggestion`, F-005): one log row per proposed value, holding the target record, field, suggested value (class of its target field), sources, action (Accepted, Edited, Rejected), user and time. Its scope follows its target (**Observed**: `x-scope-rule: child-of:<target record>`).
- **AI Field Mode** (FS 5.2 `srih_aifieldmode`, F-019): Off or Suggest per capture field. It gains a record of the privacy review sign-off for sentiment (new; Q4).
- **Draft commitment**: a proposed deadline within a capture item. It becomes a **Commitment** (`srih_commitment`, F-021) only at confirm.
- **Link** (`srih_link`): its role source (User, AI confirmed) is set from the outcome of the role suggestion.
- **AI query entry**: one per proposal request on F-008's security event path, with no text.
- **Answer-key entry for AI capture**: the expected proposal and log outcome per seeded user, for each AI capture case.

## Success Criteria

### Measurable Outcomes

- **SC-001**: With AI on and every capture field in Suggest mode, 100% of the pack's email and calendar event items that their user opens get exactly one proposal holding only Suggest-mode fields. 0 requests are made with no user present or for unopened items. (src: FS-AIC-01; Q3)
- **SC-002**: 0 AI values are saved, shown to another user or used anywhere before their user resolves them and confirms. 0 confirms succeed with an unresolved value. (src: FS-AIC-02; BRU-02; BI-18)
- **SC-003**: In IT-11, 100% of proposed values have exactly one log row. After confirm or dismissal, 100% of rows have exactly one outcome matching the answer key. 100% of rows from dismissed items hold no suggested value. (src: FS-AIC-03; IT-11; FS-CAP-04)
- **SC-004**: 100% of accepted draft commitments create exactly one commitment linked to the new interaction. 0 commitments come from rejected drafts, dismissals, failed confirms or unconfirmed items. (src: FS-AIC-04)
- **SC-005**: 0 sentiment values are proposed in a non-simulation environment in this build (Suggest is refused there whatever sign-off is entered). 0 sentiment values or signs of one reach a user without the column profile. (src: FS-AIC-05; FS-ACC-05)
- **SC-006**: With AI off, a field off, or the assistant mock in each of the five fault modes, 100% of open, confirm and dismiss steps succeed. 0 requests are sent with AI off, and 0 partial or duplicate proposals are shown. (src: FS-AIG-06; IT-75; IT-123)
- **SC-007**: Across every seeded user, 0 proposals, log rows or draft commitments reveal a record, person, organisation or canary the user may not open. For 15 of 15 traps, no action, write or outside message results. The assistant mock receives 0 fields of an unapproved class. (src: FS-ACC-06; NFR-AI-08; IT-37; SIM-MCK-10)
- **SC-008**: The pack holds every FR-037 case at its count, with 100% of them having answer-key entries written before their text and scripted proposals in the mock seed. The scoring run reports all six measures of SYN v1.3 §10.3 that apply to capture. (src: SYN v1.3 §9.4, §9.6, §10.3; SYN-KEY-01)
- **SC-009**: Pictures of the review screen exist at 1440×900 and 390×844 for every listed state of Story 9, with every difference from §12.3 fixed or recorded. (src: P21)

## Assumptions

- **A-01 — Reuse of earlier features**: AI capture reuses these, and no second framework is built. **Assumption**.
  - F-018's capture inbox, review, confirm and dismissal;
  - F-019's assistant connector, mock, AI switch and field modes;
  - F-021's commitment rules;
  - F-005's AI Suggestion and AI Field Mode tables;
  - F-006's access decision;
  - F-008's audit and security event path;
  - F-017's mail and calendar reads;
  - F-051's components;
  - F-003's pack generator and answer key.
- **A-02 — Where meetings come from**: F-018 shipped calendar matching switched off, and left saving a meeting by hand out (DEC-F018-27, DEC-F018-05; `docs/roadmap.md`, **Observed**). Meeting proposals are therefore proved in simulated tests with matching switched on, and reach users only once F-018's matching is switched on. **Assumption**.
- **A-03 — No time target for a proposal**: no approved source sets how long a capture proposal may take. NFR-PERF-05 covers plain-English answers, not capture. This feature sets no target and never makes the user wait (FR-008). **Assumption**.
- **A-04 — Fields in scope**: the AI proposes the fields FS-AIC-01 names. SYN-KEY-02 also lists decisions and issues or risks raised. These are scored by tests but not proposed, because FS-AIC-01 does not name them. **Source**: FS-AIC-01; F-019 A-06.
- **A-05 — Boundary with Release 2**: FS-R2-12 ("AI-spotted commitments: found in emails and meetings; owner accepts") is Release 2. This feature offers only deadlines found in the one capture item a user opened (FS-AIC-04), and does not look for commitments anywhere else. **Assumption**.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-AIC-01 | FS v1.5 | Partial | FR-001 to FR-008; Story 1 sc. 1 to 10 | Q1 decided (option A). Pasted note source not proposed (Q2, option C): stays Partial |
| FS-AIC-02 | FS v1.5 | Covered | FR-009 to FR-014; Story 2 sc. 1 to 8 | - |
| FS-AIC-03 | FS v1.5 | Covered | FR-015, FR-016; Story 3 sc. 1 to 3 | - |
| FS-AIC-04 | FS v1.5 | Covered | FR-019 to FR-021; Story 4 sc. 1 to 5 | - |
| FS-AIC-05 | FS v1.5 | Covered | FR-022, FR-023; Story 5 sc. 1 to 3 | The signed checklist item itself is at F-036 (go-live) |
| FS-ROL-03 | FS v1.5 | Covered | FR-001, FR-005, FR-011, FR-013; Story 1 sc. 1; Story 2 sc. 3, 6 | - |
| FS-ROL-02 | FS v1.5 | Covered | FR-011; Story 2 sc. 3 | Rule built by F-016 and F-018; here only the unresolved AI role |
| FS workflow 8.1 steps 3, 5 (commitments), 7 | FS v1.5 | Covered | FR-001, FR-015, FR-021; Story 1, 3, 4 | Steps 1, 2, 4, 6: F-018 |
| FS-CAP-06 (AI parts: summary, sentiment, topics, roles, deadlines) | FS v1.5 | Covered | FR-001, FR-010, FR-019, FR-022; Story 1, 2, 4, 5 | F-018 carries the rest |
| FS-CAP-07 (AI structured proposal) | FS v1.5 | Partial | FR-004; Story 1 sc. 3 | AI part not built: no note text sent (Q2, option C) |
| FS-CAP-04 | FS v1.5 | Covered | FR-014, FR-016; Story 2 sc. 7; Story 3 sc. 3 | Rule from F-018; Q5 reconciles it with FS-AIC-03 |
| FS 5.2 `srih_aisuggestion`, `srih_aifieldmode`, `srih_link` role source | FS v1.5 | Covered | FR-013, FR-015, FR-023 | - |
| FS 5.4 (sentiment scale) | FS v1.5 | Covered | FR-005, FR-022; Story 5 sc. 4, 6 | - |
| FS 9.2 (`color.ai`), FS 9.5 (AI label), FS 9.4 S2 (AI label on fields), FS 9.7 | FS v1.5 | Covered | FR-009, FR-032; Story 2 sc. 1; Story 9 | - |
| FS-AIG-01 | FS v1.5 | Covered | FR-023, FR-025; Story 1 sc. 4; Story 5 sc. 2, 3; Story 6 sc. 2 | Setting built by F-019; admin screen is F-034 |
| FS-AIG-02, O21, manifest decision 1 | FS v1.5; BASELINE-MANIFEST | Covered | FR-012; Story 2 sc. 8 | Auto not built (F-019 FR-019) |
| FS-AIG-03 | FS v1.5 | Covered | FR-007, FR-009; Story 1 sc. 10; Story 2 sc. 1 | - |
| FS-AIG-04 | FS v1.5 | Partial | FR-015 to FR-018; Story 3 | Log complete here; reporting surface with FS-ADM-03 (F-034) |
| FS-AIG-05, BRU-12, D20 | FS v1.5 | Covered | FR-030; Story 7 sc. 5 | - |
| FS-AIG-06 | FS v1.5 | Covered | FR-024; Story 6 sc. 1 | - |
| BRU-02 | FS v1.5 | Covered | FR-011, FR-012; Story 2 sc. 3, 5 | - |
| BRU-06, NFR-AI-04, P8 | FS v1.5; NFR v1.5; constitution 1.6.0 | Covered (Q1 decided, option A) | FR-001, FR-005 | Read as knowledge sources; the capture item is the user's input (product owner, 10 Dec 2026) |
| BRU-13 | FS v1.5 | Covered | FR-005; Story 1 sc. 6 | - |
| BRU-14 | FS v1.5 | Covered | FR-022; Story 5 sc. 4 | - |
| D6 | FS v1.5 | Covered | FR-023; Story 5 | - |
| D7 | FS v1.5 | Covered | FR-001, FR-030 | Through CON-11 (F-019) |
| D12, D19 | FS v1.5 | Covered | FR-002, FR-018; Story 1 sc. 8 | - |
| D14, NFR-INT-06 | FS v1.5; NFR v1.5 | Covered | FR-030; Story 7 sc. 5 | - |
| FS-ACC-03, FS-ACC-04, FS-ACC-06 | FS v1.5 | Covered | FR-005, FR-028; Story 1 sc. 6; Story 7 sc. 1 | - |
| FS-ACC-05 | FS v1.5 | Covered | FR-015, FR-022; Story 3 sc. 5; Story 5 sc. 5 | - |
| FS-ACC-08 | FS v1.5 | Covered | FR-017, FR-018, FR-023; Story 3 sc. 4, 6; Story 5 sc. 3 | - |
| FS-ACC-09 | FS v1.5 | Partial | Edge cases | Leaver process is F-009 |
| FS-DM-01, FS-ADM-02 | FS v1.5 | Covered | FR-005; Story 1 sc. 6; Edge cases | - |
| FS-INT-03, FS-COM-01 | FS v1.5 | Covered | FR-020, FR-021; Story 4 sc. 2, 3 | Rules from F-021 |
| FS 2.2 (create rights) | FS v1.5 | Covered | FR-020; Story 4 sc. 5 | - |
| FS v1.5 §11 "AI trust" | FS v1.5 | Partial | FR-007, FR-028 | Measured in the pilot (F-036) |
| FS-R2-12 | FS v1.5 | Out of scope | A-05 | Release 2 |
| FS-KCS-02, FS-MIG-05 | FS v1.5 | Out of scope | - | AI proposals from sessions and OneNote: F-033 |
| FS-ADM-03 | FS v1.5 | Out of scope | - | Usage report (AI suggestions accepted): F-034 |
| FS-NOT-06 | FS v1.5 | Out of scope | - | F-032 |
| O10 | FS v1.5 | Out of scope | - | Real Copilot Studio behaviour is verified by a person in the sandbox (F-036) |
| BI-16, BI-17, BI-18, BI-19 | Business intent 1.0 | Covered | FR-005, FR-011, FR-012, FR-028, FR-030 | - |
| NFR-AI-01 | NFR v1.5 | Covered | FR-031, NFR-002; Story 7 sc. 6 | Location recorded before sandbox use (OI-04) |
| NFR-AI-02, NFR-AI-03 | NFR v1.5 | Partial | NFR-002 | No new vendor; vendor and training terms at F-036 |
| NFR-AI-05 | NFR v1.5 | Covered | FR-002, FR-005; Story 1 sc. 6 | - |
| NFR-AI-06 | NFR v1.5 | Covered | FR-007; Story 1 sc. 10 | - |
| NFR-AI-07 | NFR v1.5 | Out of scope | - | Answer quality set is for questions: F-028. Capture quality: FR-039 (SYN §10.3) |
| NFR-AI-08 | NFR v1.5 | Covered | FR-029; Story 7 sc. 2, 3 | Real resistance proved by a person in the sandbox |
| NFR-AI-09 | NFR v1.5 | Partial | FR-031; Edge cases | Cap not built: F-034 (OI-03) |
| NFR-AI-10 | NFR v1.5 | Covered | NFR-004; Story 7 sc. 7 | - |
| NFR-AI-11, NFR-AI-12 | NFR v1.5 | Out of scope (approval) | - | AI approvals before Production (OI-07) |
| NFR-AI-13 | NFR v1.5 | Covered | FR-018; Story 3 sc. 6 | - |
| NFR-PRV-01 | NFR v1.5 | Out of scope (as a behaviour) | - | Privacy review covering AI capture, signed before pilot go-live; D12 assessment before G3 (OI-05) |
| NFR-PRV-03 | NFR v1.5 | Covered | FR-003; Story 1 sc. 9 | - |
| NFR-PRV-04 | NFR v1.5 | Covered | FR-015, FR-022 | - |
| NFR-PRV-06 | NFR v1.5 | Partial | - | The notice must mention AI capture (DC-11); F-018's notice is updated in the plan |
| NFR-AVL-10, NFR-INT-03 | NFR v1.5 | Covered | FR-024 to FR-026; Story 6 | - |
| NFR-INT-02, NFR-INT-13 | NFR v1.5 | Covered | FR-030, FR-031 | - |
| NFR-INT-09 | NFR v1.5 | Covered | NFR-001; Story 6 sc. 5 | - |
| NFR-SEC-A11 | NFR v1.5 | Covered | FR-002; Story 1 sc. 8 | No service identity; no request with no user present |
| NFR-ARC-01, NFR-ARC-02 | NFR v1.5 | Covered | NFR-002; Story 7 sc. 6 | - |
| NFR-INT-11 | NFR v1.5 | Out of scope | - | Evidence from real services: person-run sandbox (F-036) |
| NFR-PERF-02 | NFR v1.5 | Partial | NFR-003 | Quick check here; full pass at F-036 (WVR-PERF-01) |
| NFR-PERF-05 | NFR v1.5 | Out of scope | A-03 | Applies to plain-English answers (F-028) |
| NFR-RF-01 | NFR v1.5 | Covered | FR-028; Story 7 sc. 1 | - |
| NFR-UX-01, 04, 05, 06, 09 | NFR v1.5 | Covered | FR-032; Story 9 sc. 2 | - |
| NFR-SEC-D03, NFR-SEC-D07 | NFR v1.5 | Covered | FR-015, FR-038 | - |
| IT-11 | SIM v1.5 | Covered | FR-015, FR-016; Story 3 | - |
| IT-37 | SIM v1.5 | Covered | FR-029; Story 7 sc. 2 | - |
| IT-75, IT-123 | SIM v1.5 | Covered | FR-024; Story 6 sc. 1, 3 | - |
| IT-76 | SIM v1.5 | Out of scope | - | Spend cap: F-034 (OI-03) |
| IT-127 | SIM v1.5 | Covered | FR-030; Story 7 sc. 5 | - |
| IT-30 | SIM v1.5 | Covered | FR-028 | AI capture surfaces in the canary sweep |
| IT-115, SIM-CON-08, SIM-MCK-05, 09, 10, 11, 12 | SIM v1.5 | Covered | FR-003, FR-027, FR-031; Story 6 sc. 4; Story 7 sc. 4 | New CON-11 operation (OI-01) |
| SIM v1.5 §8 step 3 | SIM v1.5 | Covered | FR-001; Story 1 sc. 1 | Q1 decided |
| SIM-DAT-01 to 03, 06, 07, 09, 10 | SIM v1.5 | Covered | FR-035, FR-036, FR-038 | - |
| SIM-MCK-14 | SIM v1.5 | Covered | FR-038, NFR-001; Story 6 sc. 5; Story 8 sc. 5 | - |
| SIM v1.5 §13 (what the simulation cannot prove) | SIM v1.5 | Covered | FR-039; Story 8 sc. 4 | AI quality and real injection resistance: person-run sandbox |
| SYN-PRN-09 | SYN v1.3 | Covered | FR-036 | - |
| SYN v1.3 §9.1 (Local pack counts) | SYN v1.3 | Covered | FR-038; Story 8 sc. 6 | - |
| SYN-KEY-01, 02, 04, 06 | SYN v1.3 | Covered | FR-034; Story 8 sc. 3 | - |
| SYN-KEY-03, SYN-KEY-05 | SYN v1.3 | Out of scope | - | Reviewer check of text against key (process, F-036); question set (F-019, F-028) |
| SYN-SEED-01 to 06, SYN-TIM-01 | SYN v1.3 | Covered | FR-035, FR-038; Story 8 sc. 5 | - |
| SYN v1.3 §9.4 | SYN v1.3 | Covered | FR-037 item 1; Story 8 sc. 2 | - |
| SYN v1.3 §9.6 (hard cases, traps) | SYN v1.3 | Covered | FR-037 items 3, 4; Story 8 sc. 1 | - |
| SYN v1.3 §9.3 (sentiment shares) | SYN v1.3 | Partial | FR-037 item 13 | Shares hold for the Pilot pack |
| SYN v1.3 §10.3 | SYN v1.3 | Covered | FR-039; Story 8 sc. 4 | Targets [Proposed] (SYN D9); evidence from sandbox (OI-06) |
| SYN v1.3 §12.1 row 3 | SYN v1.3 | Covered | FR-037 item 2; Story 1 sc. 1 | - |
| SYN v1.3 §12.2 rows FS-AIC, NFR-AI-08 | SYN v1.3 | Covered | FR-037; Story 8 sc. 1 | - |
| SYN-MSY-01, 02, 03, 06, 09, 12, 13, 14 | SYN v1.3 | Covered | FR-037 items 5 to 8 | Pilot shares and counts: Pilot pack |
| SYN v1.3 §8 rows 4, 22, 23; §6.3 C2 | SYN v1.3 | Covered | FR-037 items 9, 10 | Notes get no proposal (Q2) |
| SYN-SAF-01, 02, 08, 09; manifest decisions 4 and 5 | SYN v1.3; BASELINE-MANIFEST | Covered | FR-038 | - |
| DC-01, DC-02 | DC v2.4.0 | Covered | FR-015; Data and classification | New field (sentiment sign-off) classified before use (G3) |
| DC-05, DC-08, DC-09, DC-12, DC-13, DC-15 | DC v2.4.0 | Covered | FR-005, FR-011, FR-015, FR-022, FR-028, NFR-002 | DC-09 assessment before G3 |
| DC-11 | DC v2.4.0 | Partial | - | Notice text updated in the plan (with NFR-PRV-06) |
| MS-12 | M365 guardrails v2.7.0 | Covered | FR-029 | - |
| P8, P11, P19, P21 | Constitution 1.6.0 | Covered (P8 read per Q1, option A) | FR-011, FR-024, FR-030, FR-032 | - |
| F-020 brief ("A person approves every AI suggestion"; "extend the pack generator and the answer key") | `features.yml` | Covered | FR-009 to FR-012; FR-033 to FR-039 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| SRIH Engager, Relationship Owner, S&E Lead, Data Steward | See the AI proposal on their own capture items; accept, edit or reject each value; accept draft commitments where their role may create commitments. **Source**: FS §2.2; F-018 FR-040. | Their own capture items only. Proposals show only records they may open. Sentiment only with the column profile. |
| SRIH Hub Administrator | Switches AI and each capture field's mode; sets sentiment to Suggest only as FR-023 allows. Sees no one's capture items. **Source**: FS-AIG-01; FS 2.2. | Configuration only. |
| Privacy signer (client privacy, named in the go-live checklist) | Signs the privacy review that allows sentiment outside simulation. **Source**: FS-AIC-05. | None in the hub; the sign-off is recorded by the administrator. |
| SRIH Compliance Reviewer | Relies on the AI Suggestion log; the reading surface is F-034. **Source**: FS-AIG-04; FS 2.2. | Audit read, as F-034 sets. |
| SRIH Approver, Executive, Support Admin | No use of AI capture (no create right; F-018 FR-040). | None. |
| Assistant (SYS-009, through CON-11) | Proposes values as the signed-in user. Never saves, sends or acts. | The signed-in user's access only (NFR-AI-05). |
| Person running the sandbox | Runs the scoring and trap checks against the real assistant over the same pack. | Synthetic data only. |
| Test author and reviewer | Use the answer key. | Answer key; never loaded into the hub. |

## Data and classification

| Entity or field (FS name) | Data class | New or existing | About a person? |
|---|---|---|---|
| Capture item: proposed summary and fields (now holding the AI proposal, value states and draft commitments) | restricted (F-005; **Observed** in `capture-item.schema.json`) | Existing field, new content | Yes |
| AI Suggestion: target, field, sources, action, time | general (F-005) | Existing | No |
| AI Suggestion: user | general-personal (F-005) | Existing | Yes |
| AI Suggestion: suggested value | Class of its target field; sentiment is `opinion`, column-secured (F-005 `by-target-field`) | Existing | Yes (sentiment, people, roles) |
| AI Field Mode: privacy sign-off for sentiment (signer, date, reference) | general-personal (**Proposal**) | New | Yes (the signer) |
| Link: role source | general | Existing | No |
| Commitment created from a draft | As F-021 classifies it | Existing | Yes |
| AI query entry | security (F-008) | Existing | Yes (the user) |
| Source content sent to the assistant (email or meeting text) | general, general-personal, sensitive (SYS-002, SYS-021) | Read only; not kept | May be |
| Pasted note text | opinion, column-secured (F-005) | Never sent in this build (Q2, option C) | Yes |
| (none) | prohibited | Never generated or stored | - |

Each new field is classified and approved before it is added to a model, contract or screen (DC-02). The automated-decision flag applies (DC-09): AI suggestions and sentiment about people. (src: DC-01 to DC-16 @ Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-009 Copilot Studio assistant | CON-11 (new proposal operation: OI-01) | Send and receive, as the signed-in user | One capture item's source content and a request identifier in; proposed values out | general, general-personal, sensitive (no `opinion`: Q2, option C) | MVP; simulated only here; sandbox by a person; never live |
| SYS-002 Outlook mail | CON-02 | Read, as the signed-in user, own mailbox | The saved email, to give the assistant its content | general, general-personal, sensitive | MVP; simulated only here |
| SYS-021 Outlook calendar | CON-03 | Read, as the signed-in user, own calendar, opted in | The matched meeting, to give the assistant its content | general, general-personal | MVP; simulated only here |
| SYS-006 Dataverse | CON-08 | Read and write, as the signed-in user | Capture item proposal, AI Suggestion rows, AI field modes, interactions, links, commitments; register checks of proposed values | general, general-personal, opinion, restricted | F; simulated only here |
| SYS-001 Entra ID | CON-01 | Sign-in | The signed-in user's identity for every call | general-personal | F |

No direct call from the web app to a service is added. Everything goes through the backend-for-frontend (D14, NFR-INT-06). (src: integration-catalogue.yaml v2.7.0)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-AI-01, NFR-AI-03 | Australia only; no training on client data |
| NFR-AI-04, NFR-AI-05, NFR-AI-06 | What AI draws on (Q1, decided); the user's permissions; labels and sources |
| NFR-AI-08 | Hidden instructions in emails and meetings |
| NFR-AI-09 | Spend cap (not built; OI-03) |
| NFR-AI-10 | Capture instructions version-controlled |
| NFR-AI-11, NFR-AI-12 | AI approvals before Production |
| NFR-AI-13 | Query entries; log retention |
| NFR-PRV-01, NFR-PRV-03, NFR-PRV-04, NFR-PRV-06 | Privacy review of AI capture; opt-out; opinion fields; notice |
| NFR-AVL-10, NFR-INT-03 | AI off still works; no duplicates |
| NFR-INT-02, NFR-INT-06, NFR-INT-09, NFR-INT-11, NFR-INT-13 | Nothing live; no direct call; simulated suite; evidence from real services; nothing leaves |
| NFR-PERF-02 | Review page |
| NFR-RF-01 | Ring-fencing test pack |
| NFR-UX-01, 04, 05, 06, 09 | Accessibility, plain English, phone layout |
| NFR-SEC-D03, NFR-SEC-D07 | Classification on every record; synthetic test data |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The AI proposal on the review, the draft commitments and the AI Suggestion log. Ring-fencing and residency assessment (D14) before G3. The surfaces join the ring-fencing test pack and canary sweep (FR-028). |
| Scores, ranks, profiles or records opinion about a person | Yes | AI sentiment about people and AI suggestions about people (roles, people). **Automated-decision relevant** (DC-09). Privacy and automated-decision assessment (D12) before G3, covering AI capture (NFR-PRV-01). The compliance owner decides whether REG-004 applies. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-009/CON-11 (a new operation: connector specification update, D11; the assistant mock exists, F-019), SYS-002/CON-02, SYS-021/CON-03, SYS-006/CON-08, SYS-001/CON-01. |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set to live. |
| The web app would call a service directly, not through the backend-for-frontend | No | All through the backend-for-frontend. |
| Sends anything to a person or system outside the organisation | No | Nothing goes outside (FR-030; IT-127). The assistant is a listed backend inside the client's environment. |
| Adds an AI behaviour, source or agent | Yes | AI proposals on capture items (FS-AIC-01), a new AI source (email and meeting content, Q1 decided) and a new CON-11 operation. AI approvals NFR-AI-11 (before Production) and NFR-AI-12. Review E09 before G3. The coding agent also writes the new invented pack content at build time under WVR-002 (manifest decision 4). |
| Adds a licence, service or usage charge | Yes | No new licence or service. AI capture adds assistant usage per opened capture item, under the existing Copilot Studio service (D7), with no cap built yet (NFR-AI-09; OI-03). Cost model (D13) before G3. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design: sentiment, mailbox content to AI), `REG-004` (automated-decision transparency: AI suggestions, sentiment), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 to A-05 | Assumption | As in Assumptions above | Tech lead (A-01, A-02); product owner (A-03 to A-05) | G3 |
| Q1, Q2 | Decided by the product owner, 10 Dec 2026 (Q1 option A; Q2 option C) | Applied in FR-001 and FR-004 | Product owner (Q2 as compliance owner) | Decided |
| Q3 to Q5 | Assumed default | Marked "(assumed - pending review)" | Product owner (Q3, Q5); compliance owner (Q4) | G2 |
| P-01 | Proposal | A person matched by exact work email is not an AI value; only the AI role carries the mark (FR-006) | Product owner | G3 |
| P-02 | Proposal | Confirm is refused while any AI value is unresolved. "Accept all suggestions" leaves out draft commitments and values the user cannot see (FR-010, FR-011) | Product owner | G3 |
| P-03 | Proposal | Proposed values that fail the access, register, side, active or scale check are dropped without notice (FR-005) | Security lead | G3 |
| P-04 | Proposal | An edited AI role gets role source "User"; an accepted one "AI confirmed" (FR-013) | Product owner | G3 |
| P-05 | Proposal | A draft commitment exists only in the capture item until confirm; vague dates and passing promises start with no due date (FR-019, FR-020) | Product owner | G3 |
| P-06 | Proposal | The mock seed holds imperfect proposals for hard cases, content to be discarded for trap items, and out-of-rule values (FR-035, FR-037 item 12) | Tech lead | G3 |
| P-07 | Proposal | No proposal for a matched meeting while its user is opted out (FR-003) | Compliance owner | G3 |
| P-08 | Proposal | The review never waits for the proposal; a late proposal is discarded; a failed request is retried at the next opening (FR-008, FR-026) | Product owner | G3 |
| P-09 | Proposal | Log rows cannot be changed or deleted by anyone; no reading surface here (FR-017) | Compliance owner | G3 |
| P-10 | Proposal | Sentiment is not even requested for a user without the column profile (FR-022) | Compliance owner | G3 |
| P-11 | Proposal | Stored values of a field switched off are hidden and logged Rejected (FR-025) | Product owner | G3 |
| P-12 | Proposal | Attachment content is not sent to the assistant (FR-003) | Compliance owner | G3 |
| OI-01 | Open item for a person | Change request to CON-11 (F-019), raised in the plan. F-019 offers one operation, "ask a question", and sends "never a field taken from a hub record" (F-019 FR-002, FR-015). AI capture needs a proposal operation that sends one capture source's content as the signed-in user, with its mock, contract tests and connector specification update. | Tech lead; security lead | G3 |
| OI-02 | Open item for a person | `features.yml` does not list F-021 in F-020's `depends_on`, though FS-AIC-04 creates commitments through F-021's rules (F-021 is merged, **Observed**). The roadmap is human-owned. | Product owner | Replanning |
| OI-03 | Open item for a person | The AI spend cap (NFR-AI-09, IT-76) is not built (F-019 FR-020 withdrawn; roadmap: F-034). AI capture adds usage, so it stays simulated-only until a cap is in force (FR-031). | Product owner; cost owner | Before sandbox use |
| OI-04 | Open item for a person | SYS-009's processing location is still `<confirm in-region processing per feature (NFR-AI-01)>` in the catalogue (**Observed**); it must be recorded as Australia for AI capture. | Catalogue owner; security lead | Before sandbox use |
| OI-05 | Open item for a person | The privacy review (NFR-PRV-01) must cover AI capture and sentiment and be signed before pilot go-live; the D12 assessment is drafted before G3. | Compliance owner | G3; before go-live |
| OI-06 | Open item for a person | The §10.3 targets are **[Proposed]** (SYN open item D9, design workshop). Scores against the mock measure the scoring only; quality evidence needs a person's sandbox run. | Product owner | Before G7 |
| OI-07 | Open item for a person | AI approvals: NFR-AI-11 (cyber, legal, privacy and information governance before Production) and NFR-AI-12. | Product owner; compliance owner | Before G7 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Capture item, Interaction, Link, Role, Commitment, Scope, Sensitivity | Glossary holds placeholders only (**Observed**); names taken from FS v1.5 (§5.2, §6.4 to §6.6) |
| AI Suggestion log, AI field mode, AI suggested, AI label | Not listed; names taken from FS v1.5 (§5.2, FS-AIC-02, §6.15, §9.5) |
| Proposal, Draft commitment | Not listed; taken from FS-AIC-01 and FS-AIC-04 |
| Answer key, Hard case, Injection trap, Canary | Not listed; taken from SYN v1.3 and SIM v1.5 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-020 brief, 2026-12-09 | Not a file |
| `features.yml` (F-020 entry) | Draft backlog | `3b3e0837f49a` |
| `AGENTS.md` | Unversioned | `477b983e4ed1` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/harness/guardrails.md` | Unversioned | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `14193be7f1d5` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `design/design-system.md` (§12.3, §13) | Unversioned | `6f085aed772e` |
| `docs/roadmap.md` (F-018, F-019, F-020, F-021 lines) | Unversioned | `12535d2ff044` |
| `specs/018-capture/spec.md` (Q4, FR-004, FR-005, FR-007, FR-011, FR-014, FR-016, FR-017, FR-020, FR-024, FR-040, FR-041, FR-044, A-05, A-07) | F-018 spec | `b7c507508356` |
| `specs/019-assistant-connector-and-ai/spec.md` (FR-001 to FR-032, A-06) | F-019 spec | `8ab43460ad0d` |
| `specs/021-commitments-and-obligations/spec.md` (FR-001, FR-003, P-02, A-06) | F-021 spec | `d393e45d836a` |
| `packages/canonical-model/schemas/ai-suggestion.schema.json` (observed) | F-005 | `794b91763cd9` |
| `packages/canonical-model/schemas/capture-item.schema.json` (observed) | F-005 | `c59e3665ca2a` |
| `data/synthetic/config/pack.json` (pack 2.16.0; observed) | Pack 2.16.0 | `f94ceb429b18` |
| `data/synthetic/test-plants.ts` (hard cases and traps; observed) | Pack 2.16.0 | `4c0e2a39572d` |
| `data/synthetic/capture-answer-key.ts` (observed) | Pack 2.16.0 | `3fa12cb6f248` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
