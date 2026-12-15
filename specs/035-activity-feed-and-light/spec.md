# Feature Specification: Activity feed and light social features

**Feature Branch**: `sdd/F-035`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "Feature F-035 - Activity feed and light social features. Create the feature with --number 35 --short-name activity-feed-and-light. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.20 (FS-SOC-01 to FS-SOC-06) and screen S21. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-10 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each has a recommended default, applied below under `prompts/clarify-headless.md` step 3. Each default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline. A person confirms or changes each one at the spec gate (G2).

- Q1: Which parts of the "light social feed" family that F-051 handed over (`specs/051-design-system-families-for/review/moved-out.md`) does F-035 build, and does it fill the Home "Recent changes" row? → **Default A** (assumed - pending review): only the parts FS-SOC-01 to 06 and S21 need. These are the feed card, "Noted" and "Follow" as the only acknowledgements, the system entry look, the no-hidden-field and internal-only rules, the trust strip on the feed card, and the mention picker. The composer for "Log an interaction" and "Add a note", threaded notes, attachment and email previews, the captured-item label and the conversation list are not built here. The Home "Recent changes" row is not filled. Applied in FR-004, FR-015, FR-021, FR-028, Scope coverage.
- Q2: What does a mention carry? → **Default A** (assumed - pending review): no free text. A mention names one or more colleagues and the record. The hub writes the words of the notice itself: "<author> mentioned you on <record name>". Applied in FR-015, FR-016, Story 3.
- Q3: How is a mentioned colleague notified, given that the Notifications feature (F-032: Teams and mail delivery, CON-04 and CON-02) is not built? → **Default A** (assumed - pending review): inside the hub only. The notice appears in the colleague's feed, under "Mentioned", within 5 minutes. F-035 sends nothing by Teams or mail. F-032 may later deliver the same notice by Teams or mail under the rules of this spec. Applied in FR-017, Story 3 sc. 4, Integration touchpoints.
- Q4: Which changes make a feed item, and how are hidden and sensitive fields treated? → **Default A** (assumed - pending review): only the change kinds listed in FR-003. Each feed item says in words what changed and shows only fields of data class `general`: record names, subjects, titles, statuses, due dates, owner names and interaction type. It never shows the text of a `sensitive` field (summary, decisions, outcomes, description, state of play, closure note). It never names or shows an `opinion` field (notes, stakeholder views, sentiment, any assessment field). A change that touches only `opinion` fields makes no feed item. Applied in FR-003, FR-004, FR-010, Story 6.
- Q5: Who sees "noted" marks? → **Default A** (assumed - pending review): the author of a feed item sees who noted it and when. Every other user sees only their own mark. Applied in FR-019, FR-020, Story 4.

## User Scenarios & Testing

Terms used in this spec:

- A **stakeholder** is a person or an organisation held in the register (F-014 spec).
- A **hub user** is a person who may sign in to the hub (F-004 spec). A **colleague** is another active hub user. Each is paired one-to-one with an internal person (FS-DM-09).
- A record a user **may open** is one the access model (F-006) returns to that user.
- A user **owns** a stakeholder when they are its current primary or secondary relationship owner (F-014 FR-012). They **own** an issue or a commitment when they are its responsible person ("owner", FS-DM-08).
- A user **follows** a person, organisation or issue after choosing "Follow" on it (FS-SOC-02).
- A **change** is one of the events listed in FR-003, on a stakeholder, issue or commitment.
- A **feed item** is one change shown in the feed. Its **author** is the hub user who made the change. A change the hub made with no user (for example the directory sync) is a **system entry** with no author.
- A **mention** is a notice from one hub user to one or more colleagues about a record (FS-SOC-03).
- A **noted mark** is a user's acknowledgement that they have read a feed item (FS-SOC-04).
- The **column profile** is the F-006 profile that lets a user receive hidden fields (F-006 FR-010).
- **Seeded user** is as defined in the F-004 and F-006 specs.

(src: FS 5.2, FS-DM-08, FS-DM-09, FS-SOC-01 to 06 @ Functional Specification v1.5; F-004, F-006, F-014 specs)

### User Story 1 - See what changed on the records I follow and own (Priority: P1)

An engager opens the activity feed. They see, newest first, what has changed in the last 30 days on the stakeholders, issues and commitments they follow or own, and every mention sent to them. Each item says who changed what, on which record, and carries the record's sensitivity badge and a link to it. They narrow the feed to followed, owned or mentioned items.

**Source**: FS-SOC-01, FS 9.4 S21 @ Functional Specification v1.5; BI-04 @ Business intent 1.0.

**Why this priority**: The feed is the screen the rest of the feature serves. Follow, mention and noted all show up through it. **Source**: FS 6.20 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user of the answer key. Open the feed with each filter and compare the items, their order, their words, their badges and their links with the answer key.

**Acceptance Scenarios**:

1. **Given** a user who follows or owns records with changes in the last 30 days, **When** they open the activity feed, **Then** it lists those changes, newest first. Each item shows: who made the change (initials avatar and name, or "System"); what changed, in words; the record's name and kind (person, organisation, issue or commitment), as a link that opens it; the record's sensitivity badge with a lock icon and the level's name; and a relative time ("3 days ago") whose exact date and Canberra time ("27 Nov 2026, 10:30 am") are given on hover, on focus and to a screen reader. **Source**: FS-SOC-01, FS-SOC-05, FS 9.4 S21, FS 9.5, FS 9.6 @ Functional Specification v1.5; F-051 first spec FR-008 (moved to F-035); Q4 (assumed - pending review).
2. **Given** the feed, **When** the user chooses "Followed", "Owned" or "Mentioned", **Then** only items of that kind are listed, and the chosen filter is stated in words. "All" lists the three together, with no item repeated. **Source**: FS 9.4 S21 ("filters by followed, owned and mentioned") @ Functional Specification v1.5; design reference §1.3 (active filter stated in words).
3. **Given** a change made more than 30 days ago, **When** the feed is shown, **Then** it is not listed. A change made exactly 30 days ago is listed. **Source**: FS-SOC-01 ("recent changes") @ Functional Specification v1.5; **Proposal** for the 30-day window.
4. **Given** a user with more items than one page holds, **When** they ask for more, **Then** the next page follows, with no item repeated or skipped. **Source**: FS 9.8 ("Lists are paged") @ Functional Specification v1.5; F-013 paging conventions.
5. **Given** a user with no item in the window, **When** they open the feed, **Then** it shows one sentence and one action: "Nothing has changed on the records you follow or own in the last 30 days. Find a stakeholder to follow." **Source**: FS 9.5 (empty state) @ Functional Specification v1.5; **Proposal** for the words.
6. **Given** a change the user made themselves, **When** it is shown, **Then** the item reads "You" in place of their name, and offers no "Noted" control. **Source**: FS-SOC-04 ("so authors can see their update was read") @ Functional Specification v1.5; **Proposal**.
7. **Given** a change the hub made with no user, **When** it is shown, **Then** the item has a surface different from an entry a person wrote, says "System" in words and has no avatar. **Source**: design reference §1.3 ("System entries ... look different"); F-051 first spec FR-011 (moved to F-035); F-016 FR-002.
8. **Given** the navigation, **When** a user whose role may open records looks under "My work", **Then** "Activity feed" is listed and opens the feed. **Source**: FS 9.3 (navigation grouped by task), FS 9.4 S21 @ Functional Specification v1.5; **Proposal** for the place.
9. **Given** each F-035 screen (FR-027), **When** it is shown, **Then** it follows theme version 3, built from the shared components and tokens with no colour, size or spacing literal. The G5 pack holds a light screenshot of each screen, and dark and contrast screenshots of the feed page. **Source**: FR-027; FS 9.3 @ Functional Specification v1.5; `design/design-system.md` §0.
10. **Given** every screen this feature adds, **When** it is checked by an automated accessibility test, by a keyboard walk-through, and at each width of FS 9.7 (1200 px and over; 768 to 1199 px; under 768 px), **Then** no WCAG 2.1 AA failure is found, text contrast is at least 4.5:1 (3:1 for large text and interface parts), every function (filters, "Follow", the picker, "Noted") works by keyboard with visible focus, and under 768 px the feed is one column. **Source**: NFR-002; NFR-UX-01, 03, 05, 06 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5.
11. **Given** the Local pack in simulated mode, **When** the pipeline test loads the feed page, the "Activity" tab and the "Following" list, **Then** at least 95% of page loads complete within 3 seconds. **Source**: NFR-PERF-02 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the measurement).

