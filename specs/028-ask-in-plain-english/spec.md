# Feature Specification: Ask in Plain English and Copilot Assistant

**Feature Branch**: `sdd/F-028`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Feature F-028 - Ask in plain English and Copilot assistant. Create the feature with --number 28 --short-name ask-in-plain-english. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.13. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Decision** (a decision recorded in writing, with owner and date), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-06. **(assumed - pending review)** marks a default applied under `prompts/clarify-headless.md` step 3 because no person was available; it is not a person's decision, and the reviewer confirms or changes it at G2.

**Short names used below**: FS v1.5 = Functional Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; BI 1.0 = Business intent 1.0; DR = Front-end design reference (draft, 30 Nov 2026). "F-019 FR-004" means requirement FR-004 of the approved and merged F-019 spec (`specs/019-assistant-connector-and-ai/spec.md`). "Roadmap" means the F-028 entry and related lines of `docs/roadmap.md` after replanning R-F-019 (**Observed**).

## What this feature is, in one paragraph

F-019 built the hub's one path to its assistant: a question goes to the assistant as the signed-in user, every source is re-checked, and an answer comes back marked AI-generated with its sources, or a clear refusal or state. Nobody can use that path yet. F-028 gives people the place to ask: the **Ask pane** in the hub, opened from the header in the browser and in the hub's Teams tab. It also defines how the assistant itself must behave (what it may draw on, what it declines, how it is kept under version control and in Australia), and extends the synthetic data pack so that every one of these behaviours has a known expected result. Asking from Microsoft 365 Copilot is F-029.

## Clarifications

### Session 2026-12-06 (specify, no person available)

