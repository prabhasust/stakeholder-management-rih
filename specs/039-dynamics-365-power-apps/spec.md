# Feature Specification: Dynamics 365, Power Apps and Power Pages connectors

**Feature Branch**: `sdd/F-039`
**Feature directory**: `specs/039-dynamics-365-power-apps`
**Created**: 2026-12-04
**Status**: Draft
**Input**: User description: "Feature F-039 - Dynamics 365, Power Apps and Power Pages connectors. Create the feature with --number 39 --short-name dynamics-365-power-apps. Describe WHAT is wanted and why, never how it is built. Brief: Connectors CON-19, CON-20 and CON-21 with their mocks (SIM sections 5.13 and 5.17). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Live use. The customer CRM itself is out of scope for the hub."

## Why this feature exists

**Source**: The hub must have a real connector and a mock for every backend in the connector inventory, proven in simulated mode before the pilot ends, so that a connector exists when a functional requirement arrives (SIM 3.2, 3.3 wave 3; NFR-INT-07; FS D15, D16 @ FS v1.5). Dynamics 365 (CON-19), Power Apps (CON-20) and Power Pages (CON-21) have no functional requirement yet. Their connectors are built to a small, generic set of operations until one is written (SIM A12; FS open item O20). Building them does not bring a customer CRM or external portals into the hub (FS 1.5; SIM A13).

**Terms used here**: "account" and "contact" are the Dynamics 365 record names used in SIM 3.2. They are not hub terms. In the hub, an organisation and a person (stakeholder) are mastered in the hub's own record store (system-of-record matrix). A "submission" is an item posted to an existing Power Pages site. The glossary (v2.2.0) holds only placeholders, so no approved term is overridden.

## Clarifications

### Session 2026-12-04 (specify, headless defaults)

Each item below is also in `clarifications-pending.md` with its options.

### Session 2026-12-04 (spec gate feedback 1)

Decided in `review/spec-feedback-1.md`, written by the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026. The product owner can still change any of them at G2.

- Q1. Which data classes may SYS-015, SYS-024 and SYS-019 receive or return? → **Parked as open item OI-01** for the architect and compliance owner, due before G3. The approval changes `integration-catalogue.yaml`, a human-owned file, so this spec does not decide it. The spec takes the catalogue as it stands: `data_classes: []` means no class is approved, so every field is held back (NFR-INT-08). Detail in FR-013. P-01 stays a proposal only.
- Q1a. Where do SYS-015 and SYS-019 process data? The catalogue holds the placeholder `"<must be Australia>"`, not a recorded location. → Part of OI-01, for the catalogue owner. Until a location is recorded, the placeholder is never read as Australia, and enabling CON-19 or CON-21 is refused (constitution P7; SIM-MCK-11; NFR-INT-08). Detail in FR-013.
- Q2. How much CON-19, CON-20 and CON-21 data does the pack built in this feature hold? → Option B: the Local pack holds a cut that uses only the Local cast. The full SDS 8.3 pilot volumes are built with the Pilot pack (F-036). Detail in FR-028.
- Q3. Which hub actions are offered to a Power App, and which role decides IT-116? → Option A: only hub actions that read and that the web app already offers. The role is the hub role that already allows the action in the web app. No action that creates, changes or deletes a record is offered. Detail in FR-004 and FR-005.
- Q4. What does the hub do with what CON-19 and CON-21 read? → Option A: it returns the data to the caller of the read operation only. It creates and changes no hub record from it. The only thing kept is the record of handed-on submission identifiers. Detail in FR-008 and FR-018.
- Q5. What starts a CON-21 read, and how often? → Option A: the hub's background service or a test starts it, as the service identity. No schedule is switched on in this feature. Detail in FR-007.
- Q6. Do the down, slow and throttled faults apply to the app client mock? → No. In this feature the app client has no down, slow or throttled faults (A-03). Detail in FR-020.
- Q7. What does "two a given user may not see" (SDS 8.3) mean? → At least two records that one named seeded user may not see and another may (A-06). Detail in FR-028.
- Q8. What does a Power App get back for `restricted` or `opinion` content that the web app would show to the same user? → The most restrictive option: CON-20 replies leave that content out, even where the web app would show it. The answer key and the canary test record this. Detail in FR-006.

### Session 2026-12-05 (spec gate feedback 2)

`review/spec-feedback-2.md` repeats the decisions of feedback 1 word for word, and they stay applied as above. Under its "anything else, most restrictive" rule, the review pass 2 blocking finding is settled as an assumption, not a person's decision:

- Q9. While OI-01 is open, which expected results apply to the scenarios that show data flowing? → **Assumed (A-09)**: closing OI-01 is an entry condition for G3. The data-flowing scenarios are the expected results once OI-01 is entered. While it is open, only the fail-closed results in FR-013 apply. If OI-01 closes with no class approved, the spec returns to G2. The product owner confirms this or picks the other option at G2. Detail in FR-013 and in each story's "Expected results and OI-01" note.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read Dynamics 365 accounts and contacts as the signed-in user (Priority: P1)

A hub user's request reaches Dynamics 365 through the backend-for-frontend and the CON-19 connector. The user gets back only the account and contact records that Dynamics 365 lets that user see. The connector never uses an identity that can see more.

**Why this priority**: This is the only behaviour SIM 5.13 asks the Dynamics 365 mock to prove (IT-69). It is the main access risk in the feature.

**Independent Test**: Start the hub and the mocks with the one start command. Call the CON-19 read as two seeded users. Compare each result with the answer key.

**Expected results and OI-01**: Scenarios 1, 2, 4 and 5 are the expected results once OI-01 is entered in the catalogue, which is a G3 entry condition (FR-013, A-09). While OI-01 is open, enabling CON-19 is refused, the mock receives no call, and every field is held back. That is the only expected result then. Scenario 3 holds in both states.

**Acceptance Scenarios**:

1. **Given** the Dynamics 365 mock is seeded and user U1 is signed in, **When** U1 reads accounts and contacts through the hub, **Then** the result holds exactly the records the answer key lists as visible to U1, and the mock's request log shows the call made with U1's own token. (FR-001, FR-002)
2. **Given** at least two access-plant records that U1 may not see and U2 may, **When** U1 and then U2 read them, **Then** U1 gets "not found" or an empty result for each, and U2 gets every one of them. (FR-002, FR-028)
3. **Given** a request to read any Dynamics 365 record type other than account or contact, or to create, change or delete a record, **When** it reaches the connector, **Then** it is refused as an operation the connector does not offer, and the mock receives no call. (FR-001)
4. **Given** a mock reply that holds a field the connector's mapping does not name, **When** the connector maps the reply, **Then** that field is not passed to the hub, and the result holds work details only. (FR-003, FR-015)
5. **Given** a contact the answer key marks as having an out-of-date title, **When** a user reads it through CON-19, **Then** the title comes back as Dynamics 365 holds it, and the hub's own person and organisation records are unchanged (no record created or changed in the record store mock's log). (FR-018)

---

### User Story 2 - A Power App calls hub actions as a named user (Priority: P1)

A Power App calls the hub on behalf of its signed-in user. A user whose role allows the action succeeds. A user without the role is refused, exactly as the web app would refuse them. The app gets no wider access than the web app.

**Why this priority**: IT-116 and NFR-SEC-A12 require it. A new caller is a new door to hub records, so the ring-fence must hold there too.

**Independent Test**: Run the app client mock's 20 scripted calls against the started hub. Compare each outcome with the answer key.