---

### User Story 2 - Follow a stakeholder or an issue, and stop following it (Priority: P1)

A user opens a person, an organisation or an issue and chooses "Follow". From then on that record's changes appear in their feed. Following never lets them see more than they could before. They can stop following at any time.

**Source**: FS-SOC-02 @ Functional Specification v1.5; design reference §1.2 (action bar: "Follow"), §1.5.

**Why this priority**: Without following, the feed holds only what the user owns. Following is how a user widens their feed to the records they care about. **Source**: FS-SOC-01, FS-SOC-02 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user. Follow and stop following the answer key's records, try to follow records the user may not open, then compare the feed and the "Following" list with the answer key.

**Acceptance Scenarios**:

1. **Given** a person, organisation or issue the user may open and does not follow, **When** they choose "Follow" in the record's action bar, **Then** the button changes to "Following", the record is added to their "Following" list, and the record's later changes appear in their feed under "Followed". **Source**: FS-SOC-02 and its acceptance @ Functional Specification v1.5; design reference §1.2.
2. **Given** a record the user follows, **When** they choose "Following" and then "Stop following", **Then** the record leaves their "Following" list, and its changes stop appearing under "Followed". Changes they own still appear under "Owned". **Source**: FS-SOC-02 ("and stop following it") @ Functional Specification v1.5.
3. **Given** a "Follow" sent twice (a retry) or by two tabs at once, **When** both arrive, **Then** the user follows the record once. **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; **Proposal**.
4. **Given** a record the user may not open (another scope, or a sensitivity they are not cleared for), **When** they try to follow it by any route, a direct link included, **Then** the hub refuses with the same message as for a record that does not exist, and nothing is saved. **Source**: FS-SOC-02 acceptance ("grants no access"), FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-027.
5. **Given** a user who follows a record and then loses access to it (a move to another scope, a change of the record's sensitivity), **When** they open the feed or the "Following" list, **Then** neither shows the record or any of its changes, in any form. **Given** they get access back, **Then** the record and its later changes appear again. **Source**: FS-SOC-01 acceptance ("never appears, in any form"), FS-SOC-02 acceptance ("grants no access") @ Functional Specification v1.5; **Proposal** for keeping the follow.
6. **Given** a commitment, an interaction, a risk or a position, **When** the user looks at its page, **Then** no "Follow" is offered. **Source**: FS-SOC-02 ("a stakeholder, organisation or issue") @ Functional Specification v1.5.
7. **Given** the issue page, which F-022 builds, **When** it exists, **Then** it offers the same "Follow" action with no change to this feature. Until then, an issue can be followed from its feed item. **Source**: FS-SOC-02 @ Functional Specification v1.5; `features.yml` F-022; A-03.

---

### User Story 3 - Mention a colleague on a record (Priority: P2)

A user wants a colleague to look at a record. They choose "Mention a colleague", pick one or more colleagues, and send. A colleague who may open the record finds the mention in their feed. If a colleague may not open it, the author is told the mention cannot be sent to them, and nothing reaches that colleague.

**Source**: FS-SOC-03 @ Functional Specification v1.5; design reference §1.5.

**Why this priority**: Mentions turn the feed from a log into a way of working together. Following and the feed come first. **Source**: BI-04 @ Business intent 1.0.

**Independent Test**: **Proposal** — Sign in as each seeded user who sends a mention in the answer key. Send each mention, then sign in as each colleague and compare the outcomes and each colleague's "Mentioned" items with the answer key.

**Acceptance Scenarios**:

1. **Given** a person, organisation, issue or commitment the user may open, **When** they choose "Mention a colleague", **Then** a picker lists active colleagues by name, searchable by typing part of a name, and offers no free-text box. **Source**: FS-SOC-03 @ Functional Specification v1.5; F-051 first spec FR-009 (mentions list; moved to F-035); Q2 (assumed - pending review).
2. **Given** the picker, **When** the user picks from 1 to 10 colleagues and chooses "Send", **Then** each colleague who may open the record gets a mention. **When** the user picks no colleague, or more than 10, **Then** "Send" is refused with a message saying how many may be picked. **Source**: FS-SOC-03 @ Functional Specification v1.5; **Proposal** for the limit of 10.
3. **Given** a picked colleague who may not open the record (another scope, a sensitivity they are not cleared for, or no longer a hub user), **When** the mention is sent, **Then** nothing reaches that colleague, and the author is told in plain English, naming the colleague, that the mention cannot be sent to them. The message does not say why. Mentions to the other picked colleagues are sent. **Source**: FS-SOC-03 acceptance @ Functional Specification v1.5; **Proposal** for not giving the reason.
4. **Given** a mention sent to a colleague who may open the record, **When** that colleague opens their feed within 5 minutes of sending, **Then** an item reads "<author> mentioned you on <record name>", with the record's sensitivity badge and a link to it, under "Mentioned". **Source**: FS-SOC-03, FS-SOC-05 @ Functional Specification v1.5; NFR-PERF-08 @ Non-Functional Specification v1.5; Q2, Q3 (assumed - pending review).
5. **Given** a mention that was sent, **When** the colleague later loses access to the record, **Then** the mention no longer appears in their feed, in any form. **Source**: FS-SOC-01 acceptance, FS-SOC-03 acceptance @ Functional Specification v1.5.
6. **Given** the picker, **When** the user looks for themselves, an external person, or anyone who is not a hub user, **Then** none is offered. A request naming one is refused. **Source**: FS-SOC-06, D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; **Proposal** for self-mention.
7. **Given** a mention sent twice (a retry), **When** both arrive, **Then** each colleague gets one mention. **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; **Proposal**.

---

### User Story 4 - Mark an update as noted, so its author knows it was read (Priority: P2)

A user reads a feed item and chooses "Noted". The author of the change sees that this colleague noted it, and when. Nobody else sees who has noted what.

**Source**: FS-SOC-04 @ Functional Specification v1.5; design reference §1.5.

**Why this priority**: It closes the loop for authors with no chat or reaction. It depends on the feed. **Source**: FS-SOC-04 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user. Mark the answer key's items as noted, then sign in as each author and as other users, and compare what each sees with the answer key.

**Acceptance Scenarios**:

1. **Given** a feed item the user did not author, **When** they choose "Noted", **Then** the mark is recorded against them, the record and the item, with the time, and the control shows "Noted" with a tick icon and the word. **Source**: FS-SOC-04 and its acceptance @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5.
2. **Given** an item they have noted, **When** they choose "Noted" again, **Then** their mark is taken away. **Source**: **Proposal**.
3. **Given** an item the user authored, **When** they open it, **Then** they see "Noted by" with each colleague's name and the date they noted it, and "Not noted yet" when there is none. **Source**: FS-SOC-04 ("so authors can see their update was read") @ Functional Specification v1.5; Q5 (assumed - pending review).
4. **Given** an item another user authored, **When** a third user opens it, **Then** they see only whether they noted it themselves, never who else did or how many. **Source**: Q5 (assumed - pending review).
5. **Given** a mention the user sent, **When** they open it from their feed, **Then** they see, for each colleague it reached, whether and when that colleague noted it. **Source**: FS-SOC-03, FS-SOC-04 @ Functional Specification v1.5; Q5 (assumed - pending review).
6. **Given** a system entry, **When** a user marks it noted, **Then** the mark is recorded, and nobody but that user sees it. **Source**: Q5 (assumed - pending review); **Proposal**.
7. **Given** any feed item or record, **When** a user looks for a way to react, **Then** "Noted" and "Follow" are the only acknowledgements offered. A scan of the built app finds no like, reaction, emoji, comment or reply control in this feature. **Source**: FS-SOC-02, FS-SOC-04 @ Functional Specification v1.5; design reference §1.5 ("No public reactions on sensitive records"), §2; F-051 first spec FR-010 (moved to F-035).

---

### User Story 5 - See a record's own activity beside its timeline (Priority: P3)

On a person, organisation, issue or commitment page, an "Activity" tab beside the timeline lists that record's changes, newest first, for anyone who may open the record.

**Source**: design reference §1.5 ("an activity feed tab beside the timeline"), §1.2 (tabs under the header).

**Why this priority**: It shows the same items in the place the record is read, but the feed page already meets FS-SOC-01. **Source**: design reference §1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user. Open the answer key's records and compare each "Activity" tab with the answer key.

**Acceptance Scenarios**:

1. **Given** a record page the user may open, **When** they choose the "Activity" tab, **Then** it lists the record's changes of the last 30 days, newest first, as feed items (FR-004), with the "Noted" control and the rules of Story 4. **Source**: design reference §1.5; FS-SOC-01, FS-SOC-04 @ Functional Specification v1.5.
2. **Given** a change that names another record (for example a new interaction with a person), **When** the user may not open that other record, **Then** the item is not listed. **Source**: FS-SOC-01 acceptance @ Functional Specification v1.5.
3. **Given** a record with no change in the window, **When** the tab opens, **Then** it shows "No changes in the last 30 days." **Source**: FS 9.5 (empty state) @ Functional Specification v1.5; **Proposal** for the words.

---

### User Story 6 - Nothing hidden is shown, and nothing leaves the hub (Priority: P1)

The feed, mentions and noted marks never show a record the user may not open, never show a hidden field, and never carry anything outside the hub.

**Source**: FS-SOC-01, FS-SOC-05, FS-SOC-06, FS-ACC-03 to 05, BRU-12, D20 @ Functional Specification v1.5; NFR-INT-13, NFR-PRV-04, NFR-RF-01 @ Non-Functional Specification v1.5; DC-05, DC-08 @ Data Classification and Privacy Standard v2.4.0.

**Why this priority**: A feed gathers changes from many records into one place. If one hidden record or field shows there once, the feature fails its purpose. **Source**: BI-17, BI-19 @ Business intent 1.0.

**Independent Test**: **Proposal** — For each seeded user and each surface of this feature (feed page, record "Activity" tab, "Following" list, mention picker and its messages, "Noted by"), compare what the browser receives with the answer key. Run the canary sweep and the access probe on every route this feature adds. Run the "nothing leaves on its own" scenario.

**Acceptance Scenarios**:

1. **Given** a Network user, **When** they open any surface of this feature, or a Retail-facing record's feed item by a direct link, **Then** no Retail-facing record or change is listed, counted, named or opened. The link returns the same message as a record that does not exist. The canary sweep finds no canary outside its scope. **Source**: FS-SOC-01 acceptance, FS-ACC-03 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5.
2. **Given** a user not cleared for Ministerial – restricted, **When** they open any surface of this feature, **Then** no change to a restricted record is listed, counted, named or opened. **Source**: FS-SOC-01 acceptance, FS-ACC-04 @ Functional Specification v1.5.
3. **Given** a change to an interaction's notes, stakeholder views or sentiment, or to an assessment, **When** any user, column-profile holders included, opens any surface of this feature, **Then** no item names or shows that field, and a change to those fields alone makes no item. **Source**: FS-SOC-05 and its acceptance @ Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; IT-34 @ Integration Simulation Specification v1.5; Q4 (assumed - pending review).
4. **Given** a change to a summary, decisions, outcomes, description, state of play or closure note, **When** it is shown, **Then** the item names the field changed ("State of play updated") and never shows its text. **Source**: FS-SOC-05 @ Functional Specification v1.5; Q4 (assumed - pending review).
5. **Given** a draft interaction, a capture item, or anything AI-suggested and not yet confirmed, **When** any user other than the draft's owner opens any surface of this feature, **Then** it does not appear. The draft's owner does not see it in the feed either. **Source**: FS-INT-06, BRU-02, BRU-03 @ Functional Specification v1.5; **Proposal** for the owner.
6. **Given** any surface of this feature, **When** a user looks for a way to share, embed, email, post or export a feed item, a mention or a mark, **Then** none is offered, and no surface of this feature loads content from outside the hub. **Source**: FS-SOC-06 @ Functional Specification v1.5; F-051 first spec FR-013 (moved to F-035).
7. **Given** a full scenario run that follows, mentions and notes across the pack, **When** the mail, Teams, SaaS, reporting and portal mocks are read, **Then** none holds an item from this feature. **Source**: FS-SOC-06 acceptance ("No feed item, mention or mark leaves the hub (D20)") @ Functional Specification v1.5; IT-127 @ Integration Simulation Specification v1.5.
8. **Given** any follow, stop following, mention (sent or refused) or noted mark, **When** the change history is read by a compliance reviewer, **Then** it holds the action with who, when and the record, and no field value. **Source**: FS-ACC-08 @ Functional Specification v1.5; F-006 FR-015, FR-017.
9. **Given** a new confirmed interaction at Sensitive with a person at General, **When** a user cleared for both sees the item, **Then** its badge reads "Sensitive". **Given** a user cleared only for General, **Then** the item is not listed. **Source**: FS-SOC-01 acceptance, FS-SOC-05, FS-ACC-04 @ Functional Specification v1.5; FR-011 (**Proposal** for the higher level).
10. **Given** the notice that says what the hub captures and why, **When** a user reads it on first use or from the footer, **Then** it says that the hub records the records each user follows, the mentions they send and receive, and the items they mark as noted. **Source**: NFR-PRV-06 @ Non-Functional Specification v1.5; DC-11 @ Data Classification and Privacy Standard v2.4.0.

---

### User Story 7 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer. The same data seeds the records mock.

**Source**: F-035 brief; SYN-KEY-01, SYN-KEY-06, SYN-SEED-01 to 04 @ Synthetic Data Specification v1.3; SIM-DAT-04, SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand. SYN 12.2 lists no data for FS-SOC, so the pack has no follows, mentions or noted marks today. Without the pack cases, no other story can be tested. **Source**: F-035 brief; SYN 12.2 @ Synthetic Data Specification v1.3; A-01.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration and compare the two builds. Run the pack checks, and confirm every case of FR-029 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-029, each with an answer-key entry written before the item. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.
2. **Given** two builds from the same configuration, **When** they are compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3; SIM-DAT-04 @ Integration Simulation Specification v1.5.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, no barred identifier appears, every item is marked as simulated data, and the Local pack counts still reconcile within 5%. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3; SIM-DAT-01 to 03 @ Integration Simulation Specification v1.5.
4. **Given** the records mock seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then** every record-store operation this feature adds passes. The access probe finds no record outside the test user's scope on any route this feature adds. All of this runs with no tenant and no internet. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.
5. **Given** the records mock set to down, slow (10-second delay), throttled (HTTP 429) or bad data, **When** a user opens the feed, follows, mentions or marks noted, **Then** they are told in plain English that the hub is busy or the action did not complete, and what to do next. A follow, mention or mark that was not saved is not shown as saved. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5; IT-121, SIM-MCK-05 @ Integration Simulation Specification v1.5.

---

### Edge Cases

- A change names two records the user may open differently, for example a new confirmed interaction (General) with a person (Sensitive). The item is listed only if the user may open both; its badge is the higher of the two levels (**Proposal**; FR-008, FR-011).
- A followed or owned record is archived. The "archived" change is listed for users who may still open it. Later changes do not occur (FS-REG-01; FR-003).
- A record is soft deleted (F-016 FR-035). Its items leave every feed (**Proposal**).
- A user owns a record and also follows it. Each change is listed once; "Followed" and "Owned" each list it (FR-005).
- A user is both mentioned on a record and follows it. The mention and the record's changes are separate items (FR-005).
- A colleague is a leaver (F-009). They are not offered in the picker. A mention already sent stays in the author's view with its noted state; nothing new reaches the leaver (FR-016).
- The record's sensitivity rises after a mention was sent. A colleague not cleared for the new level no longer sees the mention (FR-018).
- The author of a change has left. The item still shows their name as it was (**Proposal**; F-009).
- Two changes have the same time. The one saved later is listed first (**Proposal**).
- A record name holds markup or a script tag. It is shown as characters (NFR-SEC-D08; FR-004).
- The records mock is down, slow, throttled, or returns bad data or a duplicate. The user is told plainly; nothing is shown as saved that was not (FR-025).

## Requirements

### Functional Requirements

**The activity feed (S21)**

- **FR-001**: Users MUST be able to open an activity feed that lists, newest first, the changes of the last 30 days (**Proposal** for the window) to the records they follow or own, and the mentions sent to them. The feed MUST be paged, with no item repeated or skipped. A user with no item MUST see the empty state of Story 1 sc. 5. "Activity feed" MUST be listed under "My work" in the navigation (**Proposal** for the place). (src: FS-SOC-01, FS 9.3, FS 9.4 S21, FS 9.5, FS 9.8 @ Functional Specification v1.5; BI-04 @ Business intent 1.0)
- **FR-002**: The feed MUST cover these records:
  - persons and organisations the user follows or owns (primary or secondary relationship owner, F-014 FR-012);
  - issues the user follows or owns (responsible person, FS-DM-08);
  - commitments the user owns (responsible person, FS-DM-08).

  Commitments MUST NOT be followable (FS-SOC-02 names only stakeholders, organisations and issues). Interactions, risks and positions are not feed records. A new interaction appears only as a change to a stakeholder (FR-003). (src: FS-SOC-01, FS-SOC-02, FS-DM-08 @ Functional Specification v1.5; F-014 FR-012)
- **FR-003**: Only these changes MUST make a feed item (Q4, assumed - pending review):
  - **Person or organisation**: created; a primary or secondary owner added or removed (naming the owner); a person moved to another organisation (naming it); a new confirmed interaction linked to it (naming its type and subject); details updated (naming the changed fields that are not `opinion`); archived.
  - **Issue**: created; status changed (naming the new status); responsible person changed (naming them); state of play or description updated (naming the field); linked to a stakeholder (naming it); archived.
  - **Commitment**: created; status changed (naming the new status: Open, In progress, Done, Cancelled); due date changed (naming the new date); responsible person changed (naming them); became overdue (a system entry); archived.

  A change that touches only `opinion` fields MUST NOT make an item. An item MUST be listed for a user only if the user may open every record it names (FR-008). (src: FS-SOC-01, FS-SOC-05, FS 5.2, FS-COM-01, FS-COM-03, FS-POS-01, FS-REG-01, FS-REG-06 @ Functional Specification v1.5; F-005 schemas (`x-data-class`); DC-08 @ Data Classification and Privacy Standard v2.4.0)
- **FR-004**: Each feed item MUST show:
  - who made the change: initials avatar and name, "You" for the user's own change, or "System" for a system entry (FR-028);
  - what changed, in words, using only `general` fields (Q4);
  - the record's name and kind, as a link that opens the record;
  - the record's sensitivity badge (FR-011) and the trust strip, in the same place and with the same facts as on the record page (F-051 first spec FR-020, moved to F-035);
  - a relative time whose exact date ("27 Nov 2026") and Canberra time are given on hover, on focus and to a screen reader;
  - the "Noted" control (FR-019), except on the user's own change.

  User-entered text (record names, subjects, titles) MUST be shown as text, never as markup. The feed card MUST NOT show a two-line summary of the record's own text (Q1, Q4). (src: FS-SOC-01, FS-SOC-05, FS 9.4 S21, FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-SEC-D08 @ Non-Functional Specification v1.5; F-051 first spec FR-008, FR-020 (moved to F-035))
- **FR-005**: The feed MUST offer the filters "All", "Followed", "Owned" and "Mentioned". The chosen filter MUST be stated in words. An item MUST appear once in "All" even when it is both followed and owned. Any count the feed shows MUST be worked out only over items the user may see. (src: FS 9.4 S21 @ Functional Specification v1.5; design reference §1.3; F-006 FR-029)
- **FR-006**: Each person, organisation, issue and commitment page MUST offer an "Activity" tab beside the timeline. It lists that record's changes of the last 30 days, newest first, as feed items (FR-004), under the same rules as the feed (FR-008 to FR-011). The issue page is F-022's; the tab appears there when that page exists (A-03). (src: design reference §1.2, §1.5; FS-SOC-01 @ Functional Specification v1.5)
- **FR-007**: A change a user made MUST appear in their own feed when they follow or own the record. It MUST read "You" and MUST NOT offer "Noted". (src: FS-SOC-04 @ Functional Specification v1.5; **Proposal**)

**Access**

- **FR-008**: Every surface of this feature MUST be worked out only over records the user may open at the time it is shown. This covers the feed, the "Activity" tab, the "Following" list, the mention picker's messages, "Noted by" and every filter and count. A record outside the user's scopes or clearance MUST NOT appear in any form: no item, name, count, placeholder, gap in paging or link. A link to a feed item or record the user may not open MUST be refused with the same message as one that does not exist. Every surface this feature adds MUST be added to the ring-fencing test pack and the app canary sweep. (src: FS-SOC-01 and its acceptance, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; BI-17 @ Business intent 1.0; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; DC-05 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-011, FR-027, FR-029)
- **FR-009**: Draft interactions, capture items, anything AI-suggested and not yet confirmed, and soft-deleted records MUST NOT appear on any surface of this feature, for any user, the draft's owner included (**Proposal** for the owner). (src: FS-INT-06, BRU-02, BRU-03 @ Functional Specification v1.5; F-016 FR-035)
- **FR-010**: No feed item, "Activity" tab entry, mention notice, "Noted by" line, or notification text built from them MUST name or show an `opinion` field. These are notes, stakeholder views, sentiment, relationship comment and every assessment field. This holds for every user, column-profile holders included. They MUST NOT show the text of a `sensitive` field (summary, decisions, outcomes, description, state of play, closure note); they MAY name it as updated (Q4, assumed - pending review). (src: FS-SOC-05 and its acceptance, FS-ACC-05 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; F-025 FR-008; F-005 schemas)
- **FR-011**: Every feed item and mention notice MUST carry the record's sensitivity badge: a lock icon and the level's name (General, Sensitive, Ministerial – restricted), never colour alone. Where an item names two records, the badge MUST show the higher level (**Proposal**). (src: FS-SOC-05, FS 9.3 ("A sensitivity badge shows on every restricted record"), FS 9.5 (sensitivity badge) @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5)

**Follow**

- **FR-012**: A user MUST be able to follow a person, organisation or issue they may open, and stop following it. "Follow" MUST sit in the record's action bar and on the record's feed items, and show "Following" once chosen. A follow sent more than once MUST give one follow. Following MUST add the record's changes to the user's feed and MUST grant no access. (src: FS-SOC-02 and its acceptance @ Functional Specification v1.5; design reference §1.2, §1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5)
- **FR-013**: A request to follow a record the user may not open MUST be refused with the same message as a record that does not exist, and nothing MUST be saved. A follow kept after the user loses access MUST give nothing on any surface until access returns (**Proposal** for keeping it). (src: FS-SOC-02 acceptance, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; F-006 FR-027)
- **FR-014**: A user MUST be able to see a "Following" list of the records they follow and may open, each with a link and "Stop following". (src: FS-SOC-02 ("stop following it") @ Functional Specification v1.5; **Proposal** for the list)

**Mention**

- **FR-015**: A user MUST be able to mention colleagues on a person, organisation, issue or commitment they may open (**Proposal** for the record kinds), from "Mention a colleague" on the record page and on its feed items. The picker MUST list active colleagues only, searchable by name, and MUST NOT list the user, an external person or anyone who is not a hub user. A mention MUST name 1 to 10 colleagues (**Proposal** for the limit) and the record, and MUST carry no free text (Q2, assumed - pending review). A request outside these rules MUST be refused with a message saying what is allowed. (src: FS-SOC-03, FS-SOC-06, D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; F-051 first spec FR-009 (mentions list, moved to F-035))
- **FR-016**: When a mention is sent, each colleague MUST be checked separately. A colleague who may open the record MUST get a notice. A colleague who may not MUST get nothing, and the author MUST be told, naming the colleague, that the mention cannot be sent to them, without the reason (**Proposal** for not giving it). A mention sent more than once MUST give one notice per colleague. (src: FS-SOC-03 and its acceptance @ Functional Specification v1.5; SIM-MCK-05 @ Integration Simulation Specification v1.5)
- **FR-017**: The notice MUST appear in the colleague's feed, under "Mentioned", within 5 minutes of sending. It reads "<author> mentioned you on <record name>", with the record's sensitivity badge and link. F-035 MUST NOT send a mention by Teams, mail or any other channel. The header's notifications control stays absent until its feature exists (F-051 FR-036). Delivery by Teams or mail is F-032's, under the rules of FR-010, FR-011 and FR-016 (Q3, assumed - pending review). (src: FS-SOC-03, FS-SOC-05 @ Functional Specification v1.5; NFR-PERF-08 @ Non-Functional Specification v1.5; F-051 FR-036; `features.yml` F-032)
- **FR-018**: A mention notice MUST be shown only while the colleague may open the record. If they lose access, the notice MUST disappear from every surface. (src: FS-SOC-01 acceptance, FS-SOC-03 acceptance @ Functional Specification v1.5)

**Noted**

- **FR-019**: A user MUST be able to mark as "Noted" any feed item or mention notice they did not author, on a record they may open, and take their own mark away. The mark MUST be recorded against the user, the record and the item, with the time. The control MUST show its state with an icon and a word. (src: FS-SOC-04 and its acceptance @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; **Proposal** for taking a mark away)
- **FR-020**: The author of a feed item, and the author of a mention, MUST see who noted it and when, among colleagues who may still open the record. Every other user MUST see only their own mark: no names, no count. Marks on a system entry MUST be seen only by the user who set them (Q5, assumed - pending review). (src: FS-SOC-04 ("so authors can see their update was read") @ Functional Specification v1.5)
- **FR-021**: "Noted" and "Follow" MUST be the only acknowledgements this feature offers. It MUST have no like, reaction, emoji, comment or reply control on any record (Q1). (src: FS-SOC-02, FS-SOC-04 @ Functional Specification v1.5; design reference §1.5, §2; F-051 first spec FR-010 (moved to F-035))

**Internal only, history and notice**

- **FR-022**: No surface of this feature MUST offer a way to share, embed, email, post or export a feed item, mention or mark, or load content from outside the hub. Nothing this feature does MUST reach the mail, Teams, SaaS, reporting or portal mocks, and the "nothing leaves on its own" scenario MUST include its actions. (src: FS-SOC-06 and its acceptance, BRU-12, D20 @ Functional Specification v1.5; NFR-INT-13 @ Non-Functional Specification v1.5; IT-127 @ Integration Simulation Specification v1.5; DC-14 @ Data Classification and Privacy Standard v2.4.0; BI-19 @ Business intent 1.0)
- **FR-023**: Every follow, stop following, mention (with each colleague's outcome, sent or not sent) and noted mark set or taken away MUST be in the change history with who, when, the record and the action, and no field value. (src: FS-ACC-08 @ Functional Specification v1.5; F-006 FR-015, FR-017)
- **FR-024**: The notice that tells users what the hub captures and why MUST say that the hub records which records each user follows, the mentions they send and receive, and the items they mark as noted. (src: DC-11 @ Data Classification and Privacy Standard v2.4.0; NFR-PRV-06 @ Non-Functional Specification v1.5)

**Messages, mocks and tests**

- **FR-025**: Every message this feature shows MUST say, in plain English, what happened and what to do next. When the record store is busy or unavailable, the user MUST be told so, and no follow, mention or mark MUST be shown as saved unless it was. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-026**: Follows, mentions and noted marks MUST be held in the hub's system of record (SYS-006), not in a new store. Every record-store operation this feature adds MUST meet these conditions:
  - The records mock offers it, with its copy of the access rules.
  - It has contract tests.
  - It has a test for each of the five fault modes: down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate.
  - It gives the same contract-test result in simulated and sandbox mode.

  Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it. Every route that returns records MUST also be run by the access probe. (src: FS 6.20 ("no new place where data is stored"), D12 @ Functional Specification v1.5; BI-15 @ Business intent 1.0; SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10)

**Theme and look**

- **FR-027**: Every F-035 screen MUST follow the hub theme of `design/design-system.md` section 0 (theme version 3, applied by F-052). These are the feed page, the "Activity" tab, the "Following" list, the "Follow" control, the mention picker and "Noted by". Each MUST be built from the F-050 and F-051 shared components and tokens, with no colour, size or spacing literal. The G5 pack MUST show a light screenshot of each, and dark and contrast screenshots of the feed page. (src: FS 9.3 @ Functional Specification v1.5; NFR-UX-03, NFR-UX-07 @ Non-Functional Specification v1.5; `design/design-system.md` §0)
- **FR-028**: A system entry MUST have a surface different from an entry a person wrote. It MUST say "System" in words and have no avatar, never shown by colour alone. (src: design reference §1.3; NFR-UX-04 @ Non-Functional Specification v1.5; F-051 first spec FR-011 (moved to F-035); F-016 FR-002)

**Synthetic data pack and answer key**

- **FR-029**: The pack generator MUST be extended so that the Local pack holds at least the cases below. They MUST be generated by script, never by hand.
  1. **Changes**: in the 30 days before T, at least one change of every kind in FR-003, on each record kind, in both scopes and at all three sensitivity levels. Include one change exactly 30 days before T and one 31 days before T (the boundary). Include a system entry, and changes by at least two authors on one record.
  2. **Hidden fields**: a change to an interaction's notes, stakeholder views or sentiment alone; a change to an assessment alone; a change to a state of play, a summary and a closure note.
  3. **Things that never appear**: a draft interaction linked to a followed stakeholder; a capture item for a followed stakeholder; a soft-deleted commitment.
  4. **Follows**, for the seeded users who test Story 2: a follow of a person, an organisation and an issue; a record both owned and followed; a follow of a record the user may not open (refused); a follow kept by a user who has moved scope (gives nothing); a follow then stop following; a follow sent twice.
  5. **Ownership**: a primary owner, a secondary owner and a steward only (not an owner) of a stakeholder; an issue owner and a commitment owner.
  6. **Mentions**: on each of the four record kinds; to a colleague who may open the record (sent); to one in another scope, one not cleared for its sensitivity, and a leaver (each cannot be sent); to 10 colleagues and to 11 (refused); a mention sent twice; a mention whose record's sensitivity rises after sending.
  7. **Noted**: an item noted by one colleague, by several, and by none; an item noted then un-noted; a noted system entry; a noted mention.
  8. **Access**: changes to a Ministerial – restricted record; changes to Retail-facing records, one naming an interaction whose subject carries a canary phrase (an existing canary may be reused); a change naming two records at different sensitivity levels; seeded users with and without the column profile, in each scope.
  9. **Volume**: one seeded user with more feed items than one page holds.

  Every item that earlier features' tests rely on MUST NOT be changed or removed. (src: F-035 brief; SYN 12.2 (no FS-SOC row), SYN 9.6 (canaries), SYN-GEN-03 @ Synthetic Data Specification v1.3; SIM-DAT-04 to 06 @ Integration Simulation Specification v1.5)
- **FR-030**: For each case of FR-029, and for each seeded user who tests it, the answer key MUST record the following before the item is generated:
  - the user's feed under each filter, in order, with each item's words, badge and link;
  - each record's "Activity" tab;
  - the user's "Following" list;
  - the outcome of each follow, mention and noted attempt (done, or refused with which message);
  - what each author and each other user sees of noted marks;
  - what must never appear for that user (records, fields, canaries);
  - the backend each item is seeded into (SYS-006), the expected result of each connector test that uses it, and that no item reaches the mail, Teams, SaaS, reporting or portal mocks.

  The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3; IT-127 @ Integration Simulation Specification v1.5)
- **FR-031**: The records seed built from the extended pack MUST meet these conditions:
  - It carries each item's scope, sensitivity, responsible person and who may see it. A follow, mention or mark takes the scope and sensitivity of its record (**Proposal**).
  - It records the pack version.
  - It keeps dates as offsets from T.
  - It matches the pack's items and counts.

  Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3; DC-01 @ Data Classification and Privacy Standard v2.4.0)
