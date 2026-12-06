# Feature Specification: Design system families for work items and the feed

**Feature Branch**: `sdd/F-051`

**Created**: 2026-12-07

**Status**: Draft, revised after spec feedback 1 (product owner decisions of 7 Dec 2026 added as Story 0). F-050 has merged (`a227fd7`), so the plan may start once G2 is approved (`features.yml`, F-051 `depends_on: [F-050]`).

**Input**: User description: "Feature F-051 - Design system families for work items and the feed. [...] The second half of F-050's approved spec, split out to keep each feature within the 40-task cap (coordinator decision under DLG-001, 6 Dec 2026). It builds, on F-050's tokens, primitives and trust strip, the parts that later screens adopt: US4, the 'work record' family [...]; US5, the 'light social feed' family [...]; US6, the keyboard shell: the Ctrl-K command bar for search and quick create; US7, adoption by composition [...]. Source: specs/050-design-system-and-modern/spec.md (approved G2) and specs/050-design-system-and-modern/review/moved-to-F-051.md (the moved tasks). The proof is as in F-050 [...]. Out of scope: Anything F-050 delivers; business behaviour of the screens that adopt the families." The full brief is the F-051 entry in `features.yml`.

## How this spec relates to F-050

F-050's spec was approved at G2 (`governance/approvals/050-design-system-and-modern/G2.yaml`, spec SHA-256 `ea5835680ebf…`) with Stories 4 to 7 in it. F-050's tasks stopped at the 40-task cap and those stories moved here (`specs/050-design-system-and-modern/review/moved-to-F-051.md`). This spec restates those approved requirements in F-051's own numbering, without changing what they ask, and adds only: what the analysis left open (C4, C5), the BRU-14 reminder the coordinator moved here (7 Dec 2026), the pack cases the moved tests need, and Story 0, the product owner's decisions of 7 Dec 2026 (the shell and Home look modern), which is built first. Each requirement names the F-050 id it carries as "(was F-050 FR-0nn)". Every F-050 requirement not listed in the table below stays F-050's and is delivered.

| F-051 id | Carries F-050 id | Story |
|---|---|---|
| FR-032 to FR-045 | New: product owner decisions of 7 Dec 2026 (`review/spec-feedback-1.md`); extends FR-016 | Story 0 (new, built first) |
| FR-001 to FR-007 | FR-029 to FR-035 | Story 1 (was F-050 US4) |
| FR-008 to FR-014 | FR-036 to FR-041; FR-061 (adopted, not rebuilt) | Story 2 (was F-050 US5) |
| FR-015 to FR-019 | FR-020, FR-021; the slim header and navigation groups of FR-019; the board, matrix and Ask pane parts of FR-049; the drawer, feed and Ask pane parts of FR-007 | Story 3 (was F-050 US6) |
| FR-020 | FR-017 for the feed item and quick-view drawer surfaces | Stories 1, 2 |
| FR-021 to FR-023 | FR-043 and FR-045 for F-051's families; FR-044 | Story 4 (was F-050 US7) |
| FR-024 to FR-028 | FR-006, FR-046, FR-047, FR-048 for F-051's parts; threat tests T-11, T-12 | Story 5 |
| FR-029 to FR-031 | FR-050 to FR-052 for F-051's cases | Story 6 |
| SC-001, SC-002 | SC-010, SC-011 | — |
| SC-012 to SC-015 | New (Story 0) | — |

## Clarifications

### Session 2026-12-07 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each carries a default that is the most restrictive, cheapest to reverse and closest to the baseline (`prompts/clarify-headless.md` step 3). None is a person's decision yet.

- Q1: Which four highlight facts does a position show (F-050 analysis C4: design reference §5 sets none)? → A: Status, Owner, Issue it belongs to, Next review date, all fields of a position in FS 5.2 and all shown on the S10 position card (assumed - pending review). Applied in FR-001.
- Q2: May the word "rating" appear, given that no screen may show a rating of a person or relationship (F-050 analysis C5)? → A: yes, only as a risk's rating (worked out from likelihood and consequence, FS-RSK-01) in a risk's header fact, the risk matrix and the risk table; never beside a person, organisation or relationship (assumed - pending review). Applied in FR-005, FR-027.
- Q3: How deep do threaded notes go? → A: one level: notes sit under an entry, oldest first, and a note cannot be answered by a note of its own (assumed - pending review). Applied in FR-009.
- Q4: Where does the BRU-14 reminder show? → A: in the composer, in words, every time it is open for "Log an interaction" or "Add a note"; the words are "Keep what you write about people professional and factual." The sentiment form of F-025 is that feature's (assumed - pending review). Applied in FR-009.
- Q5: What does a board column show when it holds more cards than fit? → A: the first page of cards, as F-013 pages lists, then a link "Show all <n> in the table" that opens the table view filtered to that column; the board never loads an unbounded set (assumed - pending review). Applied in FR-004.

### Product owner decisions, 7 Dec 2026 (spec feedback 1)

**Source: product owner decision, 7 Dec 2026**, recorded by the coordinator in `.sdd/coordinator/owner-decisions-2026-12-07.md`. That file is not in this checkout, so its content is as carried in `review/spec-feedback-1.md`. Q1 to Q5 are unchanged and still assumed - pending review. The owner's decisions are decisions, not assumed defaults:

- Owner P-01: buttons, tab labels and menu items in sentence case (FR-032).
- Owner P-02: a refined system font stack and type scale as tokens (FR-033).
- Shell refresh (FR-034 to FR-038) and a "My work" Home (FR-039 to FR-042).
- Changing how existing screens look is the purpose of Story 0; behaviour, data, access rules and DOM text stay (FR-043).
- Proof by before/after screenshots against F-050's evidence (FR-044, SC-012); Story 0 is built first (FR-045).
- Not added, by coordinator decision (most restrictive): record keyword search across records (NFR-DAT-10, keyword half). See Out of scope.

Two gaps the owner's Home decision leaves are added as defaults, marked `(assumed - pending review)` and listed in `clarifications-pending.md`: Q6 greeting hours and first name (A) applied in FR-039 and A-07; Q7 hero button (A) applied in A-09 and P-04.

The proposal that was numbered "P-01" (a board or matrix under 768 CSS pixels) is renamed **P-03** to avoid a clash with owner P-01.

## User Scenarios & Testing

Terms are as F-050 defines them (F-050 spec, "Terms"): **common theme**, **family**, **token**, **primitive**, **trust strip**, **themed screen**, and a record a user **may open**. In addition: a **Home card** is a card a feature registers through the F-013 framework to appear in one row of the Home page; the **brand setting** is the setting F-050 proved with a second brand; a **tile** is one of the four large links on Home; a **work item** is a commitment, issue, position or risk; a **table twin** is the table that shows the same records, in the same order, as a board or matrix; the **style guide** is F-050's living style guide page (F-050 FR-045); the **reference date** is the pack's reference date (`2026-12-01`, `data/synthetic/config/design-system-plan.json`). (src: F-050 spec "Terms" @ G2-approved `ea5835680ebf`; FS 5.2 @ Functional Specification v1.5)

### User Story 0 - The shell and Home look modern (Priority: P1)

**Source: product owner decision, 7 Dec 2026.** F-050 merged and the product owner opened the app: the shell and Home look the same as before F-050 (compare `specs/050-design-system-and-modern/evidence/before/shell-home.light.png` with `evidence/after/shell-home.light.png`). A signed-in user should see a slim header with a product mark and the app name, a user menu behind an initials avatar, a search entry that opens the command bar, grouped navigation, buttons in sentence case, a refined type scale, a designed sign-in page, and a "My work" Home with a greeting, tiles and three card rows. Behaviour, data, access rules and DOM text do not change: only how things look, and what the empty Home says.

**Source**: product owner decision, 7 Dec 2026 (`review/spec-feedback-1.md`); FS §9.3 (header row), FS §9.4 S1, FS §9.6 @ Functional Specification v1.5; design reference §1.1; F-010 FR-009, FR-021, FR-029; F-013 FR-021; F-050 FR-012 and its brand setting.

**Why this priority**: The product owner could not see F-050's work. Story 0 is built first (FR-045); the build stops after it for a coordinator screenshot review.

**Independent Test**: Run simulated mode as each seeded user of the answer key. Take screenshots of shell-home, shell-sign-in, register-stakeholder-list and register-person-page in light, dark and contrast. Compare each with its pair in `specs/050-design-system-and-modern/evidence/before/` and `evidence/after/`. Compare the header, tiles and greeting with the answer key (FR-030).

**Acceptance Scenarios**:

1. **Given** any page of the shell, **When** a button, tab label or menu item is shown, **Then** its words are shown as written, not in upper case (computed text transform is none for the primary button, the secondary button and the tab label), the DOM text is unchanged, and the SIMULATED DATA tag keeps its current form. **Source**: FR-032.
2. **Given** the shell, **When** headings, body text, labels and numbers are shown, **Then** each uses its own named type token, the font family is the system stack those tokens name, and the browser requests no font file and no font service. **Source**: FR-033.
3. **Given** a signed-in user, **When** any page is shown, **Then** a slim header shows, at the left, a product mark and the app name; the mark is built from tokens and shows no organisation's or product's logo, name or colours. **Given** the brand setting is switched to the second brand, **Then** the mark and name change with no code change. **Source**: FR-034, FR-027.
4. **Given** a signed-in user, **When** they open the user menu from the initials avatar, **Then** it holds the user's name, sign out and any theme or density choice the shell already offers, and no other action; the avatar shows initials and no photo; the large name button is gone. **Source**: FR-035.
5. **Given** the header search entry, **When** the user chooses it by pointer or keyboard, **Then** the command bar of FR-015 opens with what it holds today, and no record search. **Source**: FR-036.
6. **Given** the Ask feature is switched off, **When** the header is shown, **Then** no Ask button is shown; **Given** it is switched on (F-010 FR-009), **Then** it is shown. The same holds for the capture inbox count. No notifications control is shown, not even a disabled one, until a notifications feature exists. **Source**: FR-036.
7. **Given** a signed-out visitor, **When** the sign-in page is shown, **Then** it is a centred card holding the product mark, the app name, one sentence on what the hub is for and the existing sign-in button; the sign-in flow and every error message are as before. **Source**: FR-037.
8. **Given** the left navigation, **When** a group is collapsed or expanded by pointer or keyboard, **Then** its state is announced; the current item is marked by more than colour. **Source**: FR-016, FR-038.
9. **Given** a signed-in user at 09:00, 14:00 and 19:00 Canberra time, **When** Home is shown, **Then** the greeting reads "Good morning, <first name>", "Good afternoon, <first name>" and "Good evening, <first name>" (boundaries: A-07). **Source**: FR-039.
10. **Given** the features that supply the counts (A-06) are not merged, **When** Home is shown, **Then** no summary line of counts is shown. **Given** they are merged, **Then** the line shows their counts. **Source**: FR-039.
11. **Given** each seeded user, **When** Home is shown, **Then** each of the four tiles (Log an interaction, Prepare a briefing, Check commitments, Find a stakeholder) is shown only where the page or action behind it exists for that user's role, and is otherwise absent, never disabled. "Find a stakeholder" is shown for each user who may open the register. The tiles shown equal the answer key. **Source**: FR-040.
12. **Given** no feature has registered a Home card, **When** Home is shown, **Then** the rows "To confirm", "Due soon" and "Needs attention" each show a designed empty state that says in words what will appear there, with no count, no invented record and no link to a page that does not exist. **Given** a test feature registers a Home card through the framework, **Then** it appears in its row for a user who may open the record and not for one who may not. **Source**: FR-041.
13. **Given** Home is shown, **When** the user reaches its foot, **Then** a help strip is shown, and the text "There is nothing on your Home page yet" appears nowhere in the app. **Source**: FR-042.
14. **Given** F-010 tests that asserted the old placeholder text, **When** they run after this change, **Then** they assert the new Home, their access assertions are unchanged, and each changed test is listed for the code owners as a mechanical change. **Source**: FR-042.
15. **Given** shell-home, shell-sign-in, register-stakeholder-list and register-person-page in light, dark and contrast, **When** each after-screenshot is compared with its pair in `specs/050-design-system-and-modern/evidence/before/` and `evidence/after/`, **Then** each shows a visible change, the G5 pack lists the visible changes for each screen, and a screen with no visible change fails. **Source**: FR-044.
16. **Given** every earlier behaviour test of the shell, register and framework, **When** they run, **Then** they pass with no change to what they assert about behaviour, data, access rules or DOM text. **Source**: FR-043.
17. **Given** the plan and the tasks for this feature, **When** they are read, **Then** every Story 0 task is in the first phase, ahead of every foundation or proof task for Stories 1 to 6; the build stops after that phase; and if the plan estimates more than 40 tasks, `review/moved-out.md` records that the board view and the risk matrix with their pack cases moved to F-021 and F-023, with Story 0 whole. **Source**: FR-045.

---

### User Story 1 - Work items show status, ownership and what happens next (Priority: P1)

*(was F-050 Story 4)* When commitments, issues, positions and risks are built (F-021 to F-023, F-026), they open in a work-record page with a clear header, one obvious next action, related lists with counts, and board or matrix views with a table twin. The patterns are ready now, shown on the style guide, so those features compose them instead of inventing their own.

**Source**: FS §9.4 S8 to S12, FS-COM-03, FS-COM-05, FS-RSK-01, FS-POS-07 @ Functional Specification v1.5; design reference §1.2, §5 decisions 1 and 2 and header facts; F-050 Story 4; F-051 brief (US4).

**Why this priority**: Five screens of the MVP (S8 to S12) wait on this family. Without it each of F-021, F-022, F-023 and F-026 would design its own header, board and pinned order.

**Independent Test**: Open the style guide in simulated mode as each seeded user of the answer key and exercise each work-record pattern with the pack's commitments, issues, positions and risks; compare header facts, related-list counts, pinning, board columns, matrix cells, table twins and the drawer with the answer key (FR-030).

**Acceptance Scenarios**:

1. **Given** a commitment, issue, position or risk header, **When** it is shown, **Then** it holds at most four highlight facts, exactly those FR-001 sets for that record type in that order, exactly one primary action and a status pill; no stage bar is shown. **Source**: FR-001.
2. **Given** a highlight fact the user may not see (for example the stakeholder a commitment was made to, where the user may not open that person), **When** the header is shown, **Then** the fact shows as "Hidden" with a lock icon, never as empty. **Source**: FR-001; FS-ACC-05.
3. **Given** a related list holding records some of which the seeded user may not open, **When** it is shown, **Then** its heading states the number of records the user may open, and no other number. **Source**: FR-002.
4. **Given** a related table, **When** a user who may edit a row and a user who may not each open it, **Then** inline edit is offered to the first only, and every column the table offers can be sorted. **Source**: FR-002; FS-ACC-02.
5. **Given** a work-record list in this build, **When** it is shown, **Then** no saved-views menu is shown; the style guide shows the menu's look with the note "Filled by F-027". **Source**: FR-003.
6. **Given** the commitments board, **When** it is shown, **Then** it has the columns Open, In progress, Overdue and Done; each card shows its title, the owner's initials avatar and name, its due date and its status pill; and "Show as table" shows the same commitments in the same order as a table. **Source**: FR-004; FS-COM-05.
7. **Given** a user who may edit a commitment, **When** they move its card to another column by pointer or by the keyboard "Move to…" menu, **Then** both ways are offered; **Given** a user who may not edit it, **Then** neither is offered. On the style guide the line "On this page a move changes nothing in the hub." is shown, and nothing is saved; **Given** a move asked for by a user who may not edit the record, made without the control, **Then** the backend refuses it. **Source**: FR-004, FR-028; FS-COM-05.
8. **Given** a board column holding more cards than one page, **When** it is shown, **Then** it shows the first page and a link "Show all <n> in the table" that opens the table twin filtered to that column. **Source**: FR-004 (Q5, assumed - pending review).
9. **Given** the risk matrix, **When** it is shown, **Then** it is a five by five grid of likelihood (1 to 5) against consequence (1 to 5); each cell states its count in words ("2 risks", "No risks") and lists its risks; each cell's shade comes from the sequential chart palette and its rating is also stated in words; and a table twin holds the same risks. **Source**: FR-005; FS-RSK-01.
10. **Given** a related record in a list, **When** the user opens its quick view, **Then** a drawer shows its header, trust strip and key facts, and a link to open the full record, without leaving the page; focus moves into the drawer, Escape closes it, and focus returns to the item that opened it. **Source**: FR-006.
11. **Given** a list of work items with some overdue, some due in 0 to 7 days and the rest later, **When** it is shown in any sort, **Then** overdue items come first under the heading "Overdue", then the due-soon items under "Due soon", then the rest in the chosen sort; an item due in exactly 7 days is "Due soon" and one due in 8 days is not; overdue items show the overdue colour with an icon and the word "Overdue" in every view. **Source**: FR-007; FS-COM-03.

---

### User Story 2 - Interactions read like a calm team feed (Priority: P1)

*(was F-050 Story 5)* When interaction history, capture and the activity feed are built (F-016, F-018, F-035), interactions and correspondence appear as feed cards: who, when, a short summary that expands in place, and the people present with the role each held. The patterns are ready now, toned down for government work: no public reactions, no emoji, nothing hidden shown, and AI captures labelled until a person confirms them.

**Source**: FS §9.4 S2, S6, S7, S21, FS-SOC-01 to FS-SOC-06, D2, BRU-02, BRU-12, BRU-14 @ Functional Specification v1.5; NFR-PRV-04, NFR-SEC-D08 @ Non-Functional Specification v1.5; design reference §1.3, §1.5, §2; FE-19 to FE-22 @ frontend standard 2.7.0; F-050 Story 5; F-051 brief (US5).

**Why this priority**: Three MVP screens (S6, S7, S21) and the capture inbox (S2) wait on this family, and it is where opinion about named people could leak if each feature built its own card.

**Independent Test**: Open the style guide in simulated mode as each seeded user of the answer key and exercise each feed pattern with the pack's interactions, captured items, notes and conversations; compare with the answer key (FR-030); scan the built app for reaction controls.

**Acceptance Scenarios**:

1. **Given** a feed card, **When** it is shown, **Then** it shows the writer's initials avatar and name, the type icon with a word, a relative time ("3 days ago"), a two-line summary, people chips each naming the role the person held in that interaction (two people with different roles show different chips), the trust strip, and a status pill where the entry has one. **Source**: FR-008; D2.
2. **Given** a relative time, **When** the user hovers over it, focuses it or reads it with a screen reader, **Then** the exact date ("27 Nov 2026") and Canberra time are given. **Source**: FR-008; FS §9.6.
3. **Given** a summary longer than two lines, **When** the user chooses "Show more" by pointer or keyboard, **Then** the card expands in place, its expanded state is announced, and "Show less" returns it. **Source**: FR-008.
4. **Given** the composer is switched on and the user's role allows it, **When** the user starts "Log an interaction" or "Add a note", types "@" and part of a name, adds an attachment or a saved email, **Then** a mentions list, an attachment preview (file name, type and size) and an email preview (sender, subject, date) are shown, the reminder "Keep what you write about people professional and factual." is shown, and user text holding markup (for example `<b>x</b>`) is shown as those characters, never as formatting. **Source**: FR-009 (Q4, assumed - pending review); NFR-SEC-D08.
5. **Given** the composer's feature is not switched on, or the user's role does not allow it, **When** the timeline or feed is shown, **Then** no composer is shown. **Source**: FR-009.
6. **Given** a mention of a colleague who may not open the record, **When** the owning feature reports it, **Then** the composer tells the author in words that the mention cannot be sent. **Source**: FR-009; FS-SOC-03.
7. **Given** an entry with notes, **When** it is shown, **Then** its notes sit under it, oldest first, with their count, and no note offers a reply of its own. **Source**: FR-009 (Q3, assumed - pending review).
8. **Given** any feed card or record, **When** a user looks for a way to react, **Then** the only acknowledgements offered are "Noted" and "Follow"; a scan of the built app finds no like, reaction or emoji control. **Source**: FR-010; FS-SOC-02, FS-SOC-04.
9. **Given** an entry with a sentiment the user may see and one with a sentiment the user may not see, **When** each is shown, **Then** the first shows an icon and a word from the scale Positive, Neutral, Negative, never an emoji or colour alone, and the second shows "Hidden". **Source**: FR-010; FS 5.4.
10. **Given** an entry the system wrote (record created, owner changed) and one a person wrote, **When** both are shown, **Then** the system entry has a distinct surface, says "System" in words and has no avatar, and the person's entry shows the person's avatar and name. **Source**: FR-011.
11. **Given** a captured email or calendar item not yet confirmed, **When** it is shown, **Then** it carries its source icon with the word "Email" or "Calendar" and the AI label; after a person confirms it, the AI label is gone. **Source**: FR-012; BRU-02.
12. **Given** an interaction whose sentiment, stakeholder views or notes the user may not see, **When** its feed card, its preview and any notification text built from it are shown, **Then** none shows a hidden field or an opinion about a named person, each carries the record's sensitivity badge, and none offers a way to share outside the hub. **Source**: FR-013; FS-SOC-05, FS-SOC-06.
13. **Given** a developer composing a conversation list in the feed family, **When** they look for the component, **Then** the family offers F-050's conversation list itself, and no second version exists. **Source**: FR-014.
14. **Given** one record shown as a record page, a card, a feed card, a quick-view drawer and a preview card, **When** each is shown to the same seeded user, **Then** the trust strip sits in the same place in each and shows the same facts in the same order, equal to the answer key. **Source**: FR-020.