**Expected results and OI-01**: Scenarios 1 and 5 return records only once OI-01 is entered in the catalogue, which is a G3 entry condition (FR-013, A-09). While OI-01 is open, SYS-024 has no approved class. A call that the role allows then succeeds with every field held back, and that is the only expected result. Scenarios 2, 3 and 4 hold in both states.

**Acceptance Scenarios**:

1. **Given** a seeded user whose hub role allows an offered action, **When** the app client calls that action as that user, **Then** the call succeeds and returns only records within the user's scope and sensitivity clearance, with all `restricted` and `opinion` content left out, even where the web app would show it to that user. The answer-key entry for the call records this. (FR-004, FR-006, FR-032)
2. **Given** a seeded user without that role, **When** the app client calls the same action, **Then** the hub refuses it with the same refusal the web app gives, and logs the refusal as a request refused by the custom services. (FR-005)
3. **Given** a call for an action outside the offered list, including any create, change or delete, **When** it reaches the hub, **Then** it is refused, and no record is created or changed. (FR-004)
4. **Given** a record carrying a canary phrase that is outside the caller's scope, and a `restricted` record carrying a canary phrase that is inside the caller's scope and clearance, **When** any offered action is called, **Then** neither canary phrase appears in the reply. The canary test's expected result records both. (FR-006, FR-032)
5. **Given** all 20 scripted calls, **When** they have run, **Then** each outcome (success or refusal) matches its answer-key entry. (FR-005, FR-032)

---

### User Story 3 - Read Power Pages submissions exactly once (Priority: P1)

The hub's service identity reads submissions from an existing Power Pages site. Each submission is handed on once. "Handed on" means returned to the caller of the read operation (the background service or a test). The only thing the hub keeps is the record of handed-on submission identifiers. The hub never writes to the site and never replies to whoever made a submission.

**Why this priority**: IT-117 requires it. NFR-INT-13 forbids anything leaving on its own. FS 1.5 keeps external portals out of scope.

**Independent Test**: Seed the portal site mock, start a read twice, and count what is handed on.

**Expected results and OI-01**: Scenarios 1 to 4 are the expected results once OI-01 is entered in the catalogue, which is a G3 entry condition (FR-013, A-09). While OI-01 is open, enabling CON-21 is refused, the portal site mock receives no call, and nothing is handed on. That is the only expected result then.

**Acceptance Scenarios**:

1. **Given** the portal site mock is seeded, **When** a read is started, **Then** every seeded submission is returned once to the caller of the read operation, the hub keeps only the handed-on identifiers, and the mock's log shows the service identity as the caller. (FR-007, FR-008, FR-018)
2. **Given** a read has finished, **When** a second read is started with no new submissions on the site, **Then** nothing is handed on. (FR-008)
3. **Given** the duplicate fault is switched on, **When** the same submission arrives twice, **Then** it is handed on once. (FR-008, FR-020)
4. **Given** a full read, **When** the portal site mock's request log is examined, **Then** it holds list and read calls only, with no write, reply or message addressed to a submitter. (FR-007, FR-009, FR-018)

---

### User Story 4 - Seeds and answer key built from the pack (Priority: P1)

The data designer runs the pack build. It produces the CON-19, CON-20 and CON-21 data and a seed file for each of the three mocks, built by script with each item's scope, sensitivity, responsible person and permitted viewers. It also writes, for each item, the answer-key entry that says where it is seeded and what each connector test should find.

**Why this priority**: Without seeds there is nothing for the mocks to serve. Without the answer key no connector test has an expected result (SYN-SEED-01, SYN-KEY-06).

**Independent Test**: Run the pack build. Open each of the three seeds and count the items. Check every item against the pack and the answer key.

**Acceptance Scenarios**:

1. **Given** the pack is built, **When** the three seeds are opened, **Then** each records the pack version it came from, and its item counts equal the counts in FR-028 plus exactly two fault fixtures. (FR-028, FR-030, FR-031)
2. **Given** any seed item, **When** it is examined, **Then** it carries scope, sensitivity, responsible person and permitted viewers, and its dates are offsets from T. (FR-030)
3. **Given** a mock starts with a seed built from a different pack version, **When** it loads the seed, **Then** it refuses the seed and does not start serving. (FR-030)
4. **Given** any seed item, **When** it is compared with the pack, **Then** it exists in the pack (or is a listed fault fixture), and its real-interface form and seed form hold the same content and expected result. (FR-030, FR-033)
5. **Given** the CON-19, CON-20 and CON-21 items, **When** they are checked, **Then** none holds restricted or opinion content, every contact is a person in the pack's cast, and every submission is procedural only. (FR-029, FR-033)
6. **Given** each seeded item, **When** its answer-key entry is read, **Then** it names the backends it is seeded into and the expected result of each connector test that uses it (IT-69, IT-116, IT-117 and the fault tests). (FR-032)
7. **Given** a seed file, **When** someone edits it by hand and the pack checks run, **Then** the checks report that it does not match the pack build. (FR-030, FR-033)

---

### User Story 5 - Each connector behaves like every other connector (Priority: P2)

The connector engineer and the test lead see the three connectors offer the same small interface, the same errors, the same modes and the same protections as the connectors already built. The same tests run against them.

**Why this priority**: This is required for every connector (SIM-CON-04 to SIM-CON-08; IT-40 to IT-42, IT-47 to IT-49). It is P2 because the shared framework already exists (F-002).

**Independent Test**: Run each connector's contract, fault, mode, data-class and request-identifier tests in simulated mode.

**Expected results and OI-01**: For CON-19 and CON-21, scenarios 2, 5 and 7 need an enabled connector. They are the expected results once OI-01 is entered in the catalogue, which is a G3 entry condition (FR-013, A-09). While OI-01 is open, the only expected result is the refusal at enable in scenario 4. Scenarios 1, 3, 4 and 6 hold in both states.

**Acceptance Scenarios**:

1. **Given** each of the three connectors, **When** its health check and operation list are asked for, **Then** it answers, and every error it raises is one of the nine shared errors. (FR-010)
2. **Given** each fault mode in turn, **When** a connector call is made, **Then** the connector does the following, and no item is lost or handed on twice:
   - **Throttled**: it waits at least the retry time the mock gave before calling again.
   - **Slow**: it ends the call with "timed out" once its recorded time limit passes.
   - **Down, repeatedly**: it stops calling for its recorded period and reports "unavailable".
   - **Bad data**: it rejects the reply with "bad data", reports it, and carries on with the next item.
   - **Duplicate**: it hands the item on once.

   (FR-011, FR-020)
3. **Given** a simulation environment, **When** a connector's mode is set to live, **Then** the setting is refused and the connector stays off. **And given** the mode is changed from simulated to sandbox, **then** the same package is used with only the setting changed. (FR-012)
4. **Given** a target whose processing location is recorded outside Australia, is not recorded, or is a placeholder (as SYS-015 and SYS-019 are in catalogue v2.7.0), **When** the connector is enabled, **Then** enabling is refused, and the placeholder is never read as Australia. **And given** a planted `restricted` item, `opinion` field and field of a class the target is not approved for, held as fixtures inside the test, **then** none of them crosses:
   - **CON-19 and CON-21**: the test supplies a mock reply holding the planted items, and checks what the connector passes to the hub (as in Story 1 sc. 4). None of them is passed on.
   - **CON-20**: the test checks the reply to the app client. None of them is in it, and the app client mock records that it did not receive them.

   (FR-013, FR-025, FR-034)
