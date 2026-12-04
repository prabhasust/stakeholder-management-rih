# Feature Specification: Record Screens Framework

**Feature Branch**: `sdd/F-013`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Feature F-013 - Record screens framework. Create the feature with --number 13 --short-name record-screens-framework. Describe WHAT is wanted and why, never how it is built. Brief: The shared building blocks the MVP screens use: list, record page, timeline, form, filter and search components in the web app, and the matching conventions for the backend's record interfaces (paging, errors, idempotent writes), so each MVP feature adds content rather than plumbing. Also (R-W1 decision, constitution 1.4.0 P10 "served when started"): one start command that serves everything built. `npm run start:local` mounts every mock and starts the backend-for-frontend and the background service with every merged route wired, and a shared test helper starts the system the same way, so each MVP feature's screens and routes are reachable in simulated mode from day one. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: Any specific record type. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

## Clarifications

### Session 2026-12-04 (specify, headless defaults)

No person was available to answer. Five questions were found. For each, the default that is most restrictive, cheapest to reverse and closest to the approved baseline was applied and is marked `(assumed - pending review)`. Options and reasoning are in `clarifications-pending.md`. None of these is a person's decision; the product owner confirms or changes each one at G2.

- Q1: Does F-013 add backend doors that read records, or only the conventions? → A: F-013 adds three generic read doors for the record tables the record store already holds: a paged list, one record by its identifier, and a keyword search. Each request is decided by F-006's access decision. F-005 and F-006 already assign these HTTP routes to F-013 (FR-032) (assumed - pending review).
- Q2: Does F-013 add generic doors that write records (create, change, archive)? → A: No. F-013 delivers the write conventions and the form building block, and proves them end to end, through the start path, against a write door that a merged feature already serves. Each MVP feature adds its own write doors with its own business rules, using these conventions (FR-028) (assumed - pending review).
- Q3: How many records does one list page show? → A: 25 by default, held as a setting; a caller may ask for 1 to 100, the limit the record store connector already sets (FR-009) (assumed - pending review).
- Q4: What does "search" mean in this feature? → A: a keyword search inside one list, over the fields that list marks searchable. Global search in the Header and search by meaning are F-028 (FR-012) (assumed - pending review).
- Q5: Is a list's filter, sort, search and page kept in the browser's address? → A: No. Only a record's identifier may appear in the address (FE-17). The list keeps its filter, sort, search term and page for the session, so returning to the list shows the same view (FR-015) (assumed - pending review).

### Session 2026-12-04 (G2 decisions, product owner; applied at the plan stage)

Recorded in `governance/approvals/013-record-screens-framework/G2.yaml`; each change is listed in `checklists/spec-changes.md`.

- Q1, Q3, Q4, Q5, A-03 and A-04: the defaults above are **confirmed** by the product owner.
- Q2: **option (a)**. No generic write door (default A confirmed). The form and the save conventions (FR-022 to FR-027) are proved end to end only where a merged write door can show them. Story 4 scenarios 2 to 11 are proved through the started system's records mock at the backend-for-frontend level and recorded as a P10 gap carried to F-014's first write door (G2 named scenarios 9 and 11; the widening to 2 to 11 was accepted at G3, item 4; `checklists/spec-changes.md` SCH-19). F-006's scope-change door is not used as the form's proving ground (FR-028).
- Blocking 1: each read door runs F-006's merged read sequence and writes the access-log entry it requires, failing closed with `log_unavailable` (FR-032, Story 6 scenario 6).
- Smaller feature: User Story 5 (timeline) and FR-029 move to F-016 Interaction history; the record page keeps a timeline slot (FR-016).
- Carried in as accepted proposals: a "Why can I see this?" slot in the action bar (FR-043) and a keyboard command palette hook (FR-044).

## User Scenarios & Testing *(mandatory)*

Terms: a **record** is one row of a hub table in FS §5.2 (an organisation, a person, an interaction, an issue, a commitment, a risk and so on). A **record table** is one of those tables. A **building block** is a shared part of the web app that an MVP screen fills with its own content: the list, the record page, the timeline, the form, the filter bar and the list search, and the components of FS §9.5. A **door** is an operation the backend-for-frontend or the background service offers to the web app or to a test (a route in a contract). A **record door** is a door that returns or changes records. A **merged feature** is a feature whose branch is merged to `main`. The **started system** is what `npm run start:local` runs. A **seeded user** is an account in the identity seed. The **pack** is the synthetic data pack; the **answer key** is its record of the right answer for each item. (src: FS §5.2, §9.4, §9.5 @ Functional Specification v1.5; constitution 1.4.0 P10; SYN §10 @ Synthetic Data Specification v1.3)

### User Story 1 - One command starts everything built, and every built door answers (Priority: P1)

A developer or tester runs one command on a machine with no tenant and no internet. Every mock of every merged feature starts from the pack's seeds, and the backend-for-frontend, the background service and the web app start with every merged door wired. A test can start the same system the same way. So each MVP feature's screens and doors can be reached in simulated mode from its first day.

**Why this priority**: Constitution 1.4.0 P10 counts a door, job or mock as built only when the started system serves it and a test reaches it that way. In wave W1, F-006 found every route answering 503 when started (T120) and F-007 found the access probe ran none of the document doors (T098), late, at convergence. Every W2 feature depends on this.