---

### User Story 3 - The shell is quick to drive by keyboard (Priority: P2)

*(was F-050 Story 6)* A user presses Ctrl-K, types two letters and jumps to a page, a record action or a create form. The header is slim, the navigation is grouped and each group collapses. The Ask pane frame is ready to slide in from the right without hiding the page when its feature switches it on.

**Source**: FS §9.3, §9.7 @ Functional Specification v1.5; NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; design reference §1.1; F-010 FR-009, FR-021, FR-029; F-013 FR-021, FR-044; F-050 Story 6; F-051 brief (US6).

**Why this priority**: The shell is merged and usable; this story joins the existing command, quick-create and record actions in one place and finishes the shell's look.

**Independent Test**: For each seeded user of the shell answer key, open the command bar on a page and on a record and compare its groups and entries with the answer key (FR-030); collapse and expand each navigation group by pointer and keyboard; open the Ask pane frame with its switch on in a test build at 1200 and 1000 CSS pixels.

**Acceptance Scenarios**:

1. **Given** any page, including with focus inside a text field, **When** the user presses Ctrl-K (Cmd-K on a Mac), **Then** the command bar "Search and create" opens with focus in its box and is announced to a screen reader as a dialog; it lists, in the groups "Pages", "This record" and "Create", only the pages the user's roles allow, the record actions the backend allows on the current record and the quick-create actions a merged feature registered and the role allows; for each seeded user the entries equal the answer key, with no extra entry. **Source**: FR-015.
2. **Given** an entry in the command bar, **When** the user chooses it with Enter, **Then** the same action runs as its button runs, and the backend decides again whether the user may do it. **Source**: FR-015, FR-028.
3. **Given** the command bar was opened from a text field, **When** the user presses Escape, **Then** it closes and focus returns to that field with its text unchanged. **Source**: FR-015.
4. **Given** a navigation group, **When** the user collapses or expands it by pointer or keyboard, **Then** its state is announced to a screen reader, and the current item stays marked by more than colour. **Source**: FR-016.
5. **Given** the Ask pane frame is switched on by its feature, **When** it opens at 1200 CSS pixels or wider, **Then** it slides in from the right beside the page with the page still in view; from 768 to 1199 it overlays the page; focus moves into it on opening and back on closing; **Given** it is not switched on, **Then** it is absent. **Source**: FR-017, FR-018.
6. **Given** the user's device asks for reduced motion, **When** the Ask pane frame, a quick-view drawer or a feed card's "Show more" opens, **Then** it appears at once with no sliding or moving. **Source**: FR-019.
7. **Given** the style guide address, **When** the command bar or navigation is shown, **Then** neither lists the style guide. **Source**: FR-015; F-050 FR-045.
8. **Given** a width under 768 CSS pixels, **When** a board or a risk matrix is shown, **Then** it opens in its table twin, and the board or matrix can still be chosen. **Source**: FR-018 (P-03).

---

### User Story 4 - Later features adopt the families by composition (Priority: P2)

*(was F-050 Story 7, the parts not delivered by F-050)* A developer starting F-016 or F-021 opens the style guide and the adoption guide, picks the family for their screen and composes its components. They write no colours, sizes or spacing of their own.

**Source**: FS §9.4 S1 to S21 @ Functional Specification v1.5; FE-26 @ frontend standard 2.7.0; NFR-UX-07 @ Non-Functional Specification v1.5; F-050 Story 7; F-051 brief (US7).

**Why this priority**: The value of the families is that F-016, F-018, F-021 to F-023, F-026, F-028 and F-035 look the same with no theme pass each.

**Independent Test**: Open the style guide in light, dark and contrast and in both densities and check that every pattern of Stories 1 to 3 is present with pack data only; check the adoption guide against FR-022; run the token-use check over the families.

**Acceptance Scenarios**:

1. **Given** the style guide in simulated mode, **When** it opens, **Then** it shows the sections "Work record", "Light social feed" and "Shell" with every pattern of Stories 1 to 3, each in light, dark and contrast and in both densities, with its empty state and the note naming the feature that fills it. **Source**: FR-023.
2. **Given** those sections, **When** their content is checked against the pack, **Then** every name, organisation and text comes from the pack's style-guide sample and none was written by hand. **Source**: FR-023, FR-031.
3. **Given** the adoption guide, **When** a developer reads it, **Then** it has one row for each screen S1 to S21 not built by a merged feature, naming the family, the components to compose, the tokens to use, what must not be restyled, the accessibility rules the components already meet and those that stay with the feature, and the style guide's address. **Source**: FR-022.
4. **Given** the family components, **When** the token-use check runs over them, **Then** it finds 0 colour, size, spacing or duration values that are not tokens. **Source**: FR-021.

---

### User Story 5 - The families are proved, not claimed (Priority: P1)

Before G5 the reviewer sees, for every pattern this feature adds, the contrast report, accessibility results, performance results and screenshots in light, dark and contrast, all from simulated mode on synthetic data, and every earlier acceptance test of the shell, framework, register and design system still passes.

**Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-35 @ frontend standard 2.7.0; F-050 Story 8; F-051 brief ("The proof is as in F-050").

**Why this priority**: The constitution and A6 require evidence; new components can silently break contrast, merged behaviour or budgets.

**Independent Test**: Run the contrast report, the accessibility checks, the page performance test and the F-010, F-013, F-014 and F-050 suites in simulated mode; collect the screenshots; run the threat tests of FR-028.

**Acceptance Scenarios**:

1. **Given** the contrast report, **When** it runs, **Then** it lists every token pair the F-051 components use in each set and density, each with its ratio and threshold (4.5:1 for text, 3:1 for large text and interface parts), and fails the build on any failing pair. **Source**: FR-024.
2. **Given** each F-051 pattern on the style guide and the shell, **When** the accessibility checks run, **Then** each passes the keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss. **Source**: FR-025.
3. **Given** the themed web app with F-051's components, **When** the F-010, F-013, F-014 and F-050 behaviour tests run, **Then** every one passes with no change to what it asserts about behaviour. **Source**: FR-025.
4. **Given** each F-051 pattern, **When** the G5 pack is prepared, **Then** it holds a screenshot of the pattern in light, dark and contrast, with synthetic data and the SIMULATED DATA tag, listed against its requirement. **Source**: FR-025.
5. **Given** the pages F-051 changes (the shell and the style guide), **When** the page performance test runs in simulated mode, **Then** 95% of page loads finish within 3 seconds, and main content time, response to input and layout shift are reported against 2.5 seconds, 200 milliseconds and 0.1. **Source**: FR-025; NFR-PERF-02, NFR-PERF-11.
6. **Given** every word F-051 adds, **When** it is reviewed, **Then** it addresses the user in second person, its buttons name the action, it never says "scope" or "persona", and it shows dates as "27 Nov 2026". **Source**: FR-026; FS §9.6.
7. **Given** every F-051 pattern and the style guide sections, **When** they are searched, **Then** none shows a stage bar, a probability or campaign metric, a photo of a person, a decorative multi-colour tile, or a score, grade or rating of a person or relationship; "rating" appears only on a risk; and the design review against design reference §2 is recorded with 0 findings open. **Source**: FR-027 (Q2, assumed - pending review).
8. **Given** the G5 pack, **When** it is prepared, **Then** it holds before and after screenshots of shell-home, shell-sign-in, register-stakeholder-list and register-person-page in light, dark and contrast, compared with `specs/050-design-system-and-modern/evidence/before/` and `evidence/after/`, and lists the visible changes of each screen; a screen with no visible change fails. **Source**: FR-025, FR-044.

---

### User Story 6 - Every case can be tested from the synthetic data pack (Priority: P1)

A tester runs any F-051 test and gets its records and expected results from the pack and answer key, never from data written by hand. Where pack 2.9.0 lacks a case, this feature extends the generator and the answer key.

**Source**: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SAF-01, SYN-GEN-03, SYN-SEED-01 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5; F-050 Story 9; F-051 brief ("Test data").

**Why this priority**: Repository rule: synthetic data only, generated, with an answer key.

**Independent Test**: Run the pack generator twice with the same configuration; compare outputs byte for byte; check each case of FR-029 is present with an answer-key entry for each seeded user that tests it.

**Acceptance Scenarios**:

1. **Given** the generator, **When** it runs twice with the same configuration and seed, **Then** the pack, the style-guide sample and the answer key are identical. **Source**: FR-029 to FR-031; SYN-SEED-01.
2. **Given** a case FR-029 lists, **When** the pack is checked, **Then** the case is present with an answer-key entry naming the tests that use it, and every person in it is from the invented cast with simulation-domain addresses only. **Source**: FR-029, FR-030; SYN-SAF-01.
3. **Given** every merged feature's pack tests, **When** they run on the extended pack, **Then** each passes, or its expected counts are read from the answer key rather than written as numbers. **Source**: FR-029.

---

### Edge Cases