5. **Given** a request started in the web app with a request identifier, **When** it reaches a mock, **Then** the same identifier is in the web app, backend-for-frontend, connector and mock logs. (FR-014)
6. **Given** the web app, **When** it tries to reach any of the three mocks or targets directly, **Then** the call fails, and the same request through the backend-for-frontend works. (FR-017)
7. **Given** each connector, **When** its contract tests are run in simulated mode, **Then** they pass against the contract file that its mock also reads. The connector specification exists and states its operations, permission, data classes, limits, error handling, modes, simulation gaps and whether a sandbox exists. The same tests are packaged for a person to run in sandbox mode. (FR-016, FR-034, FR-035)

---

### User Story 6 - Mocks that look like the real interfaces (Priority: P2)

The mock engineer and the developer start every mock with the one start command, with no tenant and no internet. The three new mocks answer like the documented interfaces they copy, apply the seed's access rules, inject faults on request, keep a request log, reset to the seed and show a status page.

**Why this priority**: These are the common mock rules (SIM 5.1, 5.18), needed before the connectors can be proven.

**Independent Test**: Start everything with the one command. Exercise each mock's operations, fault modes, reset and status page.

**Acceptance Scenarios**:

1. **Given** a machine with no network access to Microsoft, **When** the one start command runs, **Then** the three mocks are serving within five minutes, together with the existing mocks. (FR-026)
2. **Given** a call with no token, a real-tenant token or a token not issued by the identity mock, **When** it reaches a mock, **Then** it is refused. (FR-019, FR-023)
3. **Given** a mock token for a seeded user, **When** that user calls the Dynamics 365 mock, **Then** only the records the seed says that user may see come back. (FR-023)
4. **Given** the throttled fault, **When** a call is made, **Then** the mock replies HTTP 429 with a retry time. **And given** the slow fault, **then** the reply comes after a 10-second delay. (FR-020)
5. **Given** calls have changed a mock's state, **When** the status page is opened, **Then** it shows what the mock has received. **When** the reset is called, **Then** the mock returns to its seed state, and its request log is readable by tests. (FR-021, FR-022)
6. **Given** each mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, and the list of real behaviours it leaves out. (FR-024)
7. **Given** the deployment inventory for a client environment profile, **When** it is checked, **Then** it lists none of the three mocks. The mock code sits apart from the connector code. (FR-027)

---

### Edge Cases

- **A user has no Dynamics 365 access at all**: the read returns an empty result, not an error that reveals that records exist. (FR-002)
- **A token expires mid-read**: the connector reports "not signed in" and does not retry with any other identity. (FR-001, FR-010)
- **A contact's title is out of date in Dynamics 365**: the connector returns it as Dynamics 365 holds it. It does not change the hub's person record (FR-018). The answer key marks these contacts.
- **A sensitivity value is missing or unreadable on a seed item**: the mock treats the item as the most restrictive level (constitution P7) and the seed check fails. (FR-030)
- **The app client sends a malformed call or the same call twice**: the hub refuses the malformed call with "bad data". A repeated call is decided again against current access settings, and its effect happens no more than once. (FR-005, FR-020)
- **A submission's read fails part way**: the next read hands on every submission not yet handed on, and none twice. (FR-008, FR-011)
- **A mock is down for longer than the connector's circuit-breaker period**: the connector stops calling and reports "unavailable", and the hub keeps working. (FR-011)
- **A seed item names a viewer who is not a seeded user**: the seed check fails. (FR-030, FR-033)
- **A target's processing location is a placeholder or not recorded**: enabling the connector is refused with the same refusal as a location outside Australia. The placeholder is never read as Australia. (FR-013)
- **A user cleared for `restricted` records calls an offered action through a Power App**: the reply leaves out the `restricted` and `opinion` content the web app would show them. (FR-006)

## Requirements *(mandatory)*

### Functional Requirements

#### CON-19 Dynamics 365

- **FR-001**: The CON-19 connector MUST read account and contact records only, and only as the signed-in user. It MUST offer no other record type and no create, change or delete. It MUST never use an identity that can see more than that user. (src: SIM 3.2 row CON-19, SIM 5.13 @ SIM v1.5; SIM-CON-06 @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5)
- **FR-002**: A user MUST get back only the account and contact records that Dynamics 365 lets them see. In simulated mode, the mock decides this from the seed's permitted viewers. A mock result is early warning only: evidence comes from the sandbox or client Test environment. (src: IT-69, SIM 5.13 "Proves" @ SIM v1.5; SIM-MCK-16 @ SIM v1.5; NFR-INT-11 @ NFR v1.5)
- **FR-003**: The connector MUST pass on only the work details of government stakeholders and their organisations (names, position titles, work email and work phone, organisation names). It MUST NOT pass on any customer, premises, metering, health or life-support data, any government or financial identifier, or any personal contact detail. A field not in the mapping MUST NOT be passed on. (src: FS 1.5 out of scope, FS-DM-07 @ FS v1.5; DC-06 @ Data Classification and Privacy Standard v2.4.0; REG-009 row @ Domain overlay v2.4.0)

#### CON-20 Power Apps

- **FR-004**: The hub MUST offer a Power App a closed list of hub actions, called as the app's signed-in user through the backend-for-frontend. The list MUST hold only actions that read and that the web app already offers. It MUST hold no action that creates, changes or deletes a record. Any other action MUST be refused. (src: SIM 3.2 row CON-20, SIM 5.17 app client @ SIM v1.5; SIM A12 @ SIM v1.5; FS O20 @ FS v1.5; Q3, spec feedback 1)
- **FR-005**: The hub MUST check the caller's token on every Power App call. A user whose hub role allows the action MUST succeed. A user without that role MUST be refused with the same refusal the web app gives, and the refusal MUST be logged as a request refused by the custom services. (src: IT-116 @ SIM v1.5; NFR-SEC-A12, NFR-SEC-L01 @ NFR v1.5; Q3, spec feedback 1)
- **FR-006**: A Power App call MUST apply the same scope, sensitivity and hidden-field rules as the web app, and MUST fail closed. In addition, a CON-20 reply MUST leave out all `restricted` and `opinion` content, even where the web app would show it to the same user. `restricted` covers any record at the top sensitivity level or in a ring-fenced scope. The answer key (FR-032) and the canary test (Story 2 sc. 4) record this. The ring-fencing test pack and the access probe MUST cover this caller. (src: NFR-RF-01, NFR-INT-08 @ NFR v1.5; DC-05 and the `restricted` definition @ Data Classification and Privacy Standard v2.4.0; constitution P7, P10; Q8, spec feedback 1)

#### CON-21 Power Pages

- **FR-007**: The CON-21 connector MUST list and read submissions from an existing Power Pages site. It MUST act as a service identity with the least permission that does the job. That identity MUST be recorded with its reason in the connector specification and listed with its reason in the connector inventory (D19). The catalogue owner makes the inventory entry; this feature adds no service identity beyond the one SIM 3.2 already lists. A read MUST be started by the hub's background service or by a test. No schedule is switched on in this feature. The connector MUST NOT write to the site or reply to anyone who made a submission. (src: SIM 3.2 row CON-21 and service-identity table, SIM 5.17 portal site, SIM-CON-06 @ SIM v1.5; NFR-SEC-A11 and D19, NFR-INT-13 @ NFR v1.5; Q5, spec feedback 1)
- **FR-008**: Each submission MUST be handed on exactly once. "Handed on" means returned to the caller of the read operation (the background service or a test). A repeated read MUST NOT hand on a submission already handed on, and a submission delivered twice by the site MUST be handed on once. No submission MUST be lost when a read fails part way. The record of handed-on submission identifiers is the only thing the hub keeps. (src: IT-117 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; Q4, spec feedback 1)
- **FR-009**: Reading an existing site MUST NOT bring external self-service portals into the hub: the hub offers nothing to portal users. (src: FS 1.5 and "Connectors and mock services" note @ FS v1.5; SIM A13 @ SIM v1.5)

