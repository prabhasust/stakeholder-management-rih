# Feature Specification: Design system and modern UI theme

**Feature Branch**: `sdd/F-050`

**Created**: 2026-12-06

**Status**: Draft. F-014 has merged (commit `9362072`), so the plan may start once G2 is approved (`features.yml`, F-050 `depends_on: [F-014]`, `start_early: true`).

**Input**: User description: "Feature F-050 - Design system and modern UI theme. Create the feature with --number 50 --short-name design-system-and-modern. [...] One modern, best-in-class design system that is the hub's own. It is client-neutral and built on F-010's design tokens package [...] three kinds of work get three familiar interaction patterns, and all three are expressed in ONE common theme [...] Out of scope: New business behaviour or data; screens of features not yet merged (they adopt the patterns when built); any client's or other product's brand, names, colours, icons or layouts; the Power BI theme file (F-027); Teams packaging." The full brief is the F-050 entry in `features.yml`; the product owner's design impression is `governance/packs/050-design-system/design-impression-1.md`.

## Clarifications

### Session 2026-12-06 (specify, no person available)

Starting decisions from the brief (product owner and coordinator, 6 Dec 2026; **the product owner confirms them at G2**). They are applied as written:

- **D-01 Button case**: primary buttons stay in capitals, as FS §9.2 says, through the `button.primary.case` token. **PROPOSAL P-01** for the product owner: sentence case as the default value of that token. Applied in FR-011.
- **D-02 Typeface**: the typeface stays the system font stack; no new font file or dependency. **PROPOSAL P-02**: a self-hosted open-licence typeface, with its licence recorded, if the product owner agrees. Applied in FR-012.
- **D-03 Avatars**: no real photos of people; avatars show initials only. Applied in FR-014.
- **D-04 Token contract**: the change to `specs/010-web-app-shell/contracts/design-tokens.schema.json` needs an ADR and a G3 change request. Applied in FR-002, Governance flags.

Five questions were raised (`clarifications-pending.md`). Each carries a default that is the most restrictive, cheapest to reverse and closest to the baseline (`prompts/clarify-headless.md` step 3). None is a person's decision yet.

- Q1: Where do the plain words for "who can see this" in the trust strip come from? → A: a client setting gives one plain-words phrase for each pairing of ring-fence and sensitivity level; the strip shows the phrase for the record's own pairing, never the word "scope", a scope code or a named person, and a fixed fallback phrase where no phrase is set (assumed - pending review). Applied in FR-017.
- Q2: Who may open the living style guide page, and when? → A: any signed-in hub user, by its address only (not in the navigation), and only when the environment mode is not live; in live mode the address shows the "can't find that page" message (assumed - pending review). Applied in FR-045.
- Q3: Does F-050 save list views? → A: no. F-050 provides the views menu's look and place; saving and choosing personal views is FS-RPT-06, carried by F-027, and the menu is not shown until that feature fills it (assumed - pending review). Applied in FR-031.
- Q4: How is the comfortable or compact density chosen and kept? → A: comfortable by default; each user may switch to compact from the user menu; the choice lasts for the session on that browser and holds no personal data (assumed - pending review). Applied in FR-008.
- Q5: What does the Ctrl-K command bar search and create in this feature? → A: it brings together what merged features already register: the pages the user's roles allow (F-010 FR-029), "Go to record" and record actions (F-013 FR-044), and the quick create actions the user's role allows (F-013 FR-021). Record search is added by F-028 (assumed - pending review). Applied in FR-020.

## User Scenarios & Testing

Terms: the **common theme** is the set of tokens and shared primitives every screen uses. A **family** is one of three interaction patterns built on the common theme: the **people directory** family (people and organisations), the **work record** family (commitments, issues, positions, risks) and the **light social feed** family (interactions, correspondence, activity feed). A **token** is a named design value (FS §9.2). **Base tokens** hold raw values; **semantic tokens** say what a value is for and are what screens use; **component tokens** belong to one primitive. A **primitive** is a shared building block (FR-013). The **trust strip** is the hub's own band on every record and feed item that shows sensitivity, who can see the item, where it came from, and whether it is AI-suggested or confirmed by a person (FR-017). A **themed screen** is a screen of a merged feature after F-050 has applied the common theme and its family. A record a user **may open** is as the F-014 spec defines it. (src: FS §9.2, §9.5 @ Functional Specification v1.5; design reference §1, §3 @ draft 30 Nov 2026; F-050 brief)

### User Story 1 - Every screen feels like one calm, trustworthy product (Priority: P1)

A hub user moves from the shell to the stakeholder list, to a person's page, to an organisation's page, and back. Every screen uses the same neutral canvas, white cards, one accent colour and generous space. Colour appears only where it means something: relationship status, overdue, sensitivity and AI. The hub never looks like several products joined together.

**Source**: FS §9.1 (traits), §9.2, §9.5 @ Functional Specification v1.5; design reference §3; BI-04 @ Business intent 1.0; F-050 brief item 1.

**Why this priority**: Every later screen builds on the common theme. Without it, each feature improvises its own look, which the brief names as the problem (`governance/packs/050-design-system/CR-draft.md`, "Why").

**Independent Test**: Sign in as a seeded user in simulated mode, open every themed screen in light, dark and contrast, and check each against FR-001 to FR-012 and the contrast report.

**Acceptance Scenarios**:

1. **Given** any themed screen, **When** it is shown, **Then** the page canvas uses the neutral surface token, cards use the card surface token, and the only non-neutral colours shown are the one accent (links, the primary button, the current navigation item, the focus ring) and the meaning colours (relationship status, overdue, sensitivity, AI). **Source**: FR-001.
2. **Given** the token package, **When** a reviewer lists which tokens each primitive and screen uses, **Then** no screen or primitive uses a base token or a value of its own; each uses semantic or component tokens. **Source**: FR-002; FE-26.
3. **Given** a list of dates and counts, **When** it is shown, **Then** the digits line up in columns because dates and counts use fixed-width numerals. **Source**: FR-003.
4. **Given** the user's device or Teams is set to dark or high contrast, **When** a themed screen is shown, **Then** the dark or contrast set is used and every token pair still passes FR-006. **Source**: FR-004; F-010 FR-028.
5. **Given** the contrast report is run, **When** it ends, **Then** it lists every foreground and background token pair of every set, each with its ratio and the threshold it needs, and the build fails if any pair fails. **Source**: FR-006; NFR-UX-03.
6. **Given** a profile that sets alternative placeholder brand values, **When** the web app starts with that profile, **Then** every themed screen takes the new values with no code change. **Source**: FR-005; NFR-UX-07.
7. **Given** the user's device asks for reduced motion, **When** the Ask pane, a drawer, a preview card or an expanding feed entry opens, **Then** it appears at once with no sliding or moving. **Source**: FR-007.
8. **Given** a user picks compact density, **When** they move between themed screens in the same session, **Then** every screen is compact, and every control keeps its visible focus and its target size. **Source**: FR-008 (Q4, assumed - pending review).
9. **Given** a keyboard user tabs through any themed screen, **When** focus lands on any control, **Then** the same focus ring is shown, visible in all three sets. **Source**: FR-009; NFR-UX-05.
10. **Given** any themed view, **When** it is shown, **Then** it has at most one primary button, whose letter case is the value of `button.primary.case` (capitals), and its secondary buttons are outlined and in sentence case. **Source**: FR-011 (D-01).
11. **Given** the chart palettes on the style guide, **When** they are shown in each set, **Then** every categorical colour and sequential step carries a label, none equals a status, overdue, sensitivity or AI colour, and each passes 3:1 against the card surface. **Source**: FR-010, FR-006.
12. **Given** any themed screen loads, **When** its network requests are listed, **Then** no font file or font service is requested. **Source**: FR-012 (D-02).
13. **Given** a themed list or record page whose data is slow to arrive, **When** it loads, **Then** a skeleton in the shape of the content is shown and a screen reader is told the content is loading; when the data arrives the layout shift stays within 0.1. **Source**: FR-015.
14. **Given** every word F-050 adds (labels, trust-strip phrases, empty and error states), **When** it is reviewed, **Then** it is in second person where it addresses the user, has buttons that name the action, never says "scope" or "persona", and shows dates as "27 Nov 2026". **Source**: FR-048; FS §9.6.
15. **Given** a themed record page at under 768 CSS pixels wide, **When** it is shown, **Then** its columns stack as details, then timeline, then assistant, and forms are in one column. **Source**: FR-049; FS §9.7.

---

### User Story 2 - Trust is visible in one place on every record (Priority: P1)

A relationship owner opens a person's page. Before reading anything else they see, in one band, how sensitive the record is, who can see it in plain words, where its facts came from and whether anything on it is still an AI suggestion. The same band sits in the same place on every record and feed item in the hub.

**Source**: F-050 brief item 1 ("trust strip"); FS §9.3 ("A sensitivity badge shows on every restricted record"), §9.5 (AI label, sensitivity badge, source link), BRU-02 @ Functional Specification v1.5; NFR-AI-06, NFR-UX-04 @ Non-Functional Specification v1.5; BI-17 @ Business intent 1.0.

**Why this priority**: The hub holds information about government stakeholders under a ring fence. Users must be able to judge, at a glance, whether they may share what they see and whether a person has checked it. The trust strip is the signature that makes the theme the hub's own.

**Independent Test**: For each seeded user and each record in the answer key's trust-strip cases, open the record page and its feed or card view and compare the strip with the answer key (FR-051).

**Acceptance Scenarios**:

1. **Given** a record at level Sensitive or Ministerial – restricted, **When** its page opens, **Then** the trust strip shows the sensitivity badge with a lock icon and the level's name; a record at General shows the level's name in words. **Source**: FR-017; FS §9.3, §9.5, FS 5.4 (sensitivity levels); F-013 FR-018.
2. **Given** a record the user may open, **When** the strip is shown, **Then** it states who can see the record in the plain words the setting gives for the record's ring fence and level; it never shows the word "scope", a scope code or the name of any person. **Source**: FR-017 (Q1, assumed - pending review); FS §9.6.
3. **Given** an internal person created from the directory, **When** its page opens, **Then** the strip says the record came from the directory; for a person a user entered, the strip says it was entered in the hub. **Source**: FR-017; FS 5.2 (person `source`).
4. **Given** a captured item that holds AI-suggested values a person has not yet confirmed, **When** it is shown anywhere, **Then** the strip shows the AI label with the words "AI-suggested, not yet confirmed", and each suggested field carries the AI label beside its value; **When** a person confirms it, **Then** the label is gone and the strip says it was confirmed by a person. **Source**: FR-017, FR-018; FS §9.5 AI label, BRU-02 @ Functional Specification v1.5; baseline decision 1.
5. **Given** an unverified record, **When** its page or card is shown, **Then** the strip carries the Unverified badge in words. **Source**: FR-017; FS-REG-10; F-014 FR-024.
6. **Given** the record page, a card, a feed item, a quick-view drawer and a preview card for the same record, **When** each is shown, **Then** the trust strip shows the same facts in the same order in each. **Source**: FR-017.

---

### User Story 3 - People and organisations look like a modern people directory (Priority: P1)

An engager looks up a director-general. They search the directory, switch between a people grid and a table, narrow by organisation and owner, hover a name to see who someone is without leaving the page, open the profile with its wide header band, and use the organisation chart to see where the person sits.

