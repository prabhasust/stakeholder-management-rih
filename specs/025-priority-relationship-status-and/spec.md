# Feature Specification: Priority, relationship status and heat map

**Feature Branch**: `sdd/F-025`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Feature F-025 - Priority, relationship status and heat map. Create the feature with --number 25 --short-name priority-relationship-status-and. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.10. Test data for every requirement comes from the synthetic data pack. Where the pack lacks what a requirement needs, extend the pack generator and the answer key in this feature; never write test data by hand. Out of scope: nothing stated"

## Clarifications

### Session 2026-12-09 (specify, no person available)

Five questions were raised (`clarifications-pending.md`). Each has a recommended default, applied below under `prompts/clarify-headless.md` step 3. Each default is the most restrictive option, the cheapest to reverse and the closest to the approved baseline. A person confirms or changes each one at the spec gate (G2).

- Q1: Who may record an assessment? → **Default A** (assumed - pending review): a current primary or secondary relationship owner of the stakeholder (F-014) who may open the stakeholder and whose roles hold the column profile. Nobody else, including an S&E lead who is not an owner. Applied in FR-001, Story 1 sc. 1, 6 and 7, Actors and access.
- Q2: Who sees assessment values, and the priority list, map and heat map built from them? → **Default A** (assumed - pending review): only users whose roles hold the column profile. Every assessment field is classed `opinion` and column-secured (F-005 schema; DC-08). A user without the profile sees a stakeholder's relationship status as "Hidden" and is told plainly that the priority list, map and heat map need access to relationship assessments. They get no count, no order and no placement that could reveal a hidden value. Their "needs attention" list uses only the no-interaction rule. Applied in FR-007, FR-008, FR-015, FR-018, Story 6, SC-006.
- Q3: Is the priority score shown as a number? → **Default A** (assumed - pending review): no. The hub works the score out and uses it only to order the priority list. The list shows each stakeholder's position ("1", "2", …), never the score, and no screen shows a score, grade or tier for a person or organisation. The default holds until the privacy and automated-decision assessment (D12) and the compliance owner decide otherwise. Applied in FR-009, FR-011, FR-020, SC-002.
- Q4: Which map does this feature build: the FS-PRI-03 scatter or the design reference's rings? → **Default A** (assumed - pending review): the scatter of FS-PRI-03 and FS 9.4 S13 (power against interest, sized by urgency). The rings of design reference §1.6 and §5 decision 3 ("priority tier") are not built, because no approved source defines a priority tier. The other parts of §1.6 are built: a status marker with an icon and a word, a sortable table with the same content, and selection opening the stakeholder. Applied in FR-012, Story 3, Scope coverage.
- Q5: How is the priority score worked out from "the four scores using configurable weights"? → **Default A** (assumed - pending review): a weighted average of power, proximity, interest and urgency from the stakeholder's latest assessment. Each weight is a whole number from 0 to 10, at least one weight is above 0, and the result runs from 1 to 5. The weights are a setting, equal (1, 1, 1, 1) until the client supplies its own (P-01). The score is worked out with the weights in force when the list is shown, so a change of weights changes the order at once. Applied in FR-009, FR-010, Story 3 sc. 2 and 3.

## User Scenarios & Testing

Terms used in this spec:

- A **stakeholder** is a person or an organisation held in the register (F-014 Terms; FS 5.2 "Relationship Assignment: Stakeholder (person or organisation)").
- An **assessment** is one row of FS 5.2 `srih_assessment`. It holds the stakeholder; status rating; sentiment; power, proximity, interest and urgency (each 1 to 5); priority score (calculated); comment; assessed by; and assessed on.
- The status rating's scale is Strong, Steady, Cooling, At risk. The sentiment scale is Positive, Neutral, Negative (FS 5.4).
- A stakeholder's **latest assessment** is the one with the latest "assessed on".
- A stakeholder's **relationship status** is the status rating of its latest assessment. Screens call it "Relationship status", never "rating" (FR-020).
- The **four scores** are power, proximity, interest and urgency (FS-PRI-02).
- A **relationship owner** of a stakeholder is its current primary or secondary owner (F-014 FR-012; FS 5.2 assignment types "Primary owner, Secondary"). A steward is not a relationship owner.
- The **column profile** is the F-006 profile that lets a user receive hidden fields (F-006 FR-010).
- A record a user **may open** is one the access model (F-006) returns to that user.
- **Hub user** and **seeded user** are as defined in the F-004 spec.

(src: FS 5.2, FS 5.4, FS-PRI-01, FS-PRI-02 @ Functional Specification v1.5; F-014 spec; F-006 FR-010)

### User Story 1 - Record an assessment of a stakeholder (Priority: P1)

A relationship owner records how the relationship stands: its status, the stakeholder's sentiment, their power, proximity, interest and urgency, and a comment. Each save adds a new assessment and keeps the earlier ones, so the history shows how the relationship has moved.

**Source**: FS-PRI-01, FS 5.2 (`srih_assessment`), FS 5.4, BRU-14 @ Functional Specification v1.5; BR-04 (FS 12) @ Functional Specification v1.5.

**Why this priority**: Every other story reads assessments. Without them there is no status, no priority list, no map and no heat map. **Source**: FS 6.10 @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user of the answer key. Save the answer key's assessment inputs, then compare each outcome (saved, or refused with the field or reason) and each stakeholder's assessment history with the answer key.

**Acceptance Scenarios**:

1. **Given** a relationship owner of a stakeholder who holds the column profile, **When** they save an assessment with relationship status, sentiment, power, proximity, interest, urgency and a comment, **Then** a new assessment is saved for that stakeholder with them as "assessed by" and the time of saving as "assessed on", and every earlier assessment of that stakeholder is kept unchanged. **Source**: FS-PRI-01 and its acceptance @ Functional Specification v1.5; Q1 (assumed - pending review).
2. **Given** the assessment form, **When** it opens, **Then** it shows the reminder that assessments and sentiment about individuals must be professional and factual. **Source**: BRU-14 @ Functional Specification v1.5.
3. **Given** a power, proximity, interest or urgency outside 1 to 5, a relationship status or sentiment that is not on its scale, an empty required field, or a comment longer than 4,000 characters, **When** the owner saves, **Then** the hub refuses with a message naming the field, and saves nothing. **Source**: FS 5.2 ("each 1–5"), FS 5.4 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; `assessment.schema.json` (comment at most 4,000 characters).
4. **Given** a saved assessment, **When** any user tries to change or delete it, **Then** the hub refuses with a plain-English message saying that a new assessment records a change. **Source**: FS-PRI-01 acceptance ("earlier rows are kept") @ Functional Specification v1.5; **Proposal**.
5. **Given** a save the hub receives twice (a retry), **When** both arrive, **Then** exactly one assessment exists. **Given** two owners who each save an assessment of the same stakeholder at the same moment, **Then** both are kept, and the one with the later "assessed on" is the latest. **Source**: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; FS-PRI-01 @ Functional Specification v1.5; **Proposal** for the second case.
6. **Given** a user who is not a relationship owner of the stakeholder (for example an S&E lead who is not an owner, the stakeholder's steward, or an executive), **When** they try to save an assessment, **Then** the hub refuses with a plain-English message saying who can record one, and nothing is saved. **Source**: FS-PRI-01 ("Relationship owners") @ Functional Specification v1.5; Q1 (assumed - pending review).
7. **Given** a relationship owner whose roles do not hold the column profile, **When** they try to save an assessment, **Then** the hub refuses with the same message as scenario 6, and nothing is saved. **Source**: FS-ACC-05 @ Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; Q1 (assumed - pending review).
8. **Given** the records mock set to down, slow (10-second delay), throttled (HTTP 429) or bad data, **When** the owner saves an assessment, **Then** they are told in plain English that the hub is busy or the save did not complete, and what to do next, and nothing they entered is lost. **Source**: NFR-UX-10 @ Non-Functional Specification v1.5; IT-121, SIM-MCK-05 @ Integration Simulation Specification v1.5.

---

### User Story 2 - See a stakeholder's relationship status and how it has moved (Priority: P1)

A user opens a person or an organisation and sees the relationship status in the header, the latest assessment, the full assessment history and a simple trend line of status over time. On the stakeholder list, the status chip and filter now show relationship status.

**Source**: FS-PRI-06, FS-REG-09 ("latest assessment"), FS 9.4 S3, S4, S5 ("Assessment history") @ Functional Specification v1.5; design reference §5 (organisation header facts); `design/design-system.md` §12.1 (relationship status pill); F-014 A-03 and F-050 A-02 (status until F-025).

**Why this priority**: The person page and the stakeholder list are where users look most often. The interim status that F-014 and F-050 show is replaced here. A cooling relationship must be seen before it goes wrong. **Source**: BR-05, BR-24 (FS 12) @ Functional Specification v1.5; SYN 6.3 beat C4 @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Sign in as each seeded user, with and without the column profile. Open the answer key's stakeholders and compare the header pill, the latest assessment, the history, the trend points and the stakeholder list's chips and status filter with the answer key.

**Acceptance Scenarios**:

1. **Given** a user with the column profile and a stakeholder with assessments, **When** they open its page, **Then** the header shows the relationship status as a pill with an icon and the words "Owner-assessed: <status>" (for example "Owner-assessed: Cooling"). **Source**: `design/design-system.md` §12.1; FS 9.4 S4, FS 9.5 (status chip) @ Functional Specification v1.5.
2. **Given** the same page, **When** the "Latest assessment" section is shown, **Then** it shows the latest assessment's relationship status, sentiment, power, proximity, interest, urgency, comment, who assessed and the date. **Given** a stakeholder with no assessment, **Then** the section says plainly that it has not been assessed yet, and a relationship owner who may record one sees the action to record one. **Source**: FS-REG-09 ("latest assessment") @ Functional Specification v1.5; FS 9.5 (empty state).
3. **Given** the same page, **When** the "Assessment history" section is shown, **Then** it lists every assessment of the stakeholder, newest first, each with its date, who assessed it and its values. **Source**: FS 9.4 S4 ("Assessment history"), FS-PRI-01 @ Functional Specification v1.5.
4. **Given** a stakeholder with two or more assessments, **When** the trend is shown, **Then** a simple line shows the relationship status of each assessment against its date, on a scale of Strong, Steady, Cooling and At risk, with each point's status in words. The same points are offered as a table. **Given** a stakeholder with one assessment, **Then** the trend shows that single point and says more assessments are needed to show a trend. **Source**: FS-PRI-06 and its acceptance ("A simple trend line per stakeholder") @ Functional Specification v1.5; NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5; **Proposal** for the single-point case.
5. **Given** the pack's cooling relationship, **When** a user with the column profile opens it, **Then** its trend shows the move from Strong through Steady to Cooling, with the change around 7 months before T. **Source**: SYN 12.2 (FS-PRI row: "one cooling relationship with a visible trend"), SYN 6.3 beat C4 @ Synthetic Data Specification v1.3.
6. **Given** a user with the column profile, **When** they open the stakeholder list, **Then** each card and row shows the stakeholder's relationship status chip with an icon and a word ("Not assessed" where there is none). The status filter offers Strong, Steady, Cooling, At risk and Not assessed, and lists only matching stakeholders the user may open. **Source**: FS 9.4 S3 ("filters … status", "status chip") @ Functional Specification v1.5; F-014 A-03.
7. **Given** an organisation the user may open, **When** its page header is shown, **Then** the header facts include its relationship status, as design reference §5 sets for an organisation. **Source**: design reference §5 (header facts: Organisation); **Proposal**: the "Priority" fact of that row is not shown, because no number or tier is shown (Q3).

---

### User Story 3 - See who matters most: the priority list and the map (Priority: P1)

An S&E lead or a relationship owner opens the priority map. They see the stakeholders they may open ranked by priority, and a map of power against interest in which each point is sized by urgency. Selecting a point opens the stakeholder.

**Source**: FS-PRI-02, FS-PRI-03, FS 9.4 S13, FS 9.3 (navigation "Priority map" under Relationships) @ Functional Specification v1.5; design reference §1.6.

**Why this priority**: Knowing where to spend time is the reason for scoring. The ranked list and the map are what the requirement asks for. **Source**: BR-05 (FS 12) @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user with the column profile. Open the list and the map, apply the answer key's filters, and compare the order, the points, their sizes and the result of selecting each point with the answer key. Then change the weights as the hub administrator and compare the new order.

**Acceptance Scenarios**:

1. **Given** a user with the column profile, **When** they open the priority list, **Then** it lists every assessed stakeholder they may open, highest priority score first. Each row shows its position, name, type (person or organisation), organisation, relationship status (icon and word), primary owner and the date of the latest assessment, and never the score. **Source**: FS-PRI-03 ("priority list") @ Functional Specification v1.5; Q3 (assumed - pending review).
2. **Given** the default weights (1, 1, 1, 1), **When** the list is shown, **Then** each stakeholder's place follows the average of the four scores of its latest assessment, with ties in name order. **Source**: FS-PRI-02 @ Functional Specification v1.5; Q5 (assumed - pending review); **Proposal** for the tie rule.
3. **Given** the hub administrator changes the weights in settings, **When** any user next opens the list, **Then** the order follows the new weights, with no code release. **When** any other user tries to change the weights, or a change would make every weight 0 or use a value outside 0 to 10, **Then** the hub refuses and keeps the earlier weights. **Source**: FS-PRI-02 acceptance ("Changing weights in settings changes the ranked list"), FS-ADM-01 @ Functional Specification v1.5; Q5 (assumed - pending review).
4. **Given** the map, **When** it is shown, **Then** each assessed stakeholder the user may open is a point placed by power (up, 1 to 5) and interest (across, 1 to 5) from its latest assessment. The point's size steps with urgency (1 to 5), explained in a legend in words. Each point carries a marker with its relationship status as an icon and a word. **Source**: FS-PRI-03, FS 9.4 S13 @ Functional Specification v1.5; design reference §1.6; NFR-UX-04 @ Non-Functional Specification v1.5; Q4 (assumed - pending review).
5. **Given** a point on the map, **When** the user selects it with a pointer or the keyboard, **Then** the stakeholder's page opens. **Given** two or more stakeholders at the same power and interest, **Then** they share one point that states how many it holds, and selecting it lists them. **Source**: FS-PRI-03 acceptance ("Selecting a point opens the stakeholder") @ Functional Specification v1.5; **Proposal** for shared points.
6. **Given** the map, **When** a keyboard or screen-reader user uses it, **Then** every point can be reached by keyboard with visible focus, and the same content is offered as a sortable table (name, power, interest, urgency, relationship status). **Source**: design reference §1.6 ("the same information is available as a sortable table"); NFR-UX-05 @ Non-Functional Specification v1.5.
7. **Given** the list and the map, **When** the user filters by owner, role, organisation or relationship status, **Then** both show only matching stakeholders they may open, and the count in each heading is the number listed. **Source**: FS 9.4 S3 (filters), FS-DM-05 @ Functional Specification v1.5; **Proposal** for the filter set.
8. **Given** the Local pack in simulated mode, **When** the pipeline test loads the priority list, the map and the heat map, **Then** at least 95% of page loads complete within 3 seconds. **Source**: NFR-PERF-02 @ Non-Functional Specification v1.5; NFR-001 (**Proposal** for the measurement).
9. **Given** a saved assessment, or a change of the weights or the attention thresholds, **When** the change history is read by a compliance reviewer, **Then** it holds the change with who and when. **Source**: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5; FR-021.
10. **Given** each F-025 screen (FR-024), **When** it is shown, **Then** it follows theme version 3, built from the shared components and tokens with no colour, size or spacing literal, and "Priority map" sits under Relationships in the navigation. The G5 pack holds a light screenshot of each screen, and dark and contrast screenshots of the map and the heat map. **Source**: FR-024; FS 9.3 @ Functional Specification v1.5; `design/design-system.md` §0.
11. **Given** every screen this feature adds, **When** it is checked by an automated accessibility test, by a keyboard walk-through, and at each width of FS 9.7 (1200 px and over; 768 to 1199 px; under 768 px), **Then** these hold:
    - no WCAG 2.1 AA failure is found;
    - text contrast is at least 4.5:1 (3:1 for large text and interface parts), on coloured heat-map cells and map markers too;
    - every function works by keyboard with visible focus;
    - under 768 px, forms are in one column, and the map and heat map are offered as their tables.

    **Source**: NFR-002; NFR-UX-01, 03, 05, 06 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5.

---

### User Story 4 - See relationships across organisations: the heat map (Priority: P2)

A user sees a grid of organisations by relationship status. Each cell counts the people of that organisation whose relationship status falls in that column, so it is clear where relationships are strong and where they are cooling.

**Source**: FS-PRI-04, FS 9.4 S13 ("heat map grid by organisation and status") @ Functional Specification v1.5.

**Why this priority**: The heat map summarises what the list and the map show one stakeholder at a time. It depends on Story 1's data. **Source**: BR-05 (FS 12) @ Functional Specification v1.5.

**Independent Test**: **Proposal** — Sign in as each seeded user with the column profile. Open the heat map, apply the answer key's role and owner filters, and compare every cell count, cell colour and the list behind each cell with the answer key.

**Acceptance Scenarios**:

1. **Given** a user with the column profile, **When** they open the heat map, **Then** it shows one row for each organisation they may open that has at least one person they may open, and the columns Strong, Steady, Cooling, At risk and Not assessed. Each cell states in words the number of that organisation's people, among those the user may open, whose relationship status is that column's ("1 person", "3 people", "No people"). **Source**: FS-PRI-04, FS 9.4 S13 @ Functional Specification v1.5; **Proposal** for the "Not assessed" column and for counting each person in their own organisation only.
2. **Given** the heat map, **When** a cell holds one or more people, **Then** its colour is the meaning colour of its column's status (Strong, Steady, Cooling, At risk). A cell with none, and every "Not assessed" cell, is in the neutral card colour. The count and status are always in words too. **Source**: FS-PRI-04 acceptance ("Colour follows the rating scale"), FS 9.2 ("Colour is never the only signal") @ Functional Specification v1.5; NFR-UX-03, NFR-UX-04 @ Non-Functional Specification v1.5; **Proposal** for the colour rule.
3. **Given** the heat map, **When** the user filters by role, **Then** only people who held that role on at least one link the user may open are counted. **When** they filter by owner, **Then** only people of whom that user is a relationship owner are counted. **Source**: FS-PRI-04 acceptance ("filter by role and owner"), FS-DM-05, FS-REG-04 @ Functional Specification v1.5.
4. **Given** a cell, **When** the user chooses it, **Then** the people it counts are listed, and each opens its page. Every cell, an empty one too, can be reached by keyboard. The grid is also offered as a table. **Source**: FS 9.4 S13 ("Select to open") @ Functional Specification v1.5; NFR-UX-05 @ Non-Functional Specification v1.5.

---

### User Story 5 - Know who needs attention (Priority: P2)

The hub highlights stakeholders who need attention: those whose relationship status is At risk, and those with no interaction for 60 days. The list appears on Home and in the priority map area, and the dashboard reads the same list.

**Source**: FS-PRI-05, FS 5.4 ("Stale relationship threshold: No confirmed interaction in 60 days"), FS 9.4 S1 ("Needs attention") @ Functional Specification v1.5; `design/design-system.md` §10 ("Needs your attention").

**Why this priority**: It turns the assessments and the interaction history into action. It depends on Stories 1 and 2. **Source**: SYN 9.4 ("Stakeholders needing attention: 4") @ Synthetic Data Specification v1.3.

**Independent Test**: **Proposal** — Sign in as each seeded user, with and without the column profile. Open the needs-attention list and Home, and compare the stakeholders listed, the reasons and the order with the answer key under the default thresholds and each test configuration.

**Acceptance Scenarios**:

1. **Given** the default thresholds, **When** a user with the column profile opens the needs-attention list, **Then** it lists every stakeholder they may open whose relationship status is At risk, and every stakeholder they may open whose last confirmed interaction was more than 60 days before today. Each stakeholder shows its reason or reasons in words ("Relationship status At risk", "No interaction for 74 days"). **Source**: FS-PRI-05, FS 5.4 @ Functional Specification v1.5.
2. **Given** a stakeholder whose only interactions in the last 60 days are drafts, **When** the list is worked out, **Then** those drafts do not count. **Given** a stakeholder who has never had a confirmed interaction, **Then** it is not listed for the no-interaction reason. **Source**: FS 5.4 ("No confirmed interaction"), FS-INT-06 @ Functional Specification v1.5; **Proposal** for never-contacted stakeholders (SYN 9.4 counts 3 such cases among 148 never-contacted people, so never-contacted people are not among them).
3. **Given** the hub administrator changes the thresholds (adds Cooling to the statuses, or sets the days to 30), **When** the list is next shown, **Then** it follows the new thresholds, with no code release. **When** any other user tries to change them, or the days would be less than 1, **Then** the hub refuses and keeps the earlier thresholds. **Source**: FS-PRI-05 ("configurable thresholds"), FS-ADM-01 @ Functional Specification v1.5; **Proposal** for the lower limit.
4. **Given** F-051's Home, **When** a user opens Home, **Then** the "Needs your attention" row lists the stakeholders needing attention that the user may open, those they own first, each with its reason and a link to it, and a link to the full list. **Given** a user with none, **Then** the row shows its empty state and no count. **Source**: FS-PRI-05 acceptance ("Highlighted list appears on Home"), FS 9.4 S1 @ Functional Specification v1.5; `design/design-system.md` §10; F-051 FR-041, FR-055.
5. **Given** a user without the column profile, **When** they open the list or Home, **Then** only the no-interaction reason is used. No stakeholder is listed, counted or ordered because of its relationship status. **Source**: FS-ACC-05 @ Functional Specification v1.5; Q2 (assumed - pending review).

---

### User Story 6 - Opinion stays with the people allowed to see it (Priority: P1)

Assessments are opinion about named people. Only users whose roles hold the column profile see them. Every return of an assessment value is logged, and nothing in this feature crosses a ring fence.

**Source**: FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08 @ Functional Specification v1.5; NFR-PRV-04, NFR-RF-01 @ Non-Functional Specification v1.5; DC-08, DC-09 @ Data Classification and Privacy Standard v2.4.0.

**Why this priority**: The feature scores and records opinion about people. If a value leaks once, the feature fails its purpose. **Source**: design reference §2 ("Sentiment about a person is opinion data"); REG-003, REG-004 @ domain overlay 2.4.0.

**Independent Test**: **Proposal** — For each seeded user and each surface of this feature (person and organisation page, stakeholder list, priority list, map, heat map, needs-attention list, Home row), compare what the browser receives with the answer key. Run the canary sweep and the access probe on every route this feature adds, and read the access log.

**Acceptance Scenarios**:

1. **Given** a user without the column profile, **When** they open a stakeholder they may open, **Then** the relationship status shows as "Hidden" with a lock icon. The latest assessment and history sections say the user does not have access to relationship assessments. No assessment value reaches the browser. **Source**: FS-ACC-05 and its acceptance @ Functional Specification v1.5; design reference §1.2 ("shown as masked, never as empty"); IT-34 @ Integration Simulation Specification v1.5; Q2 (assumed - pending review).
2. **Given** a user without the column profile, **When** they open the priority list, the map or the heat map, **Then** each says in plain English that it needs access to relationship assessments, with no count, no stakeholder and no order. The stakeholder list offers no status filter, and its order does not depend on any assessment value. **Source**: FS-ACC-05 @ Functional Specification v1.5; Q2 (assumed - pending review).
3. **Given** a Network user, **When** they open any surface of this feature, or a Retail-facing stakeholder's page by a direct link, **Then** no Retail-facing stakeholder or assessment is listed, counted, placed on the map or the heat map, or opened. The link returns the same message as a record that does not exist. The canary sweep finds no canary from an assessment comment outside its scope. **Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5.
4. **Given** a user not cleared for Ministerial – restricted, **When** they open any surface of this feature, **Then** no assessment of a restricted stakeholder is listed, counted, placed or opened. **Source**: FS-ACC-04 @ Functional Specification v1.5.
5. **Given** a user with the column profile, **When** any request returns assessment values to them, **Then** one access-log entry for the request names the user, the time, the field names and the number of records, and never a value. **Given** a restricted stakeholder's assessment, **Then** the read is logged with user, time and record. **Source**: FS-ACC-08 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-016, FR-017.
6. **Given** any surface of this feature, **When** it is shown, **Then** no feed item, notification or log line carries an assessment value. **Source**: DC-08 @ Data Classification and Privacy Standard v2.4.0; FS-SOC-05 @ Functional Specification v1.5.

---

### User Story 7 - Every case can be tested from the synthetic data pack (Priority: P1)

Every scenario above runs on data the pack generator produces, with a known right answer. The same data seeds the records mock.

**Source**: F-025 brief; SYN 12.2 (FS-PRI row), SYN 9.2, SYN 9.4, SYN-KEY-01, SYN-KEY-06, SYN-SEED-01 @ Synthetic Data Specification v1.3; SIM 6.4, SIM-DAT-05, SIM-DAT-10 @ Integration Simulation Specification v1.5.

**Why this priority**: No test data is written by hand. Without the pack cases, no other story can be tested. **Source**: F-025 brief; NFR-SEC-D07 @ Non-Functional Specification v1.5.

**Independent Test**: **Proposal** — Build the pack twice from the same configuration and compare the two builds. Run the pack checks, and confirm every case of FR-025 has an answer-key entry.

**Acceptance Scenarios**:

1. **Given** the extended generator, **When** the pack is built, **Then** it holds every case listed in FR-025, each with an answer-key entry written before the item. The records seed holds exactly 600 assessments, dated within the 24 months before T. **Source**: SYN 12.2, SYN 9.2 ("Assessments: 600"), SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3; SIM 6.4 ("600 across 24 months"), SIM-DAT-05 @ Integration Simulation Specification v1.5.
2. **Given** two builds from the same configuration, **When** they are compared, **Then** they are identical, and the records seed matches the pack's items and counts. **Source**: SYN-PRN-07, SYN-CHK-15, SYN-CHK-16 @ Synthetic Data Specification v1.3.
3. **Given** the extended pack, **When** the automated checks run, **Then** every person is invented, every email uses the two simulation domains, no barred identifier appears, every item is marked as simulated data, the Local pack counts still reconcile within 5%, and every assessment comment is professional language about an invented person. Any content the coding agent wrote is in the writing audit, screened, with each generation logged. **Source**: SYN-SAF-01, SYN-SAF-06, SYN-SAF-08, SYN-SAF-09, SYN-SAF-10, SYN-CHK-02, SYN-CHK-08, SYN-CHK-11 @ Synthetic Data Specification v1.3.
4. **Given** the records mock seeded from the extended pack, **When** the contract tests and the five fault tests run in simulated mode through the one start command, **Then** every record-store operation this feature adds passes. The access probe finds no record outside the test user's scope on any route this feature adds. All of this runs with no tenant and no internet. **Source**: SIM-CON-08, SIM-MCK-05, SIM-MCK-16, IT-109 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10.

---

### Edge Cases

- A stakeholder has never been assessed. It shows "Not assessed" (or "Hidden" to a user without the profile). It is not on the priority list or the map, and it is counted in the heat map's "Not assessed" column (FR-011, FR-013).
- A stakeholder's latest assessment is on a person who has since moved organisation. The heat map counts the person in their current organisation (**Proposal**).
- Two assessments of one stakeholder have the same "assessed on". The one saved later is the latest (**Proposal**; FR-006).
- A relationship owner loses ownership. Their earlier assessments stay, with them as "assessed by". They can no longer add one (FR-001).
- A stakeholder is archived. It leaves the list, map, heat map and needs-attention list. Its assessments stay in its history (FS-REG-01; **Proposal**).
- Every weight but one is 0. The order then follows that one score alone. All weights 0 is refused (FR-010).
- The weights or thresholds setting is missing or unreadable. The priority list, map and needs-attention list say plainly that the setting needs the hub administrator, and show nothing ordered or flagged by guesswork (**Proposal**, the fail-closed rule of F-006 Q6).
- A heat-map cell or a map point holds more stakeholders than fit. It shows the first page and links to the list filtered to that cell or point (**Proposal**).
- The records mock is down, slow, throttled, or returns bad data or a duplicate. The user is told plainly, and no entry is lost (FR-022).
- A user holds the column profile in one scope only. The profile applies only to records that user may open (F-006). Nothing here widens it.

## Requirements

### Functional Requirements

**Recording an assessment**

- **FR-001**: A user MUST be able to record an assessment of a stakeholder only when three things hold: they are a current relationship owner (primary or secondary) of that stakeholder, they may open the stakeholder, and their roles hold the column profile (Q1, assumed - pending review). Every other user MUST be refused with a plain-English message saying who can record an assessment, and nothing MUST be saved. An assessment MUST hold relationship status (Strong, Steady, Cooling, At risk), sentiment (Positive, Neutral, Negative), power, proximity, interest and urgency (each a whole number 1 to 5), and a comment. Saving MUST create a new assessment and MUST keep every earlier one unchanged. (src: FS-PRI-01 and its acceptance, FS 5.2 (`srih_assessment`), FS 5.4 @ Functional Specification v1.5; F-014 FR-012; F-006 FR-010)
- **FR-002**: Relationship status, power, proximity, interest and urgency MUST be required; sentiment and comment MAY be empty (**Proposal**: the four scores feed the priority score and the status feeds the heat map; the plan confirms). A value outside its range or scale, an empty required field, or a comment over 4,000 characters MUST be refused with a message naming the field. (src: FS 5.2, FS 5.4 @ Functional Specification v1.5; NFR-DAT-06 @ Non-Functional Specification v1.5; `assessment.schema.json`)
- **FR-003**: An assessment MUST take its scope and sensitivity from its stakeholder. "Assessed by" MUST be the signed-in user and "assessed on" the time of saving. No user MUST be able to set either. (src: FS-ACC-03, FS-ACC-04, FS 5.2 @ Functional Specification v1.5; F-005 data model (Assessment is a child of its stakeholder, CHK005); **Proposal** for "not settable")
- **FR-004**: No role MUST be able to change or delete a saved assessment through the hub. A change of view MUST be recorded as a new assessment (**Proposal**). Correcting records about a named individual on a privacy request (NFR-PRV-05) is not this feature. (src: FS-PRI-01 acceptance ("earlier rows are kept") @ Functional Specification v1.5; BRU-10 @ Functional Specification v1.5)
- **FR-005**: The assessment form MUST show the reminder that assessments and sentiment about individuals must be professional and factual. (src: BRU-14 @ Functional Specification v1.5)
- **FR-006**: A save the hub receives more than once MUST create one assessment. Saves from different owners MUST each be kept. A stakeholder's latest assessment MUST be the one with the latest "assessed on", and of two with the same time, the one saved later (**Proposal**). The stakeholder's relationship status MUST be its latest assessment's status. (src: SIM-MCK-05 ("duplicate") @ Integration Simulation Specification v1.5; FS-PRI-01 @ Functional Specification v1.5)

**Hidden values and logging**

- **FR-007**: Every assessment field other than stakeholder, assessed by and assessed on MUST be returned only to a user whose roles hold the column profile, on every screen, list, map, grid, filter, sort, count and Home row this feature adds. The hidden value MUST never reach the browser. For a user without the profile:
  - relationship status MUST show as "Hidden" with a lock icon;
  - the latest assessment and history sections, the priority list, the map and the heat map MUST say in plain English that they need access to relationship assessments, and MUST show no count, stakeholder or order derived from an assessment;
  - no list MUST be filtered or ordered by an assessment value.

  (Q2, assumed - pending review.) (src: FS-ACC-05 and its acceptance @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-010; design reference §1.2, §2; `assessment.schema.json` (`x-secured` on every opinion field))
- **FR-008**: Every request that returns assessment values MUST write one access-log entry naming the user, the time, the field names and the number of records, and never a value. Every read of a restricted stakeholder's assessment MUST be logged with user, time and record. No assessment value MUST appear in a notification, a feed item or a log. (src: FS-ACC-08, FS-SOC-05 @ Functional Specification v1.5; NFR-PRV-04 @ Non-Functional Specification v1.5; DC-08 @ Data Classification and Privacy Standard v2.4.0; F-006 FR-016, FR-017)

**Priority**

- **FR-009**: The priority score MUST be worked out by the hub as the weighted average of the power, proximity, interest and urgency of the stakeholder's latest assessment: (Σ weight × score) ÷ (Σ weight), a value from 1 to 5. It MUST use the weights in force when the list or map is shown, so that a change of weights changes the order with no new assessment. No user MUST be able to type it. It MUST NOT be shown as a number, grade or tier on any screen (Q3, Q5, assumed - pending review). Whether the stored priority score of F-005 is kept up to date is for the plan (A-03). (src: FS-PRI-02 and its acceptance, FS 5.2 ("priority score (calculated)") @ Functional Specification v1.5; design reference §2; F-051 FR-027)
- **FR-010**: The four weights MUST be a setting, one for each of power, proximity, interest and urgency. Each MUST be a whole number from 0 to 10, at least one MUST be above 0, and they MUST be (1, 1, 1, 1) until the client supplies its own (P-01). Only the hub administrator MUST be able to change them. A change that breaks these rules MUST be refused, and the earlier weights kept. A change MUST apply at once, with no code release. The admin screen is F-034 (Q5, assumed - pending review). (src: FS-PRI-02, FS-ADM-01, FS 5.2 (`srih_setting`) @ Functional Specification v1.5; F-006 FR-006)
- **FR-011**: Users with the column profile MUST be able to open a priority list of every stakeholder they may open that has at least one assessment, highest priority score first, with ties in name order (**Proposal**). Each row MUST show its position, name, type, organisation, relationship status, primary owner and the date of the latest assessment. Users MUST be able to filter by owner, role (FS-DM-05, over links they may open), organisation and relationship status (**Proposal** for the filter set). The heading count MUST be the number listed. (src: FS-PRI-03 ("priority list") @ Functional Specification v1.5; Q3)
- **FR-012**: Users with the column profile MUST be able to open a map with the following properties (Q4, assumed - pending review):
  - Each stakeholder on the priority list is a point placed by power (vertical, 1 to 5) and interest (horizontal, 1 to 5) of its latest assessment.
  - The point is sized in five steps by urgency, with a legend in words.
  - Each point carries a relationship status marker with an icon and a word.
  - Selecting a point MUST open the stakeholder.
  - Stakeholders at the same power and interest MUST share one point that states how many it holds and lists them when selected (**Proposal**).
  - The map MUST apply the list's filters.
  - Every point MUST be reachable by keyboard.
  - The same content MUST be offered as a sortable table.
  - The rings of design reference §1.6 are not built.

  (src: FS-PRI-03 and its acceptance, FS 9.4 S13 @ Functional Specification v1.5; design reference §1.6; NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5)

**Heat map**

- **FR-013**: Users with the column profile MUST be able to open a heat map, as follows:
  - Rows: one for each organisation they may open that has at least one person they may open.
  - Columns: Strong, Steady, Cooling, At risk and Not assessed (**Proposal** for "Not assessed").
  - Each cell MUST state in words the number of people of that organisation, counted only over those the user may open, whose relationship status is that column's. Each person is counted in their own current organisation only (**Proposal**).
  - A cell with one or more people MUST take the meaning colour of its status: Strong `color.status.good`, Steady `color.status.steady`, Cooling `color.status.cooling`, At risk `color.status.risk`. A cell with none, and every "Not assessed" cell, MUST be in the neutral card colour (**Proposal**).
  - The map MUST offer the role filter (FS-DM-05, over links the user may open) and the owner filter (relationship owners).
  - Choosing a cell MUST list the people it counts.
  - Every cell MUST be reachable by keyboard, and the grid MUST also be offered as a table.

  (src: FS-PRI-04 and its acceptance, FS 9.4 S13, FS 9.2 @ Functional Specification v1.5; NFR-UX-03, NFR-UX-04, NFR-UX-05 @ Non-Functional Specification v1.5; F-050 tokens)

**Needs attention**

- **FR-014**: A stakeholder MUST need attention in either of two cases:
  - Its relationship status is one of the statuses set in the attention thresholds (default: At risk).
  - It has had at least one confirmed interaction, and its last confirmed interaction was more than the set number of days before today (default 60). Draft interactions MUST NOT count. An organisation's interactions are those of its people that the user may open (**Proposal**). A stakeholder with no confirmed interaction ever MUST NOT need attention for this reason (**Proposal**).

  Each reason MUST be shown in words. The thresholds MUST be a setting that only the hub administrator may change. The days MUST be a whole number of at least 1 (**Proposal**). A change MUST apply at once, with no code release, and a refused change MUST keep the earlier setting. The admin screen is F-034. (src: FS-PRI-05, FS 5.4 ("Stale relationship threshold: No confirmed interaction in 60 days"), FS-INT-06, FS-ADM-01 @ Functional Specification v1.5; SYN 9.4 @ Synthetic Data Specification v1.3)
- **FR-015**: Users MUST be able to open a needs-attention list of the stakeholders they may open who need attention, with stakeholders they own listed first (**Proposal**), each with its reasons and a link. For a user without the column profile, only the no-interaction reason MUST be used, and no stakeholder MUST be listed, counted or ordered because of its relationship status (Q2). (src: FS-PRI-05 @ Functional Specification v1.5; FS-ACC-05 @ Functional Specification v1.5)
- **FR-016**: F-025 MUST register the "Needs your attention" row of F-051's Home through the framework. The row MUST show the user's needs-attention list (FR-015), with stakeholders they own first, and a link to the full list. A user with none MUST see the row's empty state and no count. The dashboard's relationship status area reads the same data and is built by F-027. (src: FS-PRI-05 acceptance ("Highlighted list appears on Home and the dashboard"), FS 9.4 S1, FS-RPT-01 @ Functional Specification v1.5; `design/design-system.md` §10; F-051 FR-041, FR-055)

**Stakeholder pages and the list**

- **FR-017**: Each person and organisation page MUST show the following:
  - In the header, the relationship status as a pill reading "Owner-assessed: <status>", with an icon. An organisation's header facts include it, as design reference §5 sets.
  - A "Latest assessment" section with every field of the latest assessment, who assessed it and when.
  - An "Assessment history" section listing every assessment, newest first.
  - A trend line of relationship status against date, from the assessment history, on the scale Strong, Steady, Cooling, At risk, with each point's status in words and the same points as a table.

  A stakeholder with no assessment MUST show "Not assessed" and an empty state that offers the record action to a user who may record one (FR-001). The AI health score is Release 2 and MUST NOT be built. (src: FS-PRI-06 and its acceptance, FS-REG-09 ("latest assessment"), FS 9.4 S4, S5 @ Functional Specification v1.5; design reference §5; `design/design-system.md` §12.1; FS-R2-09 @ Functional Specification v1.5)
- **FR-018**: For users with the column profile, the stakeholder list's status chip and status filter MUST show relationship status (Strong, Steady, Cooling, At risk, Not assessed) in place of the record's own status that F-014 shows until now (F-014 A-03). For users without it, the chip MUST show "Hidden" and the status filter MUST NOT be offered (Q2). (src: FS 9.4 S3 @ Functional Specification v1.5; F-014 FR-001, A-03; F-050 A-02)

**Access, wording and history**

- **FR-019**: Every list, map point, heat-map cell, count, filter value, Home row and page this feature adds MUST be worked out only over records the user may open. It MUST NOT return, name, count, place or link to any other record, by any route, a direct link included. A link to a stakeholder the user may not open MUST be refused with the same message as one that does not exist. Every surface this feature adds MUST be added to the ring-fencing test pack and the app canary sweep. (src: BI-17 @ Business intent 1.0; FS section 4, FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; NFR-RF-01 @ Non-Functional Specification v1.5; IT-30 @ Integration Simulation Specification v1.5; F-006 FR-027, FR-029)
- **FR-020**: Wording and display rules:
  - Relationship status, sentiment and the "Hidden" mask MUST each be shown with an icon and a word, never by colour or emoji alone.
  - Dates MUST read like "27 Nov 2026" in Canberra time.
  - The word "scope" MUST NOT be shown.
  - Screens MUST call the status "Relationship status" and MUST NOT use the word "rating", or show a score, grade or tier, beside a person, an organisation or a relationship (F-023 FR-022; F-051 FR-027).
  - Power, proximity, interest and urgency MAY be shown as their 1-to-5 values only:
    - in the assessment form;
    - in the latest assessment and history sections;
    - on the map's axes and point sizes;
    - in the map's table.

  (Q3, assumed - pending review.) (src: FS 9.5, FS 9.6 @ Functional Specification v1.5; NFR-UX-04 @ Non-Functional Specification v1.5; design reference §2)
- **FR-021**: Every saved assessment, and every change of the weights or the attention thresholds, MUST be in the change history with who and when, kept for at least seven years (retention itself: F-006, F-008). (src: FS-ACC-08 @ Functional Specification v1.5; NFR-DAT-01 @ Non-Functional Specification v1.5)

**Messages, mocks and tests**

- **FR-022**: Every message this feature shows MUST say, in plain English, what happened and what to do next. When the record store is busy or unavailable, the user MUST be told so, and nothing they entered MUST be lost. (src: NFR-UX-09, NFR-UX-10 @ Non-Functional Specification v1.5; IT-121 @ Integration Simulation Specification v1.5)
- **FR-023**: Every record-store operation this feature adds MUST meet these conditions:
  - The records mock offers it, with its copy of the access rules and the column profile.
  - It has contract tests.
  - It has a test for each of the five fault modes: down; slow (10-second delay); throttled (HTTP 429); bad data; duplicate.
  - It gives the same contract-test result in simulated and sandbox mode.

  Every screen and route this feature adds MUST be served by the project's one start command in simulated mode and reached by at least one test through it. Every route that returns records MUST also be run by the access probe. (src: SIM-MCK-05, SIM-MCK-15, SIM-MCK-16, SIM-CON-08, IT-109, IT-115 @ Integration Simulation Specification v1.5; constitution 1.6.0 P10)

**Theme**

- **FR-024**: Every F-025 screen MUST follow the hub theme of `design/design-system.md` section 0 (theme version 3, applied by F-052). These screens are the priority list, the map, the heat map, the needs-attention list, the assessment form, and the status, latest assessment, history and trend parts of the person and organisation pages. Each MUST be built from the F-050 and F-051 shared components and tokens, with no colour, size or spacing literal. Status colours MUST come from the status tokens (FR-013). Any other chart colour MUST come from the chart palettes of F-050 FR-010. "Priority map" MUST sit under Relationships in the navigation. The G5 pack MUST show a light screenshot of each F-025 screen, plus dark and contrast screenshots of the map and the heat map. (src: FS 9.3 @ Functional Specification v1.5; NFR-UX-03, NFR-UX-07 @ Non-Functional Specification v1.5; `design/design-system.md` §0, §10, §12.1; F-050 FR-010)

**Synthetic data pack and answer key**

- **FR-025**: The pack generator MUST be extended so that the Local pack holds at least the cases below. They MUST be generated by script, never by hand.
  1. **Volume**: the records seed holds exactly 600 assessments, the 6 existing placeholder assessments included (594 new). They are dated within the 24 months before T. They cover both scopes, all three sensitivity levels (taken from their stakeholders), people and organisations, all four relationship statuses, all three sentiment values and an empty sentiment, and every value 1 to 5 of each of the four scores.
  2. **`ASM-COOLING`**: one cooling relationship. A stakeholder with at least five assessments across the 24 months moves Strong, then Steady, then Cooling, with the change to Cooling about 7 months before T (storyline C, beat C4).
  3. **Needs attention at T**, under the default thresholds:
     - at least one stakeholder whose relationship status is At risk;
     - at least three whose last confirmed interaction was more than 60 days before T and who had at least one before;
     - one whose last confirmed interaction was exactly 60 days before T, and one at 61 days (the boundary; **Proposal**);
     - one whose only interaction within 60 days is a draft;
     - one never-contacted stakeholder that has an assessment.
  4. **Priority order**:
     - two stakeholders with the same priority score under the default weights (the tie rule);
     - two stakeholders at the same power and interest (a shared map point);
     - a test weights configuration that reverses the order of at least two named stakeholders;
     - refused configurations: all weights 0, a weight of 11 and a weight of −1.
  5. **Threshold configurations**: Cooling added to the statuses; days set to 30; a refused configuration of 0 days.
  6. **Ownership**, for the seeded users who test FR-001:
     - a stakeholder where the test user is primary owner, and one where they are secondary owner;
     - one where they are steward only (refused), and one where they are not an owner (refused);
     - an owner whose roles do not hold the column profile (refused);
     - an owner who later lost ownership, with an assessment by them kept in the history.
  7. **Access**:
     - assessments of a Ministerial – restricted stakeholder;
     - assessments of Retail-facing stakeholders, one carrying a canary phrase in its comment (`ASM-CANARY`; the F-005 assessment canary may be reused);
     - an organisation whose people are all hidden from the test user;
     - people with two or more roles on links, for the role filter;
     - seeded users with and without the column profile, in each scope.
  8. **Heat map**: an organisation with people in every column, Not assessed included; an organisation with people in one column only.
  9. **Validation inputs**:
     - 0 and 6 for each score;
     - a status and a sentiment that are not on their scales;
     - an empty required field;
     - a comment of 4,001 characters;
     - a save sent twice (a retry);
     - two owners saving at the same moment.

  The 6 placeholder assessments, and every item that earlier features' tests rely on, MUST NOT be changed or removed. (src: F-025 brief; SYN 12.2 (FS-PRI row: "600 assessments; one cooling relationship with a visible trend"), SYN 9.2, SYN 9.4 ("Stakeholders needing attention: 4 (one At risk, three with no contact in 60 days)"), SYN 6.3 beat C4, SYN 9.6 (canaries), SYN-SAF-08 @ Synthetic Data Specification v1.3; SIM 6.4 ("Assessments: 600 across 24 months"), SIM-DAT-05, SIM-DAT-06, SIM-DAT-08 @ Integration Simulation Specification v1.5)
- **FR-026**: For each case of FR-025, and for each seeded user who tests it, the answer key MUST record the following before the item is generated:
  - each stakeholder's latest assessment and relationship status;
  - the priority list order and map points (position and size), under the default weights and each test configuration;
  - every heat-map cell count and colour, for the role and owner filters used;
  - the needs-attention list with reasons, under the default thresholds and each test configuration;
  - the trend points of `ASM-COOLING`;
  - what a user with and without the column profile receives on each surface;
  - the outcome of each save attempt (saved, or refused with which field or reason);
  - the backend each item is seeded into (SYS-006), and the expected result of each connector test that uses it.

  The answer key MUST NOT be loaded into the hub or a mock. (src: SYN-KEY-01, SYN-KEY-04, SYN-KEY-06 @ Synthetic Data Specification v1.3)
- **FR-027**: The records seed built from the extended pack MUST meet these conditions:
  - It carries each item's scope, sensitivity, responsible person and who may see it.
  - It records the pack version.
  - It keeps dates as offsets from T.
  - It matches the pack's items and counts.

  Two builds from the same pack and configuration MUST be identical. The Local pack counts of SYN 9.1 (10 organisations, 40 people, 150 interactions) MUST still reconcile within 5%. (src: SYN-SEED-01 to SYN-SEED-04, SYN-CHK-08, SYN-CHK-15, SYN-CHK-16, SYN-PRN-07, SYN-TIM-01, SYN 9.1 @ Synthetic Data Specification v1.3)
- **FR-028**: Every person assessed in the new pack items MUST already be in the cast. Emails MUST use only the two simulation domains. No government, financial or health identifier MUST appear. Every item MUST be marked as simulated data. Every assessment comment MUST be professional, factual and about an invented person only. Any comment the coding agent writes into the generator's configuration MUST meet three conditions: it is written under WVR-002, it is recorded in the writing audit, and it is screened as decision 5 sets. A record that fails a check MUST be fixed by changing the generator or its configuration and regenerating, and each generation MUST be logged. (src: SYN-SAF-01, SYN-SAF-06, SYN-SAF-08, SYN-SAF-09, SYN-SAF-10, SYN-GEN-03, SYN-GEN-06 @ Synthetic Data Specification v1.3; BRU-14 @ Functional Specification v1.5; SIM-DAT-01 to SIM-DAT-03 @ Integration Simulation Specification v1.5; baseline manifest decisions 4 and 5; WVR-002)

### Non-Functional Requirements

- **NFR-001**: The priority list, map, heat map and needs-attention pages, and the stakeholder pages with their assessment sections, MUST load within 3 seconds for 95% of requests. **Proposal** (a measurement method; the baseline names "Load test and production monitoring"): in this feature they are measured by an automated test in the pipeline, in simulated mode, with the Local pack. The load test at 200 concurrent users, and at the load data set (9,000 assessments, SIM 6.4), is F-036. (src: NFR-PERF-01, NFR-PERF-02 @ Non-Functional Specification v1.5; SIM 6.4 @ Integration Simulation Specification v1.5)
- **NFR-002**: Every screen this feature adds MUST meet the following:
  - WCAG 2.1 level AA;
  - text contrast of 4.5:1 or better (3:1 for large text and interface parts), including on coloured heat-map cells and map markers;
  - working by keyboard, with a visible focus indicator;
  - colour never the only signal;
  - the responsive rules of FS 9.7: desktop 1200 px and over, the full shell; tablet 768 to 1199 px, navigation collapses to icons; phone under 768 px, a bottom bar and forms in one column. On a phone the map and the heat map are offered as their tables (**Proposal**);
  - plain English at about a Year 8 reading level.

  (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09 @ Non-Functional Specification v1.5; FS 9.7 @ Functional Specification v1.5)
- **NFR-003**: All test data MUST be synthetic, and the simulated suite MUST pass with no tenant and no internet. Mock results MUST NOT be treated as proof that the real record store enforces column security or the ring fence. (src: NFR-SEC-D07, NFR-INT-09, NFR-INT-10, NFR-INT-11 @ Non-Functional Specification v1.5; IT-34 (sandbox evidence) @ Integration Simulation Specification v1.5)

### Key Entities

- **Assessment**: stakeholder, relationship status (status rating), sentiment, power, proximity, interest, urgency, priority score (calculated), comment, assessed by, assessed on. It takes its scope and sensitivity from its stakeholder. The table already exists (F-005, `srih_assessment`). **Source**: FS 5.2, FS 5.4 @ Functional Specification v1.5.
- **Relationship status**: the status rating of a stakeholder's latest assessment, worked out and not stored separately (**Proposal**). **Source**: FS-PRI-04, FS-PRI-06 @ Functional Specification v1.5.
- **Priority weights**: a setting with four whole-number weights. **Source**: FS-PRI-02, FS 5.2 (`srih_setting`) @ Functional Specification v1.5; Q5.
- **Attention thresholds**: a setting with the statuses that need attention and the number of days without a confirmed interaction. **Source**: FS-PRI-05, FS 5.4 @ Functional Specification v1.5.
- **Relationship assignment**: who owns a stakeholder (Primary owner, Secondary, Steward). It already exists and is read only by this feature. **Source**: FS 5.2 @ Functional Specification v1.5; F-014.
- **Assessment answer-key entry**: the expected results of FR-026 for one case and one seeded user. Test only. **Source**: SYN-KEY-01, SYN-KEY-06 @ Synthetic Data Specification v1.3.

## Success Criteria

### Measurable Outcomes

- **SC-001**: These hold:
  - 100% of saves by a permitted owner create a new assessment, and 0 earlier assessments change.
  - 0 saves by a user who is not a relationship owner, or who lacks the column profile, succeed.
  - 100% of the validation inputs of FR-025 item 9 are refused, with a message naming the field.
  - 0 changes or deletes of a saved assessment succeed.
  - A retried save creates exactly 1 assessment.

  (src: FR-001 to FR-006)
- **SC-002**: These hold:
  - For 100% of seeded users with the column profile, the priority list order and the map points equal the answer key under the default weights and under each test weights configuration.
  - After a weights change by the hub administrator, the order changes with 0 releases.
  - 0 weights changes by other users, or breaking the rules, succeed.
  - 0 screens show a priority score, grade or tier.

  (src: FR-009 to FR-012, FR-020)
- **SC-003**: For 100% of seeded users with the column profile and each filter of the answer key, every heat-map cell count and colour equals the answer key. 0 cells count a person the user may not open. (src: FR-013, FR-019)
- **SC-004**: These hold:
  - For 100% of seeded users, the needs-attention list and the Home row equal the answer key under the default thresholds and each test configuration.
  - 0 stakeholders are listed for status to a user without the column profile.
  - 0 drafts count as interactions.

  (src: FR-014 to FR-016)
- **SC-005**: For 100% of the answer key's stakeholders, the header pill, the latest assessment, the history and the trend points equal the answer key. `ASM-COOLING`'s trend shows Strong, Steady and Cooling in date order. (src: FR-017, FR-018)
- **SC-006**: These hold:
  - For users without the column profile, 0 assessment values (other than stakeholder, assessed by, assessed on) reach the browser on any surface of this feature.
  - 0 counts, orders or placements are derived from them.
  - 100% of requests returning assessment values write one access-log entry, with field names and record count and 0 values.
  - The canary sweep finds 0 canaries outside their scope.
  - The access probe finds 0 records outside the test user's scope.

  (src: FR-007, FR-008, FR-019)
- **SC-007**: In the pipeline test in simulated mode, at least 95% of the page loads named in NFR-001 complete within 3 seconds. (src: NFR-001)
- **SC-008**: 100% of the cases in FR-025 are in the pack, each with an answer-key entry. The records seed holds exactly 600 assessments. Two builds are identical. The Local pack counts reconcile within 5%. All pack safety checks pass. (src: FR-025 to FR-028)
- **SC-009**: 100% of the record-store operations this feature adds pass their contract tests and five fault tests in simulated mode. Every route this feature adds is reached through the one start command. (src: FR-023)
- **SC-010**: 100% of F-025 screens contain 0 colour, size or spacing literals and are built from the shared components and tokens. The G5 pack holds the screenshots of FR-024. 0 automated accessibility failures at WCAG 2.1 AA. (src: FR-024, NFR-002)

## Assumptions

- **A-01 — Existing parts reused (Observed)**: These parts already exist and are reused:
  - the assessment table, from F-005 (`packages/canonical-model/schemas/assessment.schema.json`). It holds `statusRating` with the values strong, steady, cooling and at-risk; `sentiment` with positive, neutral and negative; power, proximity, interest and urgency from 1 to 5; `priorityScore` (read only, "calculated by F-025"); and `comment` of at most 4,000 characters. Every one of these fields is class `opinion` and `x-secured`.
  - relationship assignments and the owner rules, from F-014;
  - the column profile, the hidden-field rule and the opinion-read logging, from F-006 (FR-010, FR-016, FR-017);
  - the record page, list and settings building blocks, from F-013;
  - the theme, from F-050, F-051 and F-052;
  - the Home row framework, from F-051 (FR-041).

  The records seed (`data/synthetic/seeds/sys-006.json`) holds 12 assessment rows for 6 distinct assessments, all "steady", from `data/synthetic/hub-records.ts` (read in this session). (src: files read in this session)
- **A-02 — Local pack holds the pilot assessment count**: The 600 assessments of SYN 9.2, SYN 12.2 and SIM 6.4 are met in the Local pack, because the trend, map and heat-map tests need history across 24 months. F-048's entry says the Pilot pack "grows as later features add the data their requirements need". (src: SYN 9.1, SYN 9.2 @ Synthetic Data Specification v1.3; SIM 6.4 @ Integration Simulation Specification v1.5; `features.yml` F-048)
- **A-03 — Stored priority score**: F-005 holds a read-only `priorityScore`. FS-PRI-02's acceptance needs the order to follow the current weights. The plan decides whether the stored value is kept up to date or left empty. Either way, the order uses the current weights (FR-009).
- **A-04 — Scales are fixed for this build**: FS 5.4 gives the status and sentiment scales as client default settings, and FS-ADM-01 lists "rating scales" as admin-managed. The F-005 schema fixes them as enumerations. This build uses the FS 5.4 values. A client scale that differs needs a schema change request (ADR) at that time.
- **A-05 — Release 2 not built**: The AI health score and trend (FS-R2-09) and emerging themes (FS-R2-11) are Release 2. (src: FS-R2-09, FS-R2-11, FS 12 (BR-05, BR-24) @ Functional Specification v1.5)
- **A-06 — Column-profile holders**: Which roles hold the column profile is an F-006 setting. Its placeholder is Engager, Relationship Owner and S&E Lead (F-006 Q3, assumed there and pending client compliance, FS O3). Executives and approvers therefore see "Hidden" under Q2's default until compliance decides otherwise. The executive dashboard's relationship status area (FS-RPT-01) is F-027's to reconcile.

## Dependencies

| Feature | What F-025 needs from it | State |
|---|---|---|
| F-005 Record store connector and data model | Assessment, relationship assignment and setting tables; CON-08; records mock and seed | Merged |
| F-006 Access model | Scope, sensitivity and column-profile rules; opinion-read logging; ring-fencing test pack | Merged |
| F-008 Audit, labels, security monitoring | Read logging of restricted records | Merged |
| F-010 Web app shell | Navigation ("Priority map" under Relationships) | Merged |
| F-013 Record screens framework | List, record page, form and settings building blocks; the one start command | Merged |
| F-014 Stakeholder register | Person and organisation pages, stakeholder list, relationship owners | Merged |
| F-016 Interaction history | Confirmed and draft interactions, for the no-interaction rule | Merged |
| F-048 Local data pack | The generator, cast and reconciliation this feature extends | Merged |
| F-050, F-051, F-052 Design system and theme | Tokens (status and chart palettes), components, the "Needs your attention" Home row, theme version 3 | Merged |

Features that build on this one:

- F-015 (role lens on these views);
- F-027 (the dashboard's relationship status and needs-attention areas; FS-RPT-01);
- F-030 (briefing: relationship status);
- F-031 (weekly digest);
- F-034 (admin screens for weights and thresholds, bound by the theme rule of FR-024);
- F-036 (load test; the privacy review before pilot, NFR-PRV-01).

## Baseline decisions applied

| Decision | Where it applies in this spec |
|---|---|
| 1 — Auto mode for AI output is not built | Not applicable: no AI output in the hub |
| 2 — Pilot on mocks and synthetic data; no connector switched to live | FR-023 (simulated in this build; sandbox is run by a person) |
| 3 — Integration console | Not applicable |
| 4 — The coding agent writes invented content only under WVR-002 | FR-028 (assessment comments) |
| 5 — Names screened against a test list only | FR-028: people come only from the cast |
| 6 — Pilot in a UST Azure environment in Australia | No new hosting; weights and thresholds are settings |

## Scope coverage (governed-sdd)

Every baseline id this spec cites has a row.

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope parts |
|---|---|---|---|---|
| FS-PRI-01 | Functional Specification v1.5 | Covered | FR-001 to FR-006; Story 1 sc. 1 to 7; SC-001 | — |
| FS-PRI-02 | Functional Specification v1.5 | Covered | FR-009, FR-010; Story 3 sc. 2, 3; SC-002 | Weights admin screen: F-034 |
| FS-PRI-03 | Functional Specification v1.5 | Covered | FR-011, FR-012; Story 3 sc. 1, 4 to 7; SC-002 | — |
| FS-PRI-04 | Functional Specification v1.5 | Covered | FR-013; Story 4; SC-003 | — |
| FS-PRI-05 | Functional Specification v1.5 | Covered in part | FR-014 to FR-016; Story 5; SC-004 | Dashboard area: F-027; thresholds admin screen: F-034 |
| FS-PRI-06 | Functional Specification v1.5 | Covered | FR-017; Story 2 sc. 4, 5; SC-005 | AI health score: Release 2 (FS-R2-09) |
| FS 6.10 (MVP priority, status and heat map) | Functional Specification v1.5 | Covered | Stories 1 to 6 | — |
| FS 5.2 (`srih_assessment`, `srih_setting`, `srih_relationshipassignment`) | Functional Specification v1.5 | Covered | Key Entities; FR-001, FR-010, FR-014 | Tables themselves: F-005 |
| FS 5.4 (status and sentiment scales; stale threshold) | Functional Specification v1.5 | Covered | FR-001, FR-014; A-04 | — |
| FS 9.4 S13 | Functional Specification v1.5 | Covered | FR-011 to FR-013; Stories 3, 4 | — |
| FS 9.4 S1 ("Needs attention") | Functional Specification v1.5 | Covered in part | FR-016; Story 5 sc. 4 | Home itself: F-051 |
| FS 9.4 S3, S4, S5 (status chip, assessment history) | Functional Specification v1.5 | Covered in part | FR-017, FR-018; Story 2 | Rest of the pages: F-014, F-016 |
| FS 9.2, 9.3, 9.5, 9.6, 9.7 | Functional Specification v1.5 | Covered | FR-013, FR-020, FR-024, NFR-002 | — |
| FS-REG-09 ("latest assessment") | Functional Specification v1.5 | Covered in part | FR-017; Story 2 sc. 2 | Rest of the page: F-014 |
| FS-REG-01, FS-REG-04 | Functional Specification v1.5 | Covered in part | Edge cases (archived); FR-013 (role filter, roles seen) | Register: F-014 |
| FS section 4, FS-ACC-03, FS-ACC-04 | Functional Specification v1.5 | Covered | FR-003, FR-019; Story 6 sc. 3, 4; SC-006 | Access model: F-006 |
| FS-ACC-05 | Functional Specification v1.5 | Covered | FR-007, FR-015, FR-018; Story 6 sc. 1, 2; Story 5 sc. 5; SC-006 | Mechanism: F-006 |
| FS-ACC-08 | Functional Specification v1.5 | Covered | FR-008, FR-021; Story 6 sc. 5 | Logging mechanism: F-006, F-008 |
| FS-DM-05 | Functional Specification v1.5 | Covered | FR-011, FR-013; Story 4 sc. 3 | — |
| FS-INT-06 | Functional Specification v1.5 | Covered | FR-014; Story 5 sc. 2 | — |
| FS-ADM-01 | Functional Specification v1.5 | Covered in part | FR-010, FR-014 (settings, administrator only) | Admin screens: F-034 |
| FS-SOC-05 | Functional Specification v1.5 | Covered | FR-008; Story 6 sc. 6 | Feed: F-035 |
| FS-RPT-01 | Functional Specification v1.5 | Out of scope | FR-016 names the shared data | Dashboard: F-027 |
| FS-R2-09, FS-R2-11 | Functional Specification v1.5 | Out of scope | A-05 | Release 2 |
| BRU-10, BRU-14 | Functional Specification v1.5 | Covered | FR-004, FR-005; Story 1 sc. 2, 4 | — |
| FS 12 (BR-04, BR-05, BR-24 rows) | Functional Specification v1.5 | Covered in part | Stories 1 to 5 | AI trend: Release 2 |
| Design reference §1.2 (masked, never empty), §1.6 (stakeholder map) | Design reference, draft 30 Nov 2026 | Covered in part | FR-007, FR-012; Story 3 sc. 4 to 6 | Rings by priority tier: not built (Q4) |
| Design reference §2 (no numeric score for a person; opinion data) | Design reference, draft 30 Nov 2026 | Covered | FR-009, FR-020 (Q3); D12 flag | — |
| Design reference §5 (organisation header facts; decision 3) | Design reference, draft 30 Nov 2026 | Covered in part | FR-017; Story 2 sc. 7 | "Priority" fact and rings: not shown (Q3, Q4) |
| BI-17 | Business intent 1.0 | Covered | FR-019; Story 6 | — |
| SIM 3.2 | Integration Simulation Specification v1.5 | Covered | Integration touchpoints (CON-08, as the signed-in user) | — |
| NFR-PERF-02 | Non-Functional Specification v1.5 | Covered in part | NFR-001 (target; the pipeline measurement is a Proposal); Story 3 sc. 8; SC-007 | Load test and production monitoring: F-036 |
| NFR-PERF-01 | Non-Functional Specification v1.5 | Out of scope | — | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Non-Functional Specification v1.5 | Covered | NFR-002, FR-020, FR-022, FR-024; Story 1 sc. 8; Story 3 sc. 10, 11 | Independent audit: F-036 |
| NFR-PRV-04 | Non-Functional Specification v1.5 | Covered | FR-007, FR-008 | — |
| NFR-PRV-01 | Non-Functional Specification v1.5 | Out of scope | D12 flag (draft input) | Signed privacy review before pilot: F-036 |
| NFR-PRV-05 | Non-Functional Specification v1.5 | Out of scope | FR-004 | Privacy-request handling: not in this feature; the feature that carries it is not named in `features.yml` (P-02) |
| NFR-SEC-D07 | Non-Functional Specification v1.5 | Covered | NFR-003 | — |
| NFR-DAT-01, NFR-DAT-06 | Non-Functional Specification v1.5 | Covered | FR-021, FR-002; Story 3 sc. 9; Story 1 sc. 3 | Retention itself: F-006, F-008 |
| NFR-RF-01 | Non-Functional Specification v1.5 | Covered | FR-019; SC-006 | Re-run at every release: F-036 |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Non-Functional Specification v1.5 | Covered | NFR-003, FR-023 | — |
| SIM 6.4 (assessments) | Integration Simulation Specification v1.5 | Covered in part | FR-025 item 1 (Local pack, 600) | Load data set (9,000): F-036 |
| SIM-DAT-01 to 03, 05, 06, 08, 10 | Integration Simulation Specification v1.5 | Covered | FR-025, FR-028; Story 7 | — |
| SIM-CON-08, SIM-MCK-05, SIM-MCK-15, SIM-MCK-16 | Integration Simulation Specification v1.5 | Covered | FR-006, FR-023 | — |
| IT-30, IT-34, IT-109, IT-115, IT-121 | Integration Simulation Specification v1.5 | Covered | FR-007, FR-019, FR-022, FR-023; SC-006, SC-009 | Sandbox runs (the evidence for IT-34): a person |
| SYN 12.2 (FS-PRI row), SYN 9.2 (assessments), SYN 9.4 (needs attention), SYN 6.3 beat C4 | Synthetic Data Specification v1.3 | Covered | FR-025 items 1 to 3 | — |
| SYN 9.1, 9.6 | Synthetic Data Specification v1.3 | Covered | FR-025 item 7, FR-027 | — |
| SYN-PRN-07; SYN-KEY-01, 04, 06 | Synthetic Data Specification v1.3 | Covered | FR-026, FR-027 | — |
| SYN-SEED-01 to 04; SYN-CHK-02, 08, 11, 15, 16; SYN-TIM-01 | Synthetic Data Specification v1.3 | Covered | FR-027, FR-028 | — |
| SYN-SAF-01, 06, 08, 09, 10; SYN-GEN-03, 06 | Synthetic Data Specification v1.3 | Covered | FR-028 | Client clearance of names: F-036 (decision 5) |
| Constitution P10 | Constitution 1.6.0 | Covered | FR-023 | — |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Relationship owner (primary or secondary), holding the column profile | Records assessments of stakeholders they own; sees every surface of this feature. **Source**: FS-PRI-01; Q1 | Their scopes and clearance; the column profile |
| S&E lead (SRIH S&E Lead) | Sees every surface for stakeholders they may open, under the F-006 placeholder that gives this role the column profile. Records an assessment only where they are a relationship owner (Q1). **Source**: FS 2.2; F-006 Q3 | All in scope; the column profile |
| Engager (SRIH Engager) | As relationship owner, where they own the stakeholder. **Source**: FS 2.2 | Their scopes and clearance; the column profile (F-006 placeholder) |
| Data steward, approver, executive | See stakeholders with "Hidden" status, and the no-interaction reason only, under the F-006 placeholder (no column profile). Record no assessment. **Source**: FS 2.2; F-006 Q3; Q2 | Their scopes and clearance |
| Hub administrator | Changes the priority weights and the attention thresholds (settings). No business records by default. **Source**: FS 2.2, FS-ADM-01; F-006 FR-006 | Configuration only |
| Compliance reviewer | Reads the access log of opinion reads (F-006). **Source**: FS 2.2, FS-ACC-08 | Audit only |
| UST support administrator | None in this feature. **Source**: FS 2.2 | None |
| Synthetic-data maintainer and tests | Rebuild the pack, the seeds and the answer key, and play the cases. **Source**: SYN-SEED-01, SYN-KEY-06 | Synthetic data only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Assessment: relationship status, sentiment, power, proximity, interest, urgency, priority score, comment | opinion, column-secured (F-005 schema; DC-08) | Existing | Yes: opinion about a named stakeholder (invented only) |
| Assessment: stakeholder, assessed by, assessed on | general-personal (F-005 schema) | Existing | Yes |
| Relationship status (worked out) | opinion (it is the status rating) | Shown; not stored (**Proposal**) | Yes |
| Priority position on the list | opinion, derived from opinion fields | New on screen | Yes; shown only to column-profile holders (Q2) |
| Needs-attention reason | Status reason: opinion. Days without interaction: general-personal | New on screen | Yes |
| Priority weights, attention thresholds (settings) | general | New settings | No |
| Assessment answer-key entries | general; test only | New | They reference invented people |

This feature scores, ranks and records opinion about named people. Every value is column-secured and logged when read (DC-08). The feature is **automated-decision relevant** (DC-09: "priority score, sentiment, heat map"). Every assessment takes its stakeholder's scope and sensitivity (DC-01). (src: Data Classification and Privacy Standard v2.4.0; F-005 schemas)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-006 Dataverse | CON-08 | Hub to record store and back, as the signed-in user | Assessments (create, read, list), relationship assignments, confirmed interaction dates, settings (weights, thresholds) | general, general-personal, opinion | Catalogue release F; simulated only in this build |
| SYS-008 Power BI | CON-10 | Not used by this feature | Dashboard relationship status area: F-027 | general, opinion | MVP; F-027 |

**Source**: integration-catalogue.yaml v2.7.0 (SYS-006 acts as the signed-in user, "so row and column security apply"). SIM 3.2 @ Integration Simulation Specification v1.5.

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-02 | Page load within 3 s for 95% (NFR-001) |
| NFR-PERF-01 | Load at 200 users: F-036 |
| NFR-UX-01, 03, 04, 05, 06, 07, 09, 10 | Accessible, plain-English screens; map and heat map with table twins; contrast on coloured cells; theme from tokens |
| NFR-PRV-01, NFR-PRV-04 | Privacy review of assessments and sentiment; opinion fields column-secured and logged |
| NFR-SEC-D07 | Synthetic test data |
| NFR-DAT-01, NFR-DAT-06 | Change history; validation |
| NFR-RF-01 | Ring fence on every new surface |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mocks with no tenant; evidence from real services |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The surfaces are the priority list, map, heat map, needs-attention list, Home row, the person and organisation page sections, and the stakeholder list status. A ring-fencing and residency assessment (D14) is needed before G3, and each surface is added to the ring-fencing test pack (FR-019) |
| Scores, ranks, profiles or records opinion about a person | Yes | Assessments record opinion about named people, the priority score ranks them, and the heat map profiles them. This is **automated-decision relevant** (DC-09). The privacy and automated-decision assessment (D12) is needed before G3 (REG-004). Design reference §2 requires D12 before any numeric score for a person is proposed; Q3's default shows no score |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-006/CON-08 only. The CON-08 connector specification and the records mock specification (D11) are updated for any operation this feature adds |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-006 is `baseline`; no live use (decision 2) |
| The web app would call a service directly, not through the backend-for-frontend | No | All calls go through the backend-for-frontend |
| Sends anything to a person or system outside the organisation | No | Nothing is sent. The Home row is inside the hub |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or a mock, and the AI health score (FS-R2-09) is not built. The coding agent writes the generator and its configuration, including invented assessment comments (FR-028, WVR-002). Assessment: an E09 check before G3 that the agent-written pack content is logged in the writing audit and screened |
| Adds a licence, service or usage charge | No | No new licence or service; assessments are in the record store's tables (F-005). The cost model (D13) states this as zero, with the reason |
| Touches a regulatory obligation | Yes | Possible rows: REG-001 (ring fence on new surfaces), REG-003 (opinion about people, privacy by design), REG-004 (automated decisions: To confirm), REG-007 (assessment history as evidence: To confirm). The compliance owner decides applicability; this spec decides none |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption (Observed) | Existing parts from F-005, F-006, F-013, F-014, F-016, F-048, F-050 to F-052 are reused; the seed has 6 placeholder assessments | Tech lead | G3 |
| A-02 | Assumption | The Local pack holds the 600 assessments | Product owner | G2 |
| A-03 | Assumption | The plan decides whether the stored priority score is kept up to date; the order always uses the current weights | Architect | G3 |
| A-04 | Assumption | Status and sentiment scales are the FS 5.4 values, fixed in the F-005 schema for this build | Product owner | G2 |
| A-05 | Assumption | Release 2 AI health score and themes are not built | Product owner | G2 |
| A-06 | Assumption | Column-profile holders follow the F-006 placeholder; executives see "Hidden" | Compliance owner | G3 |
| P-01 | Proposal | The client supplies the priority weights and confirms the attention thresholds. Add this as an open item for the client. Until then the defaults (1, 1, 1, 1; At risk; 60 days) apply | Product owner | Before F-036 |
| P-02 | Proposal | Name the feature that delivers NFR-PRV-05 (find, correct and export records about a named individual), which covers correcting an assessment | Product owner | G2 |
| Q1 to Q5 | Assumed - pending review | See Clarifications and `clarifications-pending.md` | Product owner (Q2, Q3 with the compliance owner) | G2 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Assessment, relationship status, priority score, priority weights, attention thresholds, needs attention, relationship owner | **Proposed for the glossary**; owner: glossary owner. They are not in the approved glossary, which holds placeholders only. This spec defines them in its Terms paragraph, from FS 5.2, FS 5.4 and FS-PRI-01 to 06 |
| Stakeholder | Defined in the F-014 spec |
| Hub user, seeded user | Defined in the F-004 spec |
| Role, scope, sensitivity, column profile | Defined in FS 2.2, FS-ACC-03 to 05; F-006 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-025 brief, 2026-12-09 | Not a file |
| `AGENTS.md` | Repository instructions | `3d9095501b41` |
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
| `features.yml` | Backlog draft | `3b3e0837f49a` |
| `design/design-system.md` | Version 3 (8 Dec 2026) | `6f085aed772e` |
| `specs/005-record-store-connector-and/spec.md` | F-005 spec (merged) | `92a4e3930a25` |
| `specs/005-record-store-connector-and/data-model.md` | F-005 data model (merged; CHK005) | `867e12f0f8bb` |
| `specs/006-access-model/spec.md` | F-006 spec (merged; FR-010, FR-016, FR-017, Q3, Q6) | `96fd3dc3aafd` |
| `specs/014-stakeholder-register-and-organisation/spec.md` | F-014 spec (merged; FR-001, FR-012, A-03) | `80f19385b670` |
| `specs/023-risk-and-escalation-register/spec.md` | F-023 spec (merged; FR-022 "rating" rule) | `48f3da5ac64c` |
| `specs/050-design-system-and-modern/spec.md` | F-050 spec (merged; FR-010, A-02) | `ea5835680ebf` |
| `specs/051-design-system-families-for/spec.md` | F-051 spec (merged; FR-027, FR-041, FR-055) | `bc2126e91d5f` |
| `packages/canonical-model/schemas/assessment.schema.json` | F-005 (read in this session) | `589235d03ef5` |
| `packages/design-tokens/tokens.ts` | F-050 (status and chart tokens; read in this session) | `3312fc35cf8e` |
| `data/synthetic/hub-records.ts` | Records seed generator (read in this session) | `680e18560fd3` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |
| `prompts/author-self-check.md` | Specify list | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Headless protocol | `cf59102f03ec` |

## Gate status

G2: not approved (filled only by the approval record)
