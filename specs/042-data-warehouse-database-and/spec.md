# Feature Specification: Data Warehouse, Database and Reporting Tool Connectors

**Feature Branch**: `sdd/F-042`

**Created**: 2026-12-04

**Status**: Draft, revised after spec feedback 1 and spec feedback 2 (2026-12-04), for review at G2

**Input**: User description: "Feature F-042 - Data warehouse, database and reporting tool connectors. Create the feature with --number 42 --short-name data-warehouse-database-and. Describe WHAT is wanted and why, never how it is built. Brief: Connectors CON-24, CON-25 and CON-26 with their mocks (SIM sections 5.10 to 5.12). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Live use. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-04. A choice marked **Decided (FB1)** is the written decision in `review/spec-feedback-1.md` (coordinator agent acting for the product owner under the overnight delegation of 4 December 2026); the product owner, architect and compliance owner may widen it later by change request. Spec feedback 2 (`review/spec-feedback-2.md`) repeats the same decision text word for word (**Observed**: the two files differ only in their heading), so every **Decided (FB1)** label also stands for feedback 2. Feedback 2 also asks that every finding of the independent review (`reviews/spec-review.md`, now at pass 2) be applied, with "the most restrictive option" for anything it does not decide; those choices are labelled **Assumption** (A-07 to A-09).

**Names used**: "warehouse connector" is CON-24 (target SYS-016, Data warehouse); "database connector" is CON-25 (target SYS-025, Database); "reporting connector" is CON-26 (target SYS-026, Reporting tool other than Power BI). Each target is a generic stand-in until a real product is named (**Source**: assumption A7 @ SIM v1.5; FS open item O19). The placeholder record scopes are Network, Retail-facing and hub-wide (the pack also has a scope for a record spanning both, Network-and-Retail-facing; **Observed** in `data/synthetic/generated/pack.json`, pack 2.5.0), and the sensitivity levels are General, Sensitive and Ministerial – restricted (**Source**: FS-ACC-03, FS-ACC-04 @ FS v1.5; **Observed** in `data/synthetic/seeds/sys-006.json`).

## Clarifications

### Session 2026-12-04 (specify, no person available)

Five questions had no answer in an approved source. Each was raised in `clarifications-pending.md` with options and a recommended default.

### Session 2026-12-04 (spec feedback 1)

The written decision in `review/spec-feedback-1.md` settles Q1 to Q5 and two new questions raised by the independent review (Q6, Q7). Each answer below is **Decided (FB1)**.

