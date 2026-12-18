# Feature Specification: Azure Integration Services Connector

**Feature Branch**: `sdd/F-040`

**Created**: 2026-12-04

**Status**: Draft, for gate G2 again (spec change raised at the plan gate, 8 December 2026; `checklists/spec-changes.md`)

**Plan-gate answers** (**Decided**, product owner as security lead and compliance owner under WVR-001, 8 December 2026, `review/plan-feedback-1.md`): **OI-04**: `general` only; nothing is sent to SYS-020 until that is recorded in the integration catalogue, so the connector stays fail-closed (`data_classes: []`). **OI-05**: option (c), a message may be about a record only if that record is outside every ring-fenced scope. These replace the "parked" wording of the 4 December session below, which is kept as history.

**Input**: User description: "Feature F-040 - Azure integration services connector. Create the feature with --number 40 --short-name azure-integration-services-connector. Describe WHAT is wanted and why, never how it is built. Brief: Connector CON-22 with its messaging mock (SIM section 5.17). Includes the seed for each mock in this feature, built by script from the synthetic data pack with each item's scope, sensitivity and who may see it (SYN-SEED-01 to SYN-SEED-06), and the answer-key entry for each connector test (SYN-KEY-06). Out of scope: Live use. Before you finish, run the specify list in prompts/author-self-check.md (in the repository root, not under governance/) and fix what it finds."