**Source**: FS §9.4 S3, S4, S5, FS-REG-01, FS-REG-04, FS-REG-07, D2 @ Functional Specification v1.5; design reference §1.2, §5 (header facts); F-050 brief item 2; design impression 1 rows 4, 5.

**Why this priority**: The register (F-014) is the merged screen set that users meet first, and the people directory family is the first family the hub can prove end to end on real merged screens.

**Independent Test**: For each seeded user of the register answer key, run the directory search and filters, open each expected profile and organisation, use the organisation chart and its list view, and compare with the answer key (F-014 FR-031 and FR-051).

**Acceptance Scenarios**:

1. **Given** a person the user may open, **When** the profile opens, **Then** a wide header band shows a large initials avatar, the name, position title, organisation, relationship status (pill with icon and word), owners and the trust strip; and no more than four header facts, as design reference §5 sets for a person. **Source**: FR-023; FS §9.4 S4.
2. **Given** a person who has been seen in two roles, **When** the about panel is shown, **Then** the roles appear as chips under the heading "Roles seen", each with its count and last date, and no chip or label presents a role as the person's own property. **Source**: FR-024; D2, BRU-01, FS-REG-04.
3. **Given** an organisation with units and people, **When** the user opens its organisation chart, **Then** they can expand and collapse each unit, zoom in, zoom out and reset, select a node to bring it into focus, and see the breadcrumb path from the selected node to the top. **Source**: FR-025; FS §9.4 S5, FS-REG-07.
4. **Given** the pack's organisation that has a level the user may not open above a unit they may open, **When** the chart, the list view and the breadcrumb are shown, **Then** each is identical to the answer key's tree with the hidden level removed: no depth, gap, count or label shows that a level is missing. **Source**: FR-025; F-014 FR-020.
5. **Given** a keyboard or screen-reader user, **When** they choose the chart's list view, **Then** the list holds the same units, people and order as the chart, and every action of the chart can be done from the list. **Source**: FR-025; NFR-UX-05.
6. **Given** the stakeholder list, **When** the user switches between the people grid and the table and sets filters for organisation, owner, role seen and status, **Then** both views show the same records of the same page, and the active filters are stated in words. **Source**: FR-026; FS §9.4 S3; F-013 FR-008, FR-011.
7. **Given** any person or organisation name shown as a link anywhere in the app, **When** the user hovers over it or moves keyboard focus to it, **Then** a preview card shows that record's summary and trust strip, with any field the user may not see shown as "Hidden"; Escape closes it without moving focus. **Source**: FR-016, FR-027; FS-ACC-05.
8. **Given** an organisation's page, **When** the "People in this organisation" section is shown, **Then** it is a grid of cards, one per person the user may open, each with an initials avatar, name, position title and a status pill with icon and word. **Source**: FR-028; FS §9.4 S5; F-014 FR-004.

---

### User Story 4 - Work items show status, ownership and what happens next (Priority: P2)

When commitments, issues, positions and risks are built (F-021 to F-023, F-026), they open in a work-record page with a clear header, one obvious next action, related lists with counts, and board or matrix views. The patterns are ready now, shown in the style guide, so those features compose them instead of inventing their own.

**Source**: FS §9.4 S8 to S12, FS-COM-03, FS-COM-05, FS-RSK-01 @ Functional Specification v1.5; design reference §1.2, §5 decision 1 and header facts; F-050 brief item 3; design impression 1 rows 1, 6, 10.

**Why this priority**: The screens that use this family are not merged yet, so the family is proved on the style guide and in component tests now and on real screens when those features are built.

**Independent Test**: Open the style guide in simulated mode and exercise each work-record pattern with the pack's sample commitments and risks; compare pinning, board columns and matrix cells with the answer key (FR-051).

**Acceptance Scenarios**:

1. **Given** a commitment, issue or risk record header, **When** it is shown, **Then** it holds at most four highlight facts, those of design reference §5 for that record type, exactly one primary action and a status pill; no stage bar is shown. **Source**: FR-029; design reference §5 decisions 1 and 2.
2. **Given** a highlight fact the user may not see, **When** the header is shown, **Then** the fact shows as "Hidden" with a lock icon, never as empty. **Source**: FR-029; FS-ACC-05; F-013 FR-019.
3. **Given** a related list, **When** it is shown, **Then** its heading states the number of records it holds that the user may open, and no other. **Source**: FR-030; F-014 FR-002.
4. **Given** the commitments board, **When** it is shown, **Then** it has the columns Open, In progress, Overdue and Done, and a "Show as table" choice shows the same commitments in the same order as a table. **Source**: FR-032; FS §9.4 S8, FS-COM-05.
5. **Given** a user who may edit a commitment, **When** they move its card to another column by pointer or by keyboard, **Then** both ways are offered; a user who may not edit it is offered neither. **Source**: FR-032; FS-COM-05; F-013 FR-017.
6. **Given** the risk matrix, **When** it is shown, **Then** it is a five by five grid of likelihood (1 to 5) against consequence (1 to 5), each cell states its count in words and lists its risks, and a matching table holds the same risks. **Source**: FR-033; FS-RSK-01, FS §9.4 S11.
7. **Given** a list of work items with some overdue and some due within 7 days, **When** it is shown in any sort, **Then** the overdue items come first under a heading "Overdue", then the due-soon items under "Due soon", then the rest in the chosen sort; overdue items use the overdue colour with an icon and the word "Overdue". **Source**: FR-035; FS-COM-03, FS 5.4 (reminder 7 days before).
8. **Given** a related record in a list, **When** the user opens its quick view, **Then** a drawer shows its header, trust strip and key facts without leaving the page; focus moves into the drawer, Escape closes it, and focus returns to the item that opened it. **Source**: FR-034.
9. **Given** a work-record list in this build, **When** it is shown, **Then** no saved-views menu is shown, because no merged feature fills it; the style guide shows the menu's look with a "filled by F-027" note. **Source**: FR-031 (Q3, assumed - pending review).

---

### User Story 5 - Interactions read like a calm team feed (Priority: P2)

When interaction history, capture and the activity feed are built (F-016, F-018, F-035), interactions and correspondence appear as feed cards: who, when, a short summary that expands in place, and the people present with the role each held. The patterns are ready now, toned down for government work: no public reactions, no emoji, and AI captures clearly labelled until a person confirms them.

**Source**: FS §9.4 S6, S7, S21, FS-SOC-01 to FS-SOC-06, BRU-02, BRU-14 @ Functional Specification v1.5; design reference §1.3, §1.5, §2; NFR-PRV-04 @ Non-Functional Specification v1.5; FE-19, FE-22 @ frontend standard 2.7.0; F-050 brief item 4; design impression 1 row 9.

**Why this priority**: As for Story 4, the screens are not merged; the family is proved on the style guide and in component tests.

**Independent Test**: Open the style guide in simulated mode and exercise each feed pattern with the pack's sample interactions and captured items; compare with the answer key (FR-051).

**Acceptance Scenarios**:

1. **Given** a feed card, **When** it is shown, **Then** it shows an initials avatar and name, the type icon with a word, a relative time ("3 days ago"), a two-line summary and people chips each naming the role the person held in that interaction. **Source**: FR-036; FS §9.4 S7, D2.
2. **Given** a relative time, **When** the user hovers over it, focuses it or reads it with a screen reader, **Then** the exact date ("27 Nov 2026") and Canberra time are given. **Source**: FR-036; FS §9.6.
3. **Given** a summary longer than two lines, **When** the user chooses "Show more" by pointer or keyboard, **Then** the card expands in place and "Show less" returns it. **Source**: FR-036; design reference §1.3.
4. **Given** any feed card or record, **When** a user looks for a way to react, **Then** the only acknowledgements offered are "Noted" and "Follow"; no like, reaction or emoji control exists. **Source**: FR-038; FS-SOC-02, FS-SOC-04; design reference §1.5, §2.
5. **Given** an entry the system wrote (record created, owner changed) and one a person wrote, **When** both are shown, **Then** the system entry has a distinct look and says "System" in words, and the person's entry shows the person's avatar and name. **Source**: FR-039; design reference §1.3.
6. **Given** a captured email or calendar item not yet confirmed, **When** it is shown, **Then** it carries its source icon with the word "Email" or "Calendar" and the AI label; after a person confirms it, the AI label is gone. **Source**: FR-040; BRU-02; baseline decision 1.
7. **Given** an interaction whose stakeholder views or notes the user may not see, **When** its feed card is shown, **Then** the card shows none of the hidden fields and carries the record's sensitivity badge. **Source**: FR-041; FS-SOC-05; FE-22.
8. **Given** the composer, **When** the user starts "Log an interaction" or "Add a note", types "@" and a name, or adds an attachment, **Then** a mentions picker, an attachment preview (file name, type and size) and, for a saved email, an email preview (sender, subject, date) are shown, and user text is shown as text, never as markup. **Source**: FR-037; FS-SOC-03; NFR-SEC-D08; FE-20.

---

### User Story 6 - The shell is quick to drive by keyboard (Priority: P2)

A user presses Ctrl-K, types two letters and jumps to a page, a record or a create form. The navigation is grouped and each group collapses. The SIMULATED DATA tag is always in view, and the Ask pane slides in from the right without hiding the page.

**Source**: FS §9.3, §9.7 @ Functional Specification v1.5; design reference §1.1; F-010 FR-009, FR-010, FR-029; F-013 FR-021, FR-044; F-050 brief item 1 ("The shell").

**Why this priority**: The shell is already merged and usable; this story makes it consistent with the theme and joins the existing command, quick create and record actions in one place.

**Independent Test**: For each seeded user of the shell answer key, open the command bar and compare its pages, record actions and create actions with what F-010 FR-006, F-013 FR-021 and FR-044 allow for that user.

**Acceptance Scenarios**:

1. **Given** any page, **When** the user presses Ctrl-K, **Then** the command bar opens with focus in its box, lists in groups only the pages, record actions and create actions the user's roles allow, is announced to a screen reader, and Escape closes it and returns focus. **Source**: FR-020 (Q5, assumed - pending review).
2. **Given** a navigation group, **When** the user collapses or expands it by pointer or keyboard, **Then** its state is stated to a screen reader, and the current item stays marked by more than colour. **Source**: FR-019; F-010 FR-021.
3. **Given** the environment mode is not live, **When** any themed screen is shown in any set and density, at any width and at 200% zoom, **Then** the SIMULATED DATA tag is in view. **Source**: FR-019; F-010 FR-010; SIM-PRN-08.
4. **Given** the Ask pane is switched on by its feature, **When** it opens at 1200 CSS pixels or wider, **Then** it slides in from the right beside the page; from 768 to 1199 it overlays the page. **Source**: FR-021; FS §9.3, §9.7.

---

### User Story 7 - Later features adopt the design system by composition (Priority: P2)

A developer starting F-016 or F-021 opens the style guide in the web app and the adoption guide, picks the family for their screen and composes its components. They write no colours, sizes or spacing of their own.

**Source**: F-050 brief item 5; FE-26 @ frontend standard 2.7.0; NFR-UX-07 @ Non-Functional Specification v1.5.

**Why this priority**: The value of a design system is that the next twenty features look the same without a theme pass each.