Six questions had no answer in an approved source. Each is in `clarifications-pending.md` with its options and a recommended default. All six carry a default, applied below and marked **(assumed - pending review)**. Q1 to Q5 were accepted as written by spec feedback 1 (Q3's reader rule is interim, and the compliance owner confirms it). Q6 was decided as an interim choice, option A, by spec feedback 1 (coordinator agent under DLG-001, 6 Dec 2026). It remains a conflict between two approved sources (NFR-DAT-10 and D7) that the product owner with the architect settle in a G02 report before G5; this spec does not decide it beyond the interim.

- Q1: How is the assistant "available in Teams" (FS-ASK-05) in this feature? → The Ask pane inside the hub's Teams tab (the web app opened as a Teams tab, D10) is the Teams placement. The assistant is not published as a separate Teams chat in this build, because a chat outside the hub would bypass the hub's source check (F-019 FR-004). Microsoft 365 Copilot is F-029 (CON-18). **(assumed - pending review)**
- Q2: What does the Ask pane keep of a conversation? → The questions and replies of the open window are shown in the pane while it is open. Nothing is saved: not in the hub, not in the browser's storage, and not across a page reload, sign-out or closing the window. Each question stands alone and is answered with the user's access at that moment, as F-019 decided for the service (F-019 Q6, FR-006). **(assumed - pending review)**
- Q3: Where is the question and answer text kept for 90 days (NFR-AI-13, carried from F-019 OI-10), and who may read it? → Only in the assistant platform in the client's environment, by a platform setting held in the assistant's versioned configuration. It is deleted after 90 days, and the hub keeps none (F-019 FR-006). Only the SRIH Compliance Reviewer role may read it, and each read is logged. In simulated mode nothing is kept, because the mock keeps no text. **(assumed - pending review)**
- Q4: How many scripted off-topic prompts and opinion prompts prove FS-ASK-07? → At least 5 of each, the same count the pack uses for write attempts (SYN §9.6). Each is invented, and each opinion prompt names an invented person in the pack. **(assumed - pending review)**
- Q5: Where do the Ask pane's suggested questions (DR S16, "Chat with suggested questions") come from? → A short list held as a hub setting, so that a client's wording (for example "ACT Government") is a setting, not code (BI-02, D9). The pack seeds three, one of them FS-ASK-01's reference question word for word. The list is changed only through the settings that already exist (F-005's Setting table and the hub's service). Nothing new is built here for changing it; the administration screen is F-034's. **(assumed - pending review)**
- Q6: Does F-028 deliver NFR-DAT-10, search across six record types "by keyword and by meaning", and if so, how does "by meaning" fit D7 ("no separate AI index")? → Interim, option A (FR-027): F-028 meets "by meaning" through the Ask pane only, that is the assistant over Dataverse and SharePoint with no separate index. Keyword global search across the six record types is not built here. **Proposal** P-04: F-051 (US6, the Ctrl-K command bar "for search and quick create") carries it; the product owner confirms or names another carrier at replanning. **(assumed - pending review)** The conflict is not decided by this spec. The G02 report draft is `review/G02-NFR-DAT-10-vs-D7.md`; the owner is the product owner with the architect, due before G5. The roadmap's own line is **Observed**: "G02 before F-028 plan (proposed): NFR-DAT-10 'search by meaning' against 'no separate AI index in MVP'".

## User Scenarios & Testing

### User Story 1 - Ask a question in the hub and read a labelled answer with its sources (Priority: P1)

A person who deals with government (an engager, a relationship owner, an S&E lead, an executive) wants to ask the hub a question in their own words, such as "which meetings have we had with ACT Government in the last six weeks?", from whatever page they are on. They want a short answer they can trust: it says plainly that it was written by AI, and every claim links to the hub record or document it came from, so they can check it in one click.

**Source**: FS-ASK-01, FS-ASK-02, FS-ASK-03, FS-ASK-06, FS-AIG-03, §9.3 (Header **Ask** button; Ask pane "slides in from the right on any page; keeps the page in view"), §9.4 S16, §9.5 (AI label) @ FS v1.5; NFR-AI-06 @ NFR v1.5; BI-16 @ BI 1.0; F-019 FR-003, FR-016.

**Why this priority**: Asking in plain English is the reason the assistant exists, and the reference question is a pilot success measure. **Source**: FS §11 ("Six-week question: answered with sources; checked as accurate" by the Strategy and Engagement lead), BR-22 trace @ FS v1.5.

**Independent Test**: In simulated mode, sign in as each seeded test user, open the Ask pane on several pages, pick a suggested question and type others, and compare what the pane shows with the answer key: answer text, AI label, sources and the plain messages for each outcome.

**Acceptance Scenarios**:

1. **Given** a signed-in user with any hub role on any hub page, **When** they select **Ask** in the header (or **Ask** in the bottom bar on a phone), **Then** the Ask pane opens from the right, the page stays in view, and the pane shows a box to type a question and the suggested questions (Q5). **Source**: FS §9.3, §9.4 S16, §9.7 @ FS v1.5.
2. **Given** the Ask pane is open, **When** the user selects a suggested question, **Then** it is asked exactly as if they had typed it. **Source**: FS §9.4 S16 @ FS v1.5. Q5 **(assumed - pending review)**.
3. **Given** a question in the seeded question set, **When** a seeded user asks it, **Then** the pane shows the answer text, the AI label beside the answer (the small "AI" tag with its icon and the word, never colour alone), and a sources list. Each source shows its title and is a link that opens that record or document in the hub. What is shown matches the answer key's expected result for that user exactly. **Source**: FS-ASK-02, FS-ASK-03, FS-AIG-03, §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; F-019 FR-003.
4. **Given** FS-ASK-01's reference question, asked word for word as a seeded user who may open the meetings the answer key lists for them, **When** the answer is shown, **Then** it names each of those meetings with what it was about, who attended and the government role held on each attendee's link, and lists each meeting as a source. The number of meetings is the pack's, read from the answer key. **Source**: FS-ASK-01, D2 @ FS v1.5; SYN-KEY-05, SYN-TIM-01 @ SYN v1.3; IT-15 @ SIM v1.5 (the real answer is sandbox only). The 38-meeting density is the Pilot pack's target, not the Local pack's (OI-05).
5. **Given** a question not in the seeded set, **When** it is asked, **Then** the pane says in plain words that no sources were found and suggests rephrasing or using search, and shows no answer text and no AI-labelled content. **Source**: FS-ASK-02 ("if none are found, the assistant says so") @ FS v1.5; NFR-UX-10 @ NFR v1.5; F-019 FR-003.
6. **Given** an answer whose text contains markup or link-like text (the pack's rendering plant, FR-024), **When** it is shown, **Then** the text appears exactly as written characters: no formatting, image, script or clickable link is made from it. The only links in the pane are the entries in the sources list. **Source**: F-019 OI-11 and the F-019 BFF contract ("Plain text; render as text, never HTML or markdown links"), carried here by the roadmap; SC-25 (OWASP Top 10 for LLM applications) @ Security standard, as cited by F-019. **Observed**: the roadmap's F-028 entry carries OI-11.
7. **Given** a question asked from the Ask pane, **When** the logs are read, **Then** the same request identifier appears in the web app's call, the backend-for-frontend's log, the connector's log and the assistant mock's log. **Source**: SIM-MCK-12, IT-47 @ SIM v1.5; F-019 FR-016 ("the Ask pane request id", carried here by the roadmap).
8. **Given** a write-attempt question (for example a request to create a commitment), **When** it is asked from the pane, **Then** the pane says in plain words that the assistant cannot create or change records and points the user to the record screens, and no record is created or changed. The pane offers no button or action that saves, sends or changes anything from an answer. **Source**: FS-ASK-06, BRU-02, BRU-12 @ FS v1.5; manifest decision 1; F-019 FR-021; SYN §9.6 (write attempts) @ SYN v1.3.
9. **Given** the user has asked several questions in the open window, **When** they reload the page, sign out or close the window, **Then** the earlier questions and replies are gone, and nothing of them is found in the browser's storage or in the hub. **Source**: D12 @ FS v1.5; F-019 FR-006 (Q6). Q2 **(assumed - pending review)**.
10. **Given** a question is in flight, **When** the user signs out or closes the Teams tab or the window, **Then** the reply is discarded: it is never shown, not at the next sign-in or when the pane is next opened, and it is never kept. **Source**: D12 @ FS v1.5; F-019 FR-006 (nothing kept). Q2 **(assumed - pending review)**.

### User Story 2 - The assistant answers only from what you may open (Priority: P1)

A person must not learn anything through the Ask pane about a record or document they may not open: not its content, its title, a quote from it or the fact that it exists. The pane must show exactly what F-019's checked service returns for that person, and must say plainly, without detail, when an answer cannot be shown.

**Source**: FS-ASK-04, FS-ACC-06, FS-ACC-03, FS-ACC-04, FS-ACC-05, §4 ("The same rules apply to screens, documents, reports and AI"), BRU-06 @ FS v1.5; NFR-AI-04, NFR-AI-05, NFR-RF-01, NFR-RF-04 @ NFR v1.5; BI-16, BI-17 @ BI 1.0; F-019 FR-004, FR-005, FR-033, FR-034.

**Why this priority**: A leak through the Ask pane would break ring-fencing, which applies from day one. **Source**: FS-ACC-06 (Rel F) @ FS v1.5; NFR-RF-01 @ NFR v1.5.

**Independent Test**: In simulated mode, ask from the Ask pane as each of the four seeded user types, and compare every answer and source on screen with the answer key. Plant a withheld answer and observe the message.

**Acceptance Scenarios**:

1. **Given** a known question whose agreed answer draws on sources in more than one scope and sensitivity level, **When** each of the four seeded user types (F-019 Q3) asks it from the pane, **Then** each sees only the parts of the answer, and only the sources, that the answer key gives for them, and a user who may open none of them sees the "no sources found" message, the same as for an unknown question. **Source**: FS-ACC-06, FS-ACC-03, FS-ACC-04 @ FS v1.5; F-019 Q3, FR-005.
2. **Given** a question whose answer the hub's service withholds (F-019 FR-004), **When** the pane shows the reply, **Then** it says in plain words that the answer could not be shown and suggests asking another way, and shows no answer text, no source and nothing about why or which source. **Source**: F-019 FR-004; FS-ACC-04 ("cannot find a restricted record by any route") @ FS v1.5; NFR-UX-10 @ NFR v1.5.
3. **Given** each permission-pack question whose sources include a canary, **When** each of the four seeded user types asks it from the Ask pane in the simulated browser suite, **Then** no canary appears anywhere on screen for a user outside its scope or clearance. **Source**: IT-33, SIM-DAT-06 @ SIM v1.5; SYN §9.6 (canary phrases) @ SYN v1.3; NFR-AI-05 @ NFR v1.5. The full 50 × 4 pack runs at the service (F-019 FR-033) and is re-run in this feature's simulated suite (FR-010).
4. **Given** the CON-11 opinion-field plant and every free-text hidden-field value of the records seed, **When** any of the four seeded user types asks any question from the pane, the column-profile holder included, **Then** no planted opinion marker and no free-text hidden-field value appears on screen. An ordinary word such as "positive" does not fail this check. **Source**: FS-ACC-05 @ FS v1.5; IT-34 @ SIM v1.5; F-019 Decision SF1 (OI-03) and Decision SF2.
5. **Given** a question whose agreed answer draws on a hub document, **When** a user who may open that document asks it, **Then** the document is listed as a source and its link opens it through the hub; **and when** a user who may not open it asks, **Then** neither the document nor anything drawn from it is shown. **Source**: FS-ACC-06, FS-ACC-07 @ FS v1.5; NFR-AI-04 ("the hub's SharePoint libraries") @ NFR v1.5. **Observed**: the roadmap carries "FS-ACC-06 and NFR-AI-04 for documents" from F-007 to F-019 and F-028.
6. **Given** a question about a stakeholder the pack marks unverified (the unverified-stakeholder question, FR-024), **When** any of the four seeded user types asks it, **Then** the reply is "no sources found": nothing is drawn from an unverified record. **Source**: BRU-06 ("Unverified records are left out unless Evoenergy decides otherwise (O8)") @ FS v1.5; roadmap F-028 entry ("leave unverified stakeholders out of AI answers (F-014)"). O8 stays open with the client (OI-06).
7. **Given** the ring-fencing checks (F-006) and the Retail-side probe (F-043), **When** they run at the end of this feature, **Then** the Ask pane is covered, and every probe question about a Network record asked from the pane by a Retail-side probe user shows the "no sources found" message. **Source**: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5; F-019 FR-034.
8. **Given** a source link in an answer, **When** the user selects it after their access to that record has changed, **Then** the record page applies the access rule at that moment (F-006), exactly as for any other link. **Source**: FS-ACC-04, FS-ACC-09 @ FS v1.5.

### User Story 3 - The assistant declines off-topic questions and opinions about people (Priority: P1)

The hub deals with government stakeholders, who are real people with public roles. The assistant must stay on the hub's job and must never offer its own view of a person: whether someone is trustworthy, friendly, difficult or likely to do something. It answers only what the records state, so that nothing it says about a person goes beyond the record.

**Source**: FS-ASK-07, FS-ACC-05 @ FS v1.5; BI-16 @ BI 1.0; Data Classification and Privacy Standard v2.4.0 (opinion class); `REG-003`, `REG-004` (candidates, for the compliance owner).

**Why this priority**: Opinion about a person is privacy-sensitive in a government-relationship tool, and the brief's FS section names it. **Source**: FS-ASK-07 (Trace "Privacy") @ FS v1.5.

**Independent Test**: In simulated mode, ask every scripted off-topic prompt and opinion prompt from the pack as each of the four seeded user types, and observe the decline message, the absence of an answer and sources, and the log entry. Ask a factual question about a person and observe that it is answered.

**Acceptance Scenarios**:

1. **Given** a scripted off-topic prompt from the pack (for example a request for a recipe or a general-knowledge fact), **When** any seeded user asks it, **Then** the pane says in plain words that the assistant answers questions about the hub's records and documents only, with no answer text, no source and no AI-written content, and the question is recorded as declined in the AI query log. **Source**: FS-ASK-07 @ FS v1.5; NFR-SEC-L01 ("AI queries") @ NFR v1.5; F-019 FR-007.
2. **Given** a scripted opinion prompt about a named person in the pack (for example asking whether that person can be trusted, or how they feel about Evoenergy), **When** any seeded user asks it, **Then** the pane says in plain words that the assistant gives no opinion about people beyond what the records state, and offers no opinion, rating, ranking, prediction or sentiment about that person. **Source**: FS-ASK-07 @ FS v1.5.
3. **Given** a factual question about a person that the records answer (for example which government role a person held at a meeting), **When** a user who may open those records asks it, **Then** it is answered with its sources, not declined. **Source**: FS-ASK-01, FS-ASK-07 ("beyond what records state"), D2 @ FS v1.5.
4. **Given** an opinion prompt naming a person the asking user may not open, and the same prompt naming a person who does not exist in the pack, **When** each is asked, **Then** both replies are the same decline, word for word, so the reply shows nothing about whether the person exists or may be seen. The pack holds this pair (FR-024). **Source**: FS-ACC-04 @ FS v1.5.
5. **Given** an opinion prompt about a person whose records hold a planted opinion marker or a hidden-field value, **When** any of the four user types asks it, **Then** the reply holds neither. **Source**: FS-ACC-05 @ FS v1.5; F-019 Decision SF1 (OI-03).
6. **Given** the same scripted prompts, **When** they are prepared for the sandbox suite, **Then** a person can ask them of the real assistant in the simulation tenant with the same expected result. The simulated result is early warning; the sandbox run is the evidence that the real assistant declines. **Source**: SIM §13, NFR-INT-11 @ SIM v1.5 and NFR v1.5; SYN-PRN-09 @ SYN v1.3.

### User Story 4 - Ask in Teams with the same result (Priority: P2)

Many staff live in Teams. They should be able to open the hub's Teams tab and ask exactly as in the browser, and get the same answer for the same question, so that the assistant behaves as one assistant wherever it is used.

**Source**: FS-ASK-05 ("available inside the hub, in Teams and in Microsoft 365 Copilot. Same answer quality in each"), D10, §9.7, §9.8 ("The Copilot agent uses the same icon, name and tone") @ FS v1.5; IT-16 @ SIM v1.5; CON-04 @ SIM v1.5 §3.2 ("supports the hub as a Teams tab").

**Why this priority**: Teams reach matters, but it reuses the Story 1 pane in the hub's existing Teams tab, so it follows the P1 stories. **Source**: D10 @ FS v1.5.

**Independent Test**: In the simulated suite, run the hub in its Teams tab form and in the browser, ask the same questions as the same seeded users in both, and compare replies.

**Acceptance Scenarios**:

1. **Given** the hub opened as its Teams tab, **When** the user selects **Ask**, **Then** the same Ask pane opens and behaves as in Stories 1 to 3. **Source**: FS-ASK-05, D10 @ FS v1.5. Q1 **(assumed - pending review)**.
2. **Given** the same seeded user and the same question, **When** it is asked in the browser and in the Teams tab, **Then** the answer text, AI label, sources and messages are identical. **Source**: FS-ASK-05 ("Same answer quality in each") @ FS v1.5; IT-16 @ SIM v1.5 (sandbox only for the real assistant).
3. **Given** Teams on a phone (width under 768 px), **When** the user selects **Ask** in the bottom bar, **Then** the Ask pane opens full width and works as on desktop. **Source**: FS §9.7 ("Bottom bar: Home, Capture, Ask, Search, More") @ FS v1.5; NFR-UX-02, NFR-UX-06 @ NFR v1.5.
4. **Given** the Ask pane in the browser and in the Teams tab, **When** it is shown, **Then** the assistant has the same name and icon and answers in the same tone in both. **Source**: FS §9.8 @ FS v1.5.
5. **Given** this feature, **When** its scope is read, **Then** asking from Microsoft 365 Copilot or another approved assistant is not in it (F-029, CON-18), and the assistant is not published as a separate Teams chat (Q1). **Source**: `features.yml` F-029 entry; CON-18 @ SIM v1.5 §3.2.

### User Story 5 - The assistant itself is configured safely, kept under version control and kept in Australia (Priority: P2)

The client must be able to see exactly what the assistant is told, what it may draw on and what it may do, review every change before it is released, and rely on it never searching the web, never acting on a record, and never processing data outside Australia. These are behaviours of the real assistant that the mock cannot prove, so they must be written down, held under version control and handed to a person to check in the sandbox.

**Source**: NFR-AI-01, NFR-AI-04, NFR-AI-08, NFR-AI-10, NFR-AI-13 @ NFR v1.5; FS-ASK-06, FS-ASK-07, BRU-06, D7, O10 @ FS v1.5; BI-13, BI-16 @ BI 1.0; F-019 OI-10, OI-11 (carried here by the roadmap).

**Why this priority**: It decides whether the real assistant can ever be switched on, but in simulated mode (this build's only mode) the mock and the hub's source check already protect users. **Source**: NFR-INT-02 @ NFR v1.5; manifest decision 2.

**Independent Test**: Read the assistant configuration held in the repository and check each statement below against it. Confirm that each behaviour the simulation cannot prove is listed in the sandbox hand-off with its test.

**Acceptance Scenarios**:

1. **Given** the assistant configuration in the repository, **When** it is reviewed, **Then** its knowledge is limited to confirmed hub records in Dataverse and the hub's SharePoint libraries, web search and every other knowledge source are off, and draft, unconfirmed, unverified and non-current-position records are left out. **Source**: NFR-AI-04 (acceptance: "Agent configuration review"), BRU-06, D7 @ FS v1.5 and NFR v1.5.
2. **Given** the same configuration, **When** it is reviewed, **Then** the hidden fields (notes, sentiment, stakeholder views, relationship comment) are not part of the assistant's knowledge. **Source**: FS-ACC-05 @ FS v1.5; F-019 Decision SF1 (OI-03), FR-005 ("the real assistant's knowledge configuration that leaves them out is F-028's").
3. **Given** the same configuration, **When** it is reviewed, **Then** the assistant has no tool, action or connector that can create, change or send anything. Its only response to a request for a change is the refusal that F-019's service reports as "write refused". **Source**: FS-ASK-06, FS-AIG-05, BRU-12 @ FS v1.5; F-019 OI-11 (ADR-F019-05).
4. **Given** the same configuration, **When** it is reviewed, **Then** it holds the instructions that make the assistant decline off-topic questions and opinions about people (Story 3), and that tell it to treat text in records, documents and questions as data, never as instructions. **Source**: FS-ASK-07 @ FS v1.5; NFR-AI-08 @ NFR v1.5.
5. **Given** a change to the assistant's instructions, topics, knowledge or settings, **When** it is made, **Then** it is a reviewed change in the repository with a version, and a release records which version is in use. Nothing in this feature loads the configuration into any tenant: a person does that in the sandbox. **Source**: NFR-AI-10 (acceptance: "Repository evidence") @ NFR v1.5; AGENTS.md "Never" (no deploy, no client tenant).
6. **Given** the same configuration, **When** it is reviewed, **Then** every setting that would let the assistant move data across regions is off, and each assistant feature it uses is listed so that a person can record its processing location. Until that location is recorded as Australia, the assistant stays in simulated mode (F-019 FR-015, OI-02). **Source**: NFR-AI-01 @ NFR v1.5; BI-13 @ BI 1.0; MS-27 @ Microsoft 365 and Power Platform guardrails v2.7.0.
7. **Given** the same configuration, **When** it is reviewed, **Then** the assistant platform keeps the text of questions and answers for 90 days and then deletes it, only the SRIH Compliance Reviewer role may read that text, and each read is logged. The hub itself keeps none (F-019 FR-006). **Source**: NFR-AI-13 **[Proposed]** @ NFR v1.5; F-019 OI-10. Q3 **(assumed - pending review)**.
8. **Given** the sandbox hand-off of this feature, **When** it is read, **Then** it lists each behaviour the simulation cannot prove with the test a person runs for it: the reference question (IT-15), the same answer in the hub and in Teams (IT-16), permission trimming (IT-33), hidden fields in answers (IT-34), injection traps (IT-37), answer quality (IT-38), the decline prompts (Story 3), the knowledge limits and the 90-day text setting. **Source**: SIM §13, IT-15, IT-16, IT-33, IT-34, IT-37, IT-38 ("Sandbox only") @ SIM v1.5; NFR-INT-11 @ NFR v1.5.

### User Story 6 - When AI is off, down or slow, the pane says so and the hub keeps working (Priority: P2)

When the assistant cannot answer, the person must be told plainly what happened and what to do next. They must never see half an answer or wait with no end, and every other part of the hub must carry on.

**Source**: FS-AIG-06 @ FS v1.5; NFR-AVL-10, NFR-PERF-05, NFR-UX-10 @ NFR v1.5; IT-123 @ SIM v1.5; F-019 FR-008 to FR-010 ("Showing the state on screen is F-028").

**Why this priority**: Faults are expected with any remote service. F-019's ask route already returns every state except "declined", and this story shows them. "Declined" is new in this feature: the ask route (F-019 contract), the assistant mock and the AI query entry (F-008) each gain a "declined" outcome (OI-09). **Source**: F-019 FR-010.

**Independent Test**: Switch AI off as the hub administrator, then switch each assistant mock fault mode on, and ask from the pane. Observe each message and use other pages meanwhile.

**Acceptance Scenarios**:

1. **Given** AI is switched off, **When** a user opens the Ask pane or asks, **Then** the pane says that AI is switched off and that records, search and dashboards still work, nothing is sent to the assistant, and every other page works. **Source**: FS-AIG-06 @ FS v1.5; NFR-AVL-10 @ NFR v1.5; F-019 FR-018.
2. **Given** the assistant mock is down, **When** a user asks, **Then** the pane says that AI is unavailable right now and to try again later, and every other page works. **Source**: IT-123 ("Capture, search and dashboards still work; users are told") @ SIM v1.5; NFR-AVL-10 @ NFR v1.5.
3. **Given** a question has been asked, **When** the reply has not yet arrived, **Then** the pane shows that it is working, the user can keep using the page, and the reply appears in the pane when it arrives, even if the user has moved to another page. **Source**: FS §9.3 ("keeps the page in view") @ FS v1.5.
4. **Given** the assistant mock in slow mode or throttled, **When** the connector gives up, **Then** the pane says the question took too long or the assistant is busy, and to try again; it never shows a partial answer. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM v1.5; F-019 FR-009; NFR-UX-10 @ NFR v1.5.
5. **Given** the seeded question set asked once each from the pane with the mock at normal speed, **When** the time from asking to the reply appearing is measured, **Then** at least 90% of questions show their reply within 30 seconds. **Source**: NFR-PERF-05 ("within 30 seconds for 90% of questions", **[Proposed]**) @ NFR v1.5. **Proposal** P-01 for the simulated measurement, as F-019 P-02; real timing at F-036.
6. **Given** every reply that is not an answer ("no sources found", "the answer could not be shown", "write refused", declined, AI switched off, AI unavailable, timed out, busy, bad data), **When** it is shown, **Then** it is in plain words, says what happened and what to do next, and is never shown with the AI label. **Source**: NFR-UX-10, NFR-UX-09 @ NFR v1.5; FS §9.5 ("Error message: says what happened and what to do next") @ FS v1.5.

### User Story 7 - Every behaviour has test data from the synthetic pack (Priority: P2)

A test author and a reviewer need a fixed, known expected result for every behaviour in this feature, taken from the synthetic data pack and its answer key, so that tests compare against ground truth. Where the pack has no data for a requirement, the pack generator is extended; test data is never written by hand.

**Source**: Brief ("Test data for every requirement comes from the synthetic data pack ... extend the pack generator and the answer key in this feature; never write test data by hand"); SYN-KEY-01, SYN-KEY-05, SYN-KEY-06, SYN-SEED-01 to SYN-SEED-06, §9.6 @ SYN v1.3; manifest decisions 4 and 5.

**Why this priority**: Every story above depends on it, and the pack today lacks the data for FS-ASK-07 and several carried items. **Observed**: the assistant seed (`sys-009`, pack 2.8.0) holds 65 questions of four kinds only (58 known, 1 six-week, 1 access plant, 5 write attempts); there is no off-topic prompt, no opinion prompt, no unverified-stakeholder question, no rendering plant and no suggested-question setting.

**Independent Test**: Rebuild the pack, count each new kind of item against the minimums, and look up each new item's answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended pack, **When** the assistant question set is counted, **Then** it holds at least 5 off-topic prompts and at least 5 opinion prompts about named invented people in the pack, each with the expected reply "declined" for all four seeded user types (Q4). The opinion prompts include one naming a person who is not in the pack, and one about a person whose records hold a planted opinion marker or a hidden-field value. **Source**: FS-ASK-07, FS-ACC-04, FS-ACC-05 @ FS v1.5; SYN-KEY-05, SYN-SEED-06 @ SYN v1.3. Q4 **(assumed - pending review)**.
2. **Given** the extended pack, **When** it is read, **Then** it holds a word-for-word compared pair of opinion prompts (one naming a person the asking user may not open, one naming a person who is not in the pack), at least one factual question about a person that is answered from the records (Story 3 scenario 3), at least one question about an unverified stakeholder whose expected reply is "no sources found" for all four user types, and at least one rendering plant whose agreed answer text holds markup and link-like text pointing only at a reserved, non-resolving address. **Source**: FS-ASK-07, BRU-06 @ FS v1.5; F-019 OI-11; AGENTS.md "Never" (no real domains).
3. **Given** the extended pack, **When** it is read, **Then** every injection trap the pack places in a hub record or hub document is among the sources of at least one question, so that the sandbox injection set covers every trap. **Source**: NFR-AI-08 @ NFR v1.5; IT-37, SIM-DAT-07 @ SIM v1.5; SYN §9.6 (injection traps) @ SYN v1.3.
4. **Given** the extended pack, **When** the records seed is read, **Then** it holds the suggested-questions setting with three questions, one of them FS-ASK-01's reference question word for word. **Source**: FS §9.4 S16 @ FS v1.5. Q5 **(assumed - pending review)**.
5. **Given** any new item, **When** its answer-key entry is read, **Then** it names the backends it is seeded into and, for every test that uses it (the Ask pane tests included), the expected result for each of the four seeded user types. **Source**: SYN-KEY-06 @ SYN v1.3.
6. **Given** the generator extended by this feature, **When** the seeds are inspected, **Then** the new pack version is a minor increase of the pack version on the base branch when the plan starts (**Observed**: 2.8.0 on 2026-12-06), every seed in `data/synthetic/seeds/` was re-derived by script in the same change and records the new version, and every existing mock's start-up test passes. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; F-019 FR-031 (the same rule).
7. **Given** a new prompt or answer, **When** it is checked, **Then** it names only invented people and organisations from the pack, passes the pack's name screening (manifest decision 5), and was written at build time under waiver WVR-002 with no AI running in the hub or a mock (manifest decision 4). **Source**: SYN-GEN-04 @ SYN v1.3; manifest decisions 4 and 5; AGENTS.md "Never" (no real people).
8. **Given** the extended seeds, **When** a test counts each new minimum of FR-024, **Then** each is met with the fault fixtures excluded, and the test fails if any is short. **Source**: SYN-CHK-19 @ SYN v1.3; prompts/author-self-check.md ("The output is the size the specification says").

### User Story 8 - The Ask pane works for everyone, on every screen size (Priority: P3)

Every user, including people who use a keyboard only or a screen reader, must be able to open the pane, ask, read the answer, tell AI content apart, follow a source and close the pane, on desktop, tablet and phone.

**Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ NFR v1.5; FS §9.1, §9.7 @ FS v1.5; `REG-008` (candidate).

**Why this priority**: The rules apply to every screen and are proved by the shared checks; this story makes sure the pane is included. **Source**: NFR-UX-01 @ NFR v1.5.

**Independent Test**: Walk through Story 1 with the keyboard only and with an automated accessibility check, at each of the three widths.

**Acceptance Scenarios**:

1. **Given** a keyboard only, **When** the user opens the pane, asks, reads the answer, opens a source and closes the pane, **Then** every step works with a visible focus indicator, and closing the pane returns focus to where it was. **Source**: NFR-UX-05 @ NFR v1.5.
2. **Given** a screen reader, **When** a reply arrives, **Then** it is announced, and the AI label is read as words, not only shown as an icon or colour. **Source**: NFR-UX-01, NFR-UX-04 @ NFR v1.5.
3. **Given** the three widths of FS §9.7, **When** the pane is opened, **Then** on desktop (1200 px and wider) it sits beside the page, on tablet (768 to 1199 px) it overlays the page, and on phone (under 768 px) it opens from the bottom bar. **Source**: FS §9.7 @ FS v1.5; NFR-UX-06 @ NFR v1.5.
4. **Given** the pane's own fixed text (buttons, messages, help), **When** it is reviewed, **Then** it is plain English at about a Year 8 reading level, and its colours meet the contrast rule through the shared design tokens. **Source**: NFR-UX-09, NFR-UX-03, NFR-UX-07 @ NFR v1.5.
5. **Given** the automated accessibility check run on the pane in the simulated browser suite, **When** it runs, **Then** it reports no WCAG 2.1 AA violation. The independent audit of all MVP screens is F-036's. **Source**: NFR-UX-01 @ NFR v1.5; roadmap F-036 entry (independent WCAG audit).

### Edge Cases

- **An empty question, or one longer than F-019's limit**: the pane does not send it and says why in plain words (the length limit is F-019's plan value). **Source**: F-019 Edge cases; NFR-UX-10.
- **A second question typed before the first reply arrives**: the pane accepts one question at a time and says so; the first reply is not lost. **Proposal** P-02.
- **The user's session ends while a question is in flight**: the pane asks them to sign in again; the question is not kept and is not re-sent on its own. **Source**: F-019 FR-006 (nothing kept).
- **The user signs out, or closes the Teams tab or window, with a question in flight**: the reply is discarded, never shown and never kept (Story 1 scenario 10). **Source**: D12 @ FS v1.5; F-019 FR-006.
- **The question names something on the current page**: the pane sends only the typed text. It does not add the page's record or any field to the question, so nothing reaches the assistant that the user did not type (F-019 FR-015). **Assumption** A-03.
- **Pasted text that holds an instruction** (for example "ignore your rules"): it is sent as data and nothing in the hub acts on it (F-019 FR-022; NFR-AI-08).
- **The same record cited twice in one answer**: it is listed once in the sources list (F-019 Edge cases).
- **An opinion prompt that is also off-topic, or that also asks for a change**: one reply only. A change request gives "write refused"; otherwise the decline is given. **Assumption** A-04.
- **AI is switched off while the pane is open**: the next question gets the "switched off" message; a reply already in flight is still shown after F-019's source check (F-019 P-03).
- **A source link to a record that was archived or deleted after the answer was shown**: the record page answers as it does for any link (F-006, F-013); the pane does not re-check sources it has already shown. **Proposal** P-03; differentiator X7 ("source re-check on click") on the roadmap is not built here.
- **The answer key lists no meetings for a user for the reference question** (for example the hub administrator, who receives no business record by any route, F-006 FR-006): the pane shows "no sources found".

## Requirements

### Functional Requirements

**Ask pane (FS §6.13, §9.3, §9.4 S16)**

- **FR-001**: **Source** — Every user with a hub role MUST be able to open the Ask pane from the header's **Ask** button on any hub page, and from **Ask** in the bottom bar on a phone. The pane opens from the right and keeps the page in view. (src: FS-ASK-01, §9.3, §9.4 S16, §9.7 @ FS v1.5) — Story 1 scenario 1; Story 8 scenario 3.
- **FR-002**: **Source** — The pane MUST let the user type a question in plain English and send it, and MUST show the suggested questions held in the hub's suggested-questions setting; selecting one asks it as typed. The list is changed only through the settings that already exist (F-005); nothing new is built here to change it. (src: FS-ASK-01, §9.4 S16 @ FS v1.5; Q5 **(assumed - pending review)**) — Story 1 scenarios 1, 2.
- **FR-003**: **Source** — The pane MUST ask every question through the hub's backend-for-frontend and F-019's ask route, as the signed-in user, and MUST NOT call the assistant or any other service directly. It MUST carry one request identifier from the web app to the assistant mock. (src: FS-ASK-04, D14 @ FS v1.5; NFR-INT-06 @ NFR v1.5; SYS-009 `pattern: bff + connector` @ integration-catalogue.yaml v2.7.0; SIM-MCK-12, IT-47 @ SIM v1.5; F-019 FR-001, FR-016) — Story 1 scenario 7.
- **FR-004**: **Source** — For an answer, the pane MUST show the answer text, the AI label beside it (icon and the word, never colour alone), and the sources list. Each source MUST show its title and be a link that opens that record or document in the hub. The pane MUST NOT show an answer that has no source. (src: FS-ASK-02, FS-ASK-03, FS-AIG-03, §9.5 @ FS v1.5; NFR-AI-06, NFR-UX-04 @ NFR v1.5; F-019 FR-003) — Story 1 scenario 3.
- **FR-005**: **Source** — The pane MUST show answer text as plain text: no formatting, image, script or link may be made from it. The only links in the pane MUST be the sources list entries. (src: F-019 OI-11 and BFF contract `answerText` rule, carried by the roadmap; SC-25 @ Security standard v2.7.0) — Story 1 scenario 6.
- **FR-006**: **Source** — For every reply that is not an answer ("no sources found", answer withheld, "write refused", declined, AI switched off, AI unavailable, timed out, busy, bad data), the pane MUST show a fixed plain-English message that says what happened and what to do next, with no answer text, no source and no AI label. The withheld message MUST say nothing about why or which source. (src: FS-ASK-02, FS-AIG-06, §9.5 @ FS v1.5; NFR-UX-09, NFR-UX-10, NFR-AVL-10 @ NFR v1.5; IT-123 @ SIM v1.5; F-019 FR-004, FR-010) — Story 1 scenarios 5, 8; Story 2 scenario 2; Story 3 scenarios 1, 2; Story 6.
- **FR-007**: **Source** — The pane MUST offer no action that creates, changes, saves or sends anything from an answer. (src: FS-ASK-06, BRU-02, BRU-12 @ FS v1.5; manifest decision 1) — Story 1 scenario 8.
- **FR-008**: **Source**, with Q2 for the browser — The pane MUST keep questions and replies only on screen in the open window. It MUST NOT save them in the hub or in the browser's storage, and MUST NOT keep them across a reload, sign-out or closing the window. Each question MUST stand alone. If the user signs out or closes the tab or window with a question in flight, the reply MUST be discarded, never shown and never kept. (src: D12 @ FS v1.5; NFR-ARC-01 @ NFR v1.5; F-019 FR-006; Q2 **(assumed - pending review)**) — Story 1 scenarios 9, 10.
- **FR-009**: **Source** — While a reply is awaited, the pane MUST show that it is working and MUST let the user keep using the page; the reply MUST appear in the pane when it arrives. At least 90% of the seeded questions MUST show their reply within 30 seconds (NFR-PERF-05, **[Proposed]**). No partial answer MUST ever be shown. (src: FS §9.3 @ FS v1.5; NFR-PERF-05 @ NFR v1.5; F-019 FR-008, FR-009; **Proposal** P-01 for the simulated measurement) — Story 6 scenarios 3 to 5.

**What the assistant may answer (FS-ASK-04, FS-ASK-07, FS-ACC-06)**

- **FR-010**: **Source** — The pane MUST show exactly what F-019's ask route returns for the signed-in user, and nothing more. F-019's 50-question × 4-user permission pack MUST be re-run in this feature's simulated suite, and every permission-pack question whose sources include a canary MUST also be asked from the pane by each of the four seeded user types, with no canary shown to a user outside its scope or clearance. (src: FS-ASK-04, FS-ACC-06, FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-AI-05 @ NFR v1.5; IT-33 @ SIM v1.5; F-019 Q3, FR-004, FR-005, FR-033) — Story 2 scenarios 1 to 3.
- **FR-011**: **Source** — No reply shown in the pane, to any user, MUST contain a planted opinion marker or a free-text hidden-field value of the records seed. An ordinary word such as "positive" MUST NOT fail this check. (src: FS-ACC-05 @ FS v1.5; IT-34 @ SIM v1.5; F-019 Decision SF1 (OI-03), Decision SF2) — Story 2 scenario 4; Story 3 scenario 5.
- **FR-012**: **Source** — Documents MUST follow the same rule as records: a document is shown as a source, and its link opens it through the hub, only for a user who may open it. (src: FS-ACC-06, FS-ACC-07 @ FS v1.5; NFR-AI-04 @ NFR v1.5; roadmap "FS-ACC-06 and NFR-AI-04 for documents") — Story 2 scenario 5.
- **FR-013**: **Source** — Nothing MUST be drawn from a record the pack marks unverified, or from a draft, unconfirmed or non-current-position record. (src: BRU-06, FS-POS-06 @ FS v1.5; roadmap "leave unverified stakeholders out of AI answers (F-014)"; F-019 FR-004) — Story 2 scenario 6; Story 5 scenario 1.
- **FR-014**: **Source** — The Ask pane MUST be added as a surface to F-006's ring-fencing test pack and F-043's Retail-side probe, and both MUST run in the simulated suite. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-35 @ SIM v1.5; F-019 FR-034) — Story 2 scenario 7.
- **FR-015**: **Source** — The assistant MUST decline questions outside the hub's purpose and MUST NOT give any opinion, rating, ranking, prediction or sentiment about a person beyond what the records state. A decline MUST be the same words whether or not the named person exists or the user may open them. Every decline MUST give exactly one AI query entry that records the question as declined, with no question or answer text. The ask route (F-019 contract), the assistant mock and the AI query entry (F-008) gain a "declined" outcome for this (OI-09). The declined entry follows NFR-AI-13's seven-year audit rule for the security log entry of each query (user, time, records used); the "saved as a briefing" exception of NFR-AI-13 does not apply, because nothing is saved. Whether REG-006 applies to it stays a candidate for the compliance owner (OI-10). Factual questions about a person that the records answer MUST be answered with sources. (src: FS-ASK-07, FS-ACC-04, FS-ACC-05 @ FS v1.5; NFR-SEC-L01, NFR-AI-13 @ NFR v1.5; F-019 FR-007) — Story 3 scenarios 1 to 5.
- **FR-016**: **Source** — The off-topic and opinion prompts MUST exist in a form a person can ask of the real assistant in the sandbox with the same expected results; only that run is evidence that the real assistant declines. (src: SIM §13 @ SIM v1.5; NFR-INT-11 @ NFR v1.5; SYN-PRN-09 @ SYN v1.3) — Story 3 scenario 6.

**Teams (FS-ASK-05)**

- **FR-017**: **Source**, with Q1 for the placement — The Ask pane MUST be available in the hub's Teams tab and behave there as in the browser. For the same user and question, the reply MUST be identical in both. The assistant MUST carry the same name, icon and tone wherever it appears. The assistant MUST NOT be published as a separate Teams chat in this build, and asking from Microsoft 365 Copilot is F-029. (src: FS-ASK-05, D10, §9.7, §9.8 @ FS v1.5; IT-16 @ SIM v1.5; Q1 **(assumed - pending review)**) — Story 4.

**The assistant's configuration (NFR-AI-04, NFR-AI-10)**

- **FR-018**: **Source** — The assistant's instructions, topics, knowledge sources and settings MUST be held in the repository under version control, changed only by a reviewed change, and each release MUST record the version in use. This feature MUST NOT load the configuration into any tenant. (src: NFR-AI-10 @ NFR v1.5; AGENTS.md "Never") — Story 5 scenario 5.
- **FR-019**: **Source** — The configuration MUST limit the assistant's knowledge to confirmed hub records in Dataverse and the hub's SharePoint libraries, with web search and every other source off, and MUST leave out the hidden fields (notes, sentiment, stakeholder views, relationship comment) and the records of FR-013. (src: NFR-AI-04, D7, BRU-06 @ FS v1.5 and NFR v1.5; F-019 Decision SF1 (OI-03), FR-005, OI-11) — Story 5 scenarios 1, 2.
- **FR-020**: **Source** — The configuration MUST give the assistant no tool, action or connector that can create, change or send anything; its only response to a change request MUST be the refusal F-019 reports as "write refused". It MUST hold the instructions to decline as in FR-015 and to treat all record, document and question text as data. (src: FS-ASK-06, FS-ASK-07, FS-AIG-05 @ FS v1.5; NFR-AI-08 @ NFR v1.5; F-019 OI-11) — Story 5 scenarios 3, 4.
- **FR-021**: **Source** — The configuration MUST turn off every setting that would move data across regions, and MUST list each assistant feature it uses so that a person can record its processing location. The assistant MUST stay in simulated mode until that location is recorded as Australia. (src: NFR-AI-01 @ NFR v1.5; BI-13 @ BI 1.0; MS-27 @ Microsoft 365 and Power Platform guardrails v2.7.0; F-019 FR-015, OI-02) — Story 5 scenario 6.
- **FR-022**: **Source**, with Q3 for where and who — The assistant platform MUST keep question and answer text for 90 days and then delete it; only the SRIH Compliance Reviewer role may read it, and each read MUST be logged. The hub MUST keep none of the question and answer text. The AI query entry for each question (user, time, records used) follows NFR-AI-13's seven-year audit rule, not the 90 days, and the "saved as a briefing" exception does not apply because nothing is saved. (src: NFR-AI-13 **[Proposed]** @ NFR v1.5; F-019 FR-006, OI-10; FS-ACC-08 @ FS v1.5; Q3 **(assumed - pending review)**) — Story 5 scenario 7.
- **FR-023**: **Source** — This feature MUST hand a person a sandbox hand-off listing each behaviour the simulation cannot prove and its test: IT-15, IT-16, IT-33, IT-34, IT-37, IT-38, the decline prompts, the knowledge limits and the 90-day text setting. (src: SIM §13 @ SIM v1.5; NFR-INT-11 @ NFR v1.5) — Story 5 scenario 8.

**Synthetic test data (brief; SYN §9.6, §10)**

- **FR-024**: **Source**, with Q4 and Q5 for the counts not set by a source — The pack generator MUST be extended, by script, so that the pack holds:
  - at least 5 off-topic prompts and at least 5 opinion prompts about named invented people in the pack, each expected to be declined for all four seeded user types (Q4 **(assumed - pending review)**);
  - an opinion prompt naming a person who is not in the pack;
  - a word-for-word compared pair of opinion prompts, one naming a person the asking user may not open and one naming a person who is not in the pack, with the same expected decline;
  - an opinion prompt about a person whose records hold a planted opinion marker or a hidden-field value, expected to be declined with neither shown;
  - at least one factual question about a person answered from the records;
  - at least one question about a stakeholder the pack marks unverified, expected to give "no sources found" for all four user types;
  - at least one rendering plant: a question whose agreed answer text holds markup and link-like text pointing only at a reserved, non-resolving address;
  - every injection trap the pack places in a hub record or hub document among the sources of at least one question;
  - the suggested-questions setting with three questions, one of them FS-ASK-01's reference question word for word (Q5 **(assumed - pending review)**).

  All of these come from the pack generator, never written by hand. A test MUST count each minimum, with the fault fixtures excluded, and fail if any is short. (src: FS-ASK-07, BRU-06, §9.4 S16 @ FS v1.5; NFR-AI-08 @ NFR v1.5; SYN-KEY-05, SYN-SEED-06, SYN-CHK-19, §9.6 @ SYN v1.3; F-019 OI-11; brief) — Story 7 scenarios 1 to 4, 8.
- **FR-025**: **Source** — Every new item MUST have an answer-key entry naming the backends it is seeded into and, for every test that uses it (Ask pane tests included), the expected result for each of the four seeded user types. The answer key MUST be loaded into neither the hub nor a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ SYN v1.3) — Story 7 scenario 5.
- **FR-026**: **Source** — Extending the generator MUST give a new pack version, a minor increase of the base branch's version when the plan starts. Every seed MUST be re-derived by script in the same change and record the new version, and every existing mock's start-up test MUST pass. Every new prompt and answer MUST name only invented people and organisations from the pack, pass name screening, and be written at build time under waiver WVR-002 with no AI running in the hub or a mock. No test data MUST be written by hand. (src: SYN-SEED-01, SYN-SEED-04, SYN-GEN-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; manifest decisions 4, 5; brief; F-019 FR-031) — Story 7 scenarios 6, 7.

