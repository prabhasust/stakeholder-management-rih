# Feature Specification: Dashboards and Role-Based Reporting

**Feature Branch**: `sdd/F-027`

**Created**: 2026-12-09

**Status**: G2-approved (9 Dec 2026, `6d58e4875387`); changed at the plan stage by SCH-01 to SCH-06 (`checklists/spec-changes.md`), re-approved at G3

**Input**: User description: "Feature F-027 - Dashboards and role-based reporting. Create the feature with --number 27 --short-name dashboards-and-role-based. Describe WHAT is wanted and why, never how it is built. Brief: FS section 6.12, with the report connector CON-10 and its mock. A viewer sees in a report only what they may see in the app. Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: nothing stated Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this checkout on 2026-12-09. "(assumed - pending review)" marks a default applied under `prompts/clarify-headless.md` step 3: it is not a person's decision, and the reviewer confirms or changes it at G2.

**Short names used below**: FS v1.5 = Functional Specification v1.5; NFR v1.5 = Non-Functional Specification v1.5; SIM v1.5 = Integration Simulation Specification v1.5; SYN v1.3 = Synthetic Data Specification v1.3; BI 1.0 = Business intent 1.0; catalogue v2.7.0 = `governance/semantics/integration-catalogue.yaml` v2.7.0; DC v2.4.0 = Data classification and privacy standard v2.4.0; MS v2.7.0 = Microsoft 365 and Power Platform guardrails v2.7.0. "The reporting service" means SYS-008 (Power BI in the catalogue); "the reports mock" means the SIM §5.16 Reports mock that stands in for it.

## Clarifications

### Session 2026-12-09 (specify, no person available)

Five questions had no answer in an approved source. Each is in `clarifications-pending.md` with its options and a recommended default. Q2 to Q5 have their default applied below, marked "(assumed - pending review)". Q1 was decided by the product owner (as security lead and compliance owner) on 9 Dec 2026, after the first review: option A as the interim. It stays an open item for the product owner (OI-09).

- Q1: Which data classes may a report carry? → **Decided, option A as the interim** (product owner as security lead and compliance owner, in chat, 9 Dec 2026 about 21:40: "A now, decide B later"; coordinator feedback `review/spec-feedback-1.md`). Reports carry `general` and `sensitive` data only, as SYS-008 is approved today (**Observed**, catalogue v2.7.0). So, while Q1 stays open: no relationship status area (the rating is `opinion`); no stakeholder or owner names (`general-personal`), so key relationships stay at organisation level and the owner filter offers only "Me"; and no Ministerial – restricted row reaches any viewer. FS-RPT-01, FS-RPT-03 and FS-RSK-02 ("who escalated it", shown as a role, not a name) are therefore met in part, and a viewer cleared for Ministerial – restricted sees lower report figures than in the app. Options B or C are for the product owner to decide later, by change request with the catalogue and compliance changes (OI-09). Applied in FR-003, FR-005, FR-010, FR-012, FR-014, FR-042, FR-049.
- Q2: Who uses which view, and do board members sign in? → Board report readers do not sign in; they receive the board pack, which a person produces and passes on (SIM v1.5 §6.2: "Packs only"). Executives land on the Executive view and may also open the Board view. Strategy and Engagement leads land on the Executive view and may open all three. Engagers, relationship owners, approvers and data stewards land on the Engager view and open only that one. The hub administrator, the compliance reviewer, the UST support administrator and anyone with no role get no dashboards. (assumed - pending review) Applied in FR-001, FR-002, FR-020.
- Q3: What does each view show, and what is a "key relationship"? → All three views show four of the five areas of FS-RPT-01 (all but relationship status, per Q1) over the rows the viewer may see, as FR-003 defines them (P-04). The Executive view also lists escalated risks (FS-RSK-02). The Board view also lists risks escalated to the Board. The Engager view opens with the owner filter set to the viewer, and the viewer can clear it. "Key relationships" means organisations, each with the number of its stakeholders, confirmed interactions and outstanding commitments in the filtered period, ordered by confirmed interactions. No person is ranked. Selecting a figure shows the rows behind it. (assumed - pending review) Applied in FR-003, FR-004, FR-007.
- Q4: Who may export dashboards, and in what format is the board pack? → Users whose role has "Export: Yes" in FS §2.2 may export a dashboard view to Excel, Word or PowerPoint. The engager's "Own views" right does not cover dashboards, so engagers cannot export them. Exporting a list or a personal view to Excel is F-033's list export (FS-MIG-06). The board pack is one PowerPoint file. (assumed - pending review) Applied in FR-017, FR-020.
- Q5: What does the Dashboards screen show in simulated mode, where the reports mock returns rows but no drawn report (SIM v1.5 §13)? → The screen draws each view's areas from the rows the reports mock returns for the viewer, using the hub's theme, and labels the page "Simulated data". ~~In sandbox and live mode the embedded report is shown, with the same areas and filters.~~ **Changed at plan (SCH-01, DEC-F027-04)**: in every mode the hub draws the views from the rows the reporting service returns for the viewer; no embedded report is shown, because showing one would be a direct call from the web app whose result needs the hub's access rules, which NFR-INT-06 does not allow. (assumed - pending review; the change is re-approved at G3) Applied in FR-048.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Each role lands on its own dashboard (Priority: P1)

An executive opening Dashboards wants, on one page, the state of the organisation's government relationships: key relationships, current risks, engagement activity and outstanding commitments (relationship status waits for Q1), plus any risk escalated to them. An engager wants the same picture for their own work. A Strategy and Engagement lead needs the executive picture to brief executives, and the board picture to prepare the board pack. Each person lands on the view made for their role, without hunting for it.

**Source**: FS-RPT-01, FS-RPT-02, FS-RSK-02, FS §2.1, §2.2, §9.3 ("Insight (Dashboards, Briefings)"), §9.4 S14 ("Board, Executive, Engager tabs") @ FS v1.5; BR-18 @ FS v1.5 §12; F-023 FR-012 (escalated-risks list "is the data the executive dashboard shows"); roadmap entry F-027 (`docs/roadmap.md`, **Observed**).

**Why this priority**: The dashboards are the MVP's reporting surface (BR-18), and F-023 hands its escalated-risks list to the executive dashboard. **Source**: FS §12 BR-18; F-023 spec FR-012.

**Independent Test**: In simulated mode, sign in as each fixed test viewer (A-05) and open Dashboards. Observe the view each lands on, the views each can open, the areas on each view and their figures against the answer key.

**Acceptance Scenarios**:

1. **Given** a signed-in executive, **When** they open Dashboards, **Then** they land on the Executive view, and its tabs offer Executive and Board only. **Source**: FS-RPT-02 ("Each role lands on its own view") @ FS v1.5; Q2 (assumed - pending review).
2. **Given** a signed-in engager, relationship owner, approver or data steward, **When** they open Dashboards, **Then** they land on the Engager view, and no other view is offered or opens by its direct link. **Source**: FS-RPT-02 @ FS v1.5; Q2 (assumed - pending review).
3. **Given** a signed-in Strategy and Engagement lead, **When** they open Dashboards, **Then** they land on the Executive view and can open the Board and Engager views. **Source**: FS §2.1 ("brief executives") @ FS v1.5; Q2 (assumed - pending review).
4. **Given** the hub administrator, the compliance reviewer, a UST support administrator, a board report reader or a user with no role, **When** they look for Dashboards or open its direct link, **Then** no Dashboards entry is shown and the link is refused with the shared "not allowed" error, logged as a refused request. **Source**: FS §2.2 (Hub Administrator "No access to restricted records by default"; Support Admin "No" business access), FS-ACC-10 @ FS v1.5; SIM v1.5 §6.2 (Board report reader: "Packs only"); F-006 FR-006, FR-015; NFR-SEC-L01 ("requests refused by the custom services") @ NFR v1.5; Q2 (assumed - pending review).
5. **Given** the Executive view, **When** it is shown, **Then** it has four areas: key relationships, current risks, engagement activity and outstanding commitments, each with the figures FR-003 defines for the rows the viewer may see. No relationship status area is shown while Q1 is open, because the status rating is `opinion` and SYS-008 may not receive it. Key relationships stay at organisation level, and no person or owner name appears in any area. **Source**: FS-RPT-01 ("Executive dashboard has those five areas"; met in part, OI-09) @ FS v1.5; SYS-008 `data_classes` @ catalogue v2.7.0; Q1 option A; Q3 A.
6. **Given** risks escalated to ELT or Board that the viewer may open, **When** the Executive view is shown, **Then** it lists each of them, newest escalation first, with its level, the escalating role (the risk owner, or the Strategy and Engagement lead) and the date, never a person's name (Q1 option A), until its flag is cleared with a note. A risk the viewer may not open is not listed and not counted. **Source**: FS-RSK-02 ("escalated risks appear on the executive dashboard"), FS §8.5 step 3 @ FS v1.5; F-023 FR-012.
7. **Given** the Board view, **When** it is shown, **Then** it has the same four areas and lists the risks escalated to the Board that the viewer may open. **Given** the Engager view, **When** it is opened, **Then** it has the same four areas with the owner filter set to Me (the viewer), and clearing that filter shows every row the viewer may see. **Source**: FS-RPT-02 @ FS v1.5; Q3 (assumed - pending review).
8. **Given** the key relationships area, **When** it is shown, **Then** it lists organisations, each with the number of its stakeholders, confirmed interactions and outstanding commitments in the filtered period, ordered by confirmed interactions. No person is listed in a ranked order. **Source**: FS-RPT-01 @ FS v1.5; DC-09 @ DC v2.4.0 (ranking people is automated-decision relevant); Q3 (assumed - pending review).
9. **Given** any figure on any view, **When** the viewer selects it, **Then** the rows behind that figure are listed: only rows the viewer may see, with the same filters. Each row opens its record in the hub where the hub has a screen for that kind of record, and has no link otherwise. **Source**: FS-PRI-03 ("Selecting a point opens the stakeholder", the hub's pattern for charts) @ FS v1.5; IT-32 ("report, export or drill-through") @ SIM v1.5; Q3 (assumed - pending review); **Assumption** A-06.
10. **Given** the reporting service's last refresh, **When** any view is shown, **Then** it states when its figures were last refreshed (as "27 Nov 2026, 9:05 am", Canberra time). If the last refresh failed, it also says the figures may be out of date. **Source**: IT-111 ("refresh status is read") @ SIM v1.5; FS §9.6 (date and time format) @ FS v1.5; **Proposal** P-01 (showing it).
11. **Given** the Executive view, **When** F-025 (FS-PRI-05) has not filled it, **Then** no "Needs attention" area is shown. A place for it is kept for F-025 to fill. **Source**: FS-PRI-05 ("Highlighted list appears on Home and the dashboard") @ FS v1.5; `features.yml` F-025 (FS section 6.10).
12. **Given** a user holding two roles that land on different views (for example executive and engager), **When** they open Dashboards, **Then** they land on Executive and can open every view either role opens. **Source**: FS §2.2 ("A user may hold several") @ FS v1.5; Q2 (assumed - pending review).
13. **Given** any view, **When** it is shown, **Then** its colours, type and chart palettes are the hub's current theme, and the theme file for reports kept in the reporting service is built from the same design tokens (SCH-02). Changing a brand token in settings changes both, with no code change. **Source**: FS §9.2, §9.8 @ FS v1.5; NFR-UX-07 @ NFR v1.5; MS-25 @ MS v2.7.0; F-050 FR-010.
14. **Given** any view, its drill-through and its charts, **When** they are checked, **Then** they meet WCAG 2.1 AA, text contrast is at least 4.5:1 (3:1 for large text and interface parts), every action works by keyboard with a visible focus indicator, no chart uses colour as its only signal, every chart offers its figures as a table, and the layout follows FS §9.7 at desktop (≥ 1200 px), tablet (768–1199 px) and phone (< 768 px) widths. **Source**: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ NFR v1.5; FS §9.7 @ FS v1.5.
15. **Given** AI is switched off, or the assistant mock is down, **When** a viewer uses every view, filter, drill-through, personal view, export and the board pack, **Then** each works unchanged. **Source**: FS-AIG-06 ("With AI off, capture, register and dashboards still work") @ FS v1.5; NFR-AVL-10 @ NFR v1.5; IT-123 @ SIM v1.5.
16. **Given** simulated mode, **When** any view is shown, **Then** its areas are drawn from the rows the reports mock returns for the viewer, with the same filters, drill-through and export as in sandbox mode, and the page is labelled "Simulated data". In sandbox and live mode the views are drawn the same way from the rows the reporting service returns for the viewer, with no "Simulated data" label and no embedded report (SCH-01). **Source**: SIM v1.5 §13; FS §9.4 S14 @ FS v1.5; Q5 (assumed - pending review).
17. **Given** the Dashboards page in simulated mode, **When** the quick speed check opens each of the three views a small number of times, **Then** each renders within 10 seconds, and a planted-delay run in which the mock answers late makes the check fail. **Source**: NFR-PERF-04 @ NFR v1.5; WVR-PERF-01 (compensating controls: quick checks and planted-delay tests).

### User Story 2 - A viewer sees in a report only what they may see in the app (Priority: P1)

A ring-fenced user must not learn anything about records outside their scope or clearance through a report: not a row, not a count, not a name, not a phrase. A report is one more surface under the one access rule of FS section 4, so the numbers a person sees on a dashboard are the numbers they would get by counting the records they can open in the app.

**Source**: FS-RPT-04, FS §4 ("The same rules apply to screens, documents, reports and AI"), FS-ACC-03, FS-ACC-04, FS-ACC-05 @ FS v1.5; NFR-RF-01, NFR-INT-11 @ NFR v1.5; BI-17 @ BI 1.0; MS-24 @ MS v2.7.0; DC-05 @ DC v2.4.0; F-006 FR-011.

**Why this priority**: This is the brief's one stated rule ("A viewer sees in a report only what they may see in the app"), and ring-fencing applies "from day one" (NFR-RF-01). **Source**: F-027 brief; NFR-RF-01 (Rel F) @ NFR v1.5.

**Independent Test**: In simulated mode, open every view, drill-through and export as each fixed test viewer (A-05). Compare every row and figure with the answer key and with the same viewer's counts from the app's own lists, and sweep every output for canary phrases and hidden-field values.

**Acceptance Scenarios**:

1. **Given** each fixed test viewer, **When** they open each view, drill-through and export, **Then** every row they receive is for a record they may open in the hub under F-006's access decision (scope and sensitivity), and every figure counts only those rows. A Network user sees only Network numbers; a Retail-facing user sees only Retail-facing numbers. **Source**: FS-RPT-04 ("A ring-fenced user sees only their scope's numbers"), FS-ACC-03 @ FS v1.5; IT-18 @ SIM v1.5; MS-24 @ MS v2.7.0.
2. **Given** a viewer and a set of filters, **When** a dashboard figure is compared with the number of matching records the same viewer gets from the app's own list screen with the same filters, **Then** the two are equal, when the app's count is taken over `general` and `sensitive` rows only. A viewer cleared for Ministerial – restricted gets a lower figure in the report than the app's own count, by exactly the restricted rows, until Q1 is widened (scenario 12). **Source**: FS-RPT-04 ("the same access rules as the app") @ FS v1.5; BI-17 @ BI 1.0; Q1 option A.
3. **Given** a record at a sensitivity the viewer is not cleared for, **When** the viewer opens any view, drill-through or export, **Then** that record adds nothing to any figure, appears in no row and no filter value, and nothing on the page shows that it exists. **Source**: FS-ACC-04 ("cannot find a restricted record by any route") @ FS v1.5.
4. **Given** the hidden fields (notes, sentiment, stakeholder views, relationship comment), **When** any viewer opens any view, drill-through or export, whether or not they hold the column profile, **Then** no hidden-field value and no planted opinion marker appears in it. **Source**: FS-ACC-05 ("masked on every screen, export and report") @ FS v1.5; SYS-008 `data_classes` (no `opinion`) @ catalogue v2.7.0; DC v2.4.0 handling table (`opinion`: sent to a connector target "No, unless the compliance owner approves the target"); NFR-PRV-04 @ NFR v1.5. The relationship status rating is `opinion` and is in no report while Q1 is open (FR-011, FR-012).
5. **Given** a canary phrase in a restricted or ring-fenced record, **When** every fixed test viewer who may not open that record opens every view, drill-through and export, **Then** the phrase appears in none of them. **Source**: IT-32 ("No canary in any report, export or drill-through") @ SIM v1.5; SYN v1.3 §9.6 (Canary phrases).
6. **Given** a user is present, **When** a report is shown, refreshed into view or exported, **Then** the reporting service is reached with that viewer's own identity, never with a service identity whose results are filtered afterwards. The reports mock's request log shows the viewer for every call. **Source**: SYS-008 `acts_as` ("signed-in user, so row-level security applies (MS-24)") @ catalogue v2.7.0; CON-10 "The signed-in user", SIM-CON-06, IT-111 @ SIM v1.5; FS-RPT-04 **[Confirm Power BI method: reports embedded in the web app with the viewer's own identity, so that row-level security applies.]** @ FS v1.5 (OI-03).
7. **Given** a draft, archived or soft-deleted interaction, **When** any viewer opens any view, drill-through or export, its owner included, **Then** it adds nothing to any figure and appears in no row. **Source**: FS-INT-06 ("excluded from reports and AI") @ FS v1.5; F-016 FR-022, FR-035; roadmap entry F-027 ("leave draft, archived and soft-deleted interactions out of reports").
8. **Given** a user moved out of a scope (a mover, F-009), **When** they next open a view, **Then** it holds nothing from the old scope, because the hub keeps no copy of report rows between requests. **Source**: FS-ACC-09 @ FS v1.5; D12 @ FS v1.5; IT-03 @ SIM v1.5.
9. **Given** a viewer opens a view, drill-through or export, **When** the hub's log is read, **Then** it holds one entry for that request. Where records at Ministerial – restricted were left out, the entry holds the count of rows left out, never an identifier or any content. The hub counts the viewer's own restricted rows itself, from the records it may already read for that viewer; the reporting service never returns them. The count is in the log only and is not shown on screen (FR-049). Where the request includes records in a scope the settings mark as ring-fenced, the entry also lists the identifiers of those records, with no record content. **Source**: FS-ACC-08 @ FS v1.5; NFR-SEC-L01 @ NFR v1.5; F-006 FR-016 ("one log entry per request"); DC v2.4.0 handling table (`restricted`: "Access is logged; content never"); Q1 option A.
10. **Given** the ring-fencing test pack (F-006) and the Retail-side probe (F-043), **When** they run at the end of this feature, **Then** reports are listed as a surface and tested for the seeded users of each scope, and every probe attempt to read Network data through a report, drill-through or export as a Retail-side probe user returns nothing from Network. **Source**: NFR-RF-01, NFR-RF-04 @ NFR v1.5; SIM v1.5 §5.6 Retail-side system probe ("through every door: ... Power BI ..."), §8 step 11 ("opens a report; sees nothing from Network"); DC-05 @ DC v2.4.0; F-006 FR-011, FR-027.
11. **Given** the same access tests, **When** they are prepared for the sandbox suite, **Then** a person can run them against the real reporting service in the simulation tenant with the same viewers, filters and expected results. The simulated result is early warning only. **Source**: IT-18, IT-32 ("Sandbox suite"), §13 ("Power BI row rules and speed") @ SIM v1.5; NFR-INT-11 @ NFR v1.5.
12. **Given** any viewer, whether or not cleared for Ministerial – restricted, **When** they open any view, drill-through, export or board pack, **Then** it states "Restricted records are not included in reports", in the same words for every viewer, so the statement reveals nothing about any record or about the viewer's clearance. For a viewer cleared for Ministerial – restricted, it is the visible reason their report figures are lower than the app's. **Source**: Q1 option A (product owner, 9 Dec 2026: show the difference on screen); FS-ACC-04 @ FS v1.5 (nothing shows that a record exists).

### User Story 3 - Filter every report by role, topic, organisation, owner and date (Priority: P1)

A person preparing for a meeting with one government body wants to see only that organisation, only interactions where a stakeholder held a given role, or only the last quarter. Every filter must apply to every area at once, so the page tells one consistent story.

**Source**: FS-RPT-03 @ FS v1.5; BR-20 @ FS v1.5 §12; D2 and BRU-01 (a stakeholder's role is held on the link to an interaction) @ FS v1.5.

**Why this priority**: Without the five filters, the dashboards answer only one question. **Source**: FS-RPT-03 (Rel MVP) @ FS v1.5.

**Independent Test**: Set each filter alone and then all five together on each view, and compare every figure with the answer key's expected figure for that viewer and combination.

**Acceptance Scenarios**:

1. **Given** any view, **When** the viewer sets a role, topic, organisation, owner or date filter, **Then** every area on the view shows only the rows that match it. The owner filter offers "Me" only, meaning the viewer's own identity, while Q1 is open, and no other person's name. **Source**: FS-RPT-03 ("Every report shall filter by role, topic, organisation, owner and date"; met in part, OI-09) @ FS v1.5; Q1 option A.
2. **Given** several filters set at once, **When** the view is shown, **Then** every figure counts only the rows that match all of them, and the active filters are stated in words above the areas, with **Clear filters**. **Source**: FS-RPT-03 ("Filters work together") @ FS v1.5; F-013 FR-011 (filter statement and Clear filters, the hub's pattern).
3. **Given** the role filter, **When** a role is chosen, **Then** it matches the role a stakeholder held on an interaction link, never a role stored on the stakeholder. **Source**: D2, BRU-01 @ FS v1.5.
4. **Given** the list of values offered by any filter, **When** it is opened, **Then** it holds only values found on rows the viewer may see. **Source**: FS-ACC-04 @ FS v1.5; F-016 FR-035 ("filter value").
5. **Given** a set of filters that no row matches, **When** the view is shown, **Then** each area says so in one sentence and offers **Clear filters**. **Source**: FS §9.5 (Empty state: "One sentence and one action") @ FS v1.5.

### User Story 4 - Export a report and produce the board pack (Priority: P2)

An executive wants a dashboard view as an Excel, Word or PowerPoint file to take into a meeting. A Strategy and Engagement lead wants the board pack from the Board view in one action. Board members do not sign in, so the pack is how they receive it. Every export must hold no more than the person could see, carry its sensitivity, and be logged.

**Source**: FS-RPT-05, FS-RPT-07, FS-ACC-02, FS-ACC-08, FS §2.1 (Board report reader), §2.2 (Export column) @ FS v1.5; BR-18, BR-20 @ FS v1.5 §12; SIM v1.5 §6.2; NFR-SEC-D03 @ NFR v1.5.

**Why this priority**: It builds on Stories 1 to 3, which carry the access rule. **Source**: FS-RPT-05 depends on FS-RPT-04 ("users with export rights").

**Independent Test**: As each fixed test viewer, try to export each view in each format and to produce the board pack. Open each file and compare it with what the viewer saw, then read the log.

**Acceptance Scenarios**:

1. **Given** a viewer whose role has "Export: Yes" in FS §2.2 (relationship owner, Strategy and Engagement lead, approver, data steward, executive), **When** they export the view they are on to Excel, Word or PowerPoint, **Then** they receive one file in that format holding the same areas, figures and filters they see, and nothing more. **Source**: FS-RPT-05, FS §2.2 @ FS v1.5; F-006 FR-004; Q4 (assumed - pending review).
2. **Given** an engager, **When** they look for the export action on a dashboard view or call it directly, **Then** no export action is shown and the call is refused with "not allowed", logged. **Source**: FS-ACC-02 ("A user with read but not export cannot export"), FS §2.2 (SRIH Engager: Export "Own views") @ FS v1.5; Q4 (assumed - pending review).
3. **Given** any export, **When** the log is read, **Then** it holds one entry with the user, the time, the view, the format, the filters and the identifiers of the records included, and no record content. **Source**: FS-RPT-05 ("Export is logged"), FS-ACC-08 @ FS v1.5; NFR-SEC-L01 @ NFR v1.5; F-006 FR-015.
4. **Given** any exported file, **When** it is opened, **Then** it is marked with the highest sensitivity level among the records it includes, and in simulated and sandbox mode it carries "SIMULATED DATA" in its footer. **Source**: NFR-SEC-D03 ("Records and documents shall be classified ... and handled accordingly") @ NFR v1.5; DC-01, DC-03 @ DC v2.4.0; SIM-DAT-09 @ SIM v1.5; roadmap X15 ("Simulated-data watermark on every export", proposed, carrier F-027). **Assumption** A-08 (how the marking is applied is a plan matter).
5. **Given** an executive or a Strategy and Engagement lead on the Board view, **When** they choose **Produce board pack**, **Then** one action produces one PowerPoint file holding the Board view's areas with the current filters, marked and logged as in scenarios 3 and 4. **Source**: FS-RPT-07 ("One action produces the pack") @ FS v1.5; Q4 (assumed - pending review).
6. **Given** a board pack or any export, **When** it is produced, **Then** the hub sends it to no one. The producing person receives the file and passes it on themselves. **Source**: NFR-INT-13 ("A message to an outside person shall need a named user to send it") @ NFR v1.5; D20 @ FS v1.5; BI-19 @ BI 1.0; FS-RPT-07 **[Confirm: Board log-in]**, FS O5 @ FS v1.5 (OI-04).
7. **Given** a board report reader, **When** they try to sign in to the hub or open any report, **Then** they receive no business record. **Source**: SIM v1.5 §6.2 (Board report reader: "Packs only"); **Observed**: both seeded board report readers in `seeded-hub-users.json` (pack 2.15.0) hold no role and no scope; Q2 (assumed - pending review).

### User Story 5 - Save a personal filter and a simple chart on any list (Priority: P2)

An engager keeps coming back to the same list: "my open commitments with this organisation". They want to save those filters under a name, add a simple chart of the list (how many in each status), and reopen it in one step, without asking anyone to build a report.

**Source**: FS-RPT-06 ("An engager can save a personal filter and a simple chart on any list screen"), FS §9.8 ("Personal filters and charts (FS-RPT-06) ... are built into the list screens") @ FS v1.5; BR-20 @ FS v1.5 §12; F-013 FR-011 (place kept for personal filters and charts, F-027); F-050 FR-031 (views menu place, "filled by F-027").

**Why this priority**: It is self-service reporting on screens that already exist; it does not change what anyone may see. **Source**: FS-RPT-06 (Rel MVP) @ FS v1.5.

**Independent Test**: As two users of the same scope, save, reopen, rename and delete personal views with charts on each list screen, and check that neither can see or open the other's views.

**Acceptance Scenarios**:

1. **Given** any list screen built on F-013's list framework, **When** a signed-in user saves the current filters under a name, **Then** the view appears in that list's views menu for that user, and choosing it later applies the same filters. **Source**: FS-RPT-06 @ FS v1.5; F-013 FR-011; F-050 FR-031.
2. **Given** a saved view, **When** the user adds a simple chart, **Then** the chart shows the number of the list's rows in each value of one column the list shows, as bars, each bar with its label and number, and its figures are also offered as a table. The chart's total equals the list's total with the same filters. **Source**: FS-RPT-06 ("a simple chart") @ FS v1.5; NFR-UX-04 @ NFR v1.5; **Proposal** P-03 (count by one column, as bars).
3. **Given** a personal view, **When** any other user, the hub administrator included, looks for it or opens its direct link, **Then** they cannot see it, open it or learn that it exists. **Source**: FS-RPT-06 ("personal") @ FS v1.5; BRU-03 ("Drafts are private to their owner", the hub's privacy pattern) @ FS v1.5; **Assumption** A-09.
4. **Given** a saved view, **When** it is reopened, **Then** its rows and chart are worked out afresh with the user's access at that moment; nothing seen earlier is kept in the view. **Source**: FS-ACC-09 @ FS v1.5; D12 @ FS v1.5.
5. **Given** a saved filter value that names a record the user may no longer open, **When** the view is reopened, **Then** that value is not applied and not shown by name, and the view says "Some saved filter values are no longer available", revealing nothing else about them. **Source**: FS-ACC-04 @ FS v1.5.
6. **Given** their own saved view, **When** the user renames or deletes it, **Then** the change takes effect for them at once. **Source**: FS-RPT-06 ("without vendor help") @ FS v1.5.

### User Story 6 - Develop against a reports mock seeded from the synthetic data pack (Priority: P1)

A hub developer, with no tenant and no internet, needs a reports mock that behaves like the reporting service for the calls the hub makes: it returns what is needed to show a report to a viewer, which rows that viewer would get, and the refresh status. It applies a copy of the row rules from its seed, so every dashboard, filter, drill-through and export can be built and tested with a known expected result.

**Source**: SIM v1.5 §5.16 Reports row ("Return what is needed to show a report to a viewer, and which rows that viewer would get; return refresh status"; state "Reports, row rules"), SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to SIM-M365-05; SYN-SEED-01 to SYN-SEED-05, SYN v1.3 §8.4 (Reports (CON-10): "Content type 27"), content type 27 ("Rows with scope and sensitivity; one rule per kind of viewer"; "Uneven spread; both scopes; at least one restricted row"); NFR-INT-09 @ NFR v1.5.

**Why this priority**: The connector cannot be built or proved until its mock exists. **Observed**: there is no reports mock in `mocks/` and no reports connector in `connectors/`, and the `sys-008` seed (pack 2.15.0) holds only one access plant (`ACCESS-018`, naming the mock personas `MOCK-TEST-PERSONA` and `MOCK-READONLY-PERSONA`) and the two fault fixtures. It holds no report rows and no row rules. **Source**: SIM-MCK-13 @ SIM v1.5.

**Independent Test**: Start all mocks with one command and no network. Read the reports mock's seed version, rows, row rules and access fields. Ask for each view's rows as each fixed test viewer. Reset and read the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the reports mock is ready within five minutes, holding its seed. **Source**: SIM-MCK-14, IT-101 @ SIM v1.5.
2. **Given** the reports mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented interface of the reporting service, so the connector needs no change between simulated and sandbox mode. **Source**: SIM-M365-01 @ SIM v1.5.
3. **Given** a seeded viewer and a report, **When** the mock is asked which rows that viewer would get, **Then** it checks the caller's token and returns only the rows the seed's row rules give that viewer, and none to a viewer with no business access. **Source**: SIM §5.16 Reports row, SIM-MCK-16 @ SIM v1.5.
4. **Given** the reports mock, **When** it is asked for refresh status, **Then** it returns the time of the last refresh and whether it succeeded, and a scenario can set the last refresh to failed. **Source**: SIM §5.16 Reports row, IT-111 @ SIM v1.5.
5. **Given** the reports seed, **When** it is inspected, **Then** it was built by script from the pack, records the pack version and is marked as simulated data. Every row carries its scope, sensitivity, responsible person, who may see it and its data class (the responsible person and who may see it as seed access fields only, never returned by the mock, SCH-03). The rows hold no hidden-field content, and the seed build fails if any free-text hidden-field value of the records seed or any planted opinion marker appears in any text the seed holds. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN v1.3; SYS-008 `data_classes` @ catalogue v2.7.0; F-019 FR-028 (the same seed-build check, the hub's pattern).
6. **Given** the reports seed, **When** its rows are counted, **Then** both scopes are present, the spread across organisations, owners and months is uneven, there is one row rule per kind of viewer, and at least one row in each scope is at Ministerial – restricted, marked as a plant. No row rule gives any viewer a restricted row, so the plant proves that no viewer ever receives one. **Source**: SYN v1.3 content type 27; Q1 option A.
7. **Given** a seed built from a different pack version, **When** the mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ SYN v1.3.
8. **Given** the seed and the pack, **When** they are compared, **Then** every row is derived from a hub record in the records seed, with the same scope and sensitivity, and the seed holds no item that is not in the pack except the two fault fixtures. **Source**: SYN-SEED-05 @ SYN v1.3; SIM-DAT-10 @ SIM v1.5.
9. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** the dates are re-based to the simulation's current time, so "last quarter" finds the rows the answer key names. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN v1.3.
10. **Given** the pack's CON-10 access plant, **When** the new pack version is built, **Then** it names two seeded hub users instead of mock personas, and the user who may see it gets its row while the other does not. **Source**: SYN v1.3 §9.6 (Access plants for mocks); SIM-MCK-16 @ SIM v1.5; **Assumption** A-10 (which two users); F-019 Story 4 scenario 9 (the same re-mapping for CON-11).
11. **Given** the mock after calls in a run, **When** it is reset, **Then** it returns to its seed state with an empty request log. **Source**: SIM-MCK-06, SIM-MCK-15 @ SIM v1.5.
12. **Given** the mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, every rule it applies, and everything the reporting service does that it leaves out. The list includes drawing reports, real row-level security, speed, the theme, export files and change notifications. **Source**: SIM-MCK-17, SIM-M365-03, SIM-M365-05, §13 ("The reports mock returns details only, not rendered reports") @ SIM v1.5.
13. **Given** the mock, **When** each of the five fault modes is switched on by the scenario engine (down; slow, with a 10-second delay; throttled, with HTTP 429 and a retry time; bad data; duplicate), **Then** the mock behaves that way for the next calls and records the mode in its log. **Source**: SIM-MCK-05, SIM-M365-02 @ SIM v1.5; F-043 A-02 (each target feature adds its mock's intake).
14. **Given** a token issued by a real identity service, **When** it is presented to the reports mock, **Then** the mock refuses it. Only tokens from the mock identity service are accepted, and the mock requires its own key or token. **Source**: SIM-M365-04, SIM-MCK-04, SIM-MCK-18, IT-102 @ SIM v1.5.
15. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the reports mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.
16. **Given** the mock during a run, **When** its status view is opened, **Then** it shows the requests received (time, viewer identifier, request identifier, report, outcome) and no row content. **Source**: SIM-MCK-07 @ SIM v1.5; **Proposal** P-02.
17. **Given** the mock, **When** a test reads every field the connector sent it, **Then** each field is recorded, and the test fails if any field's data class is one SYS-008 is not approved to receive. **Source**: SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5.
18. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is a minor increase of the pack version on the base branch when the plan starts (**Observed**: 2.15.0 on 2026-12-09, which would give 2.16.0). Every seed in `data/synthetic/seeds/` records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; **Assumption** A-04.
19. **Given** a seeded row, **When** its real-interface form and its mock-seed form are compared, **Then** they hold the same content and the same expected result. **Source**: SYN-CHK-16 @ SYN v1.3; SIM-DAT-10 @ SIM v1.5.
20. **Given** the reports seed and the pack, **When** the count test runs, **Then** for each area the number of rows in the seed equals the number of qualifying records in the pack, the two fault fixtures are left out of the counts, and the test fails if any count differs. **Source**: SYN-CHK-15, SYN-CHK-19 @ SYN v1.3.
21. **Given** the new pack version, **When** its CON-10 plants are listed, **Then** it holds at least one `FILTER-…` plant with `content: "opinion-field"` and `targetConId: "CON-10"`, and each canary whose record a report row is derived from appears in that row's text. **Source**: SYN v1.3 §9.6, SYN-CHK-17; SIM-MCK-10, SIM-CON-08 @ SIM v1.5.

### User Story 7 - Know the expected result of every report connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item in the reports seed and for each fixed test viewer, exactly what each connector test should observe. Then tests compare against ground truth, and an access test that returns too much cannot pass.

**Source**: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3.

**Why this priority**: It describes the seeded items of Story 6, and the access tests of Story 2 depend on it. **Source**: SYN-KEY-06 @ SYN v1.3.

**Independent Test**: For every reports seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any row in the reports seed, **When** its answer-key entry is read, **Then** it names the reports mock (SYS-008) and the records mock (SYS-006, for the record it is derived from) as the backends it is seeded into. It also gives every connector test that uses the row, with that test's expected result for each fixed test viewer: returned or not returned. **Source**: SYN-KEY-06 @ SYN v1.3.
2. **Given** each view, each fixed test viewer and each filter combination the tests use, **When** the answer key is read, **Then** it gives the expected figure for every area. **Source**: SYN-KEY-06 @ SYN v1.3; FS-RPT-01, FS-RPT-03 @ FS v1.5.
3. **Given** an access plant, **When** its answer-key entry is read, **Then** it names the seeded hub user who may see it and the seeded hub user who may not, never a mock persona, and the expected outcome for each. **Source**: SYN-KEY-06, §9.6 @ SYN v1.3.
4. **Given** a fault fixture, **When** its answer-key entry is read, **Then** it names the fault (duplicate or malformed) and the expected error or outcome. **Source**: SYN-KEY-06, §9.6 @ SYN v1.3.
5. **Given** a canary, a filter plant or a draft, archived or soft-deleted interaction, **When** its answer-key entry is read, **Then** it says, respectively, that no viewer who may not open the record receives the canary; that the plant's field is never received by the mock or shown in a report; or that the interaction is counted for no viewer. A seeded restricted row says it is returned to no fixed test viewer, whatever their clearance. **Source**: SYN-KEY-06, §9.6 @ SYN v1.3; FS-INT-06 @ FS v1.5; Q1 option A.
6. **Given** the answer key, **When** the hub and the reports mock are inspected, **Then** the answer key is loaded into neither. **Source**: SYN-KEY-04 @ SYN v1.3.

### User Story 8 - A clear message when the reporting service is slow, busy, broken or down (Priority: P2)

When the reporting service struggles, the person must be told plainly what happened and what to do. They must never see a half-drawn figure presented as whole, a figure counted twice, or a wait with no end, and the rest of the hub must carry on.

**Source**: SIM-CON-05, SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; FS §9.5 (Error message: "Says what happened and what to do next, in plain words") @ FS v1.5.

**Why this priority**: Faults are common with any remote service. It follows the P1 stories because it does not change what is shown. **Source**: SIM-MCK-05 @ SIM v1.5.

**Independent Test**: Switch each fault mode on in the reports mock and open a view. Observe the message, its timing, the retries in the mock's log, and that other hub screens still work.

**Acceptance Scenarios**:

1. **Given** the mock in slow mode (10-second delay), **When** a view is opened, **Then** the connector's per-attempt time limit ends the attempt, and the viewer gets the view from a retry or a "timed out" message once retries end. No partial figure is shown as whole. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM v1.5.
2. **Given** the mock throttled (HTTP 429 with a retry time), **When** a view is opened, **Then** the connector waits at least the retry time before trying again. If the retry time is longer than the connector's total wait for one request (a plan value), the viewer gets "busy, try again" at once. **Source**: SIM-M365-02, SIM-CON-05 @ SIM v1.5.
3. **Given** the mock returning a malformed reply, **When** a view is opened, **Then** nothing from that reply is shown, the viewer gets a plain message, and the failure is logged. **Source**: SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5.
4. **Given** the mock returning the same row twice, **When** a view is shown, **Then** the row is counted once. **Source**: SIM-MCK-05 (duplicate) @ SIM v1.5; NFR-INT-03 @ NFR v1.5.
5. **Given** the mock down for several calls in a row, **When** further views are opened, **Then** the connector stops calling it for a set period and the viewer is told at once that dashboards are unavailable. When the mock is back, views work again with no restart. **Source**: SIM-CON-05 @ SIM v1.5.
6. **Given** any fault, **When** the viewer uses any other hub screen, **Then** it works as before. **Source**: NFR-AVL-10 (the hub keeps working; users are told) @ NFR v1.5, by the same principle for reports; **Assumption** A-11.
7. **Given** the connector's health check, **When** the mock is down, **Then** the health check reports the reporting service as unreachable without asking for any report. **Source**: SIM-CON-04 @ SIM v1.5.

### User Story 9 - Switch mode by setting, refuse live, keep data in Australia, send nothing outside (Priority: P3)

The same connector must run against the mock, the simulation tenant and, one day, the client's reporting service, changed only by a setting. It must never be switched to live in a simulation, never be enabled against a service whose region is not recorded as Australia, and never send anything outside the client.

**Source**: SIM-MCK-08, SIM-MCK-11, IT-41, IT-42, IT-49, IT-127 @ SIM v1.5; NFR-INT-05, NFR-INT-08, NFR-INT-13, NFR-ARC-02 @ NFR v1.5; BI-13, BI-19 @ BI 1.0.

**Why this priority**: These rules guard later modes. In simulated mode, the build's only mode, Stories 1 to 8 carry the value. **Source**: NFR-INT-02 @ NFR v1.5; manifest decision 2.

**Independent Test**: Change the connector's mode setting and processing-location record and observe which modes start. Run a full scenario and inspect every mock for items addressed outside.

**Acceptance Scenarios**:

1. **Given** the connector, **When** its mode setting is changed from simulated to sandbox, **Then** it uses the sandbox address with no change to its package. **Source**: IT-41, SIM-MCK-08 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
2. **Given** a simulation environment, **When** the connector's mode is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
3. **Given** the reporting service's region is not recorded as Australia (**Observed**: SYS-008 `residency: "<confirm capacity region; must be Australia>"`), **When** the connector is set to sandbox or live, **Then** it cannot be enabled and says why. **Source**: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; OI-02.
4. **Given** the delegated permission the connector uses to reach the reporting service as the viewer, **When** it is not approved in the permission register, **Then** the connector is not used outside simulated mode. **Source**: MS-06 @ MS v2.7.0 (written for Graph scopes; applied to the reporting service's permission by the same rule, as F-019 did for CON-11); **Observed**: `graph-permission-register.yaml` v2.7.0 holds no Power BI entry; OI-01.
5. **Given** a full simulated scenario run with views, drill-throughs, exports and board packs, **When** every mock is inspected, **Then** no mock holds an item addressed to a person or organisation outside the client, and the connector called no system other than the reporting service. **Source**: IT-127 @ SIM v1.5; NFR-INT-13 @ NFR v1.5.
6. **Given** the connector's written specification, **When** it is read, **Then** it states its operations, the delegated permission it uses, the data classes it may carry, its time limits, how each error of the reporting service is handled, its modes, its processing location, and what the simulation cannot prove: real row-level security, rendering, speed, the theme and export files. **Source**: SIM-CON-02, §13 @ SIM v1.5.
7. **Given** the connector, **When** its contract file and field mapping are read, **Then** there is one contract file for the part of the reporting service's interface it uses, which the mock reads too, and one tested place that maps the service's fields to the hub's. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5.
8. **Given** the connector's tests, **When** they are listed, **Then** there are contract tests in simulated mode (sandbox runs are made by a person), one test for each of the five fault types, a data class filter test and a request identifier test. **Source**: SIM-CON-08, SIM-MCK-09, IT-40, IT-47 @ SIM v1.5.
9. **Given** a view opened from the web app, **When** the reports mock's request log is read, **Then** the same request identifier appears in the web app's call, the backend-for-frontend's log, the connector's log and the mock's log. **Source**: SIM-MCK-12, IT-47 @ SIM v1.5.

### Edge Cases

- **A viewer who belongs to two scopes** (executives and Strategy and Engagement leads): figures include `general` and `sensitive` rows from both scopes at each scope's own clearance, and no restricted row (Q1 option A). **Observed**: the seeded executive `0e5a1000-0000-5000-8000-0317821590b8` is cleared to Ministerial – restricted in Network and Sensitive in Retail-facing. **Source**: FS-ACC-03 ("A user may belong to more than one scope") @ FS v1.5.
- **A user whose access changes while a view is open**: the next request uses the access at that moment. Nothing from before is kept (Story 2 scenario 8).
- **A record moves scope or sensitivity between two views**: the next view follows the record's current scope and sensitivity.
- **An escalated risk whose flag is cleared**: it leaves the escalated-risks list on the next view (FS §8.5 step 3).
- **A figure whose drill-through would list more rows than one page**: the rows are paged, and the page total equals the figure (NFR-PERF-10 "Lists are paged" @ FS §9.8).
- **The viewer may see no row at all** (for example a new starter with no relationships yet): each area shows its empty state; nothing is shown about rows they may not see.
- **An export or board pack of a view with no rows**: the file is produced with the empty areas and the filters stated. It is still marked and logged.
- **The same record counted in two areas** (for example a risk that is also escalated): counted once in each area it belongs to.
- **A saved personal view on a list screen that a later change removes or renames**: the view stays listed for its owner with a note that its list is no longer available, and can be deleted.
- **AI switched off or unavailable**: dashboards, filters, drill-through, personal views and export work unchanged. The hub uses no AI in this feature (FR-027; Story 1 scenario 15).
- **A seed row whose source record is not in the records seed**: the seed build fails. A seed is never written by hand to fix it (SYN-SEED-01, SYN-SEED-05).

## Requirements *(mandatory)*

### Functional Requirements

**Views and areas (FS-RPT-01, FS-RPT-02)**

- **FR-001**: The hub MUST offer a Dashboards screen under Insight with three views: Board, Executive and Engager. Each signed-in user MUST land on their role's view: executives and Strategy and Engagement leads on Executive; engagers, relationship owners, approvers and data stewards on Engager. Executives MUST be able to open Executive and Board; Strategy and Engagement leads all three; the others only Engager. A user holding several roles MUST be able to open every view any of their roles opens, and lands on the first of Executive, Engager in that order that they may open. (src: FS-RPT-02, §2.1, §2.2, §9.3, §9.4 S14 @ FS v1.5; Q2 (assumed - pending review)) — Story 1 scenarios 1 to 3, 12.
- **FR-002**: The hub administrator, the compliance reviewer, UST support administrators, board report readers and users with no role MUST NOT be shown Dashboards, and every dashboard, drill-through, export and board-pack request from them MUST be refused with "not allowed" and logged. (src: FS §2.2, FS-ACC-10 @ FS v1.5; SIM v1.5 §6.2; F-006 FR-006, FR-015; NFR-SEC-L01 @ NFR v1.5; Q2 (assumed - pending review)) — Story 1 scenario 4; Story 4 scenario 7.
- **FR-003**: While Q1 is open, every view MUST show four of the five areas of FS-RPT-01, each over the rows the viewer may see, and MUST NOT show the relationship status area (the rating is `opinion`; FR-012). The areas show: key relationships (organisations, each with the number of its stakeholders, confirmed interactions and outstanding commitments in the filtered period, ordered by confirmed interactions, with no person or owner named or ranked); current risks (the number of risks with status Open, by risk level; risk rows carry no description text, only the counts and the fields FR-004 names); engagement activity (the number of confirmed interactions in each month of the filtered period); and outstanding commitments (the number of commitments not Done, in each of Open, In progress and Overdue). **Proposal** P-04 defines the last three areas, for the product owner to confirm. (src: FS-RPT-01 @ FS v1.5 (met in part, OI-09); Q1 option A; F-023 Q4 (risk status Open); FS §9.4 S8 (commitment columns Open, In progress, Overdue, Done) @ FS v1.5; DC-09 @ DC v2.4.0; Q3 (assumed - pending review)) — Story 1 scenarios 5, 7, 8.
- **FR-004**: Every view MUST show the four areas of FR-003. The Executive view MUST also list every escalated risk the viewer may open, newest escalation first, with the escalation level, the escalating role (the risk owner, or the Strategy and Engagement lead) and the date, never a person's name while Q1 is open (FR-012), until its flag is cleared with a note. The Board view MUST also list the risks escalated to the Board that the viewer may open. The Engager view MUST open with the owner filter set to Me, which the viewer can clear. (src: FS-RSK-02, §8.5 step 3 @ FS v1.5; F-023 FR-012; Q3 (assumed - pending review)) — Story 1 scenarios 6, 7.
- **FR-005**: Every view MUST filter by role, topic, organisation, owner and date. While Q1 is open, the owner filter MUST offer "Me" only (the viewer's own identity) and no other person's name. The filters MUST work together, so every figure counts only the rows that match all active filters, and the active filters MUST be stated in words with **Clear filters**. The role filter MUST match the role held on an interaction link. Filter values MUST come only from rows the viewer may see. An area with no matching row MUST show a one-sentence empty state with **Clear filters**. (src: FS-RPT-03 (met in part, OI-09), D2, BRU-01, FS-ACC-04, §9.5 @ FS v1.5; Q1 option A; F-013 FR-011) — Story 3 scenarios 1 to 5.
- **FR-006**: No report, figure, drill-through, filter value or export MUST count or show a draft, archived or soft-deleted interaction, for any viewer, its owner included. Archived and soft-deleted records of the other kinds MUST be left out in the same way. (src: FS-INT-06 @ FS v1.5; F-016 FR-022, FR-035; roadmap entry F-027; **Assumption** A-07 for the other kinds) — Story 2 scenario 7.
- **FR-007**: Selecting any figure MUST list the rows behind it, only rows the viewer may see, with the same filters, paged so the page total equals the figure. Each row MUST open its record in the hub where the hub has a screen for that kind of record, and has no link otherwise. (src: FS-PRI-03 @ FS v1.5; IT-32 @ SIM v1.5; FS §9.8 @ FS v1.5; Q3 (assumed - pending review); **Assumption** A-06) — Story 1 scenario 9.
- **FR-008**: Every view MUST state when its figures were last refreshed, in the hub's date and time format, Canberra time. If the last refresh failed, it MUST also say the figures may be out of date. (src: IT-111 @ SIM v1.5; FS §9.6 @ FS v1.5; **Proposal** P-01) — Story 1 scenario 10.
- **FR-009**: The Executive view MUST keep a place for the "Needs attention" list of FS-PRI-05, which F-025 fills. The place MUST NOT be shown until it is filled. (src: FS-PRI-05 @ FS v1.5; `features.yml` F-025; F-013 FR-011 ("a place no feature fills is not shown")) — Story 1 scenario 11.

**The access rule in reports (FS-RPT-04)**

- **FR-010**: A viewer MUST receive in any view, figure, drill-through, filter value, export or board pack only rows for records they may open in the hub, decided by F-006's one access decision (scope and sensitivity) at the moment of the request, and every figure MUST count only those rows, over `general` and `sensitive` rows only (FR-012). For the same viewer and filters, each figure MUST equal the number of matching `general` and `sensitive` records the app's own list returns. Until Q1 is widened, a viewer cleared for Ministerial – restricted therefore sees lower report figures than in the app, and FR-049 says so on screen. A record the viewer may not open MUST add nothing to any figure and leave no trace on the page. (src: FS-RPT-04, FS §4, FS-ACC-03, FS-ACC-04 @ FS v1.5; NFR-RF-01 @ NFR v1.5; BI-17 @ BI 1.0; MS-24 @ MS v2.7.0; DC-05 @ DC v2.4.0; F-006 FR-011; Q1 option A) — Story 2 scenarios 1 to 3, 12.
- **FR-011**: No view, figure, drill-through, export or board pack MUST hold any value of a hidden field (notes, sentiment, stakeholder views, relationship comment) or any planted opinion marker, for any viewer, whether or not they hold the column profile. (src: FS-ACC-05 @ FS v1.5; NFR-PRV-04 @ NFR v1.5; SYS-008 `data_classes` @ catalogue v2.7.0; DC v2.4.0 handling table (`opinion`), DC-08) — Story 2 scenario 4.
- **FR-012**: A report MUST carry only fields of a data class SYS-008 is approved to receive: `general` and `sensitive` (**Observed**, catalogue v2.7.0). The product owner decided this on 9 Dec 2026 as option A, for now: no stakeholder or owner name (`general-personal`), no relationship status rating (`opinion`) and no Ministerial – restricted row is sent to or returned by the reporting service for any viewer. Q1 stays open for the product owner, who may choose option B or C later, by change request with the catalogue and compliance changes (OI-09); until then this requirement stands. (src: NFR-INT-08 @ NFR v1.5; SYS-008 @ catalogue v2.7.0; DC v2.4.0 handling table; FS-RPT-01, FS-RPT-03, FS-RPT-04 @ FS v1.5 (met in part, OI-09); product owner decision, 9 Dec 2026, `review/spec-feedback-1.md`) — Story 1 scenario 5; Story 2 scenarios 4, 9, 12; Story 6 scenario 6.
- **FR-013**: The hub MUST reach the reporting service only through the reports connector, acting as the signed-in viewer for every call. It MUST NOT use a service identity whose results are filtered afterwards, and MUST NOT fall back to one. (src: SYS-008 `acts_as` @ catalogue v2.7.0; CON-10, SIM-CON-06 @ SIM v1.5; FS-RPT-04 **[Confirm Power BI method]**, D12, D19 @ FS v1.5) — Story 2 scenario 6.
- **FR-014**: Every view, drill-through, export and board pack request MUST give one log entry. Where records at Ministerial – restricted were left out (FR-012), the entry MUST hold the count of rows left out, never an identifier or any content of an excluded row. The hub MUST work that count out itself, from the viewer's own restricted rows among the records it may already read; the reporting service MUST NOT return them, and the count MUST NOT be shown on screen (FR-049). Where the request includes records in a scope the settings mark as ring-fenced, the entry MUST also list their identifiers, with no record content. Every export and board pack MUST also give one log entry with the user, the time, the view, the format, the filters and the record identifiers included. (src: FS-ACC-08, FS-RPT-05 @ FS v1.5; NFR-SEC-L01 @ NFR v1.5; F-006 FR-015, FR-016; DC v2.4.0 handling table; Q1 option A) — Story 2 scenario 9; Story 4 scenario 3.
- **FR-015**: The hub's own components MUST hold no copy of report rows after a request, and MUST NOT reuse rows across viewers or requests. (src: D12 ("Custom components hold no copy of business records"), FS-ACC-09 @ FS v1.5) — Story 2 scenario 8; Story 5 scenario 4.
- **FR-016**: Reports MUST be added as a surface to F-006's ring-fencing test pack and to F-043's Retail-side probe, and both MUST run in the simulated suite. A canary sweep MUST find no canary phrase in any view, drill-through or export opened by a fixed test viewer who may not open the canary's record. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; IT-32, §5.6 Retail-side system probe @ SIM v1.5; DC-05 @ DC v2.4.0; F-006 FR-011, FR-027) — Story 2 scenarios 5, 10.

**Export and board pack (FS-RPT-05, FS-RPT-07)**

- **FR-017**: Users whose role has "Export: Yes" in FS §2.2 (relationship owner, Strategy and Engagement lead, approver, data steward, executive) MUST be able to export the view they are on to Excel, Word or PowerPoint. The file MUST hold the same areas, figures and filters they see and nothing more. Engagers MUST NOT be offered dashboard export, and a direct export request from them MUST be refused with "not allowed" and logged. (src: FS-RPT-05, FS-ACC-02, §2.2 @ FS v1.5; F-006 FR-004; Q4 (assumed - pending review)) — Story 4 scenarios 1, 2.
- **FR-018**: Every exported file and board pack MUST be marked with the highest sensitivity level among the records it includes, and in simulated and sandbox mode MUST carry "SIMULATED DATA" in its footer. (src: NFR-SEC-D03 @ NFR v1.5; DC-01, DC-03 @ DC v2.4.0; SIM-DAT-09 @ SIM v1.5; roadmap X15; **Assumption** A-08) — Story 4 scenario 4.
- **FR-019**: The hub MUST send no export or board pack to anyone. The producing user receives the file. (src: NFR-INT-13 @ NFR v1.5; D20 @ FS v1.5; BI-19 @ BI 1.0) — Story 4 scenario 6.
- **FR-020**: On the Board view, executives and Strategy and Engagement leads MUST be able to produce the board pack in one action: one PowerPoint file holding the Board view's areas with the current filters, marked and logged as FR-014 and FR-018 say. Board report readers MUST NOT sign in to receive it. (src: FS-RPT-07 @ FS v1.5; SIM v1.5 §6.2; Q2, Q4 (assumed - pending review)) — Story 4 scenarios 5, 7.

**Personal filters and charts (FS-RPT-06)**

- **FR-021**: On every list screen built on F-013's list framework, a signed-in user MUST be able to save the current filters as a named personal view and reopen it from that list's views menu. A later list screen built on the framework MUST get the same ability without change to this feature. (src: FS-RPT-06, §9.8 @ FS v1.5; F-013 FR-011; F-050 FR-031) — Story 5 scenario 1.
- **FR-022**: A personal view MAY have a simple chart: the number of the list's rows in each value of one column the list shows, as labelled bars, with its figures also offered as a table. The chart's total MUST equal the list's total with the same filters. (src: FS-RPT-06 @ FS v1.5; NFR-UX-04 @ NFR v1.5; **Proposal** P-03) — Story 5 scenario 2.
- **FR-023**: A personal view MUST be visible to, and usable by, only its owner, who MAY rename and delete it. Its rows and chart MUST be worked out afresh with the owner's access each time it is opened. A saved filter value naming a record the owner may no longer open MUST NOT be applied or shown by name, and the view MUST say "Some saved filter values are no longer available". (src: FS-RPT-06, BRU-03, FS-ACC-04, FS-ACC-09 @ FS v1.5; **Assumption** A-09) — Story 5 scenarios 3 to 6.

**Look, accessibility and resilience of the screens**

- **FR-024**: The Dashboards screen, its charts and the personal-view charts MUST follow the hub's current theme and its chart palettes. The theme file for reports kept in the reporting service MUST be built from the same design tokens, so changing brand needs settings only (SCH-02). (src: FS §9.2 ("Tokens ... applied to the web app, the Power BI theme"), §9.8 ("Power BI uses a theme file built from the same tokens") @ FS v1.5; NFR-UX-07 @ NFR v1.5; MS-25 @ MS v2.7.0; F-010, F-050 FR-010 (chart palettes "documented for F-025 and F-027"), F-052 theme version 3) — Story 1 scenario 13.
- **FR-025**: Every view, drill-through and chart MUST meet WCAG 2.1 AA, work by keyboard with a visible focus indicator, never use colour as the only signal, offer each chart's figures as a table, and follow the responsive rules of FS §9.7 (desktop ≥ 1200 px, tablet 768–1199 px, phone < 768 px). (src: NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-05, NFR-UX-06 @ NFR v1.5; FS §9.7 @ FS v1.5) — Story 1 scenario 14; Story 5 scenario 2.
- **FR-026**: When the reporting service is slow, throttled, broken or down, the viewer MUST get a plain message saying what happened and what to do, never a partial figure shown as whole and never a row counted twice. Every other hub screen MUST keep working. (src: FS §9.5 @ FS v1.5; SIM-CON-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; **Assumption** A-11) — Story 8.
- **FR-027**: Dashboards, filters, drill-through, personal views, export and the board pack MUST work unchanged when AI is switched off or unavailable. Nothing the hub does in this feature MUST use AI. (src: FS-AIG-06 ("With AI off, capture, register and dashboards still work") @ FS v1.5; NFR-AVL-10 @ NFR v1.5; IT-123 @ SIM v1.5) — Story 1 scenario 15.
- **FR-028**: Standard dashboards MUST render within 10 seconds (NFR-PERF-04). In this feature it is checked only by quick checks of the Dashboards page in simulated mode, with a small number of loads and a planted-delay test that proves the check fails when a reply is slow. The full measurement with the real service and security applied is the end-to-end pass of WVR-PERF-01 and the sandbox suite. (src: NFR-PERF-04 @ NFR v1.5; WVR-PERF-01 (compensating controls); SIM v1.5 §13) — Story 1 scenario 17; SC-012.

**Reports connector (CON-10)**

- **FR-029**: The reports connector MUST offer three business operations: get what is needed to show a report to a viewer; get the rows a viewer would get for a report with given filters; and read refresh status. It MUST also offer the shared interface of every connector: a health check, a list of its operations and the shared list of errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). It MUST offer no operation that changes anything in the reporting service or reaches any other system, and MUST use F-002's connector framework. (src: CON-10 ("Gets the details needed to show a report to a viewer; reads refresh status"), §5.16 Reports row, SIM-CON-04 @ SIM v1.5; SYS-008 `purpose` @ catalogue v2.7.0) — Story 6 scenarios 3, 4; Story 8 scenario 7.
- **FR-030**: The connector MUST set a time limit on each call, retry with growing waits, honour the retry time the service gives, stop calling the service for a set period when it keeps failing, and never return a partial or malformed reply as whole or the same row twice. When a retry time is longer than its total wait for one request (a plan value), it MUST return "throttled" at once. (src: SIM-CON-05, SIM-M365-02, SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5) — Story 8 scenarios 1 to 5.
- **FR-031**: The connector MUST have a written specification stating its operations, the delegated permission it uses, the data classes it may carry, its time limits, how each error of the reporting service is handled, its modes, its processing location, and what the simulation cannot prove (real row-level security, rendering, speed, the theme, export files). (src: SIM-CON-02, §13 @ SIM v1.5) — Story 9 scenario 6.
- **FR-032**: The connector MUST have one contract file for the part of the reporting service's interface it uses, which the reports mock MUST read too, and one tested place that maps the service's fields to the hub's. (src: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5) — Story 9 scenario 7.
- **FR-033**: The connector MUST have contract tests run in simulated mode (and in sandbox mode, run by a person), a test for each of the five fault types (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate), a data class filter test and a request identifier test. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, IT-40, IT-47 @ SIM v1.5) — Story 9 scenario 8.
- **FR-034**: The connector MUST run in simulated, sandbox and live modes chosen by one setting, with the same code. The live setting MUST be refused in every simulation environment, and no connector is set to live by this feature. The connector MUST NOT be enabled in sandbox or live mode while the reporting service's processing location is not recorded as Australia, or while its delegated permission is not approved in the permission register, and MUST say why. (src: SIM-MCK-08, SIM-MCK-11, IT-41, IT-42, IT-49 @ SIM v1.5; NFR-INT-02, NFR-INT-05, NFR-INT-08, NFR-ARC-02 @ NFR v1.5; MS-06 @ MS v2.7.0; AGENTS.md "Never") — Story 9 scenarios 1 to 4.
- **FR-035**: The connector MUST reach no system other than the reporting service, and nothing in this feature MUST send anything to a person or organisation outside the client. (src: NFR-INT-13 @ NFR v1.5; IT-127 @ SIM v1.5; BI-19 @ BI 1.0) — Story 9 scenario 5.
- **FR-036**: One request identifier MUST be carried from the web app through the backend-for-frontend and the connector to the reports mock, and appear in each one's log. (src: SIM-MCK-12, IT-47 @ SIM v1.5) — Story 9 scenario 9.
- **FR-037**: The delegated permission the connector uses MUST be recorded in its specification and MUST NOT be used outside simulated mode until a person approves it in the permission register. (src: MS-06 @ MS v2.7.0; OI-01) — Story 9 scenario 4.

**Reports mock (SIM §5.16)**

- **FR-038**: A reports mock MUST exist before the connector is built. It MUST return what is needed to show a report to a viewer (details only, never a drawn report), the rows that viewer would get under its seed's row rules, and refresh status, which a scenario can set to failed. It MUST offer the five fault modes switched by F-043's scenario engine, a request log tests can read, a reset to its seed state, and a status view that shows no row content. (src: SIM §5.16 Reports row, §13, SIM-MCK-05 to SIM-MCK-07, SIM-MCK-13, SIM-MCK-15, SIM-M365-02 @ SIM v1.5; F-043 A-02; **Proposal** P-02) — Story 6 scenarios 3, 4, 11, 13, 16.
- **FR-039**: The reports mock MUST check the caller's token, accept only tokens from the mock identity service, and require its own key or token. It MUST return only rows the caller may see under the seed's access fields, and no row to a caller with no business access. (src: SIM-MCK-04, SIM-MCK-16, SIM-MCK-18, SIM-M365-04, IT-102 @ SIM v1.5) — Story 6 scenarios 3, 14.
- **FR-040**: The reports mock MUST use the same addresses, field names, paging and error format as the documented interface of the reporting service for the calls it copies. It MUST carry its own version and the version of the interface it copies, and its description MUST list every rule it applies and everything the reporting service does that it leaves out. (src: SIM-M365-01, SIM-M365-03, SIM-M365-05, SIM-MCK-17, §13 @ SIM v1.5) — Story 6 scenarios 2, 12.
- **FR-041**: The reports mock MUST start with all other mocks from one command, with no tenant and no internet access, and be ready within five minutes. It MUST record every field it receives, MUST never be deployed to a client environment or hold real data, and MUST live in a folder apart from connector code. (src: SIM-MCK-02, SIM-MCK-10, SIM-MCK-14, SIM-MCK-18, SIM-CON-10, IT-101 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5) — Story 6 scenarios 1, 15, 17.

**Seed and answer key**

- **FR-042**: The pack generator MUST build the reports seed (`sys-008`, SYS-008) by script from content type 27: report rows derived from the pack's hub records that the four areas count (organisations, stakeholder counts, confirmed interactions with their links, roles and topics, commitments, risks with their level and status, and their escalations as level, escalating role and date, but no risk description text, no assessment, no person name and no owner name, as Q1 option A decides), and one row rule per kind of viewer (each scope at each clearance, for `general` and `sensitive` rows only, and no rows for the kinds with no business access). No row rule gives any viewer a restricted row. A seed is never written by hand. The seed MUST record the pack version and be marked as simulated data, and the mock MUST refuse a seed from another version. Every row MUST carry its scope, sensitivity, the identifier of its responsible person (never a name), who may see it and its data class; the responsible person and who may see it are seed access fields only, never returned by the mock or held by the reporting service, because SYS-008 does not receive `general-personal`; the hub works out the "Me" filter from its own records read as the viewer (SCH-03, DEC-F027-05). The seed MUST hold both scopes, an uneven spread across organisations, owners and months, and at least one row at Ministerial – restricted in each scope, kept only as a plant that proves no viewer receives it, and marked so. It MUST hold no draft, archived or soft-deleted interaction and no hidden-field content, and the build MUST fail if any free-text hidden-field value of the records seed or any planted opinion marker appears in any text it holds. Dates MUST be offsets from T, re-based at start. The seed MUST hold no item that is not in the pack except the two fault fixtures, and every row MUST be derived from a record in the records seed with the same scope and sensitivity. (src: SYN-SEED-01 to SYN-SEED-05, content type 27, §8.4 Reports row, SYN-TIM-01 @ SYN v1.3; SIM-MCK-15, SIM-MCK-16, SIM-DAT-10 @ SIM v1.5; FS-INT-06 @ FS v1.5; F-019 FR-028 (seed-build check pattern)) — Story 6 scenarios 5 to 9.
- **FR-043**: The new pack version MUST hold, for CON-10: the access plant `ACCESS-018` re-mapped to two seeded hub users (A-10), never mock personas; every canary whose record a report row is derived from, carried into that row's text so the sweep of FR-016 can find it; at least one `FILTER-…` plant with `content: "opinion-field"` and `targetConId: "CON-10"` whose planted opinion marker sits in a hidden field of a record a report row is derived from; and the two fault fixtures `FAULT-SYS-008-DUPLICATE` and `FAULT-SYS-008-MALFORMED` (**Observed** in pack 2.15.0), left out of every volume count. (src: SYN v1.3 §9.6, SYN-CHK-17, SYN-CHK-19; SIM-MCK-10, SIM-CON-08 @ SIM v1.5; **Observed**: `FILTER-013` for CON-11 is the pattern; any new marker phrase is written at build time under WVR-002, manifest decision 4) — Story 6 scenarios 10, 21; Story 2 scenarios 4, 5.
- **FR-044**: A test MUST compare, per area, the number of rows in the reports seed with the number of qualifying records in the pack, with the fault fixtures excluded, and fail if they differ. (src: SYN-CHK-15, SYN-CHK-19 @ SYN v1.3) — Story 6 scenario 20; SC-010.
- **FR-045**: For every item in the reports seed, the answer key MUST record the backends it is seeded into (SYS-008, and SYS-006 for its source record) and every connector test that uses it, with that test's expected result for each fixed test viewer (A-05). For each view, viewer and filter combination the tests use, it MUST give the expected figure for every area. For an access plant it names the seeded hub user who may see it and the one who may not. For a fault fixture it names the fault and the expected error. For a canary, a filter plant or a draft, archived or soft-deleted interaction it states that no unentitled viewer receives it, that the field is never received or shown, or that it is counted for no viewer. For a restricted plant row it states that no fixed test viewer receives it. The answer key MUST be loaded into neither the hub nor the mock. (src: SYN-KEY-04, SYN-KEY-06, §9.6 @ SYN v1.3) — Story 7 scenarios 1 to 6.
- **FR-046**: Because extending the generator gives a new pack version, every seed in `data/synthetic/seeds/` MUST be re-derived by script from it in the same change and record the new version, and every existing mock's start-up test MUST pass against its re-derived seed. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; **Assumption** A-04) — Story 6 scenario 18.
- **FR-047**: Each seeded row MUST have the same content and expected result in its real-interface form and its mock-seed form, so a person can run the same report tests in the sandbox over the same pack loaded into the simulation tenant. (src: SYN-CHK-16, SYN-PRN-09 @ SYN v1.3; SIM-DAT-10 @ SIM v1.5) — Story 6 scenario 19; Story 2 scenario 11.

**Simulated mode**

- **FR-048**: In simulated mode, the Dashboards screen MUST draw each view's areas from the rows the reports mock returns for the viewer, with the same filters, drill-through and export as in sandbox and live mode, and MUST label the page "Simulated data". In sandbox and live mode it draws the views the same way from the rows the reporting service returns for the viewer, with no embedded report and no direct call from the web app (SCH-01, DEC-F027-04; NFR-INT-06). (src: SIM v1.5 §13 ("The reports mock returns details only, not rendered reports"); FS §9.4 S14 @ FS v1.5; Q5 (assumed - pending review)) — Story 1 scenario 16.

**Restricted records left out**

- **FR-049**: Every view, drill-through, export and board pack MUST state "Restricted records are not included in reports", in the same words for every viewer whatever their clearance, and MUST NOT show any count, name or sign of an excluded record. (src: Q1 option A, product owner decision 9 Dec 2026; FS-ACC-04 @ FS v1.5) — Story 2 scenario 12.

### Non-Functional Requirements

- **NFR-001**: Standard dashboards render within 10 seconds, using the access method chosen for FS-RPT-04 (FR-028). Measured in this feature only by quick checks; the full measurement is the WVR-PERF-01 end-to-end pass and the sandbox suite. (src: NFR-PERF-04 @ NFR v1.5; WVR-PERF-01)
- **NFR-002**: The reports mock is ready within five minutes of the one start command, with no network. (src: SIM-MCK-14, IT-101 @ SIM v1.5)
- **NFR-003**: No report data is processed outside Australia: the connector cannot be enabled against a target not recorded as Australia (FR-034). (src: NFR-ARC-02, NFR-INT-08 @ NFR v1.5; BI-13 @ BI 1.0)
- **NFR-004**: The simulated suite for this feature passes with no Microsoft tenant and no external system. (src: NFR-INT-09 @ NFR v1.5)
- **NFR-005**: Every view, drill-through and chart meets WCAG 2.1 AA, and text contrast is at least 4.5:1 (3:1 for large text and interface parts). (src: NFR-UX-01, NFR-UX-03 @ NFR v1.5)

### Key Entities

- **Dashboard view**: one of Board, Executive and Engager; holds the four areas (FR-003), the extra list for its view (FR-004) and the active filters. Holds no stored rows.
- **Area**: a part of a view showing figures for one of the four FS-RPT-01 subjects reports carry while Q1 is open, over the viewer's rows.
- **Report row**: one row the reporting service holds for a hub record, with the record's scope, sensitivity and data class (its responsible person and who may see it are seed access fields only, SCH-03). Derived from Dataverse records; never a system of record (D12).
- **Row rule**: the rule that decides which report rows a kind of viewer receives (scope and clearance), a copy of the hub's access rule.
- **Refresh status**: when the report data was last refreshed, and whether it succeeded.
- **Export**: a file (Excel, Word or PowerPoint) of the view a viewer is on, with its sensitivity marking, and its log entry.
- **Board pack**: the export of the Board view produced in one action, as one PowerPoint file.
- **Personal view**: a named set of filters on one list screen, with an optional simple chart, owned by one user and private to them.
- **Reports seed item**: a report row, a row rule, an access plant, a filter plant or a fault fixture in the `sys-008` seed.
- **Answer-key entry**: for each reports seed item, the backends it is seeded into and each connector test's expected result per fixed test viewer; for each view, viewer and filter set, the expected figures.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every fixed test viewer, 100% of rows returned by every view, drill-through and export are for records that viewer may open, and 0 rows are outside their scope or clearance.
- **SC-002**: For every fixed test viewer and every filter combination the tests use, 100% of dashboard figures equal the answer key's figures and the count the app's own list gives with the same filters over `general` and `sensitive` rows only. A viewer cleared for Ministerial – restricted sees lower report figures than in the app until Q1 is widened, and the difference is stated on screen (SC-014).
- **SC-003**: 0 canary phrases appear in any view, drill-through or export opened by a fixed test viewer who may not open the canary's record.
- **SC-004**: 0 hidden-field values and 0 planted opinion markers appear in any view, drill-through, export or board pack, for any viewer, and 0 such values are received by the reports mock.
- **SC-005**: 0 draft, archived or soft-deleted interactions are counted or shown in any report, for any viewer.
- **SC-006**: Each role lands on its own view in 100% of sign-ins, and 100% of dashboard requests from the hub administrator, the compliance reviewer, UST support administrators, board report readers and users with no role are refused and logged.
- **SC-007**: 100% of exports and board packs are logged and marked with their highest sensitivity level and, in simulated mode, "SIMULATED DATA"; 100% of export attempts by engagers are refused; a board pack takes 1 action and gives 1 file.
- **SC-008**: 0 personal views are visible to any user other than their owner, and every personal-view chart total equals its list total.
- **SC-009**: With AI switched off, 100% of dashboard, filter, drill-through, personal-view and export functions tested still work.
- **SC-010**: The reports mock is ready within 5 minutes of one command with no network; per area, the seed's row count equals the pack's count of qualifying records with fault fixtures excluded; 100% of reports seed items have an answer-key entry.
- **SC-011**: For each of the 5 fault modes, 100% of view requests end in a plain message or a correct view within the connector's limits, and every other hub screen tested in the same run still works.
- **SC-012**: In the quick check, the Dashboards page renders within 10 seconds for each view in simulated mode, and the planted-delay test fails as it should.
- **SC-013**: In a full scenario run, 0 items addressed outside the client are held by any mock, and 0 calls from the connector reach a system other than the reporting service.
- **SC-014**: 100% of views, drill-throughs, exports and board packs state "Restricted records are not included in reports" in the same words for every viewer, and 0 restricted rows reach any viewer.

## Assumptions

Listed with owners in "Assumptions and proposals" below: A-01 to A-12, P-01 to P-04, and open items OI-01 to OI-09. Words that name how a part is built (backend-for-frontend, contract file, theme file, embedded report) come from the SIM baseline; how each is built is for the plan.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| FS-RPT-01 | FS v1.5 | Met in part (Q1 option A) | FR-003, FR-012; Story 1 scenarios 5, 8 | Four of five areas; no relationship status area and no names while Q1 is open. Baseline change request OI-09 (product owner) |
| FS-RPT-02 | FS v1.5 | Covered | FR-001, FR-002, FR-004; Story 1 scenarios 1 to 4, 7 | Role-to-view mapping is Q2 |
| FS-RPT-03 | FS v1.5 | Met in part (Q1 option A) | FR-005; Story 3 scenarios 1 to 5 | Owner filter offers "Me" only. Baseline change request OI-09 (product owner) |
| FS-RPT-04 | FS v1.5 | Covered (simulated); evidence in sandbox | FR-010 to FR-016, FR-039, FR-049; Story 2 scenarios 1 to 12 | **[Confirm Power BI method]** and O13 are sandbox proof (OI-03; IT-18, IT-32, NFR-INT-11) |
| FS-RPT-05 | FS v1.5 | Covered | FR-014, FR-017, FR-018, FR-019; Story 4 scenarios 1 to 4, 6 | Export rights per Q4 |
| FS-RPT-06 | FS v1.5 | Covered | FR-021 to FR-023; Story 5 scenarios 1 to 6 | Excel export of lists is F-033 (FS-MIG-06) |
| FS-RPT-07 | FS v1.5 | Covered, as decided | FR-020; Story 4 scenarios 5, 7 | **[Confirm: Board log-in]** and FS O5 stay with the client (OI-04); packs only per SIM §6.2 (Q2) |
| FS-RSK-02 | FS v1.5 | Met in part for the dashboard part (Q1 option A) | FR-004; Story 1 scenario 6 | Escalated risks are listed with level, escalating role and date. "Who" is met only as a role, never a person's name, while Q1 is open. The flag itself is F-023. Baseline change request OI-09 (product owner) |
| FS §8.5 step 3 | FS v1.5 | Met in part for the dashboard part (Q1 option A) | FR-004; Story 1 scenario 6 | - |
| FS-PRI-05 | FS v1.5 | Partial (place only) | FR-009; Story 1 scenario 11 | The highlighted list and thresholds are F-025 (OI-07) |
| FS-PRI-03 | FS v1.5 | Pattern only | FR-007 | Priority map itself is F-025 |
| FS-INT-06 | FS v1.5 | Covered for reports | FR-006; Story 2 scenario 7 | AI part is F-028 |
| FS-AIG-06 | FS v1.5 | Covered for dashboards | FR-027; Story 1 scenario 15; SC-009 | Hands back F-019's "dashboards" part |
| FS-ACC-02 | FS v1.5 | Covered for report export | FR-017; Story 4 scenario 2 | - |
| FS-ACC-03, FS-ACC-04 | FS v1.5 | Covered for reports | FR-010; Story 2 scenarios 1 to 3 | Rules are F-006's |
| FS-ACC-05 | FS v1.5 | Covered for reports | FR-011; Story 2 scenario 4 | Strictest form: no hidden field in reports for anyone; the status rating is out while Q1 is open |
| FS-ACC-08 | FS v1.5 | Covered for reports | FR-014; Story 2 scenario 9; Story 4 scenario 3 | Log itself is F-006, F-008 |
| FS-ACC-09 | FS v1.5 | Covered for reports | FR-015, FR-023; Story 2 scenario 8 | The mover is F-009 |
| FS-ACC-10 | FS v1.5 | Covered | FR-002 | - |
| FS §2.1 (Board report reader), §2.2 | FS v1.5 | Covered | FR-001, FR-002, FR-017, FR-020 | O5 stays with the client |
| FS §3 (Power BI embedded) | FS v1.5 | Covered in part (SCH-04) | FR-013, FR-048 | Power BI is the reporting service and is read as the viewer; the views are drawn by the hub, not embedded, because NFR-INT-06 rules out the direct call (DEC-F027-04). FS-RPT-04's **[Confirm Power BI method]** stays OI-03 |
| FS §9.2, §9.8 (Power BI theme, personal filters) | FS v1.5 | Covered | FR-021, FR-024 | - |
| FS §9.3, §9.4 S14, §9.5, §9.6, §9.7 | FS v1.5 | Covered | FR-001, FR-005, FR-008, FR-025, FR-026 | - |
| FS §12 BR-18, BR-20 | FS v1.5 | Covered | FR-001 to FR-023 | - |
| D2, BRU-01, BRU-03, D12, D19, D20 | FS v1.5 | Covered | FR-005, FR-013, FR-015, FR-019, FR-023 | - |
| FS O5, O13 | FS v1.5 | Open with the client | - | OI-04, OI-03 |
| CON-10 (connector inventory row) | SIM v1.5 §3.2 | Covered | FR-013, FR-029 to FR-037; Stories 8, 9 | - |
| SYS-008 | catalogue v2.7.0 | Covered, `data_classes` kept as is (Q1 option A) | FR-012, FR-013, FR-034 | `data_classes` stays `general`, `sensitive` while Q1 is open (OI-09); `residency` placeholder is OI-02; `purpose` names no export (OI-06) |
| SIM §5.16 Reports row | SIM v1.5 | Covered | FR-038 to FR-041; Story 6 | - |
| SIM-MCK-01 to SIM-MCK-18 | SIM v1.5 | Covered for the reports mock | FR-032 to FR-036, FR-038 to FR-042 | SIM-MCK-03 (Power Platform custom connector route) not used: a code connector |
| SIM-M365-01 to 05 | SIM v1.5 | Covered | FR-030, FR-038 to FR-040; Story 6 scenarios 2, 12 to 14 | SIM-M365-03: the mock lists change notifications as left out |
| SIM-M365-06 | SIM v1.5 | Out of scope | - | Correcting a mock after a sandbox difference is a release-candidate step, F-036 |
| SIM-CON-01 to SIM-CON-10 | SIM v1.5 | Covered | FR-013, FR-029 to FR-037, FR-041 | SIM-CON-09 certification is a person's step before live |
| SIM §13 Power BI row | SIM v1.5 | Covered | FR-031, FR-040, FR-048; Story 2 scenario 11 | Sandbox proof by a person |
| SIM §6.2 Board report reader | SIM v1.5 | Covered | FR-002, FR-020 | - |
| SIM §5.6 Retail-side system probe; §8 step 11 | SIM v1.5 | Covered for reports | FR-016; Story 2 scenario 10 | The showcase itself is F-036 |
| SIM-DAT-06, SIM-DAT-09, SIM-DAT-10 | SIM v1.5 | Covered | FR-016, FR-018, FR-042, FR-047 | - |
| SIM-DIR-01 to SIM-DIR-05 | SIM v1.5 | Not applicable (decided at plan, SCH-04) | Governance flags | No direct call in this feature (DEC-F027-04); SIM-DIR-03's general rule (the web app reaches no connector target) stays F-013's existing test |
| IT-18 | SIM v1.5 | Covered (simulated); evidence in sandbox | FR-010, FR-011; Story 2 scenarios 1, 4, 11 | Sandbox run by a person |
| IT-32 | SIM v1.5 | Covered (simulated); evidence in sandbox | FR-016, FR-043; Story 2 scenario 5 | Sandbox run by a person |
| IT-111 | SIM v1.5 | Covered | FR-008, FR-013, FR-029; Story 1 scenario 10; Story 2 scenario 6 | - |
| IT-40 to IT-42, IT-47, IT-49 | SIM v1.5 | Covered | FR-033, FR-034, FR-036; Story 9 | IT-40 sandbox half by a person |
| IT-48 | SIM v1.5 | Covered in form for CON-10 | FR-033, FR-043 | IT-48 names the reporting-tool mock (CON-26); the CON-10 data class filter test follows SIM-CON-08 |
| IT-43 to IT-46 | SIM v1.5 | Not applicable (decided at plan, SCH-04) | - | The plan lists no direct call (DEC-F027-04) |
| IT-101, IT-102 | SIM v1.5 | Covered | FR-039, FR-041; Story 6 scenarios 1, 14 | - |
| IT-123 | SIM v1.5 | Covered for dashboards | FR-027 | - |
| IT-127 | SIM v1.5 | Partial | FR-019, FR-035; Story 9 scenario 5 | Reports part; full run F-036 |
| IT-14 | SIM v1.5 | Partial | FR-004 | Dashboard part; notification F-032; end to end F-036 |
| IT-03 | SIM v1.5 | Partial | FR-015; Story 2 scenario 8 | Mover is F-009 |
| IT-90 | SIM v1.5 | Out of scope | - | Load test, F-036 (WVR-PERF-01) |
| SIM A10 | SIM v1.5 | Applied | Scope | "Reporting tools" other than Power BI are CON-26, not this feature |
| SYN v1.3 content type 27 | SYN v1.3 | Covered | FR-042; Story 6 scenarios 5, 6 | The restricted row is a plant that reaches no viewer (Q1 option A) |
| SYN §8.4 Reports row | SYN v1.3 | Covered | FR-042 | - |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 | Covered | FR-042, FR-046; Story 6 scenarios 5 to 9, 18 | - |
| SYN-SEED-06 | SYN v1.3 | Not applicable here | - | It is the assistant seed's rule; met by F-019. The `sys-009` seed is only re-derived here (FR-046) |
| SYN-KEY-06, SYN-KEY-04 | SYN v1.3 | Covered | FR-045; Story 7 | - |
| SYN §9.6 plants (canaries, access plants, filter plants, fault fixtures) | SYN v1.3 | Covered for CON-10 | FR-043, FR-045 | - |
| SYN-CHK-15, 16, 17, 19 | SYN v1.3 | Covered | FR-043, FR-044, FR-047 | - |
| SYN-TIM-01, SYN-PRN-09 | SYN v1.3 | Covered | FR-042, FR-047 | - |
| SYN §12 coverage row FS-RPT | SYN v1.3 | Covered | FR-042 | "Uneven spread; trends; both scopes" |
| NFR-PERF-04 | NFR v1.5 | Covered by quick checks | FR-028; SC-012 | Full measurement: WVR-PERF-01 end-to-end pass and sandbox |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | Covered for reports | FR-010, FR-016 | Release re-runs F-036 |
| NFR-INT-01 to 03, 05, 08 to 13 | NFR v1.5 | Covered | FR-030, FR-033 to FR-035, FR-038 to FR-041 | - |
| NFR-INT-06 | NFR v1.5 | Covered (decided at plan, SCH-04) | FR-048; Governance flags | No direct call: an embedded report's result needs the hub's access rules (DEC-F027-04) |
| NFR-ARC-02 | NFR v1.5 | Covered | FR-034 | - |
| NFR-SEC-L01, NFR-SEC-D03 | NFR v1.5 | Covered | FR-002, FR-014, FR-018 | - |
| NFR-PRV-04 | NFR v1.5 | Covered for reports | FR-011 | - |
| NFR-UX-01, 03 to 07 | NFR v1.5 | Covered | FR-024, FR-025; NFR-005 | - |
| NFR-AVL-10 | NFR v1.5 | Covered for dashboards | FR-026, FR-027 | - |
| BI-13, BI-17, BI-19 | BI 1.0 | Covered | FR-010, FR-019, FR-034 | - |
| MS-06, MS-24, MS-25 | MS v2.7.0 | Covered | FR-010, FR-024, FR-037 | - |
| DC-01, DC-03, DC-05, DC-08, DC-09 | DC v2.4.0 | Covered | FR-003, FR-010, FR-011, FR-018 | - |
| Manifest decision 2 | BASELINE-MANIFEST | Applied | FR-034 | Simulated mode only; nothing set live |
| Manifest decision 4 (WVR-002) | BASELINE-MANIFEST | Applied | FR-043; Governance flags | Any new synthetic text is written at build time by the coding agent; no AI in the hub or mock |
| NFR-PERF-10 (lists paged, FS §9.8) | NFR v1.5 | Covered for drill-through | FR-007; Edge cases | - |
| Roadmap: F-023 hand-off (escalated risks), F-013/F-050 slots, F-016 removed interactions | `docs/roadmap.md` | Covered | FR-004, FR-006, FR-009, FR-021 | - |
| Roadmap X15 (simulated-data watermark on exports) | `docs/roadmap.md` | Covered for F-027's exports | FR-018 | F-030, F-033 carry theirs |
| Roadmap "Revocation proof for leavers" (proposed) | `docs/roadmap.md` | Out of scope | - | A proposed differentiator, not in FS §6.12 and not decided; listed for the product owner (OI-08) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Executive | Lands on Executive; opens Board; exports; produces the board pack | Their scopes and clearances (both scopes in the pack) |
| Strategy and Engagement lead | Lands on Executive; opens all three views; exports; produces the board pack | Their scopes and clearances |
| Engager, relationship owner, approver, data steward | Land on Engager; save personal views on lists; relationship owners, approvers and data stewards export | Their scope and clearance |
| Board report reader | Receives the board pack from a person; never signs in for it | None in the hub |
| Hub administrator, compliance reviewer, UST support administrator | No dashboards; refused and logged | None for business records (F-006 FR-006; FS-ACC-10) |
| Hub developer and test author | Build against the reports mock; read the answer key | Synthetic data only |
| A person running the sandbox suite | Runs IT-18 and IT-32 against the real reporting service | Simulation tenant accounts only |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Report row: organisation name | `public`; not carried (SCH-03): SYS-008 is approved for `general` and `sensitive` only, so the hub shows the name from its own read as the viewer | Not carried | No |
| Report row: counts, dates, topics, interaction type, risk and commitment status | `general` | Derived | No |
| Report row: risk description, state of play | Not carried: risk rows hold no description text (FR-003) | Not carried | No |
| Report row: stakeholder and owner names | `general-personal`; not in reports while Q1 is open (FR-012) | Not carried | Yes (invented people) |
| Report row: relationship status rating | `opinion` in F-005's model; not in reports while Q1 is open (FR-012) | Not carried | Yes |
| Report row: any record at Ministerial – restricted | `restricted`; in the seed as a plant only, returned to no viewer (FR-012, FR-042) | Seed plant only | Possibly |
| Hidden fields (notes, sentiment, stakeholder views, relationship comment) | `opinion`; never in reports | Existing; excluded | Yes |
| Personal view (name, filters, chart column) | `general`; a filter naming a person is `general-personal` | New | Owner is a hub user |
| Export and board-pack files | Highest class of their content | New (not stored by the hub) | May name invented people |
| Export and restricted-read log entries | `security` | Existing event types (F-006, F-008) | Names the user |
| Reports seed and answer-key entries | Synthetic, per row class | Generated by script | Invented people only |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-008 Power BI | CON-10 | In, read as the viewer | What is needed to show a report; the rows that viewer would get with filters; refresh status | `general`, `sensitive` (catalogue); wider only by a later Q1 decision and change request (OI-09) | MVP (not set live here; simulated only) |
| SYS-006 Dataverse | CON-08 | Read as the user | The app's own list counts for the same viewer and filters (comparison in tests); personal views, if the plan keeps them there (A-12) | Per record | MVP (existing connector, F-005) |
| SYS-011 Security monitoring | CON-13 | Out (through F-008's event path) | Export and restricted-read log entries; refused requests | `security` | MVP (existing connector, F-008) |
| SYS-010 Microsoft 365 audit and labels | CON-12 | Not used (SCH-04, DEC-F027-12): the export file is marked in its content and properties and is never stored by the hub | — | — | — |
| SYS-001 Entra ID (identity mock) | none called | Token from the mock identity service | The viewer's identity and groups on each call | `security` | Existing (F-004) |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-PERF-04 | Dashboards render within 10 seconds; quick checks here, full pass under WVR-PERF-01 |
| NFR-RF-01, NFR-RF-04 | Reports are a ring-fenced surface and join the test pack |
| NFR-INT-02, 03, 05, 08 to 13 | Modes, resilience, data class and location filter, mocks, evidence from real services, nothing outside |
| NFR-INT-06 | Decided at plan: no direct call, so no embedded report (SCH-04, DEC-F027-04) |
| NFR-ARC-02 | Australia only |
| NFR-SEC-L01, NFR-SEC-D03 | Exports and refusals logged; exports classified |
| NFR-PRV-04 | Opinion fields never in reports |
| NFR-UX-01, 03 to 07 | Accessibility, contrast, colour, keyboard, responsive, one theme for the app and reports |
| NFR-AVL-10 | Dashboards work with AI off |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Dashboards, drill-through, exports, the board pack and personal-view charts. Personal views are stored per user, so the plan names where they live and treats them as an access-controlled surface (A-12). Ring-fencing and residency assessment (D14) before G3; reports join the ring-fencing test pack and the Retail-side probe (FR-016, DC-05). |
| Scores, ranks, profiles or records opinion about a person | Yes | No person is ranked (key relationships are by organisation, Q3), and, under Q1 option A, no relationship status area (classed `opinion` in F-005) and no person name is shown in any report. Privacy and automated-decision assessment (D12) before G3, repeated if Q1 is widened; `REG-004` is a candidate for the compliance owner (DC-09). |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-008 / CON-10 (new connector and mock); SYS-006 / CON-08, SYS-011 / CON-13 and possibly SYS-010 / CON-12 (existing). A connector specification (D11) for CON-10; the reports mock is built before the connector. |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-008 is `status: baseline`. Nothing is set to live; outside simulated mode, enabling is also blocked until the region is recorded (OI-02) and the permission approved (OI-01). |
| The web app would call a service directly, not through the backend-for-frontend | No (changed at plan, SCH-01) | The plan decided OI-05: no embedded report and no direct call in any mode, because an embedded report's result needs the hub's access rules, which NFR-INT-06 does not allow (DEC-F027-04, ADR-F027-01). IT-43 to IT-46 therefore do not apply. |
| Sends anything to a person or system outside the organisation | No | Exports and the board pack go only to the user who produces them; the hub sends nothing (FR-019). |
| Adds an AI behaviour, source or agent | Yes (build time only) | No AI runs in the hub or the reports mock (FR-027). Any new synthetic text the pack needs (for example the CON-10 planted opinion marker, FR-043) is written by the build's coding agent under waiver WVR-002 (manifest decision 4), so the E09 check for agent-written pack content applies before G3, as for F-019 and F-023. No hub AI approval (NFR-AI-11, NFR-AI-12) is triggered. |
| Adds a licence, service or usage charge | Yes | Power BI viewing rights (LIC-005, `held: to_confirm`) for sandbox and live. Simulated mode adds no charge. Cost model (D13) at plan (OI-06). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design), `REG-004` (automated decision-making transparency, To confirm). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002's connector and mock frameworks, F-003's generator and answer key, F-004's mock identity, F-005's records, F-006's access decision, logs and ring-fencing test pack, F-008's security event path, F-009's movers, F-013's list framework, F-016's interaction status, F-023's escalated-risks list, F-043's scenario engine and Retail-side probe, and the F-050 to F-052 theme are reused; none is rebuilt. **Observed**: each has a spec folder in this checkout. | Tech lead | G3 |
| A-02 | Assumption | Placeholder scopes (Network, Retail-facing) and the default sensitivity levels apply until FS O3 is decided. | Compliance owner | Before client release (G7) |
| A-03 | Assumption | Sandbox runs (IT-18, IT-32, IT-40 sandbox half) are made by a person. | Tech lead | G5 |
| A-04 | Assumption | The new pack version is a minor increase of the base branch's pack version when the plan starts (the pattern of F-007 and F-019). | Product owner | G3 |
| A-05 | Assumption | The plan's first task verifies each of these ten identifiers against `seeded-hub-users.json` (or the new pack's successor file) before any test relies on them. The fixed test viewers are seeded hub users in pack 2.15.0, chosen to cross every boundary. (1) Network engager, General, holds the column profile: `0e5a1000-0000-5000-8000-716cdfc6d2b0`. (2) Network engager, Ministerial – restricted, holds the column profile: `0e5a1000-0000-5000-8000-52ba8824e709`. (3) Retail-facing engager, General: `0e5a1000-0000-5000-8000-c47f46ebfaf4`. (4) Executive, both scopes at Ministerial – restricted, no column profile: `0e5a1000-0000-5000-8000-1c38d549135e`. (5) Executive, both scopes at General: `0e5a1000-0000-5000-8000-b5d7d13fff4a`. (6) Strategy and Engagement lead, both scopes at Ministerial – restricted: `0e5a1000-0000-5000-8000-c1f688450c64`. (7) Board report reader: `0e5a1000-0000-5000-8000-c6f83a031727`. (8) Hub administrator: `0e5a1000-0000-5000-8000-3e7f5db32526`. (9) Compliance reviewer: `0e5a1000-0000-5000-8000-f9a4ed7cf098`. (10) UST support administrator: `0e5a1000-0000-5000-8000-4a5479298150`. **Observed** in `seeded-hub-users.json`. If the new pack version changes an identifier, the plan names the replacement of the same kind at G3. | Tech lead; security lead | G3 |
| A-06 | Assumption | Drill-through from a figure to its rows is part of every view, because IT-32 sweeps "drill-through" and FS-PRI-03 sets the hub's "select to open" pattern. | Product owner | G2 |
| A-07 | Assumption | Archived and soft-deleted records of every kind, not only interactions, are left out of reports, as F-016 FR-035 does for interactions. | Product owner | G2 |
| A-08 | Assumption | An export is a document, so NFR-SEC-D03 requires its classification. How the marking or label is applied (in the file, through CON-12, or both) is a plan matter. | Architect; compliance owner | G3 |
| A-09 | Assumption | "Personal" in FS-RPT-06 means private to the owner, as BRU-03 makes drafts private; no sharing of personal views is built. | Product owner | G2 |
| A-10 | Assumption (most restrictive) | `ACCESS-018` is re-mapped to two seeded hub users: visible to the Network engager cleared to Ministerial – restricted (`0e5a1000-0000-5000-8000-52ba8824e709`) and hidden from the Retail-facing engager cleared to General (`0e5a1000-0000-5000-8000-c47f46ebfaf4`). The plant's row is a Network row at Sensitive. | Tech lead; security lead | G3 |
| A-11 | Assumption | NFR-AVL-10 names AI failures; this spec applies the same principle to the reporting service: when it fails, the rest of the hub keeps working and users are told. | Product owner | G2 |
| Q2 to Q5 | Defaults applied (assumed - pending review) | See Clarifications and `clarifications-pending.md`. | Product owner | G2 |
| A-12 | Assumption | A personal view is stored per user, so it is itself a surface. The plan names where it lives (D12: custom components hold no business records) and treats it as access-controlled: readable only by its owner, assessed under D14, and in the ring-fencing test pack. | Architect; security lead | G3 |
| Q1 | Decided as the interim: option A (product owner, 9 Dec 2026); still open for options B or C | Data classes a report may carry. Reports carry `general` and `sensitive` only. B or C later, by change request with the catalogue and compliance changes (OI-09). | Product owner (as security lead and compliance owner) | Later, by change request |
| P-01 | Proposal | Each view states when its figures were last refreshed, and warns when the last refresh failed (FR-008). | Product owner | G2 |
| P-02 | Proposal | The reports mock's status view shows no row content (FR-038), as F-007 and F-019 did. | Tech lead | G3 |
| P-04 | Proposal | What the areas show (FR-003): current risks = Open risks by level; engagement activity = confirmed interactions per month; outstanding commitments = not Done, in Open, In progress and Overdue. No approved source defines them. | Product owner | G2 |
| P-03 | Proposal | A "simple chart" is the count of the list's rows by one shown column, as labelled bars with a table twin (FR-022). | Product owner | G2 |
| OI-01 | Open item for a person | The permission register holds no Power BI entry (**Observed**, `graph-permission-register.yaml` v2.7.0). The security lead records the delegated permission CON-10 uses; until then the connector runs in simulated mode only (FR-034, FR-037). The register is human-owned. | Security lead; architect | Before the first sandbox run (record and approve) |
| OI-02 | Open item for a person | SYS-008 `residency` is a placeholder (`<confirm capacity region; must be Australia>`). A person records the capacity region; the connector refuses sandbox until it is recorded as Australia. The catalogue is human-owned. | Architect | Before sandbox use |
| OI-03 | Open item for a person | FS-RPT-04 **[Confirm Power BI method]** and FS O13 (access method and its effect on the 10-second target). The catalogue already says "signed-in user, so row-level security applies". The proof is a sandbox run of IT-18, IT-32 and NFR-PERF-04 by a person. | UST architecture | Before pilot (F-036) |
| OI-04 | Open item for a person | FS O5 and FS-RPT-07 **[Confirm: Board log-in]** stay with the client. This build follows SIM §6.2 "Packs only" (Q2). | Product owner (with client) | Before client release |
| OI-05 | Decided at plan (SCH-04) | Whether showing the embedded report is a direct call from the web app (NFR-INT-06, SIM-DIR-01 to 05, IT-43 to IT-46). **Decided at plan**: no embedded report and no direct call (DEC-F027-04); the catalogue owner is asked to reword SYS-008's `pattern` (plan OI-F027-01). | Architect | G3 |
| OI-06 | Open item for a person | LIC-005 Power BI viewing rights (`held: to_confirm`). The cost model at plan states the quantity and class; simulated mode costs nothing. CON-10's catalogue `purpose` names no export; **the plan produces no export through CON-10** (the hub writes the files, DEC-F027-12), so the catalogue part needs no change (SCH-04). | Cost owner | G3 |
| OI-07 | Open item for a person: roadmap line | **Proposal**, text for `docs/roadmap.md` at the next replanning, added to the F-025 entry: "(review: fills F-027's 'Needs attention' place on the Executive view with FS-PRI-05's highlighted list.)" | Product owner | Next replanning |
| OI-09 | Open item for a person: baseline change request | FS-RPT-01 (no relationship status area; no names in key relationships), FS-RPT-03 (owner filter by person) and FS-RSK-02 ("who escalated it" shown as a role, not a name) are met in part under Q1 option A. The product owner raises a baseline change request for all three, and decides later whether to widen SYS-008 (option B or C) by change request with the catalogue and compliance changes. | Product owner | Request before G3; widening decision later |
| OI-08 | Open item for a person | The roadmap's proposed "Revocation proof for leavers" names F-027 as its carrier. It is not in FS §6.12 and is not built here; the product owner decides whether to keep it and where. | Product owner | Next replanning |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Dashboard, view, area, report, drill-through, export, board pack, personal view, refresh status | **Proposed** for the glossary owner (**Observed**: `glossary.yaml` 2.2.0 holds no reporting terms); names taken from FS v1.5 §6.12, §9.4 and SIM v1.5 §5.16 |
| Scope, sensitivity, column profile, hidden field, responsible person | **Proposed** for the glossary owner; names taken from FS v1.5 §4 and FS-DM-08 |
| Reports mock, reports seed, row rule, access plant, canary, filter plant, fault fixture, answer key | **Proposed** for the glossary owner; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

Hashes taken on 2026-12-09 in this checkout (**Observed**). `check_gate.py --baseline` passed on 2026-12-09, so the five baseline hashes match the manifest.

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-027 brief, 2026-12-09 | Not a file |
| `features.yml` (F-027, F-025 entries) | Draft backlog | `3b3e0837f49a` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.5.0 (1.6.0 proposed in file) | `b181f3125d7d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/business-intent.md` | 1.0 | `4062d4989d2c` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `14193be7f1d5` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/licence-consumption-register.yaml` | Unversioned | `edae012c8463` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | Approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | Unversioned | `91a1c1d7b4cf` |
| `docs/roadmap.md` (F-027 entry, X15, revocation proof) | Unversioned | `35a3439e59ca` |
| `specs/005-record-store-connector-and/data-model.md` (Assessment classes, observed only) | F-005 plan | `867e12f0f8bb` |
| `specs/006-access-model/spec.md` (FR-004, FR-006, FR-011, FR-015, FR-016, FR-027) | F-006 spec | `96fd3dc3aafd` |
| `specs/013-record-screens-framework/spec.md` (FR-011 places) | F-013 spec | `46d06b2158a4` |
| `specs/016-interaction-history/spec.md` (FR-022, FR-035) | F-016 spec | `5e899892bce6` |
| `specs/019-assistant-connector-and-ai/spec.md` (format and seed-build pattern) | F-019 spec | `8ab43460ad0d` |
| `specs/023-risk-and-escalation-register/spec.md` (FR-012, Q4) | F-023 spec | `48f3da5ac64c` |
| `specs/050-design-system-and-modern/spec.md` (FR-010, FR-031) | F-050 spec | `ea5835680ebf` |
| `data/synthetic/seeds/sys-008.json` (observed only) | Pack 2.15.0 | `ac56d1e42781` |
| `data/synthetic/generated/plants.json` (observed only) | Pack 2.15.0 | `07d3d6baeb98` |
| `data/synthetic/generated/seeded-hub-users.json` (observed only) | Pack 2.15.0 | `7c550b20aef5` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
