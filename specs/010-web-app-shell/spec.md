# Feature Specification: Web App Shell

**Feature Branch**: `sdd/F-010`

**Created**: 2026-12-03

**Status**: Draft (revised after spec feedback 1, 2026-12-03)

**Input**: User description: "Feature F-010 - Web app shell. Create the feature with --number 10 --short-name web-app-shell. Describe WHAT is wanted and why, never how it is built. Brief: The frame every screen sits in (FS section 9): navigation, layout, the signed-in user's identity and role lens, error and empty states, and a visible "SIMULATED DATA" marker outside live mode. Meets the accessibility baseline from the first screen. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: Any business screen. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

## Clarifications

### Session 2026-12-03 (spec feedback 1: decisions from the product owner)

The product owner decided D1 to D5 and accepted P1 to P3 into scope (`review/spec-feedback-1.md`). These are a person's decisions, not assumed defaults:

- D1 (roles): the shell uses the nine security roles of FS §2.2 with their exact names (SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Approver, SRIH Data Steward, SRIH Executive, SRIH Hub Administrator, SRIH Compliance Reviewer, SRIH Support Admin (UST)). Board report reader is a persona (FS §2.1) with no hub role: it receives packs and does not sign in at MVP. An account in the identity seed's "SIM Board report reader" group maps to no role and sees F-004's "no hub role" page.
- D2 (role names): F-004 supplies group ids, not role meaning. The group-to-role mapping is the F-006 setting; F-010 reads role names from it. F-004's current `/api/me` answer holds the display name and group ids only, so if the shell needs role names in that answer, that is a public API change that needs an ADR and a G3 change request (named at plan, not decided here). The F-004 signed-in page (`SignedInHome`) shows the user principal name and raw group ids, which FR-004 forbids; the shell replaces it.
- D3 (marker): the existing marker switch shows the marker only when the mode is "simulated" (`web-settings.ts`, and the `/api/me` flag). It changes to fail safe: shown for simulated, sandbox and a missing or unreadable mode; hidden only for live (FR-010).
- D4 (Teams): the shell runs inside a Teams tab (FR-028; FS-CAP-08, FS §3 "opened in the browser and as a Teams tab"). The Teams app package and Teams SSO stay with F-018 (OI-02).
- D5 (Compliance Reviewer): Home only at this feature. The audit and access report page arrives with F-034, so no navigation item exists for it yet.
- P1, P2, P3 accepted into scope: command palette (FR-029), "Why can't I open this?" message (FR-030), status strip (FR-010, FR-031).

### Session 2026-12-03 (specify, headless defaults)

No person was available to answer. Five questions were found. Q1 was revised after feedback 1 (nine roles). For each, the default that is most restrictive, cheapest to reverse and closest to the baseline was applied and is marked `(assumed - pending review)`. Options and reasoning are in `clarifications-pending.md`. None of these is a person's decision; the product owner confirms or changes each one at G2.

- Q1: Which navigation items does each security role see? → A: the table in FR-006, read from FS §2.2: an item is shown only to a role that FS §2.2 gives read access to the records behind it (assumed - pending review).
- Q2: What is the "role lens" the shell carries? → A: the signed-in user's own hub roles, shown in the user menu and used to choose the navigation (FR-004 to FR-007). Filtering business lists by stakeholder role (FS-ROL-01 to FS-ROL-04) is F-015; the shell only keeps the place for the role filter chip in the page area (FR-003) (assumed - pending review).
- Q3: What theme values does the shell use before the client's brand values exist? → A: neutral placeholder token values that pass the contrast rules, marked as placeholders and as simulated; the client's brand values are a client setting supplied by the design lead (FR-018, FR-019) (assumed - pending review).
- Q4: What does the shell show for a control or navigation item whose feature is not built yet? → A: a navigation item allowed for the user's role is shown and opens a "not ready yet" page with the page title and an empty state; a header control (search, Ask, capture inbox count, notifications) and a phone bottom-bar item whose feature is not built is not shown at all (FR-008, FR-009) (assumed - pending review).
- Q5: How is "first use" known for the privacy notice? → A: the notice is shown at the user's first sign-in on each browser, remembered on that browser only as a yes/no mark with no personal data, and is always reachable from the footer (FR-022) (assumed - pending review).

## User Scenarios & Testing *(mandatory)*

Terms: a **hub user** is a member of the client's staff who signs in (F-004). A **security role** is one of the nine roles in FS §2.2, named exactly as there ("SRIH Engager" to "SRIH Support Admin (UST)"); a hub user's roles come from the hub groups they hold, through the group-to-role mapping that F-006 owns. **Board report reader** is a persona (FS §2.1) with no hub role: it receives packs and does not sign in at MVP. The **shell** is the frame every screen sits in: header, left navigation, page area, footer and the status strip with the "SIMULATED DATA" marker (FS §9.3; design reference §1.1). A **navigation item** is one of the fifteen entries FS §9.3 lists under five groups. A **business screen** is any screen in FS §9.4 (S1 to S21). The **environment mode** is the setting that says whether the environment runs on simulated, sandbox or live connections; live exists only in a client environment (NFR-INT-05). A **seeded user** is an account in the identity seed built by F-003 and F-004. (src: FS §2.1, §2.2, §9.3, §9.4 @ Functional Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; SIM §3.1 @ Integration Simulation Specification v1.5)

### User Story 1 - A signed-in user finds their way around the hub (Priority: P1)

After signing in, a hub user sees one consistent frame: a header with the app name and their own name, a left navigation grouped by task, a page area with a page title, and a footer. They can move between pages and always know where they are.

**Why this priority**: Every later screen sits in this frame. Without it no business screen can be reached or tested.

**Independent Test**: Sign in as a seeded Engager in simulated mode; check the four zones are present on the landing page and on every navigation item's page, that the current item is marked, and that the page title matches the item.

**Acceptance Scenarios**:

1. **Given** a seeded hub user signs in in simulated mode, **When** the first page opens, **Then** the Header shows the logo place, the app name, the status strip and the user menu; the left navigation shows the five groups in the FS §9.3 order (My work, Relationships, Engagement, Insight, Care) holding only the items FR-006 allows; the page area shows a page title; the footer shows help, support contact, privacy notice, version and Acknowledgement of Country.
2. **Given** the user selects a navigation item, **When** its page opens, **Then** the page title names that item, the item is marked as current in words that a screen reader announces as well as visually, and the browser's address changes so the back button returns to the previous page.
3. **Given** the user opens the address of a navigation item directly, **When** their role allows that item, **Then** the same page opens as by selecting it.
4. **Given** a page opens, **When** it is shown, **Then** the page area holds a place for the role filter chip under the page title, which a business screen fills (F-015); on a shell page it is empty and announces nothing.
5. **Given** the user selects Home, **When** it opens, **Then** they see the page title "Home" and the shell's empty state; no business data is shown (S1 content is not in this feature, OI-04).
6. **Given** a navigation item the user's role allows whose screen is not built yet (for example Stakeholders), **When** the user selects it, **Then** a page opens with the title "Stakeholders" and the empty state "This part of the hub is not ready yet. Go to Home." with a link to Home.
7. **Given** none of global search, Ask, capture inbox count or notifications is built, **When** any page is shown, **Then** none of those header controls is shown, and no control in the header does nothing when used.
8. **Given** the automated page test runs in simulated mode, **When** it opens each shell page repeatedly, **Then** 95% of loads complete within 3 seconds, the main content shows within 2.5 seconds, and input gets a response within 200 milliseconds.