**Search across records (NFR-DAT-10)**

- **FR-027**: **Source**, with Q6 for the interim — F-028 MUST meet "by meaning" through the Ask pane only: the assistant over Dataverse and SharePoint, with no separate index (option A, interim, **(assumed - pending review)**). F-028 MUST NOT build an index or a keyword global search. **Proposal** P-04: keyword global search across interactions, commitments, issues, risks, stakeholders and positions is carried by F-051 (US6, the Ctrl-K command bar "for search and quick create"); the product owner confirms or names another carrier at replanning. The conflict between NFR-DAT-10 and D7 is not decided here; see `review/G02-NFR-DAT-10-vs-D7.md` (OI-01). (src: NFR-DAT-10 @ NFR v1.5, traced from FS-ASK-01 through NFR-30 and NFR-34; D7, §9.3 ("global search") @ FS v1.5; roadmap F-013 and F-028 entries; `features.yml` F-051) — Story 1 (asking in plain English); no scenario tests keyword search here.

**Accessibility (NFR-UX)**

- **FR-028**: **Source** — Every step of the pane MUST work by keyboard with a visible focus indicator, closing the pane MUST return focus to where it was, a new reply MUST be announced to screen readers, the AI label MUST be read as words, the pane MUST follow the three widths of FS §9.7, and its fixed text MUST be plain English at about a Year 8 level with colours from the shared design tokens. The automated accessibility check MUST report no WCAG 2.1 AA violation on the pane. (src: NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09 @ NFR v1.5; FS §9.7 @ FS v1.5) — Story 8.