**Labels used in this document**: **Source** (a baseline rule, with its ID), **Assumption** (something no approved source decides), **Proposal** (the author's suggestion for a person to accept or change). **Observed** marks a fact the author checked in this repository on 2026-12-04. **Decided** (Q#) marks an answer recorded in spec feedback 1 (coordinator agent for the product owner, overnight delegation of 4 December 2026; `review/spec-feedback-1.md`), re-issued with the same text as spec feedback 2 (`review/spec-feedback-2.md`). **Parked** marks a question only the compliance owner can answer; it is an open item (OI-04, OI-05) with a fail-closed rule that applies until it is answered.

**Why this feature exists**: Azure integration services has a connector and a mock in the pilot build although no hub function uses it yet (manifest decision 2; FS open item O20; SIM A12). The connector is built to a small, generic set of operations so that it exists, proven in simulated mode, when a requirement arrives, and so the integration console (F-047) can show it working. Building it does not bring any new hub function into scope (FS section 1.5, "Connectors and mock services"). **Source**: CON-22 @ SIM v1.5 §3.2; A12, S8, S9, S10 @ SIM v1.5 §1.2, §1.3; NFR-INT-07 @ NFR v1.5; decision 2 @ BASELINE-MANIFEST.

## Clarifications

### Session 2026-12-04 (specify, no person available)

Eight questions had no answer in an approved source. Each is in `clarifications-pending.md` with options. Spec feedback 1 (4 December 2026) decided Q2 and Q4 to Q8 and parked Q1 and Q3 for the compliance owner, with a fail-closed rule for each meanwhile.

- Q1: Which data classes is SYS-020 approved to receive? → **Answered 8 December 2026: `general` only (see "Plan-gate answers").** Earlier record: **Parked** as OI-04 (compliance owner, due G3; recommended `general` only). Any answer changes the integration catalogue, a human-owned file (DC-02). The catalogue is taken as it stands (`data_classes: []`): the connector sends nothing and refuses every publish and workflow call with "not allowed" (FR-007; Story 6 scenario 1). Every test that needs an approved class runs only with a test-only setting that changes no catalogue entry.
- Q2: What does a message carry, and for which hub events? → **Decided**: a message carries a message identifier, an event kind, the hub identifier of the record the event is about, the event time (an offset from T in the seed) and that record's scope and sensitivity level. It carries no free text, no title, no person's name and no opinion. Event kinds are limited to records that are not about a person (commitment, position, risk), taken from FS section 6.17 (FS-NOT-01 to FS-NOT-04); "commitment overdue" is always one of them.
- Q3: Does a message that holds only identifiers, an event kind, a time and labels hold restricted content when its record is in a ring-fenced scope? → **Answered 8 December 2026: option (c), FR-009.** Earlier record: **Parked** as OI-05 (compliance owner, due G3). SIM section 5.6 (the retail-side probe) and section 8 row 11 ("A retail-facing user … sees nothing from Network") protect Network. Meanwhile a seed-only rule applies: the seed and FR-009 are limited to Network records at General or Sensitive. Nothing is sent while OI-04 is open, so no message leaves the mock. The rule is replaced by the answer to OI-05.
- Q4: What is the messaging mock's copy of the access rules, when CON-22 acts as the service? → **Decided**: the mock accepts only the hub's service identity, issued by the mock identity service, for every operation; it refuses any user's token, the retail-side probe users and any real token. Every seed item still carries its source record's scope, sensitivity, responsible person and who may see it (SYN-SEED-02), so the mock and the tests can check that no item outside the seed-only rule of Q3 is held.
- Q5: Which operations form the "small generic set" (A12), and when is a message held aside? → **Decided**: six operations, counting receive from a queue and from a subscription as one: publish to a queue; publish to a topic; receive (from a queue or from a topic subscription); settle a received message (done, or give it back); list held-aside messages with the reason each was held; start a named workflow with a message. A message is held aside when it is malformed, or when it has been delivered and given back the maximum number of times, a setting whose default is the one the real service documents; the default value is recorded in the mock's description.
- Q6: How many messages must the messaging seed hold? → **Count replaced 8 December 2026 by FR-025 (exactly 18).** Earlier record: **Decided**: 100 messages, the pilot volume of SYN section 8.3, which SYN marks **[Proposed]**, within a 5% tolerance (95 to 105) that is part of this decision, not a baseline rule; built from the Local pack's items, plus the 2 fault fixtures, which are left out of the count (SYN-CHK-19).
- Q7: What request limit must the connector keep 50% headroom under, and what are its time-out, retry cap and breaker period? → **Decided**: the SYS-020 catalogue entry has no request limit, so the headroom measure moves to F-036, as earlier connector features did; F-040 builds the connector's own limiter with a test-only limit and its test. The time-out per attempt, the retry cap and the circuit-breaker period are also absent from the catalogue (CF-10 says they come from it); F-040 uses test-only values, which the plan states and labels **Proposal**. The values for SYS-020 are open item OI-06 (tech lead, due G3). This spec sets no number for them.
- Q8: The catalogue records SYS-020's residency as the placeholder `<Australian region>`. May the connector be enabled? → **Decided**: a placeholder is not a recorded location. Manifest decision 6 says the pilot runs "in a UST internal Azure environment, in an Australian region"; it does not record the region of the sandbox target, so the fail-closed rule stands. In simulated mode the target is the messaging mock, whose location is recorded as the machine or Australian region it runs in. Sandbox mode cannot be enabled until a person records the Australian region of the sandbox target (OI-03).

## User Scenarios & Testing

### User Story 1 - Publish a hub event message and receive it exactly once (Priority: P1)

A hub service that must tell another system about a hub event (for example, a commitment becoming overdue) needs to publish a message through Azure integration services and have the receiving side get it exactly once, so that a later feature can use messaging without building its own connector.

**Source**: CON-22 ("Publishes and receives messages") @ SIM v1.5 §3.2; IT-118 @ SIM v1.5 §9.9; NFR-INT-03, NFR-INT-07 @ NFR v1.5.

**Why this priority**: Publish and receive is what the connector is for, and IT-118 is the scenario that proves CON-22 (SIM §3.6). **Source**: SIM §3.6 CON-22 row.

**Independent Test**: In simulated mode, publish seeded messages to the queue and to the topic through the connector, receive them, and count deliveries per message identifier in the messaging mock's request log. With the catalogue as it stands (no class recorded) Story 6 scenario 1 applies; this story's scenarios run only with a test-only setting that approves the classes of the message's fields and changes no catalogue entry.

**Acceptance Scenarios**:

1. **Given** the messaging mock running in simulated mode and the test-only setting that approves the classes of the message's fields, **When** the hub publishes a message to the queue through the connector, **Then** the publish returns success with the message identifier, and a receive from the queue returns that message once, with the same fields. **Source**: IT-118 @ SIM v1.5; SIM section 5.17 Messaging row.
2. **Given** a topic with one subscription, **When** the hub publishes a message to the topic, **Then** a receive from that subscription returns the message once. **Source**: SIM section 5.17 Messaging row ("a queue and a topic").
3. **Given** a received message that the caller settles as done, **When** the queue is received from again, **Then** that message is not returned again. **Source**: IT-118 ("received once") @ SIM v1.5. **Decided** (Q5): the settle operation.
4. **Given** the same message (same message identifier) is published twice, or the mock delivers it twice in duplicate mode, **When** the receiving side reads it through the connector, **Then** the caller is given it once, and the second copy is reported as a duplicate, not as a new message. **Source**: IT-118 @ SIM v1.5; SIM-MCK-05 (duplicate); NFR-INT-03 @ NFR v1.5; SYN section 8.3 CON-22 row (duplicate fault fixture).
5. **Given** an empty queue, **When** the hub receives from it, **Then** the connector returns no message and no error. **Proposal**: no source states it.
6. **Given** any call to the messaging service, **When** its identity is inspected, **Then** it is the hub's service identity, never a user's, and that identity's permission is the one recorded, with its reason, in the connector's specification. **Source**: CON-22 "Acts as: The service" @ SIM v1.5 §3.2; SIM §3.2 service-identity table ("CON-21 to CON-26: Scheduled reads and approved loads"); SIM-CON-06 @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5.
7. **Given** the connector's list of operations, **When** it is read, **Then** it holds the operations of Q5 and the shared operations (health check, list of operations), and nothing that reaches an operational technology, energy-market or customer system. **Source**: SIM-CON-04 @ SIM v1.5; `REG-010` @ domain-overlay-applicability.md 2.4.0; AGENTS.md "Never". **Decided** (Q5): the six operations.

### User Story 2 - Hold a failing message aside and never lose one (Priority: P1)

When a message cannot be processed, or the messaging service is slow, throttled or down, the hub must not lose the message or be told it was sent when it was not, so that no hub event silently disappears.

**Source**: IT-118 ("a failing message is held aside") @ SIM v1.5 §9.9; SIM-CON-05, SIM-MCK-05 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5.

**Why this priority**: Losing an item breaks NFR-INT-03 for every later feature that publishes. **Source**: NFR-INT-03.

**Independent Test**: Switch each of the messaging mock's five fault modes on in turn, publish and receive seeded messages and the two fault fixtures, and count messages published, received, held aside and reported.

**Acceptance Scenarios**:

1. **Given** the malformed fault fixture on the queue and the test-only setting that approves the classes of the message's fields, **When** the hub receives it through the connector, **Then** it is rejected as bad data, held aside with the reason "malformed", reported to the caller, and the connector goes on to the next message. **With the catalogue as it stands** (no approved class) the connector moves nothing: it reports the message as malformed and not held aside, gives it back after the receive has gone on to the next message, and the messaging service holds it aside itself after the maximum delivery count, with the reason "too many deliveries". **Decided** (plan feedback 1, B3). **Source**: IT-118 @ SIM v1.5; SYN section 8.3 CON-22 row and section 9.6 (fault fixtures) @ SYN v1.3; NFR-AVL-11 @ NFR v1.5; IT-126 pattern (malformed item rejected and reported; connector continues) @ SIM v1.5.
2. **Given** a message that the caller gives back each time it is delivered, **When** it reaches the maximum delivery count setting, **Then** it is held aside with the reason "too many deliveries", is not delivered again, and appears in the list of held-aside messages with its message identifier. **Source**: IT-118 @ SIM v1.5. **Decided** (Q5): the count is a setting whose default is the real service's documented default.
3. **Given** the mock in slow mode (a 10-second delay), **When** the hub publishes, **Then** the connector's time limit per attempt ends the call, the connector retries with growing waits and random jitter up to its attempt cap, and the caller is told either "published" (once the message is held by the mock exactly once) or "timed out", which means "outcome unknown": the mock may or may not hold the message. The caller may publish again with the same message identifier, and duplicate detection (FR-003) makes sure the mock holds the message once. The caller is never told "published" for a message the mock does not hold. The mock does not drop messages in slow mode; it behaves as the real service does (CF-13, SIM-MCK-09). **Source**: SIM-MCK-05 (slow, 10-second delay), SIM-CON-05, SIM-MCK-09 @ SIM v1.5; NFR-INT-03 @ NFR v1.5; IA-09 @ integration-architecture-standard 2.7.0; CF-10, CF-13 @ connector-framework-standard 2.7.0.
4. **Given** the mock in throttled mode (HTTP 429 with a retry time), **When** the hub publishes, **Then** the connector waits at least the given retry time before trying again, and the message is held by the mock exactly once, or the caller gets the shared "throttled" error. **Source**: SIM-MCK-05, SIM-M365-02, SIM-CON-05 @ SIM v1.5; IA-09 ("Honour `Retry-After`") @ integration-architecture-standard 2.7.0.
5. **Given** the mock down, **When** the hub publishes repeatedly, **Then** each call returns the shared "unavailable" error after the capped retries, the connector's circuit breaker stops it calling the mock for the breaker period after repeated failures, and no caller is told a message was published. **Source**: SIM-MCK-05 (down), SIM-CON-05 @ SIM v1.5; IA-09, IA-10 @ integration-architecture-standard 2.7.0; CF-10 @ connector-framework-standard 2.7.0. **Decided** (Q7): the attempt cap and breaker period are test-only values in F-040 (OI-06).
6. **Given** the mock answering a publish with HTTP 400 or HTTP 403, **When** the hub publishes, **Then** the connector does not retry: the mock records exactly one call, and the caller gets the shared "bad data" (400) or "not allowed" (403) error at once. HTTP 502, 503 and 504 replies and time-outs are retried; no 4xx other than 429 is. **Source**: IA-09 ("Never retry a 4xx other than 429") @ integration-architecture-standard 2.7.0; CF-10 @ connector-framework-standard 2.7.0.
7. **Given** the mock in bad-data mode, **When** the hub receives, **Then** the malformed reply is rejected as bad data and reported, and the connector continues. **Source**: SIM-MCK-05 (bad data) @ SIM v1.5; NFR-AVL-11 @ NFR v1.5.
8. **Given** any fault, **When** the connector is inspected after the run, **Then** it holds no queue and no copy of any message between calls; a message waiting to be retried later is held by the caller (F-012's held-aside mechanism) or by the messaging service, never by the connector. **Source**: CF-04 @ connector-framework-standard 2.7.0; D12 @ FS v1.5; FR-005 @ F-012 spec.

### User Story 3 - Call a workflow (Priority: P3)

A hub service needs to start a named workflow in Azure integration services with a message, and be told plainly whether the workflow accepted it, so that a later feature can hand work to a client workflow without a new connector.

**Source**: CON-22 ("calls a workflow") @ SIM v1.5 §3.2; SIM section 5.17 Messaging row ("accept a workflow call").

**Why this priority**: No hub function needs it yet (O20); it is in the inventory, so it is built and proven, but after messaging. **Source**: A12 @ SIM v1.5; O20 @ FS v1.5.

**Independent Test**: In simulated mode, start a workflow known to the mock and one it does not know; read the mock's request log.

**Acceptance Scenarios**:

1. **Given** a workflow name the messaging mock knows, **When** the hub starts it with a message through the connector, **Then** the mock accepts the call once and the connector returns an acceptance with the mock's run reference. **Source**: SIM section 5.17 Messaging row. **Decided** (Q5): accept and run reference only; no run-status read. Runs only with the test-only class setting while OI-04 is open.
2. **Given** a workflow name the mock does not know, **When** the hub starts it, **Then** the connector returns the shared "not found" error and nothing is started. **Source**: SIM-CON-04 (shared errors) @ SIM v1.5.
3. **Given** the same workflow call sent twice with the same message identifier, **When** the mock receives the second, **Then** it is recorded as a duplicate and no second run is started. **Source**: NFR-INT-03 @ NFR v1.5; SIM-MCK-05 (duplicate). **Proposal**: no source states duplicate handling for a workflow call.
4. **Given** a workflow call, **When** its fields are inspected at the mock, **Then** they pass the same data class filter as a published message (Story 6). **Source**: NFR-INT-08 @ NFR v1.5; SIM-MCK-10.

### User Story 4 - Develop against a messaging mock seeded from the synthetic data pack (Priority: P1)

A hub developer, with no tenant and no internet, needs a messaging mock that behaves like Azure integration services for the operations the connector uses, holds messages built from the synthetic data pack with each item's scope, sensitivity and who may see it, and offers the five fault modes, so that the connector and any later feature can be built and tested in simulated mode.

**Source**: SIM section 5.17 Messaging row; SIM-MCK-01 to SIM-MCK-18 @ SIM v1.5; SYN-SEED-01 to SYN-SEED-05, section 8.3 CON-22 row @ SYN v1.3; NFR-INT-09 @ NFR v1.5; CF-17 @ connector-framework-standard 2.7.0.

**Why this priority**: The connector cannot be built or proven before its mock exists (CF-17). **Observed**: there is no messaging mock in `mocks/` today, and `data/synthetic/seeds/sys-020.json` (pack 2.5.0) holds only the 2 fault fixtures.

**Independent Test**: Start all mocks with one command and no network; read the messaging mock's seed version, messages and access fields; count them; reset and compare with the seed.

**Acceptance Scenarios**:

1. **Given** a machine with no tenant and no internet access, **When** all mocks are started with one command, **Then** the messaging mock is ready within five minutes, holding its seeded messages. **Source**: SIM-MCK-14, IT-101 @ SIM v1.5; CF-18.
2. **Given** the messaging mock, **When** it is called for the operations it copies, **Then** it uses the same addresses, field names, paging and error format as the documented interface of the real service, so the connector needs no change between simulated and sandbox mode. **Source**: SIM-M365-01 @ SIM v1.5; CF-19. **Assumption** (A-03): the extra rules for Microsoft mocks (SIM §5.18) apply to the mocks of SIM §5.17.
3. **Given** the messaging seed, **When** it is inspected, **Then** it was built by script from the synthetic data pack, records the pack version it was built from, is marked as simulated data, and every item carries its scope, sensitivity, responsible person and who may see it, taken from the pack record the message is about. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04 @ SYN v1.3.
4. **Given** a messaging seed built from a different pack version, **When** the messaging mock starts, **Then** it refuses the seed. **Source**: SYN-SEED-04 @ SYN v1.3.
5. **Given** the seed and the pack, **When** they are compared, **Then** every message is about a record that exists in the pack, uses the pack's cast, organisations and timeline, and the seed holds no item that is not in the pack except the 2 fault fixtures. **Source**: SYN-SEED-05, SYN-EXT-01, SYN-EXT-02 @ SYN v1.3.
6. **Given** seed dates held as offsets from T, **When** the mocks start, **Then** the messages' dates are re-based to the simulation's current time. **Source**: SYN-SEED-03, SYN-TIM-01 @ SYN v1.3.
7. **Given** the seed, **When** it is counted, **Then** it holds exactly 18 messages, plus exactly one duplicate and one malformed fault fixture that are left out of that count; every message is about a record outside every ring-fenced scope, at General or Sensitive; there is at least one message of each of the six event kinds (FR-008), "commitment overdue" included, and so at least one about a commitment, one about a position and one about a risk; a test compares these counts and fails if any differs. **Source**: SYN section 8.3 CON-22 row ("one malformed and one duplicate"), section 9.6 (fault fixtures left out of the volume counts), SYN-CHK-19 (fixtures) @ SYN v1.3. **Decided** (Q2): event kinds. **Decided** (plan feedback 1, OI-05 (c)): the record rule, and the count restated to what the added records give (FR-025).
8. **Given** every seed item, **When** its fields are read, **Then** none holds restricted, opinion or prohibited content, and none is about a record inside a ring-fenced scope or above Sensitive; no message leaves the mock while SYS-020 has no approved class in the catalogue (FR-007). **Source**: SYN-EXT-03, SYN-EXT-04, SYN-CHK-17 @ SYN v1.3; prohibited class @ data-classification-privacy-standard 2.4.0; `REG-009`. **Decided** (OI-05 (c)).
9. **Given** a seed message, **When** its real-interface form and its mock-seed form are compared, **Then** their content and expected result are the same, so a person can load the same pack into the sandbox. **Source**: SYN-CHK-16 @ SYN v1.3; SIM-DAT-10 @ SIM v1.5.
10. **Given** the messaging mock after publishes, receives and held-aside messages in a run, **When** it is reset, **Then** it returns to its seed state. **Source**: SIM-MCK-06, SIM-MCK-15 @ SIM v1.5.
11. **Given** each of the five fault modes (down; slow, with a 10-second delay; throttled, HTTP 429 with a retry time; bad data; duplicate), **When** the scenario engine switches it on, **Then** the mock behaves that way until it is switched off. **Source**: SIM-MCK-05, SIM-M365-02 @ SIM v1.5; CF-14.
12. **Given** a token issued by a real identity service, a user's token from the mock identity service, or a call with no token, **When** it is presented to the messaging mock, **Then** the mock refuses it; only the hub's service identity token from the mock identity service is accepted. **Source**: SIM-MCK-04, SIM-M365-04, SIM-MCK-18, IT-102 @ SIM v1.5; CF-20. **Decided** (Q4): only the service identity is accepted.
13. **Given** a call that carries a request identifier, **When** the mock's request log is read, **Then** the same identifier is there, with every field the mock received. **Source**: SIM-MCK-10, SIM-MCK-12, IT-47 @ SIM v1.5.
14. **Given** the messaging mock during a run, **When** its status view is opened, **Then** it shows what the mock has received: message identifiers, event kinds, queue or topic, and held-aside reasons, and it carries the "SIMULATED DATA" marker. **Source**: SIM-MCK-07, SIM-PRN-08 @ SIM v1.5.
15. **Given** the messaging mock, **When** its description is read, **Then** it states its own version, the version of the real interface it copies, the rules it applies (held aside when malformed or after the maximum delivery count, with that count's default; duplicate detection by message identifier; service identity only), and everything the real service does that it leaves out. **Source**: SIM-MCK-17, SIM-M365-05 @ SIM v1.5.
16. **Given** the build's deployment inventory for a client environment, **When** it is checked, **Then** the messaging mock is not in it, and mock code and connector code sit in separate folders. **Source**: SIM-MCK-18, SIM-CON-10 @ SIM v1.5; NFR-INT-10 @ NFR v1.5.
17. **Given** the pack generator extended by this feature, **When** the seeds are inspected after the change, **Then** the new pack version is the next free minor version when the feature merges (**Decided**, plan feedback 1, DEC-F040-01; 2.11.0 belongs to F-051), the plan states the base version it started from, every seed in `data/synthetic/seeds/` (25 files in this checkout, **Observed**) records the new version and was re-derived by script in the same change, and every existing mock's start-up test passes against its re-derived seed. **Source**: SYN-SEED-01, SYN-SEED-04, SYN-CHK-15 @ SYN v1.3; SIM-MCK-14 @ SIM v1.5.

### User Story 5 - Know the expected result of every messaging connector test (Priority: P2)

A test author and a reviewer need the answer key to say, for every item seeded into the messaging mock, that it is seeded there and what each connector test that uses it should observe, so that tests compare against ground truth and not against what the code happens to return.

**Source**: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3.

**Why this priority**: Without expected results, a test that receives a message twice can still pass. It follows Story 4 because it describes the seeded items. **Observed**: no file in `data/synthetic/answer-key/` names SYS-020 today.

**Independent Test**: For every messaging seed item, look up its answer-key entry and compare it with what each named connector test observed.

**Acceptance Scenarios**:

1. **Given** any messaging seed item, **When** its answer-key entry is read, **Then** it names the messaging mock (SYS-020) as the backend it is seeded into, the queue or topic it is on, and every connector test that uses it with that test's expected result (for an ordinary message: received once). **Source**: SYN-KEY-06 @ SYN v1.3; IT-118 @ SIM v1.5.
2. **Given** the duplicate fault fixture, **When** its answer-key entry is read, **Then** it says the message is given to the caller once and, in simulated mode, the second copy is reported as a duplicate; in a sandbox with duplicate detection on, the service keeps one copy, so the message is received once and no second copy exists to report. **Source**: SYN-KEY-06, section 9.6 @ SYN v1.3; IT-118.
3. **Given** the malformed fault fixture, **When** its answer-key entry is read, **Then** it says that with the test-only class setting the message is rejected as bad data, held aside with the reason "malformed", and the connector continues with the next message; and that with no approved class it is reported, given back and not moved (Story 2 scenario 1). **Source**: SYN-KEY-06, section 9.6 @ SYN v1.3; IT-118.
4. **Given** the answer key, **When** the hub and the messaging mock are inspected, **Then** the answer key is loaded into neither; only tests and reviewers use it. **Source**: SYN-KEY-04 @ SYN v1.3.

### User Story 6 - Send only what the target may receive, in Australia, never live (Priority: P1)

The hub must pass data to Azure integration services only where that system is approved to receive it, only to a target in Australia, and never in live mode in this build, so that a generic connector built ahead of any requirement cannot become a route for data to leave its rules.

**Source**: NFR-INT-08, NFR-INT-13, NFR-INT-05, NFR-INT-02, NFR-ARC-02 @ NFR v1.5; SIM-MCK-08, SIM-MCK-10, SIM-MCK-11, IT-41, IT-42, IT-48, IT-49 @ SIM v1.5; SYS-020 (`status: not_approved`, `release: none`, `data_classes: []`) @ integration-catalogue.yaml 2.7.0.

**Why this priority**: SYS-020 is `not_approved` and has no approved data class; the controls must hold before anything is sent. **Source**: integration-catalogue.yaml 2.7.0.

**Independent Test**: Run the data class filter test with the catalogue as it stands and with a test setting that approves one class; set the mode to live and to sandbox with no recorded region; read the outcomes.

**Acceptance Scenarios**:

1. **Given** SYS-020 with no approved data class (the catalogue as it stands, **Observed**), **When** the hub publishes a message or starts a workflow, **Then** the connector sends nothing, returns the shared "not allowed" error naming the missing approval, and the mock records no call. **Source**: NFR-INT-08, NFR-INT-13 @ NFR v1.5; CF-09 @ connector-framework-standard 2.7.0; SYS-020 `data_classes: []`.
2. **Given** a test-only setting that approves a set of classes for SYS-020 (standing in for the answer to OI-04, and changing no catalogue entry), **When** the hub publishes a message holding a field of an approved class and fields of other classes, **Then** only the approved field reaches the mock; each other field is dropped and the drop is logged without its value; a `prohibited` field is never sent. **Source**: NFR-INT-08 @ NFR v1.5; SIM-CON-08, SIM-MCK-10, IT-48 @ SIM v1.5; CF-09. Which classes are approved is parked (Q1, OI-04); the test runs with a test-only setting that approves one class and changes no catalogue entry.
3. **Given** a simulation environment, **When** the connector's mode is set to live, **Then** the setting is refused and the connector stays in its current mode. **Source**: SIM-MCK-08, IT-42 @ SIM v1.5; NFR-INT-05 @ NFR v1.5.
4. **Given** the connector in simulated mode, **When** one setting changes it to sandbox, **Then** the same package runs with no code change; the sandbox target is the UST Azure subscription and the sandbox run is made by a person. **Source**: SIM-PRN-04, SIM-PRN-10, IT-41 @ SIM v1.5; SYS-020 `sandbox: "UST Azure subscription"`; AGENTS.md.
5. **Given** a target whose processing location is recorded outside Australia, or not recorded (the placeholder `<Australian region>`), **When** a person tries to enable the connector against it, **Then** it cannot be enabled. The messaging mock's location is recorded, so simulated mode can be enabled. **Source**: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12; decision 6 @ BASELINE-MANIFEST (records no sandbox region). **Decided** (Q8): a placeholder counts as not recorded.
6. **Given** the contract tests, **When** they are run in simulated mode (and, by a person, in sandbox mode), **Then** they are the same tests and give the same results; a behaviour only the mock has is a defect in the mock. **Source**: SIM-MCK-09, IT-40 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; CF-13, CF-22.
7. **Given** the connector's written specification, **When** a reviewer reads it at G3, **Then** it states each item FR-013 lists: operations, the service permission and its reason, the data classes it may send, its time limit per attempt, its retry cap and circuit-breaker period (test-only values until OI-06 is answered), its limits including the largest message, the handling of each backend error, its modes, and what the simulation cannot prove (delivery guarantees, ordering, limits, processing location), and it says a simulated run is never evidence of the real service. A missing item is a G3 finding. **Source**: SIM-CON-02, SIM section 13 @ SIM v1.5; NFR-INT-11 @ NFR v1.5; CF-16, CF-21.
8. **Given** the one contract file for the part of the interface the connector uses, **When** a field the connector sends is renamed in that file only, **Then** both the connector's contract test and the mock's start-up check against the file fail, because both read the same file. **Source**: SIM-CON-03, SIM-MCK-01 @ SIM v1.5.
9. **Given** the connector's field mapping, **When** its test runs, **Then** every hub message field maps to one service field and back with no loss, and a field with no mapping fails the test. **Source**: SIM-CON-07 @ SIM v1.5; CF-03.
10. **Given** a target address that does not use TLS 1.2 or higher, **When** the connector is configured with it, **Then** the connector refuses to call it. **Source**: NFR-SEC-D01 @ NFR v1.5.
11. **Given** the connector's own request limiter set to a test-only limit, **When** calls are made faster than that limit, **Then** the connector holds the extra calls back itself and the mock never receives more than the limit. **Source**: NFR-PERF-10 @ NFR v1.5; CF-07. **Decided** (Q7).
12. **Given** a build environment with no tenant and no external system, **When** this feature's simulated test suite runs, **Then** it passes. **Source**: NFR-INT-09 @ NFR v1.5.

### Edge Cases

- A message whose fields are all of classes SYS-020 may not receive: nothing is sent; the caller gets "not allowed" (Story 6 scenario 1), never an empty message. **Proposal**.
- A message about a record that is not in the pack, or about a record inside a ring-fenced scope or above Sensitive, offered to the seed builder: the seed build fails and names the item; it is never seeded. **Source**: SYN-SEED-05, SYN-EXT-03. **Decided** (OI-05 (c)).
- A message whose event kind is about a person (for example "review overdue" or "relationship owner changed"): the seed build fails and names the item, and the connector refuses to send it with the shared "bad data" error. **Decided** (Q2) for the allowed event kinds; **Proposal** for the error used.
- A receive while the mock is in duplicate mode returns the same message twice: the caller is given it once (Story 1 scenario 4).
- A message given back by the caller, then received again before the maximum delivery count: it is delivered again; only at the count is it held aside (Story 2 scenario 2).
- The order in which messages are received: the connector promises no order. **Proposal**; what order the real service gives is listed in the connector specification as something the simulation cannot prove (FR-013).
- A held-aside message: it stays held, readable in the held-aside list, until a person or a later feature acts on it; the connector neither deletes it nor resends it on its own. **Proposal**.
- A message larger than the real service accepts: the connector refuses it as bad data before sending; the size limit is the one the real service documents and is stated in the connector specification. **Proposal**; no baseline number exists.
- A seed built from another pack version: the mock refuses to start with it (Story 4 scenario 4).
- A user token or a retail-side probe token presented to the mock: refused (Story 4 scenario 12).

## Requirements

### Functional Requirements

**Azure integration services connector (CON-22)**

- **FR-001**: **Decided** (Q5) — The connector MUST offer six operations, counting receive from a queue and from a subscription as one: publish a message to a queue; publish a message to a topic; receive messages (from a queue or from a topic subscription); settle a received message as done, or give it back; list held-aside messages with the reason each was held; and start a named workflow with a message, returning an acceptance and a run reference. It MUST offer no other operation to the hub. (src: CON-22 @ SIM v1.5 §3.2; SIM section 5.17 Messaging row; A12 @ SIM v1.5; O20 @ FS v1.5)
- **FR-002**: **Source** — The connector MUST act as the hub's service identity for every call, with the least permission that does the job, and that permission and its reason MUST be recorded in the connector's specification. It MUST NOT act as a user or receive a user's token. (src: CON-22 "Acts as: The service", §3.2 service-identity table, SIM-CON-06 @ SIM v1.5; NFR-SEC-A11 @ NFR v1.5; D19 @ FS v1.5)
- **FR-003**: **Source** — A published message MUST be given to the receiving caller exactly once: a second copy of the same message identifier, from a repeated publish or a duplicate delivery, MUST be reported as a duplicate and not given as a new message; a message settled as done MUST NOT be returned again. (src: IT-118, SIM-MCK-05 @ SIM v1.5; NFR-INT-03 @ NFR v1.5)
- **FR-004**: **Source** — A failing message MUST be held aside, not lost: a malformed message MUST be rejected as bad data, held aside with the reason "malformed" and reported, and the connector MUST continue with the next message; a message given back until the maximum delivery count MUST be held aside with the reason "too many deliveries". While SYS-020 has no approved data class, the connector MUST NOT move a malformed message: it MUST report it, give it back and continue, so the messaging service holds it aside after the maximum delivery count (FR-007; **Decided**, plan feedback 1, B3). **Decided** (Q5): the maximum delivery count is a setting whose default is the real service's documented default, recorded in the mock's description. (src: IT-118 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; SYN section 8.3 CON-22 row @ SYN v1.3)
- **FR-005**: **Source** — The connector MUST set a time limit on each call, shorter than the mock's 10-second slow mode or set so in the slow-mode test. It MUST retry only errors that can succeed later (time-outs, HTTP 429, 502, 503 and 504), MUST NOT retry any other 4xx reply, MUST back off with growing waits and random jitter, MUST wait at least the retry time a throttled (HTTP 429) reply gives, and MUST cap the number of attempts. It MUST have a circuit breaker that stops it calling the service for a set period when the service keeps failing. It MUST never tell a caller a message was published, settled or a workflow started when it was not: when retries run out, the caller gets the shared "throttled", "timed out" or "unavailable" error, and "timed out" means "outcome unknown": the caller may publish again with the same message identifier and duplicate detection (FR-003) makes sure the service holds the message once. The connector MUST hold no queue and no copy of a message between calls; an item to be retried later is held by the caller (F-012) or by the messaging service. **Decided** (Q7): the catalogue gives no time-out, retry cap or breaker period for SYS-020 (CF-10 says they come from it); F-040 uses test-only values that the plan states and labels **Proposal**; the values for SYS-020 are open item OI-06 (tech lead, due G3). (src: SIM-CON-05, SIM-MCK-05, SIM-M365-02 @ SIM v1.5; NFR-INT-03, NFR-AVL-11 @ NFR v1.5; D12 @ FS v1.5; IA-09, IA-10 @ integration-architecture-standard 2.7.0; CF-04, CF-10 @ connector-framework-standard 2.7.0)
- **FR-006**: **Source** — The connector MUST offer the shared interface of every connector: a health check, a list of its operations and the shared list of errors (not signed in, not allowed, not found, conflict, throttled, unavailable, timed out, bad data, duplicate). It MUST use the connector framework delivered by F-002 and MUST NOT add a second one. (src: SIM-CON-04 @ SIM v1.5; CF-01, CF-08 @ connector-framework-standard 2.7.0)
- **FR-007**: **Source** — The connector MUST send a field to SYS-020 only if the integration catalogue records SYS-020 as approved to receive that field's data class, MUST drop and log (without its value) any other field, and MUST never send a `prohibited` field. While the catalogue records no approved class for SYS-020 (`data_classes: []`, **Observed**), the connector MUST send nothing and MUST refuse every publish and workflow call with the shared "not allowed" error naming the missing approval. Every test that needs an approved class MUST run with a test-only setting that changes no catalogue entry. **Decided** (OI-04, 8 December 2026): the approved class is `general` only; nothing is sent until a person records it in the catalogue, and the connector fails closed until then. (src: NFR-INT-08, NFR-INT-13 @ NFR v1.5; SIM-MCK-10, IT-48 @ SIM v1.5; CF-09 @ connector-framework-standard 2.7.0; handling table @ data-classification-privacy-standard 2.4.0; SYS-020 @ integration-catalogue.yaml 2.7.0)
- **FR-008**: **Decided** (Q2) — A message MUST carry only: a message identifier, an event kind, the hub identifier of the record the event is about, the event time, and that record's scope and sensitivity level. It MUST carry no free text, no title, no person's name and no opinion. Event kinds MUST be about records that are not about a person (a commitment, a position or a risk), taken from FS section 6.17: FS-NOT-01 (commitment due soon or overdue), FS-NOT-02 (position submitted for approval), FS-NOT-03 (position approved or returned) and FS-NOT-04 (risk escalated). They MUST include "commitment overdue". FS-NOT-05 (review overdue) and FS-NOT-07 (relationship owner changed) MUST NOT be used; FS-NOT-06 (new capture items waiting) is not used either (A-06). (src: SYN section 8.3 CON-22 row ("Messages for hub events, such as a commitment becoming overdue") @ SYN v1.3; FS section 6.17 @ FS v1.5; NFR-INT-13 @ NFR v1.5)
- **FR-009**: **Decided** (OI-05, option (c), 8 December 2026) — A message MUST be about a record only if that record is outside every ring-fenced scope. With the placeholder scopes (A-02) that is a hub-wide record. The messaging seed MUST hold only messages about such records at General or Sensitive, and the seed build MUST fail on any other. The messaging mock MUST refuse a seed that holds any other, and the connector MUST refuse to publish or start a workflow with a message whose scope is not hub-wide or whose sensitivity is above Sensitive, before any call. (src: SYN-EXT-03 @ SYN v1.3; `restricted` class @ data-classification-privacy-standard 2.4.0; NFR-RF-01 @ NFR v1.5; SIM section 5.6 (retail-side probe), section 8 row 11 @ SIM v1.5)
- **FR-010**: **Source** — The connector MUST run in simulated, sandbox or live mode, chosen by one setting per environment, with the same package in every mode. Simulation environments MUST refuse the live setting. This feature sets no connector to live; live use of SYS-020 needs the approvals of NFR-INT-02 and a named person's certification (NFR-INT-12), both outside this feature. (src: SIM-MCK-08, SIM-PRN-04, SIM-PRN-10, IT-41, IT-42 @ SIM v1.5; NFR-INT-02, NFR-INT-05, NFR-INT-12 @ NFR v1.5; SYS-020 `status: not_approved` @ integration-catalogue.yaml 2.7.0; AGENTS.md "Never")
- **FR-011**: **Source** — The connector's target processing location MUST be recorded, and the connector MUST NOT be enabled against a target recorded outside Australia. **Decided** (Q8): a placeholder location (such as `<Australian region>`) counts as not recorded, and a target with no recorded location MUST NOT be enabled; the messaging mock's location is recorded. Manifest decision 6 (pilot in a UST internal Azure environment, in an Australian region) does not record the sandbox target's region, so it does not lift this rule. (src: SIM-MCK-11, IT-49 @ SIM v1.5; NFR-INT-08, NFR-ARC-02 @ NFR v1.5; CF-12 @ connector-framework-standard 2.7.0; decision 6 @ BASELINE-MANIFEST)
- **FR-012**: **Source** — One request identifier MUST be carried from the caller through the connector to the messaging mock and MUST appear in the mock's request log. (src: SIM-MCK-12, IT-47 @ SIM v1.5)
- **FR-013**: **Source** — The connector MUST have a written specification stating its operations, the permission it uses and why (FR-002), the data classes it may send, its time limit per attempt, its retry cap and circuit-breaker period (test-only values until OI-06 is answered), its limits (including the largest message it accepts), how each backend error is handled, its modes, and what the simulation cannot prove about it, including the real service's delivery guarantees, ordering, limits and processing location. (src: SIM-CON-02, SIM section 13 @ SIM v1.5; CF-16 @ connector-framework-standard 2.7.0)
- **FR-014**: **Source** — The connector MUST have a contract file for the part of the service's interface it uses, and the messaging mock MUST read the same file. (src: SIM-CON-03, SIM-MCK-01 @ SIM v1.5)
- **FR-015**: **Source** — The mapping between the service's fields and the hub's message fields MUST sit in one place for this connector and MUST be tested. (src: SIM-CON-07 @ SIM v1.5; CF-03 @ connector-framework-standard 2.7.0)
- **FR-016**: **Source** — The connector MUST have contract tests run in simulated mode (and in sandbox mode, run by a person), giving the same results in both; a test for each of the five fault types (down; slow, 10-second delay; throttled, HTTP 429; bad data; duplicate); a test that a 400 or 403 reply is not retried; a data class filter test; and a request identifier test. (src: SIM-CON-08, SIM-MCK-05, SIM-MCK-09, IT-40, IT-47, IT-48 @ SIM v1.5; NFR-INT-05 @ NFR v1.5; IA-09 @ integration-architecture-standard 2.7.0; CF-13, CF-14 @ connector-framework-standard 2.7.0)
- **FR-017**: **Source** — The connector MUST reach no operational technology, energy-market or customer system; its only targets are the messaging entities and workflows named in its settings for the hub. (src: `REG-010` @ domain-overlay-applicability.md 2.4.0; NFR section 5.5 @ NFR v1.5; AGENTS.md "Never")

**Messaging mock**

- **FR-018**: **Source** — A messaging mock MUST stand in for Azure integration services with no tenant and no internet. It MUST publish and receive messages on a queue and a topic (with a subscription), hold failed messages aside with their reason, and accept a workflow call; keep state during a run; start from its seed and return to it on reset; keep a request log that tests can read; record every field it receives; and show what it has received on a status view that carries the "SIMULATED DATA" marker. It MUST use F-002's mock framework, status view and seed loader, not a second one. It MUST behave as the real service does under every fault mode and MUST NOT drop a message it has accepted (for example in slow mode). (src: SIM section 5.17 Messaging row, SIM-PRN-08, SIM-MCK-06, SIM-MCK-07, SIM-MCK-09, SIM-MCK-10, SIM-MCK-13, SIM-MCK-15 @ SIM v1.5; NFR-INT-09 @ NFR v1.5)
- **FR-019**: **Source** — The messaging mock MUST offer the five fault modes, switched by the scenario engine: down; slow (10-second delay); throttled (HTTP 429, with a retry time on each throttled reply); bad data (malformed reply); duplicate (same item twice). (src: SIM-MCK-05, SIM-M365-02 @ SIM v1.5; CF-14 @ connector-framework-standard 2.7.0)
- **FR-020**: **Source** — For the operations it copies, the messaging mock MUST use the same addresses, field names, paging and error format as the documented interface of the real service. It MUST state its version and the version of the real interface it copies, list the rules it applies (FR-003, FR-004, FR-021) and list everything the real service does that it leaves out. **Assumption** (A-03): SIM §5.18 applies to the §5.17 mocks. (src: SIM-M365-01, SIM-M365-05, SIM-MCK-17 @ SIM v1.5; CF-19 @ connector-framework-standard 2.7.0)
- **FR-021**: **Source** — The messaging mock MUST require a token, accept only tokens issued by the mock identity service, refuse a real token, and never accept or issue a credential that works on a real system. **Decided** (Q4): it accepts only the hub's service identity and refuses any user's token, including the retail-side probe users. (src: SIM-MCK-04, SIM-MCK-16, SIM-MCK-18, SIM-M365-04, IT-102 @ SIM v1.5; NFR-INT-10 @ NFR v1.5; CF-20 @ connector-framework-standard 2.7.0)
- **FR-022**: **Source** — The messaging mock MUST start, with every other mock, from one command, with no tenant and no internet, and be ready within five minutes. It MUST never be deployed to a client environment and MUST never hold real data; mock code and connector code MUST live in separate folders. (src: SIM-MCK-14, SIM-MCK-18, SIM-CON-10, IT-101 @ SIM v1.5; NFR-INT-09, NFR-INT-10 @ NFR v1.5; CF-17, CF-18)

**Messaging seed and answer key**

- **FR-023**: **Source** — The messaging seed MUST be built by script from the synthetic data pack, never by hand, from pack items and their events, using the pack's cast, organisations and timeline. Where the pack lacks what the seed needs, the pack generator MUST be extended; seed items MUST NOT be written by hand. The pack holds no commitment or position outside every ring-fenced scope, so the generator MUST add hub-wide synthetic records that give at least one commitment, position and risk event of every event kind of FR-008 ("commitment overdue" included), with their submit, decide and escalation events; the SYN section 9 volumes of the existing records MUST NOT change (**Decided**, plan feedback 1). (src: SYN-SEED-01, SYN-EXT-01, SYN-EXT-02, section 8.3 CON-22 row ("Built from pack events"), section 13.2 step 8 @ SYN v1.3; features.yml F-040 entry)
- **FR-024**: **Source** — Every messaging seed item MUST carry the scope, sensitivity, responsible person and who may see it of the pack record it is about. Dates MUST be held as offsets from T and re-based when the mocks start. The seed MUST record the pack version it was built from, and the messaging mock MUST refuse a seed built from a different pack version. The seed MUST contain no item that is not in the pack, except its 2 fault fixtures. Because extending the generator gives a new pack version, every seed in `data/synthetic/seeds/` MUST be re-derived by script from it in the same change and every existing mock's start-up test MUST pass against its re-derived seed. **Decided** (DEC-F040-01, 8 December 2026): the new version is the next free minor version when the feature merges, and a person writes the new seed review records then. (src: SYN-SEED-02 to SYN-SEED-05, SYN-TIM-01, SYN-CHK-15 @ SYN v1.3; SIM-MCK-14, SIM-MCK-16 @ SIM v1.5)
- **FR-025**: **Decided** (plan feedback 1, replacing the count of Q6) — The messaging seed MUST hold exactly 18 messages: 6 "commitment due soon", 6 "commitment overdue", 2 "position submitted for approval", 1 "position approved", 1 "position returned" and 2 "risk escalated", plus exactly 2 fault fixtures (one duplicate, one malformed) left out of that count. A test MUST compare the produced counts with these and fail if any differs. SYN section 8.3 gives a pilot volume of 100, which it marks **[Proposed]**; 18 is what the hub-wide records of FR-023 give, because under FR-009 the pack's existing records may not be used (SYN-CHK-08 covers section 9 volumes only). (src: SYN section 8.3 CON-22 row ("Pilot volume 100" [Proposed]; "one malformed and one duplicate (fault fixtures)"), section 9.6, SYN-CHK-19 @ SYN v1.3)
- **FR-026**: **Source** — No messaging seed item MUST hold restricted, opinion or prohibited content, and all safety rules of SYN section 3 MUST apply. (src: SYN-EXT-03, SYN-EXT-04, SYN-CHK-17, SYN-SAF-09 @ SYN v1.3; `REG-009`)
- **FR-027**: **Source** — Each messaging seed item MUST have a real-interface form and a mock-seed form with the same content and expected result, so the same pack seeds the mock and, when a person loads it, the sandbox. The seed MUST be marked as simulated data. (src: SYN-CHK-16 @ SYN v1.3; SIM-DAT-10, SIM-PRN-08 @ SIM v1.5)
- **FR-028**: **Source** — For each messaging seed item, the answer key MUST record that it is seeded into the messaging mock (SYS-020), the queue or topic it is on, and the expected result of each connector test that uses it: for an ordinary message, received once; for the duplicate fixture, given once and the second copy reported as a duplicate; for the malformed fixture, rejected as bad data, held aside as "malformed", and the connector continues. The answer key MUST NOT be loaded into the hub or the messaging mock. (src: SYN-KEY-06, SYN-KEY-04 @ SYN v1.3; IT-118 @ SIM v1.5)
- **FR-029**: **Source** — All messaging seed content MUST be synthetic and limited to simulation and mock development; a simulated run MUST NOT be cited as evidence of how the real service behaves. (src: NFR-SEC-D07, NFR-INT-10, NFR-INT-11 @ NFR v1.5; SIM-PRN-01 @ SIM v1.5; CF-21 @ connector-framework-standard 2.7.0)

### Non-Functional Requirements

- **NFR-001**: **Source** — Data MUST be encrypted in transit (TLS 1.2 or higher) between the custom services and the messaging service, and at rest. (src: NFR-SEC-D01 @ NFR v1.5)
- **NFR-002**: **Source** — The connector MUST stay within the service's request limits with 50% headroom at peak, and MUST enforce the limit itself. **Decided** (Q7): SYS-020 has no request limit in the catalogue, so the headroom measure moves to F-036; F-040 builds the limiter and its test with a test-only limit. (src: NFR-PERF-10 @ NFR v1.5; CF-07 @ connector-framework-standard 2.7.0)
- **NFR-003**: **Source** — The hub MUST build and pass this feature's simulated test suite with no tenant and no external system. (src: NFR-INT-09 @ NFR v1.5)
- **NFR-004**: **Source** — The messaging service used in sandbox mode, and any client service later, MUST be in an Australian region. (src: NFR-ARC-02 @ NFR v1.5)

### Key Entities

Names follow the baseline; the glossary holds placeholders only (see Terms used).

- **Message**: one notice of a hub event, with a message identifier, an event kind, the hub identifier of the record it is about, the event time, and that record's scope and sensitivity level; the record is a commitment, a position or a risk (Q2, decided). **Source**: SYN section 8.3.
- **Queue, topic and subscription**: the places a message is published to and received from. **Source**: SIM section 5.17.
- **Held-aside message**: a message the service has set aside because it is malformed or was delivered too many times, with its reason. **Source**: SIM section 5.17; IT-118.
- **Workflow call**: a request to start a named workflow with a message, answered with an acceptance and a run reference. **Source**: SIM section 5.17; CON-22.
- **Messaging seed**: the pack-derived messages for the messaging mock, with the pack version and each item's scope, sensitivity, responsible person and who may see it. **Source**: SYN-SEED-01, SYN-SEED-02, SYN-SEED-04.
- **Answer-key entry for a connector test**: for a seeded item, the backend it is seeded into and the expected result of each connector test that uses it. **Source**: SYN-KEY-06.

## Success Criteria

### Measurable Outcomes

- **SC-001**: With the test-only setting that approves the classes of the message fields (no class recorded yet), 100% of seeded messages published through the connector are received exactly once, and zero settled messages are received again. (src: IT-118)
- **SC-002**: The duplicate fault fixture is given to the caller once in 100% of runs; with the test-only class setting the malformed fault fixture is held aside as "malformed" in 100% of runs, and the next message is still received; with the catalogue as it stands zero malformed messages are sent anywhere and each is reported. (src: IT-118; SYN section 8.3; plan feedback 1, B3)
- **SC-003**: In each of the five fault modes, zero messages are lost, zero callers are told "published" for a message the mock does not hold, the connector holds zero messages between calls, and when throttled it waits at least the given retry time. After a "timed out" (outcome unknown) and a second publish with the same message identifier, the mock holds the message exactly once in 100% of runs. 100% of HTTP 400 and 403 replies are not retried (the mock records one call). (src: SIM-CON-05; NFR-INT-03; IA-09)
- **SC-004**: With the catalogue as it stands (no approved class), 100% of publishes and workflow calls are refused with "not allowed" and the mock records zero calls; with a test-only setting that approves one class, zero fields of any other class reach the mock. (src: NFR-INT-08; IT-48)
- **SC-005**: In a simulation environment, 100% of attempts to set the connector to live are refused, and 100% of attempts to enable it against a target with no recorded Australian location are refused. (src: IT-42; IT-49)
- **SC-006**: The messaging seed holds exactly 18 messages plus exactly 2 fault fixtures; 100% of items carry scope, sensitivity, responsible person and who may see it; 100% name the pack version; 100% are about a record outside every ring-fenced scope at General or Sensitive; each of the six event kinds appears at least once. (src: SYN-SEED-02, SYN-SEED-04; SYN-CHK-19; Decided Q2, OI-05 (c), plan feedback 1)
- **SC-007**: 100% of messaging seed items have an answer-key entry naming SYS-020 and the expected result of each connector test that uses the item. (src: SYN-KEY-06)
- **SC-008**: All mocks, including the messaging mock, start with one command, with no tenant and no internet, and are ready within five minutes. (src: SIM-MCK-14; IT-101)
- **SC-009**: 100% of calls in the request-identifier test show the same identifier in the messaging mock's request log. (src: SIM-MCK-12; IT-47)
- **SC-010**: 100% of calls with a real token, a user's token or no token are refused by the messaging mock. (src: SIM-M365-04; IT-102; Decided Q4)
- **SC-011**: After the change, 100% of seeds in `data/synthetic/seeds/` record the new pack version and every mock starts from its seed. (src: SYN-SEED-04; SYN-CHK-15)
- **SC-012**: 100% of openings of the messaging mock's status view show the "SIMULATED DATA" marker. (src: SIM-PRN-08)

## Assumptions

- **A-01 — Earlier features are reused**: the connector framework, mock framework, mock tokens, status view and seed loader come from F-002; the pack generator and answer key from F-003 and F-048; the fault switching from the scenario engine (F-043); the held-aside mechanism for a job's failed item from F-012. This feature adds the CON-22 connector, the messaging mock, its seed and its answer-key entries, and extends the pack generator where needed. **Assumption** — no source decides how F-040 reuses them.
- **A-02 — Placeholder scopes**: until Evoenergy compliance supplies the ring-fencing rules (FS O3), the seed uses the placeholder scopes of SIM §5.6 and §6.2. **Assumption** — SIM §13 says real ring-fencing rules cannot be proved in the simulation.
- **A-03 — Microsoft mock rules**: the extra rules for Microsoft mocks (SIM §5.18) apply to the "Other Microsoft-side mocks" of SIM §5.17, the messaging mock included. **Assumption** — §5.16 says so for its own mocks; §5.17 does not say.
- **A-04 — Sandbox runs**: a person runs the sandbox suite in the UST Azure subscription; the agent builds and tests in simulated mode only. **Source**: AGENTS.md; NFR-INT-11.
- **A-05 — No hub function uses CON-22 yet**: no hub feature publishes, receives or starts a workflow through CON-22 in this feature; the callers are tests and, later, the integration console (F-047). **Source**: O20 @ FS v1.5; A12 @ SIM v1.5.
- **A-06 — FS-NOT-06 is not an event kind**: spec feedback 1 limits event kinds to records that are not about a person (commitment, position, risk) and names FS-NOT-05 and FS-NOT-07 to drop. FS-NOT-06 ("New capture items waiting") is about capture items, which are none of the three and may hold mail or meeting content about people, so it is left out too. **Assumption** — the most restrictive reading, as the feedback directs for anything it does not decide.

## Scope coverage (governed-sdd)

| Baseline requirement ID | Source doc @ version | Status | Requirement and acceptance scenario that covers it | Reason or carrying feature for out-of-scope or partial items |
|---|---|---|---|---|
| CON-22 (connector inventory row) | SIM v1.5 §3.2 | Covered | FR-001, FR-002; Story 1 scenarios 1, 2, 6, 7; Story 3 scenario 1 | |
| SIM §3.6 CON-22 row (IT-118) | SIM v1.5 §3.6 | Covered | Story 1 scenarios 1 to 4; Story 2 scenarios 1, 2 | |
| SIM §5.17 Messaging row | SIM v1.5 §5.17 | Covered | FR-018; Story 1 scenario 2; Story 2 scenario 2; Story 3 scenario 1; Story 4 | |
| A12 (small generic set) | SIM v1.5 §1.3 | Covered | FR-001 (Q5, decided); Story 1 scenario 7 | |
| SIM-PRN-01, SIM-PRN-04, SIM-PRN-10, SIM-PRN-12, SIM-PRN-13 | SIM v1.5 §2 | Covered | FR-029; Story 6 scenario 4; FR-010; FR-022; Story 4 scenario 16 | |
| SIM-CON-01 | SIM v1.5 §3.4 | Covered | FR-010 (same package in every mode); Story 6 scenario 4 | |
| SIM-CON-02 | SIM v1.5 §3.4 | Covered | FR-013; Story 6 scenario 7 | The specification document itself is written at the plan stage |
| SIM-CON-03 | SIM v1.5 §3.4 | Covered | FR-014; Story 6 scenario 8 | |
| SIM-CON-04 | SIM v1.5 §3.4 | Covered | FR-006; Story 1 scenario 7; Story 3 scenario 2 | |
| SIM-CON-05 | SIM v1.5 §3.4 | Covered | FR-005; Story 2 scenarios 3 to 6, 8 | |
| SIM-CON-06 | SIM v1.5 §3.4 | Covered | FR-002; Story 1 scenario 6 | |
| SIM-CON-07 | SIM v1.5 §3.4 | Covered | FR-015; Story 6 scenario 9 | |
| SIM-CON-08 | SIM v1.5 §3.4 | Covered | FR-016; Story 2 scenarios 1 to 7; Story 6 scenarios 2, 6; Story 4 scenario 13 | |
| SIM-CON-09 | SIM v1.5 §3.4 | Out of scope | — | Certification before live; live is out of scope (brief). Carried by the release that takes SYS-020 live, after NFR-INT-02 approval |
| SIM-CON-10 | SIM v1.5 §3.4 | Covered | FR-022; Story 4 scenario 16 | |
| SIM-MCK-01 | SIM v1.5 §5.1 | Covered | FR-014; Story 6 scenario 8 | |
| SIM-MCK-02 | SIM v1.5 §5.1 | Partial | FR-018 (mock runs in the one mock package of F-002) | Hosting the mock hub in the Azure subscription is F-011's; F-040 adds no hosting |
| SIM-MCK-03 | SIM v1.5 §5.1 | Covered | FR-010 (address and mode are settings); Story 6 scenario 4 | No flow calls CON-22, so no Power Platform custom connector is needed (**Inferred**) |
| SIM-MCK-04 | SIM v1.5 §5.1 | Covered | FR-021; Story 4 scenario 12 | |
| SIM-MCK-05 | SIM v1.5 §5.1 | Covered | FR-019; Story 4 scenario 11; Story 2 scenarios 3 to 5, 7 | |
| SIM-MCK-06, SIM-MCK-07 | SIM v1.5 §5.1 | Covered | FR-018; Story 4 scenarios 10, 14 | |
| SIM-MCK-08 | SIM v1.5 §5.1 | Covered | FR-010; Story 6 scenario 3 | |
| SIM-MCK-09 | SIM v1.5 §5.1 | Partial | FR-016, FR-018; Story 6 scenario 6; Story 2 scenario 3 (no mock-only drop in slow mode) | Simulated half by this feature; sandbox half run by a person (A-04) |
| SIM-MCK-10 | SIM v1.5 §5.1 | Covered | FR-007, FR-018; Story 6 scenarios 1, 2 | |
| SIM-MCK-11 | SIM v1.5 §5.1 | Covered | FR-011; Story 6 scenario 5 | |
| SIM-MCK-12 | SIM v1.5 §5.1 | Covered | FR-012; Story 4 scenario 13 | |
| SIM-MCK-13 | SIM v1.5 §5.1 | Covered | FR-018; Story 4 | For SYS-020 only |
| SIM-MCK-14 | SIM v1.5 §5.1 | Covered | FR-022; Story 4 scenarios 1, 17 | |
| SIM-MCK-15 | SIM v1.5 §5.1 | Covered | FR-018, FR-024; Story 4 scenarios 3, 10 | |
| SIM-MCK-16 | SIM v1.5 §5.1 | Covered | FR-021, FR-024; Story 4 scenario 12 | Q4 (decided): the copy of the rules for a service-identity connector |
| SIM-MCK-17 | SIM v1.5 §5.1 | Covered | FR-020; Story 4 scenario 15 | |
| SIM-MCK-18 | SIM v1.5 §5.1 | Covered | FR-021, FR-022; Story 4 scenarios 12, 16 | |
| SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05 | SIM v1.5 §5.18 | Covered | FR-020, FR-019, FR-021; Story 4 scenarios 2, 11, 12, 15 | A-03 |
| SIM-M365-03 | SIM v1.5 §5.18 | Out of scope | — | Not applicable: the connector creates no change-notification subscription; the mock's description says so (FR-020) |
| SIM-M365-06 | SIM v1.5 §5.18 | Out of scope | — | Correcting a mock after a sandbox difference is a release-candidate process; F-036 runs the sandbox comparison |
| SIM-SBX-01, SIM-SBX-02 | SIM v1.5 §5.15 | Partial | Story 6 scenario 4 | The sandbox (UST Azure subscription) is set up and run by a person; credentials stay in the key vault (A-04) |
| SIM-DAT-10 | SIM v1.5 §6.1 | Covered | FR-027; Story 4 scenario 9 | |
| SIM-ENV-04, SIM-ENV-05 | SIM v1.5 §11.3 | Covered | FR-017, FR-022, FR-029; Story 1 scenario 7; Story 4 scenarios 12, 16 | |
| IT-40 | SIM v1.5 §9.6 | Partial | FR-016; Story 6 scenario 6 | Sandbox run by a person |
| IT-41, IT-42 | SIM v1.5 §9.6 | Covered | FR-010; Story 6 scenarios 3, 4 | |
| IT-47 | SIM v1.5 §9.6 | Covered | FR-012; Story 4 scenario 13; SC-009 | Connector-to-mock part; web-app part is the caller's (no web-app caller in this feature, A-05) |
| IT-48 | SIM v1.5 §9.6 | Covered | FR-007; Story 6 scenarios 1, 2; SC-004 | The approved class (`general`, OI-04) is not yet in the catalogue; the filter is proved with a test-only setting |
| IT-49 | SIM v1.5 §9.6 | Covered | FR-011; Story 6 scenario 5 | |
| IT-101, IT-102 | SIM v1.5 §9.9 | Covered | FR-021, FR-022; Story 4 scenarios 1, 12 | For the messaging mock |
| IT-118 | SIM v1.5 §9.9 | Covered | FR-003, FR-004; Story 1 scenarios 1 to 4; Story 2 scenarios 1, 2; SC-001, SC-002 | Proved with a test-only class setting until the catalogue records the class |
| IT-127 | SIM v1.5 §9.10 | Out of scope | — | The full "nothing leaves on its own" run is F-036; CON-22 sends nothing until the catalogue records a class (FR-007) |
| SYN §8.3 CON-22 row | SYN v1.3 §8.3 | Covered | FR-008, FR-023, FR-025; Story 4 scenario 7 | The [Proposed] pilot volume of 100 is not met: 18 (FR-025, **Decided**, plan feedback 1) |
| SYN-EXT-01, SYN-EXT-02, SYN-EXT-03, SYN-EXT-04 | SYN v1.3 §8.3 | Covered | FR-023, FR-026; Story 4 scenarios 5, 8 | |
| SYN-EXT-05 | SYN v1.3 §8.3 | Out of scope | — | Not applicable: Azure integration services is already a named product, not a generic stand-in |
| SYN-SEED-01 | SYN v1.3 §8.4 | Covered | FR-023; Story 4 scenario 3 | |
| SYN-SEED-02 | SYN v1.3 §8.4 | Covered | FR-024; Story 4 scenario 3; SC-006 | |
| SYN-SEED-03 | SYN v1.3 §8.4 | Covered | FR-024; Story 4 scenario 6 | |
| SYN-SEED-04 | SYN v1.3 §8.4 | Covered | FR-024; Story 4 scenarios 4, 17; SC-011 | |
| SYN-SEED-05 | SYN v1.3 §8.4 | Covered | FR-024; Story 4 scenario 5 | |
| SYN-SEED-06 | SYN v1.3 §8.4 | Out of scope | — | It is the assistant mock's seed (CON-11); carried by F-019 |
| SYN §9.6 fault fixtures | SYN v1.3 §9.6 | Covered | FR-025, FR-028; Story 4 scenario 7; Story 5 scenarios 2, 3 | |
| SYN-TIM-01 | SYN v1.3 §7.1 | Covered | FR-024; Story 4 scenario 6 | |
| SYN-KEY-04 | SYN v1.3 §10.1 | Covered | FR-028; Story 5 scenario 4 | |
| SYN-KEY-06 | SYN v1.3 §10.1 | Covered | FR-028; Story 5 scenarios 1 to 3; SC-007 | |
| SYN-CHK-15, SYN-CHK-16, SYN-CHK-17, SYN-CHK-19 | SYN v1.3 §11.4 | Covered | FR-024, FR-027, FR-026, FR-025; Story 4 scenarios 17, 9, 8, 7 | For the messaging seed |
| SYN-CHK-08 | SYN v1.3 §11.4 | Out of scope | — | Not applicable: it covers section 9 volumes; the messaging seed's volume is the exact count of FR-025 |
| SYN-CHK-18 | SYN v1.3 §11.4 | Covered | FR-025 (SYS-020 gets data beyond its fault fixtures) | |
| NFR-INT-02 | NFR v1.5 | Out of scope | FR-010 records the rule | Live use is out of scope (brief); approval is needed before any live use |
| NFR-INT-03 | NFR v1.5 | Covered | FR-003 to FR-005; Story 2 | |
| NFR-INT-05 | NFR v1.5 | Covered | FR-010, FR-016; Story 6 scenarios 3, 4, 6 | |
| NFR-INT-07 | NFR v1.5 | Covered | FR-001 to FR-016 | The CON-22 part; simulated mode only |
| NFR-INT-08 | NFR v1.5 | Covered | FR-007, FR-011; Story 6 scenarios 1, 2, 5 | |
| NFR-INT-09, NFR-INT-10 | NFR v1.5 | Covered | FR-018, FR-022, NFR-003; Story 4 scenarios 1, 16; Story 6 scenario 12 | |
| NFR-INT-11 | NFR v1.5 | Covered | FR-029; Story 6 scenario 7 | |
| NFR-INT-12 | NFR v1.5 | Out of scope | — | Certification before live (as SIM-CON-09) |
| NFR-INT-13 | NFR v1.5 | Partial | FR-007, FR-008 | The connector part; the full IT-127 run is F-036 |
| NFR-AVL-11 | NFR v1.5 | Covered | FR-004, FR-005; Story 2 scenarios 1, 7 | |
| NFR-PERF-10 | NFR v1.5 | Partial | NFR-002; Story 6 scenario 11 | The headroom measure is F-036 (Q7, decided) |
| NFR-ARC-02 | NFR v1.5 | Covered | FR-011, NFR-004; Story 6 scenario 5 | |
| SIM-PRN-08 | SIM v1.5 §2 | Covered | FR-027, FR-018; Story 4 scenarios 3, 14; SC-012 | The seed and the mock's status view are marked simulated |
| IA-09, IA-10 | integration-architecture-standard 2.7.0 | Covered | FR-005, FR-016; Story 2 scenarios 3 to 6; SC-003 | Values for SYS-020 are OI-06; test-only values in F-040 |
| NFR-SEC-A11 | NFR v1.5 | Covered | FR-002; Story 1 scenario 6 | |
| NFR-SEC-D01 | NFR v1.5 | Covered | NFR-001; Story 6 scenario 10 | Encryption at rest is a property of the service; listed in the connector specification (FR-013) |
| NFR-SEC-D07 | NFR v1.5 | Covered | FR-029; Story 4 scenarios 3, 5 | |
| FS O20 | FS v1.5 §13 | Out of scope | A-05 | No hub function for CON-22 yet; open with UST product owner and Evoenergy |
| FS §6.17 (FS-NOT-01 to FS-NOT-04) | FS v1.5 | Used, not covered | FR-008 (event kinds only); Story 4 scenario 7 | The notifications themselves are other features; F-040 only names event kinds from them. FS-NOT-05 to 07 are not used (Q2 decision; A-06) |
| Manifest decision 1 | BASELINE-MANIFEST | Out of scope | — | Not applicable: F-040 adds no AI output in the hub or the mock (governance flags, AI row) |
| Manifest decision 2 | BASELINE-MANIFEST | Covered | FR-010; Story 6 | Simulated mode; no live |
| Manifest decision 3 | BASELINE-MANIFEST | Used, not covered | A-05; Why this feature exists | The integration console that shows CON-22 working is F-047; F-040 gives it a connector proven in simulated mode |
| Manifest decision 4 (WVR-002) | BASELINE-MANIFEST | Covered | Governance flags (AI) | |
| Manifest decision 5 | BASELINE-MANIFEST | Out of scope | — | Not applicable: a message carries no name (FR-008); the seed's responsible person is taken from the pack's cast (FR-024), whose names are screened by F-048 under this decision; F-040 adds no new name. Checked at F-036 |
| Manifest decision 6 | BASELINE-MANIFEST | Covered | FR-011; Story 6 scenario 5 | Records no sandbox region; the fail-closed rule stands (Q8) |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Hub service identity | The identity every CON-22 call is made as (FR-002). **Source**: SIM §3.2. | Records outside every ring-fenced scope, General and Sensitive (FR-009, OI-05 (c)). Least permission on the hub's own messaging entities and workflows; recorded in the connector specification (OI-02). |
| Hub developer | Builds the connector and later features against the messaging mock. **Source**: CF-17. | Synthetic data only. |
| Seeded hub users, including the retail-side probe users | Their tokens are refused by the messaging mock (Story 4 scenario 12). **Source**: SIM §6.2; Q4 (decided). | None for this mock. |
| Mock-service maintainer | Keeps the messaging mock, its rule list and its "left out" list current. **Source**: SIM-MCK-17, SIM-M365-05. | Synthetic data only. |
| Test author and reviewer | Use the answer key to check each connector test's result. **Source**: SYN-KEY-04, SYN-KEY-06. | Answer key; never loaded into the hub or mock. |
| Person running the sandbox suite | Switches the connector to sandbox mode in the UST Azure subscription, records the region, and runs the same contract tests. **Source**: IT-40, IT-41; AGENTS.md. | Sandbox credentials only; synthetic data only. |
| Compliance owner | Answered OI-04 (`general` only) and OI-05 (option (c)) on 8 December 2026. **Source**: DC-02. | — |

## Data and classification

**Basis**: **DC** (the standard's definitions), **F-005** (scope and sensitivity labels classified `general` by the compliance owner in F-005), or **Decided** (spec feedback 1). SYS-020 is to receive `general` only (OI-04); nothing is sent until the catalogue records it (FR-007). A message may be about a record only outside every ring-fenced scope (FR-009, OI-05 (c)).

| Entity or field (FS name) | Data class | Basis | New or existing | About a person? |
|---|---|---|---|---|
| Message identifier, event kind, event time | general | Decided (Q2) | New | No |
| Hub identifier of the record the event is about | general | Decided (Q2); a record identifier, as F-005 classes record identifiers; the record is a commitment, a position or a risk (FR-008), never a stakeholder or relationship record | New in a message | No |
| Scope and sensitivity level of that record | general | F-005 | Existing values, new in a message | No |
| Workflow name, run reference, held-aside reason | general | Decided (Q5) | New | No |
| Seed access fields: responsible person, who may see it | general-personal; seed metadata for the mock and tests, never sent in a message | DC; SYN-SEED-02 | New in this seed | Yes; seeded users |
| Answer-key entries | class of the item; test only | DC-03; SYN-KEY-04 | New | No |
| Titles, free text, names, opinion | not in a message | Decided (Q2) | — | — |
| (none) | prohibited: never generated or sent | DC; SYN-SAF-09; `REG-009` | — | — |

Each new field is classified and approved before it is added to a contract or mapping (DC-02). (src: DC-01 to DC-03, DC-06 @ data-classification-privacy-standard 2.4.0; SYS-020 @ integration-catalogue.yaml 2.7.0)

## Integration touchpoints

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| SYS-020 Azure integration services | CON-22 | Both: publish and workflow call out; receive, settle and held-aside list in; as the service | Messages for hub events (Q2), workflow calls, held-aside reasons | None recorded today (`data_classes: []`); `general` only once recorded (OI-04) | Catalogue `release: none`, `status: not_approved`; in this build simulated only, sandbox by a person, never live |
| SYS-020 messaging mock | CON-22 | Pack to seed; connector to mock | Messaging seed with access fields; connector calls | As above; synthetic only | Simulated only; never deployed to a client |
| SYS-001 Microsoft Entra ID (mock identity service) | CON-01's mock, through F-002's mock framework | Token issue to the hub's service identity | Mock service token | security (token), never sent to SYS-020 | Simulated only here; F-040 adds no call to CON-01 |

(src: SYS-001, SYS-020 @ integration-catalogue.yaml 2.7.0; CON-01, CON-22 @ SIM v1.5 §3.2)

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-INT-02 | SYS-020 is `not_approved`; no live use without approval (out of scope) |
| NFR-INT-03 | Retry, never lose a message, report failures (Story 2) |
| NFR-INT-05 | Three modes by setting; live refused in simulation |
| NFR-INT-07 | A connector for every backend, proven in simulated mode before the pilot ends |
| NFR-INT-08 | Data class filter and location rule (FR-007, FR-011) |
| NFR-INT-09, NFR-INT-10 | Mock with no tenant; never deployed to a client |
| NFR-INT-11 | A mock run is never evidence of the real service |
| NFR-INT-12 | Certification before live (out of scope) |
| NFR-INT-13 | Pass data only where the system is approved to receive it |
| NFR-AVL-11 | Malformed items rejected and reported; the connector continues |
| NFR-PERF-10 | 50% headroom (Q7, decided; measured at F-036) |
| NFR-ARC-02 | Australian region |
| NFR-SEC-A11 | Service identity with least permission, listed with its reason |
| NFR-SEC-D01, NFR-SEC-D07 | Encryption; synthetic test data |

## Governance flags

Answer each. "Yes" triggers the named assessment before G3.

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | A message names a hub record, its scope and its sensitivity, and goes to another system; the mock's status view shows messages. Ring-fencing and residency assessment (D14) before G3. A message may be about a record only outside every ring-fenced scope (OI-05 (c), FR-009), and nothing is sent until the catalogue records a class (FR-007). |
| Scores, ranks, profiles or records opinion about a person | No | A message holds no name, no free text and no opinion, and is never about a person's record (FR-008). |
| Uses any backend in the integration catalogue (Microsoft 365 included) | Yes | SYS-020 / CON-22. A connector specification (D11) and a mock specification (D15); the mock is built before the connector (CF-17). The catalogue note for SYS-020 asks for an ADR (OI-01). |
| Needs live use of a system the catalogue marks `not_approved` | No | SYS-020 is `not_approved`; live use is out of scope. NFR-INT-02 approval is needed before any live use. |
| The web app would call a service directly, not through the backend-for-frontend | No | CON-22 is called by hub services only (`pattern: connector`). |
| Sends anything to a person or system outside the organisation | No | Azure integration services sits in the client's own Azure subscription; no outside party receives anything. Until the catalogue records a class, nothing is sent at all (FR-007). A named workflow may send onward; OI-01 requires each enabled workflow to be listed with what it sends onward and to whom, approved by the security lead before it is listed. |
| Adds an AI behaviour, source or agent | Yes | No AI runs in the hub or the mock, and messages hold no invented prose. The pack generator extension and the derived seed are written at build time by the coding agent under waiver WVR-002 (manifest decision 4), with SYN-GEN rules applying to any invented content. Review E09 before G3. No new AI service, so NFR-AI-11 and NFR-AI-12 are not triggered. |
| Adds a licence, service or usage charge | Yes | Simulated mode: none. Sandbox mode needs messaging and workflow resources in the UST Azure subscription, created and run by a person. Cost model (D13) before G3. |
| Touches a regulatory obligation | Yes | Candidate rows: `REG-001` (ring-fencing), `REG-002` (Australia only), `REG-009` (prohibited data never enters), `REG-010` (no route to operational technology or market systems). This spec does not decide whether or how they apply; the compliance owner does. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | F-002, F-003, F-043, F-048 and F-012 are reused; no second framework, loader or held-aside store is built. | Tech lead | G3 |
| A-02 | Assumption | Placeholder scopes until FS O3 is decided. | Compliance owner | Before G7 |
| A-03 | Assumption | SIM §5.18 applies to the §5.17 mocks. | Product owner | G2 |
| A-04 | Assumption | Sandbox runs are done by a person in the UST Azure subscription. | Tech lead | G5 |
| A-05 | Source-based scope note | No hub function uses CON-22 yet (O20). | Product owner | — |
| A-06 | Assumption | FS-NOT-06 (new capture items waiting) is not an event kind; most restrictive reading of the Q2 decision. | Product owner | G3 |
| Q2, Q4 to Q8 | Decided | Decided in spec feedback 1 (4 December 2026); see Clarifications and `clarifications-pending.md`. | Product owner | Done |
| P-01 | Decided | Pack version rule: the next free minor version at merge time (FR-024; DEC-F040-01, replacing the plan-start rule confirmed at G2). | Product owner | Done, 8 Dec 2026 |
| P-02 | Proposal | Edge-case behaviours with no source: empty receive returns nothing; no promised order; held-aside messages are not deleted or resent by the connector; oversize messages refused before sending; duplicate workflow call starts no second run. | Tech lead | G2 |
| OI-01 | Open item for a person | The catalogue note for SYS-020 says "needs an ADR". The architect writes the ADR at the plan stage. The ADR lists each workflow name enabled in settings with what that workflow sends onward and to whom; each is approved by the security lead before it is listed, and an unlisted workflow name cannot be enabled. | Architect; security lead (workflow approvals) | G3 |
| OI-02 | Open item for a person | The service identity's permission on the messaging entities and workflows (an Azure role, not a Graph scope) is recorded and approved by the security lead before sandbox use. | Security lead | G3 (record); before sandbox use (approval) |
| OI-03 | Open item for a person | The sandbox region in the UST Azure subscription is recorded before sandbox mode is enabled (Q8; manifest decision 6 does not record it). | Person running the sandbox | Before sandbox use |
| OI-04 | Decided (Q1); catalogue entry still to be written | Data classes for SYS-020: `general` only. Nothing is sent until a person records it in the integration catalogue; until then the connector refuses with "not allowed" (FR-007) and tests that need a class use a test-only setting that changes no catalogue entry. | Compliance owner (answered 8 Dec 2026); catalogue owner (records it) | Before anything is sent |
| OI-05 | Decided (Q3) | Option (c): a message may be about a record only if it is outside every ring-fenced scope (FR-009). | Compliance owner | Done, 8 Dec 2026 |
| OI-06 | Open item for a person | Time-out per attempt, retry cap and circuit-breaker period for SYS-020, absent from the catalogue (CF-10, IA-09, IA-10). F-040 uses test-only values labelled **Proposal** in the plan. | Tech lead | G3 |

### Terms used

| Term | Status in approved glossary |
|---|---|
| Message, Queue, Topic, Subscription, Held-aside message, Workflow call | Not listed (the glossary holds placeholders only); names taken from SIM v1.5 §3.2, §5.17 and IT-118 |
| Scope, Sensitivity, Responsible person, Commitment | Not listed; names taken from FS v1.5 |
| Messaging mock, Messaging seed, Fault fixture, Answer key | Not listed; names taken from SIM v1.5 and SYN v1.3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input | F-040 brief, 2026-12-04 | Not a file |
| `features.yml` (F-040 entry) | Draft backlog | `1e6a6a679132` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
| `.specify/memory/constitution.md` | Current | `973481983343` |
| `governance/prompts/A1-system-baseline.md` | A1 | `0fd0fc2549fb` |
| `governance/harness/guardrails.md` | 2.7.0 | `f113299caf37` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` (IA-09, IA-10) | 2.7.0 | `7b5197993ef7` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-1.md` (decisions Q2, Q4 to Q8; Q1, Q3 parked) | Feedback 1 | `133a44514dab` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-2.md` (same decisions as feedback 1, re-issued) | Feedback 2 | `aa011615131b` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | WVR-002 | `91a1c1d7b4cf` |
| `data/synthetic/seeds/sys-020.json` (observed only) | Pack 2.5.0 | `fc8579ec1d85` |
| `data/synthetic/generated/plants.json` (observed only) | Pack 2.5.0 | `eb0fa7c00409` |
| `data/synthetic/config/local-generation-plan.json` (observed only) | Local pack plan | `a49a13715dcd` |
| `specs/003-synthetic-data-pack-and/spec.md` (SYS-020 classes "not yet approved", observed only) | F-003 spec | `ac05ea7b8117` |
| `specs/012-background-service-and-scheduled/spec.md` (held-aside items, observed only) | F-012 spec | `c5c7fc6d6cfa` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/clarify-headless.md` | Unversioned | `cf59102f03ec` |
| `.specify/templates/spec-template.md` | Core template | `3945437fc35c` |
| `.specify/presets/governed-sdd/templates/spec-template-governance.md` | governed-sdd | `b68c85187c06` |

## Gate status

G2: not approved (filled only by the approval record)