- **FR-032**: Every person in the new pack items MUST already be in the cast. Emails MUST use only the two simulation domains. No government, financial or health identifier MUST appear. Every item MUST be marked as simulated data. Any generator configuration the coding agent writes MUST be written under WVR-002 and recorded in the writing audit. A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decision 4; WVR-002)

### Non-Functional Requirements

- **NFR-001**: The feed page, the "Activity" tab and the "Following" list MUST load within 3 seconds for 95% of requests. **Proposal** (a measurement method; the baseline names "Load test and production monitoring"): in this feature they are measured by an automated test in the pipeline, in simulated mode, with the Local pack. The load test at 200 concurrent users is F-036. A mention notice MUST be in the colleague's feed within 5 minutes of sending (FR-017). (src: NFR-PERF-01, NFR-PERF-02, NFR-PERF-08 @ Non-Functional Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet the following:
  - WCAG 2.1 level AA;
  - text contrast of 4.5:1 or better (3:1 for large text and interface parts);
  - working by keyboard, with a visible focus indicator, the picker, filters, "Noted" and "Follow" included;
  - colour never the only signal for sensitivity, system entries or the noted state;
  - the responsive rules of FS 9.7: desktop 1200 px and over, the full shell; tablet 768 to 1199 px, navigation collapses to icons; phone under 768 px, a bottom bar and one column;
  - plain English at about a Year 8 reading level.

  (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces the ring fence or hidden fields. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; IT-34 @ Integration Simulation Specification v1.5)

