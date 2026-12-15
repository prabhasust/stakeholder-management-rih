# Feature Specification: Theme across every screen

**Feature Branch**: `sdd/F-051` (the folder keeps its original name, `051-design-system-families-for`)

**Created**: 2026-12-07

**Status**: Draft, revised after plan feedback 1 (7 Dec 2026): F-051 is now the theme feature. The product owner decided that after F-051 merges every screen of the app has the theme of the design target (`design/target.html`). Stories 1 to 6 of the earlier spec moved out (`review/moved-out.md`). F-050 has merged (`a227fd7`) (`features.yml`, F-051 `depends_on: [F-050]`). The coordinator re-approves G2 after this round.

**Input**: User description: "Feature F-051 - Design system families for work items and the feed. [...] The second half of F-050's approved spec, split out to keep each feature within the 40-task cap (coordinator decision under DLG-001, 6 Dec 2026). It builds, on F-050's tokens, primitives and trust strip, the parts that later screens adopt: US4, the 'work record' family [...]; US5, the 'light social feed' family [...]; US6, the keyboard shell: the Ctrl-K command bar for search and quick create; US7, adoption by composition [...]. Source: specs/050-design-system-and-modern/spec.md (approved G2) and specs/050-design-system-and-modern/review/moved-to-F-051.md (the moved tasks). The proof is as in F-050 [...]. Out of scope: Anything F-050 delivers; business behaviour of the screens that adopt the families." The full brief is the F-051 entry in `features.yml`. **Owner decision, 7 Dec 2026** (plan feedback 1, recorded by the coordinator): "after F-051 merges, every screen of the app must have the theme of the design target. No compromises." The target is `specs/051-design-system-families-for/design/target.html` (Home, the stakeholder list, a person record). It is the acceptance picture for this feature.

## How this spec relates to F-050 and to what moved out

F-050's spec was approved at G2 (`governance/approvals/050-design-system-and-modern/G2.yaml`, spec SHA-256 `ea5835680ebf…`). F-051's first spec carried F-050's Stories 4 to 7 plus Story 0 (the shell and Home look). Plan feedback 1 narrowed F-051 to the theme: the family stories add nothing a user sees today (their components appear only on the style guide until F-016, F-021, F-023 and F-035 use them), and with them the work was over the 40-task cap. Story 0 is expanded to every screen. Every requirement that moved is listed with its new owner in `review/moved-out.md`; F-051 does not claim it.

| F-051 id | Origin | Story |
|---|---|---|
| FR-016, FR-021 | Kept from the first F-051 spec (were F-050 FR-019, FR-043), limited to the shell and the components this feature adds | Story 0 |
| FR-024 to FR-027 | Kept (were F-050 FR-006, FR-042/046, FR-048, FR-047/063), limited to the new token pairs, the changed screens and the new words | Story 1 |
| FR-029 to FR-031 | Kept in part: the pack, answer key and sample for the Story 0 cases | Story 2 |
| FR-032 to FR-045 | Product owner decisions of 7 Dec 2026 (spec feedback 1), amended by plan feedback 1: FR-041, FR-043, FR-044, FR-045 | Story 0 |
| FR-046 to FR-058 | New: plan feedback 1, sections 2 to 4 | Story 0 |
| FR-001 to FR-015, FR-017 to FR-020, FR-022, FR-023, FR-028 | **Moved out** (`review/moved-out.md`) | — |
| SC-006 to SC-008, SC-010, SC-013 to SC-015 | Kept, restated for the theme (below) | — |
| SC-012 | Replaced (FR-044) | — |
| SC-016 to SC-022 | New (SC-021 and SC-022 renumbered from duplicate SC-019 and SC-020 by the coordinator, 7 Dec 2026) | — |

## Clarifications

### Session 2026-12-07 (specify, no person available)

Seven questions were raised (`clarifications-pending.md`). Q1 to Q5 belong to the stories that moved out and travel with them (F-021, F-023, F-035; see `review/moved-out.md`); F-051 no longer uses them. Q6 and Q7 are used here and carry defaults marked `(assumed - pending review)` until a person confirms them. The G2 record accepted Q1 to Q7 on 7 Dec 2026; this is shown in `clarifications-pending.md`.

- Q6: Greeting hours and first name → A: morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first name is the first word of the display name; no name if the session holds none (assumed - pending review). Applied in FR-039 and A-07.
- Q7: Hero "Log an interaction" button → A: shown only where the tile is shown, in sentence case (assumed - pending review). Applied in A-09 and P-04.

### Product owner decisions, 7 Dec 2026

**Source: product owner decision, 7 Dec 2026**, recorded by the coordinator in `.sdd/coordinator/owner-decisions-2026-12-07.md` (not in this checkout; carried in `review/spec-feedback-1.md` and `review/plan-feedback-1.md`). These are decisions, not assumed defaults:

- Owner P-01: buttons, tab labels and menu items in sentence case (FR-032). **Plan feedback 1, section 7, settles the conflict with the capitals in FS §9.2, §9.5 and S1**: the owner owns the baseline content and chose sentence case; this is an owner decision, not an open item (OI-F051-01 is closed). ADR-F051-02 keeps it one token to reverse.
- Owner P-02: a refined system font stack and type scale as tokens (FR-033).
- Shell refresh, My work Home and the proof by screenshots (FR-034 to FR-045).
- **Theme on every screen, no compromises** (FR-046 to FR-058), with the design target as the acceptance picture.
- Not added, by coordinator decision (most restrictive): record keyword search across records (NFR-DAT-10, keyword half). See Out of scope.

## Amendment A: design foundation first (product owner brief, 7 Dec 2026)

**Source:** the product owner's brief in chat, 7 Dec 2026, recorded by the coordinator. These requirements add to Story 0.
Where they differ from the order or the stop in FR-045, they win.