#### All three connectors

- **FR-010**: Each connector MUST offer a health check and a list of its operations. Every error it raises MUST be one of the nine shared errors: not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate. (src: SIM-CON-04 @ SIM v1.5)
- **FR-011**: Each connector MUST put a time limit on each call and retry with growing waits. It MUST honour the retry time the backend gives, stop calling a backend that keeps failing for a set period, and lose no item. Its values MUST be recorded in its connector specification. (src: SIM-CON-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5)
- **FR-012**: Each connector MUST run in simulated, sandbox and live modes, chosen by one setting per connector per environment, with the same code in every mode. Simulation environments MUST refuse the live setting. This feature MUST set no connector to live. (src: SIM-MCK-08, IT-41, IT-42 @ SIM v1.5; NFR-INT-05, NFR-INT-02 @ NFR v1.5)
- **FR-013**: Each connector MUST send or pass on a field only to a target whose catalogue entry lists that field's data class. It MUST never pass on `restricted` or `opinion` content. It MUST refuse to be enabled for a target whose processing location is recorded outside Australia, is not recorded, or is a placeholder; a placeholder MUST never be read as Australia. The catalogue is taken as it stands (v2.7.0):
  - SYS-015, SYS-024 and SYS-019 list no data class (`data_classes: []`). Until the catalogue owner enters classes (open item OI-01), IT-69, IT-116 and IT-117 are expected to hold every field back, and the answer key records that expected result.
  - SYS-015 and SYS-019 hold the placeholder `"<must be Australia>"`. Until a location is recorded (OI-01), enabling CON-19 or CON-21 is expected to be refused. SYS-024 records "Australia geography".
  - Closing OI-01 (the catalogue entries made by their owners) is an entry condition for G3: the plan does not start while it is open (A-09). The acceptance scenarios of Stories 1, 2, 3 and 5 that show data flowing are the expected results once OI-01 is entered. While OI-01 is open, the only expected results are the fail-closed ones above, and they are tested as a fail-closed check. If OI-01 closes with no class approved (option C), the spec returns to G2 to mark those scenarios and IT-69, IT-116, IT-117 and NFR-INT-07 as deferred.

  (src: NFR-INT-08, NFR-ARC-02 @ NFR v1.5; SIM-MCK-11, IT-48, IT-49 @ SIM v1.5; integration-catalogue.yaml v2.7.0 SYS-015, SYS-024, SYS-019; constitution P7; Q1, Q1a, spec feedback 1; A-09)
- **FR-014**: One request identifier MUST be carried from the web app through the backend-for-frontend and the connector to the mock, and MUST appear in the mock's request log. For CON-21 reads started without a user, the identifier starts at the background service. (src: SIM-MCK-12, IT-47 @ SIM v1.5)
- **FR-015**: The mapping between each backend's fields and the hub's data model MUST sit in one place per connector and MUST be tested. (src: SIM-CON-07 @ SIM v1.5)
- **FR-016**: Each connector MUST have a written connector specification and a contract file that its mock reads too. The specification covers operations, permission used, the data classes it may send, limits, handling of each backend error, modes, and what the simulation cannot prove. (src: SIM-CON-02, SIM-CON-03, SIM-MCK-01 @ SIM v1.5)
- **FR-017**: The web app MUST NOT be able to reach any of the three targets or their mocks directly. Only the backend-for-frontend route MUST work. (src: SIM-DIR-03, IT-44 @ SIM v1.5; NFR-INT-06 @ NFR v1.5)
- **FR-018**: Data read through CON-19 or CON-21 MUST be returned to the caller of the read operation only. It MUST create and change no hub record. The only thing the hub keeps is the record of handed-on submission identifiers. Nothing MUST be sent to a person or organisation outside the client. (src: FS O20 and "Connectors and mock services" note @ FS v1.5; NFR-INT-13 @ NFR v1.5; constitution P19, P20; Q4, spec feedback 1)

#### Mocks

- **FR-019**: A mock MUST exist for each backend: a Dynamics 365 mock (SIM 5.13), an app client mock that calls hub actions as a named user (SIM 5.17), and a portal site mock that lists and reads submissions (SIM 5.17). Each MUST be reached through its connector, whose address is a setting, and MUST require a key or token held in the key vault. (src: SIM-MCK-03, SIM-MCK-04, SIM-MCK-13 @ SIM v1.5; NFR-INT-09 @ NFR v1.5)
- **FR-020**: Each mock MUST offer the fault modes switched by the scenario engine: down, slow (10-second delay), throttled (HTTP 429 with a retry time), bad data (malformed reply) and duplicate (same item twice). The app client is a caller, not a service. For it, bad data means a malformed call and duplicate means the same call twice. In this feature the app client has no down, slow or throttled faults, and this is listed as left out (FR-024). (src: SIM-MCK-05, SIM-M365-02 @ SIM v1.5; A-03, Q6, spec feedback 1)
- **FR-021**: Each mock MUST keep a request log that tests can read, a reset that returns it to its seed state, and a small status page showing what it has received. (src: SIM-MCK-06, SIM-MCK-07 @ SIM v1.5)
- **FR-022**: Each mock MUST keep state during a run, start from its seed file, and return to that seed on reset. (src: SIM-MCK-15 @ SIM v1.5)
- **FR-023**: Each mock MUST check the caller's token and return only what that caller may see, using the access rules in the seed. It MUST accept only tokens issued by the identity mock and refuse a real token. (src: SIM-MCK-16, SIM-M365-04 @ SIM v1.5)
- **FR-024**: For the operations it copies, each mock MUST use the same addresses, field names, paging and error format as the documented interface. Each MUST carry its own version and the version of the real interface it copies. Each MUST list every real behaviour it leaves out, and those items MUST be added to SIM section 13's list through the owner. (src: SIM-M365-01, SIM-M365-05, SIM-MCK-17 @ SIM v1.5)
- **FR-025**: Each mock MUST record every field it receives, and a test MUST fail if a mock receives a field whose data class its target is not approved to receive. CON-19 and CON-21 only read, so their mocks receive queries and no data fields; for them the data-class filter test checks what the connector passes to the hub from a reply the test supplies. For CON-20 it checks the reply to the app client (FR-034). (src: SIM-MCK-10 @ SIM v1.5; spec feedback 1)
- **FR-026**: The three mocks MUST start with the project's one start command, on a developer's machine and in the build pipeline. They MUST need no tenant and no internet access, and all mocks MUST be ready within five minutes. Each MUST be served by that started system. (src: SIM-MCK-14, SIM-TEN-08, IT-101 @ SIM v1.5; constitution P10)
- **FR-027**: The mocks MUST be kept apart from connector code. They MUST never be deployed to a client environment, never hold real data, and never accept or issue a credential that works on a real system. (src: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5)

#### Pack data, seeds and answer key

- **FR-028**: The pack build MUST produce the following data for these backends in the Local pack:
  - **CON-19**: one account for each stakeholder organisation in the Local pack (not Evoenergy), and one contact for each government person in the Local pack. At SDS 9.1 Local size that is exactly 10 accounts and 40 contacts. At least one contact has an out-of-date position title. There are at least two access-plant records: records that one named seeded user may not see and another may (A-06).
  - **CON-20**: 20 scripted calls to hub actions as named users, including at least one call by a user without the role.
  - **CON-21**: 30 submissions to a consultation from invented people in the cast.

  The Pilot pack sizes from SDS 8.3 (60 accounts, 150 contacts, 20 calls, 30 submissions) are built with the Pilot pack. (src: SDS 8.3 rows CON-19, CON-20, CON-21, SDS 9.1 Local row @ SDS v1.3; Q2, Q7, spec feedback 1)
