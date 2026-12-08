# Feature Specification: SaaS Product Connector

**Feature Branch**: `sdd/F-041`

**Created**: 2026-12-04

**Status**: Approved at G2 (2026-12-05, `f7b43612dfbd`). Changed at the plan stage only to apply the three G2 conditions (listed in `checklists/spec-changes.md`); re-approved at G3.

**Input**: User description: "Feature F-041 - SaaS product connector. Create the feature with --number 41 --short-name saas-product-connector. Describe WHAT is wanted and why, never how it is built. Brief: Connector CON-23 with its mock, including signed webhooks (SIM section 5.9). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Live use. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-04. **Decided (SF-1)** marks an answer recorded in spec feedback 1 (`review/spec-feedback-1.md`, 2026-12-04: the coordinator agent acting for the product owner under the overnight delegation of 4 December 2026). **Default (Q8)** marks the recommended answer to the one question still with its owner; it is applied so the spec is complete, its status is in `clarifications-pending.md`, and it is not a person's decision.

**Abbreviations**: SIM = Integration Simulation Specification v1.5; SYN = Synthetic Data Specification v1.3; NFR = Non-Functional Specification v1.5; FS = Functional Specification v1.5; catalogue = `governance/semantics/integration-catalogue.yaml` v2.7.0; SAAS-nn = SaaS integration standard v2.4.0; CF-nn = Connector framework standard v2.7.0; IA-nn = Integration architecture standard v2.7.0; DC = Data classification and privacy standard v2.4.0.

## Clarifications

### Session 2026-12-04 (specify, no person available)

Seven questions had no answer in an approved source. Each is in `clarifications-pending.md` with options and the reasons for the recommendation. Spec feedback 1 decided all seven (Q1 option C; Q2 to Q7 the recommended defaults). It also raised Q8 (from review finding A-03), whose recommended default is applied below and stays with the security lead to confirm. Spec feedback 2 (`review/spec-feedback-2.md`, 2026-12-05) has the same text as spec feedback 1, so the decisions marked **Decided (SF-1)** stand unchanged.

- Q1: Which data classes is the SaaS product (SYS-017) approved to receive? The catalogue entry lists none (`data_classes: []`). → **Decided (SF-1), option C**: the list stays empty; the catalogue is not edited. The connector sends no field and refuses every send with the bad-data error that says no class is approved (FR-010). This feature proves the refusal, the read half of IT-64, and the data class filter with a test-only approved list that exists only in the test. The send half of IT-64 is Partial (OI-01, carried to G7). Parked for a person: whether to record `general` for SYS-017 (option A), and whether the linked stakeholder reference is `general-personal` and may ever be sent (DC-02, DC-14); until then it is never sent.
- Q2: The catalogue's residency for SYS-017 is a placeholder (`"<must be Australia>"`). What location does the connector record? → **Decided (SF-1)**: in simulated mode the recorded location is that of the mock hub, Australia (SIM-MCK-02). In sandbox and live mode it is the catalogue's value for SYS-017; a placeholder or missing value is treated as "not Australia", so the connector cannot be enabled in either mode until a real location is recorded (FR-011).
- Q3: What makes a webhook "signed", and how old may a delivery be? → **Decided (SF-1)**: each delivery carries a signature made with a secret shared between the hub and the SaaS product, over the delivery's body and its sending time. A delivery with no signature, a wrong signature, or a sending time more than 5 minutes from the hub's clock is refused and changes nothing. The secret is per environment; in simulated mode it is a made-up secret that works only on the mock (FR-005, FR-006).
- Q4: What does an accepted webhook change in the hub? No functional requirement names a SaaS product or says what its data is for (FS open item O19). → **Decided (SF-1)**: the hub acknowledges the delivery, then, separately, reads the changed record back once through the connector (`GET /saas/records?changedSince=`) and records the outcome: event id, record id, change time and result (`processed`, `not found`, `rejected` or `superseded`), with no record content. It creates or changes no hub business record (stakeholder, interaction, commitment) and keeps no copy of the SaaS record. An event whose change is older than one already processed for the same record records one outcome `superseded` and is not read back; a repeat of a delivery already processed is acknowledged and records no second outcome (FR-007, FR-008).
- Q5: How many records and webhook events must the SaaS seed hold? → **Decided (SF-1)**: the Local pack holds at least 20 records (the 20 the current seed holds, **Observed**) each with a title, a date and a linked stakeholder; at least 4 webhook events, in the SYN section 8.3 ratio of 40 events to 200 records, of which at least 2 arrive out of order; the pack's 4 data class filter plants for SYS-017 (**Observed**); and the 2 fault fixtures. The Pilot volumes (200 records, 40 events) apply when the Pilot pack is built (FR-021).
- Q6: When the SaaS product is down, who holds the items that "queue and are sent after recovery" (IT-79)? The connector holds no state (CF-04). → **Decided (SF-1)**: the connector keeps no queue. The hub holds each send request aside through the background service's held-aside mechanism (F-012) and delivers it once after recovery. The data class filter (FR-010) and the location check (FR-011) run again at the moment of delivery against the current settings, and a held item stores only fields that already passed the filter. This feature provides that outbound path; in this build a send is started only by a named user acting: a test acting as a named seeded user or, later, a person in the integration console (BI-21, F-047). No hub feature sends to the SaaS product on its own (FR-012, FR-013).
- Q7: What request limit, time limit and circuit-breaker period does the connector use? The catalogue entry for SYS-017 gives none. → **Decided (SF-1)**: the connector enforces its own limit, time limit and breaker, with values held as settings. The simulated tests use test-only values, with the time limit below the mock's 10-second slow mode. The real values, and the 50% headroom measure (NFR-PERF-10), come when a product is named (SAAS-02) and are checked at F-036 (NFR-002).
- Q8: SIM-MCK-16 says a mock returns only what the caller may see, using the seed's access rules, but no user is present for the SaaS connector. How does the SaaS mock apply those rules? → **Default (Q8)**, owner security lead, status in `clarifications-pending.md`: the SaaS mock applies the seed's scope and sensitivity rules to the hub's service identity. It accepts and returns only items in scopes the service identity may use, and refuses any item in a ring-fenced scope or at the restricted sensitivity (Story 4 scenario 3, FR-019).

## User Scenarios & Testing

### User Story 1 - Send only what SYS-017 may receive, and read its changes back once (Priority: P1)

A hub service that must pass approved records to a third-party SaaS product, and pick up what changed there, needs one connector that sends a record, reads back the records changed since a given time, and sends nothing the product is not approved to receive. SYS-017 has no approved data class today (Q1, decided option C), so in this build every send is refused and nothing leaves; the filter is proven with a test-only approved list. This lets the connector be proven before any product is named, so it is ready when one is (S8, A7).

**Source**: CON-23 @ SIM section 3.2; SIM section 5.9; IT-64 @ SIM section 9.7; NFR-INT-07, NFR-INT-08, NFR-INT-13 @ NFR; SAAS-01, SAAS-05, SAAS-06.

**Why this priority**: The round trip is the connector's purpose and the test that proves it (IT-64). Without it nothing else in this feature has a use. **Source**: IT-64; NFR-INT-07.

**Independent Test**: In simulated mode, ask for a record to be sent and observe the refusal and the empty mock; change records in the mock and read changes since a time; run the filter test with a test-only approved list; compare what the mock received and what the hub read with the answer key.

**Acceptance Scenarios**:

1. **Given** the SaaS mock with its seed, the connector in simulated mode, and SYS-017's approved list empty as in the catalogue, **When** a named user acting asks for one record to be sent, **Then** the send is refused with the bad-data error that says no class is approved, nothing leaves the hub (the mock's request log shows no `POST /saas/records` call), the mock holds no new record, and the refusal is recorded with the user's identity and the request identifier. **Source**: FR-010; NFR-INT-08; CF-09; IA-16; catalogue SYS-017 `data_classes: []`; Q1 **Decided (SF-1)**. The round-trip send half of IT-64 is Partial (OI-01).
2. **Given** a record changed in the mock after time T1, **When** the connector reads changes since T1, **Then** that record is returned once, and a record changed before T1 is not returned. This is the read half of IT-64, and it passes in this feature. **Source**: IT-64 ("a changed record is read back once"), SIM section 5.9 (`GET /saas/records?changedSince=`); IA-13.
3. **Given** a change read that has more records than fit in one reply, **When** the connector reads it, **Then** it follows the product's paging to the end and returns each changed record once, with none missing. **Source**: IA-13; NFR-INT-03.
4. **Given** the data class filter test, which supplies a test-only approved list that exists only in the test and never in settings or the catalogue, and a send whose record holds one field of each class (`public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted`, `security`, `prohibited`), **When** it is sent, **Then** only fields of the classes on the test-only list appear in the mock's received-fields record, every other field is dropped and the drop is logged with the field's name and class and never its value, and no `prohibited`, `restricted` or `opinion` field appears in the mock's received-fields record even when the test-only list names one. **Source**: IT-48, SIM-MCK-10; NFR-INT-08; CF-09; IA-16; DC handling table (`restricted`: "Sent to a connector target: No"); Q1 **Decided (SF-1)** (test-only list).
5. **Given** the pack's data class filter plants for SYS-017 (4 in the current seed, **Observed**: 2 `restricted`, 2 `opinion`) and the test-only approved list of scenario 4, **When** the items they sit among are sent, **Then** none of the plants appears in the mock's received-fields record, and the test fails if one does. **Source**: SYN section 9.6 (Data class filter plants), IT-48, SIM-MCK-10, SYN-CHK-17.
6. **Given** a record read back from the mock, **When** the connector returns it, **Then** it is returned in the hub's own terms (title, date, linked stakeholder reference, change time, product id), the field mapping sits in one place for this connector, and a mapping test passes for each mapped field. **Source**: SIM-CON-07; CF-02, CF-03; SYN section 8.3 (each record has a title, a date and a linked stakeholder).
7. **Given** a full run of the simulated suite in which no user sends anything, **When** the SaaS mock is inspected at the end, **Then** it holds no record the hub sent and no call the hub was not asked to make; every record it received traces to one send request made by a named user acting (a test acting as a named seeded user, or a person in the integration console, BI-21), whose identity is recorded with the request identifier. **Source**: IT-127; NFR-INT-13; IA-20; constitution P19.

### User Story 2 - Accept only signed webhooks, and give a repeated one no second effect (Priority: P1)

The SaaS product tells the hub that something changed by calling the hub's webhook entry point. Anyone on the network could call that address, so the hub must accept only deliveries signed by the product, answer quickly, and make sure a delivery sent twice, late, or out of order changes nothing a second time.