### Key Entities

- **Follow**: a hub user, a person, organisation or issue they follow, and since when. It takes the record's scope and sensitivity (**Proposal**). New. **Source**: FS-SOC-02 @ Functional Specification v1.5.
- **Mention**: the author, the record, the time, and for each named colleague the outcome (sent, or not sent). It carries no free text (Q2). New. **Source**: FS-SOC-03 @ Functional Specification v1.5.
- **Noted mark**: a hub user, the feed item or mention they noted, its record, and when. New. **Source**: FS-SOC-04 ("recorded against the user and the record") @ Functional Specification v1.5.
- **Feed item**: one change of FR-003: who, when, what changed, the record or records it names, and their sensitivity. FS 6.20 says the feature adds "no new place where data is stored", so whether a feed item is kept or worked out from the change history is for the plan (A-02). **Source**: FS-SOC-01, FS 6.20 @ Functional Specification v1.5.
- **Feed answer-key entry**: the expected results of FR-030 for one case and one seeded user. Test only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: For 100% of seeded users and each filter, the feed equals the answer key in items, order and words. 0 changes older than 30 days are listed. 0 items are repeated or skipped across pages. (src: FR-001 to FR-007)
- **SC-002**: These hold:
  - 100% of follows of records the user may open succeed, and a retried follow gives exactly 1 follow.
  - 0 follows of records the user may not open succeed.
  - 0 items or "Following" entries are shown for a record the user may no longer open.
  - 0 commitments, interactions, risks or positions offer "Follow".

  (src: FR-012 to FR-014)