---

### User Story 2 - The user sees who they are signed in as and what their roles let them reach (Priority: P1)

The Header shows the signed-in user's name. The user menu shows their name and their hub roles by their FS §2.2 names, and a way to sign out. The navigation shows only the items their roles allow, so people are not shown doors they cannot open.

**Why this priority**: The functional specification requires the web app to show only the menu items the user's roles allow (FS-ACC-01). A user must also be able to see which account they are using on a shared device.

**Independent Test**: For every active seeded hub user, sign in and compare the user menu's name and role names, and the set of navigation items, with that user's answer-key entry (FR-025).

**Acceptance Scenarios**:

1. **Given** a seeded user who holds one role, **When** they open the user menu, **Then** it shows their display name, the exact FS §2.2 name of their role (for example "SRIH Engager", never a group name or group id), and a **Sign out** action that F-004's sign-out performs.
2. **Given** a seeded user who holds two or more roles, **When** they open the user menu, **Then** every role is listed, and the navigation shows every item that any of their roles allows (the union).
3. **Given** each of the nine security roles, **When** a seeded user holding only that role signs in, **Then** the navigation shows exactly the items in FR-006's row for that role, and a group with no allowed item is not shown.
4. **Given** a user whose role does not allow a navigation item, **When** they open that item's address directly, **Then** they see the message of FR-030 ("You can't open this page with your current access. It needs the role <role name>. Ask your hub administrator. Go to Home.") with a link to Home; the page shows nothing of the item behind it and does not say whether any record exists.
5. **Given** the backend-for-frontend says the user holds no hub role (including a member of the seed's "SIM Board report reader" group, which maps to no role), **When** the shell would open, **Then** the user is shown F-004's "no hub role" ("not allowed") page and the shell is not shown.
6. **Given** the user menu is open, **When** the user presses Escape, **Then** it closes and focus returns to the control that opened it.

---

### User Story 3 - Anyone looking at the screen knows the data is simulated (Priority: P1)

Outside live mode, every page carries a visible "SIMULATED DATA" marker in the status strip of the Header, so nobody mistakes invented data for real records, including on a printout or a screenshot.

**Why this priority**: The simulation specification requires every screen to carry the marker (SIM-PRN-08). The pilot runs only on synthetic data (manifest decision 6), so a missing marker could make invented content look real.

**Independent Test**: Open every shell page and state in simulated mode and check the marker is present and readable; then check it with the environment mode set to sandbox, missing and unreadable; then supply the live value to the web app alone and check it is absent.

**Acceptance Scenarios**:

1. **Given** the environment mode is simulated, **When** any page or state of the shell is shown (including sign-in, error, not found and "not ready yet" pages), **Then** the status strip shows the words "SIMULATED DATA" as text, with contrast of at least 4.5:1 against its background, and a screen reader can reach it.
2. **Given** the environment mode is sandbox, **When** any page is shown, **Then** the marker is shown as in scenario 1.
3. **Given** the environment mode setting is missing or has a value the web app does not recognise, **When** any page is shown, **Then** the marker is shown (fail safe). This changes today's behaviour, where the marker shows only for "simulated" (D3).
4. **Given** the web app alone is given the value live in a test, with no connector and no environment set to live, **When** any page is shown, **Then** the marker is not shown.
5. **Given** a page is printed in simulated mode, **When** the printout is produced, **Then** it carries "SIMULATED DATA".
6. **Given** the user resizes to any width in FS §9.7 or zooms to 200%, **When** the page is shown, **Then** the marker stays visible and is not covered by other content.
7. **Given** the user looks for a way to hide or dismiss the marker, **When** they use any control, **Then** none hides it.

---

### User Story 4 - A keyboard or screen-reader user can use the frame from the first screen (Priority: P1)

The shell meets the accessibility baseline (WCAG 2.1 level AA) so every later screen starts from an accessible frame.

**Why this priority**: NFR-UX-01 and NFR-UX-05 apply to every screen; retrofitting a frame later is costly.

**Independent Test**: Run an automated accessibility check on every shell page and state, then do a keyboard-only walk-through of the header, navigation, user menu, page area and footer at each width in FS §9.7.

**Acceptance Scenarios**:

1. **Given** a keyboard-only user on any page, **When** they press Tab first, **Then** a "Skip to main content" link appears and moves focus to the page area.
2. **Given** a keyboard-only user, **When** they tab through the shell, **Then** every control is reached in a logical order, each shows a visible focus indicator, and none traps focus.
3. **Given** a screen-reader user, **When** they list the page's regions, **Then** the header, navigation, main page area and footer are each announced as a distinct region, and the page has one main heading that matches the page title.
4. **Given** every pair of foreground and background tokens the shell uses, **When** contrast is measured, **Then** text reaches at least 4.5:1, large text and interface parts at least 3:1; where white text on the brand primary colour fails, the brand dark colour is used instead.
5. **Given** the current navigation item, the marker or any status the shell shows, **When** colour is removed, **Then** the meaning is still given by text or an icon with a text name.
6. **Given** the page is zoomed to 200% or shown 320 CSS pixels wide, **When** the user reads it, **Then** no content or function is lost and no sideways scrolling is needed except for content that needs two dimensions.
7. **Given** the user moves to a new page, **When** it opens, **Then** the browser tab title names the page and focus moves to the page's main heading.
8. **Given** a second set of token values is supplied as settings in a test, **When** the shell is shown, **Then** its colours, type and spacing change to the new values with no code change, and the contrast report is produced again for the new values.
9. **Given** the token set as delivered, **When** a reviewer reads it, **Then** every value FS §9.2 marks "[Sample]" or leaves to the site is marked as a placeholder, and no value is attributed to a real organisation's brand.

---

### User Story 5 - The frame works on desktop, tablet and phone widths (Priority: P2)

The layout follows the responsive rules of FS §9.7, so the hub is usable on a laptop and in Teams on a phone.

**Why this priority**: NFR-UX-06 needs the same experience across devices; the rules are set once, in the frame.

**Independent Test**: Show the shell at 1280, 1000 and 375 CSS pixels wide and check the navigation form at each.

**Acceptance Scenarios**:

1. **Given** a width of 1200 CSS pixels or more, **When** the shell is shown, **Then** the full shell is shown with the left navigation showing group names and item names.
2. **Given** a width from 768 to 1199 CSS pixels, **When** the shell is shown, **Then** the left navigation collapses to icons, each with an accessible name and a visible label on focus or hover.
3. **Given** a width under 768 CSS pixels, **When** the shell is shown, **Then** a bottom bar replaces the left navigation, holding Home and More, plus Capture, Ask and Search once their features exist (FR-009); More opens the full navigation the user's roles allow.
4. **Given** the user collapses or expands the left navigation at desktop width, **When** they move to another page, **Then** their choice is kept for the rest of the session.
5. **Given** the seeded hub user with the longest display name, **When** the shell is shown at each width in scenarios 1 to 3, **Then** the name is shown in full or shortened with the full name available to a screen reader and on focus, and nothing overlaps.

---

### User Story 6 - Errors and empty states tell the user what happened and what to do (Priority: P2)

When something goes wrong in the frame, or a page has nothing to show, the user gets one plain sentence about what happened and one action, never a blank page or a technical message.

**Why this priority**: NFR-UX-10 and FS §9.5 set one pattern for every error and empty state; later features reuse it.

**Independent Test**: Drive each situation in FR-012 to FR-016 and FR-030 in simulated mode (the backend-for-frontend down, an unknown address, a page the role does not allow, a fault inside a page, an empty page) and compare the text and action shown with FR-012 to FR-016.

**Acceptance Scenarios**:

1. **Given** the backend-for-frontend does not answer, **When** the shell needs it (on opening or on moving to a page), **Then** the user sees "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." with a **Try again** action; no partial shell with stale identity is shown.
2. **Given** the user opens an address the hub does not have, **When** the page opens, **Then** they see "We can't find that page. Check the address or go to Home." with a link to Home, inside the shell.
3. **Given** a fault happens while a page's content is being shown, **When** it is caught, **Then** only the page area shows "Something went wrong on this page. Try again, or go to Home." with **Try again** and a link to Home; the header, navigation, footer and marker stay usable.
4. **Given** a page has nothing to show, **When** it opens, **Then** it shows the empty state: one sentence and one action, for example "This part of the hub is not ready yet. Go to Home."
5. **Given** any error or empty state, **When** it is shown, **Then** its text reads at about a Year 8 level, uses second person, names a next step, shows no code, stack trace, record identifier or technical term, and the action is a button or link that names the action.
6. **Given** the user's session times out, **When** they next act, **Then** F-004's time-out message is shown and the shell is not shown until they sign in again.

---

### User Story 7 - The user knows what the hub captures and why, and where to get help (Priority: P3)

On first use the user sees a short privacy notice; the footer always links to it, to help and to the support contact, and shows the version and an Acknowledgement of Country.

**Why this priority**: NFR-PRV-06 requires the notice on first use and in the footer. The content is supplied by the client, so this story shows the frame for it.

**Independent Test**: Sign in as a seeded user on a fresh browser profile; check the notice is shown once; sign in again on the same browser and check it is not shown; check the footer links on every page.

**Acceptance Scenarios**:

1. **Given** a seeded user signs in for the first time on a browser, **When** the shell opens, **Then** the privacy notice is shown with an action **I understand**; after it, the shell is usable.
2. **Given** the same user signs in again on the same browser, **When** the shell opens, **Then** the notice is not shown again.
3. **Given** any page, **When** the user selects **Privacy notice** in the footer, **Then** the same notice opens.
4. **Given** any page, **When** the footer is shown, **Then** it shows Help, the support contact, Privacy notice, the version of the build, and the Acknowledgement of Country, each from a setting; in the UST profile each content value is a placeholder marked as one.

---

### User Story 8 - Testers get the expected shell for every seeded user from the pack (Priority: P2)

A tester or an automated test needs to know, for each seeded user, what the shell should show. The answer comes from the synthetic data pack's answer key, produced by the pack generator, never typed by hand.

**Why this priority**: The brief requires all test data to come from the pack. Stories 1 and 2 cannot be checked for every role without it.

**Independent Test**: Run the pack generator twice with the same configuration and seed; compare the shell answer-key entries byte for byte, and check them against the identity seed and the FR-006 table.

**Acceptance Scenarios**:

1. **Given** the pack is generated, **When** the answer key is read, **Then** every seeded hub user account in the identity seed (SYS-001) has one shell entry: name, FS §2.2 role names and the exact navigation items for an account F-004 signs in; the refusal for an account F-004 refuses. An account with no hub role (no hub group, or only the "SIM Board report reader" group) is entered with its expected refusal (F-004's "no hub role" page), no role names and no navigation.
2. **Given** the identity seed, **When** it is checked, **Then** it holds at least one active account holding only each of the nine security roles, at least one active account holding two or more roles, one account with no hub group, one account in the "SIM Board report reader" group (no hub role) and the disabled leaver.
3. **Given** the pack lacked an account scenario 2 needs, **When** the generator is extended, **Then** the new account is produced by the generator from the existing cast and the invented name list, with a simulation-domain address, and appears in the identity seed and the answer key on the next run.
4. **Given** the same pack configuration and seed, **When** the generator runs twice, **Then** the shell answer-key entries are byte-identical.
5. **Given** the hub is running, **When** its loaded data is inspected, **Then** no answer-key entry is present in it.
6. **Given** a shell test needs a user, **When** it runs, **Then** it signs in as a seeded user and compares what is shown with that user's answer-key entry.

---

### User Story 9 - The shell works inside Teams and offers a quick jump (Priority: P2)

The shell can be opened as a Teams tab and gives keyboard users a fast way to any page they may open. A refused page says what is needed.

**Why this priority**: FS-CAP-08 and FS §3 say the web app opens in the browser and as a Teams tab; P1 and P2 were accepted at spec feedback 1.

**Independent Test**: Open the shell in a Teams-tab test host in each Teams theme; open a deep link; press Ctrl+K as each seeded role; open a refused address.

**Acceptance Scenarios**:

1. **Given** the shell runs in a Teams tab, **When** any page is shown, **Then** only one header is shown (no second Header inside Teams), and the status strip still shows when the mode is not live.
2. **Given** Teams is set to light, dark or high-contrast, **When** the shell is shown, **Then** it follows that theme and every token pair still meets FR-019.
3. **Given** a deep link to a navigation item the user's roles allow, **When** it is opened in the tab, **Then** that page opens.
4. **Given** any page, **When** the user presses Ctrl+K, **Then** a palette opens listing only the pages the user's roles allow; choosing one opens it; Escape closes it and focus returns where it was.
5. **Given** a user whose roles do not allow a page, **When** they open its address, **Then** the message names the role needed and who to ask, is the same for an address that holds a record and one that does not, and gives no hint that a record exists.
6. **Given** the status strip, **When** the mode is simulated, **Then** it shows the mode as text and leaves space for connector status without moving other Header content.

---

### Edge Cases

- A user holds only SRIH Compliance Reviewer or SRIH Support Admin (UST), whose rows in FR-006 allow only Home: the navigation shows My work with Home only; no empty group is shown. For the Compliance Reviewer this is a known gap, not a derivation from FS §2.2: FS §9.3 has no item for audit or access reports; that page arrives with F-034 (D5).
- A user is a Board report reader (persona, no hub role) or holds no hub group: the shell is not shown; F-004's "no hub role" page is.
- A user holds only the SRIH Hub Administrator role: the navigation shows Home and Admin; Admin opens the "not ready yet" page until F-034 is built.
- A user's roles change in the directory while they are signed in: the shell shows the roles in their current sign-in; the change shows at the next sign-in (joiner, mover and leaver handling is F-009).
- The backend-for-frontend answers on opening but stops answering later: the next page move shows Story 6 scenario 1; nothing is saved by the shell, so nothing can be lost.
- The environment mode is sandbox while the brand tokens hold the client's values: the marker is still shown (FR-010).
- An address carries a record identifier for a business screen that does not exist yet: the "not found" page is shown; the shell never says whether a record exists.
- The user's display name contains characters that could be read as markup: it is shown as text (NFR-SEC-D08).
- Two users use the same browser one after the other: the second sees nothing of the first's name, roles or navigation choice (F-004 FR-009 applies to sign-out); the privacy-notice mark is per browser, so the second user may not see the notice on that browser (Q5, recorded as a known limit of the default).

## Requirements *(mandatory)*

### Functional Requirements

**Frame and layout**

- **FR-001**: The web app MUST show every page, other than F-004's sign-in and sign-in message pages, inside one shell with four zones: a header, a left navigation, a page area and a footer, as FS §9.3 lays out. The Ask pane zone (S16) is not part of this feature. (src: FS §9.3 @ Functional Specification v1.5; design reference §1.1 @ design-reference draft 30 Nov 2026)
- **FR-002**: The Header MUST show the logo place on the left, the app name, the status strip (FR-010, FR-031) and the user menu. The logo and app name MUST come from settings. (src: FS §9.3, FS §9.1 caution 2 @ Functional Specification v1.5; NFR-ARC-10 @ Non-Functional Specification v1.5; BI-02 @ business intent 1.0)
- **FR-003**: The page area MUST show a page title as the page's main heading, then a place for the role filter chip that a business screen may fill, then the page content. (src: FS §9.3 @ Functional Specification v1.5)

**Identity and role lens**

- **FR-004**: The shell MUST show the signed-in user's display name in the header and, in the user menu, their display name, the name of each hub role they hold exactly as FS §2.2 names it ("SRIH Engager", "SRIH Relationship Owner", "SRIH S&E Lead", "SRIH Approver", "SRIH Data Steward", "SRIH Executive", "SRIH Hub Administrator", "SRIH Compliance Reviewer", "SRIH Support Admin (UST)"), and a **Sign out** action. It MUST take the name from the backend-for-frontend's answer for the signed-in user and the role names from the group-to-role mapping that F-006 owns (D2); it MUST NOT show the user's email, user principal name, user identifier or group identifiers. This replaces F-004's `SignedInHome` page, which shows the user principal name and raw group ids. If the role names are to travel in the `/api/me` answer, that is a public API change needing an ADR and a G3 change request. (src: FS §2.2, FS §9.3, FS §9.6 @ Functional Specification v1.5; design reference §1.1; Q2 default; D1, D2)
- **FR-005**: A user who holds more than one role MUST be shown every role and MUST see every navigation item any of their roles allows. (src: FS §2.2 "A user may hold several" @ Functional Specification v1.5)
- **FR-006**: The left navigation MUST show the groups and items of FS §9.3, in that order, and MUST show a user only the items their roles allow, as below. A group with no allowed item MUST NOT be shown. The table is a setting, so a change needs no code release. "Business reader roles" means SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Approver, SRIH Data Steward and SRIH Executive, the six roles FS §2.2 gives read access to records in scope. There are nine security roles in all (D1). (src: FS-ACC-01, FS §2.2, FS §9.3 @ Functional Specification v1.5; Q1 default; D1, D5)

  | Group | Item | Roles that see it |
  |---|---|---|
  | My work | Home | Every hub role |
  | My work | Capture inbox | SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead |
  | My work | My commitments | Business reader roles |
  | Relationships | Stakeholders, Organisations, Priority map | Business reader roles |
  | Engagement | Interactions, Issues, Positions, Risks, Accountability | Business reader roles |
  | Insight | Dashboards, Briefings | Business reader roles |
  | Care | Data quality | SRIH Data Steward, SRIH S&E Lead |
  | Care | Admin | SRIH Hub Administrator |

  SRIH Compliance Reviewer and SRIH Support Admin (UST) see Home only. SRIH Hub Administrator sees Home and Admin. Board report reader is a persona with no hub role and no row: it does not sign in at MVP, and an account with no hub role sees F-004's "no hub role" page, not the shell. The audit and access report page arrives with F-034, so no navigation item exists for it yet and the Compliance Reviewer sees Home only at this feature (D5).
- **FR-007**: Opening the address of a navigation item the user's roles do not allow MUST show the "can't open this page" message of Story 2 scenario 4 and nothing of the item. The shell's navigation rules are not an access control: the backend refuses what a role does not allow (F-006), and the shell only hides what the user cannot use. (src: FS-ACC-01, FS §9.8 "Access is decided ... never in the browser" @ Functional Specification v1.5; FE-14 @ frontend standard 2.7.0)
- **FR-008**: A navigation item allowed for the user's role whose screen is not built yet MUST open a page with that item's title and the empty state "This part of the hub is not ready yet. Go to Home." (src: FS §9.5 Empty state @ Functional Specification v1.5; Q4 default)
- **FR-009**: The header controls FS §9.3 lists for other features (global search, **Ask**, capture inbox count, notifications) and the phone bottom-bar items Capture, Ask and Search MUST NOT be shown until the feature behind them is built and switched on; the shell MUST keep their places so that feature adds them without changing the frame. (src: FS §9.3, FS §9.7 @ Functional Specification v1.5; Q4 default)

**SIMULATED DATA marker**

- **FR-010**: The status strip in the Header MUST show the text "SIMULATED DATA" on every page and state of the web app, including F-004's sign-in pages, whenever the environment mode is not live. It MUST be shown when the mode is simulated, sandbox, missing, unreadable or not recognised, and MUST be hidden only when the mode is live. This changes the existing switch (`web-settings.ts` and the `/api/me` flag), which shows the marker only when the mode is "simulated", to fail safe (D3). No user control may hide it. It MUST stay visible at every width in FS §9.7 and at 200% zoom, and MUST appear on a printed page. (src: SIM-PRN-08, SIM §3.1 "SIMULATED DATA marker: On / Off" @ Integration Simulation Specification v1.5; design reference §1.1 "Environment banner"; FE-30 @ frontend standard 2.7.0; D3, P3)
- **FR-011**: The marker's absence in live mode MUST be proved by a test that gives the live value to the web app alone. No connector, environment profile or environment is set to live by this feature. (src: NFR-INT-05, NFR-INT-02 @ Non-Functional Specification v1.5; AGENTS.md "No connector set to live")

**Error and empty states**

- **FR-012**: When the backend-for-frontend does not answer or answers that it is unavailable, the shell MUST show the message of Story 6 scenario 1 with a **Try again** action, MUST NOT show a stale name, role or navigation, and MUST NOT save or queue anything. (src: NFR-AVL-12 @ Non-Functional Specification v1.5; IT-85 @ Integration Simulation Specification v1.5)
- **FR-013**: An address the web app does not have MUST show the "can't find that page" message of Story 6 scenario 2 inside the shell. It MUST NOT say whether any record exists. (src: NFR-UX-10 @ Non-Functional Specification v1.5; FS-ACC-04 "cannot find a restricted record by any route, including a direct link" @ Functional Specification v1.5)
- **FR-014**: A fault while a page's content is shown MUST be contained to the page area and show the message of Story 6 scenario 3; the header, navigation, footer and marker MUST stay usable. (src: NFR-UX-10 @ Non-Functional Specification v1.5; FE-13 @ frontend standard 2.7.0)
- **FR-015**: The shell MUST provide one empty-state pattern (one sentence and one action) and one error-message pattern (what happened and what to do next) that every page uses. (src: FS §9.5 Empty state, Error message @ Functional Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5)
- **FR-016**: Every message the shell shows MUST be plain English at about a Year 8 reading level, in second person, with buttons that name the action (not "OK" or "Submit" alone); it MUST NOT show the words "scope" or "persona", a code, a stack trace or a record identifier. (src: FS §9.6 @ Functional Specification v1.5; NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5)

**Theme and accessibility**

- **FR-017**: The shell MUST take every colour, type size, spacing and corner value from the design tokens of FS §9.2, held in one place and named as FS §9.2 names them (`color.brand.primary`, `color.brand.dark`, `color.brand.onPrimary`, `color.surface`, `color.surface.alt`, `color.text`, `color.text.muted`, `color.link`, `color.status.good / steady / cooling / risk`, `color.alert.overdue`, `color.ai`, `font.family`, `font.size.body`, `radius.card`, `space.unit`, `button.primary.case`). The existing starter file `apps/web/src/shared/design-tokens.css` uses other names (`--colour-text`, `--colour-primary` and so on); it MUST be migrated to the FS §9.2 names. Changing the brand MUST need settings only. (src: FS §9.2, NFR-UX-07 @ Non-Functional Specification v1.5; NFR-ARC-10; FE-26 @ frontend standard 2.7.0)
- **FR-018**: Until the design lead records the client's brand values (FS §9.1 caution 1), every token MUST hold a neutral placeholder value, marked in the token set as a placeholder; no value may be taken from a real organisation's site or brand. (src: FS §9.1 cautions 1 and 2, FS §9.2 "[Sample]" @ Functional Specification v1.5; design reference §2, §3; BI-02; Q3 default)
- **FR-019**: Every foreground and background pair of tokens the shell uses MUST reach a contrast of at least 4.5:1 for text and 3:1 for large text and interface parts, and the result for every pair MUST be reported. Where white text on `color.brand.primary` fails, `color.brand.dark` MUST be used for buttons. (src: NFR-UX-03 @ Non-Functional Specification v1.5; FS §9.2 rules @ Functional Specification v1.5)
- **FR-020**: Every shell page and state MUST meet WCAG 2.1 level AA. In particular: a "Skip to main content" link first in the tab order; header, navigation, main and footer marked as distinct regions; one main heading per page matching the page title; a browser tab title naming the page; focus moved to the main heading on a page change; every control usable by keyboard with a visible focus indicator and no focus trap; Escape closes the user menu and returns focus; content usable at 200% zoom and at 320 CSS pixels wide without loss. (src: NFR-UX-01, NFR-UX-05 @ Non-Functional Specification v1.5; FE-27 @ frontend standard 2.7.0)
- **FR-021**: Colour MUST NOT be the only signal for the current navigation item, the marker, or any state the shell shows. (src: NFR-UX-04 @ Non-Functional Specification v1.5; FS §9.2 rules @ Functional Specification v1.5)

**Footer and privacy notice**

- **FR-022**: The footer MUST show Help, the support contact, Privacy notice, the version of the build, and the Acknowledgement of Country, each content value from a setting. The privacy notice MUST be shown on the user's first sign-in on a browser, with an **I understand** action, and MUST be reachable from the footer on every page. The "already seen" mark MUST be kept on that browser only and hold no personal data. In the UST profile, the help address, support contact, notice text and Acknowledgement text MUST be placeholders marked as such; no real contact, address or domain is used. (src: FS §9.3 Footer @ Functional Specification v1.5; NFR-PRV-06 @ Non-Functional Specification v1.5; SYN-SAF-06 @ Synthetic Data Specification v1.3; Q5 default)

**Responsive behaviour**

- **FR-023**: The shell MUST follow FS §9.7: at 1200 CSS pixels wide or more, the full shell; from 768 to 1199, the left navigation collapsed to icons with accessible names; under 768, a bottom bar holding Home and More (and Capture, Ask and Search once FR-009 lets them show), with More opening the navigation the user's roles allow. A user's collapse or expand choice at desktop width MUST last for the session. (src: FS §9.7 @ Functional Specification v1.5; NFR-UX-06 @ Non-Functional Specification v1.5; FE-29 @ frontend standard 2.7.0)

**Speed**

- **FR-024**: Shell pages MUST load within 3 seconds for 95% of requests; the main content MUST show within 2.5 seconds and the response to input MUST come within 200 milliseconds, measured by an automated page test in the pipeline in simulated mode. (src: NFR-PERF-02, NFR-PERF-11 @ Non-Functional Specification v1.5; FE-31, FE-32 @ frontend standard 2.7.0)

**Teams tab, command palette, refusal message and status strip**

- **FR-028**: The shell MUST run inside a Teams tab as well as in the browser: no second header is shown inside Teams (the Teams frame supplies its own); the Teams light, dark and high-contrast themes are followed (token values switch and the contrast rule of FR-019 still holds); and a deep link to a shell page opens that page. The Teams app package and Teams single sign-on are F-018's (OI-02). (src: FS-CAP-08, FS §3 "opened in the browser and as a Teams tab", FS §9.2 "applied to ... the Teams tab" @ Functional Specification v1.5; NFR-UX-02, NFR-UX-07 @ Non-Functional Specification v1.5; D4)
- **FR-029**: A keyboard command palette MUST open with Ctrl+K and list only the pages the user's roles allow (the same set as FR-006). Choosing one opens that page. It is operable by keyboard alone, announced to a screen reader, closes with Escape and returns focus to the control that opened it. It searches page names only; record search is added later by F-028. (src: P1; FS-ACC-01 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5)
- **FR-030**: The message for a page the user's roles do not allow MUST name the role needed and who to ask ("You can't open this page with your current access. It needs the role <role name>. Ask your hub administrator."), with a link to Home. It MUST NOT reveal whether any record exists, and MUST be identical for a record address that exists and one that does not. The role needed comes from the FR-006 setting. (src: P2; FS-ACC-04 @ Functional Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5)
- **FR-031**: The status strip in the Header MUST show the environment mode as text now (FR-010) and keep room for connector status (BI-21) without changing the frame. No connector status is shown by this feature. (src: P3; BI-21 @ business intent 1.0)

**Test data from the synthetic data pack**

- **FR-025**: The answer key MUST hold, for every seeded hub user account, the expected shell result: for an account F-004 signs in, the display name, the FS §2.2 role names and the exact set of navigation items FR-006 allows; for an account F-004 refuses, or that maps to no hub role (no hub group, the "SIM Board report reader" group), the refusal, with no role names and no navigation. Each entry MUST name the identity seed it is checked against (SYS-001) and the tests that use it (SYN-KEY-06). These entries MUST be produced by the pack generator from the identity seed and the FR-006 table, never written by hand, and the same pack configuration and seed MUST produce the same entries. (src: SYN-KEY-06, SYN-KEY-04, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01 @ Synthetic Data Specification v1.3; features.yml F-010 brief)
- **FR-026**: The identity seed MUST hold at least one active account holding only each of the nine security roles, at least one active account holding two or more roles, and the accounts F-004 already requires (one with no hub group, one in the "SIM Board report reader" group, which maps to no role, and the disabled leaver). Where the pack lacks one, the pack generator MUST be extended to add it from the existing cast and invented name list; no account, name or role membership is written by hand, and every person stays invented with simulation-domain addresses only. A new name is screened as manifest decision 5 sets out (against the test list of invented names, and the seed marked as screened only that way). (src: FS §2.1, FS §2.2 @ Functional Specification v1.5; D1; SYN §5.3, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SEED-01 @ Synthetic Data Specification v1.3; manifest decision 5; features.yml F-010 brief)
- **FR-027**: Every shell test that needs a user MUST sign in as a seeded user from the identity seed and compare what is shown with that user's answer-key entry. The answer key MUST NOT be loaded into the hub. (src: SYN-KEY-04 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5)

### Key Entities *(include if feature involves data)*

- **Signed-in user (view)**: the display name and hub roles of the person using the hub, as the backend-for-frontend returns them for the current sign-in. Not stored by the shell.
- **Navigation setting**: the FR-006 table of groups, items and the roles that see each item. Product behaviour with a client-adjustable value; holds no personal data.
- **Shell settings**: app name, logo, help address, support contact, privacy notice text, Acknowledgement of Country text, environment mode. Client values in the client's profile; placeholders in the UST profile.
- **Design tokens**: the FS §9.2 token set with placeholder values (FR-018).
- **Privacy-notice mark**: a yes/no mark on one browser that the notice has been seen. No personal data.
- **Shell answer-key entry**: per seeded hub user, the expected name, role names and navigation items, or the expected refusal (FR-025). Test material only; never loaded into the hub.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For 100% of active seeded hub users, the name, role names and navigation items shown after sign-in match their answer-key entry exactly (no missing and no extra item).
- **SC-002**: For each of the nine security roles, a user holding only that role sees exactly the FR-006 row, and a user holding several roles sees the union (checked for at least one multi-role seeded user).
- **SC-003**: The "SIMULATED DATA" marker is present on 100% of shell pages and states in simulated mode, sandbox mode and with the mode missing or unrecognised, at each of the three widths and at 200% zoom, and on a printout; it is absent only when the web app alone is given the live value.
- **SC-004**: An automated accessibility check finds 0 WCAG 2.1 A or AA violations on every shell page and state, and a keyboard-only walk-through reaches every control with visible focus and no trap.
- **SC-005**: Every token pair the shell uses meets 4.5:1 (text) or 3:1 (large text and interface parts) in the contrast report.
- **SC-006**: Each of the six scenarios in Story 6 (the backend-for-frontend down, an unknown address, a fault inside a page, an empty page, the plain-words rule, and the session time-out) shows the specified sentence and action, and none shows a code, stack trace or record identifier.
- **SC-007**: In the automated page test in simulated mode, 95% of shell page loads complete within 3 seconds, the main content shows within 2.5 seconds, and input responses come within 200 milliseconds.
- **SC-008**: Regenerating the pack from the same configuration and seed gives byte-identical shell answer-key entries.

## Assumptions

- **A-01 — F-004 and F-006 are reused**: Sign-in, sign-out, session time-out, the "not allowed" message and the signed-in user's name and group ids from the backend-for-frontend come from F-004. F-004 supplies group ids, not role meaning: the group-to-role mapping is the F-006 setting and F-010 reads role names from it (D2). This feature adds no sign-in path. **Source**: product owner decision D2 (spec feedback 1).
- **A-02 — Mode setting**: One environment-level setting says whether the environment runs simulated, sandbox or live, and the web app can read it. **Assumption**; SIM §3.1 lists the marker as on in simulation and off at the client, and NFR-INT-05 sets the mode per connector. How the environment-level value is derived is a plan decision.
- **A-03 — Independent audit and Teams package**: The independent accessibility audit (NFR-UX-01 measure) is not in this feature's brief (OI-01). The shell runs inside a Teams tab (FR-028, D4); the Teams app package and Teams single sign-on stay with F-018 (OI-02). **Assumption** for the audit; **Source** (D4) for Teams.
- **A-04 — Sandbox runs**: A person runs anything in sandbox mode; this feature is built and tested in simulated mode only. **Source**: AGENTS.md; NFR-INT-11.

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason, or the feature that carries it |
|---|---|---|---|---|
| FS §9.1 Guiding theme | FS v1.5 | Covered in part | FR-002, FR-017, FR-018; Story 4 scenario 4 | Client brand values are recorded by the design lead (OI-03); tone of wording in FR-016 |
| FS §9.2 Design tokens and rules | FS v1.5 | Covered | FR-017, FR-018, FR-019, FR-021; Story 4 scenarios 4, 5, 8, 9 | Power BI theme file: F-027. Teams themes: FR-028. Token names migrated to FS §9.2 (FR-017) |
| FS §9.3 Application shell | FS v1.5 | Covered in part | FR-001 to FR-009, FR-022; Story 1 scenarios 1 to 7; Story 2; Story 7 | Header search and Ask: F-028; capture inbox count: F-018; notifications: F-032; Ask pane: F-028; role filter content: F-015; sensitivity badge: F-013 |
| FS §9.4 Screens S1 to S21 | FS v1.5 | Out of scope | — | Business screens, out of scope by the brief. Each is carried by its FS module's feature (F-013 to F-035). S1 Home content has no named feature (OI-04) |
| FS §9.5 Empty state, Error message | FS v1.5 | Covered | FR-008, FR-012 to FR-015; Story 1 scenario 6; Story 6 scenarios 1 to 5 | — |
| FS §9.5 Buttons, tile, card, chips, AI label, sensitivity badge, source link | FS v1.5 | Out of scope | — | Record components: F-013. The shell's own buttons follow FR-016 |
| FS §9.6 Content style | FS v1.5 | Covered in part | FR-016, FR-004; Story 6 scenario 5; Story 2 scenario 1 | Date and time format: the shell shows no date; each screen that shows one applies it |
| FS §9.7 Responsive behaviour | FS v1.5 | Covered | FR-023; Story 5 scenarios 1 to 4 | Ask pane overlay: F-028 |
| FS §9.8 Platform limits | FS v1.5 | Covered in part | FR-007 (access never decided in the browser) | List paging, exports, Power BI theme, Copilot icon: F-013, F-027, F-028 |
| FS §2.1 Personas, FS §2.2 Security roles | FS v1.5 | Covered | FR-004 to FR-006, FR-026; Story 2 scenarios 1 to 3, 5; Story 8 scenarios 1, 2 | Nine security roles. Board report reader is a persona with no hub role (D1). Role permissions and the group-to-role mapping: F-006 |
| FS-ACC-10 | FS v1.5 | Out of scope | — | Cited in Actors only. Support access elevation: F-008 |
| FS-ACC-01 | FS v1.5 | Covered in part | FR-006, FR-007, FR-029; Story 2 scenarios 3, 4, 5 | "Service refuses any request the role does not allow": F-006. "Without a role cannot open the app": F-004 |
| FS-ACC-04 | FS v1.5 | Covered in part | FR-013, FR-030; Story 9 scenario 5; edge case on record identifiers | Record-level rule: F-006 |
| FS-CAP-08 | FS v1.5 | Covered in part | FR-028; Story 9 scenarios 1 to 3 | Teams app package, single sign-on and quick "Log an interaction": F-018 |
| FS §3 (D10: browser and Teams tab) | FS v1.5 | Covered | FR-028; Story 9 | — |
| BI-21 | Business intent 1.0 | Covered in part | FR-031; Story 9 scenario 6 | Integration console and connector status: F-034 and the feature that shows connector status |
| FS-ROL-01 to FS-ROL-04 | FS v1.5 | Out of scope | FR-003 keeps the chip's place | Role lens filtering: F-015 (Q2 default) |
| NFR-UX-01 | NFR v1.5 | Covered in part | FR-020; Story 4; SC-004 | Independent audit of all MVP screens: OI-01 |
| NFR-UX-02 | NFR v1.5 | Covered in part | FR-028; Story 9 scenarios 1 to 3; SC-004 run in current Edge and Chrome | Teams app package, Teams SSO, Teams desktop and mobile run: F-018 (OI-02) |
| NFR-UX-03 | NFR v1.5 | Covered | FR-019; Story 4 scenario 4; SC-005 | — |
| NFR-UX-04 | NFR v1.5 | Covered | FR-021; Story 4 scenario 5 | — |
| NFR-UX-05 | NFR v1.5 | Covered | FR-020, FR-029; Story 4 scenarios 1, 2; Story 2 scenario 6; Story 9 scenario 4 | — |
| NFR-UX-06 | NFR v1.5 | Covered | FR-023; Story 5 | — |
| NFR-UX-07 | NFR v1.5 | Covered in part | FR-017, FR-028; Story 4 scenario 8; Story 9 scenario 2; SC-005 | Power BI use: F-027 |
| NFR-UX-09 | NFR v1.5 | Covered | FR-016; Story 6 scenario 5 | — |
| NFR-UX-10 | NFR v1.5 | Covered | FR-012 to FR-016; Story 6 | — |
| NFR-PRV-06 | NFR v1.5 | Covered | FR-022; Story 7 scenarios 1 to 3 | Notice wording: client privacy owner (OI-03) |
| NFR-AVL-12 | NFR v1.5 | Covered in part | FR-012; Story 6 scenario 1 | Recovery time and region: F-011 |
| NFR-PERF-02 | NFR v1.5 | Covered | FR-024; Story 1 scenario 8; SC-007 | Load at 200 users: F-036 |
| NFR-PERF-11 | NFR v1.5 | Covered in part | FR-024; Story 1 scenario 8; SC-007 | Measured in the pipeline in simulated mode; "a standard client laptop" is confirmed at F-036 |
| NFR-ARC-10 | NFR v1.5 | Covered | FR-002, FR-017, FR-018, FR-022 | — |
| NFR-INT-02, NFR-INT-05 | NFR v1.5 | Covered | FR-010, FR-011; Story 3 scenarios 1 to 4 | — |
| NFR-INT-11 | NFR v1.5 | Covered | A-04 | — |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-025 to FR-027 | — |
| NFR-SEC-D08 | NFR v1.5 | Covered in part | Edge case (name shown as text) | Content security policy is set by the host: F-004 and F-011 |
| SIM-PRN-08 | SIM v1.5 | Covered in part | FR-010; Story 3; SC-003 | Screens only. Exports: each exporting feature. Documents: SIM-DAT-09, F-003 |
| SIM-DAT-09 | SIM v1.5 | Out of scope | — | Cited in the SIM-PRN-08 row only. Document and email footers: F-003 |
| SIM §3.1 marker and brand rows | SIM v1.5 | Covered | FR-010, FR-018; Story 3; Story 4 scenario 9 | — |
| IT-85 | SIM v1.5 | Covered | FR-012; Story 6 scenario 1 | — |
| SYS-001 (catalogue) | integration-catalogue v2.7.0 | Covered | FR-004, FR-025; Story 2 scenario 1; Story 8 scenario 1 | Read through F-004; no new connector |
| CON-01 | SIM v1.5 §3.2 | Out of scope | — | Directory connector built by F-004; the shell does not call it |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-025, FR-027; Story 8 scenarios 1, 5, 6; SC-001 | — |
| SYN-PRN-04, SYN-PRN-07 | SYN v1.3 | Covered | FR-025; Story 8 scenario 4; SC-008 | — |
| SYN-SEED-01 | SYN v1.3 | Covered | FR-025, FR-026; Story 8 scenarios 1 to 3 | — |
| SYN §5.3, SYN-SAF-01, SYN-SAF-06 | SYN v1.3 | Covered | FR-022, FR-026; Story 7 scenario 4; Story 8 scenario 3 | — |
| SYN-SAF-02 | SYN v1.3 | Covered in part | FR-026; Story 8 scenario 3 | Screening against real office-holder lists: manifest decision 5, F-048 and F-036 |
| Manifest decision 4 | Baseline manifest | Applied | Governance flags (AI): WVR-002 not used | — |
| Manifest decision 5 | Baseline manifest | Applied | FR-026 | — |
| BI-02 | Business intent 1.0 | Covered | FR-002, FR-017, FR-018 | — |
| BI-04 | Business intent 1.0 | Covered in part | FR-001 (the CRM-style frame) | Feed, follow, mention: F-035 |
| Design reference §1.1 App frame | Design reference draft 30 Nov 2026 | Covered in part | FR-001, FR-004, FR-006, FR-010; Story 1, Story 2, Story 3 | Quick create (+) creates records, so it follows FR-009 and is added by F-013. Help: FS §9.3 places it in the footer (FR-022); a second help link in the Header is proposal P-01, not accepted. Status strip: FR-031. Groups: the reference gives examples ("such as"); FS §9.3 names them, so FR-006 uses FS §9.3. Record status bar: F-013 |
| Design reference §2, §3 | Design reference draft 30 Nov 2026 | Covered | FR-017, FR-018 | — |
| Manifest decision 6 | Baseline manifest | Applied | FR-010, FR-022 (UST profile placeholders) | — |

Standards cited (not baseline): FE-13, FE-14, FE-26, FE-27, FE-29, FE-30, FE-31, FE-32 @ frontend standard 2.7.0.

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Every hub user (all nine security roles) | Signs in, sees their own name and roles, moves around the navigation their roles allow, reads the footer and notice | None: the shell shows no business record |
| SRIH Hub Administrator | Sees Admin in the navigation (screen is F-034) | None in this feature |
| SRIH Support Admin (UST) | Sees Home only | None; no standing access to records (FS-ACC-10, carried by F-008) |
| SRIH Compliance Reviewer | Sees Home only; the audit and access report page arrives with F-034 (D5) | None in this feature |
| Board report reader (persona, no hub role) | Receives packs; does not sign in at MVP; an account in the "SIM Board report reader" group sees the "no hub role" page | None |
| Design lead (person) | Records the client's brand token values | Not a hub role |
| Client privacy owner (person) | Supplies the privacy notice text | Not a hub role |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Signed-in user display name (hub user) | general-personal | Existing (F-004) | Yes, the signed-in user's own name, shown only to them |
| Hub role names | general | Existing (F-004 groups) | No |
| Navigation setting | general | New | No |
| Shell settings (app name, logo, help, support contact, notice, Acknowledgement) | general (placeholders in UST profile) | New | No |
| Environment mode | general | Existing setting (A-02) | No |
| Design tokens | public | New values (placeholders) | No |
| Privacy-notice mark on a browser | general | New | No: holds no identity |
| Shell answer-key entries | general-personal (invented people only) | New | Yes, invented hub users only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-001 Microsoft Entra ID | None new (sign-in is F-004's; CON-01 is not called by the shell) | Inbound to the web app through F-004 | The signed-in user's name and hub groups, as the backend-for-frontend returns them | general-personal | Foundation; in this build simulated only, sandbox by a person, never live |

The shell calls only the backend-for-frontend and no other system. It adds no direct call. (src: SYS-001 @ integration-catalogue.yaml v2.7.0)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09, NFR-UX-10 | Accessibility, contrast, colour, keyboard, responsive, tokens, plain words, error wording (Stories 4 to 6) |
| NFR-UX-02 | Browsers and the Teams tab frame (FR-028); Teams package and SSO are F-018 (OI-02) |
| NFR-PRV-06 | Privacy notice on first use and in the footer (Story 7) |
| NFR-AVL-12 | Tell users when the hub is unavailable; lose nothing (FR-012) |
| NFR-PERF-02, NFR-PERF-11 | Page load and input response (FR-024) |
| NFR-ARC-10 | Client values are settings, not code (FR-002, FR-017, FR-022) |
| NFR-INT-02, NFR-INT-05, NFR-INT-11 | No live mode in simulation; marker by mode; sandbox by a person (FR-010, FR-011, A-04) |
| NFR-SEC-D07, NFR-SEC-D08 | Synthetic test data; text shown as text |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | No | The shell shows no business record. It shows only the signed-in user's own name and roles. Each business screen placed in it brings its own D14 assessment. |
| Scores, ranks, profiles or records opinion about a person | No | — |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes, indirectly | SYS-001 through F-004's sign-in. No new connector, mock or connector specification; F-004's D11 for CON-01 stands. |
| Needs live use of a system the catalogue marks `not_approved` | No | Nothing is set to live (FR-011). |
| The web app would call a service directly, not through the backend-for-frontend | No | No new direct call; the identity sign-in direct path is F-004's. |
| Sends anything to a person or system outside the organisation | No | — |
| Adds an AI behaviour, source or agent | No | No AI runs in the shell. The pack extension (FR-025, FR-026) is generated by script from existing cast and invented names, with no agent-written prose; WVR-002 is not used. |
| Adds a licence, service or usage charge | No | — |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-003` (privacy notice, NFR-PRV-06) and `REG-002` (no new location). The compliance owner decides whether and how they apply. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Decision (D2) | F-004's sign-in, sign-out, time-out, messages and signed-in user answer are reused; role names come from F-006's group-to-role mapping. A `/api/me` change would need an ADR and a G3 change request. | Tech lead | G3 |
| A-02 | Assumption | One environment-level mode setting drives the marker. | Tech lead | G3 |
| A-03 | Assumption | Independent accessibility audit is outside this brief. Teams package and SSO are F-018's. | Product owner | G2 |
| A-04 | Assumption | Sandbox runs are done by a person. | Tech lead | G5 |
| D1 to D5 | Decisions (product owner, feedback 1) | See the Clarifications section. | Product owner | Decided |
| P1 to P3 | Proposals accepted into scope | FR-029, FR-030, FR-031 | Product owner | Decided |
| Q1 to Q5 | Assumed defaults (pending review) | See Clarifications and `clarifications-pending.md`. Q1 revised to nine roles. | Product owner (Q1 also security lead) | G2 |
| OI-01 | Open item | Name the feature that carries the independent WCAG 2.1 AA audit of all MVP screens (NFR-UX-01 measure). Recommended: F-036 Pilot readiness. | Product owner | Next replanning |
| OI-02 | Open item (pointed at F-018) | The Teams app package and Teams single sign-on (FS-CAP-08, NFR-UX-02) are F-018's; this feature supplies a shell that runs in a Teams tab (FR-028). Confirm F-018's brief names the package and SSO. | Product owner | Next replanning |
| OI-03 | Open item for people | The design lead records the client's brand token values (FS §9.1 caution 1); the client's privacy owner supplies the notice text; the client supplies the Acknowledgement of Country, help and support values. Needed before a client release, not before building. | Design lead; client privacy owner | G7 |
| P-01 | Proposal | Show a Help link in the Header as well as the footer (design reference §1.1). Not built; feedback 1 did not accept it. | Product owner | G2 |
| OI-05 | Open item | If routing needs a library, it is a new dependency and needs an ADR and a G3 change request at plan. No library is named here. | Tech lead | G3 |
| OI-04 | Open item | Name the feature that builds S1 Home content (hero, four tiles, three card rows, help strip). No feature brief names it. | Product owner | Next replanning |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Hub user, Security role, Shell, Navigation item, Business screen, Environment mode | Not listed; defined in this spec from FS v1.5 §2 and §9 and SIM v1.5 §3.1 |
| Stakeholder, Role (stakeholder role) | Placeholder entries in the glossary; used here only to say what is out of scope |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-010 brief, 2026-12-03 | Not a file |
| `features.yml` (F-010 entry) | Draft backlog | `9dd2af7a712e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.1.1 | `189269216006` |
| `governance/prompts/A1-system-baseline.md` | A1 2.7.0 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 2.7.0 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/design-reference.md` | Draft, 30 Nov 2026 | `52f9b07ea5d1` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `967b17b44fea` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `specs/004-sign-in-with-entra/spec.md` (observed only) | F-004 spec | `e47ecd0ebdc5` |
| `data/synthetic/seeds/sys-001.json` (observed only) | Pack 2.2.0 | `cc38ec83f861` |
| `data/synthetic/answer-key/identity-answer-key.json` (observed only) | Pack 2.2.0 | `922a970beda1` |
| `specs/010-web-app-shell/review/spec-feedback-1.md` | Feedback 1 | see pack |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

## Other flags for plan

- **Routing library** (OI-05): if routing needs a library, it is a new dependency and is flagged for an ADR and a G3 change request at plan.
- **`/api/me` role names** (D2): a public API change if taken; ADR and G3 change request at plan.
- **Replaced F-004 parts**: `SignedInHome`, the marker switch in `web-settings.ts` and the `/api/me` flag, and the token names in `design-tokens.css` change under this feature; the plan lists them.

## Gate status

G2: not approved (filled only by the approval record)