- **FR-029**: This data MUST use the same cast, organisations and timeline as the rest of the pack. It MUST be built from existing pack items wherever possible. It MUST hold no restricted or opinion content and MUST meet every safety rule in SDS section 3. Every person named MUST come from the pack's screened cast: this feature creates no new invented name, so name screening stays as Manifest decision 5 sets it. Submissions MUST be procedural only and MUST state no unpublished government decision, determination, price, date or position as fact. Every item MUST carry the simulated-data marking. (src: SYN-EXT-01 to SYN-EXT-04, SYN-SAF-03, SYN-SAF-04, SYN-SAF-10 @ SDS v1.3; SIM-DAT-01 to SIM-DAT-03 @ SIM v1.5; Manifest decision 5)
- **FR-030**: A seed file MUST be built by script from the pack for each of the three mocks, and never by hand. Each seed item MUST carry its scope, sensitivity, responsible person and who may see it. Dates MUST be kept as offsets from T and re-based when the mocks start. The seed MUST record the pack version it was built from, and a mock MUST refuse a seed built from a different pack version. A seed MUST contain no item that is not in the pack, except the fault fixtures. (src: SYN-SEED-01 to SYN-SEED-05, SYN-TIM-01 @ SDS v1.3; SIM-MCK-15, SIM-MCK-16 @ SIM v1.5)
- **FR-031**: Each of the three mocks MUST have exactly two fault fixtures, one duplicate item and one malformed item. They MUST be listed with the other fault fixtures and left out of the volume counts. (src: SDS 9.6 "Fault fixtures" row, SYN-CHK-19 @ SDS v1.3)
- **FR-032**: For each item, the answer key MUST record which backends it is seeded into and the expected result of each connector test that uses it: who may see it (IT-69), success or refusal (IT-116), handed on once (IT-117), and its fault-test outcome. For CON-20 it MUST record that `restricted` and `opinion` content is left out of the reply even where the web app would show it (FR-006). It MUST record the expected results for the catalogue version it was built against, including the held-back fields and refused enabling of FR-013 while OI-01 is open. The answer key MUST never be loaded into the hub. (src: SYN-KEY-06, SYN-KEY-04 @ SDS v1.3)
- **FR-033**: The pack checks MUST confirm the following for these three backends:
  - each seed is built from the current pack version, and its counts match the pack;
  - each item's real-interface form and seed form agree;
  - no item holds restricted or opinion content;
  - each backend has data or scripted calls.

  (src: SYN-CHK-15 to SYN-CHK-18 @ SDS v1.3)

#### Tests and evidence

- **FR-034**: Each connector MUST have contract tests run in simulated mode, a test for each fault type that applies to it (FR-020), a data-class filter test and a request-identifier test. The data-class filter test MUST check, for CON-19 and CON-21, what the connector passes to the hub from a reply the test supplies, and for CON-20, the reply to the app client. Its planted `restricted` item, `opinion` field and unapproved-class field MUST be fixtures inside the test, not seed items: the pack gains no item for them (FR-030). (src: SIM-CON-08, SIM-MCK-09 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; spec feedback 1)
- **FR-035**: The same contract tests MUST be ready for a person to run in sandbox mode against Evo-Sim, for CON-20 and CON-21, and for CON-19 only if UST holds a Dynamics 365 licence there (SIM Q12). Where no sandbox exists, that MUST be recorded so that the connector is proved in the client's Test environment instead. The agent does not run sandbox mode. (src: SIM 3.2 Sandbox column, SIM-SBX-01 to SIM-SBX-03, IT-40 @ SIM v1.5; constitution P18)

### Key Entities

- **Dynamics 365 account**: an organisation record held in Dynamics 365. Read only. It overlaps a hub organisation. Classes: `public` (organisation name) and `general`.
- **Dynamics 365 contact**: a person record held in Dynamics 365, limited to work details. Read only. It overlaps a person in the cast. Class: `general-personal`.
- **Power App call**: one call to an offered hub action, made as a named user. It has an expected outcome of success or refusal.
- **Portal submission**: an item posted to a consultation on an existing Power Pages site. It holds the submitter's name (`general-personal`) and procedural text (`general`).
- **Seed item**: the pack-derived form of one of the above. It carries scope, sensitivity, responsible person, permitted viewers, date offset and pack version.
- **Answer-key entry**: per item, the backends it is seeded into and the expected result of each connector test. Test-only.
- **Fault fixture**: one duplicate and one malformed item per mock. Left out of the volume counts.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With OI-01 entered in the catalogue (a G3 entry condition, A-09), IT-69, IT-116 and IT-117 pass in the simulated suite. Records are returned to the callers the answer key names, 100% of results match the answer key, with 0 records returned that the answer key marks as not visible to the caller, and 0 `restricted` or `opinion` values in any CON-20 reply. (src: IT-69, IT-116, IT-117 @ SIM v1.5; FR-006, FR-013)
- **SC-002**: For each of the three connectors, every applicable fault type (five for CON-19 and CON-21; bad data and duplicate for CON-20) has a passing test, with 0 items lost and 0 items handed on twice. (src: SIM-CON-08, SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5)
- **SC-003**: Seed item counts equal FR-028 exactly, plus exactly two fault fixtures per mock. 100% of seed items carry scope, sensitivity, responsible person and permitted viewers. (src: SYN-SEED-02, SYN-CHK-15, SYN-CHK-19 @ SDS v1.3)
- **SC-004**: 100% of seeded items have an answer-key entry that names their backends and expected test results. (src: SYN-KEY-06 @ SDS v1.3)
- **SC-005**: The mocks are ready within five minutes of the one start command on a machine with no network access to Microsoft. (src: SIM-MCK-14 @ SIM v1.5)
- **SC-006**: In each connector's data-class filter test, every planted fixture (one `restricted` item, one `opinion` field, one field of a class the target is not approved for) is present in the input and absent from the output: 3 of 3 held back from what CON-19 and CON-21 pass to the hub, and 3 of 3 held back from the CON-20 reply. The test fails if the fixtures are missing from its input. (src: SIM-MCK-10 @ SIM v1.5; NFR-INT-08 @ NFR v1.5)
- **SC-007**: The live setting is refused for all three connectors in every simulation environment. 0 connectors are left set to live. (src: SIM-MCK-08, IT-42 @ SIM v1.5)
- **SC-008**: The portal site mock's request log shows 0 writes and 0 items addressed to a submitter after a full run. (src: NFR-INT-13, IT-127 @ SIM v1.5)

## Scope coverage (governed-sdd)

Every ID the feature claims. "In" names the requirement and the acceptance scenario that cover it.