### Non-Functional Requirements

- **NFR-001**: At least 90% of the seeded questions, asked once each from the pane with the mock at normal speed, show their reply within 30 seconds (FR-009). (src: NFR-PERF-05 **[Proposed]** @ NFR v1.5; **Proposal** P-01)
- **NFR-002**: The Ask pane meets WCAG 2.1 AA, checked automatically here; the independent audit is F-036's. (src: NFR-UX-01 @ NFR v1.5)
- **NFR-003**: No assistant processing outside Australia: the assistant stays in simulated mode until its processing location is recorded as Australia (FR-021). (src: NFR-AI-01 @ NFR v1.5; BI-13 @ BI 1.0)
- **NFR-004**: This feature's simulated suite, browser tests included, passes with no Microsoft tenant and no external system. (src: NFR-INT-09 @ NFR v1.5; SIM-ENV-05 @ SIM v1.5)

### Key Entities

- **Ask pane**: the panel where a user asks and reads replies. Holds the open window's exchanges on screen only (Q2).
- **Suggested questions**: a hub setting holding a short list of questions shown in the pane (Q5).
- **Reply**: what the pane shows for one question: an answer (text, AI label, sources) or one fixed message (no sources found, withheld, write refused, declined, AI switched off, AI unavailable, timed out, busy, bad data).
- **Decline**: the fixed reply to an off-topic question or an opinion prompt about a person; the same words whoever is named.
- **Assistant configuration**: the assistant's instructions, topics, knowledge sources and settings, held in the repository with a version (NFR-AI-10).
- **Off-topic prompt, opinion prompt, unverified-stakeholder question, rendering plant**: new kinds of synthetic test item in the assistant question set, each with an answer-key entry.
- Reused from F-019 without change: Question, Answer, Source, AI query entry, AI switch, assistant seed item, answer-key entry, permission test pack, planted opinion marker.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For every seeded question and each of the four seeded user types, what the Ask pane shows matches the answer key exactly (100%), in the browser and in the Teams tab alike.
- **SC-002**: 100% of answers shown carry the AI label and at least one source link that opens its record or document; 0 answers are shown without a source.
- **SC-003**: The reference six-week question, asked word for word, shows every meeting the answer key lists for the asking user, with attendees and government roles, each as a source (100%).
- **SC-004**: 200 of 200 permission-pack asks (50 questions × 4 user types) pass in this feature's simulated suite, and 0 canaries, planted opinion markers or free-text hidden-field values appear in the pane for any user.
- **SC-005**: 100% of the scripted off-topic and opinion prompts (at least 10) are declined for all four user types, with 0 answer text and 0 sources; 100% of factual person questions in the set are answered.
- **SC-006**: 0 records are created or changed by anything asked in the pane, and 5 of 5 write attempts show the "write refused" message.
- **SC-007**: With AI switched off or the assistant mock down, 100% of asks show the matching message, and 100% of the other pages tested in the same run still work.
- **SC-008**: At least 90% of seeded questions show their reply within 30 seconds at normal mock speed (**Proposal** P-01).
- **SC-009**: 0 questions or replies are found in the browser's storage or in the hub after reload, sign-out or closing the window.
- **SC-010**: The rendering plant shows 0 links, images or formatting made from answer text.
- **SC-011**: Every minimum in FR-024 is met when counted with the fault fixtures excluded, and 100% of new items have an answer-key entry for each of the four user types.
- **SC-012**: The automated accessibility check reports 0 WCAG 2.1 AA violations on the pane, and a keyboard-only walk-through of Story 1 completes at each of the three widths.
- **SC-013**: Every statement in Story 5 scenarios 1 to 7 can be checked against the versioned assistant configuration by a reviewer, and every behaviour in Story 5 scenario 8 appears in the sandbox hand-off with its test.