- Q1: The integration catalogue approves no data class for SYS-016, SYS-025 or SYS-026 (`data_classes: []`). What may each connector send or read? → **Decided (FB1)**: option A, fail closed. Each connector reads its target's approved classes from the catalogue; with an empty list it sends no field and reads no field, and a load, query or push is refused with "not allowed" before any call is made. This applies in simulated mode too: the integration console's sample call for CON-24, CON-25 or CON-26 is refused, and the console shows "blocked: no approved data class (OI-01)"; that refusal is the observable behaviour. The load, read and push behaviour is proven in tests that give the target a test-only approved list of `general` only; that test list is never read in a running environment. `prohibited` and `restricted` fields are never sent, whatever the catalogue says (**Source**: data classification handling table). `opinion` fields are never sent either (**Proposal** for the compliance owner; see FR-012). The catalogue is human-owned and this feature does not edit it; filling it is OI-01.
  - **Effect on manifest decisions 2 and 3** (**Source**: `BASELINE-MANIFEST.md` "Decisions for this build" #2, #3): decision 2 (connectors and mocks for all 26 backends in the pilot, in simulated mode) is met: the three connectors and mocks are built. Decision 3 (the integration console added "so that every connector, including those no product function uses yet, can be seen working in simulated mode") is **NOT met for CON-24, CON-25 and CON-26 until OI-01 is done**. OI-01 is a dependency of the integration console feature (F-047), owned by the architect and the compliance owner. The product owner must accept this shortfall against decision 3 (OI-04).
  - **P-01 in simulated mode**: a mock's processing location counts as not recorded until the catalogue records it, so under FR-018 a connector pointed at a mock is also not enabled until OI-01 records a location. Tests that prove the connector working set a test-only recorded location in Australia next to the test-only `general` list, never read in a running environment (**Assumption** A-04).
- Q2: Who is the "audience" of a report, and where is it decided which rows they may see? → **Decided (FB1)**: option A. Each report in the reporting tool has a recorded audience: the scopes it covers and the highest sensitivity level it may show. The hub decides which rows the audience may see, using the same scope and sensitivity rules as the app, before it asks the reporting connector to send them; the connector holds no access rule of its own (CF-04) and applies the data class filter only. For the one executive report in the seed, the audience is the Network scope at General.
- Q3: What starts a warehouse load or a report push? → **Decided (FB1)**: option A. A load or push runs when the hub asks for it (a test, a person running a sample call, or a later feature). No schedule is created in this feature, because no functional requirement asks for one yet (FS open item O19). A load covers the hub records changed since a point the caller gives. SIM section 5.10 says the warehouse mock is "Reached by: A scheduled load through a code connector"; that schedule is **deferred**, carried by the background service of F-012 when a feature needs it.
- Q4: How large are the three seeds? → **Decided (FB1)**: option A, with the warehouse seed stated by scope and sensitivity level. The warehouse seed holds a row for every interaction, commitment and risk of the pack at General or Sensitive level, from both the Network and Retail-facing scopes; Ministerial – restricted records are present only as records the filter must exclude, each marked in the answer key as never received; the pack's 4 warehouse filter plants (restricted records and opinion fields, SYN section 9.6) are present the same way; plus 2 fault fixtures. "`general`" is a field data class, not a record property; a row from a Sensitive record carries only its fields of approved classes. The database seed holds 300 project and site reference rows (the SYN section 8.3 pilot volume), some retired, and 2 fault fixtures; the reporting seed holds the rows for one executive report from both the Network and Retail-facing scopes, the pack's 4 reporting filter plants and 2 fault fixtures. Counts other than 300, 4 and 2 are read from the pack, not fixed here. The pack's Network-and-Retail-facing and hub-wide records are not in the warehouse seed (**Assumption** A-08, spec feedback 2 session).
  - **Changed by Decided (PF1)**: the Retail-facing records, in the warehouse and the reporting seeds, are present only as records that must never be received, as are records holding an opinion value; "from both scopes" describes what the seeds hold, not what is sent.
- Q5: What makes a warehouse load safe to re-run? → **Decided (FB1)**: option A. Every load has a load identifier chosen by the hub, and every row has its source record identifier. Re-sending the same load identifier replaces that load's rows instead of adding to them, so a re-run after a failure part way leaves one row per source record. The hub reconciles each load by comparing the row count and checksum it sent with what the warehouse reports, and records the result.
- Q6 (raised by the independent review): Do the app's ring-fence rules apply to reference rows read through the backend-for-frontend? → **Decided (FB1)**: option A. The backend-for-frontend applies the app's scope and sensitivity rules to each reference row before returning it, so a user is given only the reference rows their scope and sensitivity allow (for example, a Retail-facing user is not given a Network-only row). The reference read is a ring-fencing surface in FR-030. Reference data is not treated as hub-wide. The compliance owner may later decide that some reference data is not ring-fenced (by change request).
- Q7 (raised by the independent review): Under which identity does CON-25 read reference data for a signed-in user's page (US2)? → **Decided (FB1)**: US2 reads act as the signed-in user (**Source**: SIM-CON-06 "A connector shall act as the signed-in user wherever a user is present"; NFR-SEC-A11 "Work with no user present shall use a service identity"). This feature adds no service identity. The conflict with SIM section 3.2, which lists CON-25 as acting as "The service" with the reason "CON-21 to CON-26: Scheduled reads and approved loads", is recorded as open item OI-03 with both texts, owned by the architect, due before any feature runs a read or load with no user present. The D11 connector specification for each of CON-24, CON-25 and CON-26 states that the identity for work with no user present is not yet decided (OI-03).

### Session 2026-12-04 (spec feedback 2)

Feedback 2 restates the decision of feedback 1, already applied above, and asks that every finding in `reviews/spec-review.md` be applied. Pass 2 of that review raised one blocking and three worth-fixing findings that feedback 2 does not decide. Each is settled by feedback 2's rule "apply the most restrictive option and record it as an assumption":

- Review pass 2, blocking (whose records a load or push carries) → **Assumption** A-07: a load contains only the records the person who asks for it may see, and a push only the rows that are both in the report's audience and visible to that person. The load and push tests run as the pack's seeded executive cleared to Sensitive in Network and Sensitive in Retail-facing (`seeded-hub-users.json` holds only Network and Retail-facing clearances and no hub-wide clearance, so the executive is named by those two; **Observed** in `data/synthetic/generated/seeded-hub-users.json`, pack 2.10.0, persona key `executive`; corrected at plan stage under the G2 approval note, item 2). A second test runs as a seeded person with less access. The answer key gives the expected rows for each load test and requesting person (FR-001, FR-009, FR-029, US1-1, US1-10, US3-1, US3-7, SC-014).
- Review pass 2, worth fixing 1 → the SYS-001 touchpoint row now says the mock identity service issues the signed-in person's tokens (no service tokens), matching Q7.
- Review pass 2, worth fixing 2 → **Assumption** A-08: the decided Q4 text ("from both scopes") is kept as written. The warehouse seed holds Network and Retail-facing records only. The pack's Network-and-Retail-facing and hub-wide records (**Observed**: 1 and 23 items in pack 2.5.0, of all kinds) are not in the warehouse seed, and the count test fails if one appears. This is the more restrictive option: fewer records are copied to the warehouse mock, and a person's decision is not widened. Widening it to the other scopes would need a change request. The reporting seed is unchanged (**Source**: SYN section 8.3, "Rows from both scopes").
- Review pass 2, worth fixing 3 → **Assumption** A-09: the backend-for-frontend's own filter (FR-007a) is also proven with rows that reach it which the user must not be given. In this test the database mock's own access filter is switched off by a test-only scenario. The test fails if FR-007a is missing (US2-12).

### Session 2026-12-08 (plan feedback), for re-approval at G2

The product owner's decisions at the plan gate (`review/plan-feedback-1.md`, repeated in `plan-feedback-2.md`), labelled **Decided (PF1)**. Each narrows what leaves the hub.

- **Ring-fenced records are not sent.** The data classification standard (higher authority than this spec) treats any record in a ring-fenced scope as `restricted`, not sent to a connector target. Retail-facing rows are **not** loaded or pushed. This changes Q4 and FR-026: those rows stay in the warehouse and reporting seeds only as records that must never be received.
- **A load and a push are exports**: the person needs the export right (an engager exports only their own records), the export and any restricted read are logged, nothing is sent if the log cannot be written, and more than 500 rows raises the bulk alert.
- **A record holding an opinion value is not sent at all.**
- **A push is always a full snapshot.**

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load hub rows into the client's data warehouse, with scope and sensitivity, and prove the load (Priority: P1)

A client data team that keeps its own enterprise data warehouse needs the hub to load rows about interactions, commitments and risks into it, each row carrying its scope, sensitivity, source record and load time, so the warehouse can apply the same access rules as the hub and every reported number traces back to a hub record. The load must never carry a restricted record or an opinion field, must be safe to run again, and must be checked: the row count and checksum the warehouse reports must match what was sent.

**Source**: CON-24, SIM section 5.10, IT-66, IT-81, assumption A8 @ Integration Simulation Specification v1.5; D12 @ Functional Specification v1.5; NFR-INT-07, NFR-INT-08 @ Non-Functional Specification v1.5; DS-11 to DS-16 @ Data stores, warehouse and reporting standard v2.7.0.

**Why this priority**: The warehouse is the one target of the three that receives copies of hub records, so it is where a leak of restricted or opinion data, or a silent double count, would do most harm. **Source**: SIM section 5.10 ("Proves"); DS-13.

**Independent Test**: In simulated mode, with a test-only approved list of `general` for SYS-016 (Q1), run a load of seeded hub records through the warehouse connector to the warehouse mock, read the load back, and compare rows, count and checksum with the answer key.

**Acceptance Scenarios**:

1. **Given** seeded interactions, commitments and risks, the test-only approved list `general`, and the load asked for by the pack's seeded executive cleared to Sensitive in both Network and Retail-facing, **When** the hub runs a load, **Then** every row the warehouse mock receives carries a scope, a sensitivity level, its source record identifier and its load time, and the set of rows matches the answer key's expected rows for that load test and that requesting person; it holds no Retail-facing row, and no record of a kind whose opinion fields that person cannot read. **Source**: SIM section 5.10, IT-66 @ SIM v1.5; DS-12, DS-15. **Decided (FB1)** (Q1, Q3); **Decided (PF1)**; **Assumption** A-07 (the requesting person).
2. **Given** a row with no scope or no sensitivity level, **When** a load includes it, **Then** that row is not sent, the load result names it by its source record identifier as refused, and the other rows are loaded. **Source**: DS-12 @ Data stores standard v2.7.0; SIM section 5.10.
3. **Given** the warehouse's data class filter plants (restricted records and opinion fields placed among the rows), **When** a load runs, **Then** none of them is received by the warehouse mock, the connector logs each field it dropped as its field name, its data class and its record identifier only, never its value, and the test that reads the mock's received fields fails otherwise. **Source**: SIM section 5.10, SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; SYN section 9.6 (Data class filter plants) @ SYN v1.3; DS-13; CF-09; handling table ("Logs" column) and DC-08 @ Data classification standard v2.4.0.
   A test reads the connector's log after the load and fails if any dropped field's value (including the planted canary text) appears in it. **Decided (FB1)** (log content).
   Under A-07, a load asked for by the seeded executive cleared to Sensitive never reaches the connector's own filter with a Ministerial – restricted record: the requester's access removes it first. So the connector's own filter is tested in two further cases: the load is also asked for by a seeded executive cleared to Ministerial – restricted in both Network and Retail-facing, whose access lets the restricted records through to the connector; and the 4 warehouse filter plants are given to the warehouse connector directly. In both cases the warehouse mock receives no restricted record and no opinion field, and the test fails otherwise. **Source**: G2 approval note, item 1 (2026-12-05); **Assumption** A-07.
   A record holding an opinion value is left out whole, not only its opinion field, and where the person cannot read the opinion fields of a kind of record, no record of that kind is sent. **Decided (PF1)**.
4. **Given** a completed load, **When** the hub reads its status, **Then** it gets the status, the row count and the checksum, compares them with the count and checksum of what it sent, records the result, and reports a mismatch as a failed reconciliation. **Source**: SIM section 5.10 ("row counts reconcile"), IT-66 @ SIM v1.5; DS-14. **Decided (FB1)** (Q5).
5. **Given** a load already completed, **When** the same load is run again, **Then** the warehouse mock holds one row per source record for that load, not two, and the count and checksum still reconcile. **Source**: SIM section 5.10 ("a load can be re-run without duplicates") @ SIM v1.5; DS-14. **Decided (FB1)** (Q5).
6. **Given** a load that fails part way (the warehouse mock goes down after some rows), **When** the load is run again after recovery, **Then** there are no duplicate rows and the count and checksum reconcile. **Source**: IT-81 @ SIM v1.5; NFR-INT-03 @ NFR v1.5. **Decided (FB1)** (Q5).
7. **Given** the catalogue as it stands, with no approved class for SYS-016, in any environment including simulated mode, **When** a load is asked for (by a test with no test-only list, by a person's sample call, or by the integration console), **Then** it is refused with "not allowed" before any call reaches the warehouse mock, the mock's request log shows nothing received, and the reason given to the caller is "blocked: no approved data class (OI-01)". **Source**: NFR-INT-08, NFR-INT-13 @ NFR v1.5; IA-16; SYS-016 `data_classes` @ integration-catalogue.yaml v2.7.0. **Decided (FB1)** (Q1).
8. **Given** a load has run, **When** the hub's own stores are inspected, **Then** the hub keeps no copy of the loaded rows; it keeps only the load identifier, the count, the checksum and the reconciliation result. **Source**: D12 @ FS v1.5; assumption A8 @ SIM v1.5; CF-04. **Decided (FB1)** (Q5).
9. **Given** the warehouse connector's list of operations, **When** it is read, **Then** it offers a load and a load-status read only, and no way to read rows back out of the warehouse. **Source**: CON-24 ("Loads rows with scope and sensitivity; checks the load"), SIM section 5.10 interface @ SIM v1.5.
10. **Given** a load asked for by a seeded person cleared only to General in the Network scope, **When** the hub runs it, **Then** the warehouse mock receives only Network rows at General, and no Retail-facing, Network-and-Retail-facing, hub-wide or Sensitive row, matching the answer key's expected rows for that person; the test fails if any other row is received. A person whose export right covers only their own records loads only those; a person with no export right is refused; the export is logged before anything is sent, and nothing is sent if it cannot be logged. **Source**: SIM-CON-06 @ SIM v1.5; NFR-SEC-A11, NFR-RF-01, NFR-SEC-L01, NFR-SEC-D05 @ NFR v1.5; FS-ACC-02, FS-ACC-03, FS-ACC-04, FS-ACC-08 @ FS v1.5; DS-19. **Decided (PF1)**; **Assumption** A-05, A-07.

---

### User Story 2 - Read reference data from a client database, page by page, with named queries only (Priority: P1)

A hub user on a screen that needs a list of projects and sites from a client database needs the hub to read that reference data page by page, through the backend-for-frontend, acting as that user, using only named queries with parameters, never free text, and without keeping a copy. The user is given only the reference rows their scope and sensitivity allow. When the database is slow, the backend-for-frontend must still answer quickly, with the reference data marked "not available", so the page that shows it (a later feature's) can load.

**Source**: CON-25, SIM section 5.11, SIM-CON-06, SIM-MCK-16, IT-67, IT-82, assumption A8 @ SIM v1.5; NFR-INT-07, NFR-PERF-02, NFR-SEC-A11, NFR-RF-01 @ NFR v1.5; D12 @ FS v1.5; DS-07. **Decided (FB1)** (Q6, Q7).

**Why this priority**: It is the one connector of the three a user's page waits on, and the one that could open the client database to an arbitrary query. **Source**: SIM section 5.11 ("Proves"); DS-07.

**Independent Test**: In simulated mode, with the test-only approved list `general` for SYS-025 (Q1), read a seeded reference table to the end page by page and run each named query through the backend-for-frontend; then try a free-text query and a slow database.

**Acceptance Scenarios**:

1. **Given** the database mock seeded with 300 reference rows, **When** a signed-in user's request reads a reference table, **Then** the rows come back one page at a time, each page with a cursor for the next, until the last page, and together they are exactly the seeded rows of that table that the answer key says this user may see, with retired entries marked as retired. **Source**: SIM section 5.11, IT-67 @ SIM v1.5; SYN section 8.3 (Database row) @ SYN v1.3. **Decided (FB1)** (Q4).
2. **Given** a named query in the connector's list of named queries, **When** it is run with parameters of the declared kinds, **Then** the result matches the answer key for those parameters. **Source**: SIM section 5.11, IT-67 @ SIM v1.5; DS-07.
3. **Given** a request carrying free query text, an unknown query name, or a parameter that is not declared for the query, **When** it is sent, **Then** the connector refuses it with "bad data" before any call reaches the database mock; and if such a request reaches the database mock by any other route, the mock refuses it too. **Source**: SIM section 5.11 ("named queries with parameters only; no free-text query") @ SIM v1.5; DS-07.
4. **Given** the database mock in slow mode (10-second delay), **When** a signed-in user's request for reference data reaches the backend-for-frontend, **Then** the backend-for-frontend answers within 1.5 seconds for 95% of requests, with the reference data marked "not available". **Source**: IT-82, SIM-MCK-05 @ SIM v1.5; NFR-PERF-02 ("Standard pages shall load within 3 seconds for 95% of requests") @ NFR v1.5. **Proposal** P-05 (the 1.5-second budget and the backend-for-frontend's own 1-second limit on the database call; see FR-007). The page itself is a later feature's, so IT-82 is partial here.
5. **Given** reference data has been read, **When** the hub's own stores, caches and logs are inspected, **Then** no copy of the reference rows is held; each read goes to the database again. **Source**: SIM section 5.11 ("no copy of the data kept by the hub") @ SIM v1.5; D12 @ FS v1.5; CF-04.
6. **Given** the database connector's list of operations, **When** it is read, **Then** it offers paged reads and named queries only, and no operation that writes to the database. **Source**: CON-25 ("Reads reference data page by page"); SYS-025 note "read-only" @ integration-catalogue.yaml v2.7.0.
7. **Given** a request to the backend-for-frontend for reference data with no signed-in user, **When** it arrives, **Then** it is refused with "not signed in" and nothing is read from the database. **Source**: SIM section 5.11 ("Reached by backend-for-frontend and a code connector") @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5.
8. **Given** the catalogue as it stands, with no approved class for SYS-025, **When** reference data is asked for, **Then** the backend-for-frontend answers "not available", gives the reason "blocked: no approved data class (OI-01)", and no call reaches the database mock. **Source**: NFR-INT-08 @ NFR v1.5; IA-16. **Decided (FB1)** (Q1).
9. **Given** seeded reference rows in the Network scope only and a signed-in Retail-facing user, **When** that user's request reads the reference table or runs a named query, **Then** the backend-for-frontend does not give the user any Network-only row, and the test fails if one is returned; a Network user given the same request receives those rows. **Source**: NFR-RF-01 @ NFR v1.5; FS-ACC-03, FS-ACC-04 @ FS v1.5; SIM-MCK-16 @ SIM v1.5. **Decided (FB1)** (Q6).
10. **Given** a reference row above the signed-in user's sensitivity level, **When** that user's request reads it, **Then** the backend-for-frontend does not return it. **Source**: NFR-RF-01 @ NFR v1.5; FS-ACC-04 @ FS v1.5. **Decided (FB1)** (Q6).
11. **Given** a signed-in user's reference read, **When** the call from the database connector reaches the database mock, **Then** it carries a token for that user from the mock identity service, not a service identity, and the mock returns only rows that user may see by the seed's access rules. **Source**: SIM-CON-06, SIM-MCK-16, SIM-M365-04 @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5. **Decided (FB1)** (Q7).
12. **Given** the database mock's own access filter switched off by a test-only scenario, so that Network-only rows and rows above the user's sensitivity level reach the backend-for-frontend, **When** a signed-in Retail-facing user at General reads the reference table or runs a named query, **Then** the backend-for-frontend gives the user none of those rows, and the test fails if FR-007a's filter is missing. The scenario is never available outside simulated mode. **Source**: NFR-RF-01 @ NFR v1.5; FS-ACC-03, FS-ACC-04 @ FS v1.5; SIM-MCK-18 @ SIM v1.5 (a mock is never deployed to a client). **Assumption** A-09 (the test-only scenario; independent review pass 2).

---

### User Story 3 - Send report rows only for the report's audience, and read the report's status (Priority: P2)

A client reporting team that uses a reporting tool other than Power BI needs the hub to send the data rows for a report, but only the rows that the report's audience may see by scope and sensitivity, and never a hidden field; and needs the hub to read whether the report is ready and where it is. A malformed reply from the reporting tool must be rejected and reported, and the hub must carry on.

**Source**: CON-26, SIM section 5.12, IT-68, IT-83, assumption A10 @ SIM v1.5; FS-RPT-04 @ FS v1.5; NFR-INT-07, NFR-AVL-11 @ NFR v1.5; DS-17.

**Why this priority**: Reports must respect the same access rules as the app (FS-RPT-04); a report that shows another scope's numbers breaks the ring-fence. It ranks after Stories 1 and 2 only because the rows sent are fewer. **Source**: FS-RPT-04; NFR-RF-01.

**Independent Test**: In simulated mode, with the test-only approved list `general` for SYS-026 (Q1), push the seeded executive report's rows, which come from both scopes, and read which rows the reporting mock received; read the report status; switch the mock to bad-data mode.

**Acceptance Scenarios**:

1. **Given** the seeded executive report with audience Network at General, seeded rows from both the Network and Retail-facing scopes, and the push asked for by the pack's seeded executive cleared to Sensitive in both scopes, **When** the hub pushes the report's rows, **Then** the reporting mock receives every Network General row and no Retail-facing row and no row above General, matching the answer key for that push and that requesting person. **Source**: SIM section 5.12, IT-68 @ SIM v1.5; FS-RPT-04 @ FS v1.5; SYN section 8.3 (Reporting tool row: "Rows from both scopes") @ SYN v1.3. **Decided (FB1)** (Q2, Q4); **Assumption** A-07 (the requesting person).
2. **Given** the reporting filter plants (restricted records and opinion fields placed among the report's rows), **When** a push runs, **Then** none is received by the reporting mock, and the connector logs each field it dropped as its field name, its data class and its record identifier only, never its value; a test fails if a dropped value appears in the log. **Source**: IT-48, SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; FS-RPT-04 ("masked fields stay masked") @ FS v1.5; SYN section 9.6 @ SYN v1.3; handling table, DC-08 @ Data classification standard v2.4.0. **Decided (FB1)** (log content). As in US1-3, the connector's own filter is tested where the requester's access does not remove the plants first: the 4 reporting filter plants are given to the reporting connector directly. **Source**: G2 approval note, item 1 (applied to the push for consistency with SC-003).
3. **Given** a report in the reporting mock, **When** the hub reads its status, **Then** it gets the report's status and its link. **Source**: SIM section 5.12 interface @ SIM v1.5.
4. **Given** the reporting mock in bad-data mode, **When** the hub pushes rows or reads a status, **Then** the connector rejects the reply with "bad data", the failure is recorded where UST support sees connector failures, no malformed content is passed on, and the hub carries on serving other requests. **Source**: IT-83, SIM section 5.12 ("malformed replies are rejected and reported") @ SIM v1.5; NFR-AVL-11 @ NFR v1.5.
5. **Given** a push of rows the caller has not limited to the report's audience, **When** the reporting connector is asked to send them, **Then** the connector makes no access decision of its own; the audience check is the hub's and is tested on the hub side (scenario 1). **Source**: CF-04. **Decided (FB1)** (Q2).
6. **Given** the catalogue as it stands, with no approved class for SYS-026, in any environment including simulated mode, **When** a push is asked for, **Then** it is refused with "not allowed", giving the reason "blocked: no approved data class (OI-01)", before any call reaches the reporting mock. **Source**: NFR-INT-08, NFR-INT-13 @ NFR v1.5; IA-16. **Decided (FB1)** (Q1).
7. **Given** the executive report (audience Network at General) and a push asked for by a seeded person cleared only in the Retail-facing scope, **When** the hub prepares the push, **Then** the push is refused, because that person may not see the report's audience: no call reaches the reporting mock, it receives no row, and the test fails if it does. A person who may see the audience but finds no row sends an empty snapshot, which empties the report's data. **Source**: FS-RPT-04 @ FS v1.5; SIM-CON-06 @ SIM v1.5; NFR-SEC-A11, NFR-RF-01 @ NFR v1.5. **Decided (PF1)**; **Assumption** A-05, A-07.
8. **Given** the executive report (audience Network at General) holding a full load, and a push asked for by a seeded engager cleared to Network General whose export right is "own" and who is responsible for one Network General commitment, **When** the hub prepares the push, **Then** the push is refused as "not allowed" with the reason `EXPORT-PARTIAL`, because the export right removes records inside the audience; the refusal is logged once, no call reaches the reporting mock, and the dataset still holds its last full load. **Source**: FS-ACC-02, FS-RPT-04 @ FS v1.5; NFR-SEC-D05 @ NFR v1.5. **Decided (PF3)**, N2.

---

### User Story 4 - Develop against three mocks seeded from the synthetic data pack (Priority: P1)

A hub developer, with no tenant and no internet, needs a warehouse mock, a database mock and a reporting mock that behave like a typical product of each kind for the operations the connectors use, hold seeds built by script from the synthetic data pack, and apply a copy of the access rules from each seed, so the three connectors can be built and proven in simulated mode.

**Source**: SIM sections 5.10 to 5.12, SIM-MCK-01 to SIM-MCK-18 @ SIM v1.5; SYN-SEED-01 to SYN-SEED-05, section 8.3 @ SYN v1.3; NFR-INT-09 @ NFR v1.5.

**Why this priority**: A connector cannot be built or proven until its mock exists (CF-17). **Observed**: `mocks/` has no warehouse, database or reporting mock today; the seeds `sys-016`, `sys-025` and `sys-026` exist in pack 2.5.0, with 20 commitments, 4 filter plants and 2 fault fixtures in `sys-016`, 2 fault fixtures only in `sys-025`, and 26 items in `sys-026`, all in the Network scope. **Source**: CF-17; SIM-MCK-13.

**Independent Test**: Start all mocks with one command and no network; read each new mock's version, seed version and seeded items; run the five fault modes; reset and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the three mocks are ready within five minutes, holding their seeds. **Source**: SIM-MCK-14, SIM-PRN-12, IT-101 @ SIM v1.5.
2. **Given** each mock, **When** it is called, **Then** it offers the interface of its SIM section: the warehouse mock accepts a batch of rows (each with scope, sensitivity, source record identifier and load time) and returns a load's status, row count and checksum; the database mock offers read-only paged reads of a reference table with a cursor and named queries with parameters only; the reporting mock accepts rows for a dataset and returns a report's status and link. Each interface is described in a contract file that the connector's contract tests also use. **Source**: SIM sections 5.10 to 5.12 (Interface rows), SIM-MCK-01, SIM-CON-03 @ SIM v1.5.
3. **Given** a call with no token, a token not issued by the mock identity service, or a token from a real identity service, **When** it reaches any of the three mocks, **Then** it is refused, and only a token from the mock identity service for the signed-in person on whose behalf the connector acts is accepted. **Source**: SIM-MCK-04, SIM-MCK-18, SIM-M365-04, SIM-CON-06, IT-102 @ SIM v1.5; NFR-INT-10, NFR-SEC-A11 @ NFR v1.5. **Decided (FB1)** (Q7: no service identity in this feature); **Assumption** A-05 for the warehouse and reporting mocks.
4. **Given** each mock, **When** the scenario engine switches each fault mode on in turn, **Then** the mock is down, slow (10-second delay), throttled (HTTP 429 with a retry time), returns bad data (a malformed reply) or returns the same item twice, as asked. **Source**: SIM-MCK-05 @ SIM v1.5; CF-14.
5. **Given** each mock after changes in a run, **When** it is reset, **Then** its request log is cleared and it returns to its seed state. **Source**: SIM-MCK-06, SIM-MCK-15 @ SIM v1.5.
6. **Given** each mock, **When** its status page is opened, **Then** it shows what the mock has received in the run, marked "SIMULATED DATA". **Source**: SIM-MCK-07, SIM-PRN-08 @ SIM v1.5.
7. **Given** each mock, **When** it receives a field, **Then** it records the field and its data class, and a test fails if it received a field of a class its target is not approved for. **Source**: SIM-MCK-10 @ SIM v1.5.
8. **Given** each mock, **When** its description is read, **Then** it states its own version, that it is a generic stand-in for a product not yet named (A7), which typical interface it copies, the rules it applies and what a real product would do that it leaves out. **Source**: SIM-MCK-17, assumption A7, section 13 @ SIM v1.5; CF-16.
9. **Given** each seed, **When** it is inspected, **Then** it was built by script from the pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN v1.3; SIM-PRN-08 @ SIM v1.5.
10. **Given** a seed built from a different pack version, **When** its mock starts, **Then** the mock refuses the seed. **Source**: SYN-SEED-04 @ SYN v1.3.
11. **Given** seed dates held as offsets from T, **When** the mocks start or reset, **Then** the dates are re-based so T is the current day. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN v1.3.
12. **Given** each seed and the pack, **When** they are compared, **Then** the seed holds no item that is not in the pack except its 2 fault fixtures, and its item counts match the pack. **Source**: SYN-SEED-05, SYN-CHK-15, SYN-CHK-19 @ SYN v1.3.
13. **Given** the three seeds, **When** they are counted, **Then** the warehouse seed holds a row for every interaction, commitment and risk of the pack at General or Sensitive level in the Network or Retail-facing scope, the pack's Ministerial – restricted records of those kinds and scopes and its 4 warehouse filter plants only as items the filter must exclude, and 2 fault fixtures, and no record in the Network-and-Retail-facing or hub-wide scope; the database seed holds 300 reference rows of projects and sites, each with a scope and sensitivity level, with at least one retired entry, at least one Network-only row, at least one Retail-facing-only row and at least one row at Sensitive level, and 2 fault fixtures; the reporting seed holds the rows for one executive report from both the Network and Retail-facing scopes, its 4 filter plants and 2 fault fixtures. A test counts the pack's records by kind, scope and sensitivity level with this definition, compares them with the seeds and fails if any is short or over. **Source**: SYN section 8.3, section 9.6 @ SYN v1.3. **Decided (FB1)** (Q4, Q6). The scope and sensitivity mix of the database rows is an **Assumption** (A-06), needed so US2-9 and US2-10 have data. Leaving the Network-and-Retail-facing and hub-wide records out of the warehouse seed is an **Assumption** (A-08). In the warehouse and reporting seeds, every Retail-facing record, restricted record and record holding an opinion value is marked as never to be received (**Decided (PF1)**).
14. **Given** the data in the three seeds, **When** it is checked, **Then** it uses the same cast, organisations and timeline as the rest of the pack, is derived from existing pack items where possible, the database rows agree with storylines C and D, and no item holds restricted or opinion content except the filter plants. **Source**: SYN-EXT-01 to SYN-EXT-04, section 8.3, SYN-CHK-17 @ SYN v1.3.
15. **Given** the database seed's project and site rows, **When** they are checked, **Then** none holds customer, premises, metering or life-support data, or a government or financial identifier; a site is a project location described at the level of a suburb or a named facility, never a customer's premises. **Source**: REG-009 @ domain overlay applicability v2.4.0; SYN-SAF-09, SYN-EXT-04 @ SYN v1.3; FS-DM-07 @ FS v1.5. **Assumption** (the level of detail of a site).
16. **Given** an item in any of the three seeds, **When** its real-interface form and its seed form are compared, **Then** their content and expected result are the same. **Source**: SYN-PRN-09, SYN-CHK-16 @ SYN v1.3; SIM-DAT-10 @ SIM v1.5.
17. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the pack version is the minor increase of the pack version on the base branch when the implement stage starts (**Observed** 2.10.0 in this checkout at plan stage, giving 2.11.0; re-read before the generator is changed), every seed in `data/synthetic/seeds/` records the new version and was re-derived by script in the same change, and every existing mock still starts from its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5. **Proposal** (the same rule the product owner set for F-007, decision D4).
18. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** none of the three mocks is in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.

---

### User Story 5 - Know the expected result of every connector test for these three backends (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the warehouse, database and reporting mocks, which backends it is seeded into and what each connector test that uses it should observe, so tests compare against ground truth instead of against what the code happens to return.

**Source**: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3.

**Why this priority**: Without the expected result, a filter test that lets too much through can still pass. It follows Story 4 because it describes the seeded items. **Source**: SYN-KEY-06.

**Independent Test**: For every item in the three seeds, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the three seeds, **When** its answer-key entry is read, **Then** it names every backend it is seeded into (SYS-016, SYS-025, SYS-026, and any other mock the same item is seeded into) and every connector test that uses it, with that test's expected result. **Source**: SYN-KEY-06 @ SYN v1.3.
2. **Given** a warehouse row, **When** its entry is read, **Then** it gives its scope and sensitivity and, for each load test and requesting person, whether the row is loaded and the expected row count and content checksum of that load (over values that do not change between runs). **Source**: SYN-KEY-06; IT-66, IT-81 @ SIM v1.5. **Decided (PF1)**; **Assumption** A-07 (per requesting person).
3. **Given** a reporting row, **When** its entry is read, **Then** it says whether the executive report's audience may see it and, for each push test and requesting person, whether the reporting mock should receive it. **Source**: SYN-KEY-06; IT-68 @ SIM v1.5. **Decided (FB1)** (Q2); **Assumption** A-07 (per requesting person).
4. **Given** a database reference row, **When** its entry is read, **Then** it gives the page and the named-query results it should appear in, and whether it is retired. **Source**: SYN-KEY-06; IT-67 @ SIM v1.5.
5. **Given** a filter plant, **When** its entry is read, **Then** it says that the target mock must never receive it. **Given** a fault fixture, **Then** it names the fault (duplicate or malformed) and the expected outcome. **Source**: SYN-KEY-06, section 9.6 @ SYN v1.3; IT-48 @ SIM v1.5.
6. **Given** the answer key, **When** the hub and the three mocks are inspected, **Then** the answer key is loaded into none of them; only tests and reviewers use it. **Source**: SYN-KEY-04 @ SYN v1.3.

---

### User Story 6 - Lose nothing and double-count nothing when a backend struggles (Priority: P2)

A person relying on the warehouse, the reference data or a report needs each connector to finish its work exactly once or report plainly that it did not, when the backend is busy, slow, down or returns bad data, so that no row is lost or counted twice without anyone knowing.

**Source**: NFR-INT-03, NFR-AVL-11 @ NFR v1.5; SIM-CON-05, SIM-CON-08, SIM-MCK-05, IT-81 to IT-83 @ SIM v1.5.

**Why this priority**: The rules come from F-002's framework; this story proves them for the three backends. **Source**: SIM-CON-08.

**Independent Test**: Switch each of the five fault modes on in each mock and observe what the connector returns to its caller and what the mock holds afterwards.

**Acceptance Scenarios**:

1. **Given** a mock in throttled mode (HTTP 429 with a retry time), **When** the connector calls it, **Then** the connector waits at least the retry time before trying again; if a retry succeeds the work is done once; if the retries run out the caller gets "throttled" and is never told the work was done. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; IA-09.
2. **Given** a mock in slow mode (10-second delay) and the connector's time limit for one attempt shorter than 10 seconds, **When** the connector calls it, **Then** the caller gets "timed out" and is never told the work was done; a repeated load or push leaves no duplicate. **Source**: SIM-MCK-05, SIM-CON-05 @ SIM v1.5. **Decided (FB1)** (Q5).
3. **Given** a mock in down mode and calls failing for the set period, **When** the connector keeps being called, **Then** it stops calling that mock for a while, the caller gets "unavailable", and the failure is reported where UST support sees connector failures. **Source**: SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; IA-10.
4. **Given** a mock in bad-data mode, **When** the connector reads its reply, **Then** the connector reports "bad data" and passes none of the malformed content on. **Source**: SIM-MCK-05, IT-83 @ SIM v1.5.
5. **Given** a mock in duplicate mode, **When** the connector reads, loads or pushes, **Then** each item is counted once: a page lists each reference row once, a load holds one row per source record, and a push holds one row per report row. **Source**: SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5.

---

### User Story 7 - Switch mode by setting, refuse live, and send only approved data (Priority: P3)

A person preparing a sandbox run, and a reviewer, need each connector's mode to be one setting with no package change, every simulation environment to refuse live, a mode with no sandbox to be refused, and each connector to send only the data classes its target is approved for, to a target recorded in Australia.

**Source**: SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, SIM-MCK-12, IT-40 to IT-42, IT-47 to IT-49 @ SIM v1.5; NFR-INT-02, NFR-INT-05, NFR-INT-08 @ NFR v1.5.

**Why this priority**: Live use is out of scope, and sandbox runs are done by a person later; the agent builds and tests in simulated mode only. **Source**: AGENTS.md (Connectors and mock services); features.yml F-042 `out_of_scope`.

**Independent Test**: Change each mode setting; set live and sandbox where none exists; record a target outside Australia; send one field of each data class and read what each mock received; follow one request identifier end to end.

**Acceptance Scenarios**:

1. **Given** a simulation environment, **When** any of the three connectors is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
2. **Given** the warehouse or database connector, which have no sandbox, **When** the mode is set to sandbox, **Then** the setting is refused as a mode that does not exist for that connector. **Given** the reporting connector, **When** the mode is set to sandbox while no vendor test system is named, **Then** the setting is refused the same way; once a person names one, changing the one setting moves the connector to it with no package change. **Source**: SIM section 3.2 (Sandbox column), IT-41, SIM-SBX-01, SIM-SBX-03 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
3. **Given** a connector whose target processing location is recorded outside Australia, or not recorded, **When** it is enabled, **Then** it cannot be enabled. **Source**: IT-49, SIM-MCK-11 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12. **Proposal** (treat "not recorded" as not Australia; each catalogue residency is still `<must be Australia>`).
4. **Given** a request holding one field of each data class (`public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`, `prohibited`) and the test-only approved list `general`, **When** it is sent by each connector, **Then** only the `general` field reaches the mock, the connector logs every field it dropped as its field name, its data class and its record identifier only, never its value, and the tests reading the mock's received fields and the connector's log fail otherwise. **Source**: SIM-MCK-10, IT-48 @ SIM v1.5; NFR-INT-08 @ NFR v1.5; CF-09. **Decided (FB1)** (Q1).
5. **Given** one request, **When** it passes from the caller (the web app and backend-for-frontend for the database connector) through the connector to the mock, **Then** the same request identifier appears in every log, including the mock's request log. **Source**: IT-47, SIM-MCK-12 @ SIM v1.5.
6. **Given** the same contract tests, **When** they run in simulated mode, and by a person in sandbox mode for the reporting connector once a vendor test system exists, **Then** they give the same results; a difference is fixed in the mock. **Source**: IT-40, SIM-MCK-09 @ SIM v1.5; CF-13.
7. **Given** each connector, **When** its health check and list of operations are called and each fault mode is switched on in turn, **Then** the health check reports its mock's state, the list names exactly the operations of this spec, and every failure reaches the caller as one of the shared errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). **Source**: SIM-CON-04 @ SIM v1.5; CF-01, CF-08.
8. **Given** each connector's written specification, **When** a reviewer reads it, **Then** it states the operations, that the connector acts as the signed-in person in this feature and that the identity for work with no user present is not yet decided (OI-03), the data classes it may send or read, its limits, how each backend error is handled, its modes, its target's processing location and what the simulation cannot prove (a real product's interface, limits, speed and processing location; a vendor with no sandbox). **Source**: SIM-CON-02, SIM-CON-06, section 3.2 ("CON-21 to CON-26: Scheduled reads and approved loads"), section 13 @ SIM v1.5; NFR-SEC-A06, NFR-SEC-A11 @ NFR v1.5; CF-16.
9. **Given** each connector's contract file, **When** its contract tests and its mock run, **Then** both use the same file, and a mapping test passes for every field the connector maps, with the mapping held in one place. **Source**: SIM-CON-03, SIM-CON-07, SIM-MCK-01 @ SIM v1.5; CF-03.
10. **Given** a connection to any of the three mocks, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01 @ NFR v1.5; SIM-MCK-01 @ SIM v1.5.
11. **Given** each connector's own request limiter set to a test-only limit, **When** more calls are made in a period than that limit allows, **Then** the connector holds back the extra calls itself rather than send them. The 50% headroom against a real product's limit is measured when a product is named. **Source**: NFR-PERF-10 @ NFR v1.5; CF-07. **Proposal** (as F-007 Q7; no catalogue limit exists for these targets).
12. **Given** the web app, **When** it tries to reach any of the three mocks or their targets directly, **Then** it cannot; only the backend-for-frontend route to the database connector works. **Source**: SIM-DIR-03, IT-44 @ SIM v1.5; NFR-INT-06 @ NFR v1.5.

---

### Edge Cases

- A load row with no scope or no sensitivity: not sent; named as refused in the load result; the rest load. **Source**: DS-12.
- A restricted record or a prohibited field in a load or push: never sent, whatever the catalogue says. **Source**: data classification handling table v2.4.0 (`restricted` and `prohibited`: "No"); DS-13; NFR-INT-08. An opinion field: never sent, whatever the catalogue says. **Proposal** for the compliance owner (P-06): the handling table allows `opinion` to a target the compliance owner approves, and DS-13 when the catalogue allows the class; this spec is stricter. Every drop is logged as field name, data class and record identifier only, never the value. **Source**: handling table ("Logs" column), DC-08.
- The catalogue approves no class for a target (today's state, simulated mode included): the load, query or push is refused before any call, with the reason "blocked: no approved data class (OI-01)". **Decided (FB1)** (Q1).
- A reference row outside the signed-in user's scope or above their sensitivity level: not returned by the backend-for-frontend. **Decided (FB1)** (Q6).
- The same load run twice, or re-run after failing part way: one row per source record; count and checksum reconcile. **Source**: IT-81; DS-14. **Decided (FB1)** (Q5).
- The warehouse reports a count or checksum that differs from what was sent: recorded as a failed reconciliation and reported; the load is not reported as successful. **Source**: DS-14; NFR-INT-03.
- A database query in free text, with an unknown name or with an undeclared parameter: refused by the connector before the call, and by the mock if it arrives. **Source**: SIM section 5.11; DS-07.
- The database is slow or down while a page needs reference data: the backend-for-frontend answers "not available" within its 1.5-second budget. **Source**: IT-82; NFR-PERF-02. **Proposal** P-05 (the budget).
- A database page cursor that the mock no longer recognises (after a reset): the read ends with "bad data" and the caller is told the list is incomplete; no partial list is presented as complete. **Assumption**.
- A retired reference row: returned marked as retired, not dropped. **Source**: SYN section 8.3 ("some entries retired"). **Assumption** (it is returned, not hidden).
- A report row from a scope or at a sensitivity outside the report's audience: not sent. **Source**: IT-68; FS-RPT-04. **Decided (FB1)** (Q2).
- A malformed reply from the reporting tool: rejected, reported, and the hub carries on. **Source**: IT-83; NFR-AVL-11.
- A seed built from another pack version: refused by its mock at start. **Source**: SYN-SEED-04.
- Live or a non-existent sandbox set in a simulation environment: refused. **Source**: IT-42; SIM section 3.2.
- A target recorded outside Australia, or with no recorded location: cannot be enabled. **Source**: IT-49. **Proposal** for "not recorded".

## Requirements *(mandatory)*

### Functional Requirements

#### Warehouse connector (CON-24, SYS-016)

- **FR-001**: The warehouse connector MUST load a batch of rows to the data warehouse, each row carrying its scope, sensitivity level, source record identifier and load time, built from hub interactions, commitments and risks changed since a point the caller gives. A load MUST contain only the records the person who asks for it may see by scope and sensitivity; the access of the person who asks limits the load. A row with no scope or no sensitivity MUST NOT be sent and MUST be named as refused in the load result. A load is an export (**Decided (PF1)**): it MUST apply the person's export right to each record, MUST be written to the access log, with any restricted read, before anything is sent, MUST send nothing if the log cannot be written, and MUST raise the bulk alert above 500 rows. A record that is `restricted`, is in a ring-fenced scope or holds an opinion value MUST NOT be sent (src also: FS-ACC-02, FS-ACC-08; NFR-SEC-L01, NFR-SEC-D05; DS-19; data classification standard). Acceptance: US1-1, US1-2, US1-3, US1-10. (src: CON-24, SIM section 5.10, SIM-CON-06 @ SIM v1.5; NFR-SEC-A11, NFR-RF-01 @ NFR v1.5; SYN section 8.3 Data warehouse row @ SYN v1.3; DS-12, DS-14, DS-15 @ Data stores standard v2.7.0; Decided Q3; Assumption A-05, A-07)
- **FR-002**: The hub MUST read a load's status, row count and checksum, compare the count and checksum with those of what it sent, record the result, and report a mismatch as a failed reconciliation. Acceptance: US1-4. (src: SIM section 5.10, IT-66 @ SIM v1.5; DS-14; Decided Q5)
- **FR-003**: A load MUST be safe to re-run: every load has a hub-chosen load identifier and every row its source record identifier, and running the same load again, including after a failure part way, MUST leave one row per source record and a count and checksum that reconcile. Acceptance: US1-5, US1-6, US6-2. (src: SIM section 5.10, IT-81 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; DS-14; Decided Q5)
- **FR-004**: The hub MUST keep no copy of loaded rows; it keeps only the load identifier, the count, the checksum and the reconciliation result. The warehouse connector MUST offer no operation that reads rows back out of the warehouse. Acceptance: US1-8, US1-9. (src: D12 @ FS v1.5; assumption A8, CON-24 @ SIM v1.5; CF-04; Decided Q5)

#### Database connector (CON-25, SYS-025)

- **FR-005**: The database connector MUST read a reference table page by page, each page carrying a cursor for the next, until the last page, and MUST offer no operation that writes to the database. Acceptance: US2-1, US2-6. (src: CON-25, SIM section 5.11, IT-67 @ SIM v1.5; SYS-025 @ integration-catalogue.yaml v2.7.0)
- **FR-006**: The database connector MUST run only named queries from its own list, with parameters of the kinds declared for each, and MUST refuse free query text, an unknown query name or an undeclared parameter with "bad data" before any call. The database mock MUST refuse the same requests. Acceptance: US2-2, US2-3. (src: SIM section 5.11 @ SIM v1.5; DS-07)
- **FR-007**: The backend-for-frontend MUST offer reference data only to a signed-in user, and MUST answer "not available" when the database is slow, down or not approved. It MUST answer a reference-data request within 1.5 seconds for 95% of requests, the database mock's slow mode (10-second delay) included, and its call to the database connector MUST have its own time limit of 1 second; the per-call limit of FR-014 does not apply on this path. Acceptance: US2-4, US2-7, US2-8. (src: SIM section 5.11, IT-82 @ SIM v1.5; NFR-PERF-02 "Standard pages shall load within 3 seconds for 95% of requests", NFR-SEC-A11 @ NFR v1.5; Proposal P-05: the 1.5-second budget leaves at least half of the 3-second page target for the rest of the page, which is a later feature's; the 1-second limit leaves 0.5 seconds inside that budget for sign-in checks, the ring-fence filter and the answer)
- **FR-007a**: The backend-for-frontend MUST apply the app's scope and sensitivity rules to each reference row before returning it, so a user is given only the rows their scope and sensitivity allow; a Retail-facing user MUST NOT be given a Network-only row. This filter MUST hold even when the rows that reach the backend-for-frontend include rows the user must not be given, and a test MUST prove it with such rows. Acceptance: US2-1, US2-9, US2-10, US2-12. (src: NFR-RF-01 @ NFR v1.5; FS-ACC-03, FS-ACC-04 @ FS v1.5; REG-001 @ domain overlay v2.4.0; Decided Q6; Assumption A-09)
- **FR-007b**: The database connector MUST read reference data for a signed-in user's request acting as that user, with that user's token from the identity service (the mock identity service in simulated mode), and MUST NOT use a service identity. Acceptance: US2-11, US4-3. (src: SIM-CON-06, SIM-MCK-16 @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5; Decided Q7)
- **FR-008**: The hub MUST keep no copy of reference data in any store, cache or log; each read goes to the database. Acceptance: US2-5. (src: SIM section 5.11 @ SIM v1.5; D12 @ FS v1.5; CF-04)

#### Reporting connector (CON-26, SYS-026)

- **FR-009**: The hub MUST send to a report only the rows that its recorded audience may see by scope and sensitivity and that the person who asks for the push may also see, applying the same rules as the app before it asks the reporting connector to send them. The reporting connector MUST hold no access rule of its own. A push is an export under the same rules as FR-001 and MUST always be a full snapshot: a person who may not see the report's audience is refused with no call, and one who may but finds no row sends an empty snapshot (**Decided (PF1)**). When the person's export right removes any record that is inside the report's audience, the push MUST be refused, the refusal logged, and no call made, so that the report keeps its last full load and is never replaced by a partial one (**Decided (PF3)**, N2). Acceptance: US3-1, US3-5, US3-7, US3-8. (src: SIM section 5.12, IT-68, SIM-CON-06 @ SIM v1.5; FS-RPT-04 @ FS v1.5; NFR-SEC-A11 @ NFR v1.5; DS-17; CF-04; Decided Q2; Assumption A-05, A-07)
- **FR-010**: The reporting connector MUST read a report's status and link. Acceptance: US3-3. (src: CON-26, SIM section 5.12 @ SIM v1.5)
- **FR-011**: The reporting connector MUST reject a malformed reply with "bad data", pass none of it on, and record the failure where UST support sees connector failures, and the hub MUST carry on. Acceptance: US3-4, US6-4. (src: SIM section 5.12, IT-83 @ SIM v1.5; NFR-AVL-11 @ NFR v1.5)

#### All three connectors

- **FR-012**: Each connector MUST send or read a field only if its target is approved for that field's data class in the integration catalogue, and MUST drop and log any other field. It MUST never send a `restricted` or `prohibited` field (src: handling table, DS-13) and MUST never send an `opinion` field, whatever the catalogue says (Proposal P-06 for the compliance owner; the handling table allows `opinion` to a target the compliance owner approves). A load or push MUST leave out the whole record that holds an opinion value, and every record of a kind whose opinion fields the person cannot read (**Decided (PF1)**). The log of a dropped field MUST hold the field name, its data class and its record identifier only, never the value, and a test MUST fail if a dropped value appears in the log. With the catalogue's empty list for a target, in every environment including simulated mode, the connector MUST refuse the work with "not allowed" before any call and give the reason "blocked: no approved data class (OI-01)" (for the database read through the backend-for-frontend, "not available" to the user). Tests MUST prove the working behaviour with a test-only approved list of `general` and a test-only recorded location in Australia, never read in a running environment. Acceptance: US1-3, US1-7, US2-8, US3-2, US3-6, US7-4. (src: NFR-INT-08, NFR-INT-13 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; IA-16; CF-09; DS-13; handling table and DC-08 @ Data classification standard v2.4.0; SYS-016, SYS-025, SYS-026 `data_classes` @ integration-catalogue.yaml v2.7.0; BASELINE-MANIFEST decisions 2 and 3; Decided Q1)
- **FR-013**: Each connector MUST offer a health check, a list of its operations and the shared error list (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). Acceptance: US7-7. (src: SIM-CON-01, SIM-CON-04 @ SIM v1.5; CF-01, CF-08)
- **FR-014**: Each connector MUST set a time limit on each call shorter than the mock's 10-second slow mode, retry with growing waits and honour the retry time the backend gives, stop calling a backend that keeps failing for a set period, report the failure, and lose no item. The values are connector limits, held outside this spec. On the backend-for-frontend path for reference data, FR-007's own 1-second limit applies instead. Acceptance: US6-1 to US6-5. (src: SIM-CON-05, SIM-MCK-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; IA-09, IA-10; CF-10)
- **FR-015**: In this feature each connector MUST act as the signed-in person on whose request it works, because a user is present for every read, load and push this feature runs (CON-25: a user's page request; CON-24 and CON-26: a person's or a test's request, Decided Q3), and this feature MUST add no service identity. Each connector MUST have a written connector specification (D11) stating its operations, the identity it acts as and its reason, that the identity for work with no user present is not yet decided (OI-03), the data classes it may send or read, its limits, how each backend error is handled, its modes, its target's processing location and what the simulation cannot prove; and a contract file for the part of the interface it uses, shared with its mock. Acceptance: US2-11, US4-3, US7-8, US7-9. (src: SIM-CON-02, SIM-CON-03, SIM-CON-06, section 13 @ SIM v1.5; NFR-SEC-A06, NFR-SEC-A11 @ NFR v1.5; CF-16; Decided Q7; SIM section 3.2 conflict recorded as OI-03; Assumption A-05 for CON-24 and CON-26)
- **FR-016**: Each connector MUST keep the mapping between the backend's fields and the hub's own data in one place, tested, and MUST have contract tests, a test for each of the five fault types, a data class filter test and a request identifier test. Acceptance: US6-1 to US6-5, US7-4, US7-5, US7-9. (src: SIM-CON-07, SIM-CON-08, SIM-MCK-12 @ SIM v1.5; CF-03, CF-13, CF-14)
- **FR-017**: Each connector's mode MUST be one setting per environment. A simulation environment MUST refuse live. The warehouse and database connectors MUST refuse sandbox, which does not exist for them; the reporting connector MUST refuse sandbox until a person names a vendor test system. Acceptance: US7-1, US7-2, US7-6. (src: SIM-MCK-08, SIM-MCK-09, section 3.2 Sandbox column, SIM-SBX-01, SIM-SBX-03, IT-40 to IT-42 @ SIM v1.5; NFR-INT-05, NFR-INT-02, NFR-INT-07 @ NFR v1.5)
- **FR-018**: Each connector MUST record its target's processing location and MUST NOT be enabled if that location is outside Australia or not recorded. This applies in simulated mode too: a mock's location counts as not recorded until the catalogue records it (Decided Q1). Acceptance: US7-3. (src: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12; DS-16; Proposal for "not recorded")
- **FR-019**: One request identifier MUST be carried from the caller through the connector to the mock and appear in the mock's request log. Acceptance: US7-5. (src: SIM-MCK-12, IT-47 @ SIM v1.5)
- **FR-020**: Every connection to the three mocks MUST use TLS 1.2 or higher. Acceptance: US7-10. (src: NFR-SEC-D01 @ NFR v1.5; SIM-MCK-01 @ SIM v1.5)
- **FR-021**: Each connector MUST hold back calls above its own request limit; in this feature the limit is test-only and the 50% headroom is measured when a product is named. Acceptance: US7-11. (src: NFR-PERF-10 @ NFR v1.5; CF-07; Proposal)
- **FR-022**: The web app MUST NOT reach any of the three targets or their mocks directly. Acceptance: US7-12. (src: SIM-DIR-03, IT-44 @ SIM v1.5; NFR-INT-06 @ NFR v1.5)

#### Mocks

- **FR-023**: There MUST be a warehouse mock, a database mock and a reporting mock offering the interfaces of SIM sections 5.10, 5.11 and 5.12, each described by a contract file, each a generic stand-in that states its version, the typical interface it copies, the rules it applies and what a real product does that it leaves out. Acceptance: US4-2, US4-8. (src: SIM sections 5.10 to 5.12, SIM-MCK-01, SIM-MCK-13, SIM-MCK-17, assumption A7 @ SIM v1.5; NFR-INT-09 @ NFR v1.5; CF-17)
- **FR-024**: Each of the three mocks MUST follow the common mock rules: it requires a token from the mock identity service and refuses any other; offers the five fault modes; keeps a request log and a reset to its seed state; offers a status page marked "SIMULATED DATA"; records every field received with its class; keeps state during a run; starts with every other mock from one command with no tenant and no internet within five minutes; and is never deployed to a client environment or holds real data. Acceptance: US4-1, US4-3 to US4-7, US4-18. (src: SIM-MCK-04 to SIM-MCK-07, SIM-MCK-10, SIM-MCK-14, SIM-MCK-15, SIM-MCK-18, SIM-M365-04, SIM-CON-10, SIM-PRN-08, SIM-PRN-12, IT-101, IT-102 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5)

#### Seeds and answer key

- **FR-025**: The seed for each of the three mocks MUST be built by script from the synthetic data pack, never by hand; MUST carry each item's scope, sensitivity, responsible person and who may see it; MUST keep dates as offsets from T, re-based at start and reset; MUST record the pack version, with the mock refusing a seed from another version; and MUST contain no item that is not in the pack except its 2 fault fixtures. Acceptance: US4-9 to US4-12. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01, SYN-CHK-15, SYN-CHK-19 @ SYN v1.3)
- **FR-026**: The three seeds MUST hold, at least and at most: warehouse, a row for every interaction, commitment and risk of the pack at General or Sensitive level in the Network or Retail-facing scope, the pack's Ministerial – restricted records of those kinds and scopes and its 4 warehouse filter plants only as items the filter must exclude, 2 fault fixtures, and no record in the Network-and-Retail-facing or hub-wide scope; database, 300 project and site reference rows, each with a scope and sensitivity level, with at least one retired, at least one Network-only, at least one Retail-facing-only and at least one at Sensitive level, and 2 fault fixtures; reporting, the rows for one executive report from both the Network and Retail-facing scopes, 4 filter plants and 2 fault fixtures. A test MUST count the pack's records by kind, scope and sensitivity level with this definition and compare the counts with the seeds. In the warehouse and reporting seeds every record in a ring-fenced scope (Retail-facing), every restricted record and every record holding an opinion value MUST be marked as never to be received (**Decided (PF1)**, which changes Q4). Acceptance: US4-13. (src: SYN section 8.3, section 9.6 @ SYN v1.3; Decided Q4, Q6; Assumption A-06 for the database row mix; Assumption A-08 for the warehouse scopes)
- **FR-027**: The data for the three backends MUST use the pack's cast, organisations and timeline, be derived from existing pack items where possible, agree with storylines C and D for the database rows, hold no restricted or opinion content except the filter plants, hold no customer, premises, metering or life-support data and no government or financial identifier, and be the same in its real-interface form and its seed form. Acceptance: US4-14 to US4-16. (src: SYN-EXT-01 to SYN-EXT-04, SYN-PRN-09, SYN-SAF-09, SYN-CHK-16, SYN-CHK-17 @ SYN v1.3; SIM-DAT-10, SIM-PRN-01 @ SIM v1.5; REG-009 @ domain overlay v2.4.0; FS-DM-07 @ FS v1.5)
- **FR-028**: The pack generator change MUST raise the pack's minor version from the base branch's version when the implement stage starts, and every seed in the repository MUST be re-derived by script from the new version in the same change, with every existing mock still starting. Acceptance: US4-17. (src: SYN-SEED-01, SYN-SEED-04 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5; Proposal)
- **FR-029**: For every item in the three seeds, the answer key MUST record every backend it is seeded into and the expected result of each connector test that uses it (for warehouse rows, per load test and requesting person, whether loaded and the expected count and content checksum, over values that do not change between runs; for report rows, whether the audience may see it and, per push test and requesting person, whether it is sent; for reference rows, the page and query results and whether retired; for filter plants, never received; for fault fixtures, the fault and expected outcome). The answer key MUST NOT be loaded into the hub or any mock. Acceptance: US5-1 to US5-6. (src: SYN-KEY-06, SYN-KEY-04, section 9.6 @ SYN v1.3; Assumption A-07 for the per-person entries)

#### Ring-fencing

- **FR-030**: The ring-fencing test pack MUST include the warehouse load and the report push as surfaces where a record leaves the hub, and the reference read through the backend-for-frontend as a surface where a record can be seen. It MUST fail if a row outside its audience's scope or sensitivity, a row outside the requesting person's access, or a canary phrase reaches either mock, or if a reference row outside the signed-in user's scope or above their sensitivity level is returned to them. Acceptance: US1-3, US1-10, US2-9, US2-10, US2-12, US3-1, US3-2, US3-7. (src: NFR-RF-01, NFR-RF-04 @ NFR v1.5; DC-05 @ Data classification standard v2.4.0; SIM-DAT-06 @ SIM v1.5; Decided Q6 for the reference read; Proposal P-04 for the load and push)

### Key Entities

Each term below is a **proposed glossary term** for `governance/harness/glossary.yaml` (v2.2.0 holds none of them), owner: product owner. The agent does not edit the glossary; a person adds them.

- **Warehouse load**: one run of the warehouse connector. Has a load identifier chosen by the hub, the point it covers changes since, the rows sent (count and checksum only kept by the hub), the warehouse's reported status, count and checksum, and the reconciliation result.
- **Warehouse row**: one hub interaction, commitment or risk as loaded. Carries scope, sensitivity level, source record identifier, load time and only fields of approved classes. Never a restricted record or a prohibited field (**Source**: handling table, DS-13); never an opinion field (**Proposal** P-06 for the compliance owner). Never a record in a ring-fenced scope or one holding an opinion value (**Decided (PF1)**).
- **Reference row**: one project or site in the client database, with a scope and a sensitivity level. Read page by page, acting as the signed-in user, and given only to users its scope and sensitivity allow; never kept by the hub. May be retired.
- **Named query**: a query the database connector may run, with its name and the kinds of its parameters. No free text.
- **Report audience**: the scopes a report covers and the highest sensitivity level it may show (Decided Q2).
- **Report**: a report in the reporting tool, with its recorded audience (scopes and highest sensitivity level), its dataset, status and link.
- **Report row**: one row sent to a report's dataset; only those the audience may see and the person may export, under the same exclusions as a warehouse row (**Decided (PF1)**).
- **Mock seed**: the data a mock starts from, built from the pack, with pack version, each item's scope, sensitivity, responsible person, who may see it, date offset from T, and the 2 fault fixtures.
- **Answer-key entry**: per seeded item, the backends it is seeded into and the expected result of each connector test that uses it. Never loaded into the hub or a mock.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In the warehouse load test, 100% of rows received by the warehouse mock carry a scope, a sensitivity level, a source record identifier and a load time, and the count and checksum the mock reports equal those the hub sent. (src: IT-66; DS-12, DS-14)
- **SC-002**: After a load is run twice, and after a load that failed part way is re-run, the warehouse mock holds exactly one row per source record (zero duplicates). (src: IT-81)
- **SC-003**: Across the warehouse and reporting filter tests, zero of the 8 filter plants (4 per target) and zero `restricted`, `opinion` or `prohibited` fields are received by the mocks. The connector's own filter is measured in runs where the requester's access does not remove the plants first: a load asked for by a seeded executive cleared to Ministerial – restricted in both scopes, and the plants given to each connector directly. A run as the executive cleared to Sensitive does not count towards this criterion, because there the requester's access removes the restricted records before the filter. (src: IT-48; SYN section 9.6; G2 approval note item 1; Assumption A-07)
- **SC-004**: A paged read of a seeded reference table returns 100% of its seeded rows exactly once, and 100% of free-text, unknown-name and undeclared-parameter requests are refused before reaching the database mock. (src: IT-67; SIM section 5.11)
- **SC-005**: With the database mock in slow mode (10-second delay), the backend-for-frontend answers 95% of reference-data requests within 1.5 seconds, marked "not available", which keeps within the 3-second NFR-PERF-02 page target. (src: IT-82; NFR-PERF-02; Proposal P-05)
- **SC-006**: In the report push test, the reporting mock receives 100% of the rows the answer key says the audience may see and 0 of the rows it may not. (src: IT-68; FS-RPT-04)
- **SC-007**: For each of the three connectors, all five fault-mode tests pass, and in none is the caller told work was done that was not. (src: SIM-CON-08; NFR-INT-03)
- **SC-008**: In every simulation environment, 100% of attempts to set any of the three connectors to live, and of attempts to set a sandbox that does not exist, are refused. (src: IT-42; SIM section 3.2)
- **SC-009**: All mocks, the three new ones included, are ready within five minutes of one start command on a machine with no tenant and no internet. (src: SIM-MCK-14; IT-101)
- **SC-010**: 100% of items in the three seeds have an answer-key entry naming their backends and the expected result of each connector test that uses them, and the seed counts equal those of FR-026. (src: SYN-KEY-06; SYN-CHK-15)
- **SC-011**: With the catalogue as it stands (no approved class for SYS-016, SYS-025 or SYS-026), 100% of loads, reads and pushes, simulated mode and integration console sample calls included, are refused before any call, with the reason "blocked: no approved data class (OI-01)", and the mocks' request logs show zero calls; and with the test-only `general` list and test-only Australian location, the tests of US1, US2 and US3 show each connector working. (src: NFR-INT-08; BASELINE-MANIFEST decision 3; Decided Q1)
- **SC-012**: In the ring-fencing test of the reference read, a Retail-facing user is given 0 Network-only reference rows and 0 rows above their sensitivity level. (src: NFR-RF-01; Decided Q6)
- **SC-013**: In every filter test, 0 dropped field values appear in the connector's log; each drop is logged with its field name, data class and record identifier. (src: handling table, DC-08; Decided FB1)
- **SC-014**: In the load and push tests run as a seeded person with less access (US1-10, US3-7), 0 rows outside that person's access reach the warehouse or reporting mock. In the backend-for-frontend filter test with the mock's own filter switched off (US2-12), 0 rows the user must not be given are returned. (src: NFR-RF-01; SIM-CON-06; Assumption A-07, A-09)

## Assumptions

See "Assumptions and proposals" below for the full table with owners. In short: the three targets are generic stand-ins (A7); the hub keeps no copy of rows or reference data (D12, A8); placeholder scopes are those of the pack; sandbox runs are done by a person; Q1 to Q7 are decided by spec feedback 1, which spec feedback 2 repeats. Where the feedback left a point open, or the independent review's pass 2 raised one, the most restrictive option is applied and recorded as an assumption (A-04 to A-09).

## Scope coverage (governed-sdd)

| Baseline ID | Source doc @ version | Spec section | Status (in / out / deferred) |
|---|---|---|---|
| CON-24 (SYS-016) | SIM v1.5 §3.2; catalogue v2.7.0 | US1; FR-001 to FR-004, FR-012 to FR-021 | in |
| CON-25 (SYS-025) | SIM v1.5 §3.2; catalogue v2.7.0 | US2; FR-005 to FR-008, FR-012 to FR-022 | in |
| CON-26 (SYS-026) | SIM v1.5 §3.2; catalogue v2.7.0 | US3; FR-009 to FR-011, FR-012 to FR-021 | in |
| SIM section 5.10 (warehouse mock) | SIM v1.5 | US1, US4; FR-001 to FR-004, FR-023 | in |
| SIM section 5.11 (database mock) | SIM v1.5 | US2, US4; FR-005 to FR-008, FR-023 | in |
| SIM section 5.12 (reporting mock) | SIM v1.5 | US3, US4; FR-009 to FR-011, FR-023 | in |
| IT-66 Warehouse load | SIM v1.5 §9.7 | US1-1, US1-4; FR-001, FR-002; SC-001 | in |
| IT-67 Database read | SIM v1.5 §9.7 | US2-1, US2-2; FR-005, FR-006; SC-004 | in |
| IT-68 Reporting data push | SIM v1.5 §9.7 | US3-1; FR-009; SC-006 | in |
| IT-81 Warehouse load fails part way | SIM v1.5 §9.8 | US1-6; FR-003; SC-002 | in |
| IT-82 Database mock slow | SIM v1.5 §9.8 | US2-4; FR-007; SC-005 | partial: the backend-for-frontend answer within its 1.5-second budget (P-05) here; the screen that shows reference data, and so "the page still loads", is a later feature's |
| IT-83 Reporting mock malformed | SIM v1.5 §9.8 | US3-4; FR-011 | in |
| IT-40 Same tests in two modes | SIM v1.5 §9.6 | US7-6; FR-017 | partial: simulated mode here; sandbox run by a person for CON-26 only once a vendor test system exists (Q11) |
| IT-41 Swap mode by setting | SIM v1.5 §9.6 | US7-2; FR-017 | in |
| IT-42 Live refused in simulation | SIM v1.5 §9.6 | US7-1; FR-017; SC-008 | in |
| IT-44 Direct call to a connector target refused | SIM v1.5 §9.6 | US7-12; FR-022 | in (for these three targets) |
| IT-43, IT-45, IT-46 | SIM v1.5 §9.6 | — | out: direct calls to Microsoft services; not these connectors (F-043, F-010) |
| IT-47 One request identifier | SIM v1.5 §9.6 | US7-5; FR-019 | in |
| IT-48 Data class filter | SIM v1.5 §9.6 | US1-3, US3-2, US7-4; FR-012; SC-003 | in |
| IT-49 Target outside Australia | SIM v1.5 §9.6 | US7-3; FR-018 | in |
| IT-101 No tenant start-up | SIM v1.5 §9 | US4-1; FR-024; SC-009 | in (for the three new mocks) |
| IT-102 Mock token refusal | SIM v1.5 §9 | US4-3; FR-024 | in (for the three new mocks) |
| SIM-CON-01 to SIM-CON-08 | SIM v1.5 §3.4 | FR-007b, FR-012 to FR-016 | in (SIM-CON-06: each connector acts as the signed-in person in this feature, Q7) |
| SIM section 3.2 "Connectors that act as the service" row CON-21 to CON-26 | SIM v1.5 §3.2 | FR-015 | deferred: conflicts with SIM-CON-06 and NFR-SEC-A11 for the user-present reads of this feature; recorded as OI-03 (architect, before any feature runs a read or load with no user present) |
| BASELINE-MANIFEST decision 2 (all 26 connectors and mocks in the pilot, simulated) | manifest as approved 2026-11-30 | FR-001 to FR-030 | in (the three connectors and mocks are built) |
| BASELINE-MANIFEST decision 3 (every connector seen working in simulated mode, integration console) | manifest as approved 2026-11-30 | US1-7, US2-8, US3-6; FR-012; SC-011 | partial: NOT met for CON-24, CON-25, CON-26 until OI-01; the console (F-047) shows "blocked: no approved data class (OI-01)"; the product owner accepts this (OI-04) |
| SIM-CON-09 Certification | SIM v1.5 §3.4 | — | out: before live at a client (NFR-INT-12); live is out of scope |
| SIM-CON-10 Separate folders | SIM v1.5 §3.4 | US4-18; FR-024 | in |
| SIM-MCK-01, 03 to 18 | SIM v1.5 §5.1 | US4; FR-023, FR-024 | in (SIM-MCK-16: each mock checks the signed-in person's token; the database mock returns only rows that user may see, US2-11) |
| SIM-MCK-02 Mock hub in Azure | SIM v1.5 §5.1 | — | out: hosting of the mock hub (F-011) |
| SIM-SBX-01 to SIM-SBX-03 | SIM v1.5 §5.15 | US7-2; FR-017 | partial: no sandbox exists for CON-24/25; none named for CON-26 (Q11); a person runs sandbox mode |
| SIM-DIR-03 | SIM v1.5 §5.14 | US7-12; FR-022 | in (for these three targets) |
| SIM-PRN-01, 04, 07, 08, 10, 12, 13 | SIM v1.5 §2 | FR-017, FR-024, FR-025, FR-027 | in |
| SIM-DAT-06, SIM-DAT-10 | SIM v1.5 §6.1 | FR-027, FR-030 | in |
| SIM assumptions A7, A8, A10 | SIM v1.5 §1.3 | FR-004, FR-008, FR-023 | in (applied) |
| SIM section 13 (cannot prove) | SIM v1.5 | US4-8, US7-8; FR-015, FR-023 | in (listed per connector and mock) |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 §8.4 | US4-9 to US4-12; FR-025 | in |
| SYN-SEED-06 Assistant mock seed | SYN v1.3 §8.4 | — | out: the assistant mock (CON-11) is not one of these three; carried by the assistant feature (F-019) |
| SYN-KEY-06 | SYN v1.3 §10.1 | US5; FR-029; SC-010 | in |
| SYN-KEY-04 | SYN v1.3 §10.1 | US5-6; FR-029 | in |
| SYN section 8.3, rows CON-24, CON-25, CON-26 | SYN v1.3 | US4-13; FR-026 | in |
| SYN-EXT-01 to SYN-EXT-04 | SYN v1.3 §8.3 | US4-14; FR-027 | in |
| SYN-EXT-05 Redesign when a product is named | SYN v1.3 §8.3 | — | deferred: no product named (FS O19) |
| SYN section 9.6 Data class filter plants (4 per target here) | SYN v1.3 | US1-3, US3-2; FR-026; SC-003 | in |
| SYN section 9.6 Fault fixtures (2 per mock) | SYN v1.3 | FR-025, FR-026 | in |
| SYN-TIM-01, SYN-PRN-09, SYN-SAF-09 | SYN v1.3 | FR-025, FR-027 | in |
| SYN-CHK-15 to SYN-CHK-17, SYN-CHK-19 | SYN v1.3 §11 | FR-025 to FR-027 | in (for the three seeds) |
| SYN-CHK-18 Every backend has data | SYN v1.3 §11 | FR-026 | partial: the three backends here; others by their features |
| FS-ACC-02, FS-ACC-08 Export right and logging | FS v1.5 | US1-10; FR-001, FR-009 | partial: for the load and the push (**Decided (PF1)**) |
| NFR-SEC-L01, NFR-SEC-D05 | NFR v1.5 | US1-10; FR-001, FR-009 | partial: for the load and the push (**Decided (PF1)**) |
| FS D12 No other system of record | FS v1.5 | FR-004, FR-008 | in |
| FS-RPT-04 Reports respect access rules | FS v1.5 | US3-1, US3-2; FR-009, FR-012 | partial: for the reporting push; Power BI reports are F-027's |
| FS-DM-07 | FS v1.5 | FR-027 | in |
| NFR-INT-02 Approval before live | NFR v1.5 | FR-017 | out: live is out of scope; recorded as a governance flag |
| NFR-INT-03 | NFR v1.5 | US6; FR-003, FR-014 | in |
| NFR-INT-05 | NFR v1.5 | US7-1, US7-2; FR-017 | in |
| NFR-INT-06 | NFR v1.5 | US7-12; FR-022 | in |
| NFR-INT-07 | NFR v1.5 | FR-001 to FR-024 | in (for CON-24 to CON-26) |
| NFR-INT-08 | NFR v1.5 | FR-012, FR-018 | in |
| NFR-INT-09, NFR-INT-10 | NFR v1.5 | FR-023, FR-024 | in |
| NFR-INT-11 Evidence from real services | NFR v1.5 | FR-015 | partial: the mocks are early warning only; evidence from a real product when named |
| NFR-INT-12 Certification | NFR v1.5 | — | out: before live at a client |
| NFR-INT-13 | NFR v1.5 | FR-012 | in |
| NFR-PERF-02 | NFR v1.5 | US2-4; FR-007; SC-005 | partial: the backend-for-frontend's 1.5-second share of the 3-second page target (P-05); the page itself is a later feature's |
| NFR-PERF-10 | NFR v1.5 | US7-11; FR-021 | partial: limiter with a test-only limit; headroom when a product is named |
| NFR-AVL-11 | NFR v1.5 | US3-4, US6-3; FR-011, FR-014 | in |
| NFR-ARC-02 | NFR v1.5 | FR-018 | in |
| NFR-RF-01, NFR-RF-04 | NFR v1.5 | US1-10, US2-9, US2-10, US2-12, US3-7; FR-001, FR-007a, FR-009, FR-030; SC-012, SC-014 | partial: the three new surfaces only (warehouse load, report push, reference read) |
| NFR-SEC-A06, NFR-SEC-A11, NFR-SEC-D01 | NFR v1.5 | FR-007, FR-007b, FR-015, FR-020 | in (A11: work with a user present acts as that user; no service identity is added) |
| Live use of CON-24, CON-25, CON-26 | features.yml F-042 | — | out (brief) |
| SIM section 5.10 "Reached by: A scheduled load through a code connector" | SIM v1.5 §5.10 | — | deferred: no functional requirement asks for a schedule yet (FS O19); carried by F-012's background service when a feature needs it; Decided Q3 |
| Data classification handling table and DC-08 (logs) | Data classification standard v2.4.0 | US1-3, US3-2, US7-4; FR-012; SC-013 | in (dropped fields logged as name, class and record identifier only) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Signed-in person who asks for a load or push (in tests: the pack's seeded executive cleared to Sensitive in both scopes, and a seeded person with less access) | Asks CON-24 to load rows or CON-26 to push a report's rows; the connector acts as this person (no service identity is added) | A load carries only the records the person may see by scope and sensitivity; a push only rows both in the report's audience and visible to the person; only approved classes are sent (**Assumption** A-05, A-07) |
| Signed-in hub user | Reads reference data through the backend-for-frontend; CON-25 acts as this user (Decided Q7) | Signed in; given only the reference rows their scope and sensitivity allow (Decided Q6) |
| Report audience (seeded) | Who may see the executive report's rows | Network scope, General (Decided Q2) |
| Developer and test author | Build and test against the mocks with no tenant | Synthetic data only; mock tokens only |
| Person running sandbox mode | Points CON-26 at a vendor test system once named | Not done by the agent |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Scope, sensitivity level on a row | `general` | Existing (FS-ACC-03, 04) | No |
| Source record identifier, load identifier, load time | `general` | New for the load | No |
| Interaction subject, commitment title, risk title | `general` | Existing | No |
| Risk description, state of play | `sensitive` | Existing | No; not sent under Q1 |
| Owner, attendee or stakeholder name | `general-personal` | Existing | Yes; not sent under Q1 |
| Sentiment, relationship comment, stakeholder views, notes | `opinion` | Existing | Yes; never sent (**Proposal** P-06) |
| Any Ministerial – restricted or ring-fenced record | `restricted` | Existing | Maybe; never sent |
| Project and site reference row (fields) | `general` (**Assumption**); each row carries a scope and a sensitivity level (Decided Q6) | New in the database seed | No |
| Dropped-field log entry: field name, data class, record identifier | `general` | New | No; never the field's value |
| Report status and link | `general` | New | No |
| Load count, checksum, reconciliation result | `general` | New | No |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-016 Data warehouse | CON-24 | Hub to warehouse; load status back | Rows of interactions, commitments and risks with scope, sensitivity, source record id and load time; load status, count, checksum | None approved (catalogue); `general` in tests only (Q1) | none (`not_approved`) |
| SYS-025 Database | CON-25 | Database to hub (read-only) | Project and site reference rows, page by page; named query results | None approved; `general` in tests only (Q1) | none (`not_approved`) |
| SYS-026 Reporting tool other than Power BI | CON-26 | Hub to reporting tool; status back | Report rows for the audience; report status and link | None approved; `general` in tests only (Q1) | none (`not_approved`) |
| SYS-001 Identity (mock) | CON-01 | Mock identity issues the signed-in person's tokens that the three mocks accept (no service tokens; Q7) | Test tokens | n/a | n/a in this feature |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-02 | All three targets are `not_approved`; live needs these approvals |
| NFR-INT-03 | Retry, nothing lost, failures reported |
| NFR-INT-05 | Three modes by setting; live refused in simulation |
| NFR-INT-06 | The web app never calls these targets directly |
| NFR-INT-07 | A connector for each of these backends, proven in simulated mode |
| NFR-INT-08 | Only approved classes sent; target in Australia |
| NFR-INT-09, NFR-INT-10 | A mock for each; never deployed to a client |
| NFR-INT-11 | Mocks are early warning, not evidence |
| NFR-INT-13 | Data passes only to an approved target |
| NFR-PERF-02 | The backend-for-frontend answers within its share of the 3-second page target when the database is slow (P-05) |
| NFR-PERF-10 | Request limits with headroom |
| NFR-AVL-11 | Failures retried, none lost, support alerted |
| NFR-ARC-02 | Australian processing only |
| NFR-RF-01, NFR-RF-04 | Two new surfaces where records leave the hub (load, push) and one where they are seen (reference read) |
| NFR-SEC-A06, NFR-SEC-A11 | Act as the signed-in user wherever a user is present; no service identity added (Q7) |
| NFR-SEC-D01 | TLS 1.2 or higher |
| NFR-SEC-D07 | Synthetic test data only |
| NFR-PRV-04 | Opinion fields are column-secured and included in access logs; the rule that opinion fields do not leave the hub comes from the data classification handling table and DS-13, not from NFR-PRV-04 (and the absolute ban is Proposal P-06) |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Warehouse load and report push are exports to the client's own systems; reference data read through the backend-for-frontend, filtered by the user's scope and sensitivity (FR-007a). All three are in the ring-fencing test pack (FR-030). Ring-fencing and residency assessment (D14) |
| Scores, ranks, profiles or records opinion about a person | No | Opinion fields are excluded from every load and push (FR-012, Proposal P-06) |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | Connector specification (D11) for CON-24, CON-25, CON-26; each mock built before its connector |
| Needs live use of a system the catalogue marks `not_approved` | Yes (later) | SYS-016, SYS-025, SYS-026 are `not_approved`. Approval under NFR-INT-02 before live; not needed to build and test against the mocks. Live is out of scope |
| The web app would call a service directly, not through the backend-for-frontend | No | — |
| Sends anything to a person or system outside the organisation | No | The warehouse and reporting tool are the client's own systems (A8, D12); nothing is sent unless a target is approved for its class (NFR-INT-13) |
| Adds an AI behaviour, source or agent | Yes (build time only) | The new synthetic seed content (reference rows, report rows) is written at build time by the build's coding agent under WVR-002 (manifest decision 4). No AI runs in the hub or in a mock. Review E09; the approver decides whether NFR-AI-11 and NFR-AI-12 apply |
| Adds a licence, service or usage charge | No | The mocks run in the existing mock hub; no product is named, so no licence |
| Touches a regulatory obligation | Yes | `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-003` (privacy by design), `REG-009` (no customer or life-support data in reference rows), `REG-010` (no route to operational technology or market systems). The compliance owner decides applicability |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| Q1 | Decided (FB1) | Fail closed in every environment, simulated mode included, while the catalogue approves no class; the console shows "blocked: no approved data class (OI-01)"; tests use a test-only `general` list | Product owner (FB1) | Decided 2026-12-04 |
| Q2 | Decided (FB1) | A report's audience is recorded scopes and highest sensitivity; the hub filters rows; seeded executive report is Network at General | Product owner (FB1) | Decided 2026-12-04 |
| Q3 | Decided (FB1) | Loads and pushes run on request; the SIM 5.10 scheduled load is deferred to F-012 | Product owner (FB1) | Decided 2026-12-04 |
| Q4 | Decided (FB1) | Seed sizes as FR-026, the warehouse seed stated by scope and sensitivity level | Product owner (FB1) | Decided 2026-12-04 |
| Q5 | Decided (FB1) | Hub-chosen load identifier; same identifier replaces; count and checksum reconciled | Product owner (FB1) | Decided 2026-12-04 |
| Q6 | Decided (FB1) | The backend-for-frontend applies the app's scope and sensitivity rules to each reference row | Product owner (FB1); compliance owner may relax later by change request | Decided 2026-12-04 |
| Q7 | Decided (FB1) | US2 reads act as the signed-in user; no service identity added | Product owner (FB1) | Decided 2026-12-04 |
| OI-01 | **Decided: DEC-F042-OI01** (2026-12-08) | Nothing is approved yet: `integration-catalogue.yaml` keeps `data_classes: []` and a placeholder location for SYS-016, SYS-025, SYS-026. Sandbox and live stay refused and the connectors stay `blocked` until a person records classes and an Australian location. Dependency of the integration console feature (F-047) | Architect; compliance owner | Before any sandbox run |
| OI-02 | Open item | Name a vendor test system for CON-26, if any (SIM Q11) | Product owner | When a product is named |
| OI-03 | Open item (conflict between approved sources) | SIM section 3.2: "CON-25 \| Database \| Reads reference data page by page \| The service" and "CON-21 to CON-26 \| Scheduled reads and approved loads"; against SIM-CON-06: "A connector shall act as the signed-in user wherever a user is present" and NFR-SEC-A11: "Work with no user present shall use a service identity with the least permission, listed with its reason in the connector inventory (D19)". Decide the identity CON-24, CON-25 and CON-26 use for work with no user present | Architect | Before any feature runs a read or load with no user present |
| OI-04 | Open item (acceptance) | Accept that manifest decision 3 is not met for CON-24, CON-25 and CON-26 until OI-01 is done | Product owner | Before G7 (and before F-047's G2) |
| A-01 | Assumption | Reuse the connector framework (F-002), pack and seed form (F-003, F-048), mock identity service, and background service (F-012) for any later schedule | Tech lead | G3 |
| A-02 | Assumption | A site is described at suburb or facility level, never a customer's premises | Compliance owner | G3 (confirm) |
| A-03 | Assumption | A retired reference row is returned marked retired, not hidden; an unrecognised cursor ends the read with "bad data" and the list is reported incomplete (the more restrictive of the options: nothing incomplete is shown as complete) | Product owner | G3 (confirm) |
| A-04 | Assumption (FB1 "most restrictive") | Tests that prove a connector working set a test-only recorded location in Australia next to the test-only `general` list; neither is read in a running environment | Architect | G3 (confirm) |
| A-05 | Assumption (FB1 "most restrictive") | CON-24 and CON-26 also act as the signed-in person who asks for the load or push; this feature adds no service identity for any of the three | Architect | G3 (confirm) |
| A-06 | Assumption | The database seed's 300 rows each carry a scope and sensitivity, with at least one Network-only, one Retail-facing-only and one Sensitive row, so US2-9 and US2-10 have data | Product owner | G3 (confirm) |
| A-07 | Assumption (FB2 "most restrictive"; review pass 2 blocking) | A load contains only the records the person who asks for it may see; a push only the rows both in the report's audience and visible to that person. The load and push tests run as the pack's seeded executive cleared to Sensitive in both Network and Retail-facing, and again as a seeded person with less access; the answer key gives the expected rows per load or push test and requesting person | Architect; product owner | G3 (confirm) |
| A-08 | Assumption (FB2 "most restrictive"; review pass 2 worth fixing 2) | The warehouse seed keeps the decided Q4 scopes (Network and Retail-facing) and holds no Network-and-Retail-facing or hub-wide record; the count test fails if one appears. Adding those scopes would widen the decision and needs a change request | Product owner | G3 (confirm) |
| A-09 | Assumption (FB2 "most restrictive"; review pass 2 worth fixing 3) | The backend-for-frontend filter (FR-007a) is also tested with the database mock's own access filter switched off by a test-only scenario, so the test fails if FR-007a is missing; the scenario exists in simulated mode only | Architect | G3 (confirm) |
| P-01 | Proposal | A target with no recorded location is treated as not in Australia; a mock's location counts as not recorded until the catalogue records it (Decided Q1) | Architect | G3 |
| P-02 | Proposal | Pack version raised one minor from the base branch's version; every seed re-derived (as F-007 D4) | Product owner | G3 |
| P-03 | Proposal | Connector limiter with a test-only limit; headroom measured when a product is named | Architect | G3 |
| P-04 | Proposal | Add the warehouse load and report push to the ring-fencing test pack (the reference read is added by Decided Q6) | Compliance owner | G3 |
| P-05 | Proposal | The backend-for-frontend answers reference-data requests within 1.5 seconds for 95% of requests, with its own 1-second limit on the database call, leaving at least half of the 3-second NFR-PERF-02 page target for the rest of the page | Architect | G3 |
| P-06 | Proposal | `opinion` fields are never sent by these connectors, even if the compliance owner approves a target and the catalogue allows the class (stricter than the handling table and DS-13) | Compliance owner | G3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/BASELINE-MANIFEST.md` ("Decisions for this build" #2, #3, #4, #6) | as approved 2026-11-30 | `11ac1faacfb9` |
| `specs/042-data-warehouse-database-and/review/spec-feedback-1.md` (decision for Q1 to Q7) | feedback 1, 2026-12-04 | `9cf1753afd66` |
| `specs/042-data-warehouse-database-and/review/spec-feedback-2.md` (same decision as feedback 1; apply every review finding) | feedback 2, 2026-12-04 | `4014d4d451c6` |
| `specs/042-data-warehouse-database-and/reviews/spec-review.md` (independent review) | pass 2 | `034282ee9ad2` |
| `data/synthetic/generated/seeded-hub-users.json` (**Observed**: seeded executive cleared to Sensitive in both scopes) | pack 2.5.0 | `28786b99557d` |
| `data/synthetic/generated/pack.json` (**Observed**: scopes in use) | pack 2.5.0 | `b9c6a5b3e5bb` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | as in repo | `91a1c1d7b4cf` |
| `features.yml` (F-042 entry) | as in repo | `1e6a6a679132` |
| `specs/048-local-data-pack-at/connector-seed-specifications.md` | as in repo | `c5f9ab8ababa` |
| `data/synthetic/seeds/sys-016.json` (**Observed**) | pack 2.5.0 | `fdcd90fe9c8f` |
| `data/synthetic/seeds/sys-025.json` (**Observed**) | pack 2.5.0 | `48b81c49dbf8` |
| `data/synthetic/seeds/sys-026.json` (**Observed**) | pack 2.5.0 | `e2802df0e5a0` |

## Gate status

G2: not approved (filled only by the approval record)