| Baseline ID | Source doc @ version | Spec section | Status (in / out / deferred) |
|---|---|---|---|
| CON-19 / SYS-015 | SIM v1.5 3.2; catalogue v2.7.0 | FR-001 to FR-003; Story 1 sc. 1-4 | in |
| CON-20 / SYS-024 | SIM v1.5 3.2; catalogue v2.7.0 | FR-004 to FR-006; Story 2 sc. 1-5 | in |
| DC-05; `restricted` definition | Data Classification and Privacy Standard v2.4.0 | FR-006; Story 2 sc. 1, 4 | in |
| DC-06 | Data Classification and Privacy Standard v2.4.0 | FR-003; Story 1 sc. 4 | in |
| REG-001 (ring-fencing), REG-002 (Australia only), REG-003 (privacy) | overlay v2.4.0 | FR-006, FR-013, FR-003; Story 2 sc. 4, Story 5 sc. 4, Story 1 sc. 4 | in as listed obligations; applicability is decided in the overlay, not here. REG-003 privacy assessment is drafted before G3 |
| CON-21 / SYS-019 | SIM v1.5 3.2; catalogue v2.7.0 | FR-007 to FR-009; Story 3 sc. 1-4 | in |
| SIM 5.13 Dynamics 365 | SIM v1.5 | FR-001, FR-002, FR-019; Story 1 sc. 1-2 | in (simulated form). Sandbox form depends on licence, SIM A9/Q12: out, a person runs it (FR-035) |
| SIM 5.17 App client, Portal site rows | SIM v1.5 | FR-004, FR-007, FR-019; Story 2 sc. 1, Story 3 sc. 1 | in. Assistant client row is F-029; Messaging row is F-040 |
| SIM A12, A13; FS O20; FS 1.5 note | SIM v1.5; FS v1.5 | FR-004, FR-009, FR-018; Story 1 sc. 5, Story 2 sc. 3, Story 3 sc. 4 | in |
| FS-DM-07; REG-009 | FS v1.5; overlay v2.4.0 | FR-003; Story 1 sc. 4 | in |
| SIM-CON-01 | SIM v1.5 | FR-001, FR-004, FR-007 (connectors are production code); Story 5 sc. 3 | in |
| SIM-CON-02, SIM-CON-03 | SIM v1.5 | FR-016; Story 5 sc. 7 | in |
| SIM-CON-04 | SIM v1.5 | FR-010; Story 5 sc. 1 | in |
| SIM-CON-05 | SIM v1.5 | FR-011; Story 5 sc. 2 | in |
| SIM-CON-06 | SIM v1.5 | FR-001, FR-007; Story 1 sc. 1, Story 3 sc. 1 | in |
| SIM-CON-07 | SIM v1.5 | FR-015; Story 1 sc. 4 | in |
| SIM-CON-08 | SIM v1.5 | FR-034; Story 5 sc. 2, 4, 5, 7 | in |
| SIM-CON-09; NFR-INT-12 | SIM v1.5; NFR v1.5 | — | out: certification is needed only before live, and live is out of scope. A named person certifies before a client switches a connector to live |
| SIM-CON-10 | SIM v1.5 | FR-027; Story 6 sc. 7 | in |
| SIM-MCK-01 | SIM v1.5 | FR-016; Story 5 sc. 7 | in |
| SIM-MCK-02 | SIM v1.5 | — | out: the one mock hub package and its hosting are F-002 and F-011. These mocks join it |
| SIM-MCK-03, SIM-MCK-04 | SIM v1.5 | FR-019; Story 6 sc. 2 | in |
| SIM-MCK-05 | SIM v1.5 | FR-020; Story 5 sc. 2, Story 6 sc. 4 | in |
| SIM-MCK-06, SIM-MCK-07 | SIM v1.5 | FR-021; Story 6 sc. 5 | in |
| SIM-MCK-08 | SIM v1.5 | FR-012; Story 5 sc. 3 | in |
| SIM-MCK-09 | SIM v1.5 | FR-034, FR-035; Story 5 sc. 7 | in (simulated). Sandbox half run by a person |
| SIM-MCK-10 | SIM v1.5 | FR-025; Story 5 sc. 4 | in |
| SIM-MCK-11 | SIM v1.5 | FR-013; Story 5 sc. 4 | in. A placeholder location is refused; recording the location is OI-01 |
| SIM-MCK-12 | SIM v1.5 | FR-014; Story 5 sc. 5 | in |
| SIM-MCK-13 | SIM v1.5 | FR-019; Story 6 sc. 1 | in |
| SIM-MCK-14 | SIM v1.5 | FR-026; Story 6 sc. 1 | in |
| SIM-TEN-08 | SIM v1.5 | FR-026; Story 6 sc. 1 | in (SIM-LOCAL, no tenant) |
| SIM-MCK-15 | SIM v1.5 | FR-022, FR-030; Story 6 sc. 5 | in |
| SIM-MCK-16 | SIM v1.5 | FR-002, FR-023; Story 1 sc. 2, Story 6 sc. 3 | in |
| SIM-MCK-17 | SIM v1.5 | FR-024; Story 6 sc. 6 | in |
| SIM-MCK-18 | SIM v1.5 | FR-027; Story 6 sc. 2, 7 | in |
| SIM-M365-01, SIM-M365-05 | SIM v1.5 | FR-024; Story 6 sc. 6 | in |
| SIM-M365-02 | SIM v1.5 | FR-020; Story 6 sc. 4 | in |
| SIM-M365-03 | SIM v1.5 | — | out: none of the copied operations uses change notifications (Inferred from SIM 3.2 and 5.17: read, list, call) |
| SIM-M365-04 | SIM v1.5 | FR-023; Story 6 sc. 2 | in |
| SIM-M365-06 | SIM v1.5 | — | out: applies after a person runs the sandbox suite; F-036 collects sandbox results |
| SIM-SBX-01 to SIM-SBX-03 | SIM v1.5 | FR-035; Story 5 sc. 7 | in (tests ready and gaps recorded). The sandbox run is by a person |
| SIM-DIR-03 / IT-44 | SIM v1.5 | FR-017; Story 5 sc. 6 | in |
| IT-40 | SIM v1.5 | FR-035; Story 5 sc. 7 | in (tests ready). Comparison of results: a person, sandbox |
| Manifest decision 4 (WVR-002), decision 5 | Manifest | FR-029; Governance flags (AI) | in: build-time writing only; no new names |
| IT-41, IT-42 | SIM v1.5 | FR-012; Story 5 sc. 3 | in |
| IT-47 | SIM v1.5 | FR-014; Story 5 sc. 5 | in |
| IT-48 | SIM v1.5 | FR-013, FR-025, FR-034; Story 5 sc. 4; SC-006 | in (filter test per connector, SIM-CON-08, with fixtures inside the test). IT-48 as written names the SaaS, warehouse and reporting mocks (F-041, F-042) |
| IT-49 | SIM v1.5 | FR-013; Story 5 sc. 4 | in (outside, unrecorded or placeholder location refused) |
| IT-69 | SIM v1.5 | FR-002, FR-013; Story 1 sc. 1-2; SC-001 | in, once OI-01 is entered (a G3 entry condition, A-09). While it is open, only the fail-closed result is expected |
| IT-116 | SIM v1.5 | FR-005, FR-013; Story 2 sc. 1-2, 5; SC-001 | in. The refusal side holds in both states. Records are returned only once OI-01 is entered (A-09) |
| IT-117 | SIM v1.5 | FR-008, FR-013; Story 3 sc. 1-3; SC-001 | in, once OI-01 is entered (a G3 entry condition, A-09). While it is open, only the fail-closed result is expected |
| IT-127 | SIM v1.5 | FR-007, FR-018; Story 3 sc. 4; SC-008 | in for the portal site mock. The full run is F-036 |
| IT-101 | SIM v1.5 | FR-026; Story 6 sc. 1 | in for these three mocks |
| SIM-DAT-01 to SIM-DAT-03 | SIM v1.5 | FR-029; Story 4 sc. 5 | in |
| SDS 8.3 rows CON-19, CON-20, CON-21 | SDS v1.3 | FR-028; Story 4 sc. 1 | in at Local size. Pilot size: F-036 (Q2) |
| SYN-EXT-01 to SYN-EXT-04 | SDS v1.3 | FR-029; Story 4 sc. 5 | in |
| SYN-EXT-05 | SDS v1.3 | — | out: Dynamics 365, Power Apps and Power Pages are named products, not generic backends. Redesign follows when a functional requirement is written (FS O20) |
| SYN-SAF-03, SYN-SAF-04, SYN-SAF-10 | SDS v1.3 | FR-029; Story 4 sc. 5 | in |
| SYN-SEED-01 to SYN-SEED-05 | SDS v1.3 | FR-030; Story 4 sc. 1-4, 7 | in |
| SYN-SEED-06 | SDS v1.3 | — | out: applies only to the assistant mock (CON-11), carried by F-019 |
| SYN-TIM-01 | SDS v1.3 | FR-030; Story 4 sc. 2 | in |
| SDS 9.6 Fault fixtures row; SYN-CHK-19 | SDS v1.3 | FR-031; Story 4 sc. 1 | in |
| SYN-KEY-04, SYN-KEY-06 | SDS v1.3 | FR-032; Story 4 sc. 6, Story 2 sc. 5 | in |
| SYN-CHK-15 to SYN-CHK-18 | SDS v1.3 | FR-033; Story 4 sc. 4, 5, 7 | in |
| NFR-INT-02 | NFR v1.5 | FR-012 | in as a prohibition: no live use. The approval itself is out of scope |
| NFR-INT-03 | NFR v1.5 | FR-008, FR-011; Story 3 sc. 3, Story 5 sc. 2 | in |
| NFR-INT-05 | NFR v1.5 | FR-012, FR-034; Story 5 sc. 3, 7 | in |
| NFR-INT-06 | NFR v1.5 | FR-017; Story 5 sc. 6 | in |
| NFR-INT-07; SIM 3.2, 3.3 wave 3; FS D15, D16 | NFR v1.5; SIM v1.5; FS v1.5 | FR-001 to FR-009, FR-013, FR-034; Stories 1 to 3, Story 5 sc. 7 | in (proven in simulated mode), once OI-01 is entered (a G3 entry condition, A-09). If OI-01 closes with no class approved, the spec returns to G2 and this row becomes deferred |
| NFR-INT-08 | NFR v1.5 | FR-006, FR-013, FR-025, FR-034; Story 2 sc. 1, Story 5 sc. 4; SC-006 | in, against the catalogue as it stands (every field held back until OI-01 closes) |
| NFR-ARC-02 | NFR v1.5 | FR-013; Story 5 sc. 4 | in (Australian processing location required; placeholder refused) |
| NFR-INT-09 | NFR v1.5 | FR-019, FR-026; Story 6 sc. 1 | in |
| NFR-INT-10 | NFR v1.5 | FR-027; Story 6 sc. 2, 7 | in |
| NFR-INT-11 | NFR v1.5 | FR-002 | in (mock results are early warning only) |
| NFR-INT-13 | NFR v1.5 | FR-007, FR-018; Story 3 sc. 4 | in |
| NFR-SEC-A11 (with D19) | NFR v1.5 | FR-001, FR-007; Story 1 sc. 1, Story 3 sc. 1 | in. The connector inventory entry is made by the catalogue owner |
| NFR-SEC-A12 | NFR v1.5 | FR-005; Story 2 sc. 2 | in |
| NFR-SEC-L01 (refused requests) | NFR v1.5 | FR-005; Story 2 sc. 2 | in |
| NFR-RF-01 | NFR v1.5 | FR-006; Story 2 sc. 4 | in |
| NFR-AVL-11 | NFR v1.5 | FR-011; Story 5 sc. 2 | in |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub user (seeded engager or other role) | Reads Dynamics 365 accounts and contacts through the hub. Is the named user behind Power App calls | Their own scope and clearance; nothing wider (FR-001, FR-006) |
| Seeded user without the role | Is refused by the hub when the app client calls an action as them (IT-116) | None for the action |
| Hub service identity for CON-21 | Lists and reads portal submissions with no user present | Least permission, recorded with its reason in the connector specification (SIM-CON-06) and listed with its reason in the connector inventory (NFR-SEC-A11, D19) |
| Catalogue owner | Makes the connector inventory entry for the CON-21 service identity; enters data classes and processing locations once OI-01 is decided | — |
| Background service | Starts a CON-21 read (FR-007) | As the service identity |
| Data designer | Runs the pack build that produces the data, seeds and answer key | Synthetic data only |
| Mock engineer, connector engineer, test lead | Build and run the mocks, connectors and tests in simulated mode | Synthetic data only; no tenant |
| Person running sandbox mode | Runs the same contract tests against Evo-Sim (FR-035) | Evo-Sim test accounts; no client data |
| Architect with compliance owner | Decide the data classes for SYS-015, SYS-024 and SYS-019 (OI-01, before G3) | — |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Dynamics 365 account: organisation name | `public` | New (read only, not stored) | No |
| Dynamics 365 account: other organisation work details | `general` | New (read only, not stored) | No |
| Dynamics 365 contact: name, position title, work email, work phone | `general-personal` | New (read only, not stored) | Yes, work details only |
| Power App call: action name, outcome | `general` | New (test data) | No |
| Records returned to a Power App | The class of each existing field, unchanged; `restricted` and `opinion` content left out (FR-006) | Existing | Possibly. Web app rules, plus the FR-006 exclusion |
| Portal submission: submitter name | `general-personal` | New (read only) | Yes, work details only |
| Portal submission: text, consultation reference | `general` / `public` | New (read only) | No |
| Record of submissions already handed on | `general` (identifiers only) | New | No |
| Seed access metadata (scope, sensitivity, responsible person, permitted viewers) | `general` | Existing form, new items | Refers to seeded users |
| Answer-key entry | `general`, test-only | Existing form, new entries | No |
| Mock request log (fields received) | `security`, test-only | Existing form | Refers to seeded users |
| Customer, premises, metering, life-support data, identifiers, personal contact details | `prohibited` | Never generated, never read | — |

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-015 Dynamics 365 | CON-19 | Hub reads (as the signed-in user) | Account and contact records | None approved (catalogue `data_classes: []`), so every field is held back. P-01 proposes `public`, `general`, `general-personal` (OI-01). Location: placeholder, so enabling is refused (OI-01) | None (`not_approved`; NFR-INT-02) |
| SYS-024 Power Apps | CON-20 | Inbound: the app calls the hub (as the signed-in user) | Calls to offered read actions; their replies | None approved (catalogue `data_classes: []`). P-01 proposes the classes of the offered actions' fields, excluding `restricted` and `opinion` (OI-01). Location: "Australia geography" | None (`not_approved`) |
| SYS-019 Power Pages | CON-21 | Hub reads (as a service identity) | Submissions from an existing site | None approved (catalogue `data_classes: []`). P-01 proposes `public`, `general`, `general-personal` (OI-01). Location: placeholder, so enabling is refused (OI-01) | None (`not_approved`) |
| SYS-001 Microsoft Entra ID (identity mock) | CON-01 (existing) | Tokens for seeded users | Test tokens only | `general-personal` | Existing; no change |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-02 | No live connection without approval. Live is out of scope |
| NFR-INT-03 | Retry, lose no item, report failures (FR-008, FR-011) |
| NFR-INT-05 | Three modes, same code, same contract tests (FR-012, FR-034) |
| NFR-INT-06 | No direct call from the web app to these targets (FR-017) |
| NFR-INT-07 | A connector for every backend, proven in simulated mode before the pilot ends |
| NFR-INT-08 | Data-class filter and Australia-only targets (FR-013) |
| NFR-INT-09, NFR-INT-10 | A mock for every backend; mocks never reach a client (FR-019, FR-027) |
| NFR-INT-11 | Mock access results are early warning, not evidence (FR-002) |
| NFR-INT-12 | Certification before live (out of scope, noted) |
| NFR-INT-13 | Nothing leaves on its own (FR-007, FR-018) |
| NFR-SEC-A11 | Act as the signed-in user; service identity listed with its reason in the connector specification and the connector inventory, D19 (FR-001, FR-007) |
| NFR-SEC-A12 | Token checked on every request; role refusal (FR-005) |
| NFR-SEC-L01 | Refused requests logged (FR-005) |
| NFR-RF-01 | Ring-fence enforced on the new Power App door (FR-006) |
| NFR-AVL-11 | Failed reads retried, none lost (FR-011) |
| NFR-ARC-02 | Australian processing location for every target; a placeholder location is refused (FR-013) |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes. A Power App caller (CON-20) is a new door to hub records. Dynamics 365 records are returned to hub callers | Ring-fencing and residency assessment (D14) before G3. The new door joins the ring-fencing test pack and the access probe |
| Scores, ranks, profiles or records opinion about a person | No. No opinion content is generated or read (FR-013, FR-029) | — |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes: SYS-015, SYS-024, SYS-019 | A connector specification (D11) for each of CON-19, CON-20, CON-21. Each mock is built in this feature before its connector |
| Needs live use of a system the catalogue marks `not_approved` | No. All three are `not_approved`, and live is out of scope | Approval under NFR-INT-02 before any live use |
| The web app would call a service directly, not through the backend-for-frontend | No (FR-017) | — |
| Sends anything to a person or system outside the organisation | No. CON-21 never writes to the site or replies to a submitter (FR-007, FR-018) | — |
| Adds an AI behaviour, source or agent | Yes, at build time only. The coding agent writes the invented synthetic content (submission text and templates) under waiver WVR-002 (Manifest decision 4). No AI runs in the hub or in any mock. No AI source or agent is added | WVR-002 conditions apply, checked at F-036. Whether NFR-AI-11 and NFR-AI-12 or review E09 are triggered is for the reviewer; the agent does not decide it |
| Adds a licence, service or usage charge | Possibly. Simulated mode adds none. A Dynamics 365 trial or developer licence in Evo-Sim is needed only for CON-19 sandbox mode (SIM 4.2, A9, Q12), and UST decides it | Cost model (D13) at plan, stating the simulated-mode cost and the conditional licence |
| Touches a regulatory obligation | Yes (listed; applicability not decided here) | `REG-001` (ring-fencing, FR-006), `REG-002` (Australia only, FR-013), `REG-003` (privacy, FR-003, FR-007), `REG-009` (never customer or life-support data, FR-003). For REG-003, a privacy assessment for this feature is drafted before G3 with the privacy-impact skill, covering contacts' work details (CON-19) and submitter names (CON-21). The compliance owner decides it |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Q2 (decided, spec feedback 1): the Local pack holds the CON-19 cut in FR-028. The SDS 8.3 pilot volumes come with the Pilot pack (F-036) | Product owner | Decided |
| A-02 | Assumption | Q3 (decided, spec feedback 1): only read actions already offered by the web app are offered to a Power App. The role is the existing hub role for the action | Product owner, security lead | Decided |
| A-03 | Assumption | Q6 (decided, spec feedback 1): the app client mock is a caller. In this feature it has no down, slow or throttled faults, and these are listed as left out (FR-020). No approved source says how SIM-MCK-05 applies to a calling mock | Product owner | Decided |
| A-04 | Assumption | Q4 (decided, spec feedback 1): what CON-19 and CON-21 read is returned to the caller of the read operation only, and no hub record is created or changed | Product owner | Decided |
| A-05 | Assumption | Q5 (decided, spec feedback 1): no CON-21 schedule is switched on. A read is started by the background service or by a test | Product owner | Decided |
| A-06 | Assumption | Q7 (decided, spec feedback 1): "two a given user may not see" (SDS 8.3) means at least two records that one named seeded user may not see and another may | Data designer | Decided |
| A-07 | Assumption | Q8 (decided, spec feedback 1, most restrictive): CON-20 replies leave out `restricted` and `opinion` content even where the web app would show it to the same user (FR-006) | Product owner, compliance owner | Decided |
| A-08 | Assumption | Most restrictive reading, recorded under the feedback's "anything else" rule: the answer key records expected results for the catalogue version it is built against. While OI-01 is open, that means every field held back and CON-19 and CON-21 enabling refused (FR-013, FR-032). When the catalogue owner enters OI-01, the answer key is rebuilt against the new catalogue version | Data designer | G3 |
| A-09 | Assumption | Most restrictive reading, recorded under the feedback's "anything else" rule (spec feedback 2; review pass 2 blocking finding, option a). Closing OI-01 is an entry condition for G3: the plan does not start while it is open. The data-flowing scenarios of Stories 1, 2, 3 and 5 are the expected results once OI-01 is entered. While it is open, the only expected results are the fail-closed ones in FR-013. If OI-01 closes with option C, the spec returns to G2 to mark those scenarios and IT-69, IT-116, IT-117 and NFR-INT-07 as deferred. Not a person's decision: the product owner confirms it or picks option b (build with OI-01 open, scenarios deferred) at G2 | Product owner | G2 |
| OI-01 | Open item | (a) Which data classes SYS-015, SYS-024 and SYS-019 may receive or return. Options: A approve the P-01 classes; B approve them for simulated and sandbox mode only, with live needing a fresh NFR-INT-02 decision (**recommended**); C approve nothing yet. (b) The processing location of SYS-015 and SYS-019, which the catalogue holds as a placeholder. Both change `integration-catalogue.yaml`, a human-owned file. Until then FR-013 holds every field back and refuses enabling CON-19 and CON-21. Closing it is an entry condition for G3 (A-09) | Architect and compliance owner (a); catalogue owner (b) | Before G3 (G3 entry condition) |
| P-01 | Proposal | PROPOSAL (not a decision): approve `public`, `general` and `general-personal` for SYS-015 and SYS-019. For SYS-024, approve the classes of the offered read actions' fields, excluding `restricted` and `opinion`. Entered in `integration-catalogue.yaml` by its owner, valid for simulated and sandbox mode on synthetic data | Architect, compliance owner | OI-01, before G3 |
| D-01 | Dependency | CON-19 sandbox needs a Dynamics 365 licence in Evo-Sim (SIM A9, Q12). It is mocked either way | UST simulation owner | Before the pilot ends |
| D-02 | Dependency | What the hub does with these backends is open (SIM Q15; FS O20). This feature builds only the generic operations | UST product owner, Evoenergy | Not this feature |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/semantics/system-of-record-matrix.yaml` | Unversioned | `5e4fb5a35f1d` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `features.yml` | F-039 entry | `1e6a6a679132` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `specs/039-dynamics-365-power-apps/review/spec-feedback-1.md` | Feedback 1 | `900e0d977b1c` |
| `specs/039-dynamics-365-power-apps/review/spec-feedback-2.md` | Feedback 2 | `73203cb94b77` |
| `specs/039-dynamics-365-power-apps/reviews/spec-review.md` | Pass 2 | `24b82054beda` |

## Gate status

G2: not approved (filled only by the approval record)