- **SC-003**: These hold:
  - 100% of mentions to colleagues who may open the record appear in their feed within 5 minutes.
  - 0 mentions reach a colleague who may not open the record, and 100% of those give the author the "cannot be sent" message.
  - 0 mentions carry free text.
  - 0 mentions are sent by Teams, mail or any other channel by this feature.

  (src: FR-015 to FR-018)
- **SC-004**: For 100% of the answer key's noted cases, the author's "Noted by" list and every other user's view equal the answer key. 0 users other than the author see another user's mark. 0 reaction, emoji, comment or reply controls exist in this feature. (src: FR-019 to FR-021)
- **SC-005**: These hold:
  - 0 opinion fields are named or shown, and 0 sensitive-field texts are shown, on any surface of this feature, for any seeded user.
  - 100% of feed items and mention notices carry the sensitivity badge.
  - The canary sweep finds 0 canaries outside their scope.
  - The access probe finds 0 records outside the test user's scope.
  - 0 drafts, capture items or soft-deleted records appear.

  (src: FR-008 to FR-011)
- **SC-006**: In the "nothing leaves on its own" scenario run, 0 items from this feature are found in the mail, Teams, SaaS, reporting or portal mocks, and 0 share, embed, post or export controls exist on its surfaces. (src: FR-022)
- **SC-007**: 100% of follows, stop-followings, mentions and noted marks are in the change history with who, when, record and action, and 0 field values. (src: FR-023)
- **SC-008**: In the pipeline test in simulated mode, at least 95% of the page loads named in NFR-001 complete within 3 seconds. (src: NFR-001)
- **SC-009**: 100% of the cases in FR-029 are in the pack, each with an answer-key entry. Two builds are identical. The Local pack counts reconcile within 5%. All pack safety checks pass. (src: FR-029 to FR-032)
- **SC-010**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode, and every route this feature adds is reached through the one start command. 100% of F-035 screens contain 0 colour, size or spacing literals. The G5 pack holds the screenshots of FR-027. 0 automated accessibility failures at WCAG 2.1 AA. (src: FR-026, FR-027, NFR-002)