**Independent Test**: Open the style guide in light, dark and contrast and in both densities; check that every token, primitive and family pattern is present and uses only pack data; read the adoption guide against FR-044.

**Acceptance Scenarios**:

1. **Given** the style guide page in simulated mode, **When** it opens, **Then** it shows every token (name, set and value), every primitive, every family pattern and every pattern of Story 10 (title row, chips, quick links, profile card, count tiles, grouped sections with trend chart, tabs, assistant look, conversation list, dashboard style), each in light, dark and contrast and in both densities, with its empty state, the note naming the feature that fills it, and the SIMULATED DATA tag. **Source**: FR-045, FR-053 to FR-063.
2. **Given** the style guide, **When** its content is checked against the pack, **Then** every name, organisation and text on it comes from the pack's style-guide sample, and none was written by hand. **Source**: FR-045, FR-052.
3. **Given** the environment mode is live, **When** a user opens the style guide's address, **Then** they see the "can't find that page" message and nothing of the style guide. **Source**: FR-045 (Q2, assumed - pending review); F-010 FR-013.
4. **Given** the adoption guide, **When** a developer reads it, **Then** it names the family for each screen S1 to S21 that is not yet built, the components to compose, the tokens to use and the accessibility rules each component already meets. **Source**: FR-044.

---

### User Story 8 - The theme is proved, not claimed (Priority: P1)

Before G5 the reviewer sees a contrast report, accessibility results, performance results and before-and-after screenshots for every themed screen, all from simulated mode on synthetic data, and every earlier acceptance test of the shell, framework and register still passes.

**Source**: NFR-UX-01, 03, 04, 05, 06, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-35 @ frontend standard 2.7.0; F-050 brief item 5 ("Evidence").

**Why this priority**: The constitution and A6 require evidence; a theme pass can silently break merged behaviour or budgets.

**Independent Test**: Run the contrast report, the accessibility checks, the page performance test and the F-010, F-013 and F-014 suites in simulated mode; collect the screenshots.

**Acceptance Scenarios**:

1. **Given** the themed web app, **When** the F-010, F-013 and F-014 behaviour tests run, **Then** every one passes with no change to what it asserts about behaviour. **Source**: FR-042.
2. **Given** every themed screen and the style guide, **When** the accessibility checks run, **Then** each passes the keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss. **Source**: FR-046; NFR-UX-01, NFR-UX-05.
3. **Given** the themed screens in simulated mode, **When** the page performance test runs, **Then** 95% of page loads finish within 3 seconds, and main content time, response to input and layout shift are measured and reported against 2.5 seconds, 200 milliseconds and 0.1. **Source**: FR-046; NFR-PERF-02, NFR-PERF-11; FE-31, FE-32.
4. **Given** each themed screen, **When** the G5 pack is prepared, **Then** it holds a screenshot before and after the theme, in light, dark and contrast, each with synthetic data and the SIMULATED DATA tag, and a screenshot of each pattern of Story 10 listed against its requirement FR-053 to FR-063. **Source**: FR-046.

---

### User Story 9 - Every case can be tested from the synthetic data pack (Priority: P1)

A tester runs any F-050 test and gets its records and expected results from the pack and answer key, never from data written by hand.

**Source**: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SAF-01, SYN-GEN-03 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5; F-050 brief ("Test data").

**Why this priority**: Repository rule: synthetic data only, generated, with an answer key.

**Independent Test**: Run the pack generator twice with the same configuration; compare the outputs byte for byte; check each case of FR-050 is present with an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the generator, **When** it runs twice with the same configuration and seed, **Then** the pack, the style-guide sample and the answer key are identical. **Source**: FR-050 to FR-052; SYN-SEED-01.
2. **Given** a case FR-050 lists, **When** the pack is checked, **Then** the case is present and has an answer-key entry, and every person in it is from the invented cast with simulation-domain addresses only. **Source**: FR-050, FR-051; SYN-SAF-01.

---

### User Story 10 - The record page has the product owner's patterns, in the hub's own look (Priority: P2)

A relationship owner opens a person's page and sees one calm page: a title row with one action, topic and role chips, a quick-link row, a profile card, a row of count tiles, grouped sections with a small trend chart, and an assistant column. A developer finds each of these as a ready component. Nothing on the page scores a person, predicts an outcome, shows a photo or uses colour as decoration.