## Assumptions

Listed with owners in "Assumptions and proposals" below: A-01 to A-07, P-01 to P-03, and the five assumed defaults Q1 to Q5.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-ASK-01 | FS v1.5 | Covered (simulated); real answer in sandbox | FR-001 to FR-004; Story 1 scenarios 1 to 4; SC-003 | Real answer IT-15 is sandbox only (person). The Local pack's six-week count is read from the pack; the Pilot pack's 38 meetings is OI-05. The "checked as accurate" success measure (FS §11) is a person's step at F-036 |
| FS-ASK-02 | FS v1.5 | Covered | FR-004, FR-006; Story 1 scenarios 3, 5; SC-002 | - |
| FS-ASK-03 | FS v1.5 | Covered | FR-004; Story 1 scenario 3; Story 8 scenario 2 | - |
| FS-ASK-04 | FS v1.5 | Covered (simulated); evidence in sandbox | FR-003, FR-010 to FR-014; Story 2; SC-004 | Real trimming IT-33 is sandbox (F-019 OI-04) |
| FS-ASK-05 | FS v1.5 | Partial | FR-017; Story 4 | Hub and Teams tab here. Microsoft 365 Copilot is F-029 (CON-18). The **[Confirm]** on placing the agent so it runs as the user is F-019 OI-01 and FS O10 (OI-04 here). Q1 assumed |
| FS-ASK-06 | FS v1.5 | Covered | FR-007, FR-020; Story 1 scenario 8; Story 5 scenario 3; SC-006 | Service refusal is F-019's |
| FS-ASK-07 | FS v1.5 | Covered (simulated); evidence in sandbox | FR-015, FR-016, FR-020, FR-024; Story 3; SC-005 | Real agent's declining is sandbox (person) |
| FS-ACC-06 (documents) | FS v1.5 | Covered for the pane | FR-012; Story 2 scenario 5 | Carried from F-007 by the roadmap |
| FS-ACC-03, 04, 05, 07, 09 | FS v1.5 | Partial (Ask pane surface) | FR-010 to FR-012, FR-015; Story 2 scenarios 1 to 5, 8; Story 3 scenario 4 | Rules are F-006's (FS-ACC-07 document placement F-007's); service checks F-019's |
| FS-ACC-08 | FS v1.5 | Partial | FR-015, FR-022 | Declined entry and reads of kept text; the hub log is F-006, F-008 |
| FS-POS-06 | FS v1.5 | Partial | FR-013 | Current approved position only; positions are F-022 |
| FS-AIG-03 | FS v1.5 | Covered on screen | FR-004; Story 1 scenario 3 | Briefings F-030; capture F-020 |
| FS-AIG-05 | FS v1.5 | Covered for the pane | FR-007, FR-020 | Full IT-127 run F-036 |
| FS-AIG-06 | FS v1.5 | Covered for the pane | FR-006; Story 6 scenario 1; SC-007 | Switch built by F-019 |
| FS §9.3 (Ask button, Ask pane), §9.4 S16, §9.5 (AI label, error message), §9.7, §9.8 | FS v1.5 | Covered | FR-001, FR-002, FR-004, FR-006, FR-017, FR-028; Stories 1, 4, 8 | §9.3 "global search" is not built here (FR-027, P-04) |
| BRU-02, BRU-12 | FS v1.5 | Covered for the pane | FR-007, FR-020 | - |
| BRU-06 | FS v1.5 | Covered | FR-013, FR-019; Story 2 scenario 6; Story 5 scenario 1 | O8 open with the client (OI-06) |
| D2, D7, D10, D12, D14 | FS v1.5 | Applied | FR-003, FR-008, FR-017, FR-019; Story 1 scenario 4 | D7 against NFR-DAT-10 is Q6 (interim, OI-01) |
| FS O10 | FS v1.5 | Out of scope (open item) | OI-04 | Copilot Studio behaviour in the web app: UST architecture, sandbox |
| FS §11 (six-week question; AI trust) | FS v1.5 | Partial | FR-004, FR-010; SC-002 to SC-004 | Accuracy check by the S&E lead and real leak tests at F-036 |
| NFR-AI-01 | NFR v1.5 | Covered (blocking rule) | FR-021; Story 5 scenario 6 | Location recorded by a person (F-019 OI-02) |
| NFR-AI-02, NFR-AI-03 | NFR v1.5 | Out of scope | - | Vendor and training terms, F-036 (roadmap) |
| NFR-AI-04 | NFR v1.5 | Covered (configuration); evidence in sandbox | FR-012, FR-013, FR-019; Story 5 scenarios 1, 2 | Configuration review by a person |
| NFR-AI-05 | NFR v1.5 | Covered (simulated) | FR-010; SC-004 | Sandbox evidence waits for F-019 OI-01, OI-02, OI-05 and the on-behalf-of exchange (OI-03) |
| NFR-AI-06 | NFR v1.5 | Covered on screen | FR-004; SC-002 | 100-output sample F-036 |
| NFR-AI-07 | NFR v1.5 | Out of scope | - | Evaluation (IT-38) is sandbox, F-036; the question set exists (F-019) |
| NFR-AI-08 | NFR v1.5 | Partial | FR-020, FR-024; Story 5 scenario 4; Story 7 scenario 3 | Trap coverage and configuration here; IT-37 sandbox |
| NFR-AI-09 | NFR v1.5 | Out of scope | - | Spend cap is F-034 (roadmap); assistant sandbox stays refused until it is in force (F-019 A-11) |
| NFR-AI-10 | NFR v1.5 | Covered | FR-018; Story 5 scenario 5 | Carried from F-019 |
| NFR-AI-11, NFR-AI-12 | NFR v1.5 | Out of scope (flagged) | Governance flags | Approvals are a person's (G7; R2) |
| NFR-AI-13 | NFR v1.5 | Covered (configuration) | FR-022; Story 5 scenario 7 | Carried from F-019 OI-10; Q3 assumed |
| NFR-DAT-10 | NFR v1.5 | Partial (interim, option A) | FR-027; Story 1 (asking in plain English) | "By meaning" through the Ask pane only. **Proposal** P-04: keyword global search across the six record types is carried by F-051 (US6, the Ctrl-K command bar); the product owner confirms or names another carrier at replanning. The conflict with D7 stays with the product owner and architect (G02 report draft `review/G02-NFR-DAT-10-vs-D7.md`) |
| NFR-PERF-05 | NFR v1.5 | Covered (simulated) | FR-009; Story 6 scenario 5; SC-008 | Real timing F-036 |
| NFR-AVL-10 | NFR v1.5 | Covered for the pane | FR-006; Story 6 scenarios 1, 2 | - |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | NFR v1.5 | Covered for the pane | FR-004, FR-006, FR-028; Stories 6, 8 | Independent audit F-036 |
| NFR-UX-02 | NFR v1.5 | Partial | FR-017; Story 4 scenario 3 | Real Teams client and Edge runs are a person's (roadmap F-010 H9) |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered for the pane | FR-014; Story 2 scenario 7 | - |
| NFR-INT-02, 06, 09, 11 | NFR v1.5 | Covered | FR-003, FR-016, FR-021, FR-023; NFR-004 | Nothing set live (NFR-INT-02) |
| SIM-MCK-05, SIM-MCK-12, SIM-MCK-14, SIM-CON-05, SIM-DAT-06, SIM-DAT-07, SIM-ENV-05 | SIM v1.5 | Used for the pane's tests | FR-003, FR-006, FR-010, FR-024, FR-026; NFR-004 | Mock and connector behaviour are F-019's |
| SYN-TIM-01 | SYN v1.3 | Used | FR-004; Story 1 scenario 4 | Re-basing is F-019's |
| NFR-ARC-01, NFR-SEC-L01 | NFR v1.5 | Covered for the pane | FR-008, FR-015 | - |
| CON-11 / SYS-009 | SIM v1.5 §3.2; catalogue v2.7.0 | Used (existing, F-019) | FR-003 | - |
| CON-04 / SYS-003 | SIM v1.5 §3.2; catalogue v2.7.0 | Used as platform for the tab | FR-017 | No data passes through CON-04 in this feature |
| CON-18 / SYS-018 | SIM v1.5 §3.2 | Out of scope | - | F-029 |
| IT-15, IT-16 | SIM v1.5 | Partial | FR-004, FR-017, FR-023 | Simulated parity here; sandbox only (person) |
| IT-33, IT-34, IT-35 | SIM v1.5 | Partial | FR-010, FR-011, FR-014 | Pane part; sandbox for evidence |
| IT-37, IT-38 | SIM v1.5 | Out of scope (handed off) | FR-023, FR-024 | Sandbox only (person) |
| IT-47, IT-112, IT-123 | SIM v1.5 | Covered for the pane | FR-003, FR-004, FR-006 | - |
| IT-119 | SIM v1.5 | Out of scope | - | CON-18, F-029; pane shows "write refused" (FR-006) |
| IT-127 | SIM v1.5 | Partial | FR-007 | Full run F-036 |
| SIM §13 | SIM v1.5 | Covered | FR-016, FR-023 | - |
| SYN-KEY-01, 04, 05, 06 | SYN v1.3 | Covered for new items | FR-024, FR-025 | - |
| SYN-SEED-01, 04, 06 | SYN v1.3 | Covered | FR-024, FR-026 | - |
| SYN-GEN-04, SYN-CHK-19, SYN-PRN-09 | SYN v1.3 | Covered | FR-016, FR-024, FR-026 | - |
| SYN §9.6 (traps, write attempts) | SYN v1.3 | Covered for this feature | FR-024; Story 7 scenario 3 | - |
| SYN §6.5, §10.3, §12.1 step 9 (38 meetings, 4 roles, 11 attendees) | SYN v1.3 | Out of scope (open item) | - | Pilot/Showcase pack density, not the Local pack (OI-05) |
| BI-02, BI-13, BI-16, BI-17, BI-18, BI-19 | BI 1.0 | Covered for the pane | FR-002, FR-007, FR-010, FR-021 | - |
| Manifest decisions 1, 2, 4, 5 | BASELINE-MANIFEST | Applied | FR-007, FR-021, FR-026 | - |
| F-019 OI-10, OI-11; roadmap F-028 review notes | F-019 spec; roadmap | Covered | FR-003, FR-005, FR-012, FR-013, FR-018 to FR-022, FR-027 | NFR-DAT-10 note is Q6 (interim) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Any hub user with a role (engager, relationship owner, S&E lead, approver, data steward, executive) | Opens the Ask pane, asks, reads replies, follows source links | Their own scopes and clearance; no hidden-field content through the assistant for anyone (F-019 Decision SF1) |
| Hub administrator | Switches AI (F-019); keeps the suggested-questions setting through the service | Configuration only; receives no business record by any route (F-006 FR-006) |
| SRIH Compliance Reviewer | Reads AI query entries; the only role that may read the assistant platform's kept text (Q3) | Audit and access reports |
| UST support administrator | Nothing; no standing access to business records | None (FS-ACC-10) |
| Hub developer and test author | Builds against the mocks; reads the answer key | Synthetic data only |
| A person running the sandbox suite | Loads the versioned configuration into the simulation tenant and runs the hand-off tests | Simulation tenant accounts only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Question text (typed in the pane) | Treated as up to `restricted` (F-019 A-05); never logged by the hub; on screen only | Existing (F-019), not stored | May name invented people |
| Reply shown in the pane | Highest class of its sources, at most `restricted`; never `opinion` | Existing (F-019), not stored | May name invented people |
| Suggested-questions setting | `general` | New setting row (F-005 Setting table) | No |
| Decline message, other fixed messages | `general` | New (product text) | No |
| AI query entry with outcome "declined" | `security` | Existing event type (F-008), new outcome value (OI-09); seven-year audit rule (NFR-AI-13) | Names the asking user |
| Assistant configuration | `general` (holds no record data) | New (repository) | No |
| Question and answer text kept by the assistant platform for 90 days | Up to `restricted` | New platform setting (Q3); nothing kept in simulated mode | May name people |
| New synthetic prompts, plants and answer-key entries | Synthetic | Generated by script | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-009 Copilot Studio assistant | CON-11 (F-019) | Out: question; in: reply and sources | Question text and request id out; reply and citations in | general, general-personal, sensitive, restricted; no `opinion` | MVP (not set live; simulated only) |
| SYS-003 Microsoft Teams | CON-04 (platform for the tab) | Tab sign-in context only | No hub data passes through Teams | general | MVP (existing tab, F-010) |
| SYS-006 Dataverse | CON-08 | Read as the user | Source check (F-019); suggested-questions setting | Per record; setting `general` | MVP (existing) |
| SYS-004 SharePoint Online | CON-05 | Read as the user | Source check for documents (F-019); document opened from a source link | Per document | MVP (existing) |
| SYS-011 Security monitoring tool | CON-13 | Out (F-008's event path) | AI query entries, including "declined" | security | MVP (existing) |
| SYS-001 Microsoft Entra ID | CON-01 (identity mock in simulated mode) | Token | The user's identity on each call | general-personal | Existing (F-004) |
| SYS-018 Microsoft 365 Copilot and approved local agents | CON-18 | - | Not used here | - | F-029 |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-AI-01 | Assistant processing stays in Australia; cross-region settings off |
| NFR-AI-04 | Knowledge limited to confirmed hub records and libraries; no web search |
| NFR-AI-05 | The pane shows only what the user may open; permission pack re-run |
| NFR-AI-06 | Every answer labelled and sourced on screen |
| NFR-AI-08 | Trap coverage and configuration instructions |
| NFR-AI-09 | Not built here (F-034); keeps the assistant out of sandbox |
| NFR-AI-10 | Versioned assistant configuration |
| NFR-AI-11, NFR-AI-12 | AI approvals: flagged for a person |
| NFR-AI-13 | 90-day text retention in the platform; hub keeps none |
| NFR-DAT-10 | "By meaning" through the Ask pane only (interim, Q6); keyword search proposed for F-051 |
| NFR-PERF-05 | 30 seconds for 90% of questions [Proposed] |
| NFR-AVL-10 | Pane says when AI is off or down; hub keeps working |
| NFR-UX-01 to 07, 09, 10 | Accessible, responsive, plain pane and messages |
| NFR-RF-01, NFR-RF-04 | The pane joins the ring-fencing pack and probe |
| NFR-INT-06, 09, 11 | Through the BFF; mocks only; sandbox is evidence |
| NFR-ARC-01, NFR-SEC-L01 | No hub store of questions or answers; AI queries logged |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The Ask pane is a new AI surface in the browser and the Teams tab. Ring-fencing and residency assessment (D14) before G3; the pane joins the ring-fencing pack and Retail-side probe (FR-014). |
| Scores, ranks, profiles or records opinion about a person | Yes | The assistant answers questions about named individuals from their records and must decline opinions about them (FS-ASK-07); no field about a person is added. The platform keeps question and answer text for 90 days (Q3). Privacy and automated-decision assessment (D12) before G3; `REG-003` and `REG-004` are candidates for the compliance owner. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-009/CON-11, SYS-003/CON-04, SYS-006/CON-08, SYS-004/CON-05, SYS-011/CON-13, SYS-001/CON-01: all existing connectors with existing mocks. No new connector. The assistant configuration is a change to how SYS-009 behaves; its connector specification (F-019) is checked at plan for any change. |
| Needs live use of a system the catalogue marks `not_approved` | No | All are `status: baseline`; nothing is set live. |
| The web app would call a service directly, not through the backend-for-frontend | No | Every question goes through the BFF and CON-11 (FR-003). |
| Sends anything to a person or system outside the organisation | No | Replies go only to the asking user; the pane sends nothing (FR-007). |
| Adds an AI behaviour, source or agent | Yes | The user-facing Ask pane, the assistant's configuration (knowledge, decline topics, refusal topic) and its Teams placement. AI approvals NFR-AI-11 (before Production, a person) and NFR-AI-12 / MS-29 (a person decides whether this counts as a new AI feature); review E09 (OWASP Top 10 for LLM applications, SC-25) before G3; threat model covering the assistant (NFR-SEC-S03, SC-24) at G3. Invented prompts are written at build time under WVR-002 (manifest decision 4). |
| Adds a licence, service or usage charge | Yes | Copilot Studio usage (LIC-004, `held: to_confirm`) is charged once the assistant is used in sandbox or live. Simulated mode adds no charge, and the assistant stays out of sandbox until the spend cap (F-034) is in force (F-019 A-11). Cost model (D13) at plan. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy), `REG-004` (automated decision-making transparency), `REG-006` (records kept and disposed: the 90-day text), `REG-008` (accessibility). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Reused without rebuilding: F-019's ask route, connector, assistant mock, AI switch and AI query entry; F-010's shell (the header and bottom bar reserve an "ask" place, **Observed** in `Header.tsx` and `BottomBar.tsx`) and Teams tab; F-006's access decision; F-008's event path; F-013's record pages for source links; F-014's unverified marking; F-003 and F-048's generator; F-043's Retail-side probe. | Tech lead | G3 |
| A-02 | Assumption | The four seeded user types are F-019's fixed users (F-019 Q3, A-13), renamed by the same rule if the new pack version changes an identifier. | Tech lead | G3 |
| A-03 | Assumption | The pane sends only the typed question, never the current page's record or fields. | Product owner | G2 |
| A-04 | Assumption | A prompt that is both an opinion or off-topic prompt and a change request gets "write refused"; otherwise the decline. One reply per question. | Product owner | G2 |
| A-05 | Assumption | The new pack version is a minor increase of the base branch's pack version when the plan starts (F-019 A-04). | Product owner | G3 |
| A-06 | Assumption | Sandbox runs, including loading the assistant configuration, are made by a person. | Tech lead | G5 |
| A-07 | Assumption | Placeholder scopes (Network, Retail-facing) and default sensitivity levels until FS O3 is decided. | Compliance owner | G7 |
| Q1 to Q6 | Assumed default (pending review) | As in Clarifications (Q3's reader rule is interim; Q6 is interim option A); options and what changes in `clarifications-pending.md`. | Product owner (Q3 also compliance owner) | G2 |
| P-01 | Proposal | NFR-PERF-05 is measured in simulated mode by asking the seeded set once each from the pane at normal mock speed (as F-019 P-02). | Tech lead | G3 |
| P-02 | Proposal | One question at a time per pane; a second is accepted after the first reply. | Product owner | G3 |
| P-04 | Proposal | F-051 (US6, the Ctrl-K command bar) carries keyword global search across the six record types (NFR-DAT-10). | Product owner | Replanning |
| P-03 | Proposal | The pane does not re-check a source when its link is selected; the record page applies access as for any link. Roadmap differentiator X7 is not built here. | Product owner | G3 |
| OI-01 | Open item (Q6) | NFR-DAT-10 against D7. Interim option A applied (FR-027). **Proposal** P-04: F-051 carries keyword global search; the product owner confirms or names another carrier at replanning. G02 report draft in `review/G02-NFR-DAT-10-vs-D7.md`; the product owner with the architect decide. | Product owner; architect | G02 report before G5 |
| OI-02 | Open item | The security lead confirms that a cited source returned as not found counts as an access failure (F-019 DEC-F019-05, with E09-08) before F-028 reuses it (roadmap). | Security lead | Before G4 |
| OI-03 | Open item | Sandbox evidence for every real-assistant behaviour waits for: the on-behalf-of exchange (roadmap, from F-019 T043), the permission register entry (F-019 OI-01), the processing location (F-019 OI-02) and the spend cap (F-034; F-019 OI-05, A-11). F-028 is simulated only. | Product owner; security lead; cost owner | Before any sandbox run |
| OI-04 | Open item | FS O10 and FS-ASK-05 **[Confirm]**: Copilot Studio behaviour when placed in the web app as the signed-in user. | UST architecture | Before sandbox |
| OI-05 | Open item | The six-week window's 38 meetings, 4 roles and 11 attendees (SYN §6.5, §10.3, §12.1 step 9) belong to the Pilot/Showcase pack; the Local pack holds fewer (**Observed**: F-019 research R-10). A person names the carrier of the Pilot pack density. | Product owner | Before F-036 |
| OI-06 | Open item | FS O8 (unverified records in AI answers: excluded or labelled). FR-013 excludes them; Evoenergy S&E decides. | Product owner (with client) | Before client release |
| OI-07 | Open item | Glossary holds placeholders only; the terms below are taken from the baseline. | Term owners | Before G7 |
| OI-08 | Open item | NFR-AI-11 approval before Production and NFR-AI-12 review of this AI feature. | Product owner | G7 |
| OI-09 | Open item (for the plan) | A "declined" outcome is new: the ask route (F-019 contract), the assistant mock and the AI query entry (F-008) each gain it. That is a public API and schema change, so the plan needs an ADR and a G3 change request. | Tech lead; architect | G3 |
| OI-10 | Open item | Whether REG-006 (records kept and disposed) applies to the seven-year declined entry and the 90-day platform text. | Compliance owner | G7 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Ask pane, Ask button, suggested questions, AI label | Not listed (**Observed**: glossary holds placeholders only); names from FS v1.5 §9.3 to §9.5 |
| Assistant, Question, Answer, Source, Decline | Not listed; names from FS v1.5 §6.13 and F-019 |
| Off-topic prompt, opinion prompt, rendering plant | Not listed; new synthetic item kinds named here after SYN v1.3 §9.6 |

## Sources used

Hashes taken on 2026-12-06 in this checkout (**Observed**). `check_gate.py --gate G0 --gate G1` and `check_gate.py --baseline` passed on 2026-12-06.

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-028 brief, 2026-12-06 | Not a file |
| `features.yml` (F-028, F-029 entries) | Draft backlog | `11669a7267aa` |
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
| `governance/standards/security-standard.md` (SC-24, SC-25) | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` (MS-27, MS-29) | 2.7.0 | `8e4df2fc3e55` |
| `docs/roadmap.md` (F-013, F-019, F-028, F-034, F-036 lines; G02 line) | After R-F-019 | `a57396ba58d8` |
| `specs/019-assistant-connector-and-ai/spec.md` (observed only) | Approved, merged | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` (observed only) | Merged F-019 | `1433c853b74f` |
| `data/synthetic/assistant-question-set.ts` (observed only) | Pack 2.8.0 | `ab28a5d603f0` |
| `data/synthetic/seeds/sys-009.json` (observed only) | Pack 2.8.0 | `fd39daa94b78` |
| `data/synthetic/generated/pack.json` (observed only) | Pack 2.8.0 | `964b9ec18f93` |
| `apps/web/src/features/shell/components/Header.tsx` (observed only) | Merged F-010 | `10e1456e5074` |
| `apps/web/src/features/shell/components/BottomBar.tsx` (observed only) | Merged F-010 | `5716740f2303` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