## Assumptions

- **A-01 — What exists today (Observed)**: These parts exist and are reused:
  - the record pages, lists, tabs and action bar, from F-013 and F-014;
  - the timeline building block and its system-entry look, from F-016;
  - the access rules, the column profile and the change history, from F-006 and F-008;
  - the theme and the shared components, from F-050, F-051 and F-052. A "Follow" quick action is reserved for F-035 on the style guide (`apps/web/src/features/style-guide/sections/CommonPatternsSection.tsx`). F-050 left a profile-card quick-action registry with no action registered (`apps/web/src/shared/components/quick-actions.ts`).

  The records seed (`data/synthetic/seeds/sys-006.json`, pack 2.17.0) holds no follow, mention or noted mark. It does hold issues, commitments, interactions and relationship assignments. SYN 12.2 has no row for FS-SOC. The pack has `DS-FEED-1` and `DS-FEED-2` (two system entries) from F-050, which this feature may use. (src: files read in this session; `specs/051-design-system-families-for/review/moved-out.md`)
- **A-02 — Where the data lives**: FS 6.20 says the feature adds "no new place where data is stored and no new access path". Follows, mentions and noted marks are new data, so this spec reads that as "held in the existing system of record (SYS-006) under the same access rules" (FR-026). New tables in the record store are a schema change: they need an ADR, a G3 change request and a data classification of each new field (DC-02) at plan.
- **A-03 — Issues before F-022**: Issues exist in the record store and the seed (F-005), but the issue page is F-022's, which is not merged. Until it is, an issue is followed from its feed item, and an issue's "Activity" tab and action-bar "Follow" appear when F-022 builds the page (FR-006, FR-012).
- **A-04 — "In the design workshop"**: FS 6.20 marks its requirements "[Proposed; confirm in the design workshop]", and open item O16 asks to confirm them. The baseline manifest makes FS v1.5 the approved baseline for this build, so they are built as written. Client approval matters at G7.
- **A-05 — Column-profile holders do not see more here**: FS-SOC-05 says the feed "shall never show a hidden field". This spec applies that to every user, column-profile holders included (FR-010), so no feed surface depends on the profile.
- **A-06 — Not in this feature**: Teams and mail delivery of mentions (F-032); the weekly digest of changes (F-031, FS-DQ-05); the composer for logging interactions and notes, threaded notes, previews, captured-item labels and the conversation list (Q1; F-016, F-018 or a feature the product owner names); the Home "Recent changes" row (Q1); following commitments, interactions, risks or positions (FS-SOC-02 does not name them).

## Dependencies