**Source**: `governance/packs/050-design-system/design-impression-1.md` (the product owner's reference, 6 Dec 2026) rows 1 to 10 and "Patterns NOT to take"; design reference §2, §5 decision 1 @ draft 30 Nov 2026; FS §9.4 S1, S4, S5 to S12, S14, §9.5 @ Functional Specification v1.5; F-050 brief; spec feedback 1.

**Why this priority**: The product owner gave this impression as the outcome they want. Each row must be testable, or it will be lost between the spec and the build. The patterns are presentation only: no new data or behaviour. Where a merged feature gives a pattern no data, the slot shows its empty state and names the feature that will fill it.

**Independent Test**: Open the style guide (FR-045) in simulated mode with each pattern below and the pack's cases (FR-050); compare with the answer key (FR-051). For the merged person and organisation pages, open them as the seeded users of the register answer key.

**Acceptance Scenarios** (common theme, people directory, work record and social feed families as named in each):

1. **Record title row (common).** **Given** any record page, **When** it is shown, **Then** its title row holds a back link, the record's name and its record type in words, at most one primary action and a "more" menu, and the sensitivity lock is shown in the trust strip, not in the title row; **When** the page offers no action the user's role allows, **Then** the primary action is absent, not disabled. **Source**: FR-053.
2. **Topic and role chips (common).** **Given** a record with topics and roles seen, **When** its page is shown, **Then** they appear as chips under the record name, and a role chip names the interaction role with its count and is never shown as the person's own property; **Given** a user whose role may not add a chip, **Then** no "Add" control is shown, and the backend refuses an add made without the control. **Source**: FR-054; D2.
3. **Quick-link row (common).** **Given** a record page in a build where F-021 (Next steps), F-030 (Brief me), F-035 (Feed) and F-024 (Documents) are not merged, **When** the page is shown, **Then** the row shows none of the four links and no disabled link; **Given** a link's feature is merged, **Then** that link alone is shown and opens that feature's view for this record; **Given** the style guide, **Then** it shows all four links with the note naming each carrier. **Source**: FR-055.
4. **Profile card (people directory).** **Given** a person the user may open, **When** the profile card is shown, **Then** it shows an initials avatar (never a photo), the name, position title and organisation, then a row of round quick-action icons for log interaction, email and follow, each with an accessible name, then key facts; **Given** an action whose feature is not merged or whose right the user lacks, **Then** that icon is absent, not disabled. **Source**: FR-056; D-03.
5. **Count tiles (work record, people directory).** **Given** a person, organisation or work-record page with counts, **When** the tile row is shown, **Then** it holds at most four tiles, each a number and a label (for example days since last contact, open commitments, overdue, interactions this quarter) on the neutral card surface; **Given** a tile whose number carries a status (overdue, due soon), **Then** it uses that status's colour with its icon and word, for example the overdue colour, an icon and the word "Overdue"; **Given** any tile, **Then** it shows a count or a day count only, with no score, grade, rating or probability about a person or relationship. **Source**: FR-057.
6. **Grouped sections with trend chart (common).** **Given** a record page, **When** a section is shown, **Then** it has an icon and a title, can be collapsed and expanded by pointer and keyboard with its state announced, and holds label-and-value pairs in two columns; **Given** a series exists (for example interactions per month), **Then** a small trend chart in the chart palette tokens sits beside the facts, has a table equivalent a screen reader can reach, and uses no colour alone; **Given** no series exists, **Then** no chart is shown. **Source**: FR-058; FR-010.
7. **Tabs (common).** **Given** a record page, **When** it is shown, **Then** it offers tabs from Summary, Details, Roles seen, Timeline, Commitments and Documents, and a tab whose feature is not merged is absent, not disabled; the arrow keys move between tabs. **Source**: FR-059.
8. **Assistant column and Ask pane look (common, AI).** **Given** the Ask pane or assistant column is switched on by its feature, **When** it is shown, **Then** it shows suggested questions as chips, each answer in a card with the AI label and at least one source link, and suggested next actions as chips; **When** the user chooses a next action, **Then** a draft opens for a person to review and nothing is sent or saved by the assistant; **Given** no answer yet, **Then** the empty state is one sentence and one action; **Given** the assistant is unavailable, **Then** an error message says what happened and what to do next, and the page still works. **Source**: FR-060.
9. **Conversation list (social feed).** **Given** a list of conversations, **When** it is shown, **Then** each row has an initials avatar, a name, a one-line preview and a relative time, with the exact date and Canberra time on hover, on focus and to a screen reader, and an unread mark that is an icon with the word "Unread" for a screen reader; **Given** a preview of a record or field the user may not see, **Then** the preview shows no hidden content. **Source**: FR-061.
10. **Home and dashboard style (work record).** **Given** a dashboard page, **When** it is shown, **Then** headline counts sit above a chart, and any table beneath it shows each status as a pill with colour, icon and word; **Given** a Home page not yet built, **Then** the style guide shows the look only, and the Home content carrier stays open. **Source**: FR-062.
11. **Not to take (all families).** **Given** any themed screen or the style guide, **When** it is searched for the following, **Then** none is found: a stage bar (the status pill only); a deal probability, "chances of closing", next-best-offer or campaign metric; a photo of a person; a multi-colour tile used as decoration (colour on a tile appears only where its number carries a status); a score, grade or rating of a person or relationship. **Source**: FR-063.

---

### Edge Cases

- A person's name has one word, a hyphen or an apostrophe: the avatar shows the initials FR-014 sets (one letter for one word; the first letter of each part around a hyphen counts as one word), and the full name is the accessible name. The pack holds each case (FR-050).
- A name is too long for its place in a card, chip, header or preview: it is shortened with the full value available on focus and to a screen reader (F-013 FR-037).
- A preview card is asked for a record that was archived or that the user may no longer open since the page loaded: the card shows "We can't find that record. It may have been removed, or the address may be wrong." and nothing of the record (F-013 FR-020).
- A touch screen has no hover: tapping a name follows its link, and the preview card is not shown (FR-016).
- A client profile sets a brand value that fails contrast: the contrast report fails and names the pair; the value is not kept (FR-006; F-010 FR-019).
- Windows forced colours (high contrast) is on: every status, overdue, sensitivity and AI signal stays readable because each has an icon and a word (NFR-UX-04).
- A board column or matrix cell holds more items than fit: the column or cell is paged or links to the matching table; the hub never loads an unbounded set (F-013 FR-008; FE-12).
- An organisation chart is deep or wide: nodes below the first level start collapsed (**Proposal**), and the list view is always complete for the records the user may open.
- An item has several sources (an interaction captured from an email and edited by a person): the trust strip names the first source and states that a person confirmed it (FR-017).
- A record's sensitivity rises while a user is looking at it: the next load shows the new level; access stays decided by the backend (FE-14).
- Ctrl-K is pressed while focus is in a text field: the command bar still opens; Escape returns focus to that field with its text unchanged.
- At phone width (under 768 CSS pixels) a board, matrix or organisation chart is shown: it opens in its table or list view by default (**Proposal**; FS §9.7 "Forms in one column").

## Requirements

### Functional Requirements

**Common theme: tokens**

- **FR-001**: Every themed screen MUST use a neutral page canvas, white (light set) cards, one accent colour and generous space. A non-neutral colour MUST be used only for: the accent (links, the primary button, the current navigation item, the focus ring) and the meaning colours (relationship status, overdue, sensitivity and AI). No colour is used as decoration. (src: FS §9.1 traits, FS §9.2 @ Functional Specification v1.5; design reference §3, §1.1; design impression 1 "Patterns NOT to take"; F-050 brief item 1)
- **FR-002**: The token set MUST have three tiers: base tokens (raw values), semantic tokens (what a value is for; screens use these) and component tokens (one primitive's values, drawn from semantic tokens). Screens and primitives MUST NOT use a base token or a value of their own. The FS §9.2 token names that F-010 FR-017 set MUST stay as semantic tokens with the same names, so nothing merged breaks. The change to the token contract (`specs/010-web-app-shell/contracts/design-tokens.schema.json`) MUST go through an ADR and a G3 change request (D-04). (src: FS §9.2 @ Functional Specification v1.5; NFR-UX-07 @ Non-Functional Specification v1.5; FE-26 @ frontend standard 2.7.0; F-010 FR-017; AGENTS.md "schema changes ... need an ADR and a G3 change request")
- **FR-003**: The token set MUST add: a type scale whose body size is 14 to 16 px (FS §9.2 `font.size.body`), with fixed-width numerals for dates and counts; exactly three elevation levels; a set of radius sizes that includes `radius.card`; motion durations and easing; a comfortable and a compact density; a focus ring; a categorical chart palette and a sequential chart palette (FR-010); and spacing on the 8 px grid of `space.unit`. (src: FS §9.2 @ Functional Specification v1.5; F-050 brief item 1)
- **FR-004**: Every token MUST have a value in each of the light, dark and contrast sets. The set in use MUST follow the user's device or Teams setting, as F-010 FR-028 does today. (src: FS §9.2 "applied to ... the Teams tab" @ Functional Specification v1.5; NFR-UX-02, NFR-UX-07 @ Non-Functional Specification v1.5; F-010 FR-028)
- **FR-005**: Every token value MUST be a neutral placeholder, marked as a placeholder, until the design lead records the client's brand values as settings. No value MAY be taken from a real organisation's or another product's brand, site or screenshots. Applying a brand MUST need settings only, proved by a brand switch test that starts the web app with a second placeholder profile and shows every themed screen in its values with no code change. (src: FS §9.1 cautions 1 and 2 @ Functional Specification v1.5; NFR-UX-07 @ Non-Functional Specification v1.5; design reference §2; BI-02 @ Business intent 1.0; F-010 FR-018)
- **FR-006**: The contrast report MUST check every foreground and background pair of tokens that any themed screen, primitive or family pattern uses, in each of the three sets and both densities, including component tokens, the focus ring against the colours next to it, and each chart colour against the card surface. Text MUST reach at least 4.5:1, and large text and interface parts at least 3:1. The report MUST list each pair with its ratio and threshold, and the build MUST fail if any pair fails. Where white text on `color.brand.primary` fails, `color.brand.dark` MUST be used for buttons. (src: NFR-UX-03 @ Non-Functional Specification v1.5; FS §9.2 rules @ Functional Specification v1.5; F-010 FR-019)
- **FR-007**: When the user's device asks for reduced motion, no element MAY slide, move, zoom or shimmer: panes, drawers, preview cards, expanding entries and skeletons MUST appear or change at once. No information MAY depend on seeing a motion. (src: NFR-UX-01 @ Non-Functional Specification v1.5 (WCAG 2.1 AA); F-050 brief item 1 "motion that honours reduced motion")
- **FR-008**: Every themed screen MUST offer a comfortable density (the default) and a compact density. The user MUST be able to switch from the user menu; the choice MUST last for the session on that browser and hold no personal data (Q4, assumed - pending review). Compact density MUST keep every control's visible focus and MUST NOT make any interactive target smaller than the size the plan sets for comfortable density's controls in a dense table row. (src: F-050 brief item 1; NFR-UX-05 @ Non-Functional Specification v1.5; F-010 FR-023 (session-only choice))
- **FR-009**: Every focusable element MUST show the one focus ring token, visible in all three sets, with at least 3:1 contrast against the colours next to it. (src: NFR-UX-05, NFR-UX-03 @ Non-Functional Specification v1.5; FE-27)
- **FR-010**: The categorical and sequential chart palettes MUST each have a value in all three sets, MUST NOT reuse the status, overdue, sensitivity or AI colours, and MUST be documented for F-025 and F-027. **Proposal P-03**: eight categorical colours and a five-step sequential palette (five steps matching the 1 to 5 likelihood and consequence scales of FS-RSK-01). A chart MUST never use colour as its only signal: every series or step also has a label. (src: FS §9.2 "Tokens are held in one package and applied to the web app, the Power BI theme ...", FS §9.8, FS-RSK-01 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 brief item 1)
- **FR-011**: The primary button MUST take its letter case from `button.primary.case`, whose value is capitals (D-01; **Proposal P-01**: sentence case). A view MUST show at most one primary button. Secondary buttons are outlined and in sentence case. (src: FS §9.2 `button.primary.case`, FS §9.5 Primary button, Secondary button @ Functional Specification v1.5; D-01)
- **FR-012**: `font.family` MUST be the system font stack. No font file, font service or new dependency MAY be added (D-02; **Proposal P-02**: a self-hosted open-licence typeface with its licence recorded, only if the product owner agrees). (src: FS §9.2 `font.family` "Site typeface if licensed; fallback Segoe UI" @ Functional Specification v1.5; FE-25 @ frontend standard 2.7.0; D-02)

**Common theme: shared primitives**

- **FR-013**: The web app MUST provide one shared implementation of each primitive, used by all three families with no family-specific restyling: avatar, chip, status pill, sensitivity badge, AI label, source link, card, record header, tabs, empty state, error state, skeleton loading state and hover preview card. Each MUST keep the FS §9.5 rules: status pill with colour, icon and word; role chip neutral, several allowed; AI label a small "AI" tag with icon, beside a field's value until confirmed; sensitivity badge with lock icon and level name; source link an icon that opens the source record or document; card with title, one sentence, a metadata row and an **Open** link; empty state one sentence and one action; error message saying what happened and what to do next. (src: FS §9.5 @ Functional Specification v1.5; NFR-UX-04, NFR-UX-10 @ Non-Functional Specification v1.5; F-013 FR-014, FR-035)
- **FR-014**: The avatar MUST show initials only: the first letter of the first word and of the last word of the person's name, or one letter for a one-word name. It MUST NEVER show a photo or image of a person, even when a source offers one (D-03). Its background MUST be neutral, never a colour per person. Beside a visible name it MUST be hidden from screen readers; alone, its accessible name MUST be the full name. (src: D-03; F-050 brief items 1, 2; design impression 1 row 4; FR-001)
- **FR-015**: The skeleton loading state MUST show the shape of the content it stands for, MUST tell a screen reader the content is loading, and MUST NOT move the page when the content arrives by more than the layout-shift budget of FR-046. (src: FS §9.5 @ Functional Specification v1.5; FE-13, FE-32 @ frontend standard 2.7.0; F-013 FR-014)
- **FR-016**: The hover preview card MUST open when a pointer rests on, or keyboard focus moves to, any person or organisation name the app shows as a link to that record. For a person it MUST show the avatar, name, position title, organisation, status pill and primary owner; for an organisation its name, organisation type, parent organisation and status pill; and in both the trust strip (FR-017). It MUST show only what the backend returns for that user, with a field the user may not see shown as "Hidden" with a lock icon. It MUST stay open while the pointer is over it, close with Escape without moving focus, and never cover the name that opened it. On a touch screen, a tap follows the link and the card is not shown. It MUST ask the backend only for the fields it shows, through an existing read door. (src: FS-ACC-03, FS-ACC-04, FS-ACC-05, FS §9.8 "screens ask only for the fields they show" @ Functional Specification v1.5; NFR-UX-01, NFR-UX-05 @ Non-Functional Specification v1.5; FE-14, FE-15; F-013 FR-019, FR-020, FR-032; F-050 brief item 2)
- **FR-017**: Every record page, card, feed item, quick-view drawer and preview card MUST show the trust strip in the same place in its layout, holding in this order: (a) **sensitivity**: the sensitivity badge (lock icon and level name) for Sensitive and Ministerial – restricted, and the level name in words for General; (b) **who can see it**: the plain-words phrase that a client setting gives for the record's ring fence and level, or, where no phrase is set, "Only people with access to these records can see this." It MUST NEVER show the word "scope", a scope code or a person's name (Q1, assumed - pending review); (c) **where it came from**: the record's source in words with its icon ("Entered in the hub", "From the directory", "From an email", "From a calendar meeting", "Imported"), with a source link where a source record or document exists that the user may open; (d) **checked by a person**: "AI-suggested, not yet confirmed" with the AI label while any value is AI-suggested and unconfirmed, otherwise "Confirmed by a person" or "Entered by a person", and the Unverified badge in words while the record is unverified. It MUST NOT name who confirmed the record. (src: FS §9.3 "A sensitivity badge shows on every restricted record", FS §9.5, FS §9.6 ("'scope' is never shown to users"), FS 5.2 (person `source`, verified), FS 5.4 (sensitivity levels), FS-REG-10, BRU-02 @ Functional Specification v1.5; NFR-AI-06, NFR-UX-04 @ Non-Functional Specification v1.5; FE-16; BI-17 @ Business intent 1.0; F-013 FR-018; F-014 FR-024 and DEC-F014-13; F-050 brief item 1)
- **FR-018**: Every field whose value is AI-suggested and not yet confirmed MUST carry the AI label beside its value; confirming the record MUST remove it. Nothing AI-suggested MAY be shown as confirmed. (src: FS §9.5 AI label, BRU-02 @ Functional Specification v1.5; NFR-AI-06 @ Non-Functional Specification v1.5; baseline decision 1)

**Common theme: shell**

- **FR-019**: The shell (F-010) MUST take the common theme: a slim header, the left navigation grouped as FS §9.3 groups it with each group collapsible by pointer and keyboard and its state announced, the current item marked by more than colour, and the SIMULATED DATA tag in view on every page, in every set and density, at every width of FS §9.7 and at 200% zoom, whenever the mode is not live. No F-010 rule on what is shown, to whom or when MAY change. (src: FS §9.3, §9.7 @ Functional Specification v1.5; design reference §1.1; SIM-PRN-08 @ Integration Simulation Specification v1.5; FE-30; F-010 FR-006, FR-010, FR-021, FR-023)
- **FR-020**: Ctrl-K MUST open one command bar for search and quick create that lists, in named groups, only: the pages the user's roles allow (F-010 FR-029), "Go to record" and the record actions the backend allows on the current record (F-013 FR-044), and the quick create actions a merged feature has registered and the user's role allows (F-013 FR-021). Choosing an entry MUST run the same action as its button. It MUST be operable by keyboard alone, announced to a screen reader, close with Escape and return focus. Record search is added by F-028 (Q5, assumed - pending review). (src: design reference §1.1 "global search, quick create (+)"; FS §9.3 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; F-010 FR-029; F-013 FR-021, FR-044; F-050 brief item 1)
- **FR-021**: The Ask pane frame MUST slide in from the right on any page and keep the page in view at 1200 CSS pixels or wider, and overlay the page from 768 to 1199. It MUST NOT be shown until its feature (F-028) switches it on (F-010 FR-009). Focus MUST move into it on opening and return on closing. (src: FS §9.3 Ask pane, FS §9.7 @ Functional Specification v1.5; F-010 FR-009; F-050 brief item 1)

**People directory family**

- **FR-022**: The people directory family MUST be used for people and organisations (S3, S4, S5) and offered for F-015 and later features. (src: FS §9.4 S3 to S5 @ Functional Specification v1.5; F-050 brief item 2)
- **FR-023**: A person's profile MUST open with a wide header band: a large initials avatar, name, position title, organisation (a link with a preview card), relationship status as a pill (the record's own status until F-025 adds relationship status, F-014 A-03), owners, and the trust strip; and the person's header facts of design reference §5 (organisation, position title, relationship owner, last interaction), at most four, a fact the user may not see shown as "Hidden". An organisation's page MUST use the same band with a type icon in place of the avatar and the organisation header facts of design reference §5 that a merged feature supplies (relationship owner, relationship status, last interaction; priority when F-025 adds it). (src: FS §9.4 S4, S5 @ Functional Specification v1.5; design reference §1.2, §5 decision 2 and header facts; F-014 FR-001, FR-003, FR-004, A-03; F-050 brief item 2)
- **FR-024**: The profile MUST have an "About" panel of key facts and a "Roles seen" panel in which each role is a chip with its count and last date (F-014 FR-016). No label, chip or layout MAY present a role as the person's own property; on an interaction, each person's chip MUST name the role held in that interaction. (src: D2, BRU-01, FS-REG-04 @ Functional Specification v1.5; AGENTS.md "Domain primer"; F-014 FR-016)
- **FR-025**: An organisation's hierarchy MUST be shown as an interactive organisation chart of units and people: each node expands and collapses; the user can zoom in, zoom out and reset; selecting a node brings it into focus and marks it in more than colour; a breadcrumb shows the path from the selected node to the top. A list view MUST hold the same units, people and order, and every chart action MUST be possible from it by keyboard and screen reader. The chart, list and breadcrumb MUST follow F-014 FR-020: a level the user may not open is removed with no depth, gap, count or label left. (src: FS-REG-07, FS §9.4 S5 @ Functional Specification v1.5; NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5; F-014 FR-018 to FR-020; F-050 brief item 2)
- **FR-026**: The stakeholder list MUST offer a people grid and a table, showing the same records of the same page (F-013 FR-008), and faceted filters for organisation, owner, role seen and status, grouped by facet, with the active filters stated in words and **Clear filters** (F-013 FR-011). A grid card MUST show the initials avatar, name, position title, organisation, status pill, last contact and owner. (src: FS §9.4 S3 @ Functional Specification v1.5; F-013 FR-008, FR-011; F-014 FR-001; F-050 brief item 2)
- **FR-027**: Every person or organisation name the app shows as a link, on any screen, MUST offer the hover preview card of FR-016. (src: F-050 brief item 2)
- **FR-028**: An organisation's "People in this organisation" section MUST be a grid of cards, one per person the user may open, each with an initials avatar, name, position title and status pill with icon and word, paged as F-013 pages lists. (src: FS §9.4 S5 @ Functional Specification v1.5; F-013 FR-008, FR-009; F-014 FR-002, FR-004; F-050 brief item 2)

**Work record family**

- **FR-029**: A work-record page (commitment, issue, position, risk) MUST have a record header with a highlights panel of at most four facts, those design reference §5 sets for the record type (issue: status, owner, priority, next review date; commitment: due date, status, owner, stakeholder it was made to; risk: rating, status, owner, next review date), exactly one primary action, and status as a pill. No stage bar MAY be shown. A fact the user may not see MUST show as "Hidden". (src: design reference §1.2, §5 decisions 1 and 2 and header facts; FS §9.5, FS-ACC-05 @ Functional Specification v1.5; F-013 FR-016, FR-019; F-050 brief item 3)
- **FR-030**: Related lists MUST state in their heading the number of records they hold that the user may open, and no other. Tables MUST be compact and sortable (F-013 FR-010). Inline edit MUST be offered only where the backend says the user may edit that record (F-013 FR-017, FR-022). (src: FS-ACC-02, FS-ACC-03 @ Functional Specification v1.5; F-013 FR-010, FR-017, FR-022; F-014 FR-002; F-050 brief item 3)
- **FR-031**: Each work-record list MUST keep a place for a saved-views menu, styled by the theme. Saving and choosing personal views is FS-RPT-06, carried by F-027; the menu MUST NOT be shown until that feature fills it (Q3, assumed - pending review). (src: FS-RPT-06, FS §9.8 @ Functional Specification v1.5; F-013 FR-011; F-050 brief item 3)
- **FR-032**: The family MUST provide a board view whose columns a screen sets (commitments: Open, In progress, Overdue, Done) with a "Show as table" choice that shows the same records in the same order. A card MUST show its title, owner avatar and name, due date and status pill. Moving a card between columns MUST be offered by pointer and by keyboard only where the backend says the user may edit that record; what a move changes is decided by the owning feature (F-021). (src: FS §9.4 S8, FS-COM-05, FS-ACC-02 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5; F-013 FR-017; F-050 brief item 3)
- **FR-033**: The family MUST provide a risk matrix view: a five by five grid of likelihood (1 to 5) against consequence (1 to 5), each cell stating its count in words and listing its risks, the cells shaded from the sequential palette with each rating also stated in words, and a matching table holding the same risks. How a rating is worked out is F-023's (configurable matrix, FS-RSK-01). (src: FS §9.4 S11, FS-RSK-01, FS 5.2 (risk likelihood 1–5, consequence 1–5) @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 brief item 3)
- **FR-034**: The family MUST provide a quick-view drawer that opens a related record's header, trust strip and key facts without leaving the page, with a link to open the full record. Focus MUST move into the drawer, Escape MUST close it, and focus MUST return to the item that opened it. It MUST show only what the backend returns for that user. (src: F-050 brief item 3; NFR-UX-05 @ Non-Functional Specification v1.5; FE-14, FE-15)
- **FR-035**: In every work-record list, overdue items MUST come first under the heading "Overdue", then items due within 7 days under "Due soon", then the rest in the chosen sort. Overdue items MUST use the overdue colour with an icon and the word "Overdue" in every view. Which records count as open and overdue is decided by the owning feature (F-021 to F-023, F-026); the 7-day window is the first commitment reminder of FS 5.4 (A-03). (src: FS-COM-03 ("overdue items show red in all views"), FS 5.4 (commitment reminder "7 days before"), FS-NOT-01, FS §9.4 S1 ("Due soon") @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 brief item 3)

**Light social feed family**

- **FR-036**: A feed card MUST show: an initials avatar and name of who wrote it (or "System", FR-039); the type icon with a word; a relative time ("3 days ago") whose exact date ("27 Nov 2026") and Canberra time are given on hover, on focus and to a screen reader; a two-line summary that expands in place with "Show more" and "Show less" by pointer and keyboard; people chips each naming the role held in that interaction; the trust strip; and a status pill where the entry has one. (src: FS §9.4 S7, S21, FS §9.6, D2 @ Functional Specification v1.5; design reference §1.3; F-050 brief item 4)
- **FR-037**: The family MUST provide a composer at the top of a timeline or feed with "Log an interaction" and "Add a note", a mentions picker, attachment previews (file name, type, size), email previews (sender, subject, date) and threaded notes under an entry. User text MUST be shown as text, never as markup. What is saved, who is notified and who may mention whom is decided by the owning feature (F-016, F-018, F-035); the composer MUST NOT be shown until that feature switches it on and the user's role allows it. (src: FS §9.4 S6, S7, FS-SOC-03 @ Functional Specification v1.5; design reference §1.3, §1.5; NFR-SEC-D08 @ Non-Functional Specification v1.5; FE-20; F-050 brief item 4)
- **FR-038**: The only acknowledgements the family offers MUST be "Noted" and "Follow". It MUST have no like, reaction or emoji control, so none can appear on any record, sensitive or not. Sentiment MUST NEVER be shown by an emoji or colour alone: it is an icon and a word from the FS 5.4 scale, and a sentiment the user may not see is shown as "Hidden". (src: FS-SOC-02, FS-SOC-04, FS-SOC-05, FS 5.4 (sentiment scale), BRU-14 @ Functional Specification v1.5; design reference §1.5, §2; NFR-UX-04 @ Non-Functional Specification v1.5; F-050 brief item 4)
- **FR-039**: An entry the system wrote (for example record created, owner changed) MUST look different from an entry a person wrote and MUST say "System" in words; a person's entry shows their avatar and name. (src: design reference §1.3; F-050 brief item 4)
- **FR-040**: A captured email or calendar item MUST carry its source icon with the word "Email" or "Calendar" and the AI label until a person confirms it. (src: FS §9.4 S2, BRU-02 @ Functional Specification v1.5; baseline decision 1; F-050 brief item 4 (F-017, F-018))
- **FR-041**: A feed card, its preview and any notification text built from it MUST NOT show a hidden field (sentiment, comments, stakeholder views, notes) or opinion about a named person, MUST carry the record's sensitivity badge, MUST appear only for a record the user may open, and MUST offer no way to share outside the hub. (src: FS-SOC-01, FS-SOC-05, FS-SOC-06, BRU-12 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; FE-19, FE-21, FE-22)

**Apply and prove**

- **FR-042**: F-050 MUST apply the common theme and the matching family to every screen merged so far: the shell (F-010, every page and state, including the sign-in pages, the "can't open", "can't find", "not ready yet" and error pages, and the privacy notice), the record framework (F-013 building blocks and its proving screens) and the register (F-014: list, person and organisation pages, forms, tree, people list, owners, duplicate warning, archive and confirm). It MUST change no behaviour: every F-010, F-013 and F-014 behaviour test MUST pass with no change to what it asserts about behaviour. (src: F-050 brief item 5; F-050 brief "Out of scope: New business behaviour or data")
- **FR-043**: Each family MUST be provided as reusable components in the F-013 framework, so that a later feature adopts it by composition. No component MAY hold a colour, size or spacing that is not a token. (src: FE-26 @ frontend standard 2.7.0; NFR-UX-07 @ Non-Functional Specification v1.5; F-050 brief item 5)
- **FR-044**: A short adoption guide MUST name, for each screen S1 to S21 not yet built, its family and the components to compose; the tokens to use; what a feature must not restyle; and the accessibility rules each component already meets and which remain the feature's. (src: FS §9.4 @ Functional Specification v1.5; F-050 brief item 5)
- **FR-045**: The web app MUST include a living style guide page, with no new tool or dependency, showing every token (name, set, value), every primitive, every family pattern and every pattern of FR-053 to FR-063 (each with its empty state and, where a feature fills it, the carrier named), in light, dark and contrast and in both densities, with the SIMULATED DATA tag. Its content MUST come only from the pack's style-guide sample (FR-052). It MUST be open to any signed-in hub user by its address only, MUST NOT be in the navigation, and MUST be reachable only when the environment mode is not live; in live mode its address MUST show the "can't find that page" message (Q2, assumed - pending review). (src: F-050 brief item 5; NFR-SEC-D07 @ Non-Functional Specification v1.5; FE-30; F-010 FR-010, FR-013)
- **FR-046**: The evidence for G5 MUST hold: the contrast report (FR-006); accessibility checks of every themed screen and the style guide (keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom, 320 CSS pixels wide; WCAG 2.1 level AA); a page performance test in simulated mode showing 95% of page loads within 3 seconds, and measuring and reporting main content within 2.5 seconds, response to input within 200 milliseconds and layout shift of 0.1 or less (binding once NFR-PERF-11 and FE-32 are confirmed, as F-013 FR-039); the first-load bundle size against the FE-33 budget set at G3; and before-and-after screenshots of each themed screen in light, dark and contrast, with synthetic data and the SIMULATED DATA tag; and one screenshot of each pattern of FR-053 to FR-063 on the style guide (or on the merged screen that shows it) in the same three sets, each listed in the G5 pack against its requirement. (src: NFR-UX-01, NFR-UX-03, NFR-UX-05, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31, FE-32, FE-33, FE-35 @ frontend standard 2.7.0; F-013 FR-039; F-050 brief item 5)
- **FR-047**: No product's or organisation's name, logo, colours, icon set, wording or exact layout MAY be used. Icons MUST come from the icon set already in the web app or be drawn for the hub. A design review against design reference §2 MUST be recorded in the G5 pack. (src: design reference §2, §5 decision 4; FS §9.1 caution 2 @ Functional Specification v1.5; BI-02 @ Business intent 1.0; F-050 brief "Out of scope")
- **FR-048**: Every word F-050 adds MUST follow FS §9.6: short sentences, second person, buttons that name the action, no "scope" or "persona"; dates as "27 Nov 2026" and times in Canberra time; plain English at about a Year 8 reading level. (src: FS §9.6 @ Functional Specification v1.5; NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; F-013 FR-036)
- **FR-049**: Every family MUST follow FS §9.7: at 1200 CSS pixels or wider the full layout; from 768 to 1199 the navigation collapses to icons and the Ask pane overlays; under 768 forms in one column and record columns stack (details, then timeline, then assistant). **Proposal**: under 768 a board, matrix or organisation chart opens in its table or list view. (src: FS §9.7 @ Functional Specification v1.5; design reference §3; NFR-UX-06 @ Non-Functional Specification v1.5; F-010 FR-023)

**Test data**

- **FR-050**: The pack MUST hold, and the generator MUST be extended to add where it does not: people with a one-word name, a hyphenated name, a name with an apostrophe and a name too long for a card; a record at each sensitivity level in each ring fence; an unverified record; an internal person from the directory; an organisation with a hidden level above a visible unit; interactions with several people each in a different role, and system entries; a captured email and a captured calendar item, each in an AI-suggested and a confirmed state; commitments in each board column, including overdue and due within 7 days of the pack's reference date; a person page with a count for each count tile (including an overdue count and a zero count), a series of interactions per month, and a person with no series; topics and roles seen for chips; a conversation list with read and unread items and one whose preview would show a hidden field; a seeded user whose role may add a chip and one whose role may not; a build state in which each of F-021, F-024, F-030 and F-035 is merged and not merged (a setting on the style guide only); risks spread across the five by five matrix; and a record with a field masked for a seeded user. Nothing MAY be written by hand. Every person MUST be from the invented cast; any new invented text the coding agent writes into the generator's configuration MUST be written under WVR-002, logged and screened as baseline decision 5 sets. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, SYN-TIM-01 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline decisions 4 and 5; WVR-002; F-050 brief "Test data")
- **FR-051**: The answer key MUST record, for each case of FR-050 and each seeded user who tests it: the expected trust strip (level, who-can-see phrase, source, checked-by-a-person state); the header facts and which are hidden; each person's initials; the pinned order of each work-record list; the board column and matrix cell of each item; the count tiles shown (number, label, status colour and word); the chips, quick links, tabs and quick-action icons shown for each seeded user and build state; the trend series and its table equivalent; the conversation rows with initials, relative time and unread mark; and the chart, list and breadcrumb for the hidden-level case. Each entry MUST name the tests that use it. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-052**: The style-guide sample MUST be produced by the pack generator from the pack, marked as simulated data, and identical across two builds from the same configuration. (src: SYN-SEED-01, SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-PRN-08 @ Integration Simulation Specification v1.5)