- **FR-059:** `design/design-system.md` (repository root) is the design reference for this feature and every later feature
  that changes a screen. It records the causes of the bare look (§2), the visual references (§1), the foundation decision
  (§3: extend F-050's tokens and primitives; shadcn/ui evaluated and not adopted; in-house outline icons), and the layout,
  typography, colour, spacing, density and interaction decisions (§4 to §7). The values in this feature come from it.
- **FR-060:** The stakeholder list has a toolbar:
  - search by name;
  - filters for organisation, owner, status and kind, using only what the existing list door accepts;
  - active filters as removable chips, with "Clear filters";
  - the view toggle;
  - a result count, counted only over records the user may open.
- **FR-061:** A user can select a row by pointer, or by keyboard (Up, Down, Enter). The selected row is marked by more than
  colour. Selecting a row opens a detail panel with:
  - the record's header and trust strip;
  - its key facts and linked counts;
  - "Open full record", and "Edit" where the backend allows it.

  Where the panel sits: beside the list at 1280 px and wider, overlaying the list from 768 to 1279 px, and as a full-screen
  sheet under 768 px. Escape closes it and returns focus to the row. The panel reads the record through the existing full
  record read, so each selection writes one entry in the access log, and it shows only the items above. There is no bulk
  selection. *(Read worded as built: pr feedback 3, 8 Dec 2026.)*
- **FR-062:** The list and the panel have designed states:
  - loading (skeletons);
  - empty ("No stakeholders yet");
  - no match ("No stakeholders match these filters", with "Clear filters");
  - error (with "Try again");
  - masked ("Hidden", with a lock);
  - a visible 2 px brand focus ring on every control.
- **FR-063:** The browser review comes before propagation.
  - **The first screen** is the stakeholder list with its detail panel, and the person page.
  - **Viewports:** it is captured at 1440 × 900 and 390 × 844 (plus a 1024 × 768 sanity pass), with the defects found and
    fixed listed.
  - **Who reviews:** the coordinator first, then the product owner in the browser.
  - **Nothing else is themed until then:** sign-in, Home and every other screen wait until the owner records acceptance in
    `review/owner-acceptance.md`.
- **SC-021:** The owner's acceptance is recorded before any phase 1b or phase 2 task starts, and the defects list for the
  first screen has 0 open items.

## Amendment B: theme version 2 (product owner, 7 Dec 2026, about 08:30)

**Source:** the product owner supplied a second theme reference and decided: "take this theme for F-051. I need this."
`design/design-system.md` version 2 and the redrawn `design/target.html` hold it. Where FR-046 to FR-058 name a look that
version 2 changes, version 2 wins. The structure, the screen list, access rules, behaviour and proof requirements stay.

- **FR-064:** These elements of FR-046 to FR-058 are replaced:
  - **Sidebar:** deep green (#0E3B2E). The current item sits on a mint pill. The user block (avatar, name, role) is at the
    bottom. "Reports" and "Settings" are not shown at the foot until such a page exists. *(pr feedback 3, 8 Dec 2026.)*
  - **Header:** replaced by a top bar on the canvas with a breadcrumb, a wide search field, the "Simulated data" pill and
    the avatar. There is no accent line.
  - **Canvas and cards:** a warm off-white canvas (#F6F4EE). Cards are white with a 1 px warm border, a 16 px radius and no
    shadow.
  - **Card titles:** plain titles with no round icon badge. Rows start with a pale green icon tile instead.
  - **Kinds:** the kind of an item is shown by its icon tile and a chip with the kind's word, not by a coloured top strip.
  - **Primary button:** amber (#F2A93B) with dark text. The secondary button is white and outlined.
  - **Type:** page titles and KPI numbers use a system serif stack (no font file). Everything else uses the system sans
    stack.
  - **Home:** a KPI strip, "Needs your attention" rows, a recent interactions table, and status bars in place of donut
    charts, as `design-system.md` §10.
- **FR-065:** The pill filters, KPI strip, list row, icon tile, select, status bar, breadcrumb, sidebar user block and
  simulated-data pill of `design-system.md` §8 are shared components, used by every screen that needs them.
- **SC-022:** Every phase-1a screenshot matches `design/target.html` version 2 in these elements: the sidebar, top bar,
  serif title, amber primary button, cards, icon tiles, chips and pills. The coordinator records each match in
  `evidence/phase1/side-by-side.md`.

## User Scenarios & Testing

Terms are as F-050 defines them (F-050 spec, "Terms"): **common theme**, **token**, **primitive**, **trust strip**, **themed screen**, and a record a user **may open**. In addition: the **brand setting** is the setting F-050 proved with a second brand; a **tile** is one of the four large links on Home; a **Home card** is a card a feature registers through the F-013 framework to appear in one row of Home; the **page, section-title and card components** are the three components every screen is made of (FR-049, FR-050, FR-058); a **type strip** is the 4 px coloured top edge of a card for a kind of item (FR-051); the **design target** is `design/target.html`; the **base** is the code on the branch at the rebase before G5. (src: F-050 spec "Terms" @ G2-approved `ea5835680ebf`; FS §9.4 S1 @ Functional Specification v1.5)

### User Story 0 - Every screen has the theme of the design target (Priority: P1)

**Source: product owner decision, 7 Dec 2026.** The product owner opened the app after F-050 and could not see the design. After F-051, a signed-in user sees on every screen: a full-height brand-colour sidebar with white text and an outline icon beside every item; a white header with an amber line along its bottom, the page title large in the brand colour, a search box and an initials avatar; a light grey page with white cards; round brand-colour badges on card titles; coloured strips on cards for kinds of item; sentence-case controls. Home is the "My work" page of the target. Behaviour, data, access rules and DOM text do not change.

**Source**: product owner decisions, 7 Dec 2026 (`review/spec-feedback-1.md`, `review/plan-feedback-1.md`); `design/target.html` (panels 1 to 3); FS §9.3, §9.4 S1, §9.6, §9.7 @ Functional Specification v1.5; design reference §1.1; F-010 FR-006, FR-009, FR-021, FR-023, FR-029; F-013 FR-021; F-050 FR-012 and its brand setting.

**Why this priority**: The product owner could not see F-050's work and now wants no screen left out. Story 0 is built first in two phases; the build stops after phase 1 for a coordinator screenshot review (FR-045).

**Independent Test**: Run simulated mode as each seeded user of the answer key. For every screen in FR-056 take a screenshot at 1280 by 800 CSS pixels in light; for shell-home, sign-in, the stakeholder list and the person page also in dark and contrast. Compare shell-home, the stakeholder list and the person page with panels 1, 2 and 3 of `design/target.html`. Run the automated checks of FR-057.

**Acceptance Scenarios**:

1. **Given** any route, **When** it is shown, **Then** the sidebar's computed background equals the brand token and its text is white; every item has an outline icon; the group titles collapse and expand by pointer and keyboard with the state announced; the current item is on a darker band with a light left bar. **Source**: FR-046, FR-016, FR-038.
2. **Given** a width of 768 to 1199 CSS pixels, **Then** the sidebar shows icons only; **Given** under 768, **Then** it is replaced by a menu button, and the header search is an icon button that opens the same palette. **Source**: FR-046, FR-047.
3. **Given** any route, **When** the header is shown, **Then** it is white with a 3 px line in the second brand token (default amber) along its bottom; the page title is large and in the brand colour; on the right are the search box ("Search", Ctrl K hint) that opens the existing palette, then the initials avatar that opens the user menu. **Source**: FR-047, FR-035, FR-036.
4. **Given** simulated mode, **When** any page is shown, **Then** the SIMULATED DATA tag is visible, small and quiet above the page title, not a dark block, and keeps its accessible name. **Source**: FR-048.
5. **Given** any page, **Then** its body is made of white cards (radius and soft shadow from tokens) on a light grey canvas; every card that has a title shows a round brand-colour badge with a white icon, then the title in the brand colour. **Source**: FR-049, FR-050.
6. **Given** a card for an interaction, commitment, issue or risk, **Then** it has a 4 px top strip in that kind's token colour and also shows an icon and a word for the kind. **Source**: FR-051.
7. **Given** any button, tab or menu item, **Then** its computed text transform is none; primary buttons are filled in the brand colour, secondary buttons outlined in the brand colour; the grid and list toggles are joined icon buttons with the selected one filled; inputs have a hairline border; status shows as a rounded chip with a word. **Source**: FR-032, FR-052.
8. **Given** any page, **Then** the font family is the system stack, titles are medium weight, the page title is about 24 px, and the browser requests no font file and no font service. **Source**: FR-033, FR-053.
9. **Given** dark and contrast, **Then** every element of FR-046 to FR-053 has its own value and the contrast report lists every new pair with 0 failing. **Source**: FR-054, FR-024.
10. **Given** a signed-in user at 09:00, 14:00 and 19:00 Canberra time, **When** Home is shown, **Then** the page title reads "Good morning, <first name>", "Good afternoon, <first name>" and "Good evening, <first name>" (A-07). **Source**: FR-039, FR-055.
11. **Given** each seeded user, **When** Home is shown, **Then** each of the four tiles (Log an interaction, Prepare a briefing, Check commitments, Find a stakeholder) is a card with a round icon badge, shown only where the page or action behind it exists for that user's role, and is otherwise absent, never disabled; the tiles shown equal the answer key. **Source**: FR-040, FR-055.
12. **Given** the features behind a row are not merged, **When** Home is shown, **Then** the rows "Due soon", "Recent changes", "To confirm" and "Needs attention" and the card "Open risks" each show a designed empty state in the same card (badge, title, one sentence on what will appear), with no count, no invented record and no link to a page that does not exist. **Source**: FR-041, FR-055.
13. **Given** a test feature registers a Home card, **Then** it appears in its row for a user who may open the record and not for one who may not; **Given** the card's read is refused, **Then** nothing of that card is shown, with no error text that hints at the record, and the row shows its empty state if no card is left. **Source**: FR-041.
14. **Given** Home, **Then** "Stakeholders by organisation type" and "Organisations by type" are donut charts with a legend in words and a total, built from counts that cover only records the user may open; a user who may open none sees a total of 0 and an empty legend sentence. **Source**: FR-041, FR-055.
15. **Given** every screen listed in FR-056, **When** a screenshot is taken at 1280 by 800 in light, **Then** it shows the sidebar, header, canvas, cards, badges and controls of the design target; the G5 pack places each beside `design/target.html` and lists what matches; shell-home, sign-in, the stakeholder list and the person page are also shown in dark and contrast. **Source**: FR-044.
16. **Given** the normal test suite, **When** it runs, **Then** the checks of FR-057 pass: sidebar background on every route, page titles in the brand colour, an icon badge on every card title, no uppercase text transform on any button, tab or menu item, and no colour, size or radius literal on any route. **Source**: FR-057.
17. **Given** every earlier behaviour test of the shell, register and framework, **When** they run, **Then** they pass with no change to what they assert about behaviour, data, access rules or DOM text; tests that assert visual structure the theme replaces (for example the old Home placeholder) are updated and listed for the code owners. **Source**: FR-043.
18. **Given** the style guide, **Then** it has a short "Use the theme" section naming the page, section-title and card components every later feature must compose, shown with pack data. **Source**: FR-058.
19. **Given** the plan and the tasks, **When** they are read, **Then** phase 1 holds the tokens, shell, page, card and section-title components, sign-in, Home with the count read, the stakeholder list and the person page, and ends with a stop for the coordinator's screenshot review; phase 2 holds every other screen; the total is 40 tasks or fewer. **Source**: FR-045.

---

### User Story 1 - The theme is proved, not claimed (Priority: P1)

Before G5 the reviewer sees the contrast report for the new token pairs, accessibility results, performance results and screenshots of every screen, all from simulated mode on synthetic data, and every earlier acceptance test still passes.

**Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-35 @ frontend standard 2.7.0; F-050 Story 8.

**Why this priority**: The constitution and A6 require evidence; a theme can silently break contrast, merged behaviour or budgets.

**Independent Test**: Run the contrast report, the accessibility checks, the page performance test and the F-010, F-013, F-014 and F-050 suites in simulated mode; collect the screenshots of FR-044.

**Acceptance Scenarios**:

1. **Given** the contrast report, **When** it runs, **Then** it lists every token pair FR-046 to FR-055 use in each set and density, each with its ratio and threshold (4.5:1 for text, 3:1 for large text and interface parts), and fails the build on any failing pair. **Source**: FR-024.
2. **Given** each screen of FR-056, **When** the accessibility checks run, **Then** each passes the keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom and 320 CSS pixels wide with no loss. **Source**: FR-025.
3. **Given** the themed web app, **When** the F-010, F-013, F-014 and F-050 behaviour tests run, **Then** every one passes with no change to what it asserts about behaviour. **Source**: FR-025, FR-043.
4. **Given** the themed pages, **When** the page performance test runs in simulated mode, **Then** 95% of page loads finish within 3 seconds, and main content time, response to input and layout shift are reported against 2.5 seconds, 200 milliseconds and 0.1, and the first-load size is within the budget. **Source**: FR-025; NFR-PERF-02, NFR-PERF-11.
5. **Given** every word F-051 adds, **When** it is reviewed, **Then** it addresses the user in second person, its buttons name the action, it never says "scope" or "persona", and it shows dates as "27 Nov 2026". **Source**: FR-026.
6. **Given** every screen, **When** it is searched, **Then** none shows a stage bar, a probability or campaign metric, a photo of a person, a score, grade or rating of a person or relationship, or another product's name, logo, wording or exact layout; the design review against design reference §2 is recorded with 0 findings open. **Source**: FR-027.

---

### User Story 2 - Every case can be tested from the synthetic data pack (Priority: P1)

A tester runs any F-051 test and gets its records and expected results from the pack and answer key, never from data written by hand. Where pack 2.9.0 lacks a case, this feature extends the generator and the answer key.

**Source**: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06, SYN-SAF-01, SYN-GEN-03, SYN-SEED-01 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5; F-050 Story 9.

**Why this priority**: Repository rule: synthetic data only, generated, with an answer key.

**Independent Test**: Run the pack generator twice with the same configuration and compare outputs byte for byte; check each case of FR-029 is present with an answer-key entry for each seeded user that tests it.

**Acceptance Scenarios**:

1. **Given** the generator, **When** it runs twice with the same configuration and seed, **Then** the pack, the style-guide sample and the answer key are identical. **Source**: FR-029 to FR-031; SYN-SEED-01.
2. **Given** a case FR-029 lists, **When** the pack is checked, **Then** the case is present with an answer-key entry naming the tests that use it, and every person in it is from the invented cast with simulation-domain addresses only. **Source**: FR-029, FR-030; SYN-SAF-01.
3. **Given** the answer-key schema, **When** an entry has a `kind` and an `expected` of another kind's shape, **Then** the schema refuses it; and both new schemas compile with the schema validator in a test. **Source**: FR-030, FR-031.
4. **Given** every merged feature's pack tests, **When** they run on the extended pack, **Then** each passes, or its expected counts are read from the answer key. **Source**: FR-029.

---

### Edge Cases

- A user holds no role for any of the four tiles: no tile is shown and no empty box is left (FR-040).
- The signed-in user has no first name in the session: the greeting reads "Good morning" (or afternoon or evening) with no name, never a blank or the sign-in address (FR-039; A-07).
- A user may open no stakeholder or organisation: the donut charts show a total of 0 and a sentence saying there is nothing to show; no other user's count leaks (FR-041).
- Home with no Home card registered and no count feature merged: the page still shows the greeting, any tiles, the empty-state cards, the two donut charts and the help line (FR-055).
- A Home card's read is refused (403 or 404): nothing of that card shows, with no error text (FR-041). The read is unavailable (429 or 503): the row shows F-013's general message for that row only, naming no record.
- The brand setting changes to the second brand: the sidebar fill, the product mark, the accent line, badges, buttons and the app name change with no code change; no organisation's logo or colours appear (FR-034, FR-037, FR-046).
- A card has no title (for example a form body): it shows no badge; a card with a title always shows one (FR-050).
- A kind of item has no strip colour yet (a later feature adds a kind): the card has no strip rather than a wrong one; the token set names the four kinds only (FR-051).
- Forced colours (Windows high contrast) is on: the current navigation item, status chips and strips stay readable because each has a bar, an icon or a word (NFR-UX-04).
- A screen reaches the base after this plan (F-016's or F-028's, or another feature's): it is added to FR-056 at the rebase before G5 and is themed in this feature (FR-056).
- The sidebar has more items than fit the height: it scrolls inside itself; the header stays fixed.
- A page title is very long: it is shortened with the full title on focus and to a screen reader (F-013 FR-037).

## Requirements

### Functional Requirements

**Kept: the shell and the components this feature adds**

- **FR-016** *(was F-050 FR-019, header and navigation parts)*: The shell MUST have a slim header, and the left navigation grouped as FS §9.3 groups it, each group collapsible by pointer and keyboard with its state announced, and the current item marked by more than colour. No F-010 rule on what is shown, to whom or when MAY change. (src: FS §9.3 @ Functional Specification v1.5; design reference §1.1; NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5; F-010 FR-006, FR-021; F-050 FR-019)
- **FR-021** *(was F-050 FR-043, limited)*: The page, section-title and card components, the sidebar, the header, the Home components and every other component this feature adds MUST be built from tokens and F-050's primitives. No component MAY hold a colour, size, spacing, radius or duration that is not a token, and no primitive MAY be restyled for one screen. (src: FE-26 @ frontend standard 2.7.0; NFR-UX-07 @ Non-Functional Specification v1.5; F-050 FR-013, FR-043)

**Kept: proof**

- **FR-024** *(was F-050 FR-006, for the new tokens)*: The contrast report MUST include every foreground and background token pair FR-046 to FR-055 use (sidebar text on brand, current band, accent line, title on canvas and card, badge icon on badge, strip, chip, button, toggle, input border, donut and risk-grid colours against their words), in each of the three sets and both densities. Text MUST reach at least 4.5:1, and large text and interface parts at least 3:1. The build MUST fail if any pair fails. (src: NFR-UX-03 @ Non-Functional Specification v1.5; F-050 FR-006)
- **FR-025** *(was F-050 FR-042, FR-046, for F-051's screens)*: The evidence for G5 MUST hold, for every screen of FR-056: accessibility checks (keyboard walk-through, screen-reader names and announcements, visible focus, reduced motion, 200% zoom, 320 CSS pixels wide; WCAG 2.1 level AA); a page performance test in simulated mode showing 95% of page loads within 3 seconds, and measuring and reporting main content within 2.5 seconds, response to input within 200 milliseconds and layout shift of 0.1 or less; the first-load bundle size against the FE-33 budget; the screenshots of FR-044; and the F-010, F-013, F-014 and F-050 behaviour tests passing with no change to what they assert about behaviour (the listed visual-structure changes of FR-043 are mechanical; no access assertion changes). (src: NFR-UX-01, NFR-UX-05, NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-35 @ frontend standard 2.7.0; F-050 FR-042, FR-046)
- **FR-026** *(was F-050 FR-048, for F-051's words)*: Every word F-051 adds MUST follow FS §9.6: short sentences, second person, buttons that name the action, no "scope" or "persona"; dates as "27 Nov 2026" and times in Canberra time; plain English at about a Year 8 reading level. This includes the greetings of FR-039, the sign-in sentence of FR-037, the Home empty-state sentences of FR-041 and FR-055, the chart legends and the help line. (src: FS §9.6 @ Functional Specification v1.5; NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; F-050 FR-048)
- **FR-027** *(was F-050 FR-047, FR-063, for F-051's screens)*: No screen MAY show a stage bar, a deal probability, "chances of closing", a next-best-offer or campaign metric, a photo of a person, a multi-colour tile used as decoration, or a score, grade or rating of a person or relationship. No other product's or organisation's name, logo, colours, icon set, wording or exact layout MAY be copied; the design target is this product's own picture. Icons come from the icon set in the web app (extended by outline icons drawn for the hub, no package). A design review of the screens against design reference §2 MUST be recorded in the G5 pack. (src: design reference §2, §5 decision 1; FS §9.1 caution 2 @ Functional Specification v1.5; BI-02 @ Business intent 1.0; F-050 FR-047, FR-063)

**Kept in part: test data**

- **FR-029** *(was F-050 FR-050, for Story 0)*: The pack MUST hold, and the generator MUST be extended to add where pack 2.9.0 does not: seeded users whose roles show different sets of Home tiles (including one who sees only "Find a stakeholder" and one who sees none); a seeded user with a first name; fixed clock times of 09:00, 14:00 and 19:00 Canberra time on the reference date (`2026-12-01`) for the greeting; stakeholders and organisations of at least three organisation types, of which a seeded user may open some and not others, and a seeded user who may open none; and, for the theme, one record of each kind of item (interaction, commitment, issue, risk) for the strips of the style guide. Nothing MAY be written by hand. Every person MUST be from the invented cast; any new invented text written into the generator's configuration MUST be written under WVR-002, logged and screened as baseline decision 5 sets. Each merged feature's pack tests MUST still pass on the extended pack. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06, SYN-TIM-01 @ Synthetic Data Specification v1.3; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline decisions 4 and 5; WVR-002; F-050 FR-050)
- **FR-030** *(was F-050 FR-051, for Story 0)*: The answer key MUST record, for each case of FR-029 and each seeded user who tests it: the Home tiles shown and absent; the greeting for each fixed time; the header controls shown (Ask, capture inbox count) for each feature switch state; the counts behind each donut chart (by organisation type, for stakeholders and for organisations) that the user may open, and their totals; and the Home rows with and without a registered test card. Each entry MUST name the tests that use it. The shape of `expected` MUST be fixed by the entry's `kind`, so an entry of one kind with another kind's shape is refused. The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3; F-050 FR-051)
- **FR-031** *(was F-050 FR-052, for the "Use the theme" section)*: The style-guide sample MUST be extended by the pack generator, from the pack, for the "Use the theme" section (FR-058), marked as simulated data, and identical across two builds from the same configuration. (src: SYN-SEED-01, SYN-PRN-07 @ Synthetic Data Specification v1.3; SIM-PRN-08 @ Integration Simulation Specification v1.5; F-050 FR-052)

**Shell and Home look (product owner decisions, 7 Dec 2026)**

- **FR-032** *(owner P-01)*: Every button, tab label and menu item MUST show its words as written, not in upper case. The tokens `--component-button-primary-case` and its secondary twin, and the token for the tab label case, MUST be set to none. The SIMULATED DATA tag is a safety mark, not a button (FR-048). The DOM text MUST NOT change. The capitals in FS §9.2, §9.5 and S1 describe how the baseline mock-ups were drawn; the product owner, who owns the baseline content, chose sentence case (plan feedback 1, section 7). (src: product owner decision, 7 Dec 2026; FS §9.6 @ Functional Specification v1.5; F-050 tokens)
- **FR-033** *(owner P-02)*: The theme MUST set a refined system font stack, font weights and a type scale as tokens, with a named token each for headings, body, labels and numbers. No font file and no font service MAY be loaded (F-050 FR-012 holds). (src: product owner decision, 7 Dec 2026; F-050 FR-012)
- **FR-034**: The shell MUST show, at the top of the sidebar, a product mark and the app name (FR-046). The mark MUST be original and simple, built from tokens, and swappable by the brand setting F-050 proved (second brand). No organisation's or product's logo, name or colours MAY be used (FR-027). (src: product owner decision, 7 Dec 2026; FS §9.3 header row ("Logo left; app name") @ Functional Specification v1.5; design reference §1.1; F-050 brand setting)
- **FR-035**: The header MUST hold a user menu opened from an initials avatar (no photo, FR-027), in place of the large name button. The menu MUST hold what the header holds today: the user's name, sign out, and any theme or density choice the shell already offers. It MUST NOT add an action. (src: product owner decision, 7 Dec 2026; FS §9.3 ("user menu"); F-010 FR-021)
- **FR-036** *(amended by plan feedback 1)*: The header MUST hold a search box ("Search", with the Ctrl K hint) that opens the existing Ctrl-K palette as it is today, with no record search. **Under 768 CSS pixels the search entry is an icon button in the header that opens the same palette.** The Ask button MUST show only where its feature is switched on (F-010 FR-009). **The capture inbox count in the header is absent until F-018 is merged and switched on.** Notifications MUST be absent, not disabled, until their feature exists. (src: product owner decision, 7 Dec 2026; FS §9.3 header row @ Functional Specification v1.5; F-010 FR-009, FR-021; plan feedback 1 sections 6 and 7)
- **FR-037**: The sign-in page MUST be a designed page in the theme: on a centred card, the product mark, the app name, one sentence on what the hub is for and the existing sign-in button, on the canvas. The sign-in flow and every message state MUST be as before; no new behaviour. (src: product owner decision, 7 Dec 2026; F-004, F-010 sign-in)
- **FR-038**: The collapsible navigation groups of FR-016 MUST be kept, and the current item MUST be marked by more than colour (FR-046). (src: product owner decision, 7 Dec 2026; FR-016; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-039**: Home MUST be the "My work" page of FS §9.4 S1 inside the shell. Its page title MUST be the greeting "Good morning, <first name>", "Good afternoon, <first name>" or "Good evening, <first name>" by Canberra time (boundaries: A-07). A summary line of counts MUST be shown only when the features that supply the counts are merged (A-06); until then it MUST be absent. (src: product owner decision, 7 Dec 2026; FS §9.4 S1 @ Functional Specification v1.5)
- **FR-040**: Home MUST show the four tiles of S1: Log an interaction, Prepare a briefing, Check commitments, Find a stakeholder, as cards with round icon badges (FR-055). A tile MUST be shown only where the page or action behind it exists for the user's role, and otherwise MUST be absent, not disabled. Find a stakeholder exists today. (src: product owner decision, 7 Dec 2026; FS §9.4 S1; F-010 FR-029; F-013 FR-021)
- **FR-041** *(amended by plan feedback 1)*: Home MUST show the rows and cards of FR-055. A later feature fills a row by registering a Home card through the F-013 framework, the same way it registers a quick-create action (F-013 FR-021). **A registered card MUST appear only for a user who may open the record it shows. A card whose read is refused (403 or 404) shows nothing for that card, with no error text that hints at the record, and the row shows its empty state if no card is left. A card's trust facts come from the read's reply, never from the registering feature's own values.** Until a feature registers, each row shows a designed empty state that says in words what will appear there. **The two donut charts are filled now: they MAY show counts of stakeholders and organisations by organisation type, counting only records the user may open.** The plan names the read: an existing door with bounded paging if one fits, otherwise a new count door with an ADR, a contract and the same access rule as the list. No other count, no invented record and no other business data MAY be added. (src: product owner decision, 7 Dec 2026; plan feedback 1 sections 2 (11) and 7; FS §9.4 S1; F-013 FR-021; F-014 FR-002, FR-017; FS-ACC-05)
- **FR-042**: Home MUST end with a quiet help line (the S1 help strip, not a card) and MUST replace F-010's "There is nothing on your Home page yet" page. Any F-010 test that asserts that placeholder text MUST be updated to the new Home as a listed, mechanical change for the code owners; its access assertions MUST stay as they are. *Reviewer note*: the design target does not draw the help strip; FS §9.4 S1 lists it and the feedback does not remove it, so it is kept as a single line below the columns. The coordinator may drop it at the phase-1 review. (src: product owner decision, 7 Dec 2026; FS §9.4 S1; F-010 Home placeholder)
- **FR-043** *(amended)*: Changing how every screen looks is the purpose of this feature. Behaviour, data, access rules and DOM text of existing screens MUST NOT change; behaviour tests keep their assertions. Tests that assert on visual structure the theme replaces (for example the old Home placeholder) MUST be updated and listed for the code owners. (src: product owner decision, 7 Dec 2026; plan feedback 1 section 4)
- **FR-044** *(replaces the earlier FR-044 and SC-012)*: The G5 evidence MUST hold, for every screen in FR-056, a screenshot at 1280 by 800 CSS pixels in light, and for shell-home, sign-in, the stakeholder list and the person page also in dark and contrast. The G5 pack MUST place each beside `design/target.html` (panels 1 to 3 for shell-home, the stakeholder list and the person page) and list what matches. The coordinator checks every screenshot against the target at the stop after phase 1 and again at G5, and rejects any screen that does not match the target's sidebar, header, canvas, cards, badges and controls. (src: product owner decision, 7 Dec 2026; plan feedback 1 section 4)
- **FR-045** *(amended)*: The plan and tasks MUST put in phase 1 the tokens for the theme (brand, accent, canvas, card, badge, strip, dark and contrast), the shell (sidebar, header, user menu, search box), the page, card and section-title components, sign-in, Home with its tiles, empty states and donut charts (with the count read), then the stakeholder list and the person page. The build MUST **stop after phase 1** for the coordinator's screenshot review. Phase 2 holds every other screen in FR-056, the Ask pane, the style-guide section, the dark and contrast sets, the automated checks, accessibility, performance, the bundle budget and the evidence. The plan MUST stay within 40 tasks. (src: product owner decision, 7 Dec 2026; plan feedback 1 section 5; 40-task cap, coordinator decision under DLG-001)

**The theme on every screen (plan feedback 1, section 2; Source: product owner decision, 7 Dec 2026)**

- **FR-046 Sidebar**: The sidebar MUST be full height and filled with the brand token (default deep teal, `#0F6E56` in the target), with white text; an outline icon from the web app's icon set beside every item; the product mark and app name at the top; groups collapsible; the current item on a darker band with a light left bar (more than colour). It MUST collapse to icons from 768 to 1199 CSS pixels and become a menu button under 768. (src: `design/target.html` `.side`, `.nav`, `.mark`; FS §9.3, §9.7 @ Functional Specification v1.5; FR-016, FR-038)
- **FR-047 Header**: The header MUST be white, with a 3 px accent line in the second brand token (default amber) along its bottom; the page title large in the brand colour; on the right the search box ("Search", Ctrl K hint) that opens the existing palette (FR-036), then the initials avatar that opens the user menu (FR-035). Under 768 CSS pixels the search box is an icon button. (src: `design/target.html` `.head`, `.title`, `.search`, `.avatar`; FS §9.3; FR-035, FR-036)
- **FR-048 SIMULATED DATA tag**: The tag MUST stay on every page in simulated mode (it MUST be visible), but small and quiet above the page title, as in the target, not a dark block. It MUST keep its accessible name. (src: `design/target.html` `.sim`; F-050 FR-016 "simulated data tag"; FR-032)
- **FR-049 Canvas and cards**: The page background MUST be light grey and the content MUST be in white cards with radius and soft shadow tokens. Every page body MUST be made of these cards. (src: `design/target.html` `--canvas`, `.card`, `--radius`, `--shadow`)
- **FR-050 Section titles**: Every card that has a title MUST show a round brand-colour badge with a white icon, then the title in the brand colour. (src: `design/target.html` `.sec`, `.badge`)
- **FR-051 Type strips**: A card for a kind of item (interaction, commitment, issue, risk) MUST have a 4 px top strip in that kind's colour token, and MUST always show an icon and a word for the kind, so the strip is never the only signal. (src: `design/target.html` `.strip`, `--t-*`; NFR-UX-04 @ Non-Functional Specification v1.5)
- **FR-052 Controls**: Controls MUST be in sentence case; primary buttons MUST be filled with the brand colour and secondary buttons outlined in it; the grid and list toggles MUST be joined icon buttons with the selected one filled; inputs MUST have a hairline border; status MUST show as a rounded chip with a word. (src: `design/target.html` `.btn`, `.btn2`, `.toggle`, `.chip`; FR-032; NFR-UX-04)
- **FR-053 Type**: Text MUST use the system font stack, medium-weight titles and a page title of about 24 px; no font file (FR-033). (src: `design/target.html` `font-family`, `.title`; F-050 FR-012)
- **FR-054 Dark and contrast sets**: Each element of FR-046 to FR-053 MUST have its dark value and its contrast value, and the contrast report (FR-024) MUST cover every new pair. (src: F-050 FR-004 sets; NFR-UX-03 @ Non-Functional Specification v1.5)
- **FR-055 Home layout**: Home MUST follow panel 1 of the target. The page title is the greeting (FR-039). Below it the four tiles as cards with round icon badges, shown only where the page exists for the user's role (FR-040). The left column holds "Due soon", "Recent changes" (cards with type strips, two by two), "To confirm" and "Needs attention". The right column holds "Open risks" (a green, amber and red grid, with the counts stated in words for screen readers) and the donut charts "Stakeholders by organisation type" and "Organisations by type", each with a legend in words and a total. A row or card whose feature is not merged MUST show a designed empty state in the same card (badge, title, one sentence on what will appear). The two donut charts MUST be filled now (FR-041). The help line of FR-042 follows. (src: `design/target.html` panel 1; FS §9.4 S1 @ Functional Specification v1.5; FR-039 to FR-042)
- **FR-056 Every screen**: The theme MUST be applied to every screen on the base when F-051 reaches G5. Today that is: sign-in and every sign-in message state; access refused; the shell with Home, not found, refused, not ready yet (every menu item whose feature is not built), hub unavailable, privacy notice, the more panel, the user menu and the command palette; the stakeholder list and organisation list (card and table views); person and organisation record pages with their sections; the new person and new organisation forms; the archive, confirm, move-organisation, duplicate-warning and owner-picker dialogs; the style guide; and the framework proving pages. F-028's Ask pane and F-016's interaction screens merge before F-051 and are themed too. At the rebase before G5, any other screen then on the base is added. The plan lists each screen with the components it composes. (src: plan feedback 1 section 3)
- **FR-057 Automated checks**: New tests, run in the normal suite, MUST check that the sidebar's computed background equals the brand token on every route; every page title is in the brand colour; every card title has an icon badge; no button, tab or menu item has text-transform uppercase; and no element on any route has a colour, size or radius literal (the token-use lint, in fail mode). (src: plan feedback 1 section 4)
- **FR-058 Use the theme**: The style guide MUST gain a short "Use the theme" section naming the page, section-title and card components every later feature must compose, shown with pack data. It replaces the adoption guide and the family sections of the earlier spec. The style guide's access rules are F-050's (open by address only to any signed-in user, not in the navigation, unreachable in live mode). (src: plan feedback 1 section 1; F-050 FR-045 and its Q2; NFR-SEC-D07 @ Non-Functional Specification v1.5)

### Non-Functional Requirements

- **NFR-001**: Every screen of FR-056 MUST meet WCAG 2.1 level AA, work by keyboard with a visible focus, never use colour as the only signal, and follow FS §9.7. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FS §9.7 @ Functional Specification v1.5)
- **NFR-002**: Pages F-051 changes MUST load within 3 seconds for 95% of requests in simulated mode; FE-32 and FE-33 are measured and reported (FR-025). The independent accessibility audit and the load test at 200 users are F-036's. (src: NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31 to FE-33 @ frontend standard 2.7.0)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10 @ Non-Functional Specification v1.5)

### Key Entities

- **Theme tokens**: brand, accent, canvas, card, badge, strip (four kinds), chip, toggle, type roles, with dark and contrast values. Configuration of the existing token package, no business data.
- **Page, section-title and card components**: the three components every screen is made of. No data.
- **Home content**: greeting, tiles, rows, risk grid and two donut charts, shown from existing registries, the session and the count read (FR-041). No new business table.
- **Count read**: the counts of stakeholders and organisations by organisation type that the user may open, for the two donut charts. A read only, with the same access rule as the register list; no stored field (the plan names the door).
- **Home card**: a card a later feature registers through the F-013 framework for a Home row. A front-end registration, not a business table or a backend door (A-08).
- **Style-guide sample and answer-key entries (extended)**: pack-generated synthetic material for the "Use the theme" section and the tests. Test and demonstration only. **Source**: FR-030, FR-031.

No business table or field is added. The count read may add one read-only door (plan, ADR-F051-03).

## Success Criteria

### Measurable Outcomes

- **SC-006** *(was F-050 SC-006 for F-051)*: 0 colour, size, radius, spacing or duration values outside the tokens on any route; the contrast report lists 100% of FR-046 to FR-055 token pairs and 0 fail. (src: FR-021, FR-024, FR-057)
- **SC-007**: 100% of the screens of FR-056 pass the keyboard, screen-reader, focus, reduced-motion, 200% zoom and 320-pixel checks; 100% of F-010, F-013, F-014 and F-050 behaviour tests pass with 0 changes to what they assert about behaviour. (src: FR-025, NFR-001)
- **SC-008**: At least 95% of page loads of the pages F-051 changes complete within 3 seconds in simulated mode; LCP, INP, CLS and first-load size are reported. (src: FR-025, NFR-002)
- **SC-010**: 100% of FR-029 cases are in the pack with an answer-key entry; two builds are identical; both new schemas compile; 100% of merged features' pack tests pass; all pack safety checks pass. (src: FR-029 to FR-031)
- **SC-011**: The G5 pack holds a recorded design review against design reference §2 with 0 findings open, and the side-by-side evidence of FR-044. (src: FR-025, FR-027, FR-044)
- **SC-013**: 0 buttons, tab labels or menu items render in upper case (computed text transform none), 0 DOM text changes; the app requests 0 font files and 0 font services. (src: FR-032, FR-033, FR-057)
- **SC-014**: For 100% of seeded users, the Home tiles shown equal the answer key, with 0 disabled tiles; each row and card shows its designed empty state when no Home card is registered, with 0 invented counts or records; "There is nothing on your Home page yet" appears 0 times. (src: FR-040 to FR-042, FR-055)
- **SC-015**: Phase 1 of the tasks holds the Story 0 work named in FR-045 and ends with a stop; the total is 40 tasks or fewer. (src: FR-045)
- **SC-016**: On 100% of routes in the test list, the sidebar's computed background equals the brand token, every page title is in the brand colour, every card title has an icon badge, 0 buttons, tabs or menu items are in upper case, and 0 elements carry a colour, size or radius literal. (src: FR-046, FR-047, FR-050, FR-052, FR-057)
- **SC-017**: 100% of the screens of FR-056 have a 1280 by 800 light screenshot, and 4 of 4 named screens also have dark and contrast screenshots, each listed beside the target with what matches; 0 screens rejected by the coordinator at G5. (src: FR-044)
- **SC-018**: For 100% of seeded users, the two donut charts' counts and totals equal the answer key and count only records the user may open; a user who may open none sees a total of 0. (src: FR-041, FR-055)
- **SC-019**: 0 Home cards show text for a refused read; 100% of registered test cards show trust facts equal to the read's reply. (src: FR-041)
- **SC-020**: The "Use the theme" section is on the style guide with the three components named and shown with pack data only. (src: FR-058)

## Assumptions

- **A-01 — Built on F-050 (Observed)**: F-050 is merged (`a227fd7`, G5 approved 7 Dec 2026, pack 2.9.0). Its tokens, primitives, trust strip, style guide and proof harness exist and are reused, not rebuilt (`moved-to-F-051.md`, "Notes for the F-051 author"; F-050 G5 record).
- **A-04 — No new business door, one possible read**: the theme adds no business behaviour. The only possible new door is the count read for the two donut charts (FR-041); if no existing door fits, the plan adds it with an ADR, a contract and a G3 change request (the plan names it).
- **A-06 — Count features not merged (Assumption)**: the summary line of counts on Home needs features that are not merged (confirm: F-018; commitments due: F-021). The plan names them; until each is merged its count is absent. Owner to confirm: product owner, G2.
- **A-07 — Greeting boundaries and name (Assumption; Q6, assumed - pending review)**: no approved source sets the hours. "Good morning" is before 12:00, "Good afternoon" from 12:00 to 16:59 and "Good evening" from 17:00, in Canberra time. The first name is the first word of the signed-in user's display name; if the session holds none, the greeting has no name. Owner to confirm: product owner, G2.
- **A-08 — Home card registration is a framework change, not a door (Assumption)**: the owner decided Home cards are registered through the framework, the way F-013 FR-021 registers quick-create actions. If the plan finds this changes the framework's public interface, it needs an ADR and a G3 change request. Owner to confirm: architect, G3.
- **A-09 — Hero button (Proposal; Q7, assumed - pending review)**: FS §9.4 S1 also shows a primary button in the hero. PROPOSAL P-04: show it only where the "Log an interaction" tile is shown, in sentence case (FR-032). Owner to confirm: product owner, G2.
- **A-10 — Outline icons (Assumption)**: the web app's icon set holds 17 text-character icons and no icons for navigation items or section badges. The plan extends the same `Icon` component with outline icons drawn for the hub (inline vector paths in the repository, no package, no file, no font). Owner to confirm: tech lead, G3.
- **A-11 — Screens not yet on the base (Assumption)**: F-016's and F-028's screens are not on this checkout. They merge before F-051 reaches G5 (plan feedback 1); the plan lists the components they will compose, and the rebase adds any screen then present. Owner to confirm: coordinator.
- **A-12 — Target values are proposals for tokens (Observed in the target's header comment)**: the hex values in `design/target.html` are proposals; the plan names the tokens, and the second-brand profile can override the brand and accent semantic colours only (F-050 rule).

## Dependencies

| Feature | What F-051 needs from it | State |
|---|---|---|
| F-050 Design system and modern UI theme | Tokens, primitives, trust strip, style guide, proof harness, pack 2.9.0 and its answer key | Merged (`a227fd7`) |
| F-010 Web app shell | Shell, navigation, command palette, page registry (FR-029), Ask pane switch (FR-009) | Merged |
| F-013 Record screens framework | Record header, lists, quick-create registry (FR-021), read doors | Merged |
| F-014 Stakeholder register | Register screens, doors and answer key (tests must still pass); the lists the count read must match | Merged |
| F-003, F-048 Synthetic data pack | Generator, cast, answer key this feature extends | Merged |
| F-016 Interaction screens, F-028 Ask pane | Screens that are themed here once on the base (FR-056) | Merge before F-051 reaches G5 (A-11) |

Features that compose F-051 when built: every later screen (they compose the page, section-title and card components, FR-058). Features that fill Home rows and counts: F-018, F-021, F-023 and the others that register a Home card.

## Out of scope

Anything F-050 delivers (tokens, primitives, trust strip, people directory family, conversation list, style guide page and its access rule, the SIMULATED DATA tag, density; the shell theme is F-050's, and F-051 changes how every screen looks on top of it). **Moved out with their stories** (`review/moved-out.md`): the work-record family (FR-001 to FR-003, FR-006, FR-007 to F-021, F-022, F-023); the board view (FR-004, F-021) and the risk matrix (FR-005, F-023); the light social feed family (FR-008 to FR-014, FR-020, to F-035, with the timeline parts available to F-016); command bar refinements (FR-015, FR-028: the existing Ctrl-K palette stays as it is; the header search box opens it; refinements go to the feature the product owner names for record search); the Ask pane frame (FR-017 to FR-019: F-028 owns its pane, F-051 only restyles it); the adoption guide and family style-guide sections (FR-022, FR-023: replaced by "Use the theme", FR-058). Also out of scope: business behaviour of any screen; saving list views (F-027); Ask pane content (F-028, F-019); **record keyword search** (NFR-DAT-10, keyword half), not added by coordinator decision (most restrictive): it needs a new backend search door across stores and an access check for each, and its carrier is open with the product owner; notifications (absent until their feature exists); counts and records on Home rows other than the two donut charts (the registering features'); a photo of any person; a new font. (src: F-051 brief; F-050 spec "Out of scope"; plan feedback 1 section 1)

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI behaviour in the theme |
| 2 — Pilot on mocks and synthetic data; no connector live | NFR-003; no connector is touched except the simulated register read of FR-041 |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-029 |
| 5 — Names screened against a test list only | FR-029: people come only from the cast; any new invented name is screened |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting or service |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row. Ids the earlier spec claimed and that moved out are listed with their carrying feature, so none is claimed without a requirement.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS §9.3 application shell | Functional Specification v1.5 | Covered in part (look) | FR-016, FR-034 to FR-038, FR-046, FR-047; Story 0 sc. 1 to 3 | Ask pane content and frame: F-028; record search: the feature the product owner names; notifications: F-032; footer links: not decided here |
| FS §9.3 header row ("Logo left; app name; global search; Ask button; capture inbox count; notifications; user menu") | Functional Specification v1.5 | Covered (look; items shown only where their feature is on) | FR-034 to FR-036, FR-047; Story 0 sc. 2, 3 | Ask: F-028; capture inbox count: F-018; notifications: F-032 |
| FS §9.4 S1 Home (hero greeting, four tiles, card rows, help strip) | Functional Specification v1.5 | Covered (page of the shell; rows empty until features register cards; two charts filled) | FR-039 to FR-042, FR-055; Story 0 sc. 10 to 14; SC-014, SC-018 | Counts and row contents: F-018, F-021, F-023 and the registering features (A-06); hero button: P-04 |
| FS §9.4 S8 to S12, S6, S7, S21, S2 | Functional Specification v1.5 | Out of scope here | — | Work-record and feed patterns moved out: F-021, F-022, F-023, F-026 (work record), F-016, F-018, F-035 (feed); screens themed here only when on the base (FR-056) |
| FS §9.4 S1 to S21 (not built) | Functional Specification v1.5 | Out of scope here | — | Each screen: its own feature, which composes the "Use the theme" components (FR-058) |
| FS §9.2 button case, FS §9.5 components | Functional Specification v1.5 | Covered, with an owner decision departing from the capitals | FR-032, FR-052; Story 0 sc. 7 | Owner decision of 7 Dec 2026 settles it (plan feedback 1 section 7); a baseline change note is for the baseline owner |
| FS §9.1 caution 2 | Functional Specification v1.5 | Covered | FR-027; Story 1 sc. 6 | Client brand values: settings (F-050) |
| FS §2.2 security roles | Functional Specification v1.5 | Covered | Actors and access; FR-040 (tiles by role), FR-041 (counts by access) | Rights themselves: F-006 |
| FS §9.6 content style | Functional Specification v1.5 | Covered | FR-026, FR-032; Story 1 sc. 5; Story 0 sc. 7 | — |
| FS §9.7 responsive | Functional Specification v1.5 | Covered in part | FR-046, FR-047, NFR-001; Story 0 sc. 2 | Board, matrix and Ask pane widths: F-021, F-023, F-028 |
| FS-ACC-05 | Functional Specification v1.5 | Covered (Home cards and counts) | FR-041; Story 0 sc. 13, 14 | Column security: F-006 |
| NFR-DAT-10 (keyword search half) | Non-Functional Specification v1.5 | Out of scope | Out of scope section | Needs a new backend search door; carrier open with the product owner |
| Design reference §1.1 (slim top bar, product mark, user menu, search entry) | design-reference draft 30 Nov 2026 | Covered | FR-034 to FR-036, FR-038, FR-046, FR-047; Story 0 | — |
| Design reference §2 | design-reference draft 30 Nov 2026 | Covered | FR-027; Story 1 sc. 6 | — |
| NFR-UX-01, 03, 04, 05, 06 | Non-Functional Specification v1.5 | Covered | FR-024, FR-025, NFR-001; Story 1 sc. 1, 2 | Independent audit: F-036 |
| NFR-UX-07 | Non-Functional Specification v1.5 | Covered | FR-021, FR-057; Story 0 sc. 16 | — |
| NFR-UX-09, NFR-UX-10 | Non-Functional Specification v1.5 | Covered | FR-026 | — |
| NFR-PERF-02, NFR-PERF-11 | Non-Functional Specification v1.5 | Covered in part | FR-025, NFR-002; Story 1 sc. 4 | Load test: F-036 |
| NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | FR-058, NFR-003 | — |
| NFR-INT-09, NFR-INT-10 | Non-Functional Specification v1.5 | Covered | NFR-003 | — |
| SIM-PRN-08 | Integration Simulation Specification v1.5 | Covered | FR-031 | — |
| SIM-DAT-01 to 03 | Integration Simulation Specification v1.5 | Covered | FR-029 | — |
| SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-030; Story 2 | — |
| SYN-SAF-01, 06, 09, 10; SYN-GEN-03, 06; SYN-TIM-01; SYN-SEED-01; SYN-PRN-07 | Synthetic Data Specification v1.3 | Covered | FR-029, FR-031; Story 2 | Client clearance of names: F-036 (decision 5) |
| BI-02 | Business intent 1.0 | Covered | FR-027; Story 1 sc. 6 | — |
| FE-26 | frontend standard 2.7.0 | Covered | FR-021, FR-057 | — |
| FE-31 to FE-35 | frontend standard 2.7.0 | Covered | FR-025, NFR-002 | — |
| FS-COM-03, FS-COM-05, FS-NOT-01, FS-RSK-01, FS-POS-07, FS-RPT-06, FS-SOC-01 to 06, D2, BRU-02, BRU-12, BRU-14, NFR-AI-06, NFR-PRV-04, NFR-SEC-D08, FE-12, FE-14 to FE-16, FE-19 to FE-22 | Functional / Non-Functional Specification v1.5; frontend standard 2.7.0 | Out of scope here (claimed by the earlier spec) | — | Moved out with the work-record, board, matrix and feed stories to F-021, F-022, F-023, F-035, F-016, F-018, F-025 (`review/moved-out.md`) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Every signed-in hub user (the nine FS §2.2 roles) | Sees the themed shell and Home (tiles only for what their role reaches, FR-040; chart counts only for records they may open, FR-041); opens the style guide when not live. **Source**: FS §2.2; F-010 FR-006 | Unchanged: what F-006, F-010, F-013, F-014 and F-050 already allow |
| Developers of later features | Read the style guide's "Use the theme" section and compose the three components | Synthetic data only |
| Synthetic-data maintainer and tests | Rebuild the pack, sample and answer key | Synthetic data only |

No role gains a right. Hiding an action is not the control; the backend refuses what a role does not allow (FE-14; F-013 FR-017).

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Counts by organisation type for the donut charts | general (counts over records the user may open) | Existing data, new read | No (counts only) |
| Home cards from later features | as the registering feature's record | Existing data, new view | As the record |
| Style-guide sample and answer-key entries (extended) | general; synthetic, test and demonstration only | New | References invented people |

No business table or field is added. (src: Data Classification and Privacy Standard v2.4.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user, through existing F-013 and F-014 doors and the one count read of FR-041 (plan: ADR-F051-03) | Counts by organisation type for the user's visible records | general | Simulated only in this build |

No other system is touched. **Source**: integration-catalogue.yaml (SYS-006, CON-08); F-014 FR-002, FR-017.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-UX-01, 03, 04, 05, 06 | Accessibility, contrast, colour never alone, keyboard, responsive |
| NFR-UX-07 | Components take values from tokens only |
| NFR-UX-09, NFR-UX-10 | Plain English and helpful errors |
| NFR-PERF-02, NFR-PERF-11 | Page load (3 s for 95%) and front-end budgets |
| NFR-SEC-D07 | Synthetic data |
| NFR-INT-09, NFR-INT-10 | Mocks with no tenant |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Home card rows (each card only for a user who may open its record, FR-041) and the two donut charts (counts over visible records only). Ring-fencing and residency assessment (D14) before G3 |
| Scores, ranks, profiles or records opinion about a person | No | Nothing is scored or ranked; counts by organisation type are about organisations, not people. The privacy assessment (D12) records that REG-004 is not engaged |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 for the count read (plan). If it is a new door, the connector and mock change under D11 |
| Needs live use of a system the catalogue marks `not_approved` | No | No live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent |
| Adds an AI behaviour, source or agent | No | No AI in the hub or a mock. The coding agent writes generator configuration under WVR-002 (FR-029) |
| Adds a licence, service or usage charge | No | No licence, service or dependency. The cost model (D13) states zero, with the reason |
| Touches a regulatory obligation | Yes | Potential row: REG-001 (Home counts and cards are new surfaces). The compliance owner decides applicability |
| Changes a public interface or contract | Yes (possible) | The count read, if no existing door fits (ADR-F051-03, CR-F051-04); Home card and header control registries (A-08) |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | F-050's parts and pack 2.9.0 are reused | Tech lead | G3 |
| A-04 | Assumption | One possible new read for the donut counts; otherwise ADR and G3 change request | Architect | G3 |
| A-06 | Assumption | Home's summary line of counts is absent until the features that supply the counts are merged | Product owner | G2 |
| A-07 | Assumption | Greeting hours: morning before 12:00, afternoon 12:00 to 16:59, evening from 17:00, Canberra time; first name from the display name | Product owner | G2 |
| A-08 | Assumption | Registering a Home card is a framework change, not a new door; otherwise ADR and G3 change request | Architect | G3 |
| A-10 | Assumption | Outline icons are added to the existing icon component, no package | Tech lead | G3 |
| A-11 | Assumption | F-016's and F-028's screens merge before F-051 reaches G5 and are themed then | Coordinator | G4 |
| A-12 | Observation | Hex values in the design target are token proposals | Tech lead | G3 |
| P-04 | Proposal (A-09, Q7) | The hero primary button "Log an interaction" shows only where the tile shows, in sentence case | Product owner | G2 |
| Q6, Q7 | Assumed default - pending review | See Clarifications and `clarifications-pending.md` | Product owner | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Common theme, primitive, trust strip, themed screen | **Proposed for the glossary** by F-050 (OI-F050-08); owner: glossary owner |
| Home card, type strip, design target | **Proposed for the glossary**; defined in this spec's Terms paragraph |
| Stakeholder, organisation, interaction, commitment, issue, risk, role, sensitivity | Glossary 2.2.0 and FS 5.2 |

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
| `specs/051-design-system-families-for/design/target.html` | Design target, 7 Dec 2026 (acceptance picture) | `e8b004dd6bbc` |
| `specs/051-design-system-families-for/review/plan-feedback-1.md` | Plan feedback 1, 7 Dec 2026 | `5f57798b88f6` |
| `specs/051-design-system-families-for/review/spec-feedback-1.md` | Spec feedback 1, 7 Dec 2026 (the coordinator's `.sdd/coordinator/owner-decisions-2026-12-07.md` is not in this checkout) | `a69c5b167f05` |
| `specs/051-design-system-families-for/review/moved-out.md` | Moved-out record (this revision) | recorded in the G2 pack |
| `specs/050-design-system-and-modern/evidence/before/shell-home.light.png` | F-050 before picture | `fa02d1ff1d0f` |
| `specs/050-design-system-and-modern/evidence/after/shell-home.light.png` | F-050 after picture | `0a03b9d86e1b` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec, G2 approved | `ea5835680ebf` |
| `specs/050-design-system-and-modern/review/moved-to-F-051.md` | 6 to 7 Dec 2026 | `d6fd2167a1f7` |
| `governance/approvals/050-design-system-and-modern/G5.yaml` | 7 Dec 2026 (pack 2.9.0) | `e74c73b080ae` |
| `data/synthetic/config/design-system-plan.json` | F-050 case list | `5b8a75dc4309` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record). Plan feedback 1 has been applied to the spec (theme on every screen, FR-046 to FR-058, SC-016 to SC-020; stories and requirements moved out). The earlier G2 approval is stale; the coordinator re-approves G2 after this round.