| Feature | What F-035 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | CON-08, the records mock and seed; issue, commitment, interaction and assignment tables | Merged |
| F-006 Access model | Scope, sensitivity and column-profile rules; change history; ring-fencing test pack | Merged |
| F-008 Audit, labels, security monitoring | Change logging | Merged |
| F-009 Joiners, movers and leavers | Leavers and movers (no mentions to leavers; follows after a move) | Merged |
| F-010 Web app shell | Navigation ("Activity feed" under My work); privacy notice | Merged |
| F-013 Record screens framework | Record page, tabs, action bar, lists, paging; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages; relationship owners | Merged |
| F-016 Interaction history | Confirmed and draft interactions; timeline building block and system-entry look | Merged (the brief's `depends_on`) |
| F-021 Commitments | Commitment page and status | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050, F-051, F-052 Design system and theme | Tokens, primitives, trust strip, theme version 3; the feed family hand-over | Merged |
| F-022 Issues, positions and message library | The issue page (A-03) | Not merged; not a blocker |

Features that build on this one: F-022 (issue page "Follow" and "Activity" tab); F-031 (digest may read the same changes); F-032 (Teams and mail delivery of mentions); F-036 (load test; "nothing leaves on its own" across the whole run).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | FR-009: nothing AI-suggested and unconfirmed appears in the feed |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-026 (simulated in this build; sandbox is run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-032 (generator configuration; no free text in mentions, Q2) |
| 5 — Names screened against a test list only | FR-032: people come only from the cast |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting or service (FR-026) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-SOC-01 | Functional Specification v1.5 | Covered | FR-001 to FR-011; Story 1 sc. 1 to 8; Story 5; Story 6 sc. 1, 2; SC-001, SC-005 | — |
| FS-SOC-02 | Functional Specification v1.5 | Covered | FR-012 to FR-014; Story 2 sc. 1 to 7; SC-002 | Issue page itself: F-022 (A-03) |
| FS-SOC-03 | Functional Specification v1.5 | Covered | FR-015 to FR-018; Story 3 sc. 1 to 7; SC-003 | Teams and mail delivery: F-032 (Q3) |
| FS-SOC-04 | Functional Specification v1.5 | Covered | FR-019 to FR-021; Story 4 sc. 1 to 7; SC-004 | — |
| FS-SOC-05 | Functional Specification v1.5 | Covered | FR-004, FR-010, FR-011, FR-017; Story 6 sc. 3, 4; SC-005 | Notification text sent by Teams or mail: F-032, under FR-010 and FR-011 |
| FS-SOC-06 | Functional Specification v1.5 | Covered | FR-022; Story 6 sc. 6, 7; SC-006 | — |
| FS 6.20 (preamble: no new store, no new access path) | Functional Specification v1.5 | Covered | FR-008, FR-026; A-02 | — |
| FS 9.4 S21 | Functional Specification v1.5 | Covered | FR-001, FR-004, FR-005; Story 1 sc. 1, 2 | — |
| FS 9.3 (navigation; sensitivity badge), FS 9.5 (card, empty state, error, sensitivity badge), FS 9.6, FS 9.7, FS 9.8 (paged) | Functional Specification v1.5 | Covered | FR-001, FR-004, FR-011, FR-025, FR-027, NFR-002; Story 1 sc. 1, 4, 5, 8 | — |
| FS 5.2 (tables), FS-DM-08, FS-DM-09 | Functional Specification v1.5 | Covered | Terms; FR-002, FR-003; Key Entities | Tables themselves: F-005 |
| FS-COM-01, FS-COM-03, FS-POS-01, FS-REG-01, FS-REG-06 | Functional Specification v1.5 | Covered in part | FR-003 (the change kinds they name) | Commitments: F-021; issues: F-022; register: F-014 |
| FS-INT-06, BRU-02, BRU-03 | Functional Specification v1.5 | Covered | FR-009; Story 6 sc. 5 | — |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-008, FR-013, FR-016, FR-018; Story 2 sc. 4, 5; Story 6 sc. 1, 2 | Access model: F-006 |
| FS 2.2 (security roles) | Functional Specification v1.5 | Covered | Actors and access (P-02); FR-008 | Role rules: F-006 |
| FS-ACC-05 | Functional Specification v1.5 | Covered | FR-010; Story 6 sc. 3; A-05 | Mechanism: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-023; Story 6 sc. 8; SC-007 | Logging mechanism: F-006, F-008 |
| D12, D20, BRU-12 | Functional Specification v1.5 | Covered | FR-022, FR-026; Story 6 sc. 6, 7 | — |
| FS-NOT-01 to 07, FS 6.17 | Functional Specification v1.5 | Out of scope | FR-017 (mention notices stay in the hub) | F-032 |
| FS-DQ-05 | Functional Specification v1.5 | Out of scope | A-06 | Weekly digest: F-031 |
| O16 | Functional Specification v1.5 | Noted | A-04 | Client confirmation at G7 |
| BI-04, BI-15, BI-17, BI-19 | Business intent 1.0 | Covered | FR-001, FR-008, FR-022, FR-026 | — |
| Design reference §1.2 (action bar "Follow"; tabs), §1.3 (system entries; active filter in words), §1.5, §2 | Design reference, draft 30 Nov 2026 | Covered | FR-005, FR-006, FR-012, FR-021, FR-028; Stories 2, 4, 5 | — |
| F-051 first spec FR-008, FR-010, FR-011, FR-013, FR-020 (moved to F-035) | F-051 spec `e8e1218eda3d`; `moved-out.md` | Covered | FR-004, FR-021, FR-028, FR-022, FR-004 | Two-line record summary on the card not built (Q1, Q4) |
| F-051 first spec FR-009 | F-051 spec `e8e1218eda3d` | Covered in part | FR-015 (mentions list only) | Composer, notes, previews, BRU-14 reminder in the composer: not built here (Q1, A-06) |
| F-051 first spec FR-012, FR-014; its Q3, Q4 | F-051 spec `e8e1218eda3d` | Out of scope | — | Captured-item label: F-018; conversation list: F-050 as is; threaded notes and composer: not built here (Q1) |
| NFR-PERF-02, NFR-PERF-08 | Non-Functional Specification v1.5 | Covered in part | NFR-001; FR-017; Story 1 sc. 11; Story 3 sc. 4; SC-003, SC-008 | Load test and production monitoring: F-036 |
| NFR-PERF-01 | Non-Functional Specification v1.5 | Out of scope | — | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-011, FR-019, FR-025, FR-027, FR-028; Story 1 sc. 9, 10 | Independent audit: F-036 |
| NFR-PRV-04, NFR-PRV-06 | Non-Functional Specification v1.5 | Covered | FR-010, FR-024; Story 6 sc. 3, 10 | — |
| NFR-PRV-01 | Non-Functional Specification v1.5 | Out of scope | Governance flags (the reviewer may include staff activity) | Signed privacy review before pilot: F-036 |
| NFR-INT-13 | Non-Functional Specification v1.5 | Covered | FR-015, FR-022; SC-006 | — |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-008; SC-005 | Re-run at every release: F-036 |
| NFR-SEC-D07, NFR-SEC-D08 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-004 | Content security policy: F-010 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-026 | — |
| SIM 3.2 (connector inventory) | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08 as the signed-in user; CON-02, CON-04 not used) | Mention delivery by Teams or mail: F-032 |
| SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-012, FR-016, FR-026; Story 7 sc. 4, 5 | — |
| SIM-DAT-01 to 06, SIM-DAT-10 | Integration Simulation Specification v1.5 | Covered | FR-029, FR-031, FR-032; Story 7 | — |
| IT-30, IT-34, IT-109, IT-115, IT-121, IT-127 | Integration Simulation Specification v1.5 | Covered | FR-008, FR-010, FR-022, FR-025, FR-026; SC-005, SC-006, SC-010 | Sandbox runs (the evidence for IT-34): a person |
| SYN 12.2, SYN 9.1, SYN 9.6 | Synthetic Data Specification v1.3 | Covered | FR-029, FR-031 | — |
| SYN-PRN-07; SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-030, FR-031 | — |
| SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-031, FR-032 | — |
| SYN-SAF-01, 06, 09; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-032 | Client clearance of names: F-036 (decision 5) |
| DC-01, DC-05, DC-08, DC-11, DC-14 | Data Classification and Privacy Standard v2.4.0 | Covered | FR-008, FR-010, FR-022, FR-024, FR-031 | — |
| DC-02, DC-10 | Data Classification and Privacy Standard v2.4.0 | Deferred to plan | A-02 (classify each new field; add the new tables to the NFR-PRV-05 procedure) | Plan (G3) |
| Constitution P10 | Constitution 1.6.0 | Covered | FR-026 | — |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Engager, relationship owner, S&E lead, data steward, approver, executive (any role that may open records) | Open the feed and "Activity" tabs; follow, mention and mark noted on records they may open. None of these changes the record, so no update right is needed (**Proposal**). **Source**: FS 2.2, FS-SOC-01 to 04 | Their scopes and clearance; no column profile needed (A-05) |
| Mentioned colleague | Receives a mention only on a record they may open. **Source**: FS-SOC-03 | Their own scopes and clearance |
| Hub administrator | None: no business records by default, so no feed. **Source**: FS 2.2; F-006 FR-006 | Configuration only |
| Compliance reviewer | Reads the change history of follows, mentions and marks (FR-023). **Source**: FS 2.2, FS-ACC-08 | Audit only |
| UST support administrator | None. **Source**: FS 2.2 | None |
| Synthetic-data maintainer and tests | Rebuild the pack, the seeds and the answer key, and play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Follow (user, record, since) | general-personal (**Proposal**; DC-02 classification at plan) | New | Yes: what a hub user follows |
| Mention (author, colleagues, record, time, outcome) | general-personal (**Proposal**; DC-02 at plan) | New | Yes: hub users |
| Noted mark (user, item, record, time) | general-personal (**Proposal**; DC-02 at plan) | New | Yes: what a hub user has read |
| Feed item (who, when, change kind, record names, `general` field values) | general and general-personal only; never `opinion`, never `sensitive` text (FR-010) | New on screen | Yes: authors and stakeholders named |
| Feed answer-key entries | general; test only | New | They reference invented people |

The feature records what staff follow, mention and read. It does not score, rank or record opinion about anyone, and it keeps every opinion field off its surfaces (DC-08). Each follow, mention and mark takes its record's scope and sensitivity (DC-01). The privacy notice is updated (DC-11, FR-024). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Follows, mentions and noted marks (create, read, remove); changes to stakeholders, issues and commitments; relationship assignments and responsible persons | general, general-personal | Catalogue release F; simulated only in this build |
| SYS-003 Microsoft Teams | CON-04 | Not used by this feature | Mention delivery by Teams: F-032 (Q3) | general | MVP; F-032 |
| SYS-002 Outlook mail | CON-02 | Not used by this feature | Mention delivery by mail: F-032 (Q3) | general | MVP; F-032 |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-006 acts as the signed-in user, "so row and column security apply"); SIM 3.2 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-08 | Page load within 3 s for 95%; a mention in the colleague's feed within 5 minutes (NFR-001) |
| NFR-PERF-01 | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Accessible, plain-English screens; badge, system entry and noted state not by colour alone; theme from tokens |
| NFR-PRV-04, NFR-PRV-06 | Opinion fields never in the feed; the privacy notice names what is recorded |
| NFR-INT-13 | Nothing leaves on its own; mentions to hub users only |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-SEC-D07, NFR-SEC-D08 | Synthetic test data; user text shown as text |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The feed page, the "Activity" tab, the "Following" list, the mention picker's messages, mention notices and "Noted by". A ring-fencing and residency assessment (D14) is needed before G3, and each surface is added to the ring-fencing test pack and canary sweep (FR-008) |
| Scores, ranks, profiles or records opinion about a person | No | Nothing is scored, ranked or recorded as opinion, and opinion fields are kept off every surface (FR-010). The feature does record what staff follow, mention and read (general-personal). The privacy notice is updated (FR-024). The privacy reviewer may include it in the NFR-PRV-01 review |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 only. The CON-08 connector specification and the records mock specification (D11) are updated for each operation this feature adds |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Mentions go to hub users only, inside the hub (FR-015, FR-017, FR-022) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock, and nothing AI-suggested and unconfirmed appears in the feed (FR-009). The coding agent writes the generator and its configuration (FR-032, WVR-002). Assessment: an E09 check before G3 that agent-written pack content is logged in the writing audit |
| Adds a licence, service or usage charge | No | No new licence or service; the data is in the record store (FR-026). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Possible rows: REG-001 (ring fence on new surfaces), REG-002 (no new service or region), REG-003 (privacy by design: staff activity recorded; opinion kept off the feed). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts are reused; the pack has no follows, mentions or marks | Tech lead | G3 |
| A-02 | Assumption | New data is held in the record store; new tables need an ADR, a G3 change request and DC-02 classification | Architect | G3 |
| A-03 | Assumption | Issues are followed from their feed items until F-022 builds the issue page | Product owner | G2 |
| A-04 | Assumption | FS 6.20 is built as written; O16 is confirmed with the client by G7 | Product owner | G7 |
| A-05 | Assumption | No feed surface shows hidden fields, even to column-profile holders | Compliance owner | G2 |
| A-06 | Assumption | Teams and mail delivery, digest, composer, Home row and following other record kinds are not in this feature | Product owner | G2 |
| P-01 | Proposal | A 30-day feed window; a limit of 10 colleagues per mention; the empty-state words; "Activity feed" under My work | Product owner | G2 |
| P-02 | Proposal | Any role that may open a record may follow, mention and mark noted on it; no update right is needed | Product owner | G2 |
| P-03 | Proposal | A follow is kept, but gives nothing, while the user has lost access; the "cannot be sent" message gives no reason | Compliance owner | G2 |
| P-04 | Proposal | Roadmap owner: update F-035's `features.yml` brief to name the feed family parts it takes (as `moved-out.md` asks), and name the feature for the composer and threaded notes (Q1) | Product owner | G2 |
| Q1 to Q5 | Assumed - pending review | See Clarifications and `clarifications-pending.md` | Product owner (Q4, Q5 with the compliance owner) | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Activity feed, feed item, follow, mention, noted mark, system entry, colleague | **Proposed for the glossary**; owner: glossary owner. They are not in the approved glossary, which holds placeholders only. This spec defines them in its Terms paragraph, from FS-SOC-01 to 06 |
| Stakeholder, relationship owner | Defined in the F-014 and F-025 specs |
| Hub user, seeded user | Defined in the F-004 and F-006 specs |
| Role, scope, sensitivity, column profile | Defined in FS 2.2, FS-ACC-03 to 05; F-006 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-035 brief, 2026-12-10 | Not a file |
| `AGENTS.md` | Repository instructions | `477b983e4ed1` |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `14193be7f1d5` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog draft (F-022, F-031, F-032, F-035 entries) | `3b3e0837f49a` |
| `specs/051-design-system-families-for/review/moved-out.md` | Feed family hand-over to F-035 | `7e50e984910d` |
| `specs/051-design-system-families-for/spec.md` (first spec, commit `e90b42d`) | G2-approved first spec (FR-008 to FR-014, FR-020) | `e8e1218eda3d` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged; FR-036, FR-055) | `bc2126e91d5f` |
| `specs/006-access-model/spec.md` | F-006 spec (merged; FR-006, FR-010, FR-011, FR-015, FR-017, FR-027, FR-029) | `96fd3dc3aafd` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged; FR-012) | `80f19385b670` |
| `specs/016-interaction-history/spec.md` | F-016 spec (merged; FR-002, FR-035) | `5e899892bce6` |
| `specs/021-commitments-and-obligations/spec.md` | F-021 spec (merged) | `d393e45d836a` |
| `specs/025-priority-relationship-status-and/spec.md` | F-025 spec (merged; FR-008) | `917e7f28ce77` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-005 (data classes; read in this session) | `830c9ac21d4e` |
| `packages/canonical-model/schemas/issue.schema.json` | F-005 (data classes; read in this session) | `080d718bfa28` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 (data classes; read in this session) | `e3f2735fb4e0` |
| `apps/web/src/features/style-guide/sections/CommonPatternsSection.tsx` | F-050 ("Follow" reserved for F-035; read in this session) | `e6a6cb72c42a` |
| `design/design-system.md` | Version 3 (8 Dec 2026) | `1dc9985ed4ab` |
| `data/synthetic/seeds/sys-006.json` | Records seed, pack 2.17.0 (read in this session) | `6d7809bb862c` |
| `apps/web/src/shared/components/quick-actions.ts` | F-050 (read in this session) | `6585a5760e82` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