**Independent Test**: On a machine with network access to Microsoft blocked, run `npm run start:local`; time it; read its result lines; then run the door inventory check and the access probe against it. Repeat with the shared test helper.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant credential and no network access to Microsoft, **When** a person runs `npm run start:local`, **Then** every mock of every merged feature, the backend-for-frontend, the background service and the web app start, the command prints one result line per part and the total time, and the whole start finishes in under 5 minutes.
2. **Given** the system has started, **When** the door inventory check calls every operation in every merged contract of the backend-for-frontend and the background service as a seeded user allowed to use it, **Then** each answers with a response its contract declares; none answers as unwired (a "not found" for a declared path, a "not implemented", or an "unavailable" because a part was not started).
3. **Given** one part fails to start (for example a mock's seed is of another pack version), **When** the command runs, **Then** it names the part and the reason in plain words, stops the parts it started, exits with a failure, and never reports the system as ready.
4. **Given** a test needs the running system, **When** it uses the shared test helper, **Then** the helper starts the same parts with the same wiring as the command, on free ports, gives the test each part's address, and stops everything when the test ends.
5. **Given** the system has started, **When** the access probe runs, **Then** it runs every record door the started system serves, including F-013's read doors, and reports a result for each.
6. **Given** the environment settings ask for any connector in live mode, **When** the command or the helper starts, **Then** it refuses to start and says that live mode is not allowed in a simulation environment.
7. **Given** a test has changed mock state, **When** it asks for a reset, **Then** every mock returns to its seed state without the system being restarted.
8. **Given** the system has started, **When** a person opens the web app's local address and signs in as a seeded user, **Then** the shell (F-010) is shown with the "SIMULATED DATA" marker, and every screen a merged feature has built can be opened.

---

### User Story 2 - A user finds a record in a list (Priority: P1)

A hub user opens any list screen and sees one page of the records they may see, in a table or as cards. They can sort, filter, search by keyword and move between pages. They never see a record outside their scope or clearance, and nothing hints that one exists.

**Why this priority**: Every MVP module in FS §6 has a list (S3, S8 to S12, S17, S19). Built once, it is the same everywhere, and the access and paging rules are proved once.

**Independent Test**: For each seeded test user in the answer key, open a list proved over pack records; compare the records on each page, their order, the masked fields, the search hits and the page split with the user's answer-key entry.

**Acceptance Scenarios**:

1. **Given** a seeded user who may see more records in a list than fit on one page, **When** they open the list, **Then** they see the first page of 25 records in the default order the list sets, a line "Showing 1 to 25", and a **Next** action; **Previous** is not offered on the first page.
2. **Given** the user moves through every page, **When** they reach the last page, **Then** every record they may see has appeared exactly once, no record they may not see has appeared, and **Next** is not offered.
3. **Given** a list with sortable columns, **When** the user sorts by a column, **Then** the list returns to its first page in the new order, and the column states its sort direction in words a screen reader announces.
4. **Given** a list with filters, **When** the user sets two filters, **Then** only records matching both are shown, the active filters are stated in words above the list (for example "Showing: status Open, owner You"), and **Clear filters** returns the list to its default view.
5. **Given** a list search, **When** the user searches for a keyword from the answer key's planned terms, **Then** the records shown are exactly that user's expected hits for that term; a term that matches only a record the user may not see shows the empty state and no count, so nothing hints that the record exists.
6. **Given** a keyword of 0 or more than 100 characters, **When** the user searches, **Then** no search is made and the user is told the keyword must be 1 to 100 characters.
7. **Given** a list with archived records, **When** it opens, **Then** archived records are not shown; where the list offers **Show archived**, choosing it adds them, marked "Archived" in words.
8. **Given** the user may see no records in a list, **When** it opens, **Then** the empty state shows one sentence and one action that the list sets (for example "No commitments yet. Add one."), or one sentence only where the user may not create one.
9. **Given** the user opens a record from page 3 of a filtered, searched list, **When** they come back to the list, **Then** the same filter, sort, search term and page are shown, and none of them is in the browser's address.
10. **Given** the list screen, **When** it is shown, **Then** the place for the role filter (FS §9.3) sits at the top of the list; the role filter itself is F-015's.
11. **Given** a keyboard-only user, **When** they sort, filter, search and page through a list and open a record, **Then** every action works by keyboard with a visible focus, after a page change focus moves to the list heading, and a screen reader announces the new range ("Showing 26 to 50").
12. **Given** the automated page test runs through the started system with the Local pack, **When** it opens list and record pages and runs list searches repeatedly, **Then** 95% of page loads complete within 3 seconds and 95% of searches return within 5 seconds; main-content and input-response times are reported against 2.5 seconds and 200 milliseconds.
13. **Given** a list screen that offers both views, **When** the user chooses **Cards** or **Table** in the view toggle, **Then** the same records of the same page are shown in the chosen view, the toggle states the current view in words a screen reader announces, and the choice is kept for the session like the rest of the view state (FR-008, FR-015).

---

### User Story 3 - A user opens a record and sees what they may see (Priority: P1)

A hub user opens a record. They see a header with its name, type and up to four key facts, an action bar with only the actions they may take, tabs with Summary first, and details in collapsible sections. A field they may not see shows as masked, never as empty. A record they may not open looks exactly like a record that does not exist.

**Why this priority**: FS §9.4 S4 and S5 and the record pages of every MVP module share this layout (design reference §1.2). The masking and "cannot find by any route" rules (FS-ACC-04, FS-ACC-05) are proved once here, on every record page to come.

**Independent Test**: For each seeded test user, open by direct address every record in their answer-key entry and one record they may not open; compare the header, actions, sensitivity badge and masked fields with the entry.

**Acceptance Scenarios**:

1. **Given** a seeded user opens a record they may see, **When** the page opens, **Then** it shows a header (type icon or initials, record name, record type, a status pill with icon and word, and up to four key facts the record page sets), an action bar, tabs with **Summary** first, and a status bar at the foot showing the record's state.
2. **Given** the record has a field the user may not see, **When** the page opens, **Then** that field shows the word "Hidden" with a lock icon and the sentence "You don't have access to this field.", never an empty value; the real value is not in anything the browser received (checked on the network replies).
3. **Given** the record's sensitivity is Sensitive or Ministerial – restricted, **When** the page opens, **Then** a sensitivity badge with a lock icon and the level's name shows in the header; on a General record the level is shown as text in the details.
4. **Given** the backend says the user may view but not edit or export the record, **When** the action bar is shown, **Then** no edit or export action is shown; **Given** the user tries the edit door directly, **Then** the backend refuses it.
5. **Given** the user opens by direct address a record they may not open (another scope, or a sensitivity they are not cleared for), **When** the page opens, **Then** they see "We can't find that record. It may have been removed, or the address may be wrong." with a link to Home, word for word the same as for an identifier that does not exist, and nothing of the record.
6. **Given** a width under 768 CSS pixels, **When** the Summary tab is shown, **Then** its three columns stack in this order: key details, timeline, assistant place.
7. **Given** no feature has filled the assistant and insights column (F-019, F-028), **When** Summary is shown, **Then** that column is not shown and the other two take the width.
8. **Given** a feature has registered a create action in the Header's quick create (+) and the user's role allows it, **When** the user opens quick create, **Then** that action is listed; with no create action registered or allowed, quick create is not shown.
9. **Given** no feature has filled the "Why can I see this?" slot of the action bar, **When** the record page is shown, **Then** the slot is not shown; **Given** a feature registers content for it, **Then** it is shown in the action bar after the record's own actions (FR-043).
10. **Given** a list or record page is shown, **When** the user opens the command palette (Ctrl+K), **Then** the palette lists "Go to record" and only the record actions the backend allows on the record shown, each run by the same code as its button; **Given** no record page is shown, **Then** only "Go to record" is added (FR-044).

---

### User Story 4 - A user saves a change and never loses it silently (Priority: P1)

A hub user fills in a form and saves it. They see which fields are required and, if something is wrong, which field and what to do. A second press of save does nothing. If the hub is busy, slow or down, they are told plainly, their typed input stays on screen, and they are never told it was saved when it was not.

**Why this priority**: F-005 decided that the record store keeps no queue and no copy: a change that fails is not saved and the screen keeps the user's input (F-005 spec feedback 1). F-005 also told this feature to prevent a double submit (CHK015) and to handle several single-record calls for one meeting (CHK042). NFR-INT-03 and NFR-AVL-12 say no item is lost.

**Independent Test**: Through the started system, put the records mock in each fault mode (down, slow, throttled, bad data) and the backend-for-frontend down; save a form in each; check what the user is told, that the input is still on screen, and the mock's request log for the number of changes made.

**Acceptance Scenarios**:

1. **Given** a form with required fields, **When** it is shown, **Then** each required field is marked "Required" in words as well as any symbol; **When** the user saves with one empty, **Then** no call is made, the field says what is missing, and focus moves to the first field with a problem.
2. **Given** the user presses **Save** twice quickly, **When** the first save is in flight, **Then** the save control is disabled and says "Saving", and only one change call reaches the backend (checked in the mock's request log).
3. **Given** a save whose call is retried by the web app after a dropped connection, **When** the retry reaches the backend, **Then** it carries the same idempotency key, and the record is changed exactly once.
4. **Given** the records mock is throttled (HTTP 429 with a retry time), **When** the connector's retries run out, **Then** the user sees "The hub is busy right now. Your change was not saved. Try again in a minute.", the input stays on screen, and the record is unchanged.
5. **Given** the records mock is slow (10-second delay) and the call times out, **When** the user is told, **Then** they see "The hub could not confirm the change." and "Open the record again to see whether it changed before you try again.", and are never told it was saved.
6. **Given** the backend-for-frontend does not answer, **When** the user saves, **Then** they see "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.", and the input stays on screen.
7. **Given** another user saved a change to the same record after this user opened it, **When** this user saves, **Then** the change is refused, the other user's change stays, and the user sees "Someone changed this first. Nothing was changed." with **Reload**; after reloading, the user's own typed values are offered to re-apply.
8. **Given** the record store refuses a value for a rule on one field, **When** the user is told, **Then** the message sits beside that field and says what to change.
9. **Given** one user action needs several single-record calls (for example several people linked to one meeting), **When** some succeed and some fail, **Then** the user sees which succeeded and which did not, is not told everything was saved, and **Try again** repeats only the calls that failed.
10. **Given** the save succeeds, **When** the reply arrives, **Then** the status bar says "Saved" and a screen reader announces it.
11. **Given** a record page field the user may edit, **When** they choose its pencil action, **Then** the field becomes editable in place, with **Save** and **Cancel**; **Cancel** restores the shown value and makes no call.
12. **Given** the started system, **When** the form's saves reach the records mock at the backend-for-frontend level with the mock in each fault mode, **Then** scenarios 2 to 10 hold. No merged write door can show an ordinary field edit or several single-record calls (F-006's scope-change door is not used, G2 decision Q2 option a), so this proof is recorded as a P10 gap carried to F-014's first write door, which repeats scenarios 2 to 11 through its own door; **and Given** the door inventory, **Then** no F-013 door accepts a create, change or archive.

---

### User Story 5 - Moved to F-016 Interaction history (G2 decision, 2026-12-04)

The timeline story and FR-029 moved to F-016, which owns the timeline (G2 condition 3). Its seven scenarios as approved at G2 (spec SHA-256 `169a5981ac32`), and the G2 item "timeline entries keep a place for people and role chips (FS §9.4 S7)", are handed to F-016 in `plan.md` "Cross-feature dependencies". F-013 keeps only the timeline slot in the record page's Summary (FR-016, Story 3 scenarios 6 and 7). The story number is kept so that the other story numbers do not change.

---

### User Story 6 - A feature team adds a record door without new plumbing (Priority: P2)

A developer on an MVP feature adds a record door. Its paging, problem replies, idempotency key, request identifier and input limits already have one agreed form, and the web app's building blocks already understand them. The access probe and the door inventory check pick the door up.

**Why this priority**: Constitution 1.4.0 P3 says each shared concept has one definition, reused from merged features. In W1, F-010 and F-006 each built a group-to-role mapping, and F-008 and F-006 used different door values. The brief asks that each MVP feature "adds content rather than plumbing".

**Independent Test**: Lint every record door contract against the convention; call each F-013 read door through the started system for each problem case; trace one request identifier from the web app to the records mock's log.

**Acceptance Scenarios**:

1. **Given** any record door contract, **When** it is checked, **Then** a list is paged with a cursor and a stated maximum page size of at most 100, every input has a stated limit, every write takes an idempotency key, and every error reply is a problem reply whose type is on the one shared list.
2. **Given** a refusal, a missing record, a throttled store, a slow store and a store that is down, **When** an F-013 read door is called, **Then** each gives the problem type its contract declares, with a plain-words title, a correlation identifier and no internal detail; a refused record and a missing record give the same reply.
3. **Given** a list, record or search request from the web app, **When** it reaches the records mock, **Then** the same request identifier is in the web app's request, the backend-for-frontend's log, the connector's log and the mock's request log.
4. **Given** each shared problem type, **When** the web app receives it, **Then** it shows the one plain-words message and next step set for that type, and no code, status number or identifier.
5. **Given** a repeated write with the same idempotency key within 24 hours, **When** the backend receives it, **Then** it first decides access against the current settings; only an allowed repeat gets the first reply, and a refused repeat is refused and logged like a first call.
6. **Given** a seeded user cleared for a Sensitive or Ministerial – restricted record, **When** they open it, list it or find it by search through an F-013 read door, **Then** one access-log entry is written for that request naming the user, the time and the record (FS-ACC-08); **and Given** the access log is made unwritable, **When** the same read is made, **Then** it is refused with the `log_unavailable` problem and no record value is returned. A read of General records only is handled as F-006 holds it.

---

### User Story 7 - Screens share one set of components (Priority: P2)

Buttons, tiles, cards, status chips, role chips, the AI label, the sensitivity badge and the source link look and behave the same on every screen, and never use colour alone.

**Why this priority**: FS §9.5 defines them once; F-010 left them to this feature.

**Independent Test**: Render each component in each state with the design tokens; run the accessibility check; remove colour and check each meaning remains.

**Acceptance Scenarios**:

1. **Given** a view, **When** it is shown, **Then** it has at most one primary button, in capitals; secondary buttons are outlined, in sentence case; every button names its action.
2. **Given** a status chip, an AI label or a sensitivity badge, **When** colour is removed, **Then** its meaning is still given by an icon and a word.
3. **Given** a value marked as AI-suggested, **When** it is shown, **Then** the AI label sits beside the value until a person confirms it.
4. **Given** a source link, **When** a screen reader reaches it, **Then** it announces what it opens; selecting it opens the source record or document, which the backend still decides the user may open.
5. **Given** a record name or text a person typed that contains characters that look like markup, **When** any component shows it, **Then** it shows as text, never as markup.
6. **Given** a date and time, **When** any component shows it, **Then** the date reads like "27 Nov 2026" and the time is in Canberra time.
7. **Given** a building block set to show content from AI and the assistant mock unavailable, **When** it is shown, **Then** it shows the "AI unavailable" state, saying in words that AI is not available right now and the rest of the page still works, and the rest of the page stays usable.

---

### User Story 8 - Testers get the expected screens from the pack (Priority: P2)

Every test of a building block uses pack records and compares what is shown with the answer key, made by the pack generator, never typed by hand.

**Why this priority**: The brief requires it, and Stories 2 to 5 cannot be checked per user without it.

**Independent Test**: Run the generator twice with the same configuration and seed; compare the framework answer-key entries byte for byte; check them against the records seed and the access settings seed.

**Acceptance Scenarios**:

1. **Given** the pack is generated, **When** the answer key is read, **Then** for each seeded test user and each list the framework is proved on, it gives the records the user may see in default order, the page each falls on at 25 per page, the fields masked for that user, the hits for each planned search term, and the records the user may not open.
2. **Given** the pack, **When** it is checked, **Then** it holds what FR-041 lists; where it did not, the generator was extended and the new items come from the generator.
3. **Given** the same configuration and seed, **When** the generator runs twice, **Then** the framework answer-key entries are byte-identical.
4. **Given** the started system, **When** its loaded data is inspected, **Then** no answer-key entry is in it.

---

### Edge Cases

- A record the user saw on page 1 is archived or moved to another scope before they open page 2: page 2 is decided against current access; the record does not appear twice and is not shown if no longer allowed (constitution P7).
- The user's access changes while a record page is open: the next request is decided afresh; a refused request shows the "can't find that record" message.
- A list has exactly 25 records: one page, no **Next**.
- The records mock returns the same record twice (duplicate fault): the list shows it once.
- The records mock returns a malformed reply (bad data fault): the list shows "Something went wrong getting these records. Try again." with **Try again**, and no partial page as if complete.
- The user's session times out with unsaved input: F-004's time-out message is shown; the user is told the change was not saved; nothing is reported saved.
- A record name is longer than the header can show: it is shortened with the full name available on focus and to a screen reader.
- A search keyword contains characters that have a meaning to the store (quotes, wildcards): they are searched as plain text.
- The background service is starting while the backend-for-frontend is ready: the command does not report ready until every part is ready.
- A merged feature adds a door but does not wire it: the door inventory check fails and names the door.
- Two developers start the system on one machine: the helper uses free ports, so two runs do not collide.

## Requirements *(mandatory)*

### Functional Requirements

**One start command that serves everything built**

- **FR-001**: `npm run start:local` MUST start, with one command and no tenant: every mock of every merged feature, seeded from the pack's seed files; the backend-for-frontend and the background service with every door of every merged feature wired; and the web app at a local address. It MUST need no network access to Microsoft or any external system, MUST print one result line per part and the total time, and MUST finish in under 5 minutes. (src: SIM-PRN-12, SIM-MCK-14, SIM-MCK-15, SIM-TEN-08, SIM §11.2 "Start everything locally ... Under 5 minutes", IT-101 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5; constitution 1.4.0 P10; G1 approval 2026-12-04 decision 1)
- **FR-002**: If any part fails to start, the command MUST name the part and the reason in plain words, stop the parts it started, exit with a failure, and never report the system as ready. It MUST NOT report ready until every part is ready. (src: IT-101 "a smoke test passes" @ Integration Simulation Specification v1.5; constitution 1.4.0 P10 "a part that works only when a test wires it by hand is reported as a gap")
- **FR-003**: A door inventory check MUST call, on the started system, every operation in every merged contract of the backend-for-frontend and the background service, as a seeded user allowed to use it, and MUST fail, naming the door, if any answers as unwired: a "not found" for a declared path, a "not implemented", or an "unavailable" because a part was not started. (src: constitution 1.4.0 P10; roadmap W2 handoff, F-006 T120)
- **FR-004**: One shared test helper MUST start the same parts with the same wiring as the command, on free ports; give the test each part's address; and stop everything when the test ends. The command and the helper MUST use one definition of what is started, so they cannot drift. Every test that needs the running system MUST use the helper. (src: G1 approval 2026-12-04 decision 1; constitution 1.4.0 P3 "one definition per shared concept", P10)
- **FR-005**: The access probe MUST run every record door the started system serves, including F-013's read doors, and report a result for each. (src: constitution 1.4.0 P10 "a door that returns records is also run by the access probe"; NFR-RF-01, NFR-RF-04 @ Non-Functional Specification v1.5; DC-05 @ data classification standard 2.4.0)
- **FR-006**: The command and the helper MUST refuse to start if any connector is set to live, MUST hold no credential for any tenant, and MUST load synthetic data only. (src: SIM-MCK-08, IT-42, SIM-ENV-05 @ Integration Simulation Specification v1.5; NFR-INT-02, NFR-INT-10, NFR-SEC-D07 @ Non-Functional Specification v1.5)
- **FR-007**: A test MUST be able to return every mock to its seed state without restarting the system. (src: SIM-MCK-06, SIM-MCK-15, SIM-PRN-06 @ Integration Simulation Specification v1.5)

**List, filter and search**

- **FR-008**: The list building block MUST show one page of records at a time, as a table or as cards, and MUST ask the backend only for the fields it shows. It MUST never load an unbounded set. A screen MAY offer the user a view toggle between table and cards; the toggle shows the same records of the same page and states the current view in words. (src: FS §9.8 "Lists are paged and screens ask only for the fields they show", FS §9.4 S3 "card or table toggle" @ Functional Specification v1.5; NFR-PERF-10 @ Non-Functional Specification v1.5; FE-12, BE-14; G2 decision 2026-12-04)
- **FR-009**: A list page MUST hold 25 records by default; the default is a setting. A caller MAY ask for 1 to 100. The list MUST offer **Next** and **Previous** where there is a next or previous page, MUST state which records are shown (for example "Showing 26 to 50"), and MUST NOT show a record twice across pages. (src: F-005 record store port `listRecords` pageSize 1 to 100 and "no record twice"; API-07; Q3 default)
- **FR-010**: A list MUST sort by any column the screen marks sortable, MUST return to the first page on a new sort, and MUST state the sort direction in words a screen reader announces. (src: FS §9.4 S3, S11 @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5)
- **FR-011**: The filter bar MUST combine every filter set, MUST state the active filters in words above the list, and MUST offer **Clear filters**. Each list screen MUST keep a place at its top for the role filter, which F-015 fills, and places for personal filters and charts (F-027) and Excel export (F-033); a place no feature fills is not shown. (src: FS §9.3 "A persistent role filter sits at the top of every list page", FS §9.8 @ Functional Specification v1.5; design reference §1.3 "the active filter stated in words"; G2 decision 2026-12-04)
- **FR-012**: List search MUST take a keyword of 1 to 100 characters, search the fields the list marks searchable, treat every character as plain text, and return only records the user may see. A count or result MUST NOT reveal a record the user may not see. A keyword outside the limit MUST NOT be sent and the user MUST be told the limit. A search reaches at most the first 10,000 matches (the record store port's `cursor` limit, 0 to 10,000); past it no further page is offered. The plan shows that the port supports a search of one table over chosen fields, or raises a change request on F-005 (FR-031). Global search in the Header and search by meaning are F-028's. (src: FS-REG-01, FS-ACC-03 @ Functional Specification v1.5; F-005 record store port `searchRecords` keyword 1 to 100 characters, `cursor` 0 to 10,000, count of records the user may see; Q4 default; G2 decision 2026-12-04)
- **FR-013**: A list MUST NOT show archived records by default. A screen MAY offer **Show archived**, which adds them marked "Archived" in words. (src: FS-REG-01 "archive hides from default views but keeps history", BRU-10 @ Functional Specification v1.5; F-005 record store port `includeArchived` default false)
- **FR-014**: Every building block that asks for data MUST show a loading state, an empty state (one sentence and one action, or one sentence where the user may take no action), an error state that says what happened and what to do next, and an "AI unavailable" state where its content comes from AI. (src: FS §9.5 Empty state, Error message @ Functional Specification v1.5; NFR-UX-10, NFR-AVL-10 @ Non-Functional Specification v1.5; FE-13)
- **FR-015**: A list's filter, sort, search term and page MUST NOT be put in the browser's address; only a record's identifier may be. The list MUST keep them for the session, so returning to the list shows the same view. (src: FE-17; Q5 default)

**Record page**

- **FR-016**: The record page building block MUST show: a header with a type icon or initials, the record name, the record type, a status pill (icon and word) and up to four key facts the screen sets; an action bar; tabs with **Summary** first; Summary in three columns (key details, a timeline slot that F-016 fills, assistant and insights); details in collapsible sections with fields in two columns; and a status bar at the foot with the record's state and a save indicator. Under 768 CSS pixels the columns MUST stack in the order key details, timeline, assistant. A column no feature has filled MUST NOT be shown. (src: FS §9.4 S4, S5, FS §9.7 @ Functional Specification v1.5; design reference §1.1 "Status bar at the foot of a record", §1.2, §3, §5 decision 1 "The record header shows status as a pill", §5 decision 2; G2 decisions 2026-12-04)
- **FR-017**: The action bar and every other action MUST show only the actions the backend says the user may take on that record (view, create, edit, approve, export, delete granted separately). Hiding an action is not the control: the backend MUST still refuse a door the user may not use. (src: FS-ACC-02, FS §9.8 "Access is decided ... never in the browser" @ Functional Specification v1.5; design reference §1.2 "Only actions the user's role allows are shown"; FE-14, FE-18)
- **FR-018**: Every record page MUST show the record's sensitivity level. A record whose level is Sensitive or Ministerial – restricted MUST show a sensitivity badge with a lock icon and the level's name in the header. (src: FS §9.3 "A sensitivity badge shows on every restricted record", FS §9.5, FS §5.4 sensitivity levels @ Functional Specification v1.5; FE-16; A-03)
- **FR-019**: A field or key fact the user may not see MUST show as "Hidden" with a lock icon and "You don't have access to this field.", never as empty. The building blocks MUST show only what the backend returns; the real value of a masked field MUST NOT reach the browser. (src: FS-ACC-05 @ Functional Specification v1.5; design reference §1.2 "shown as masked, never as empty", §5 decision 2; FE-15)
- **FR-020**: Opening, by any route including a direct address, a record the user may not open MUST show "We can't find that record. It may have been removed, or the address may be wrong." with a link to Home, identical to the message for an identifier that does not exist, and nothing of the record. (src: FS-ACC-04 @ Functional Specification v1.5; F-006 access-bff contract "one body for a record that does not exist and one the user may not see")
- **FR-021**: The Header's quick create (+) MUST list only create actions that a feature has registered and the user's role allows, and MUST NOT be shown when there are none. (src: design reference §1.1 "quick create (+)"; F-010 spec coverage row "Quick create (+) ... is added by F-013")

**Form and writes**

- **FR-022**: The form building block MUST mark each required field "Required" in words, show a hint where the screen sets one, lay fields in one column under 768 CSS pixels, and allow editing in place from a record page's details with a pencil action. A missing required value MUST be reported beside its field before any call is made, and focus MUST move to the first field with a problem. A field the record store refuses MUST be reported beside that field with what to change. (src: design reference §1.2 "edit in place with a pencil, required fields marked"; FS §9.7 "Forms in one column" @ Functional Specification v1.5; NFR-UX-10 @ Non-Functional Specification v1.5; F-005 connector specification `bad_data` + `fieldName` "Caller shows which field (F-013)")
- **FR-023**: While a save is in flight, its save control MUST be disabled and say "Saving", so a second press makes no second call. (src: F-005 connector specification §6 and plan, CHK015 decision option A "F-013 must prevent a double submit")
- **FR-024**: Every write the web app makes MUST carry one idempotency key per user action, and a retry of that action MUST reuse the key. A repeat with the same key within 24 hours MUST be decided against the current access settings first; only an allowed repeat gets the first reply, and a refused repeat is refused and logged like a first call. (src: API-08, BE-13; NFR-INT-03 @ Non-Functional Specification v1.5; F-006 access-bff contract `IdempotencyKey` "a repeat with the same key within 24 hours returns the first reply"; constitution 1.4.0 P7 kept-reply rule)
- **FR-025**: The user MUST never be told a change was saved unless it was. When a save fails because the hub is busy (throttled), slow (timed out), unavailable, or the backend-for-frontend does not answer, the user MUST be told in the words of Story 4 scenarios 4 to 6, and their typed input MUST stay on screen for them to try again. For a timed-out save, the user MUST be told to open the record again before trying again. Nothing is queued or kept elsewhere. (src: NFR-INT-03, NFR-AVL-12 @ Non-Functional Specification v1.5; IT-85, IT-121 @ Integration Simulation Specification v1.5; F-005 spec FR-005, DEC-F005-10 option A, spec feedback 1 "the screen keeps the input (F-013)"; F-006 problem `outcome_unknown`)
- **FR-026**: When a change is refused because someone saved first, the user MUST be told "Someone changed this first. Nothing was changed." with **Reload**; after reloading, the user's typed values MUST be offered to re-apply. (src: F-005 spec Q5 decision option A "the screen (F-013) tells the user and lets them re-apply")
- **FR-027**: When one user action needs several single-record calls, the user MUST see which succeeded and which did not, MUST NOT be told everything was saved when any failed, and **Try again** MUST repeat only the calls that failed. (src: F-005 connector specification "Several records", CHK042 decision option A "F-013 is told of this limit")
- **FR-028**: F-013 MUST NOT add a generic door that creates, changes or archives records. The form building block and FR-022 to FR-027 MUST be proved end to end only where a merged write door can show them; F-006's scope-change door MUST NOT be used as the form's proving ground. Story 4 scenarios 2 to 11 MUST be proved through the started system's records mock at the backend-for-frontend level, with the mock in each fault mode, and this MUST be reported as a P10 gap carried to F-014's first write door, which repeats them through its own door. Each MVP feature adds its own write doors, with its own business rules, using these conventions. (src: constitution 1.4.0 P3, P10; NFR-SEC-D06 @ Non-Functional Specification v1.5; G2 decision 2026-12-04, Q2 option a)

**Timeline**

- **FR-029**: Moved to F-016 Interaction history (G2 decision 2026-12-04, condition 3). The text approved at G2 is handed to F-016 with Story 5 (`plan.md` "Cross-feature dependencies"). F-013 keeps the timeline slot of FR-016. The identifier is kept so that the other identifiers do not change.

**Record door conventions**

- **FR-030**: Every record door the backend-for-frontend offers MUST: page a list with a cursor and a maximum page size of at most 100 stated in its contract; state a limit for every input; take an idempotency key on every write; carry the request identifier; give errors as problem replies (type, title, status, detail and a correlation identifier) whose type is on the one shared list, with a plain-words title and no internal detail; give the same reply for a record the user may not see as for one that does not exist; and state its sign-in requirement, its refusal replies and its rate limit. (src: API-05 to API-08, BE-11 to BE-14, BE-19 @ standards; FS-ACC-04 @ Functional Specification v1.5)
- **FR-031**: The conventions MUST reuse the definitions merged features already hold: the shared problem types, the idempotency key and its 24-hour window, the request identifier and the cursor paging. A new problem type, or a change to any of these, MUST go through a change request on the owning feature's contract. (src: constitution 1.4.0 P3; F-006 access-bff contract; F-005 record store port)
- **FR-032**: F-013 MUST add three read doors for the record tables the record store holds: a paged list (with filter, sort and the archived option of FR-013), one record by its identifier, and a keyword search (FR-012). Each request MUST be decided by F-006's access decision against current settings, MUST return masked fields masked, and MUST return only the fields asked for. Each read door MUST run F-006's merged read sequence (decide, store call, `canSee` and masking, `loggedReadOf`, `AccessLog.write`), reusing F-006's code with no second logging path: one access-log entry per request for restricted, ring-fenced or opinion-field reads (F-006 FR-016, D5); if that entry cannot be written the request fails closed with `log_unavailable` as F-006 sets; a read of General records only is handled as F-006 holds it. These doors MUST be served by the started system (FR-001), reached by a test through the start path, and run by the access probe (FR-005). (src: FS-ACC-01 to FS-ACC-05, FS-ACC-08 @ Functional Specification v1.5; DC-08 @ data classification standard 2.4.0; F-005 plan "no HTTP route; F-013 adds routes"; F-006 ring-fencing assessment "Read by id ... HTTP routes F-013"; F-006 `contracts/access-model-port.md` "Each read operation, in this order"; constitution 1.4.0 P3, P10; Q1 default; G2 decision 2026-12-04)
- **FR-033**: One request identifier MUST travel from the web app through the backend-for-frontend and the connector to the records mock, and appear in each log, for every list, record and search request. (src: SIM-MCK-12, IT-47 @ Integration Simulation Specification v1.5; F-012 spec coverage "The web-app leg is carried by F-010 and F-013")
- **FR-034**: The web app MUST show, for each shared problem type, one plain-words message saying what happened and what to do next, with no code, status number, stack trace or identifier. (src: FS §9.6 @ Functional Specification v1.5; NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5)

**Shared components and display rules**

- **FR-035**: The web app MUST provide the components of FS §9.5, each taking its colours, type and spacing from the design tokens: primary button (capitals, one per view), secondary button (outline, sentence case), tile (icon, short title, one line; the whole tile is the target), card (title, one sentence, metadata row, **Open** link), status chip (colour, icon and word), role chip (neutral, role name, several per item allowed), AI label (small "AI" tag with icon, beside a value until confirmed), sensitivity badge (lock icon and level name) and source link (an icon with an accessible name that opens the source record or document). (src: FS §9.5, FS §9.2 rules @ Functional Specification v1.5; NFR-UX-04, NFR-UX-07 @ Non-Functional Specification v1.5; FE-26)
- **FR-036**: Every building block MUST show dates as "27 Nov 2026" and times in Canberra time. (src: FS §9.6 @ Functional Specification v1.5)
- **FR-037**: Every building block MUST show text a person typed as text, never as markup. A value too long for its place MUST be shortened with the full value available on focus and to a screen reader. (src: NFR-SEC-D08 @ Non-Functional Specification v1.5; FE-20)

**Accessibility and speed**

- **FR-038**: Every building block MUST meet WCAG 2.1 level AA: tables with column headers; sort state, page changes and save results announced; focus moved to the list heading after a page change; each field error linked to its field; every action usable by keyboard with a visible focus; colour never the only signal; and no loss at 200% zoom or 320 CSS pixels wide. (src: NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ Non-Functional Specification v1.5; FE-27)
- **FR-039**: In simulated mode with the Local pack, list and record pages MUST load within 3 seconds for 95% of requests and list search MUST return within 5 seconds for 95% of queries, measured by an automated test through the started system. Main content within 2.5 seconds and response to input within 200 milliseconds (NFR-PERF-11, marked Proposed) MUST be measured and reported, and are binding only once confirmed. (src: NFR-PERF-02, NFR-PERF-03, NFR-PERF-11 @ Non-Functional Specification v1.5; constitution P12; F-006 spec "page and search targets ... measured by the features that add pages and search (F-013, F-036)")

**Test data from the synthetic data pack**

- **FR-040**: The answer key MUST hold, for each seeded test user and each list the framework is proved on: the records the user may see, in default order, and the page each falls on at 25 per page; the fields masked for that user on each record; the hits for each planned search term; and the records the user may not open. (Timeline entries moved to F-016 with Story 5.) Each entry MUST name the seed it is checked against and the tests that use it. Entries MUST be made by the pack generator, never by hand, and the same configuration and seed MUST give the same entries. (src: SYN-KEY-04, SYN-KEY-06, SYN-PRN-04, SYN-PRN-07, SYN-SEED-01, SYN-SEED-02 @ Synthetic Data Specification v1.3; features.yml F-013 brief)
- **FR-041**: The pack MUST hold, and the generator MUST be extended to add where it does not: a list in which at least one seeded user may see more than 100 records (more than one page at the largest page size); seeded users in two scopes and at each sensitivity clearance, and one without the column profile for a masked field; at least one archived record; at least one record whose text looks like markup; at least one record with a name at its maximum length; and planned search terms, including one that matches only a record a given user may not see. (Timeline items dated against T, SYN-TIM-01, moved to F-016 with Story 5.) New items MUST come from the existing cast, phrase banks and invented name lists, keep simulation-domain addresses only, and new names MUST be screened as manifest decision 5 sets out. (src: SYN §9.1 Local pack, SYN §9.3 sensitivity and scope split, SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SEED-01 @ Synthetic Data Specification v1.3; manifest decision 5; features.yml F-013 brief)
- **FR-042**: Every building-block test that shows records MUST sign in as a seeded user and compare what is shown with that user's answer-key entry. The answer key MUST NOT be loaded into the hub. (src: SYN-KEY-04 @ Synthetic Data Specification v1.3; NFR-SEC-D07 @ Non-Functional Specification v1.5)

**Slots for later features (accepted proposals, G2 decision 2026-12-04)**

- **FR-043**: The record page's action bar MUST keep a "Why can I see this?" slot after the record's own actions, which a later feature fills from F-006's access receipts. A slot no feature fills MUST NOT be shown. F-013 adds no access receipt and no new read of the access log. (src: roadmap X2, BI-17 @ Business intent 1.0; G2 decision 2026-12-04, PROPOSAL accepted by the product owner)
- **FR-044**: The list and record building blocks MUST expose a hook to F-010's command palette (Ctrl+K) that adds "Go to record" and, on a record page, the record actions the backend allows on that record, each running the same code as its button. F-034 or a later feature completes the palette's capture actions. (src: roadmap X1, BI-04 @ Business intent 1.0; F-010 command palette; G2 decision 2026-12-04, PROPOSAL accepted by the product owner)

### Key Entities *(include if feature involves data)*

- **Record (view)**: what a read door returns for one record: its identifier, type, the fields asked for (masked where the user may not see them), its sensitivity level (its scope is never shown, FS §9.6), its state, and the actions the user may take. Not stored by the web app or the backend-for-frontend (P20).
- **Record page (view)**: one page of records with a cursor for the next page and the range shown.
- **Problem reply**: type (from the one shared list), plain-words title, status, detail and correlation identifier.
- **Idempotency key**: one per user write action; a repeat within 24 hours gets the first reply after a fresh access decision.
- **List view state**: filter, sort, search term, page and the table-or-cards choice for one list, kept for the session in the browser, never in the address.
- **List page size setting**: default 25; product behaviour with a client-adjustable value.
- **Door inventory**: the operations of every merged contract that the started system must serve.
- **Framework answer-key entry**: per seeded test user and list, the expected records, pages, masked fields, search hits and refusals. Test material only; never loaded into the hub.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a machine with no network access to Microsoft, `npm run start:local` starts every part in under 5 minutes, and the door inventory check finds 0 unwired operations across every merged contract.
- **SC-002**: The access probe reports a result for 100% of the record doors the started system serves.
- **SC-003**: For 100% of seeded test users and proved lists, the records on every page, their order, the masked fields and the search hits match the answer key exactly (no missing, no extra, no record twice).
- **SC-004**: For 100% of records a seeded test user may not open, the direct-address message is identical to the message for a non-existent identifier, and no network reply to the browser holds any of that record's values.
- **SC-005**: In each of the records mock's fault modes (down, slow, throttled, bad data) and with the backend-for-frontend down, 0 saves are reported as saved without being saved, the input is on screen afterwards in 100% of cases, and a double press of save makes exactly 1 change call.
- **SC-006**: For one list, record and search request each, the same request identifier appears in all four logs (web app, backend-for-frontend, connector, mock).
- **SC-011**: For 100% of F-013 read-door requests that return a Sensitive or Ministerial – restricted record, exactly one access-log entry is written for the request; with the access log unwritable, 100% of such requests are refused with `log_unavailable` and return no record value.
- **SC-007**: An automated accessibility check finds 0 WCAG 2.1 A or AA violations on each building block in each state, and a keyboard-only walk-through completes list paging, sorting, filtering, searching, opening a record and saving a form.
- **SC-008**: In simulated mode with the Local pack, 95% of list and record page loads complete within 3 seconds and 95% of list searches within 5 seconds.
- **SC-009**: Regenerating the pack from the same configuration and seed gives byte-identical framework answer-key entries.
- **SC-010**: Every record door contract passes the convention check of Story 6 scenario 1 with 0 findings.

## Assumptions

- **A-01 — Reused merged parts**: Sign-in, sessions and the "no hub role" page come from F-004; the shell, error and empty patterns and the "SIMULATED DATA" marker from F-010; the record store connector, its port and the records mock from F-005; the access decision, masking, the shared problem types and the idempotency window from F-006; the background service and its job doors from F-012; the access probe from F-043; the pack generator and the Local pack from F-003 and F-048. **Source**: those features' merged specifications and contracts. **Observed**: a start command and parts of a start helper exist today; whether they start the background service and every merged door is checked at plan.
- **A-02 — Proving over pack records is not a record type**: The building blocks are proved over records of tables the record store already holds in the Local pack. This adds no screen for any record type; each MVP feature builds its own screens. Which tables are used for proving is a plan decision. **Assumption**.
- **A-03 — "Restricted record"**: FS §9.3 shows a sensitivity badge "on every restricted record" without defining "restricted". This spec reads it as any level above General (Sensitive and Ministerial – restricted, FS §5.4), and shows the level as text on every record (FE-16). **Assumption**; the product owner confirms at G2.
- **A-04 — Masked-field wording**: "Hidden" and "You don't have access to this field." are proposed words meeting FS §9.6 and NFR-UX-10; the client may change them as settings. **Assumption**.
- **A-05 — Sandbox runs**: A person runs anything in sandbox mode; this feature is built and tested in simulated mode only. Evidence for access rules comes from real services later (NFR-INT-11). **Source**: AGENTS.md; NFR-INT-11.
- **A-06 — Load and year-3 volumes**: Speed at 200 users and at year-3 volumes (NFR-PERF-01, NFR-PERF-09) is measured by F-036; this feature measures with the Local pack. **Source**: F-006 spec and nfr-verification-plan ("measured by F-013 and F-036").

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason, or the feature that carries it |
|---|---|---|---|---|
| FS §9.3 (role filter place, sensitivity badge) | FS v1.5 | Covered | FR-011, FR-018; Story 2 scenario 10; Story 3 scenario 3 | Role filter content: F-015 |
| FS §9.4 S3, S4, S5 (list, record page patterns) | FS v1.5 | Covered in part | FR-008 to FR-010, FR-016; Stories 2, 3 | Content of each screen: F-014 (S3 to S5) and the module features. S7 timeline: F-016 (moved at G2). Other screens S1, S2, S6, S8 to S21: their features |
| FS §9.5 Components | FS v1.5 | Covered | FR-014, FR-035; Story 7 scenarios 1 to 4, 7 | — |
| FS §9.2 rules (colour never the only signal; tokens) | FS v1.5 | Covered | FR-035; Story 7 scenario 2 | Token set and contrast report: F-010 |
| FS §9.4 S11 (sortable register table) | FS v1.5 | Covered in part | FR-010; Story 2 scenario 3 | Register content: F-023 |
| FS-ACC-10 | FS v1.5 | Out of scope | — | Cited in Actors only. Support access elevation: F-008 |
| NFR-INT-06 | NFR v1.5 | Covered | Integration touchpoints (no direct call added) | — |
| FS §9.6 Content style | FS v1.5 | Covered | FR-034, FR-036; Story 6 scenario 4; Story 7 scenario 6 | — |
| FS §9.7 Responsive behaviour | FS v1.5 | Covered in part | FR-016, FR-022; Story 3 scenario 6 | Shell widths: F-010. Quick log on phone: F-018 |
| FS §9.8 Platform limits | FS v1.5 | Covered in part | FR-008, FR-011 (places kept in the list), FR-017 | Personal filters and charts (FS-RPT-06): F-027. Excel export (FS-MIG-06): F-033. Power BI theme: F-027. Copilot icon: F-028 |
| FS §5.2 Tables | FS v1.5 | Covered in part | FR-032 (read doors over the tables the store holds) | Table content and fields: F-005 and each module feature |
| FS §5.4 Sensitivity levels | FS v1.5 | Covered | FR-018; Story 3 scenario 3 | — |
| FS-ACC-01 | FS v1.5 | Covered in part | FR-032 | Role-to-action rules: F-006. Navigation: F-010 |
| FS-ACC-02 | FS v1.5 | Covered in part | FR-017; Story 3 scenario 4 | Export functions: F-027, F-030, F-033; FE-18 applies to each |
| FS-ACC-03 | FS v1.5 | Covered | FR-012, FR-032; Story 2 scenarios 2, 5; SC-003 | Rule itself: F-006 |
| FS-ACC-04 | FS v1.5 | Covered | FR-020, FR-030; Story 3 scenario 5; SC-004 | Rule itself: F-006 |
| FS-ACC-05 | FS v1.5 | Covered | FR-019; Story 3 scenario 2; SC-004 | Column profiles: F-006 |
| FS-ACC-08 | FS v1.5 | Covered in part | FR-032; Story 6 scenario 6; SC-011 | The rule and the log itself: F-006 (FR-016, D5). Reads of General records through Microsoft 365 audit **[Confirm platform read-audit coverage]**: F-006, F-008 |
| DC-08 (opinion fields: every read is logged) | data classification standard 2.4.0 | Covered | FR-032; Story 6 scenario 6 | Rule itself: F-006 |
| NFR-UX-02 | NFR v1.5 | Covered in part | FR-038 (every building block is tested in Chrome and Edge by the page tests) | Teams desktop and mobile and the full device matrix: F-010 (Teams host) and F-036 |
| FS-REG-01 (search, archive hides from default views) | FS v1.5 | Covered in part | FR-012, FR-013; Story 2 scenarios 5, 7 | Person and organisation records: F-014 |
| BRU-10 | FS v1.5 | Covered | FR-013 | No delete door is added (FR-028) |
| FS-INT-04 (newest first) | FS v1.5 | Out of scope (moved) | FR-016 keeps the timeline slot | F-016 (G2 decision 2026-12-04: Story 5 and FR-029 moved) |
| FS-ROL-01 | FS v1.5 | Out of scope | FR-011 keeps the place | F-015 |
| FS-RPT-06 | FS v1.5 | Out of scope | — | F-027 (FS §6.12) |
| FS-MIG-06 | FS v1.5 | Out of scope | — | F-033 (features.yml names FS-MIG-06) |
| NFR-PERF-02, NFR-PERF-03 | NFR v1.5 | Covered | FR-039; SC-008 | At 200 users: F-036 |
| NFR-PERF-11 | NFR v1.5 | Covered in part | FR-039 | Marked Proposed; measured and reported, binding once confirmed (P12) |
| NFR-PERF-01, NFR-PERF-09 | NFR v1.5 | Out of scope | A-06 | F-036 |
| NFR-PERF-10 | NFR v1.5 | Covered in part | FR-008, FR-032 (ask only for fields shown) | Request usage report: F-036 |
| NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06 | NFR v1.5 | Covered | FR-010, FR-035, FR-038; Story 7 scenario 2; SC-007 | Independent audit of all MVP screens: F-010 OI-01 |
| NFR-UX-07 | NFR v1.5 | Covered | FR-035 | Token set: F-010 |
| NFR-UX-09, NFR-UX-10 | NFR v1.5 | Covered | FR-014, FR-022, FR-034; Story 4; Story 6 scenario 4 | — |
| NFR-AVL-10 | NFR v1.5 | Covered in part | FR-014 ("AI unavailable" state); Story 7 scenario 7 | AI content: F-019, F-028 |
| NFR-AVL-12 | NFR v1.5 | Covered | FR-025; Story 4 scenario 6; SC-005 | Recovery: F-011 |
| NFR-INT-02, NFR-INT-10 | NFR v1.5 | Covered | FR-006; Story 1 scenario 6 | — |
| NFR-INT-03 | NFR v1.5 | Covered | FR-024, FR-025; Story 4 scenarios 3 to 6 | — |
| NFR-INT-09 | NFR v1.5 | Covered | FR-001; Story 1 scenario 1; SC-001 | — |
| NFR-INT-11 | NFR v1.5 | Covered | A-05 | — |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered in part | FR-005; Story 1 scenario 5; SC-002 | Test pack per release: F-006, F-036 |
| NFR-SEC-D06 | NFR v1.5 | Covered | FR-028 (no generic write door) | Each feature's tamper test |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-006, FR-040 to FR-042 | — |
| NFR-SEC-D08 | NFR v1.5 | Covered in part | FR-037; Story 7 scenario 5 | Content security policy: F-004, F-011 |
| SIM-PRN-06, SIM-PRN-12 | SIM v1.5 | Covered | FR-001, FR-007; Story 1 scenarios 1, 7 | Full environment rebuild under 60 minutes: F-011, F-043 |
| SIM-MCK-06, SIM-MCK-15 | SIM v1.5 | Covered | FR-001, FR-007; Story 1 scenario 7 | — |
| SIM-MCK-05 (fault modes: down, slow 10 s, throttled 429, bad data, duplicate) | SIM v1.5 | Covered | FR-025, FR-028; Story 4 scenarios 4 to 6, 12; edge cases (duplicate, bad data); SC-005 | Fault modes themselves: F-002, F-005 |
| SIM-MCK-08, IT-42 | SIM v1.5 | Covered | FR-006; Story 1 scenario 6 | — |
| SIM-MCK-12, IT-47 | SIM v1.5 | Covered | FR-033; Story 6 scenario 3; SC-006 | — |
| SIM-MCK-14 | SIM v1.5 | Covered | FR-001; SC-001 | Marked Proposed in SIM; SIM §11.2 gives the same target without the mark |
| SIM-TEN-08, SIM-ENV-05 | SIM v1.5 | Covered | FR-001, FR-006 | — |
| SIM §11.2 "Start everything locally" | SIM v1.5 | Covered | FR-001; Story 1 scenario 1 | — |
| IT-85 | SIM v1.5 | Covered | FR-025; Story 4 scenario 6 | — |
| IT-101 | SIM v1.5 | Covered | FR-001, FR-002; Story 1 scenarios 1, 3; SC-001 | — |
| IT-121 | SIM v1.5 | Covered | FR-025; Story 4 scenario 4 | Connector back-off: F-005 |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 | Covered | FR-040, FR-042; Story 8 scenarios 1, 4 | — |
| SYN-PRN-04, SYN-PRN-07 | SYN v1.3 | Covered | FR-040; Story 8 scenario 3; SC-009 | — |
| SYN-SEED-01, SYN-SEED-02 | SYN v1.3 | Covered | FR-040, FR-041; Story 8 scenario 2 | — |
| SYN §9.1 Local pack, SYN §9.3 | SYN v1.3 | Covered | FR-041, FR-039 | — |
| SYN-SAF-01, SYN-SAF-06 | SYN v1.3 | Covered | FR-041 | — |
| SYN-SAF-02 | SYN v1.3 | Covered in part | FR-041 | Real office-holder screening: manifest decision 5, F-036 |
| SYS-006 (catalogue), CON-08 | integration-catalogue v2.7.0; SIM v1.5 §3.2 | Covered | FR-032, FR-033 | Read through F-005's connector; no new connector |
| Design reference §1.1 (quick create, record status bar) | Design reference draft 30 Nov 2026 | Covered | FR-016, FR-021; Story 3 scenarios 1, 8 | — |
| Design reference §1.2 | Design reference draft 30 Nov 2026 | Covered | FR-016, FR-017, FR-019, FR-022; Story 3 | Header facts per record type (§5): each module feature |
| Design reference §1.3 | Design reference draft 30 Nov 2026 | Covered in part | FR-011 (active filter stated in words, for lists); FR-016 (timeline slot) | Timeline pattern and content: F-016 (moved at G2), F-021 |
| Design reference §5 decision 1 (status pill in the header) | Design reference draft 30 Nov 2026 | Covered | FR-016; Story 3 scenario 1 | — |
| BI-17 (accepted proposal X2) | Business intent 1.0 | Covered in part | FR-043 (slot only) | Receipts: F-006; filling the slot: a later feature |
| SYN-TIM-01 | SYN v1.3 | Out of scope (moved) | — | Timeline items dated against T: F-016 |
| Design reference §1.4 | Design reference draft 30 Nov 2026 | Out of scope | FR-016 keeps the column | F-019, F-028 |
| Design reference §1.5, §1.6 | Design reference draft 30 Nov 2026 | Out of scope | — | F-035 (follow, feed), F-025 (map) |
| Design reference §3 | Design reference draft 30 Nov 2026 | Covered | FR-016, FR-035 | — |
| Design reference §5 decision 2 | Design reference draft 30 Nov 2026 | Covered in part | FR-016, FR-019 (at most four facts; masked) | Which facts: each module feature |
| BI-04 | Business intent 1.0 | Covered in part | FR-016 (CRM-style record page); FR-044 (command palette hook) | Feed, follow, mention: F-035. Palette capture actions: F-034 or later |
| Manifest decision 2 | Baseline manifest | Applied | FR-001, FR-006 (simulated only) | — |
| Manifest decision 4 | Baseline manifest | Applied | Governance flags (AI): WVR-002 not used | — |
| Manifest decision 5 | Baseline manifest | Applied | FR-041 | — |
| Manifest decision 6 | Baseline manifest | Applied | FR-006 | — |
| Constitution 1.4.0 P3, P7, P10, P12, P20 | Constitution 1.4.0 | Applied | FR-003 to FR-005, FR-024, FR-028, FR-031, FR-039; Key Entities | — |
| G1 approval 2026-12-04 decision 1 | `governance/approvals/project/G1.yaml` | Covered | FR-001 to FR-004; Story 1 | — |
| F-005 CHK015, CHK042, Q5, DEC-F005-10 | F-005 merged spec and connector specification | Covered | FR-023, FR-025 to FR-027; Story 4 scenarios 2, 5, 7, 9 | — |

Standards cited (not baseline): FE-12 to FE-18, FE-20, FE-26, FE-27 @ frontend standard 2.7.0; BE-11 to BE-14, BE-19 @ backend service standard 2.7.0; API-05 to API-08 @ API contract standard 2.4.0; DC-05 @ data classification standard 2.4.0.

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Business reader roles (SRIH Engager, Relationship Owner, S&E Lead, Approver, Data Steward, Executive) | Open lists, search, open records, save through forms | Their own scopes and clearances; F-006 decides every request |
| SRIH Hub Administrator, Compliance Reviewer, Support Admin (UST) | No record content through these doors unless F-006 allows it | As F-006 sets; Support Admin has no standing access (FS-ACC-10, F-008) |
| Developer or tester (person) | Runs the start command and the shared test helper; adds doors that follow the conventions | No hub role; simulated mode and synthetic data only |
| Seeded test users (invented) | Used by tests to compare screens with the answer key | Spread across two scopes and each clearance (FR-041) |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Records returned by read doors | As each field's class in the canonical model and each record's level: general, general-personal, sensitive, restricted, opinion (masked unless allowed) | Existing (F-005) | Some fields are, invented people only |
| Problem reply | general | Existing (F-006) | No |
| Idempotency key, request identifier, cursor | general (G2 decision). A cursor never carries query text: no search term, filter value or field value | Existing (F-006, F-005) | No |
| List view state (filter, sort, search term, page, table or cards) | general-personal (G2 decision): a search term may hold a name | New, in the browser for the session only | Possibly; never in the address, storage that outlives the session, or logs (FE-17, BE-20) |
| List page size setting | general | New | No |
| Door inventory | general | New | No |
| Framework answer-key entries | general-personal (invented people only) | New | Yes, invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 (F-005; no change) | Read, through the backend-for-frontend | Pages of records, one record, search hits, as the signed-in user | general, general-personal, sensitive, restricted, opinion (masked unless allowed) | Foundation and MVP; in this build simulated only, sandbox by a person, never live |
| Every backend whose mock a merged feature built | No new connector | Started by the start command | Seeds from the pack; no exchange with any real system | As each mock's seed | Simulated only |

The web app calls only the backend-for-frontend; F-013 adds no direct call. (src: SYS-006 @ integration-catalogue.yaml v2.7.0; NFR-INT-06)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02, NFR-PERF-03, NFR-PERF-10, NFR-PERF-11 | Page and search speed; ask only for fields shown (FR-008, FR-039) |
| NFR-UX-01, NFR-UX-04 to NFR-UX-07, NFR-UX-09, NFR-UX-10 | Accessibility, tokens, plain words and error wording for every building block |
| NFR-UX-02 | Every building block works in current Edge and Chrome; Teams desktop and mobile and the device matrix are carried by F-010 and F-036 |
| NFR-AVL-10, NFR-AVL-12, NFR-INT-03 | Tell users when something fails; lose nothing; save once |
| NFR-INT-02, NFR-INT-09, NFR-INT-10, NFR-INT-11 | One start with no tenant; no live; mocks hold no real data; sandbox by a person |
| NFR-RF-01, NFR-RF-04 | Every new record door is run by the access probe |
| NFR-SEC-D06, NFR-SEC-D07, NFR-SEC-D08 | No generic write door; synthetic test data; text shown as text |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Ring-fencing and residency assessment (D14) before G3: three read doors (list, one record, search), the list and record page building blocks, and list search (the timeline moved to F-016 at G2). Each is added to the access probe (FR-005, DC-05). |
| Scores, ranks, profiles or records opinion about a person | No | The building blocks show opinion fields only where a feature puts them and F-006 allows them, masked otherwise. A feature that adds an opinion field brings its own D12. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006 through F-005's CON-08, read only. No new connector or mock; F-005's connector specification (D11) stands. The start command starts existing mocks only. |
| Needs live use of a system the catalogue marks `not_approved` | No | Nothing is set to live (FR-006). |
| The web app would call a service directly, not through the backend-for-frontend | No | — |
| Sends anything to a person or system outside the organisation | No | — |
| Adds an AI behaviour, source or agent | No | No AI runs. The AI label is a display component. The pack extension (FR-041) is made by script from the existing cast, phrase banks and name lists, with no agent-written prose; WVR-002 is not used. |
| Adds a licence, service or usage charge | No | A new package, if the plan needs one, is a dependency with an ADR, not a licence. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing on new surfaces) and `REG-003` (opinion fields masked). The compliance owner decides whether and how they apply. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Source | Merged parts of F-003 to F-006, F-010, F-012, F-043, F-048 are reused; P3 reuse is named in the plan's Constitution Check | Tech lead | G3 |
| A-02 | Assumption | Building blocks are proved over tables the store already holds; no record-type screen | Product owner | G2 |
| A-03 | Assumption | "Restricted" means above General for the badge | Product owner | G2 |
| A-04 | Assumption | Masked-field words | Product owner | G2 |
| A-05 | Source | Sandbox runs by a person | Tech lead | G5 |
| A-06 | Source | Load and year-3 speed by F-036 | Product owner | G2 |
| Q1 to Q5 | Decided at G2 (2026-12-04) | Q1, Q3, Q4, Q5 defaults confirmed; Q2 option (a). See Clarifications | Product owner (also security lead, WVR-001) | Done |
| P-01 | Proposal accepted at G2 (slot only) | "Why can I see this?" slot in the action bar (FR-043). Content, from F-006's access receipts, by a later feature; F-006 gives receipts only for entries its log holds | Product owner | Done (slot); content at next replanning |
| P-02 | Proposal accepted at G2 (hook only) | Command palette hook: "Go to record" and allowed record actions (FR-044). Quick capture by F-034 or later | Product owner | Done (hook); capture at next replanning |
| P-03 | Proposal (roadmap X10, not in the brief) | Record trust badge. Not built | Product owner | Next replanning |
| OI-01 | Open item | If the building blocks need a component or table package (the radar lists one at `trial`), it is a new dependency needing an ADR and a G3 change request. None is named here | Tech lead | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Record, Record table, Building block, Door, Record door, Merged feature, Started system | Proposed (glossary); defined in this spec from FS v1.5 §5.2, §9 and constitution 1.4.0 P10. The glossary owner decides whether to add them |
| Stakeholder, Interaction | Placeholder entries in the glossary; used here only as examples of record tables |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-013 brief, 2026-12-04 | Not a file |
| `features.yml` (F-013 entry) | Draft backlog | `bdeea98ac07e` |
| `AGENTS.md` | A2 2.7.0 | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/approvals/project/G1.yaml` | 2026-12-04 | `59c5c07c40c1` |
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
| `governance/standards/backend-service-standard.md` | 2.7.0 | `b96caee32b67` |
| `governance/standards/api-contract-standard.md` | 2.4.0 | `48086e869ec3` |
| `docs/roadmap.md` (W2 handoff, differentiators) | 2026-12-04 | `01e05818b523` |
| `specs/005-record-store-connector-and/contracts/record-store-port.md` (observed only) | F-005 merged | `b383c085d87e` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` (observed only) | F-006 merged | `f9d8412f72ae` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

F-005 spec, connector specification and plan, F-006 spec and ring-fencing assessment, F-010 spec and F-012 spec were read for the hand-offs they name to F-013; their decisions are cited by id in the requirements.

## Other flags for plan

- **Component or table package** (OI-01): ADR and G3 change request if taken.
- **Write door used for proving** (Q2, decided at G2 as option a): no merged write door is used; the plan says how the form's saves reach the records mock at the backend-for-frontend level and records the P10 gap carried to F-014.
- **Start command parts**: the plan lists every merged mock, door and job the command must serve, and the door inventory's source of truth.

## Gate status

G2: not approved (filled only by the approval record)