- A user holds no role for any of the four tiles: no tile is shown and no empty box is left (FR-040).
- The signed-in user has no first name in the session: the greeting reads "Good morning" (or afternoon or evening) with no name, never a blank or the sign-in address (FR-039; A-07).
- A user opens Home with no Home card registered and no count feature merged: the page still shows the greeting, any tiles, three designed empty rows and the help strip (FR-039 to FR-042).
- The brand setting changes to the second brand: the mark and app name change in the header and on the sign-in page; no organisation's logo or colours appear (FR-034, FR-037).
- A commitment is due on the reference date itself (0 days): it is "Due soon", not overdue. One due the day before is overdue (FR-007).
- A commitment's status is Done but its due date has passed: it sits in Done and is not pinned as overdue (FR-007; F-050 board column rule).
- A matrix cell holds no risk: it states "No risks" in words and is still reachable by keyboard; its table twin has no row for it (FR-005).
- A board column or matrix cell holds more items than fit: it shows the first page and links to its table twin (FR-004 Q5, FR-005; FE-12).
- A related record is archived or the user may no longer open it after the page loaded: its quick view shows "We can't find that record. It may have been removed, or the address may be wrong." and nothing of the record (F-013 FR-020).
- A feed entry's summary is shorter than two lines: no "Show more" is shown.
- An attachment name or email subject is too long for its preview: it is shortened with the full value on focus and to a screen reader (F-013 FR-037).
- User text holds markup, a script tag or a link in angle brackets: it is shown as characters (FR-009; NFR-SEC-D08).
- Ctrl-K is pressed while the command bar is already open: it stays open with focus in its box.
- Ctrl-K is pressed while a dialog or drawer is open: the command bar opens above it, and Escape returns focus to where it was in that dialog or drawer.
- Forced colours (Windows high contrast) is on: every overdue, status, sentiment, AI, unread and matrix signal stays readable because each has an icon or a word (NFR-UX-04).
- At under 768 CSS pixels a board or matrix is shown: it opens in its table twin by default (FR-018).
- A sentiment or stakeholder view is hidden for the user but the entry is not: the card shows the entry with "Hidden" in that field's place and shows the record's sensitivity badge (FR-010, FR-013).

## Requirements

### Functional Requirements

**Work record family**

- **FR-001** *(was F-050 FR-029)*: A work-record page MUST have a record header with a highlights panel of at most four facts, in this order: **commitment** due date, status, owner, stakeholder it was made to; **issue** status, owner, priority, next review date; **risk** rating, status, owner, next review date; **position** status, owner, issue it belongs to, next review date (Q1, assumed - pending review). It MUST have exactly one primary action and show status as a pill. No stage bar MAY be shown. A fact the user may not see MUST show as "Hidden" with a lock icon, never as empty. (src: design reference §1.2, §5 decisions 1 and 2 and header facts; FS §9.4 S10, FS-POS-07, FS 5.2 (Position fields), FS §9.5, FS-ACC-05 @ Functional Specification v1.5; F-013 FR-016, FR-019; F-050 FR-029 and analysis C4)
- **FR-002** *(was F-050 FR-030)*: A related list MUST state in its heading the number of records it holds that the user may open, and no other number. Related tables MUST be compact and sortable by every column they show (F-013 FR-010). Inline edit MUST be offered only where the backend says the user may edit that record (F-013 FR-017, FR-022). (src: FS-ACC-02, FS-ACC-03 @ Functional Specification v1.5; FE-14; F-013 FR-010, FR-017, FR-022; F-014 FR-002; F-050 FR-030)
- **FR-003** *(was F-050 FR-031)*: Each work-record list MUST keep a place for a saved-views menu, styled by the theme. The menu MUST NOT be shown until F-027 fills it (FS-RPT-06); the style guide MUST show its look with the note "Filled by F-027". (src: FS-RPT-06, FS §9.8 @ Functional Specification v1.5; F-050 FR-031 and its Q3)
- **FR-004** *(was F-050 FR-032)*: The family MUST provide a board view whose columns a screen sets (commitments: Open, In progress, Overdue, Done), with a "Show as table" choice that shows the same records in the same order. A card MUST show its title, the owner's initials avatar and name, its due date and its status pill. Moving a card between columns MUST be offered by pointer and by a keyboard "Move to…" menu only where the backend says the user may edit that record, and neither otherwise. What a move changes is decided by the owning feature (F-021); on the style guide a move changes nothing and the line "On this page a move changes nothing in the hub." MUST be shown. A column holding more cards than one page MUST show the first page, as F-013 pages lists, then a link "Show all <n> in the table" that opens the table twin filtered to that column (Q5, assumed - pending review). (src: FS §9.4 S8, FS-COM-05, FS-ACC-02 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; FE-12, FE-14; F-013 FR-008, FR-017; F-050 FR-032)
- **FR-005** *(was F-050 FR-033)*: The family MUST provide a risk matrix view: a five by five grid of likelihood (1 to 5) against consequence (1 to 5), each cell stating its count in words ("1 risk", "3 risks", "No risks") and listing its risks, each cell shaded from the sequential chart palette with its rating also stated in words, and a table twin holding the same risks. The word "rating" MAY appear only as a risk's rating, in a risk's header fact, the matrix and the risk table; never beside a person, organisation or relationship (Q2, assumed - pending review). How a rating is worked out is F-023's (FS-RSK-01). (src: FS §9.4 S11, FS-RSK-01, FS 5.2 (risk likelihood 1–5, consequence 1–5) @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; design reference §2; F-050 FR-010, FR-033, FR-063 and analysis C5)
- **FR-006** *(was F-050 FR-034)*: The family MUST provide a quick-view drawer that shows a related record's header, trust strip and key facts, with a link to open the full record, without leaving the page. Focus MUST move into the drawer on opening, Escape MUST close it, and focus MUST return to the item that opened it. It MUST show only what the backend returns for that user, a field the user may not see shown as "Hidden", and MUST ask only for the fields it shows, through an existing read door. (src: FS-ACC-05, FS §9.8 "screens ask only for the fields they show" @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; FE-14, FE-15; F-013 FR-019, FR-032; F-050 FR-034)
- **FR-007** *(was F-050 FR-035)*: In every work-record list, overdue items MUST come first under the heading "Overdue", then items due within 7 days (0 to 7 days after today, both ends included) under "Due soon", then the rest in the chosen sort; within each pinned group items are in due-date order. Overdue items MUST use the overdue colour with an icon and the word "Overdue" in every view. Which records count as open and overdue is decided by the owning feature (F-021 to F-023, F-026); for the pack and the style guide an item is overdue when its due date is before the reference date and its status is not Done, as F-050 set (board column rule). The 7 days is the first commitment reminder of FS 5.4 (A-02). (src: FS-COM-03 ("overdue items show red in all views"), FS 5.4 (commitment reminder "7 days before"), FS-NOT-01, FS §9.4 S1 ("Due soon") @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 FR-035, A-03 and implementation-notes "board column rule")

**Light social feed family**

- **FR-008** *(was F-050 FR-036)*: A feed card MUST show: the initials avatar and name of who wrote it (or "System", FR-011); the type icon with a word; a relative time ("3 days ago") whose exact date ("27 Nov 2026") and Canberra time are given on hover, on focus and to a screen reader; a two-line summary that expands in place with "Show more" and "Show less" by pointer and keyboard, its state announced, and no "Show more" when the summary fits; people chips each naming the role held in that interaction; the trust strip (FR-020); and a status pill where the entry has one. (src: FS §9.4 S7, S21, FS §9.6, D2 @ Functional Specification v1.5; design reference §1.3; NFR-UX-05 @ Non-Functional Specification v1.5; F-050 FR-036)
- **FR-009** *(was F-050 FR-037; BRU-14 added)*: The family MUST provide a composer at the top of a timeline or feed with "Log an interaction" and "Add a note", a mentions list opened by "@", attachment previews (file name, type, size), email previews (sender, subject, date) and threaded notes under an entry, one level deep, oldest first, with their count, and no reply to a note (Q3, assumed - pending review). User text MUST be shown as text, never as markup. While the composer is open it MUST show the reminder "Keep what you write about people professional and factual." (BRU-14; Q4, assumed - pending review). Where the owning feature reports that a mentioned colleague may not open the record, the composer MUST tell the author in words that the mention cannot be sent. What is saved, who is notified and who may be mentioned is decided by the owning feature (F-016, F-018, F-035); the composer MUST NOT be shown until that feature switches it on and the user's role allows it. (src: FS §9.4 S6, S7, FS-SOC-03, BRU-14 @ Functional Specification v1.5; design reference §1.3, §1.5; NFR-SEC-D08 @ Non-Functional Specification v1.5; FE-20; F-050 FR-037; `moved-to-F-051.md` BRU-14 note (coordinator ruling, 7 Dec 2026))
- **FR-010** *(was F-050 FR-038)*: The only acknowledgements the family offers MUST be "Noted" and "Follow". It MUST have no like, reaction or emoji control, so none can appear on any record, sensitive or not. Sentiment MUST NEVER be shown by an emoji or colour alone: it is an icon and a word from the FS 5.4 scale (Positive, Neutral, Negative), and a sentiment the user may not see is shown as "Hidden". (src: FS-SOC-02, FS-SOC-04, FS-SOC-05, FS 5.4 (sentiment scale) @ Functional Specification v1.5; design reference §1.5, §2; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 FR-038)
- **FR-011** *(was F-050 FR-039)*: An entry the system wrote (for example record created, owner changed) MUST have a surface different from an entry a person wrote, MUST say "System" in words and MUST have no avatar; a person's entry shows their avatar and name. (src: design reference §1.3; F-050 FR-039)
- **FR-012** *(was F-050 FR-040)*: A captured email or calendar item MUST carry its source icon with the word "Email" or "Calendar", and the AI label until a person confirms it; once confirmed the AI label MUST be gone. Nothing AI-suggested MAY be shown as confirmed. (src: FS §9.4 S2, BRU-02 @ Functional Specification v1.5; NFR-AI-06 @ Non-Functional Specification v1.5; baseline decision 1; F-050 FR-018, FR-040)
- **FR-013** *(was F-050 FR-041)*: A feed card, its preview and any notification text built from it MUST NOT show a hidden field (sentiment, comments, stakeholder views, notes) or opinion about a named person, MUST carry the record's sensitivity badge, MUST appear only for a record the user may open, and MUST offer no way to share, embed or post outside the hub. (src: FS-SOC-01, FS-SOC-05, FS-SOC-06, FS-ACC-05, BRU-12 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; FE-19, FE-21, FE-22; F-050 FR-041)
- **FR-014** *(adopts F-050 FR-061)*: The feed family MUST offer F-050's conversation list as its conversation component; no second conversation list MAY be built. (src: F-050 FR-061; `moved-to-F-051.md` "Pulled the other way"; F-051 brief (US5 "conversation list"))

**Keyboard shell**