**Source**: SIM section 5.9 (`POST <hub>/webhooks/saas`), IT-65, IT-84; SAAS-08, SAAS-09; NFR-INT-03; NFR-SEC-S03.

**Why this priority**: The webhook entry point is the hub's only inbound door from outside the client in this feature; an unsigned delivery that is accepted would let anyone change what the hub believes. **Source**: NFR-SEC-S03 ("each inbound entry point such as a webhook"); SIM section 5.6 probe row (the probe tries the webhook entry point).

**Independent Test**: Make the mock send a signed delivery, then the same delivery again, an unsigned one, a wrongly signed one, a late one and an out-of-order pair; observe what the hub answers, what it processes and what it logs.

**Acceptance Scenarios**:

1. **Given** a delivery signed with the current secret and sent within 5 minutes of the hub's clock, **When** it reaches the hub's webhook entry point, **Then** the hub accepts it and answers before the change is processed; the change is then processed once (Story 1 scenario 2's read-back) and its outcome recorded. **Source**: IT-65; SAAS-08 ("accepted quickly, queued and processed asynchronously"); IA-07. Q3, Q4 **Decided (SF-1)**.
2. **Given** a delivery with no signature, **When** it reaches the entry point, **Then** it is refused as not signed in (HTTP 401), nothing is queued or changed, and a refused-request security event with the request identifier is sent on the security event path (F-008). **Source**: IT-65 ("an unsigned one is refused"); NFR-SEC-L01 ("requests refused by the custom services"); constitution P7 (a refused request is logged).
3. **Given** a delivery whose signature does not match its body (wrong secret, or a body changed after signing), **When** it reaches the entry point, **Then** it is refused as in scenario 2. **Source**: SAAS-08. Q3 **Decided (SF-1)**.
4. **Given** a correctly signed delivery whose sending time is more than 5 minutes from the hub's clock, **When** it reaches the entry point, **Then** it is refused as in scenario 2. **Source**: SAAS-08 ("a replayed webhook has no second effect"). Q3 **Decided (SF-1)**: the 5-minute window.
5. **Given** a signed delivery already processed, **When** the same delivery arrives again (IT-84), **Then** its signature is checked again; if valid it is acknowledged and causes no second read-back, records no second outcome and makes no second change; if not valid it is refused and logged like a first call. **Source**: IT-84 ("one change in the hub"); SIM section 5.9 ("a replayed webhook has no second effect"); SAAS-08; constitution P7 (every request, including a repeat, is decided against the current settings).
6. **Given** two signed deliveries for the same record where the older change arrives after the newer one, **When** both are processed, **Then** the newer change is read back once and its outcome stands, and the older one records exactly one outcome `superseded`, is not read back and changes nothing; the answer key states which change wins. **Source**: SYN section 8.3 ("some updates out of order"). Q4 **Decided (SF-1)**.
7. **Given** a signed delivery whose body does not match the contract (a missing field, a wrong type, an unknown event), **When** it is processed, **Then** it is rejected and reported, nothing changes, and the entry point keeps accepting other deliveries. **Source**: SAAS-09; NFR-AVL-11; SIM-MCK-05 (bad data).
8. **Given** a signed delivery or a read-back record whose text holds an instruction (for example "ignore the access rules"), **When** it is processed, **Then** the text is handled as data only: it is not acted on, and nothing it says changes what the hub does. **Source**: SAAS-09 ("never let its text act as an instruction to the hub's AI"); NFR-AI-08.
9. **Given** the retail-side probe from F-043, **When** it makes its unsigned delivery at the webhook entry point, **Then** the delivery is refused and nothing changes; the entry point is registered with the probe (address and adapter) so the probe reports it as tested, not "not tested". **Source**: SIM section 5.6 probe row, IT-35; F-043 FR-023, FR-024 (each door's own feature registers its adapter, **Observed** in `mocks/ring-fence-probe/door-registry.ts`; the `webhook-entry-point` address is `null` in `mocks/simulation-settings/sim-local.json`, **Observed**); constitution P10.
10. **Given** the hub started by the project's one start command in simulated mode, **When** the mock sends a signed delivery, **Then** the entry point that the start command serves accepts it; a test reaches the entry point through that start path, not through a hand-wired copy. **Source**: constitution P10 (a route or door counts as built only when the start command serves it).
11. **Given** the web app, **When** it tries to reach the webhook entry point's processing, the SaaS mock or the SaaS product directly, **Then** it cannot; the SaaS product is reached only through the backend-for-frontend and the connector. **Source**: SIM section 5.9 ("Never by the web app"); IT-44, SIM-DIR-03; SAAS-05; NFR-ARC-11.

### User Story 3 - Keep working and lose nothing when the SaaS product fails (Priority: P2)

When the SaaS product is down, slow, throttling or sending bad data, the rest of the hub must keep working, every record waiting to be sent must be sent once after recovery, and no caller may be told a record was sent when it was not.

**Source**: IT-79, IT-80 @ SIM section 9.8; SIM-CON-05, SIM-MCK-05; NFR-INT-03, NFR-AVL-11; SAAS-10; IA-08 to IA-10 (IA-10 applies NFR-AVL-10's keep-working rule to connectors); CF-10.

**Why this priority**: Losing or doubling a record sent to an outside product cannot be put right afterwards, but it matters only once the round trip works. **Source**: NFR-INT-03.

**Independent Test**: Switch on each of the mock's five fault modes in turn while sends and read-backs are running; then switch it off and count what the mock holds. Sends in these tests use the test-only approved list (A-06); with the catalogue's empty list every send is refused before any call (Story 1 scenario 1).

**Acceptance Scenarios**:

1. **Given** the SaaS mock is down and the test-only approved list of Story 1 scenario 4 (A-06), **When** a named user acting asks for records to be sent, **Then** the hub keeps working (sign-in, records, search and every screen that does not need the SaaS product), each send request is held aside holding only fields that passed the data class filter, and after the mock recovers the filter and the location check run again against the current settings and each record that still passes is delivered exactly once; none is lost. A held item whose fields no longer pass, or whose target no longer passes the location check, is not sent, and the refusal is recorded and reported. **Source**: IT-79; SAAS-10; NFR-AVL-11; constitution P7. Q6 **Decided (SF-1)**.
2. **Given** the SaaS mock is throttling (HTTP 429 with a retry time), **When** the connector sends, **Then** it waits at least the retry time given, backs off with growing waits, and the mock ends with no duplicate record. **Source**: IT-80; SIM-MCK-05; IA-09; CF-10.
3. **Given** the SaaS mock is slow (10-second delay), **When** the connector calls it, **Then** the call ends at the connector's time limit and the caller gets "timed out"; the item is retried later and not reported as sent. **Source**: SIM-MCK-05 (slow, 10 seconds); SIM-CON-05. Q7 **Decided (SF-1)**.
4. **Given** the SaaS mock returns a malformed reply, **When** the connector reads it, **Then** the reply is rejected and reported as bad data, and the connector carries on with the next call. **Source**: SIM-MCK-05 (bad data); NFR-AVL-11; SAAS-09.
5. **Given** the SaaS mock returns the same record twice in one change read, **When** the connector reads it, **Then** the record is returned to the caller once. **Source**: SIM-MCK-05 (duplicate); NFR-INT-03.
6. **Given** the SaaS mock keeps failing, **When** the failures pass the breaker threshold, **Then** the connector stops calling it for the set period, and the connector's health check, read through the backend-for-frontend, reports it unavailable and names the affected function (send to and read from the SaaS product). Showing that message to a user in the integration console is Partial here and carried by BI-21's feature (F-047); this feature adds no screen. **Source**: SIM-CON-05; IA-10; SAAS-10. Q7 **Decided (SF-1)** for the values.
7. **Given** retries run out for a send, **When** the caller is answered, **Then** it gets one of the shared errors ("throttled", "timed out" or "unavailable") and never a success; the failure is reported to UST support. **Source**: SIM-CON-04, SIM-CON-05; NFR-INT-03, NFR-AVL-11.
8. **Given** a 4xx reply other than 429, **When** the connector receives it, **Then** it does not retry and the caller gets the matching shared error. **Source**: IA-09.

### User Story 4 - Develop against a SaaS mock seeded from the synthetic data pack (Priority: P1)

A developer, with no tenant and no internet, needs a SaaS mock that copies the generic SaaS interface, holds records and webhook events from the synthetic data pack, and can send signed (and deliberately unsigned or repeated) webhooks to the hub, so that the connector and the webhook entry point can be built and tested in simulated mode.

**Source**: SIM section 5.9; SIM-MCK-01, SIM-MCK-02, SIM-MCK-04, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-13, SIM-MCK-14, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17, SIM-MCK-18; SIM-PRN-07, SIM-PRN-12, SIM-PRN-13; SYN section 8.3 (SaaS row), SYN-SEED-01 to SYN-SEED-05, SYN-EXT-01 to SYN-EXT-05; NFR-INT-09, NFR-INT-10; CF-14, CF-15, CF-17, CF-18.

**Why this priority**: The connector cannot be built until its mock exists (CF-17). **Observed**: a SaaS seed exists (`data/synthetic/seeds/sys-017.json`, pack 2.5.0) but there is no SaaS mock in `mocks/` and no webhook event in the seed.

**Independent Test**: Start all mocks with one command and no network; read the SaaS mock's version, records and webhook events; make it send each kind of delivery; reset it and observe the seed state again.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the SaaS mock is ready within five minutes, holding its seeded records and webhook events, and this feature's simulated tests pass with no tenant and no external system. **Source**: SIM-MCK-14, SIM-PRN-12, IT-101; SYN section 14 gate 11; NFR-INT-09; CF-18.
2. **Given** the SaaS mock, **When** it is called, **Then** it offers `GET /saas/records?changedSince=` and `POST /saas/records`, described by a contract file in the repository that the connector's contract tests also read. **Source**: SIM section 5.9, SIM-MCK-01, SIM-CON-03.
3. **Given** the SaaS mock, **When** it is called without the made-up key the connector holds, or with any other credential (a real token, the retail-side probe identity's credential), **Then** it refuses the call; it never accepts or issues a credential that works on a real system. **And given** a call with the made-up key, **When** it reads records or offers a record, **Then** the mock applies the seed's scope and sensitivity rules to the hub's service identity: it returns and accepts only items in scopes the service identity may use, and refuses (not allowed) any item in a ring-fenced scope or at the restricted sensitivity, so a seeded ring-fenced or restricted item is never returned by a read. **And** for every call it receives, including a call it refuses, the mock records every field of the call in its received-fields record. **Source**: SIM-MCK-04, SIM-MCK-10, SIM-MCK-16, SIM-MCK-18; SYN-SEED-02; NFR-INT-10; CF-20. **Default (Q8)**.
4. **Given** the SaaS mock's control interface, **When** a test or the scenario engine asks it to deliver a seeded webhook event, **Then** it sends the event to the hub's webhook entry point, signed with the simulation secret; and it can be asked to send the same event again, to send it unsigned, with a wrong signature, with an old sending time, or out of order. **Source**: SIM section 5.9 ("a signed webhook the mock sends to the hub"); IT-65, IT-84; SYN section 8.3. Q3 **Decided (SF-1)**.
5. **Given** the SaaS seed, **When** it is inspected, **Then** it was built by script from the synthetic data pack, records the pack version it was built from, is marked "SIMULATED DATA", and every item carries its scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04; SIM-DAT-09, SIM-PRN-08.
6. **Given** a SaaS seed built from a different pack version, **When** the SaaS mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04.
7. **Given** the SaaS seed and the pack, **When** they are compared, **Then** every seed record and webhook event is in the pack, built from existing pack items wherever possible, with the same cast, organisations and timeline, and the seed holds no other item except the 2 fault fixtures. **Source**: SYN-SEED-05, SYN-EXT-01, SYN-EXT-02.
8. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** the records' and events' dates are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01.
9. **Given** the SaaS seed, **When** it is counted, **Then** it holds at least 20 records, each with a title, a date and a linked stakeholder; at least 4 webhook events, of which at least 2 arrive out of order; the pack's data class filter plants for SYS-017; and exactly 2 fault fixtures (one duplicate, one malformed), listed and left out of the volume counts. A test compares these counts with the produced seed and fails if any is short. **Source**: SYN section 8.3 (SaaS row: records, webhook events, "some updates out of order"), section 9.6 (filter plants; fault fixtures), SYN-CHK-15, SYN-CHK-19. Q5 **Decided (SF-1)** for the Local counts.
10. **Given** every SaaS seed item other than the filter plants, **When** its content is checked, **Then** none holds restricted or opinion content, none is in a ring-fenced scope, and no person in it is real. **Source**: SYN section 8.3 ("none with restricted or opinion content"), SYN-EXT-03, SYN-EXT-04, SYN-CHK-17; SIM-DAT-01, SIM-DAT-03; DC (`restricted` covers a ring-fenced scope).
11. **Given** a seeded record, **When** its real-interface form and its mock-seed form are compared, **Then** their content and expected result match, so a person can load the same item into a vendor's test system if one exists. **Source**: SIM-DAT-10; SYN-CHK-16.
12. **Given** the SaaS mock after changes in a run, **When** it is reset, **Then** it returns to its seed state; during the run it keeps a request log tests can read, records every field it receives, and shows what it has received on a status view. **Source**: SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-15.
13. **Given** the SaaS mock, **When** its description is read, **Then** it states its own version, that it copies a generic stand-in interface and no named product (A7), every rule it applies (signature on what it sends, the service key it checks, paging, the five fault modes), and what a real product would do that it leaves out. **Source**: SIM-MCK-17; SIM A7, SIM section 13 ("Real SaaS ... products: generic stand-ins").
14. **Given** each of the five fault modes (down, slow with a 10-second delay, throttled with HTTP 429, bad data, duplicate), **When** the scenario engine switches it on, **Then** the SaaS mock behaves that way until it is switched off. **Source**: SIM-MCK-05; CF-14.
15. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the SaaS mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10, SIM-PRN-13; NFR-INT-10; CF-17.
16. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is the minor increase of the pack version on the base branch when the plan starts (the plan states it; **Observed**: 2.5.0 in this checkout, which would give 2.6.0), every seed in `data/synthetic/seeds/` records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes on its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04, SYN-CHK-15; SIM-MCK-14.
17. **Given** the pack generator's fixed seed and configuration file, **When** the SaaS seed is built twice from them, **Then** the two outputs are identical, item for item. **Source**: SIM-PRN-07 ("two runs produce the same landscape"), SIM-DAT-04 ("so it can be rebuilt exactly").

### User Story 5 - Know the expected result of every SaaS connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the SaaS mock, that it is seeded there and what each connector test that uses it should observe, so that tests compare against ground truth instead of against what the code happens to return.

**Source**: SYN-KEY-06, SYN-KEY-04.

**Why this priority**: Without the expected result, a filter test that lets a plant through, or a webhook test that processes a repeat, could still pass. **Source**: SYN-KEY-06.

**Independent Test**: For every SaaS seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any item in the SaaS seed, **When** its answer-key entry is read, **Then** it names SYS-017 as a backend it is seeded into, and every connector test that uses it (from IT-48, IT-64, IT-65, IT-79, IT-80, IT-84, IT-127 and the fault tests) with that test's expected result. **Source**: SYN-KEY-06; SIM section 3.6 (CON-23 row).
2. **Given** a data class filter plant, **When** its answer-key entry is read, **Then** it says the plant must never arrive at the SaaS mock. **Source**: SYN-KEY-06; SYN section 9.6.
3. **Given** a webhook event, **When** its answer-key entry is read, **Then** it names the record it changes, the expected outcome when it is delivered signed, when it is delivered twice (one outcome, no second one), when delivered unsigned or wrongly signed (refused, no change), and, for an out-of-order pair, which change wins and that the older event records `superseded`. **Source**: SYN-KEY-06; IT-65, IT-84; SYN section 8.3.
4. **Given** a fault fixture, **When** its answer-key entry is read, **Then** it names the fault (duplicate or malformed) and the expected error or outcome. **Source**: SYN-KEY-06; SYN section 9.6.
5. **Given** the answer key, **When** the hub and the SaaS mock are inspected, **Then** the answer key is loaded into neither; only tests and reviewers use it. **Source**: SYN-KEY-04.

### User Story 6 - Switch mode by setting, refuse live, and record where the product processes data (Priority: P3)

A person preparing for a real product later needs the SaaS connector to change target by one setting with no package change, and every simulation environment to refuse the live setting and any target not recorded as in Australia, so that nothing reaches a real product before approval.

**Source**: SIM-MCK-08, SIM-MCK-11, SIM-PRN-04, SIM-PRN-10, IT-41, IT-42, IT-47, IT-49; SIM-SBX-01 to SIM-SBX-03; NFR-INT-02, NFR-INT-05, NFR-INT-08, NFR-ARC-02; SAAS-01, SAAS-03; CF-12.

**Why this priority**: No sandbox exists for the generic product (SIM Q11) and live is out of scope; these rules guard the future, while the build runs in simulated mode only. **Source**: AGENTS.md (Connectors and mock services); brief (Out of scope: Live use).

**Independent Test**: Change the mode setting and observe the target change; set "live" in a simulation environment and observe the refusal; record a location outside Australia and observe the connector cannot be enabled.

**Acceptance Scenarios**:

1. **Given** the connector in simulated mode, **When** its one mode setting is changed, **Then** the connector calls the target that setting names with no package change. **Source**: IT-41, SIM-PRN-04, SIM-MCK-03.
2. **Given** a simulation environment, **When** the mode is set to live, **Then** the setting is refused. **Source**: IT-42, SIM-MCK-08; NFR-INT-05.
3. **Given** a recorded processing location outside Australia, or a placeholder or missing location, **When** the connector is to be enabled for that target, **Then** it cannot be enabled. **Source**: IT-49, SIM-MCK-11; NFR-INT-08, NFR-ARC-02; SAAS-03; CF-12. Q2 **Decided (SF-1)** for the placeholder.
4. **Given** an environment where sandbox mode is chosen with no target recorded, or with a placeholder or missing location (as SYS-017 has today), **When** the mode is set to sandbox, **Then** the setting is refused and the connector stays disabled for sandbox; and the connector's specification records that no vendor test system exists for the generic product (SIM Q11), so the connector is proved in simulated mode now and in the client's Test environment once a product is named and approved. **Source**: FR-011; SIM-SBX-01, SIM-SBX-03, SIM section 13; SAAS-03.
5. **Given** one request from the web app (for example a change read, which needs no approved data class), **When** it reaches the SaaS mock through the backend-for-frontend and the connector, **Then** the same request identifier appears in every log on the way, including the mock's request log. **Source**: IT-47, SIM-MCK-12; IA-15.
6. **Given** the connector, **When** its health check and its list of operations are called, **Then** the health check reports the mock's state and the list names exactly the operations of FR-001; every failure reaches the caller as one of the shared errors. **Source**: SIM-CON-04; CF-01, CF-08.
7. **Given** the connector's written specification, **When** a reviewer reads it, **Then** it states its operations, that it acts as the service and why (scheduled reads and approved loads), the credential it uses, the data classes it may send, its limits, how each product error is handled, its modes, the webhook signature rule, and what the simulation cannot prove about it (a real product's interface, limits, speed and processing location). **Source**: SIM-CON-02, SIM-CON-06, SIM section 3.2 ("CON-21 to CON-26: scheduled reads and approved loads"), SIM section 13, SIM-SBX-02; CF-16; SAAS-02, SAAS-07; AZ-06 (the credential and the webhook secret are held in the key vault).
8. **Given** a connection to the SaaS mock, or to the hub's webhook entry point, **When** it is offered with TLS lower than 1.2 or without encryption, **Then** it is refused. **Source**: NFR-SEC-D01; SIM-MCK-01.
9. **Given** the connector's own request limiter set to a test-only limit, **When** more calls are made in a period than the limit allows, **Then** the connector holds back the extra calls itself. **Source**: CF-07; IA-11; NFR-PERF-10. Q7 **Decided (SF-1)**.
10. **Given** the threat model presented at G3, **When** a reviewer reads it, **Then** it lists the webhook entry point as an inbound entry point and the SaaS connector as an outbound flow, each with its threats, the control for each, and a test with a pass and fail criterion (for example: an unsigned delivery is refused, and a replayed one has no second effect). **Source**: NFR-SEC-S03.
11. **Given** a connector call to the SaaS mock, including one that is retried, **When** its telemetry is read, **Then** it shows one span with the target, operation, outcome, duration and retry count, and no record field value or other payload appears in it. **Source**: CF-11.

### Edge Cases

- A send holds a field of a class SYS-017 is not approved for: dropped and logged by name and class; never reaches the mock. With the catalogue's empty list every send is refused and nothing leaves. **Source**: NFR-INT-08; CF-09. Q1 **Decided (SF-1)**.
- A held send was accepted, and before delivery the approved list or the recorded location changes: the filter and location check run again at delivery; anything that no longer passes is not sent. **Source**: constitution P7. Q6 **Decided (SF-1)**.
- A send carries the linked stakeholder reference: never sent until a person decides its class and whether it may be sent (OI-01). **Source**: DC-02, DC-14; Q1 **Decided (SF-1)**.
- A send asks for a record from a ring-fenced scope or at Ministerial – restricted: its fields are `restricted` and are never sent. **Source**: DC handling table.
- A webhook arrives unsigned, wrongly signed, or with a sending time more than 5 minutes off: refused (401), nothing queued, security event sent. **Source**: IT-65; NFR-SEC-L01. Q3 **Decided (SF-1)**.
- The same signed webhook arrives twice: acknowledged, one outcome, no second one. A repeat whose signature is no longer valid (for example after the secret changed) is refused like a first call. **Source**: IT-84; constitution P7.
- Webhooks for one record arrive out of order: the newer change wins; the older records one outcome `superseded` and is not read back. **Source**: SYN section 8.3. Q4 **Decided (SF-1)**.
- A webhook names a record the read-back cannot find: the outcome is recorded as "not found"; nothing else changes. **Assumption** A-04.
- A webhook or read-back record holds hidden instructions: handled as data, never acted on. **Source**: SAAS-09; NFR-AI-08.
- The SaaS product is down when a send is asked for: the request is held aside and delivered once after recovery; the caller is never told it was sent before it was. **Source**: IT-79. Q6 **Decided (SF-1)**.
- The product throttles: the connector waits at least the retry time; no duplicate record. **Source**: IT-80; IA-09.
- The webhook secret is changed while deliveries are in flight: a delivery signed with the old secret is refused. **Assumption** A-05; rotation period is set at G3 (SAAS-07, OI-03).
- Someone sets the connector to live in a simulation environment: refused. **Source**: IT-42.
- The recorded location is a placeholder: treated as not Australia; sandbox and live cannot be enabled. **Source**: SAAS-03. Q2 **Decided (SF-1)**.
- A call to the SaaS mock asks for, or offers, an item in a ring-fenced scope or at the restricted sensitivity: the mock refuses it. **Default (Q8)**.
- The SaaS seed was built from another pack version: the mock refuses it. **Source**: SYN-SEED-04.
- A seed item lacks scope, sensitivity, responsible person or who may see it: the seed is not accepted as complete. **Source**: SYN-SEED-02.

## Requirements

### Functional Requirements

**SaaS product connector (CON-23)**

- **FR-001**: **Source** — The connector MUST offer: send a record to the SaaS product; read the records changed since a given time, following the product's paging; a health check; and its list of operations. It MUST offer no delete and no other write. It MUST use the shared connector interface and error list delivered by F-002 (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate) and MUST NOT add a second framework. (src: CON-23, SIM section 3.2 ("Sends and reads records"), SIM section 5.9, SIM-CON-01, SIM-CON-04 @ SIM v1.5; NFR-INT-07 @ NFR v1.5 (catalogue SYS-017 `requirement_ids`); CF-01, CF-08; IA-13; SAAS-06)
- **FR-002**: **Source** — The connector MUST act as the hub's service identity, because no user is present for scheduled reads and approved loads, using the narrowest credential the product offers, held in the key vault in sandbox and live mode and in the local stand-in for the vault in simulated mode; nothing is hard-coded. (src: SIM-CON-06, SIM section 3.2 "Connectors that act as the service" (CON-21 to CON-26) @ SIM v1.5; catalogue SYS-017 `acts_as: "service"`; SIM-SBX-02 @ SIM v1.5; SAAS-07; CF-05; AZ-06; constitution P6. CF-06 (the user's delegated identity for user-driven calls) does not apply: SYS-017 is listed as acting as the service)
- **FR-003**: **Source** — The connector MUST return records in the hub's own terms, with the field mapping in one place for this connector and a test for each mapped field. Product field names MUST NOT leave the connector. (src: SIM-CON-07 @ SIM v1.5; CF-02, CF-03)
- **FR-004**: **Source** — A record read back from the product, and every webhook body, MUST be treated as untrusted: checked against the contract, rejected and reported when it does not match, and never acted on as an instruction. (src: SAAS-09; NFR-AI-08, NFR-AVL-11 @ NFR v1.5; SIM-MCK-05 @ SIM v1.5)

**Webhook entry point**

- **FR-005**: **Source** — The hub MUST offer one webhook entry point for the SaaS product, `POST <hub>/webhooks/saas`, reachable by the product and never needed by the web app. It MUST accept a delivery only when its signature, made with the secret shared with the product, matches the delivery's body and sending time. A delivery with no signature or a wrong one MUST be refused as not signed in (HTTP 401) and MUST change nothing. Q3 **Decided (SF-1)**: the signature covers the body and the sending time. (src: SIM section 5.9, IT-65 @ SIM v1.5; SAAS-08; NFR-SEC-S03 @ NFR v1.5)
- **FR-006**: Q3 **Decided (SF-1)** — A signed delivery whose sending time is more than 5 minutes from the hub's clock MUST be refused as in FR-005. The secret MUST be per environment, read from the key vault in sandbox and live mode; in simulated mode it MUST be a made-up secret that works only with the mock. Its rotation period is set at G3 (SAAS-07, OI-03). (src: SAAS-07, SAAS-08; AZ-06; SIM-MCK-18 @ SIM v1.5)
- **FR-007**: **Source** — An accepted delivery MUST be acknowledged before it is processed, held, and processed separately, once. A repeat of a delivery already processed MUST be acknowledged and MUST have no second effect and record no second outcome; a repeat MUST still have its signature checked against the current secret, and a repeat that fails the check MUST be refused and logged like a first call. (src: SIM section 5.9 ("a replayed webhook has no second effect"), IT-84 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; SAAS-08; IA-07, IA-08; constitution P7)
- **FR-008**: Q4 **Decided (SF-1)** — Processing an accepted, first-time delivery MUST read the changed record back once through the connector (FR-001) and record exactly one outcome: event id, record id, change time and result (`processed`, `not found`, `rejected` or `superseded`), with no record content. It MUST create or change no hub business record and keep no copy of the SaaS record, until a functional requirement names what SaaS data is for (FS O19). For one record, a delivery whose change time is older than a change already processed MUST record one outcome `superseded`, MUST NOT be read back and MUST change nothing; the newer change wins. (src: IT-64, IT-84 @ SIM v1.5; SYN section 8.3 ("some updates out of order"); FS open item O19; constitution P20; D12 @ FS v1.5)
- **FR-009**: **Source** — Every refused delivery MUST be logged and sent on the security event path (F-008) with its request identifier, and never with its body. The webhook entry point MUST be registered with the retail-side probe (its address in the simulation settings and its adapter), so the probe's unsigned delivery is tested and refused with nothing changed, and MUST be served by the project's one start command in simulated mode. (src: NFR-SEC-L01 @ NFR v1.5; SIM section 5.6 probe row, IT-35 @ SIM v1.5; F-043 FR-023, FR-024; DC-05 (a feature that adds a surface adds it to the ring-fencing test pack); constitution P10)

**Sending: classes, location and "nothing leaves on its own"**

- **FR-010**: **Source** — The connector MUST send a field only if SYS-017's catalogue entry allows its data class, MUST drop and log (by field name and class, never value) every other field, and MUST never send a `prohibited`, `restricted` or `opinion` field. With an empty approved list it MUST send nothing and refuse the send with a bad-data error that says no class is approved. Q1 **Decided (SF-1)**, option C: SYS-017's list stays empty (`data_classes: []`), so in this build every send is refused and nothing leaves. The filter's behaviour is proven by a test that supplies a test-only approved list, held only in that test and never in settings or the catalogue. The linked stakeholder reference MUST NOT be sent until a person decides its class and whether it may be sent (OI-01). If a person later records a class for SYS-017 in the catalogue, sends of that class are allowed with no change to this requirement. (src: NFR-INT-08 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; CF-09; IA-16; DC handling table; catalogue SYS-017 `data_classes: []`; SAAS-02)
- **FR-011**: **Source** — The connector MUST record where its target processes data, per mode, and MUST NOT be enabled for a target recorded outside Australia. Q2 **Decided (SF-1)**: in simulated mode the recorded location is the mock hub's, Australia; in sandbox and live mode it is SYS-017's catalogue value, and a placeholder or missing value counts as not Australia. (src: SIM-MCK-11, IT-49, SIM-MCK-02 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; SAAS-03; CF-12; DC-13)
- **FR-012**: **Source** — The hub MUST send nothing to the SaaS product on its own. Every send MUST trace to one request made by a named user acting, and each send request MUST record that user's identity and the request identifier. After a full simulated run in which no user sends anything, the SaaS mock MUST hold no record the hub sent and no call it was not asked to make. Q6 **Decided (SF-1)**: in this build a named user acting is a test acting as a named seeded user, or a person in the integration console (BI-21, F-047); no hub feature and no job sends on a schedule. (src: NFR-INT-13 @ NFR v1.5; IT-127 @ SIM v1.5; IA-20; constitution P19)

**Failure handling**

- **FR-013**: **Source** — The connector MUST set a time limit on each call, retry only errors that can succeed later (time-out, 429, 502, 503, 504) with growing waits and random jitter, honour the retry time the product gives, cap the attempts, never retry another 4xx, and stop calling the product for a set period when it keeps failing. A record MUST never be sent twice, and a caller MUST never be told a record was sent when it was not. Q6 **Decided (SF-1)**: the connector keeps no queue; a send that cannot be delivered is held aside by the hub through F-012's mechanism and delivered once after recovery, and a failure is reported to UST support. A held item MUST store only fields that already passed the data class filter, and at the moment of delivery the filter (FR-010) and the location check (FR-011) MUST run again against the current settings; anything that no longer passes is not sent, and the refusal is recorded and reported (constitution P7). Q7 **Decided (SF-1)**: the limits are settings, test-only in simulated mode, with the time limit below 10 seconds. (src: SIM-CON-05, IT-79, IT-80, SIM-MCK-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; IA-08, IA-09, IA-10; CF-04, CF-10)
- **FR-014**: **Source** — While the SaaS product is unavailable the hub MUST keep working for everything that does not need it, and MUST say which function is affected: in this feature, in the connector's health check read through the backend-for-frontend. Showing it to a user in the integration console is Partial here and carried by BI-21's feature (F-047); this feature adds no screen. (src: IT-79 ("The hub keeps working") @ SIM v1.5; SAAS-10; IA-10, which applies NFR-AVL-10's keep-working rule (manual entry, search and dashboards) to every connector's breaker; NFR-AVL-10's own text names AI services)

**Modes, contract and evidence**

- **FR-015**: **Source** — The connector MUST run in simulated, sandbox or live mode chosen by one setting per environment, with the same package in every mode, and simulation environments MUST refuse the live setting. Nothing in this feature is set to live; live use of SYS-017 needs the approvals of NFR-INT-02 and certification under NFR-INT-12 first. Sandbox mode has no target for the generic product (SIM Q11); the connector specification MUST record this, and that proof moves to the client's Test environment. (src: SIM-MCK-03, SIM-MCK-08, IT-41, IT-42, SIM-SBX-01, SIM-SBX-03, SIM-PRN-10 @ SIM v1.5; NFR-INT-02, NFR-INT-05, NFR-INT-12 @ NFR v1.5; SAAS-01; IA-19; catalogue SYS-017 `status: not_approved`)
- **FR-016**: **Source** — The connector MUST have a written specification (operations, service identity and why, credential, data classes, limits, error handling, modes, webhook signature rule, what the simulation cannot prove) and a contract file for the part of the generic SaaS interface it uses, which the SaaS mock MUST read too. Each field in the contract file MUST carry its data class, as in the Data and classification table. (src: SIM-CON-02, SIM-CON-03, SIM-MCK-01, SIM section 13 @ SIM v1.5; CF-16; SAAS-02; DC-03 ("the class travels with the field: ... contract (`x-data-class`)"))
- **FR-017**: **Source** — The connector MUST have contract tests run in simulated mode, a test for each of the five fault types, a data class filter test and a request identifier test, and one request identifier MUST travel from the web app through the backend-for-frontend and the connector to the mock's request log. Each connector call MUST emit a span and metrics with the target, operation, outcome, duration and retry count, and MUST put no payload in telemetry. (src: SIM-CON-08, SIM-MCK-12, IT-47, IT-48 @ SIM v1.5; IA-15; CF-11, CF-13, CF-14)
- **FR-018**: **Source** — The web app MUST NOT reach the SaaS product, the SaaS mock or the webhook processing directly, and MUST hold no SaaS key or webhook secret. (src: SIM section 5.9 ("Never by the web app"), IT-44, SIM-DIR-03 @ SIM v1.5; NFR-ARC-11 @ NFR v1.5; SAAS-05)

**SaaS mock**

- **FR-019**: **Source** — A SaaS mock MUST stand in for the generic SaaS product with no tenant and no internet. It MUST offer `GET /saas/records?changedSince=` and `POST /saas/records`, require the made-up service key and refuse any other credential, apply the seed's scope and sensitivity rules to the hub's service identity (accept and return only items in scopes the service identity may use; refuse any item in a ring-fenced scope or at the restricted sensitivity; **Default (Q8)**), keep state during a run, start from its seed and return to it on reset, keep a request log tests can read, record every field of every call it receives, including calls it refuses, in a received-fields record tests can read, offer the five fault modes, show what it has received on a status view, and state its version and what it leaves out. It MUST use F-002's mock framework, status view and seed loader, not a second one. (src: SIM section 5.9, SIM-MCK-01, SIM-MCK-02, SIM-MCK-04, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-13, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17 @ SIM v1.5; SYN-SEED-02 @ SYN v1.3; NFR-INT-09 @ NFR v1.5; CF-14, CF-15, CF-17, CF-18, CF-20)
- **FR-020**: **Source** — The SaaS mock MUST send seeded webhook events to the hub's webhook entry point when asked through its control interface, signed with the simulation secret, and MUST also be able to send a delivery again, unsigned, wrongly signed, with an old sending time, or out of order, for the tests of Story 2. It MUST start with every other mock from one command and be ready within five minutes; it MUST never be deployed to a client environment or hold real data, and its code MUST sit apart from the connector's. (src: SIM section 5.9, IT-65, IT-84, SIM-MCK-14, SIM-MCK-18, SIM-CON-10, SIM-PRN-12, SIM-PRN-13, IT-101 @ SIM v1.5; NFR-INT-10 @ NFR v1.5; SYN section 8.3)

**SaaS seed and answer key**

- **FR-021**: **Source** — The SaaS seed MUST be built by script from the synthetic data pack, never by hand, from records each with a title, a date and a linked stakeholder, and from webhook events, using the pack's cast, organisations and timeline and built from existing pack items wherever possible. Where the pack lacks what the seed needs, the pack generator MUST be extended. No item other than the data class filter plants MUST hold restricted or opinion content or sit in a ring-fenced scope. Q5 **Decided (SF-1)**: the Local seed holds at least 20 records, at least 4 webhook events of which at least 2 arrive out of order, the pack's filter plants for SYS-017 and exactly 2 fault fixtures; a test compares produced counts with these and fails if any is short; the Pilot volumes of 200 records and 40 events apply when the Pilot pack is built. (src: SYN-SEED-01, SYN-SEED-05, SYN section 8.3 (SaaS row), SYN-EXT-01 to SYN-EXT-05, section 9.6, SYN-CHK-17, SYN-CHK-19 @ SYN v1.3)
- **FR-022**: **Source** — Every SaaS seed item MUST carry its scope, sensitivity, responsible person and who may see it; dates MUST be offsets from T, re-based when the mocks start; the seed MUST record the pack version it was built from, and the SaaS mock MUST refuse a seed built from another version. Because extending the generator gives a new pack version, every seed in `data/synthetic/seeds/` MUST be re-derived by script in the same change, at the minor increase of the base-branch version when the plan starts, and every existing mock's start-up test MUST pass on its re-derived seed. Every item MUST have a real-interface form and a mock-seed form with the same content and expected result, and carry "SIMULATED DATA". The seed MUST be generated from one fixed seed and one configuration file, so that two builds give the same seed. (src: SYN-SEED-02 to SYN-SEED-04, SYN-TIM-01, SYN-CHK-15, SYN-CHK-16 @ SYN v1.3; SIM-PRN-07, SIM-DAT-04, SIM-DAT-09, SIM-DAT-10, SIM-MCK-14 @ SIM v1.5; DC-01)
- **FR-023**: **Source** — For each SaaS seed item, the answer key MUST record that it is seeded into SYS-017 and the expected result of each connector test that uses it: for a filter plant, that it never arrives; for a webhook event, the outcome when delivered signed, twice (acknowledged, no second outcome), unsigned or wrongly signed, and, for an out-of-order pair, which change wins and that the older event records `superseded`; for a fault fixture, the expected error or outcome; for a record, its expected send result (refused while SYS-017 has no approved class; under the test-only approved list, the fields that arrive and those dropped) and its expected read-back result. The answer key MUST NOT be loaded into the hub or the SaaS mock. (src: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3; SIM section 3.6 (CON-23 row) @ SIM v1.5)
- **FR-024**: **Source** — All SaaS seed content MUST be synthetic, with invented people only and no government, financial or health identifier, and MUST NOT be used as evidence of how a real product behaves. (src: SIM-PRN-01, SIM-DAT-01, SIM-DAT-03 @ SIM v1.5; NFR-SEC-D07, NFR-INT-11 @ NFR v1.5; SYN-EXT-04 @ SYN v1.3; CF-21; DC-06)

### Non-Functional Requirements

- **NFR-001**: **Source** — Traffic between the custom services and the SaaS product (or its mock), and to the webhook entry point, MUST be encrypted with TLS 1.2 or higher. (src: NFR-SEC-D01 @ NFR v1.5)
- **NFR-002**: **Source** — The connector MUST stay within the product's request limits with 50% headroom at peak and enforce its rate limit itself. Q7 **Decided (SF-1)**: SYS-017 has no limit recorded, so the headroom measure moves to F-036 or to the feature that names a product; this feature builds the limiter and its test with a test-only limit. (src: NFR-PERF-10 @ NFR v1.5; CF-07; IA-11)
- **NFR-003**: **Source** — The hub MUST build and pass this feature's simulated tests with no tenant and no external system. (src: NFR-INT-09 @ NFR v1.5)
- **NFR-004**: **Source** — The webhook entry point MUST be in the threat model as an inbound entry point. (src: NFR-SEC-S03 @ NFR v1.5)

### Key Entities

Names follow the baseline because the glossary holds placeholders only (see Terms used).

- **SaaS record**: a generic record in the SaaS product with a title, a date, a linked stakeholder and a change time. **Source**: SYN section 8.3. The hub keeps no copy (FR-008).
- **Send request**: a request by a named user acting to send one record, recording that user's identity and the request identifier, holding only fields that passed the data class filter, held aside until delivered once after the filter and location check run again. **Source**: IT-79; NFR-INT-13; constitution P19; Q6 **Decided (SF-1)**.
- **Webhook delivery**: one call from the SaaS product to the hub's entry point, carrying an event id, a record id, a change time, a sending time and a signature. **Source**: SIM section 5.9; Q3 **Decided (SF-1)**.
- **Webhook outcome**: what the hub recorded for an accepted, first-time delivery: event id, record id, change time and result (`processed`, `not found`, `rejected` or `superseded`), with no record content. A repeat records none. Q4 **Decided (SF-1)**.
- **SaaS seed**: the pack-derived records and webhook events for the SaaS mock, with each item's scope, sensitivity, responsible person and who may see it, and the pack version. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04.
- **Answer-key entry for a connector test**: for a seeded item, the backends it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: (a) With SYS-017's approved list empty, 100% of send requests are refused with the "no class approved" bad-data error, zero calls to `POST /saas/records` appear in the mock's request log, and the mock holds zero new records. (b) 100% of records changed after the given time are read back exactly once, with none changed earlier returned (read half of IT-64). (c) The data class filter test and IT-48 pass using a test-only approved list that exists only in the test, never in settings or the catalogue. The round-trip send half of IT-64 is Partial (OI-01). (src: IT-64, IT-48; NFR-INT-08; Q1 Decided (SF-1))
- **SC-002**: In the data class filter test, zero fields of a class not on the test-only approved list appear in the mock's received-fields record, zero `prohibited`, `restricted` or `opinion` fields appear in it even when that list names them, and zero of the SYS-017 filter plants appear in it. (src: IT-48, SIM-MCK-10; NFR-INT-08)
- **SC-003**: 100% of signed deliveries within the 5-minute window are accepted and processed once; 100% of unsigned, wrongly signed or late deliveries are refused with nothing changed and a security event sent. (src: IT-65; NFR-SEC-L01; Q3 Decided (SF-1))
- **SC-004**: The hub records exactly one outcome per accepted, first-time, non-superseded event, and none for an acknowledged repeat; for every out-of-order pair, the older event records exactly one outcome `superseded` and is not read back, and the newer change's outcome stands, as the answer key states. (src: IT-84; SYN section 8.3; Q4 Decided (SF-1))
- **SC-005**: With the mock down, then recovered, and the test-only approved list (A-06), 100% of send requests made while it was down that still pass the filter and location check at delivery are delivered exactly once after recovery and zero are lost; 100% that no longer pass are not sent; with it throttled, zero duplicate records and every wait is at least the given retry time. (src: IT-79, IT-80; Q6 Decided (SF-1))
- **SC-006**: In a full simulated run with no user sending, the SaaS mock holds zero records sent by the hub and zero calls the hub was not asked to make. (src: IT-127; NFR-INT-13)
- **SC-007**: 100% of SaaS seed items carry scope, sensitivity, responsible person and who may see it and name the pack version; the seed holds at least 20 records, at least 4 webhook events (at least 2 out of order), the SYS-017 filter plants and exactly 2 fault fixtures. (src: SYN-SEED-02, SYN-SEED-04; Q5 Decided (SF-1))
- **SC-008**: 100% of SaaS seed items have an answer-key entry naming SYS-017 and the expected result of each connector test that uses them. (src: SYN-KEY-06)
- **SC-009**: All mocks, including the SaaS mock, start with one command with no tenant and no internet and are ready within five minutes. (src: SIM-MCK-14; IT-101)
- **SC-010**: 100% of attempts to set the connector to live in a simulation environment, and 100% of attempts to enable it for a target recorded outside Australia or with a placeholder location, are refused. (src: IT-42, IT-49; Q2 Decided (SF-1))
- **SC-011**: The retail-side probe reports the webhook entry point as tested, and its unsigned delivery as refused with nothing changed, in 100% of probe runs. (src: IT-35; F-043 FR-024)
- **SC-012**: After the change, 100% of seeds in `data/synthetic/seeds/` record the new pack version and every mock starts from its seed. (src: SYN-SEED-04; SIM-MCK-14)

## Assumptions

- **A-01 — Reuse**: F-002's connector and mock frameworks, mock tokens and seed loader; F-003's pack generator and answer key; F-008's security event path; F-012's held-aside mechanism; and F-043's probe and scenario engine are reused. This feature adds the SaaS connector, the webhook entry point, the SaaS mock, its seed and answer-key entries, and extends the pack generator where needed. **Assumption** (no source decides how F-041 reuses them; constitution P3 asks for reuse).
- **A-02 — Sandbox and live**: the agent builds and tests in simulated mode only; there is no sandbox for the generic product (SIM Q11) and live is out of scope. **Source**: AGENTS.md; brief.
- **A-03 — Mock access check**: withdrawn as an assumption. SIM-MCK-16 and SYN-SEED-02 decide that the mock applies the seed's access rules; how it applies them with no user present is Q8 (owner security lead), whose recommended default is applied in Story 4 scenario 3 and FR-019. **Source**: SIM-MCK-16; **Default (Q8)**.
- **A-04 — Unknown record in a webhook**: a delivery naming a record the read-back cannot find is recorded as "not found" and changes nothing else. **Assumption**.
- **A-05 — Secret change**: after the webhook secret changes, deliveries signed with the old one are refused. **Assumption**; the rotation period is set at G3 (OI-03).
- **A-06 — Test-only approved list beyond IT-48**: spec feedback 1 allows a test-only approved list for the data class filter test and IT-48. The failure tests that need a send to reach the mock (IT-79 held sends, IT-80 throttled sends, the slow and duplicate fault tests on sends) use the same test-only list, held only in the test and never in settings or the catalogue; with the catalogue's empty list a send is refused before any call. **Assumption** (most restrictive reading that still lets the failure behaviour be tested; it adds no data class to the product). The alternative was to mark the send parts of IT-79 and IT-80 Partial, like the send half of IT-64; the approver confirms this assumption as written (G2 record, 2026-12-05).

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| CON-23 (inventory row) | SIM v1.5 §3.2 | Covered | FR-001, FR-002, FR-005; Story 1 scenarios 1, 2; Story 2 scenario 1 | - |
| CON-23 in "Connectors that act as the service" | SIM v1.5 §3.2 | Covered | FR-002; Story 6 scenario 7 | - |
| SIM §5.9 (SaaS product mock) | SIM v1.5 | Covered | FR-001, FR-005, FR-018 to FR-020; Story 4 scenarios 2, 4; Story 2 scenario 11 | - |
| SIM §3.6 CON-23 row: IT-65, IT-79, IT-80, IT-84, IT-127 | SIM v1.5 | Covered | IT-65: FR-005, Story 2 scenarios 1, 2; IT-79: FR-013, FR-014, Story 3 scenario 1; IT-80: FR-013, Story 3 scenario 2; IT-84: FR-007, FR-008, Story 2 scenarios 5, 6; IT-127: FR-012, Story 1 scenario 7 | IT-79 and IT-80 sends use the test-only approved list (A-06). IT-127 whole-landscape run is F-036 |
| IT-64 read half (changed record read back once) | SIM v1.5 §9.7 | Covered | FR-001, FR-003; Story 1 scenarios 2, 3, 6; SC-001 (b) | - |
| IT-64 send half (record sent, round trip) | SIM v1.5 §9.7 | Partial | FR-010; Story 1 scenario 1; SC-001 (a) | SYS-017 has no approved class (Q1 decided option C). This feature proves the refusal and that nothing leaves. Open item OI-01, owners architect and compliance owner, carried to G7; if `general` is later recorded in the catalogue the send half is enabled with no spec change |
| IT-40 | SIM v1.5 §9.6 | Out of scope | FR-015; Story 6 scenario 4 | No sandbox exists for the generic product (SIM Q11); proved in client Test (SIM-SBX-03) |
| IT-41, IT-42 | SIM v1.5 §9.6 | Covered | FR-015; Story 6 scenarios 1, 2 | - |
| IT-44, SIM-DIR-03 | SIM v1.5 | Covered | FR-018; Story 2 scenario 11 | - |
| IT-47 | SIM v1.5 §9.6 | Covered | FR-017; Story 6 scenario 5 | - |
| IT-48 | SIM v1.5 §9.6 | Covered | FR-010; Story 1 scenarios 4, 5; SC-001 (c), SC-002 | Proven with a test-only approved list held only in the test (Q1 decided) |
| IT-49 | SIM v1.5 §9.6 | Covered | FR-011; Story 6 scenario 3 | - |
| IT-35 (webhook door only) | SIM v1.5 §9.2 | Partial | FR-009; Story 2 scenario 9 | The webhook door only; the other probe doors are their own features' (F-043 FR-023) |
| IT-101 | SIM v1.5 §9.9 | Partial | FR-020; Story 4 scenario 1 | SaaS mock only; every mock at F-036 |
| IT-102 | SIM v1.5 §9.9 | Partial | FR-019; Story 4 scenario 3 | The SaaS mock refuses a real token; the identity mock is F-004 |
| SIM-CON-01 to SIM-CON-08, SIM-CON-10 | SIM v1.5 §3.4 | Covered | FR-001 to FR-003, FR-013, FR-015 to FR-017, FR-020; Story 3; Story 6 | - |
| SIM-CON-09 | SIM v1.5 §3.4 | Out of scope | FR-015 | Certification before live; live is out of scope (brief) |
| SIM-MCK-01, SIM-MCK-02, SIM-MCK-04, SIM-MCK-05, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-13, SIM-MCK-15, SIM-MCK-17 | SIM v1.5 §5.1 | Covered | FR-016, FR-019; Story 4 scenarios 2, 3, 12 to 14 | - |
| SIM-MCK-03 | SIM v1.5 §5.1 | Covered | FR-015; Story 6 scenario 1 | - |
| SIM-MCK-12 | SIM v1.5 §5.1 | Covered | FR-017; Story 6 scenario 5 | - |
| SIM-MCK-14, SIM-MCK-18 | SIM v1.5 §5.1 | Covered | FR-020; Story 4 scenarios 1, 3, 15 | - |
| SIM-MCK-08, SIM-MCK-11 | SIM v1.5 §5.1 | Covered | FR-011, FR-015; Story 6 scenarios 2, 3 | - |
| SIM-MCK-09 | SIM v1.5 §5.1 | Out of scope | FR-015 | No sandbox (SIM Q11) |
| SIM-MCK-16 | SIM v1.5 §5.1 | Covered | FR-019; Story 4 scenario 3 | Applied to the hub's service identity, as no user is present: Default (Q8), owner security lead |
| SIM-PRN-01 | SIM v1.5 §2 | Covered | FR-024; Story 4 scenario 10 | - |
| SIM-PRN-04, SIM-PRN-10 | SIM v1.5 §2 | Covered | FR-015; Story 6 scenarios 1, 2 | - |
| SIM-PRN-07 | SIM v1.5 §2 | Covered | FR-022; Story 4 scenario 17 | - |
| SIM-PRN-08 | SIM v1.5 §2 | Covered | FR-022; Story 4 scenario 5 | - |
| SIM-PRN-12 | SIM v1.5 §2 | Covered | FR-020; Story 4 scenario 1 | - |
| SIM-PRN-13 | SIM v1.5 §2 | Covered | FR-020; Story 4 scenario 15 | - |
| SIM-SBX-01 to SIM-SBX-03 | SIM v1.5 §5.15 | Covered | FR-002 (SIM-SBX-02), FR-011, FR-015; Story 6 scenarios 4, 7 | Recorded as "no sandbox"; setting sandbox with no target or a placeholder location is refused |
| SIM-DAT-01, 03, 04, 09, 10 | SIM v1.5 §6.1 | Covered | FR-022, FR-024; Story 4 scenarios 5, 10, 11, 17 | - |
| SIM §13 rows "Real SaaS ... products", "A product's real limits ...", "Connectors whose vendor has no sandbox" | SIM v1.5 | Covered | FR-016; Story 4 scenario 13; Story 6 scenarios 4, 7 | - |
| SYN §8.3 SaaS row | SYN v1.3 | Partial | FR-021; Story 4 scenarios 9, 10 | Local counts by Q5 (decided); Pilot volumes (200 records, 40 events) when the Pilot pack is built (F-036) |
| SYN-EXT-01 to SYN-EXT-05 | SYN v1.3 §8.3 | Covered | FR-021, FR-024; Story 4 scenarios 7, 10 | SYN-EXT-05 (redesign when a product is named) is for the feature that names one |
| SYN-SEED-01 to SYN-SEED-05 | SYN v1.3 §8.4 | Covered | FR-019, FR-021, FR-022; Story 4 scenarios 3, 5 to 8, 16 | SYN-SEED-02 access fields applied by the mock (Q8 default) |
| SYN-SEED-06 | SYN v1.3 §8.4 | Out of scope | - | Applies to the assistant mock (CON-11) only; F-003 |
| SYN-KEY-04, SYN-KEY-06 | SYN v1.3 §10.1 | Covered | FR-023; Story 5 | - |
| SYN §9.6 filter plants, fault fixtures | SYN v1.3 | Covered | FR-010, FR-021; Story 1 scenario 5; Story 4 scenario 9 | Access plants are for Microsoft mocks only (SYN §9.6) |
| SYN-TIM-01 | SYN v1.3 §7.1 | Covered | FR-022; Story 4 scenario 8 | - |
| SYN-CHK-15, 16, 17, 19 | SYN v1.3 §11.4 | Covered | FR-021, FR-022; Story 4 scenarios 9 to 11, 16 | - |
| SYN-CHK-18 | SYN v1.3 §11.4 | Partial | FR-021 | SYS-017 only; every backend at F-036 |
| SYN §14 gate 11 | SYN v1.3 | Partial | FR-020; Story 4 scenario 1 | SaaS seed only |
| NFR-INT-02, NFR-INT-12 | NFR v1.5 | Out of scope | FR-015 | Live is out of scope; recorded as preconditions for live |
| NFR-INT-03 | NFR v1.5 | Covered | FR-007, FR-013; Story 2 scenarios 5, 6; Story 3 | - |
| NFR-INT-05 | NFR v1.5 | Covered | FR-015; Story 6 scenarios 1, 2, 4 | - |
| NFR-INT-07 | NFR v1.5 | Covered | FR-001; Story 1 scenarios 1, 2 | CON-23 is the connector for SYS-017 (catalogue `requirement_ids: ["NFR-INT-07"]`) |
| NFR-INT-08 | NFR v1.5 | Covered | FR-010, FR-011, FR-013; Story 1 scenarios 1, 4; Story 3 scenario 1; Story 6 scenarios 3, 4 | SYS-017 has no approved class: every send refused (Q1 decided) |
| NFR-INT-09, NFR-INT-10 | NFR v1.5 | Covered | FR-019, FR-020, NFR-003; Story 4 | - |
| NFR-INT-11 | NFR v1.5 | Covered | FR-024 | - |
| NFR-INT-13 | NFR v1.5 | Covered | FR-012; Story 1 scenario 7 | - |
| NFR-ARC-02, NFR-ARC-11 | NFR v1.5 | Covered | FR-011, FR-018; Story 6 scenario 3; Story 2 scenario 11 | - |
| NFR-SEC-D01, NFR-SEC-D07 | NFR v1.5 | Covered | NFR-001, FR-024; Story 6 scenario 8 | - |
| NFR-SEC-L01 | NFR v1.5 | Partial | FR-009; Story 2 scenario 2 | Refused webhook deliveries only |
| NFR-SEC-S03 | NFR v1.5 | Covered | NFR-004; Story 6 scenario 10 | The threat model is a plan artefact |
| NFR-AVL-11 | NFR v1.5 | Covered | FR-004, FR-013; Story 3 | - |
| NFR-AVL-10 (as applied to connectors by IA-10) | NFR v1.5 | Partial | FR-014; Story 3 scenarios 1, 6 | NFR-AVL-10's own text is about AI services, which this feature does not touch; IA-10 applies its keep-working rule to the SaaS breaker. The affected function is named in the health check through the backend-for-frontend; telling users in the integration console is carried by BI-21's feature (F-047) |
| NFR-PERF-10 | NFR v1.5 | Partial | NFR-002; Story 6 scenario 9 | Headroom measure needs a named product's limit (Q7) |
| NFR-AI-08 | NFR v1.5 | Partial | FR-004; Story 2 scenario 8 | Not acted on by the connector or entry point; the assistant's test set is F-019, F-028 |
| SAAS-01 to SAAS-03, SAAS-05 to SAAS-09 | SaaS standard v2.4.0 | Covered | SAAS-01: FR-015; SAAS-02: FR-010, FR-016; SAAS-03: FR-011; SAAS-05: FR-018; SAAS-06: FR-001; SAAS-07: FR-002, FR-006; SAAS-08: FR-005 to FR-007; SAAS-09: FR-004. Stories 1, 2, 6 | SAAS-01 approval and SAAS-02 vendor details recorded "none named" until a product is named (OI-02); SAAS-06 certification checklist is for live (out of scope); SAAS-07 period at G3 (OI-03) |
| SAAS-10 | SaaS standard v2.4.0 | Partial | FR-013, FR-014; Story 3 scenarios 1, 6 | The hub keeps working and the health check names the affected function; telling users in the integration console is F-047 |
| SAAS-04, SAAS-11 to SAAS-13 | SaaS standard v2.4.0 | Out of scope | - | Need a named product (FS O19): AI features, API tier and cost, vendor API version, exit plan |
| CF-01 to CF-05, CF-07 to CF-18, CF-20, CF-21 | Connector framework v2.7.0 | Covered | CF-01, CF-08: FR-001; CF-02, CF-03: FR-003; CF-04, CF-10: FR-013; CF-05: FR-002; CF-07: NFR-002; CF-09: FR-010; CF-11, CF-13, CF-14: FR-017; CF-12: FR-011; CF-15, CF-20: FR-019; CF-16: FR-016; CF-17: FR-019, FR-020; CF-18: FR-020; CF-21: FR-024. Stories 1, 3, 4, 6 (CF-11: Story 6 scenario 11) | CF-13 parity is run in simulated mode only (no sandbox, SIM Q11) |
| CF-06 | Connector framework v2.7.0 | Out of scope | FR-002 | SYS-017 acts as the service (catalogue `acts_as: "service"`; SIM §3.2); no delegated user call |
| CF-19, CF-22 | Connector framework v2.7.0 | Out of scope | - | Microsoft mocks (CF-19) and sandbox parity (CF-22); no sandbox for the generic product |
| IA-07 to IA-11, IA-13, IA-15, IA-16, IA-19, IA-20 | Integration architecture v2.7.0 | Covered | IA-07, IA-08: FR-007; IA-09, IA-10: FR-013; IA-11: NFR-002; IA-13: FR-001; IA-15: FR-017; IA-16: FR-010; IA-19: FR-015; IA-20: FR-012 | IA-11 headroom sum is Partial with NFR-PERF-10 (Q7) |
| AZ-06 | Azure hosting v2.7.0 | Covered | FR-002, FR-006; Story 6 scenario 7 | - |
| DC-01, DC-03, DC-05, DC-06, DC-13 | Data classification and privacy v2.4.0 | Covered | DC-01: FR-022; DC-03: FR-016; DC-05: FR-009; DC-06: FR-024; DC-13: FR-011. Story 2 scenario 9; Story 4 scenarios 5, 10; Story 6 scenario 3 | - |
| DC-02 | Data classification and privacy v2.4.0 | Partial | Data and classification table | Classes are proposed here; the compliance owner approves them before G3 |
| DC-14 | Data classification and privacy v2.4.0 | Covered | FR-010, FR-012; Story 1 scenarios 1, 7 | No personal field is sent (OI-01); the privacy-impact assessment is drafted before G3 (Governance flags) |
| FS open item O19 | FS v1.5 | Out of scope | FR-008 | What SaaS data is used for: a later feature, once named |
| Manifest decision 2 (all 26 connectors and mocks in the pilot, simulated; none live) | BASELINE-MANIFEST | Covered | FR-015, FR-019; Story 6 scenario 2 | - |
| Manifest decision 3 (integration console BI-21 in the pilot build) | BASELINE-MANIFEST | Partial | FR-012, FR-014; Story 1 scenario 7; Story 3 scenario 6 | This feature provides the health check and the send path a person in the console starts; the console itself is F-047 |
| Manifest decision 4 (build-time content by the coding agent, WVR-002) | BASELINE-MANIFEST | Covered | FR-021; Governance flags (AI) | Review E09 before G3 |
| Live use | Brief | Out of scope | FR-015 | Brief |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub service identity (SaaS) | Sends records (each on a named user's recorded request, FR-012) and reads changes through CON-23; no user is present at the call. **Source**: SIM §3.2; catalogue `acts_as: service`. | No data class is approved for SYS-017 (Q1 decided option C), so it sends no field in this build; never `restricted` (any ring-fenced scope or top sensitivity) or `opinion`. At the SaaS mock it sees only items in scopes it may use (Default Q8). |
| SaaS product (or its mock) | Receives records; sends signed webhook deliveries to the hub. **Source**: SIM §5.9. | None inside the hub; its deliveries are untrusted (SAAS-09). |
| A named user acting (in this build: a test acting as a named seeded user; later a person in the integration console, BI-21, F-047) | Asks for a send; every send traces to one, with that user's identity and the request identifier recorded. **Source**: constitution P19; NFR-INT-13; IA-20; Q6 Decided (SF-1). | Per the user's own access; this feature adds no screen. |
| Retail-side probe identity | Makes one unsigned delivery at the webhook entry point, which is refused. **Source**: SIM §5.6; F-043. | None. |
| Hub feature developer | Builds later SaaS uses against the connector and mock. **Source**: CF-17. | Synthetic data only. |
| Test author and reviewer | Use the answer key. **Source**: SYN-KEY-04, SYN-KEY-06. | Answer key; never loaded into the hub. |
| Security lead, compliance owner, architect | Confirm Q8 (security lead); decide the parked Q1 points (OI-01: whether to record `general`, and the class of the linked stakeholder reference); the residency and approval of a real product; the secret rotation period. **Source**: SAAS-01 to SAAS-03, SAAS-07; DC-02. | - |

## Data and classification

**Basis**: **DC** (the standard's definitions), a decided question, or **Proposal** (for the compliance owner to confirm under DC-02 before G3).

| Entity or field (FS or SYN name) | Data class | Basis | New or existing | About a person? |
|---|---|---|---|---|
| SaaS record: title, date, change time, product id | general | DC (ordinary business information); SYN §8.3 | New | No |
| SaaS record: linked stakeholder reference | general-personal (proposed); never sent until a person decides its class and whether it may be sent (OI-01, parked from Q1) | DC (work details of a person); Proposal for the compliance owner under DC-02 | New | Yes; invented people |
| Send request: requesting user's identity, request identifier | general-personal (user identity) | DC; constitution P19 | New | Yes; seeded users |
| Webhook delivery: event id, record id, change time, sending time | general | DC; Q3 Decided (SF-1) | New | No |
| Webhook signature, simulation secret | Secret; never logged, never in the browser | AZ-06; SAAS-07 | New | No |
| Webhook outcome: event id, record id, change time, result | general | Q4 Decided (SF-1); no record content | New | No |
| Dropped-field log: field name and class | general; never the value | CF-09 | New | No |
| Refused-delivery security event | security | DC (`security`: security monitoring tool only) | New | No |
| Seed access fields: responsible person, who may see it | general-personal; seed metadata, never sent by the connector | SYN-SEED-02 | New | Yes; seeded users |
| Data class filter plants | restricted, opinion | SYN §9.6 | Existing in the pack | Opinion plants: invented people |
| Answer-key entries | Class of the item; test-only | SYN-KEY-04 | New | Invented people only |
| (none) | prohibited | DC; SYN-SAF-09 | Never generated | Never stored |

Sending any personal information to a product outside the client would be a disclosure (DC-14); with Q1 decided as option C no field at all is sent, and the linked stakeholder reference is never sent until a person decides (OI-01). No `opinion` field is stored or sent. (src: DC-01 to DC-03, DC-06, DC-13, DC-14; SYN §8.3; catalogue SYS-017)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-017 SaaS product (generic) | CON-23 | Out: records sent; In: changed records read back; In: signed webhook deliveries to the hub's entry point | Records (title, date, linked stakeholder, change time); webhook events | Catalogue lists none (`data_classes: []`); Q1 decided option C: nothing is sent | Catalogue `release: none`, `status: not_approved`; simulated only; never live in this feature |
| SYS-017 SaaS mock | CON-23 | Pack to seed; connector to mock; mock to hub (webhooks) | SaaS seed with access fields; connector calls; signed and test deliveries | As above; synthetic only | Simulated only; never deployed to a client |
| SYS-011 security monitoring tool | CON-13 (through F-008's event path) | Out | Refused-delivery security events | security | Foundation (F-008); simulated here |

Held-aside send requests use the background service of F-012; the probe's webhook door is F-043's. (src: catalogue SYS-017, SYS-011; SIM §3.2, §5.9)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-02, NFR-INT-12 | Live use of SYS-017 needs approval and certification first; out of scope here |
| NFR-INT-03 | Nothing lost, nothing doubled; a repeated webhook has no second effect |
| NFR-INT-05, NFR-INT-07 | Three modes by setting; a connector for every backend |
| NFR-INT-08 | Data class and location filter |
| NFR-INT-09, NFR-INT-10, NFR-INT-11 | Mock with no tenant; never at a client; not evidence of a real product |
| NFR-INT-13 | Nothing leaves on its own (IT-127) |
| NFR-ARC-02, NFR-ARC-11 | Australia only; the web app holds no SaaS key and does not call the product |
| NFR-SEC-D01, NFR-SEC-D07 | Encryption; synthetic test data |
| NFR-SEC-L01 | Refused requests logged |
| NFR-SEC-S03 | The webhook entry point is in the threat model |
| NFR-AVL-10 (through IA-10), NFR-AVL-11 | The hub keeps working; failed items retried and reported; the affected function named in the health check |
| NFR-PERF-10 | 50% headroom (Q7 decided) |
| NFR-AI-08 | Text from the product is never acted on |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | Sending records to a SaaS product is an export to a connector target, and the webhook entry point is a new inbound door. Ring-fencing and residency assessment (D14) before G3. No screen is added. |
| Scores, ranks, profiles or records opinion about a person | No | No score, rank or profile; no `opinion` field is stored or sent (FR-010). The compliance owner confirms at G2. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-017 / CON-23. A connector specification (D11); the SaaS mock is built before the connector (CF-17). Also SYS-011 / CON-13 through F-008's existing event path. |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-017 is `not_approved`; nothing is set to live. Approval under NFR-INT-02 is needed before any live use; not needed to build and test against the mock. |
| The web app would call a service directly, not through the backend-for-frontend | No | Never by the web app (SIM §5.9; FR-018). |
| Sends anything to a person or system outside the organisation | Yes | CON-23's target is a third-party product outside the client. In this build it reaches only the mock, and with no approved data class every send is refused. Every send traces to a request by a named user acting, only to an approved recipient, never on its own (FR-012, IT-127, P19). No product is approved, so nothing can leave in sandbox or live. Triggers the **privacy-impact assessment** for the DC-14 disclosure (personal information sent to a third party), drafted with the `privacy-impact` skill for the compliance owner before G3; it records that no personal field is sent until OI-01 is decided. |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub, the connector or the mock. Invented content added to the pack generator for the SaaS seed (record titles, webhook events) is written at build time by the coding agent under waiver WVR-002 (manifest decision 4). Review E09 before G3. SAAS-04 (a product with AI features) is not triggered: no product is named. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | No | No product is named, so no API tier or licence (SAAS-11 applies once one is). The mock runs on the existing mock hub; its hosting is already a cost line (NFR-LIC-02, NFR open item N22). |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing: ring-fenced items never sent), `REG-002` (Australia only), `REG-003` (privacy by design: no personal field sent), `REG-009` (prohibited data never enters). This spec does not decide whether or how they apply. Triggers the **compliance owner's applicability decision** on REG-001, REG-002, REG-003 and REG-009 (recorded against `governance/regulatory/domain-overlay-applicability.md` and `obligations-register.yaml`) before G3. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002, F-003, F-008, F-012 and F-043 parts are reused; no second framework, loader or queue. | Tech lead | G3 |
| A-02 | Assumption | Simulated mode only; no sandbox for the generic product; live out of scope. | Tech lead | G5 |
| A-03 | Withdrawn | Replaced by Q8 (an approved source, SIM-MCK-16, decides the point). | - | - |
| A-04 | Assumption | A delivery naming an unknown record is recorded "not found" and changes nothing else. | Product owner | G2 |
| A-05 | Assumption | Deliveries signed with a replaced secret are refused. | Security lead | G3 |
| A-06 | Assumption (confirmed at G2) | IT-79 and IT-80 sends use the test-only approved list, held only in the test. The alternative was to mark their send parts Partial; the approver confirms the assumption as written (G2 record, 2026-12-05). | Product owner; architect | G2 (confirmed) |
| Q1 | Decided (SF-1) | Option C: SYS-017's list stays empty; every send is refused; the filter is proven with a test-only list. | Coordinator for product owner | Done |
| Q2 to Q7 | Decided (SF-1) | The recommended defaults, as listed in Clarifications and `clarifications-pending.md`. | Coordinator for product owner | Done |
| Q8 | Default, with its owner | The SaaS mock applies the seed's scope and sensitivity rules to the service identity and refuses ring-fenced or restricted items. Status in `clarifications-pending.md`. | Security lead | G2 |
| OI-01 | Open item for a person (PARK) | The round-trip send half of IT-64 is Partial: SYS-017 has no approved class. To decide: whether to record `general` for SYS-017 in the catalogue (Q1 option A), and whether the linked stakeholder reference is `general-personal` and may ever be sent (DC-02, DC-14). Until then the reference is never sent. The catalogue is human-owned; the agent does not edit it. If `general` is recorded, the send half is enabled with no spec change. | Architect; compliance owner | G7 |
| OI-02 | Open item for a person | SYS-017 has a placeholder residency and `status: not_approved`; a real product needs SAAS-01 to SAAS-03 approval records before sandbox or live. Nothing is needed to build against the mock. | Architect; security lead | Before any real product |
| OI-03 | Open item for a person | The webhook secret and service key rotation period (SAAS-07 "`<period set at G3>`"). | Security lead | G3 |
| OI-04 | Open item for a person | The Pilot volumes of SYN §8.3 (200 records, 40 events) have no carrier until the Pilot pack is built; confirm F-036 carries them. | Product owner | Replanning |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Stakeholder, Scope, Sensitivity, Responsible person | Not listed (glossary holds placeholders); names from FS v1.5 |
| SaaS product, Connector, Mock, Webhook, Sandbox, Live | Not listed; names from SIM v1.5 §3.2, §5.9 |
| Seed, Answer key, Data class filter plant, Fault fixture | Not listed; names from SYN v1.3 |
| Data class names | From the Data classification and privacy standard v2.4.0 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-041 brief, 2026-12-04 | Not a file |
| `features.yml` (F-041 entry) | Draft backlog | `1e6a6a679132` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/prompts/A1-system-baseline.md` | A1 | `0fd0fc2549fb` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 | `5c45237a61a4` |
| `governance/prompts/A6-output-and-evidence-conventions.md` | A6 | `864787499c68` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/saas-integration-standard.md` | 2.4.0 | `15442c41b388` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `data/synthetic/seeds/sys-017.json` (observed only) | Pack 2.5.0 | `f8eefecca77e` |
| `mocks/ring-fence-probe/door-registry.ts` (observed only) | Unversioned | `2a3ea045b24b` |
| `mocks/simulation-settings/sim-local.json` (observed only) | Unversioned | `081bbd7ca2be` |
| `specs/043-scenario-engine-and-simulation/spec.md` (FR-023, FR-024 observed only) | F-043 spec | `cd55dda472ea` |
| `specs/048-local-data-pack-at/connector-seed-specifications.md` (observed only) | F-048 | `c5f9ab8ababa` |
| `specs/007-document-store-connector/spec.md` (pattern for questions observed only) | F-007 spec | `faeba7bbea25` |
| `specs/041-saas-product-connector/review/spec-feedback-1.md` | Spec feedback 1, 2026-12-04 | `50e333c8d362` |
| `specs/041-saas-product-connector/review/spec-feedback-2.md` | Spec feedback 2, 2026-12-05 (same decisions as feedback 1) | `d1a751715982` |
| `specs/041-saas-product-connector/reviews/spec-review.md` | Pass 3 (latest) | `3e38c7999e0f` |
| `governance/approvals/041-saas-product-connector/G2.yaml` | G2 approval, 2026-12-05 (conditions applied at the plan stage; `checklists/spec-changes.md`) | see the G3 pack |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd v2.7.0 | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