**Product owner's design impression: patterns (presentation only)**

These requirements carry each row of `governance/packs/050-design-system/design-impression-1.md` and its "not to take" list. They add no data, door or behaviour. Where a pattern needs data that no merged feature provides, the slot MUST show its empty state and the style guide MUST name the feature that fills it. Taking a pattern never means taking another product's name, logo, colours, icons, wording or layout (FR-047).

- **FR-053** (common; impression row 1): A record page MUST have a title row holding a back link, the record's name, its record type in words, at most one primary action and a "more" menu. The sensitivity lock MUST be shown in the trust strip (FR-017) and not in the title row. A primary action the user's role does not allow MUST be absent, not disabled. (src: design impression 1 row 1; FS §9.5 Primary button @ Functional Specification v1.5; FR-011, FR-017; F-013 FR-017)
- **FR-054** (common; row 2): Topic chips and role chips MUST be shown under the record name. A role chip MUST follow FR-024 (the role held in an interaction, with its count; never the person's own property). An "Add" chip control MUST be shown only where the backend says the user's role allows adding it; where no merged feature provides the door, the control is absent. (src: design impression 1 row 2; D2, BRU-01 @ Functional Specification v1.5; FR-024; FE-14; F-013 FR-017)
- **FR-055** (common; row 3): A record page MUST have a quick-link row with up to four links: **Next steps** (open commitments, F-021), **Brief me** (F-030), **Feed** (F-035) and **Documents** (F-024). Each link MUST be shown only where the feature behind it is merged and the user's role allows it; otherwise it MUST be absent, not disabled. (src: design impression 1 row 3; features.yml F-021, F-024, F-030, F-035; FE-14)
- **FR-056** (people directory; row 4): A person's profile card MUST show an initials avatar (FR-014), the name, position title and organisation, then a row of round quick-action icons for **log interaction**, **email** and **follow**, each with an accessible name, then key facts. An icon whose feature is not merged or whose right the user lacks MUST be absent, not disabled. No photo MAY be shown (D-03). (src: design impression 1 row 4; FR-014; FS-SOC-04 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5)
- **FR-057** (work record and people directory; row 6): Person, organisation and work-record pages MAY show a row of at most four count tiles (for example days since last contact, open commitments, overdue, interactions this quarter). A tile MUST be neutral. A tile whose number carries a status MUST use that status's colour with its icon and word. A tile MUST show a count or a day count only: no score, grade, rating or probability about a person or relationship. Which counts a page shows is decided by the owning feature. (src: design impression 1 row 6; design reference §2; FR-001, FR-013, FR-035; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-058** (common; row 7): A record page MUST offer collapsible grouped sections, each with an icon and a title, with label-and-value pairs in two columns, collapsible by pointer and keyboard with the state announced. Where a series exists, a small trend chart MUST sit beside the facts, use the chart palette tokens (FR-010), carry a label and a table equivalent for screen readers, and not rely on colour alone. Where no series exists, no chart is shown. (src: design impression 1 row 7; FR-010; NFR-UX-01, NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5)
- **FR-059** (common; row 5): A record page MUST offer tabs drawn from Summary, Details, Roles seen, Timeline, Commitments and Documents, using the shared tabs primitive (FR-013). A tab whose feature is not merged MUST be absent, not disabled. Tabs MUST be operable by arrow keys. (src: design impression 1 row 5; FR-013; NFR-UX-05 @ Non-Functional Specification v1.5)
- **FR-060** (common, AI; row 8): F-050 MUST provide the look and the components of the assistant column and the Ask pane (FR-021): suggested questions as chips; each answer in a card carrying the AI label and at least one source link; suggested next actions as chips that open a draft for a person to review. The assistant MUST NEVER send or save anything, and MUST NOT predict or score a person or relationship. The behaviour stays with F-019 and F-028. The empty state MUST be one sentence and one action ("Ask a question to get started."), and the unavailable state MUST say what happened and what to do next ("The assistant is not available right now. You can keep working. Try again later."), and the page MUST still work. (src: design impression 1 row 8; FS §9.5 AI label, empty state, error message; BRU-02 @ Functional Specification v1.5; NFR-AI-06 @ Non-Functional Specification v1.5; FR-018, FR-021; baseline decision 1)
- **FR-061** (light social feed; row 9): A conversation list MUST show, for each row, an initials avatar, a name, a one-line preview, a relative time with the exact date ("27 Nov 2026") and Canberra time on hover, on focus and to a screen reader (as FR-036), and an unread mark that is an icon, never colour alone, with the word "Unread" for a screen reader. A preview MUST NOT show a hidden field (FR-041). Its data comes from F-016, F-018 and F-024. (src: design impression 1 row 9; FS §9.4 S6, S7, S21, FS-SOC-05 @ Functional Specification v1.5; FR-036, FR-041; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-062** (work record; row 10): The Home and dashboard style MUST show headline counts above a chart, and tables with status pills (colour, icon and word). This is the look only: the content of the Home page (S1) and dashboards (S14) stays with the feature that carries them, and the Home content carrier stays open (roadmap). (src: design impression 1 row 10; FS §9.4 S1, S14 @ Functional Specification v1.5; FR-010, FR-013; roadmap `docs/roadmap.md`)
- **FR-063** (all families; "not to take"): No themed screen or style guide page MAY show: a stage bar (status is a pill only; a stage path for issue and risk lifecycles remains a **PROPOSAL** for after the pilot, for the product owner); a deal probability, "chances of closing", next-best-offer or campaign metric; a photo of a person; a multi-colour tile used as decoration; or a score, grade or rating of a person or relationship. (src: design impression 1 "Patterns NOT to take"; design reference §2, §5 decision 1; FR-001, FR-014, FR-029, FR-047)

### Non-Functional Requirements

- **NFR-001**: Every themed screen, every family pattern and the style guide MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus, never use colour as the only signal, and follow FS §9.7. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FS §9.7 @ Functional Specification v1.5)
- **NFR-002**: Themed pages MUST load within 3 seconds for 95% of requests in simulated mode; FE-32 and FE-33 are measured and reported (FR-046). The independent accessibility audit and the load test at 200 users are F-036's. (src: NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-33 @ frontend standard 2.7.0)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10 @ Non-Functional Specification v1.5)

### Key Entities

- **Design token**: a named value with tier (base, semantic, component), group (colour, type, space, radius, elevation, motion, density, focus, chart), a value per set (light, dark, contrast) and a placeholder mark. Existing (F-010), extended. **Source**: FS §9.2.
- **Contrast pair**: a foreground and background token pair, the set, the ratio and the threshold. Existing (F-010), extended. **Source**: NFR-UX-03.
- **Who-can-see phrase setting**: one plain-words phrase per ring fence and sensitivity level, a client setting with placeholder values in the UST profile. New setting; holds no personal data (Q1, assumed - pending review).
- **Density choice**: comfortable or compact, kept on the browser for the session. Not stored by the hub; holds no personal data (Q4, assumed - pending review).
- **Style-guide sample**: pack-generated synthetic records shown on the style guide. Test and demonstration material; never in live mode. **Source**: FR-052.
- **Design-system answer-key entry**: the expected results of FR-051. Test-only. **Source**: SYN-KEY-01.

No business table, field or door is added (F-050 brief "Out of scope").

## Success Criteria

### Measurable Outcomes

- **SC-001**: The contrast report lists 100% of the token pairs used by themed screens, primitives and patterns in all three sets and both densities, and 100% pass (0 failures). (src: FR-006)
- **SC-002**: 0 colour, size or spacing values outside the tokens in any primitive, family component or themed screen; 0 uses of a base token by a screen. (src: FR-002, FR-043)
- **SC-003**: A brand switch to a second placeholder profile changes 100% of themed screens with 0 code changes. (src: FR-005)
- **SC-004**: For 100% of the answer key's trust-strip cases and seeded users, the strip on every surface of FR-017 equals the answer key; 0 strips show "scope", a scope code or a person's name. (src: FR-017)
- **SC-005**: 0 photos of people anywhere; 100% of the pack's name cases show the answer key's initials. (src: FR-014)
- **SC-006**: 100% of themed screens and the style guide pass the keyboard walk-through, screen-reader, focus, reduced-motion, 200% zoom and 320-pixel checks; 0 movements remain under reduced motion. (src: FR-007, FR-046, NFR-001)
- **SC-007**: 100% of F-010, F-013 and F-014 behaviour tests pass after the theme, with 0 changes to what they assert about behaviour. (src: FR-042)
- **SC-008**: At least 95% of themed page loads in the pipeline test in simulated mode complete within 3 seconds; LCP, INP, CLS and first-load size are reported for 100% of themed screens. (src: FR-046, NFR-002)
- **SC-009**: For the hidden-level case, the organisation chart, its list view and its breadcrumb equal the answer key with 0 depth, gap, count or label differences. (src: FR-025)
- **SC-010**: In the style guide, 100% of work-record lists put overdue then due-soon items first, as the answer key orders them; 100% of board and matrix views have a matching table with the same items. (src: FR-032, FR-033, FR-035)
- **SC-011**: 0 reaction or emoji controls in the app; 0 hidden fields in any feed card or preview; 100% of unconfirmed captured items carry the AI label and source word. (src: FR-038, FR-040, FR-041)
- **SC-012**: The style guide shows 100% of tokens, primitives and family patterns, its content is 100% from the pack's sample, and it is unreachable in live mode. (src: FR-045, FR-052)
- **SC-013**: 100% of FR-050 cases are in the pack with an answer-key entry; two builds are identical; all pack safety checks pass. (src: FR-050 to FR-052)
- **SC-014**: The G5 pack holds before-and-after screenshots in three sets for 100% of themed screens and a recorded design review against design reference §2 with 0 findings open. (src: FR-046, FR-047)
- **SC-015**: For 100% of rows 1 to 10 of design impression 1 there is a requirement (FR-053 to FR-062), an acceptance scenario in Story 10, a style-guide screenshot in the G5 pack and an answer-key entry. 0 stage bars, 0 probability, "chances of closing" or next-best-offer figures, 0 photos of people, 0 decorative multi-colour tiles and 0 scores or grades of a person or relationship on any themed screen or the style guide. 100% of assistant answer cards carry the AI label and at least one source link; 100% of count tiles show a count only. (src: FR-053 to FR-063)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: The token package (`packages/design-tokens`: 19 FS §9.2 tokens in light, dark and contrast sets, all placeholders; contrast report `npm run tokens:contrast`), the theme loader (`apps/web/src/shared/theme/apply-tokens.ts`), the FS §9.5 components (`apps/web/src/shared/components`), the register screens (`apps/web/src/features/register`) and the token contract (`specs/010-web-app-shell/contracts/design-tokens.schema.json`) exist from F-010, F-013 and F-014 (files listed in this session).
- **A-02 — Relationship status until F-025**: The status shown on people-directory cards and headers is the record's own status until F-025 adds relationship status (F-014 A-03). (src: F-014 A-03; FS 5.4)
- **A-03 — Due soon is 7 days**: "Due soon" means due within 7 days, the first commitment reminder in FS 5.4; the owning feature may make it a setting. (src: FS 5.4, FS-NOT-01 @ Functional Specification v1.5)
- **A-04 — Families on unmerged screens**: The work record and social feed families are proved on the style guide and in component tests in F-050, and on real screens when F-016, F-018, F-021 to F-023, F-026 and F-035 are built. No business behaviour of those features is built here. (src: F-050 brief "Out of scope")
- **A-05 — Who-can-see data**: The plan confirms whether the record's ring fence reaches the web app today. If it does not, adding it is a public API change that needs an ADR and a G3 change request on the owning contract (F-013 FR-031). (src: AGENTS.md "Rules"; F-013 FR-031)

## Dependencies

| Feature | What F-050 needs from it | State |
|---|---|---|
| F-010 Web app shell | Token package, theme loader, contrast report, shell, command palette, marker | Merged |
| F-013 Record screens framework | Building blocks, FS §9.5 components, record header, quick create, command hooks, read doors | Merged |
| F-014 Stakeholder register and organisation structure | Register screens, tree with hidden levels, Roles seen, register answer key | Merged (`9362072`) |
| F-003, F-048 Synthetic data pack | Generator, cast, answer key this feature extends | Merged |

Features that adopt F-050 when built: F-015, F-016, F-018, F-020, F-021 to F-023, F-025 (chart palettes, relationship status, sentiment), F-026, F-027 (chart palettes; Power BI theme file), F-028 (Ask pane content, record search), F-030, F-031, F-034, F-035.

## Out of scope

New business behaviour or data; screens of features not yet merged; any client's or other product's brand, names, colours, icons or layouts; the Power BI theme file (F-027); Teams packaging (F-018); the stage path for issue and risk lifecycles (a Proposal for after the pilot); the content of the Home page and dashboards (the carrier stays open, roadmap); assistant behaviour, answers and sources (F-019, F-028); the data behind count tiles, quick links, chips, tabs and conversations (F-016, F-018, F-021, F-024, F-030, F-035); record search in the command bar (F-028); saving list views (F-027, FS-RPT-06); a numeric score or grade for a person or relationship (design reference §2). (src: F-050 brief)

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | FR-017, FR-018, FR-040: AI-suggested values stay labelled until a person confirms them |
| 2 — Pilot on mocks and synthetic data; no connector live | NFR-003; no connector is touched |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-050 |
| 5 — Names screened against a test list only | FR-050: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; client brand and who-can-see phrases are settings (FR-005, FR-017) |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row. "Carried to F-051" (tasks feedback 1, 6 Dec 2026) means the requirement stays in this spec unchanged, but F-050's tasks stop at the 40-task cap and the work moves to the follow-up feature F-051, "Design system families for work items and the feed" (proposed id): Stories 4, 5, 6 and 7 (FR-020, FR-021, FR-029 to FR-041, FR-044 and the parts of FR-007, FR-019 and FR-049 named in the rows). The task text is in `review/moved-to-F-051.md`.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS §9.1 (traits, cautions 1 and 2) | Functional Specification v1.5 | Covered in part | FR-001, FR-005, FR-047; Story 1 sc. 1, 6 | Client brand values: the design lead records them as settings (FS §9.1 caution 1; F-010 OI-03) |
| FS §9.2 tokens and rules | Functional Specification v1.5 | Covered | FR-002 to FR-012; Story 1 sc. 2 to 9 | Power BI theme file: F-027 |
| FS §9.3 application shell | Functional Specification v1.5 | Covered in part; FR-020, FR-021 and the navigation groups of FR-019 carried to F-051 | FR-017, FR-019 to FR-021; Story 6 | Ask pane content and header search: F-028; capture count: F-018; notifications: F-032; role filter: F-015 |
| FS §9.4 S3, S4, S5 | Functional Specification v1.5 | Covered | FR-022 to FR-028; Story 3 | Relationship status: F-025; Brief me: F-030 |
| FS §9.4 S6, S7, S21 | Functional Specification v1.5 | Carried to F-051 | FR-036 to FR-041; Story 5 (style guide) | Screens: F-016, F-035 |
| FS §9.4 S2 | Functional Specification v1.5 | Carried to F-051 | FR-040; Story 5 sc. 6 | Capture inbox screen: F-018 |
| FS §9.4 S8 to S12 | Functional Specification v1.5 | Carried to F-051 | FR-029 to FR-035; Story 4 (style guide) | Screens: F-021 (S8), F-022 (S9, S10), F-023 (S11), F-026 (S12) |
| FS §9.4 S1, S13 to S20 | Functional Specification v1.5 | Out of scope; the adoption guide (FR-044) is carried to F-051 | FR-044 names their family; S1 is cited in FR-035 only for the words "Due soon" | Their own features |
| FS §2.2 security roles | Functional Specification v1.5 | Covered | Actors and access; FR-020 (only what the roles allow) | Rights themselves: F-006 |
| FS §9.5 components | Functional Specification v1.5 | Covered | FR-011, FR-013 to FR-018; Story 2 | - |
| FS §9.6 content style | Functional Specification v1.5 | Covered; FR-036 carried to F-051 | FR-017, FR-036, FR-048; Story 2 sc. 2; Story 5 sc. 2 | - |
| FS §9.7 responsive | Functional Specification v1.5 | Covered in part; FR-021 and the board, matrix and Ask pane layouts of FR-049 carried to F-051 | FR-019, FR-021, FR-049; Story 6 sc. 3, 4 | - |
| FS §9.4 S1, S14 (look only) | Functional Specification v1.5 | Covered in part | FR-062; Story 10 sc. 10 | Home and dashboard content: carrier open (roadmap); dashboards: F-027 |
| Design impression 1 rows 1 to 3, 5, 7 (title row, chips, quick links, tabs, grouped sections) | design-impression-1 (6 Dec 2026) | Covered | FR-053 to FR-055, FR-058, FR-059; Story 10 sc. 1 to 3, 6, 7 | Data behind quick links and tabs: F-021, F-024, F-030, F-035 |
| Design impression 1 row 4 (profile card), row 6 (count tiles) | design-impression-1 (6 Dec 2026) | Covered | FR-056, FR-057; Story 10 sc. 4, 5 | Counts shown: owning feature; relationship status: F-025 |
| Design impression 1 row 8 (assistant look) | design-impression-1 (6 Dec 2026) | Covered in part | FR-060; Story 10 sc. 8 | Assistant behaviour and sources: F-019, F-028 |
| Design impression 1 rows 9 and 10 (conversation list, dashboard style) | design-impression-1 (6 Dec 2026) | Covered | FR-061, FR-062; Story 10 sc. 9, 10 | Conversation data: F-016, F-018, F-024 |
| Design impression 1 "Patterns NOT to take" | design-impression-1 (6 Dec 2026) | Covered | FR-063, FR-047; Story 10 sc. 11; SC-015 | Stage path after the pilot: a Proposal for the product owner |
| FS §9.8 | Functional Specification v1.5 | Covered in part; FR-031 carried to F-051 | FR-010, FR-016, FR-031 | Power BI theme: F-027; personal filters FS-RPT-06: F-027 |
| FS 5.2 (person source, verified; risk likelihood, consequence) | Functional Specification v1.5 | Covered in part; FR-033 carried to F-051 | FR-017, FR-033 | Tables: F-005 |
| FS 5.4 (status, sentiment, sensitivity levels, reminder) | Functional Specification v1.5 | Covered in part; FR-035 and FR-038 carried to F-051 | FR-017, FR-035, FR-038; A-03 | - |
| FS-ACC-02 to FS-ACC-05 | Functional Specification v1.5 | Covered in part; FR-029, FR-030 and FR-032 carried to F-051 | FR-016, FR-029, FR-030, FR-032; Story 3 sc. 7; Story 4 sc. 2, 3, 5 | Access model: F-006 |
| FS-REG-01, FS-REG-04, FS-REG-07, FS-REG-10 | Functional Specification v1.5 | Covered | FR-017, FR-024 to FR-026; Story 2 sc. 5; Story 3 | Behaviour: F-014 |
| D2, BRU-01 | Functional Specification v1.5 | Covered; FR-036 carried to F-051 | FR-024, FR-036; Story 3 sc. 2; Story 5 sc. 1 | - |
| BRU-02 | Functional Specification v1.5 | Covered in part; FR-040 carried to F-051 | FR-017, FR-018, FR-040; Story 2 sc. 4; Story 5 sc. 6 | Confirm behaviour: F-018, F-020 |
| BRU-12, BRU-14 | Functional Specification v1.5 | Carried to F-051 | FR-038, FR-041; Story 5 sc. 4, 7 | - |
| FS-COM-03, FS-COM-05, FS-NOT-01 | Functional Specification v1.5 | Carried to F-051 | FR-032, FR-035; Story 4 sc. 4, 5, 7 | Status change, reminders: F-021, F-032 |
| FS-RSK-01 | Functional Specification v1.5 | Carried to F-051 | FR-033; Story 4 sc. 6 | Rating rule and configurable matrix: F-023 |
| FS-SOC-01 to FS-SOC-06 | Functional Specification v1.5 | Carried to F-051 | FR-037, FR-038, FR-041; Story 5 sc. 4, 7, 8 | Feed, follow, mention, noted behaviour: F-035 |
| FS-RPT-06 | Functional Specification v1.5 | Out of scope; FR-031 (place only) carried to F-051 | FR-031 (place only) | F-027 (Q3) |
| NFR-UX-01, 03, 04, 05, 06 | Non-Functional Specification v1.5 | Covered in part; FR-007 for the F-051 families carried to F-051 | FR-006, FR-007, FR-009, FR-046, NFR-001; Story 1, Story 8 | Independent audit: F-036 |
| NFR-UX-02, NFR-UX-07 | Non-Functional Specification v1.5 | Covered | FR-004, FR-005; Story 1 sc. 4, 6 | Power BI: F-027; Teams package: F-018 |
| NFR-UX-09, NFR-UX-10 | Non-Functional Specification v1.5 | Covered | FR-013, FR-048 | - |
| NFR-PERF-02, NFR-PERF-11 | Non-Functional Specification v1.5 | Covered in part | FR-046, NFR-002; Story 8 sc. 3 | Load test, production monitoring: F-036 |
| NFR-AI-06 | Non-Functional Specification v1.5 | Covered | FR-017, FR-018 | Sources on AI answers: F-028 |
| NFR-PRV-04 | Non-Functional Specification v1.5 | Carried to F-051 (the preview-card check stays in F-050) | FR-041 | - |
| NFR-SEC-D07, NFR-SEC-D08 | Non-Functional Specification v1.5 | Covered in part; FR-037 carried to F-051 | FR-037, FR-045, NFR-003 | - |
| NFR-INT-09, NFR-INT-10 | Non-Functional Specification v1.5 | Covered | NFR-003 | - |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | Covered | FR-019, FR-045, FR-052 | - |
| SIM-DAT-01 to 03 | Integration Simulation Specification v1.5 | Covered | FR-050 | - |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-051; Story 9 | - |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; SYN-SEED-01; SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-050, FR-052; Story 9 | Client clearance of names: F-036 (decision 5) |
| BI-02, BI-04, BI-17 | Business intent 1.0 | Covered | FR-005, FR-017, FR-047; Stories 1, 2, 5 | - |
| Design reference §1.1 to §1.5, §2, §3, §5 (decisions 1, 2, 4; header facts) | design-reference draft 30 Nov 2026 | Covered in part; FR-020 to FR-041 carried to F-051 | FR-001, FR-019 to FR-041, FR-047 | §1.4 assistant column content: F-019, F-028 |
| Design reference §1.6, §5 decision 3 (stakeholder map) | design-reference draft 30 Nov 2026 | Out of scope; FR-044 (adoption guide) carried to F-051 | FR-044 names its family | F-025 |
| FE-12 to FE-16, FE-19 to FE-22, FE-25 to FE-35 | frontend standard 2.7.0 | Covered in part; FR-041 carried to F-051 | FR-002, FR-012, FR-015, FR-016, FR-041, FR-043, FR-046 | - |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Every signed-in hub user (the nine FS §2.2 roles) | Sees the themed screens their roles already allow; uses the command bar, density choice and preview cards; opens the style guide when not live. **Source**: FS §2.2; F-010 FR-006 | Unchanged: what F-006, F-010, F-013 and F-014 already allow |
| Hub administrator | Sets the brand token values and the who-can-see phrases as settings. **Source**: FS §9.1 caution 1; NFR-UX-07 | Configuration only |
| Design lead | Records the client's brand values (FS §9.1 caution 1) | Settings, outside this build |
| Developers of later features | Read the style guide and adoption guide; compose families | Synthetic data only |
| Synthetic-data maintainer and tests | Rebuild the pack, sample and answer key | Synthetic data only |

No role gains a right. Hiding an action is not the control; the backend refuses what a role does not allow (FE-14; F-013 FR-017).

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Design tokens and contrast report | general (configuration) | Existing, extended | No |
| Who-can-see phrase setting | general (configuration) | New setting | No |
| Density choice (browser, session) | none held by the hub | New, not stored | No |
| Person summary in preview card and avatar initials | general-personal (as the person record) | Existing data, new view | Yes; invented people only |
| Feed card content | As the record behind it; hidden fields never shown | Existing data, new view (pattern only) | Yes |
| Style-guide sample, answer-key entries | general; synthetic, test and demonstration only | New | References invented people |

No business table or field is added. No opinion field is shown unmasked by any pattern (FS-SOC-05; FE-22). (src: Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user, through existing F-013 read doors only | Record summaries for preview cards, drawers and themed screens; no new operation | public, general, general-personal | Simulated only in this build |

No other system is touched. **Source**: integration-catalogue.yaml (SYS-006, CON-08); F-013 FR-032.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-UX-01, 03, 04, 05, 06 | Accessibility, contrast, colour never alone, keyboard, responsive |
| NFR-UX-02, NFR-UX-07 | Teams themes; brand by settings only |
| NFR-UX-09, NFR-UX-10 | Plain English and helpful errors |
| NFR-PERF-02, NFR-PERF-11 | Page load and front-end budgets |
| NFR-AI-06 | AI content labelled with sources |
| NFR-PRV-04 | No opinion in feed previews |
| NFR-SEC-D07, NFR-SEC-D08 | Synthetic data; user text as text |
| NFR-INT-09, NFR-INT-10 | Mocks with no tenant |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Hover preview card, quick-view drawer, command bar record actions, trust strip (who can see), and the style guide (synthetic only). Ring-fencing and residency assessment (D14) before G3; the preview card and drawer are added to the ring-fencing test pack |
| Scores, ranks, profiles or records opinion about a person | Yes | Nothing is scored, ranked or recorded. The preview card summarises a named person and the feed pattern shows sentiment (masked when hidden) for later features. The privacy and automated-decision assessment (D12) confirms or rules out that this is profiling (REG-004 is To confirm) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 through existing F-013 read doors only; no new operation, so no connector or mock specification change (D11) is expected. The plan confirms |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent; no share control (FR-041) |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock. F-050 shows AI-suggested state (FR-017, FR-018, FR-040). The coding agent writes generator configuration and any invented sample text under WVR-002 (FR-050). Assessment: E09 check before G3 |
| Adds a licence, service or usage charge | No | No licence, service, font or dependency (D-02, FR-012). The cost model (D13) states zero, with the reason |
| Touches a regulatory obligation | Yes | Potential rows: REG-001 (preview card and drawer are new surfaces), REG-003 (person summary), REG-004 (To confirm; sentiment pattern). The compliance owner decides applicability |
| Changes a public interface or contract | Yes | Token contract `design-tokens.schema.json`: ADR and G3 change request (D-04). A who-can-see field in a read door, if needed: ADR and G3 change request (A-05) |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| D-01 | Decision to confirm | Primary buttons in capitals through `button.primary.case` | Product owner | G2 |
| D-02 | Decision to confirm | System font stack; no font file or dependency | Product owner | G2 |
| D-03 | Decision to confirm | Avatars initials only; no photos | Product owner | G2 |
| D-04 | Decision to confirm | Token contract change via ADR and G3 change request | Architect | G3 |
| P-01 | Proposal | Sentence case as the default of `button.primary.case` | Product owner | G2 |
| P-02 | Proposal | A self-hosted open-licence typeface, licence recorded | Product owner | G2 |
| P-03 | Proposal | 8 categorical colours, 5-step sequential palette | Product owner, design lead | G3 |
| A-01 | Assumption (Observed) | Existing token package, components and screens reused | Tech lead | G3 |
| A-02 | Assumption | Status shown is the record's own until F-025 | Product owner | G2 |
| A-03 | Assumption | Due soon is within 7 days | Product owner | G2 |
| A-04 | Assumption | Work record and feed families proved on the style guide only | Product owner | G2 |
| A-05 | Assumption | Plan confirms whether the ring fence reaches the web app; if not, ADR | Architect | G3 |
| Q1 to Q5 | Assumed default - pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Common theme, family, token tiers, primitive, trust strip, themed screen | **Proposed for the glossary**; owner: glossary owner. Defined in this spec's Terms paragraph |
| Stakeholder, organisation, person, relationship owner, roles seen, unit, may open | Defined in the F-014 spec |
| Role, scope, sensitivity | FS §2.2, FS-ACC-03, FS-ACC-04 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-050 brief, 2026-12-06 | Not a file |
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
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
| `governance/packs/050-design-system/CR-draft.md` | CR-ROADMAP-050 draft | `c8c073b97dce` |
| `governance/packs/050-design-system/design-impression-1.md` | 6 Dec 2026 | `219b256ba6b3` |
| `features.yml` | Backlog draft (F-050 entry) | `8fd28e87e0d3` |
| `specs/010-web-app-shell/spec.md` | F-010 spec (merged) | `f8d8e959c8ae` |
| `specs/013-record-screens-framework/spec.md` | F-013 spec (merged) | `46d06b2158a4` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged) | `80f19385b670` |
| `packages/design-tokens/README.md` | F-010 (read in this session) | `e7e46d738802` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