- **FR-015** *(was F-050 FR-020)*: Ctrl-K (Cmd-K on a Mac) MUST open, from any page and from inside a text field, one command bar named "Search and create" that lists, in the groups "Pages", "This record" and "Create", only: the pages the user's roles allow (F-010 FR-029); "Go to record" and the record actions the backend allows on the current record (F-013 FR-044); and the quick-create actions a merged feature has registered and the user's role allows (F-013 FR-021). Choosing an entry MUST run the same action as its button. It MUST be operable by keyboard alone, announced to a screen reader as a dialog, close with Escape and return focus to where it was, with any text there unchanged. The style guide MUST NOT be listed. Record search is added by the feature the product owner names (not decided; it is not F-051's). The header search entry (FR-036) opens this same bar with what it holds today. (src: design reference §1.1 "global search, quick create (+)"; FS §9.3 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; F-010 FR-029; F-013 FR-021, FR-044; F-050 FR-020 and its Q5, FR-045)
- **FR-016** *(was F-050 FR-019, header and navigation parts)*: The shell MUST have a slim header, and the left navigation grouped as FS §9.3 groups it, each group collapsible by pointer and keyboard with its state announced, and the current item marked by more than colour. No F-010 rule on what is shown, to whom or when MAY change. Story 0 extends this requirement with the header, user menu, sign-in page and Home of FR-034 to FR-042. (src: FS §9.3 @ Functional Specification v1.5; design reference §1.1; NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5; F-010 FR-006, FR-021; F-050 FR-019)
- **FR-017** *(was F-050 FR-021)*: The Ask pane frame MUST slide in from the right on any page and keep the page in view at 1200 CSS pixels or wider, and overlay the page from 768 to 1199. It MUST NOT be shown until its feature (F-028) switches it on (F-010 FR-009). Focus MUST move into it on opening and return on closing. It holds F-050's assistant look (F-050 FR-060); its content is F-019's and F-028's. (src: FS §9.3 Ask pane, FS §9.7 @ Functional Specification v1.5; F-010 FR-009; F-050 FR-021, FR-060)
- **FR-018** *(was F-050 FR-049, board, matrix and Ask pane parts)*: The board, matrix and Ask pane frame MUST follow FS §9.7: the full layout at 1200 CSS pixels or wider; from 768 to 1199 the navigation collapses to icons and the Ask pane overlays; under 768 a board or matrix opens in its table twin (F-050 FR-049 Proposal, carried). (src: FS §9.7 @ Functional Specification v1.5; NFR-UX-06 @ Non-Functional Specification v1.5; F-050 FR-049)
- **FR-019** *(was F-050 FR-007, drawer, feed and Ask pane parts)*: When the user's device asks for reduced motion, the Ask pane frame, the quick-view drawer, a feed card's expansion and a board move MUST appear or change at once, with no sliding, moving or zooming. No information MAY depend on seeing a motion. (src: NFR-UX-01 @ Non-Functional Specification v1.5; F-050 FR-007)

**Trust strip on the new surfaces**

- **FR-020** *(was F-050 FR-017, feed item and quick-view drawer surfaces)*: The feed card (FR-008) and the quick-view drawer (FR-006) MUST show F-050's trust strip in the same place in their layout as the record page, card and preview card, holding the same facts in the same order: sensitivity, who can see it, where it came from, checked by a person. For one record, the strip MUST be the same on all five surfaces. (src: FS §9.3, §9.5, §9.6 @ Functional Specification v1.5; NFR-AI-06, NFR-UX-04 @ Non-Functional Specification v1.5; FE-16; F-050 FR-017; `moved-to-F-051.md` (old T018))

**Adoption by composition**

- **FR-021** *(was F-050 FR-043 for F-051's families)*: The work record family, the light social feed family and the command bar MUST be provided as reusable components in the F-013 framework, composed from F-050's primitives (chip, status pill, avatar, tabs, trust strip, preview card, empty and error states), so a later feature adopts them by composition. No component MAY hold a colour, size, spacing or duration that is not a token, and no primitive MAY be restyled for a family. (src: FE-26 @ frontend standard 2.7.0; NFR-UX-07 @ Non-Functional Specification v1.5; F-050 FR-013, FR-043)
- **FR-022** *(was F-050 FR-044)*: A short adoption guide MUST name, for each screen S1 to S21 of FS §9.4 that no merged feature has built, its family and the components to compose; the tokens to use; what a feature must not restyle; the accessibility rules each component already meets and which remain the feature's; and the style guide's address. It MUST name the features that compose the families: F-016, F-018, F-021 to F-023, F-026, F-028 and F-035. (src: FS §9.4 @ Functional Specification v1.5; F-050 FR-044; F-051 brief (US7))
- **FR-023** *(was F-050 FR-045 for F-051's sections)*: The style guide MUST add the sections "Work record", "Light social feed" and "Shell", showing every pattern of FR-001 to FR-019, each in light, dark and contrast and in both densities, with its empty state and the note naming the feature that fills it. Their content MUST come only from the pack's style-guide sample (FR-031). F-050's rules for the page stand: open by address only to any signed-in user, not in the navigation, unreachable in live mode. (src: NFR-SEC-D07 @ Non-Functional Specification v1.5; SIM-PRN-08 @ Integration Simulation Specification v1.5; F-050 FR-045 and its Q2)

**Proof**

- **FR-024** *(was F-050 FR-006 for F-051's tokens)*: The contrast report MUST include every foreground and background token pair the F-051 components use, in each of the three sets and both densities. Text MUST reach at least 4.5:1, and large text and interface parts at least 3:1, including the matrix shades against their words and the overdue colour against its surface. The build MUST fail if any pair fails. (src: NFR-UX-03 @ Non-Functional Specification v1.5; F-050 FR-006)
- **FR-025** *(was F-050 FR-042, FR-046 for F-051's parts)*: The evidence for G5 MUST hold, for every F-051 pattern and the changed shell: accessibility checks (keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom, 320 CSS pixels wide; WCAG 2.1 level AA); a page performance test in simulated mode showing 95% of page loads within 3 seconds, and measuring and reporting main content within 2.5 seconds, response to input within 200 milliseconds and layout shift of 0.1 or less; the first-load bundle size against the FE-33 budget; a screenshot of each pattern in light, dark and contrast with synthetic data and the SIMULATED DATA tag, listed against its requirement; before and after screenshots of shell-home, shell-sign-in, register-stakeholder-list and register-person-page in light, dark and contrast, each compared with `specs/050-design-system-and-modern/evidence/before/` and `evidence/after/` as FR-044 sets; and the F-010, F-013, F-014 and F-050 behaviour tests passing with no change to what they assert about behaviour (the F-010 placeholder-text changes of FR-042 are listed and mechanical; no access assertion changes). (src: NFR-UX-01, NFR-UX-05, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-35 @ frontend standard 2.7.0; F-050 FR-042, FR-046)
- **FR-026** *(was F-050 FR-048 for F-051's words)*: Every word F-051 adds MUST follow FS §9.6: short sentences, second person, buttons that name the action, no "scope" or "persona"; dates as "27 Nov 2026" and times in Canberra time; plain English at about a Year 8 reading level. This includes "Overdue", "Due soon", "Show as table", "Move to…", "Show all <n> in the table", "No risks", "Show more", "Show less", "Noted", "Follow", "System", "Search and create", the BRU-14 reminder and "On this page a move changes nothing in the hub."; and, for Story 0, the greetings of FR-039, the sign-in sentence of FR-037, the Home empty-state sentences of FR-041 and the help strip. (src: FS §9.6 @ Functional Specification v1.5; NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; F-050 FR-048)
- **FR-027** *(was F-050 FR-047, FR-063 for F-051's parts)*: No F-051 pattern MAY show a stage bar, a deal probability, "chances of closing", a next-best-offer or campaign metric, a photo of a person, a multi-colour tile used as decoration, or a score, grade or rating of a person or relationship (a risk's rating is allowed, FR-005). No product's or organisation's name, logo, colours, icon set, wording or exact layout MAY be used; icons come from the icon set already in the web app. A design review of the F-051 patterns against design reference §2 MUST be recorded in the G5 pack. (src: design reference §2, §5 decision 1; FS §9.1 caution 2 @ Functional Specification v1.5; BI-02 @ Business intent 1.0; F-050 FR-047, FR-063)
- **FR-028** *(F-050 threat tests T-11, T-12)*: Hiding an entry or a control MUST NOT be the access control. The backend MUST decide again, for each command-bar entry chosen and each board move asked for, whether the user may do it, and refuse it otherwise; a test MUST show a refused case for each. (src: FS-ACC-02 @ Functional Specification v1.5; FE-14; F-013 FR-017; `moved-to-F-051.md` (threat tests T-11, T-12))

**Test data**

- **FR-029** *(was F-050 FR-050 for F-051's cases)*: The pack MUST hold, and the generator MUST be extended to add where pack 2.9.0 does not: commitments due on the reference date, in exactly 7 days and in 8 days, and one Done with a past due date; a board column holding more commitments than one page; at least one issue and one position with all four highlight facts; a commitment made to a stakeholder that a seeded user may not open; a related list in which a seeded user may open some records and not others; a seeded user who may edit a commitment and one who may not; a matrix cell holding two or more risks, and empty cells; a feed entry whose summary is longer than two lines and one that fits; an entry with threaded notes; a mention of a colleague who may open the record and of one who may not; an attachment (file name, type, size) and a saved email (sender, subject, date); user text holding markup characters; entries with a sentiment visible and hidden for a seeded user, and with stakeholder views and notes hidden; an entry with a status pill; for each seeded user, a page and a record from which the command bar is tested; and, for Story 0, seeded users whose roles show different sets of Home tiles (including one who sees only "Find a stakeholder" and one who sees none), a seeded user with a first name, and fixed clock times of 09:00, 14:00 and 19:00 Canberra time on the reference date for the greeting. Nothing MAY be written by hand. Every person MUST be from the invented cast; any new invented text written into the generator's configuration MUST be written under WVR-002, logged and screened as baseline decision 5 sets. Each merged feature's pack tests MUST still pass on the extended pack. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, SYN-TIM-01 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline decisions 4 and 5; WVR-002; F-050 FR-050; F-051 brief ("Test data"))
- **FR-030** *(was F-050 FR-051 for F-051's cases)*: The answer key MUST record, for each case of FR-029 and each seeded user who tests it: the header facts and which are hidden; the related-list count; the pinned group and order of each work-record list; the board column of each commitment and which users are offered a move; the matrix cell of each risk and each cell's count in words; the drawer's facts; the feed card's fields, chips, relative and exact time, sentiment word or "Hidden", and AI label state; the notes in order; the mention outcome; the command bar's entries by group; and, for Story 0, the Home tiles shown and absent for each seeded user, the greeting for each fixed time, and the header controls shown (Ask, capture inbox count) for each feature switch state. Each entry MUST name the tests that use it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3; F-050 FR-051)
- **FR-031** *(was F-050 FR-052 for F-051's sections)*: The style-guide sample MUST be extended by the pack generator, from the pack, for F-051's sections, marked as simulated data, and identical across two builds from the same configuration. (src: SYN-SEED-01, SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-PRN-08 @ Integration Simulation Specification v1.5; F-050 FR-052)

**Shell and Home look (Story 0; Source: product owner decision, 7 Dec 2026)**

- **FR-032** *(owner P-01)*: Every button, tab label and menu item MUST show its words as written, not in upper case. The tokens `--component-button-primary-case` and its secondary twin, and the token for the tab label case, MUST be set to none. The SIMULATED DATA tag MUST keep its current form: it is a safety mark, not a button. The DOM text MUST NOT change, so behaviour tests are unaffected. (src: product owner decision, 7 Dec 2026; FS §9.6 @ Functional Specification v1.5; F-050 tokens)
- **FR-033** *(owner P-02)*: The theme MUST set a refined system font stack, font weights and a type scale as tokens, with a named token each for headings, body, labels and numbers. No font file and no font service MAY be loaded (F-050 FR-012 holds). (src: product owner decision, 7 Dec 2026; F-050 FR-012)
- **FR-034**: The shell MUST show a slim header with, at the left, a product mark and the app name. The mark MUST be original and simple, built from tokens, and swappable by the brand setting F-050 proved (second brand). No organisation's or product's logo, name or colours MAY be used (FR-027). (src: product owner decision, 7 Dec 2026; FS §9.3 header row ("Logo left; app name") @ Functional Specification v1.5; design reference §1.1; F-050 brand setting)
- **FR-035**: The header MUST hold a user menu opened from an initials avatar (no photo, FR-027), in place of the large name button. The menu MUST hold what the header holds today: the user's name, sign out, and any theme or density choice the shell already offers. It MUST NOT add an action. (src: product owner decision, 7 Dec 2026; FS §9.3 ("user menu"); F-010 FR-021)
- **FR-036**: The header MUST hold a search entry that opens the Ctrl-K command bar (FR-015) with what it holds today. The Ask button and the capture inbox count MUST show only where their feature is switched on (F-010 FR-009). Notifications MUST be absent, not disabled, until their feature exists. (src: product owner decision, 7 Dec 2026; FS §9.3 header row ("global search; Ask button; capture inbox count; notifications") @ Functional Specification v1.5; F-010 FR-009)
- **FR-037**: The sign-in page MUST be a designed page: on a centred card, the product mark, the app name, one sentence on what the hub is for, and the existing sign-in button. The sign-in flow and every error message MUST be as before; no new behaviour. (src: product owner decision, 7 Dec 2026; F-004, F-010 sign-in)
- **FR-038**: The collapsible navigation groups of FR-016 MUST be kept, and the current item MUST be marked by more than colour. (src: product owner decision, 7 Dec 2026; FR-016; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-039**: Home MUST be the "My work" page of FS §9.4 S1 inside the shell. It MUST show a greeting "Good morning, <first name>", "Good afternoon, <first name>" or "Good evening, <first name>" by Canberra time (boundaries: A-07). A summary line of counts MUST be shown only when the features that supply the counts are merged (A-06); until then it MUST be absent. (src: product owner decision, 7 Dec 2026; FS §9.4 S1 @ Functional Specification v1.5)
- **FR-040**: Home MUST show the four tiles of S1: Log an interaction, Prepare a briefing, Check commitments, Find a stakeholder. A tile MUST be shown only where the page or action behind it exists for the user's role, and otherwise MUST be absent, not disabled. Find a stakeholder exists today. (src: product owner decision, 7 Dec 2026; FS §9.4 S1; F-010 FR-029; F-013 FR-021)
- **FR-041**: Home MUST show the three card rows of S1: To confirm, Due soon, Needs attention. A later feature fills a row by registering a Home card through the F-013 framework, the same way it registers a quick-create action (F-013 FR-021); a registered card MUST appear only for a user who may open the record it shows. Until a feature registers, each row MUST show a designed empty state that says in words what will appear there. No count, no invented record, no new business data and no new door MAY be added. (src: product owner decision, 7 Dec 2026; FS §9.4 S1; F-013 FR-021; FS-ACC-05)
- **FR-042**: Home MUST end with the help strip of S1 and MUST replace F-010's "There is nothing on your Home page yet" page. Any F-010 test that asserts that placeholder text MUST be updated to the new Home as a listed, mechanical change for the code owners; its access assertions MUST stay as they are. (src: product owner decision, 7 Dec 2026; F-010 Home placeholder)
- **FR-043**: Changing how the shell, Home, sign-in, lists and record pages look is the purpose of Story 0 and MUST NOT be held back by a rule that what is shown stays the same. Behaviour, data, access rules and DOM text MUST NOT change; FR-025's behaviour-test clause stands. (src: product owner decision, 7 Dec 2026)
- **FR-044**: The G5 evidence MUST hold before and after screenshots of shell-home, shell-sign-in, register-stakeholder-list and register-person-page, each in light, dark and contrast. Each pair MUST be compared with `specs/050-design-system-and-modern/evidence/before/` and `evidence/after/`, and the G5 pack MUST list, for each screen, the visible changes made. A screen with no visible change fails. (src: product owner decision, 7 Dec 2026)
- **FR-045**: Story 0 MUST be built first. The plan and tasks MUST put every Story 0 task in the first phase, before any foundation or proof task for Stories 1 to 6, and the build MUST stop after that phase for a coordinator screenshot review. If the plan estimates more than 40 tasks, the board view (FR-004) and the risk matrix (FR-005), with their pack cases, MUST move to their owning features F-021 and F-023, and that MUST be recorded in `review/moved-out.md`. Story 0 MUST NOT be cut. (src: product owner decision, 7 Dec 2026; 40-task cap, coordinator decision under DLG-001)

### Non-Functional Requirements

- **NFR-001**: Every F-051 pattern, the changed shell, Home, the sign-in page and the style guide sections MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus, never use colour as the only signal, and follow FS §9.7. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FS §9.7 @ Functional Specification v1.5)
- **NFR-002**: Pages F-051 changes MUST load within 3 seconds for 95% of requests in simulated mode; FE-32 and FE-33 are measured and reported (FR-025). The independent accessibility audit and the load test at 200 users are F-036's. (src: NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-33 @ frontend standard 2.7.0)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10 @ Non-Functional Specification v1.5)

### Key Entities

- **Work-record pattern**: header highlights, related list, board, matrix, table twin, quick-view drawer and pinned groups, shown with existing records. No new data.
- **Feed pattern**: feed card, composer, notes, acknowledgements, system entry, captured item, shown with existing records. No new data; what is saved is the owning feature's.
- **Command bar entry**: a page, record action or quick-create action that a merged feature has already registered. No new registry.
- **Home card**: a card a later feature registers through the F-013 framework for a Home row, in the way quick-create actions are registered. A front-end registration in the framework, not a business table or a backend door; see A-08.
- **Home page content (Story 0)**: greeting, tiles, three rows and help strip, shown from existing registries and the session. No new data.
- **Style-guide sample (extended)**: pack-generated synthetic records for F-051's sections. Test and demonstration material; never in live mode. **Source**: FR-031.
- **Answer-key entries (extended)**: the expected results of FR-030. Test-only. **Source**: SYN-KEY-01.

No business table, field or door is added (F-051 brief "Out of scope").

## Success Criteria

### Measurable Outcomes

- **SC-001** *(was F-050 SC-010)*: On the style guide, 100% of work-record lists put overdue then due-soon items first, in the answer key's order, including the 7-day and 8-day boundary cases; 100% of board and matrix views have a table twin with the same items in the same order; 100% of headers show the answer key's facts, with 0 empty facts. (src: FR-001, FR-004, FR-005, FR-007)
- **SC-002** *(was F-050 SC-011)*: 0 reaction or emoji controls in the built app; 0 hidden fields in any feed card, preview or notification text; 100% of unconfirmed captured items carry the AI label and source word, and 0 confirmed items do. (src: FR-010, FR-012, FR-013)
- **SC-003**: For 100% of seeded users of the answer key, the command bar's entries equal the answer key with 0 extra entries, and 100% of the refused cases of FR-028 are refused by the backend. (src: FR-015, FR-028)
- **SC-004**: 100% of related-list headings equal the answer key's count of records the user may open. (src: FR-002)
- **SC-005**: The trust strip is identical on all five surfaces (record page, card, feed card, quick-view drawer, preview card) for 100% of the answer key's trust cases. (src: FR-020)
- **SC-006**: 0 colour, size, spacing or duration values outside the tokens in any F-051 component; the contrast report lists 100% of F-051 token pairs and 0 fail. (src: FR-021, FR-024)
- **SC-007**: 100% of F-051 patterns pass the keyboard, screen-reader, focus, reduced-motion, 200% zoom and 320-pixel checks; 100% of F-010, F-013, F-014 and F-050 behaviour tests pass with 0 changes to what they assert. (src: FR-019, FR-025, NFR-001)
- **SC-008**: At least 95% of page loads of the pages F-051 changes complete within 3 seconds in simulated mode; LCP, INP, CLS and first-load size are reported. (src: FR-025, NFR-002)
- **SC-009**: The adoption guide has a row for 100% of the screens S1 to S21 not built by a merged feature, each with all five parts of FR-022. (src: FR-022)
- **SC-010**: 100% of FR-029 cases are in the pack with an answer-key entry; two builds are identical; 100% of merged features' pack tests pass; all pack safety checks pass. (src: FR-029 to FR-031)
- **SC-011**: The G5 pack holds a screenshot in three sets for 100% of F-051 patterns and a recorded design review against design reference §2 with 0 findings open. (src: FR-025, FR-027)
- **SC-012**: For 4 of 4 screens (shell-home, shell-sign-in, register-stakeholder-list, register-person-page) in 3 of 3 sets (light, dark, contrast), the after-screenshot shows a visible change from both the F-050 before and after pictures, and the G5 pack lists the visible changes of each; 0 screens with no visible change. (src: FR-044)
- **SC-013**: 0 buttons, tab labels or menu items render in upper case (computed text transform none), 0 DOM text changes, and the SIMULATED DATA tag is unchanged; the app requests 0 font files and 0 font services. (src: FR-032, FR-033)
- **SC-014**: For 100% of seeded users, the Home tiles shown equal the answer key, with 0 disabled tiles; each of the three rows shows its designed empty state when no Home card is registered, with 0 invented counts or records; "There is nothing on your Home page yet" appears 0 times. (src: FR-040 to FR-042)
- **SC-015**: Every Story 0 task is in the first phase of the tasks, ahead of any Story 1 to 6 task, and the build stops after that phase for review. (src: FR-045)

## Assumptions

- **A-01 — Built on F-050 (Observed)**: F-050 is merged (`a227fd7`, G5 approved 7 Dec 2026, pack 2.9.0). Its tokens, primitives, trust strip, conversation list, style guide and its section mechanism, the assistant look, the proof harness and the board column rule exist and are reused, not rebuilt (`moved-to-F-051.md`, "Notes for the F-051 author"; F-050 G5 record).
- **A-02 — Due soon is 7 days**: as F-050 A-03: the first commitment reminder of FS 5.4; the owning feature may make it a setting. (src: FS 5.4, FS-NOT-01)
- **A-03 — Families proved on the style guide**: as F-050 A-04: the families are proved on the style guide and in component tests here, and on real screens when F-016, F-018, F-021 to F-023, F-026 and F-035 are built. No business behaviour of those features is built here.
- **A-04 — No new door**: the drawer, the feed patterns and the command bar use read doors and registries that F-010 and F-013 already provide. If the plan finds a field the drawer or feed card needs that no door returns, that is a public API change needing an ADR and a G3 change request.
- **A-05 — BRU-14 for F-025**: whether F-025's sentiment form also shows the reminder is for the spec owner to confirm with F-025 (`moved-to-F-051.md`); F-051 builds only the composer's reminder.
- **A-06 — Count features not merged (Assumption)**: the summary line of counts on Home ("3 meetings to confirm, 2 commitments due this week") needs features that are not merged (confirm: F-018; commitments due: F-021). No approved source decides which features, so the plan names them; until each is merged its count is absent. Owner to confirm: product owner, G2.
- **A-07 — Greeting boundaries and name (Assumption; Q6, assumed - pending review)**: no approved source sets the hours. "Good morning" is before 12:00, "Good afternoon" from 12:00 to 16:59 and "Good evening" from 17:00, in Canberra time. The first name is the first word of the signed-in user's display name; if the session holds none, the greeting has no name. Owner to confirm: product owner, G2.
- **A-08 — Home card registration is a framework change, not a door (Assumption)**: the owner decided Home cards are registered through the framework, the way F-013 FR-021 registers quick-create actions. If the plan finds this changes the framework's public interface, it needs an ADR and a G3 change request (as A-04). Owner to confirm: architect, G3.
- **A-09 — Hero button (Proposal; Q7, assumed - pending review)**: FS §9.4 S1 also shows a primary button "LOG AN INTERACTION" in the hero. The owner's decisions do not mention it. PROPOSAL P-04: show it only where the "Log an interaction" tile is shown (the same role rule), in sentence case (FR-032). Owner to confirm: product owner, G2.

## Dependencies

| Feature | What F-051 needs from it | State |
|---|---|---|
| F-050 Design system and modern UI theme | Tokens, primitives, trust strip, conversation list, assistant look, style guide, proof harness, pack 2.9.0 and its answer key | Merged (`a227fd7`) |
| F-010 Web app shell | Shell, navigation, command palette, page registry (FR-029), Ask pane switch (FR-009) | Merged |
| F-013 Record screens framework | Record header, lists and paging, quick-create registry (FR-021), record actions (FR-044), read doors | Merged |
| F-014 Stakeholder register | Register screens and answer key (tests must still pass) | Merged |
| F-003, F-048 Synthetic data pack | Generator, cast, answer key this feature extends | Merged |

Features that compose F-051 when built: F-016, F-018, F-021, F-022, F-023, F-026, F-027 (saved views), F-028 (Ask pane content), F-035. Features that fill Home rows and counts: F-018, F-021 and the others that register a Home card.

## Out of scope

Anything F-050 delivers (tokens, primitives, trust strip, people directory family, conversation list, Story 10 patterns, style guide page and its access rule, the SIMULATED DATA tag, density; the shell theme is F-050's, and Story 0 changes how the shell, Home and sign-in look on top of it); business behaviour of the screens that adopt the families (what a board move changes, who may be mentioned, what is saved, notified or followed, how a risk's rating is worked out); saving list views (F-027, FS-RPT-06); Ask pane content (F-028, F-019); **record keyword search** across interactions, commitments, issues, risks, stakeholders and positions (NFR-DAT-10, keyword half), which is not added by coordinator decision (most restrictive): it needs a new backend search door across stores and an access check for each, a public API change, and its carrier is open with the product owner (G02 NFR-DAT-10 versus D7 on F-028); the header search entry opens the command bar with what it holds today; notifications (absent until their feature exists); counts and records on Home rows (the registering features'); the BRU-14 reminder on F-025's sentiment form; the stage path for issue and risk lifecycles (a Proposal for after the pilot). (src: F-051 brief; F-050 spec "Out of scope")

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | FR-012: captured items stay labelled until a person confirms them |
| 2 — Pilot on mocks and synthetic data; no connector live | NFR-003; no connector is touched |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-029 |
| 5 — Names screened against a test list only | FR-029: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting or service |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row. F-051 claims the ids F-050's coverage table marked "Carried to F-051".

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS §9.4 S8 to S12 | Functional Specification v1.5 | Covered (patterns) | FR-001 to FR-007; Story 1 sc. 1 to 11 | Screens: F-021 (S8), F-022 (S9, S10), F-023 (S11), F-026 (S12) |
| FS §9.4 S6, S7, S21 | Functional Specification v1.5 | Covered (patterns) | FR-008 to FR-014; Story 2 sc. 1 to 13 | Screens: F-016, F-035 |
| FS §9.4 S2 | Functional Specification v1.5 | Covered in part | FR-012; Story 2 sc. 11 | Capture inbox screen and confirm behaviour: F-018 |
| FS §9.4 S1 to S21 (not built) | Functional Specification v1.5 | Covered (adoption guide) | FR-022; Story 4 sc. 3; SC-009 | Each screen: its own feature |
| FS §9.4 S1 ("Due soon") | Functional Specification v1.5 | Covered in part | FR-007; Story 1 sc. 11 | Home content: carrier open (roadmap) |
| FS §9.3 application shell | Functional Specification v1.5 | Covered in part | FR-015 to FR-017; FR-034 to FR-038; Story 3 sc. 1 to 5; Story 0 sc. 3 to 8 | Ask pane content: F-028; record search: the feature the product owner names (not added here); notifications: F-032; footer links: not decided here |
| FS §9.3 header row ("Logo left; app name; global search; Ask button; capture inbox count; notifications; user menu") | Functional Specification v1.5 | Covered (look; items shown only where their feature is on) | FR-034 to FR-036; Story 0 sc. 3 to 6 | Ask: F-028; capture inbox count: F-018; notifications: F-032 |
| FS §9.4 S1 Home (hero greeting, four tiles, three card rows, help strip) | Functional Specification v1.5 | Covered (page of the shell; rows empty until features register cards) | FR-039 to FR-042; Story 0 sc. 9 to 14; SC-014 | Counts and row contents: F-018, F-021 and the registering features (A-06); hero button: P-04 |
| Design reference §1.1 (slim top bar, product mark, user menu, search entry) | design-reference draft 30 Nov 2026 | Covered | FR-034 to FR-036, FR-038; Story 0 | - |
| NFR-DAT-10 (keyword search half) | Non-Functional Specification v1.5 | Out of scope | Out of scope section | Needs a new backend search door (public API change); carrier open with the product owner (G02 NFR-DAT-10 vs D7 on F-028) |
| FS §9.5 components | Functional Specification v1.5 | Covered | FR-001, FR-020, FR-021; Story 1 sc. 1; Story 2 sc. 14 | Primitives themselves: F-050 |
| FS §9.1 caution 2 | Functional Specification v1.5 | Covered | FR-027; Story 5 sc. 7 | Client brand values: settings (F-050) |
| FS §2.2 security roles | Functional Specification v1.5 | Covered | Actors and access; FR-015 (only what the roles allow); Story 3 sc. 1 | Rights themselves: F-006 |
| FS §9.6 content style | Functional Specification v1.5 | Covered | FR-008, FR-026, FR-032; Story 2 sc. 2; Story 5 sc. 6; Story 0 sc. 1 | - |
| FS §9.7 responsive | Functional Specification v1.5 | Covered in part | FR-017, FR-018, NFR-001; Story 3 sc. 5, 8 | Shell layout at each width: F-050 |
| FS §9.8 | Functional Specification v1.5 | Covered in part | FR-003, FR-006 | Personal filters and Power BI: F-027 |
| FS 5.2 (Position fields; risk likelihood, consequence) | Functional Specification v1.5 | Covered | FR-001 (Q1), FR-005; Story 1 sc. 1, 9 | Tables: F-005 |
| FS 5.4 (commitment reminder, sentiment scale) | Functional Specification v1.5 | Covered | FR-007, FR-010; Story 1 sc. 11; Story 2 sc. 9 | Reminders sent: F-032 |
| FS-ACC-02, FS-ACC-03 | Functional Specification v1.5 | Covered | FR-002, FR-004, FR-028; Story 1 sc. 3, 4, 7; Story 3 sc. 2 | Access model: F-006 |
| FS-ACC-05 | Functional Specification v1.5 | Covered | FR-001, FR-006, FR-013; Story 1 sc. 2; Story 2 sc. 9, 12 | Column security: F-006 |
| FS-COM-03, FS-COM-05, FS-NOT-01 | Functional Specification v1.5 | Covered (look and order) | FR-004, FR-007; Story 1 sc. 6, 7, 11 | Status change on move: F-021; reminders sent: F-032 |
| FS-RSK-01 | Functional Specification v1.5 | Covered (look) | FR-005; Story 1 sc. 9 | Rating rule and configurable matrix: F-023 |
| FS-POS-07 | Functional Specification v1.5 | Covered (header fact) | FR-001 (Q1); Story 1 sc. 1 | Review flag: F-022 |
| FS-RPT-06 | Functional Specification v1.5 | Out of scope (place only) | FR-003; Story 1 sc. 5 | F-027 |
| FS-SOC-01 to FS-SOC-06 | Functional Specification v1.5 | Covered (look) | FR-009, FR-010, FR-013; Story 2 sc. 4, 6, 8, 12 | Feed, follow, mention, noted behaviour: F-035 |
| D2 | Functional Specification v1.5 | Covered | FR-008; Story 2 sc. 1 | - |
| BRU-02 | Functional Specification v1.5 | Covered (label) | FR-012; Story 2 sc. 11 | Confirm behaviour: F-018, F-020 |
| BRU-12 | Functional Specification v1.5 | Covered for the feed | FR-013; Story 2 sc. 12 | Email quick action: F-050 |
| BRU-14 | Functional Specification v1.5 | Covered in part | FR-009 (Q4); Story 2 sc. 4 | F-025's sentiment form (A-05) |
| NFR-UX-01, 03, 04, 05, 06 | Non-Functional Specification v1.5 | Covered | FR-019, FR-024, FR-025, NFR-001; Story 3 sc. 6; Story 5 sc. 1, 2 | Independent audit: F-036 |
| NFR-UX-07 | Non-Functional Specification v1.5 | Covered | FR-021; Story 4 sc. 4 | - |
| NFR-UX-09, NFR-UX-10 | Non-Functional Specification v1.5 | Covered | FR-026 | - |
| NFR-PERF-02, NFR-PERF-11 | Non-Functional Specification v1.5 | Covered in part | FR-025, NFR-002; Story 5 sc. 5 | Load test: F-036 |
| NFR-AI-06 | Non-Functional Specification v1.5 | Covered (label) | FR-012, FR-020 | Sources on AI answers: F-028 |
| NFR-PRV-04 | Non-Functional Specification v1.5 | Covered (display) | FR-013; Story 2 sc. 12 | Column security and access logs: F-006, F-008 |
| NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-023, NFR-003 | - |
| NFR-SEC-D08 | Non-Functional Specification v1.5 | Covered (text as text) | FR-009; Story 2 sc. 4 | Content security policy: F-010 |
| NFR-INT-09, NFR-INT-10 | Non-Functional Specification v1.5 | Covered | NFR-003 | - |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | Covered | FR-023, FR-031 | - |
| SIM-DAT-01 to 03 | Integration Simulation Specification v1.5 | Covered | FR-029 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-030; Story 6 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; SYN-SEED-01; SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-029, FR-031; Story 6 | Client clearance of names: F-036 (decision 5) |
| BI-02 | Business intent 1.0 | Covered | FR-027; Story 5 sc. 7 | - |
| Design reference §1.1 (slim top bar, grouped navigation, quick create) | design-reference draft 30 Nov 2026 | Covered | FR-015, FR-016; Story 3 | Notifications and help: F-032 and others |
| Design reference §1.2, §5 decisions 1, 2 and header facts | design-reference draft 30 Nov 2026 | Covered | FR-001; Story 1 sc. 1, 2 | Position facts: Q1 |
| Design reference §1.3, §1.5 | design-reference draft 30 Nov 2026 | Covered (look) | FR-008 to FR-011; Story 2 | Timeline content: F-016, F-021; feed: F-035 |
| Design reference §2 | design-reference draft 30 Nov 2026 | Covered | FR-005, FR-010, FR-027; Story 2 sc. 8, 9; Story 5 sc. 7 | - |
| FE-12, FE-14, FE-15, FE-16 | frontend standard 2.7.0 | Covered | FR-002, FR-004, FR-006, FR-020, FR-028 | - |
| FE-19 to FE-22 | frontend standard 2.7.0 | Covered | FR-009, FR-013 | - |
| FE-26 | frontend standard 2.7.0 | Covered | FR-021 | - |
| FE-31 to FE-35 | frontend standard 2.7.0 | Covered | FR-025, NFR-002 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Every signed-in hub user (the nine FS §2.2 roles) | Sees the new header, user menu and Home (tiles only for what their role reaches, FR-040); uses the command bar and navigation; sees the families when the features that compose them are built; opens the style guide when not live. **Source**: FS §2.2; F-010 FR-006 | Unchanged: what F-006, F-010, F-013 and F-050 already allow |
| Users with edit rights on a work item | Are offered inline edit and board moves (FR-002, FR-004). **Source**: FS-ACC-02, FS-COM-05 | Unchanged; the backend decides each time (FR-028) |
| Developers of later features | Read the style guide and adoption guide; compose the families | Synthetic data only |
| Synthetic-data maintainer and tests | Rebuild the pack, sample and answer key | Synthetic data only |

No role gains a right. Hiding an action is not the control; the backend refuses what a role does not allow (FE-14; F-013 FR-017).

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Work-item summaries in headers, boards, matrices, drawers | general (as the record; hidden facts masked by the server) | Existing data, new view | Commitments name a stakeholder and an owner |
| Interaction summaries, people chips, notes in feed cards | general-personal (as the record); sentiment, stakeholder views and notes never shown when hidden | Existing data, new view | Yes; invented people only |
| Command bar entries | general (configuration) | Existing registries | No |
| Style-guide sample and answer-key entries (extended) | general; synthetic, test and demonstration only | New | References invented people |

No business table or field is added. No opinion field is shown unmasked by any pattern (FS-SOC-05; FE-22). (src: Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user, through existing F-013 read doors and record actions only | Work-item and interaction summaries for drawers, feed cards and command-bar record actions; no new operation | general, general-personal | Simulated only in this build |

No other system is touched. **Source**: integration-catalogue.yaml (SYS-006, CON-08); F-013 FR-032, FR-044.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-UX-01, 03, 04, 05, 06 | Accessibility, contrast, colour never alone, keyboard, responsive |
| NFR-UX-07 | Components take values from tokens only |
| NFR-UX-09, NFR-UX-10 | Plain English and helpful errors |
| NFR-PERF-02, NFR-PERF-11 | Page load (3 s for 95%) and front-end budgets |
| NFR-AI-06 | AI-suggested captured items labelled |
| NFR-PRV-04 | No opinion in feed previews |
| NFR-SEC-D07, NFR-SEC-D08 | Synthetic data; user text as text |
| NFR-INT-09, NFR-INT-10 | Mocks with no tenant |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Home card rows (empty until a feature registers a card; each card only for a user who may open its record, FR-041), quick-view drawer, feed card and its notification text, board, matrix, related lists, command bar record actions. Ring-fencing and residency assessment (D14) before G3; the drawer and feed card are added to the ring-fencing test pack |
| Scores, ranks, profiles or records opinion about a person | Yes | Nothing is scored or ranked. The feed pattern shows sentiment and stakeholder views about named people, masked when hidden. Privacy and automated-decision assessment (D12) to confirm or rule out profiling (REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 through existing F-013 read doors only; no new operation, so no connector or mock specification change (D11) is expected. The plan confirms |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent; no share, embed or post control (FR-013) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. F-051 shows the AI-suggested state of captured items (FR-012). The coding agent writes generator configuration and any invented sample text under WVR-002 (FR-029). Assessment: E09 check before G3 |
| Adds a licence, service or usage charge | No | No licence, service or dependency. The cost model (D13) states zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (drawer, feed card, command bar are new surfaces), REG-003 (opinion fields in feed cards), REG-004 (To confirm; sentiment pattern). The compliance owner decides applicability |
| Changes a public interface or contract | No (expected) | None expected (A-04). If the plan finds one, an ADR and a G3 change request |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | F-050's parts and pack 2.9.0 are reused | Tech lead | G3 |
| A-02 | Assumption | Due soon is within 7 days | Product owner | G2 |
| A-03 | Assumption | Families proved on the style guide only | Product owner | G2 |
| A-04 | Assumption | No new door; otherwise ADR and G3 change request | Architect | G3 |
| A-05 | Assumption | BRU-14 on F-025's form is F-025's | Product owner | G2 |
| A-06 | Assumption | Home's summary line of counts is absent until the features that supply the counts are merged; the plan names them | Product owner | G2 |
| A-07 | Assumption | Greeting hours: morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first name from the display name, none if absent | Product owner | G2 |
| A-08 | Assumption | Registering a Home card is a framework change, not a new door; otherwise ADR and G3 change request | Architect | G3 |
| P-03 | Proposal (carried from F-050 FR-049; renamed from P-01) | Under 768 CSS pixels a board or matrix opens in its table twin | Product owner | G2 |
| P-04 | Proposal (A-09) | The hero primary button "Log an interaction" shows only where the tile shows, in sentence case | Product owner | G2 |
| Q1 to Q5 | Assumed default - pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Common theme, family, primitive, trust strip, themed screen | **Proposed for the glossary** by F-050 (OI-F050-08); owner: glossary owner |
| Work item, table twin, reference date | **Proposed for the glossary**; defined in this spec's Terms paragraph |
| Stakeholder, interaction, commitment, issue, position, risk, role, sensitivity | Glossary 2.2.0 and FS 5.2 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-051 brief, 2026-12-07 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Decisions 1 to 6 | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/business-intent.md` | 1.0, 30 Nov 2026 | `4062d4989d2c` |
| `governance/baseline/design-reference.md` | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/semantics/integration-catalogue.yaml` | SYS-006, CON-08 | `1b2e5801a998` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `features.yml` | Backlog (F-051 entry) | `11669a7267aa` |
| `specs/051-design-system-families-for/review/spec-feedback-1.md` | Spec feedback 1, 7 Dec 2026 (carries the product owner decisions; the coordinator's `.sdd/coordinator/owner-decisions-2026-12-07.md` is not in this checkout) | `a69c5b167f05` |
| `governance/baseline/functional-spec.md` §9.3 header row, §9.4 S1 (rows for Story 0) | v1.5 | `40af607252ed` |
| `governance/baseline/design-reference.md` §1.1 (row for Story 0) | draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `specs/050-design-system-and-modern/evidence/before/shell-home.light.png` | F-050 before picture (the set of 36 before pictures is the comparison base) | `fa02d1ff1d0f` |
| `specs/050-design-system-and-modern/evidence/after/shell-home.light.png` | F-050 after picture (the set of 36 after pictures is the comparison base) | `0a03b9d86e1b` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec, G2 approved | `ea5835680ebf` |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` | 6 to 7 Dec 2026 | `d6fd2167a1f7` |
| `specs/050-design-system-and-modern/implementation-notes.md` | F-050 (board column rule, BRU-12, BRU-14) | `a5f6748041ee` |
| `specs/050-design-system-and-modern/analysis.md` | F-050 analysis (C4, C5, C15) | `ea7de2fc1710` |
| `governance/approvals/050-design-system-and-modern/G5.yaml` | 7 Dec 2026 (pack 2.9.0) | `e74c73b080ae` |
| `data/synthetic/config/design-system-plan.json` | F-050 case list | `5b8a75dc4309` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record). Spec feedback 1 has been applied (Story 0, FR-032 to FR-045, SC-012 to SC-015); the earlier hashes in the G2 pack are replaced. Re-approval is needed.
