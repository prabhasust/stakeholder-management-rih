# Feature Specification: Connector Framework and Mock Framework

**Feature Branch**: `sdd/F-002`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Feature F-002 - Connector framework and mock framework. Create the feature with --number 2 --short-name connector-framework-and-mock. Describe WHAT is wanted and why, never how it is built. Brief: The shared parts every connector and every mock use (SIM sections 3 to 5.1; connector standard CF-01 to CF-22). For connectors: one shape for calls, errors, retries, request identifiers and logging, and the three modes simulated, sandbox and live, where live is off and cannot be switched on by code. For mocks: reading a contract file, holding state for a run, loading a seed, resetting, logging requests, mock tokens, and the five fault modes. One command starts every mock with no tenant and no internet. Out of scope: Any specific backend."

## Clarifications

### Session 2026-12-01

- D-01 — **Startup:** Option A. One command starts all mocks with no tenant or internet and reaches readiness within five minutes. **Approved owner:** product owner **Date:** 2026-12-01
- D-02 — **Mock run state:** Option A. State is isolated per mock run; reset restores only the selected run. **Approved owner:** product owner **Date:** 2026-12-01
- D-03 — **F-001 dependency:** Option A. F-001 is complete and merged, and F-002 proceeds with that repository foundation prerequisite satisfied. **Approved owner:** product owner **Date:** 2026-12-01
- D-04 — **Local mock storage:** Option B. Mock state, seeds and run data remain in memory only, with nothing persistent. Mock state is synthetic data only. **Approved owner:** product owner **Date:** 2026-12-01
- D-05 — **Mock caller identity:** Option B. Fixed mock personas carry mock-only identity, mapped synthetic scope and sensitivity values in the mock token. **Approved owner:** product owner **Date:** 2026-12-01

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build connectors consistently (Priority: P1)

**Source:** F-002 user brief @ task input v1 (2026-12-01); SIM-CON-01 to SIM-CON-08 @ Integration Simulation Specification v1.5; CF-01 to CF-12 @ Connector framework standard v2.7.0.

A developer building a connector needs the same expected call behavior, error meanings, retry behavior, request identification and diagnostic information for every target, so that each connector can be understood and tested consistently.

**Why this priority**: **Assumption** — Consistent connector behavior is the shared foundation on which each backend-specific connector depends.

**Independent Test**: **Proposal** — Exercise the shared connector scenarios with representative success, failure, retry, data-classification and request-identification cases, without connecting to a specific backend.

**Acceptance Scenarios**:

1. **Given** a connector call succeeds or fails, **When** its result is returned to the caller, **Then** the outcome uses the shared result and error meanings rather than target-specific error text. **Source:** SIM-CON-04 @ Integration Simulation Specification v1.5; CF-01, CF-02 and CF-08 @ Connector framework standard v2.7.0.
2. **Given** a call is retryable or its target remains unavailable, **When** the common behavior handles it, **Then** retry limits, delays, timeout and circuit-breaker behavior are applied and the failure is reported without losing an item. **Source:** NFR-INT-03 @ Non-Functional Specification v1.5; SIM-CON-05 @ Integration Simulation Specification v1.5; CF-10 @ Connector framework standard v2.7.0.
3. **Given** a call crosses a connector boundary, **When** its result and diagnostics are inspected, **Then** its request identifier can be followed across the call path and diagnostics contain no payload or credential. **Source:** SIM-MCK-12 @ Integration Simulation Specification v1.5; CF-11 @ Connector framework standard v2.7.0; IA-15 @ Integration architecture standard v2.7.0.

### User Story 2 - Select connector modes safely (Priority: P1)

**Source:** F-002 user brief @ task input v1 (2026-12-01); SIM-PRN-10 and SIM-MCK-08 @ Integration Simulation Specification v1.5; NFR-INT-05 and NFR-INT-12 @ Non-Functional Specification v1.5; CF-12 @ Connector framework standard v2.7.0.

A developer or operator needs the same connector to support simulated, sandbox and live use without allowing code or a non-client environment to turn live access on, so local and test work cannot accidentally reach a live target.

**Why this priority**: **Assumption** — Preventing accidental live access is essential to safe development and testing.

**Independent Test**: **Proposal** — Try to select live mode from a developer or simulated environment, including through a code path, and verify that no live target is contacted; verify a person can select it only in an eligible client environment after certification.

**Acceptance Scenarios**:

1. **Given** a connector is used in a developer or simulated environment, **When** live mode is requested, **Then** the request is refused and no live target is contacted. **Source:** SIM-MCK-08 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; F-002 user brief @ task input v1.
2. **Given** a connector is used in an eligible client environment, **When** a person has completed the required certification and approvals, **Then** the connector may be configured for live use without changing its shared behavior. **Source:** SIM-CON-09 @ Integration Simulation Specification v1.5; NFR-INT-12 @ Non-Functional Specification v1.5; CF-13 @ Connector framework standard v2.7.0.

### User Story 3 - Run repeatable mocks without a tenant (Priority: P1)

**Source:** F-002 user brief @ task input v1 (2026-12-01); SIM-TEN-08 and SIM-MCK-01, SIM-MCK-04 to SIM-MCK-07, SIM-MCK-14 to SIM-MCK-18 @ Integration Simulation Specification v1.5; NFR-INT-09 and NFR-INT-10 @ Non-Functional Specification v1.5; CF-15 and CF-17 to CF-22 @ Connector framework standard v2.7.0.

A developer or test runner needs to start every mock locally, exercise it with synthetic data, inspect its requests and reset it to a known seed, so connector development can proceed without a tenant, internet access or real credentials.

**Why this priority**: **Assumption** — Reliable, offline mocks let connector and integration work proceed safely and repeatably.

**Independent Test**: **Proposal** — From a clean checkout, start all mocks with one command in a tenant-free, internet-disconnected environment; verify readiness, seed state, request logging, reset, mock-token refusal rules and each fault mode.

**Acceptance Scenarios**:

1. **Given** separate mock runs use the same mock contract and seed, **When** one run changes state and resets it, **Then** only that run returns to its known seed state and no state from another run changes. **Source:** D-02 approved decision; SIM-MCK-01, SIM-MCK-06 and SIM-MCK-15 @ Integration Simulation Specification v1.5; CF-15 @ Connector framework standard v2.7.0.
2. **Given** a test runner uses a fixed mock persona or a real-system token, **When** either is presented to a mock, **Then** the mock accepts the persona's mock-only token, applies its mapped synthetic scope and sensitivity, and refuses the real-system token. **Source:** D-05 approved decision; SIM-MCK-04 and SIM-MCK-18 @ Integration Simulation Specification v1.5; CF-20 and CF-21 @ Connector framework standard v2.7.0.
3. **Given** a developer starts the mock set, **When** the single start command completes, **Then** all mocks are ready within five minutes without a tenant or internet access. **Source:** SIM-MCK-14 @ Integration Simulation Specification v1.5 (marked Proposed in source); SIM-TEN-08 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5; F-002 user brief @ task input v1.
4. **Given** a mock is switched to the down fault mode, **When** a connector call is made, **Then** the mock is unavailable and the call observes the shared unavailable failure. **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.
5. **Given** a mock is switched to the slow fault mode, **When** a connector call is made, **Then** the mock delays the reply by 10 seconds and the call applies its timeout behavior. **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.
6. **Given** a mock is switched to the throttled fault mode, **When** a connector call is made, **Then** the mock replies with HTTP 429 and its retry time and the connector honours that retry guidance. **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.
7. **Given** a mock is switched to the bad-data fault mode, **When** a connector call is made, **Then** the mock returns a malformed reply and the connector reports the shared bad-data failure without losing an item. **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.
8. **Given** a mock is switched to the duplicate fault mode, **When** a connector call receives the mock reply, **Then** the same item is returned twice and the receiving flow treats one delivery as an already-processed duplicate. **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.

### Edge Cases

- **Source:** SIM-MCK-01 and SIM-MCK-17 @ Integration Simulation Specification v1.5. If a mock contract is missing or its version does not match the contract it represents, the mock does not report itself as ready.
- **Source:** SIM-MCK-05 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0.
  - **Down:** the mock is unavailable.
  - **Slow:** the mock delays its reply by 10 seconds.
  - **Throttled:** the mock replies with HTTP 429 and provides a retry time.
  - **Bad data:** the mock replies with malformed data.
  - **Duplicate:** the mock returns the same item twice.
  A matching test MUST observe the selected fault behavior.
- **Source:** SIM-MCK-10 and SIM-MCK-16 @ Integration Simulation Specification v1.5; CF-09 and CF-21 @ Connector framework standard v2.7.0. If a request contains a data class the target is not approved to receive, the connector omits it and the mock refuses to treat the request as an approved transfer.
- **Source:** SIM-MCK-18 @ Integration Simulation Specification v1.5; CF-20 @ Connector framework standard v2.7.0. If a real-system credential is presented to a mock, the mock refuses it and does not issue a credential usable by a real system.
- **Source:** SIM-MCK-14 @ Integration Simulation Specification v1.5; F-002 user brief @ task input v1. If any mock fails to start or the environment cannot meet the no-tenant/no-internet constraint, the overall start is reported as unsuccessful rather than ready.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: **Source** — Every connector MUST expose the same caller-facing behavior for health, capabilities, operations and outcomes. Failures MUST use the shared categories `unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data` or `duplicate`; callers MUST NOT need to interpret target-specific error text. (src: SIM-CON-04 @ Integration Simulation Specification v1.5; CF-01, CF-02 and CF-08 @ Connector framework standard v2.7.0)
- **FR-002**: **Source** — Every connector MUST apply call time limits, retry only eligible failures with bounded back-off, honor a target's retry guidance, stop repeated calls to a failing target for the defined period, report failures and avoid losing an item. The target value for each call time limit MUST come from the connector specification's `Time-out` field, the retry limit and delay from its `Retries and back-off` field, the retry guidance from the target's response or `Retry-After` value, and the circuit-breaker open period from its `Circuit breaker` field; the integration catalogue entry supplies the corresponding target values when a catalogue field is used. A test MUST read these named connector-specification or catalogue fields and verify that the framework records and applies each value. (src: NFR-INT-03 @ Non-Functional Specification v1.5; SIM-CON-05 @ Integration Simulation Specification v1.5; IA-09 and IA-10 @ Integration architecture standard v2.7.0; CF-07 and CF-10 @ Connector framework standard v2.7.0; D11 Connector specification template v2.7.0)
- **FR-003**: **Source** — Every connector MUST preserve the user's identity when a user is present, and MUST use a service identity only where its approved catalogue entry specifies one; connectors MUST contain no business rule or access decision. (src: D12, D19 @ Functional Specification v1.5; SIM-CON-06 @ Integration Simulation Specification v1.5; CF-04 and CF-06 @ Connector framework standard v2.7.0)
- **FR-004**: **Source** — Before a connector sends a field, it MUST ensure the target is approved to receive that field's data class; the connector MUST refuse a target whose processing location is outside Australia. (src: NFR-INT-08 @ Non-Functional Specification v1.5; CF-09 and CF-12 @ Connector framework standard v2.7.0; IA-16 @ Integration architecture standard v2.7.0)
- **FR-005**: **Source** — Each connector call MUST carry one request identifier across the call path; logs and telemetry MUST identify the target, operation, outcome, duration, retry count and any field omitted by the data-class filter, without recording payloads, credentials or personal information. (src: SIM-MCK-12 @ Integration Simulation Specification v1.5; CF-09 and CF-11 @ Connector framework standard v2.7.0; IA-15 @ Integration architecture standard v2.7.0; DC-06 and DC-13 @ Data classification and privacy standard v2.4.0)
- **FR-006**: **Source** — Each connector MUST support simulated, sandbox and live modes with equivalent behavior and contract-test outcomes where a sandbox exists; live MUST be unavailable in developer and simulation environments and MUST NOT be switchable on by connector code. A person may enable live only in a client environment after the required certification and approvals. (src: SIM-PRN-10, SIM-MCK-08 and SIM-CON-09 @ Integration Simulation Specification v1.5; NFR-INT-05 and NFR-INT-12 @ Non-Functional Specification v1.5; CF-13 @ Connector framework standard v2.7.0; F-002 user brief @ task input v1)
- **FR-007**: **Source** — Each mock MUST follow the contract definition for the interface it represents, retain a version of that contract, and provide behavior that can be compared with the corresponding sandbox behavior where a sandbox exists. (src: SIM-MCK-01, SIM-MCK-09 and SIM-MCK-17 @ Integration Simulation Specification v1.5; CF-13, CF-19 and CF-22 @ Connector framework standard v2.7.0)
- **FR-008**: **Source** — Each mock MUST maintain state only in memory for an isolated mock run, start from its defined synthetic seed, and allow a test runner to restore only the selected run to that seed. State MUST not persist after the run ends. Its request log MUST be test-readable and record received field names and classifications for filter assertions, but MUST exclude field values, payloads, credentials and personal information. (src: D-02 and D-04 approved decisions; SIM-PRN-01, SIM-PRN-07, SIM-MCK-06, SIM-MCK-10 and SIM-MCK-15 @ Integration Simulation Specification v1.5; CF-15 @ Connector framework standard v2.7.0; DC-06 and DC-13 @ Data classification and privacy standard v2.4.0)
- **FR-009**: **Source** — Each mock MUST support the five defined fault modes as observable baseline behaviors: down; slow with a 10-second delay; throttled with an HTTP 429 reply and a retry time; bad data with a malformed reply; and duplicate with the same item returned twice. Each mode MUST have a corresponding test that verifies the baseline behavior. (src: SIM-MCK-05 and SIM-CON-08 @ Integration Simulation Specification v1.5; CF-14 @ Connector framework standard v2.7.0)
- **FR-010**: **Source** — Credentials MUST NOT be embedded in connector code. Each mock MUST use credentials that work only with mocks; it MUST refuse credentials for real systems, and no mock credential may work against a real system. Backend-specific credential sources are out of scope. (src: SIM-MCK-04 and SIM-MCK-18 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5; CF-05 and CF-20 @ Connector framework standard v2.7.0)
- **FR-011**: **Source** — Mocks MUST carry each fixed mock persona in the mock token, map that persona to approved synthetic scope and sensitivity values, apply a copy of the access rules represented in the synthetic seed, and return only records allowed for that persona. Mock results MUST NOT be represented as proof that a real service enforces access rules, platform limits, report security or AI behavior. (src: D-05 approved decision; SIM-MCK-16 @ Integration Simulation Specification v1.5; NFR-INT-11 @ Non-Functional Specification v1.5; CF-21 @ Connector framework standard v2.7.0)
- **FR-012**: **Source** — A developer or build pipeline MUST be able to start all mocks with one command, without a tenant or internet access, and reach readiness within five minutes. (src: D-01 approved decision; SIM-TEN-08 and SIM-MCK-14 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5; F-002 user brief @ task input v1)
- **FR-013**: **Source** — Mock code and connector code MUST remain separate in purpose and deployment; no mock may be deployed to a client environment or hold real data. (src: SIM-PRN-01, SIM-PRN-13, SIM-CON-10 and SIM-MCK-18 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5; CF-17 @ Connector framework standard v2.7.0)
- **FR-014**: **Source** — The framework MUST allow a person to identify what a simulated run cannot prove about a connector, and MUST keep the shared simulated-versus-sandbox comparison consistent rather than changing test expectations to accommodate a mock-only behavior. (src: SIM-PRN-09 and SIM-MCK-09 @ Integration Simulation Specification v1.5; CF-16 and CF-22 @ Connector framework standard v2.7.0)
- **FR-015**: **Source** — Every mock MUST provide a status view of received activity that does not reveal payloads, credentials or records outside the mock user's allowed scope. (src: SIM-MCK-07 and SIM-MCK-16 @ Integration Simulation Specification v1.5; CF-21 @ Connector framework standard v2.7.0; DC-05 and DC-13 @ Data classification and privacy standard v2.4.0)
- **FR-016**: **Source** — Each connector MUST honor the rate limit recorded for its target; each connector specification MUST identify its target's processing location and the limits of what its simulation proves. (src: SIM-CON-02 @ Integration Simulation Specification v1.5; CF-07, CF-12 and CF-16 @ Connector framework standard v2.7.0)
- **FR-017**: **Source** — F-002 MUST deliver a self-contained local mock suite, built so that the suite can later be deployed as one mock service, and the suite MUST run without a tenant or internet access. The shared Australian mock host is out of scope for F-002 and is delivered by F-011, which carries SIM-MCK-02, SIM-TEN-08 and NFR-ARC-02. (src: F-002 plan-gate feedback #2 @ product-owner scope decision 2026-12-01; SIM-MCK-02 and SIM-TEN-08 @ Integration Simulation Specification v1.5; NFR-ARC-02 and NFR-INT-09 @ Non-Functional Specification v1.5)
- **FR-018**: **Source** — Each mock MUST be reachable through the corresponding connector in simulated mode; the mock address may differ by environment without changing the caller-facing contract. (src: SIM-MCK-03 and SIM-PRN-04 @ Integration Simulation Specification v1.5; CF-18 @ Connector framework standard v2.7.0)

This feature defines shared connector and mock behavior only. **Source:** F-002 user brief @ task input v1. It does not implement a connector, mock, contract, mapping or credential policy for any specific backend.

### Key Entities

**Source:** F-002 user brief @ task input v1; SIM-CON-02 and SIM-MCK-01, SIM-MCK-06, SIM-MCK-15 @ Integration Simulation Specification v1.5.

- **Connector call**: A request and outcome handled under the shared connector behavior, with an identity, request identifier, operation, status and applicable data class.
- **Connector mode**: The simulated, sandbox or live context in which a connector is used.
- **Mock contract**: The description of the interface a mock represents and the version that mock follows.
- **Mock seed and run state**: Synthetic starting data and in-memory changes held only while an isolated mock run is active.
- **Mock request log**: A test-readable record of mock request metadata, without payloads or credentials.
- **Mock token**: A credential that is valid only for a mock and carries a fixed mock persona with synthetic scope and sensitivity values.
- **Fault mode**: One of the defined down, slow, throttled, bad-data or duplicate behaviors used to test a connector.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: **Source** — Every in-scope connector passes the same tests for common call outcomes, error meanings, retry behavior, data-class filtering and request identification. (src: SIM-CON-04, SIM-CON-05 and SIM-CON-08 @ Integration Simulation Specification v1.5; CF-01 to CF-14 @ Connector framework standard v2.7.0)
- **SC-002**: **Source** — All five mock fault modes are individually testable, and a reset returns a mock to its defined synthetic seed state. (src: SIM-MCK-05, SIM-MCK-06 and SIM-MCK-15 @ Integration Simulation Specification v1.5; CF-14 and CF-15 @ Connector framework standard v2.7.0)
- **SC-003**: **Source** — All mocks reach ready state within five minutes from one command, with no tenant and no internet access. (src: SIM-MCK-14 @ Integration Simulation Specification v1.5 (Proposed); SIM-TEN-08 and NFR-INT-09 @ Integration Simulation Specification v1.5 and Non-Functional Specification v1.5; F-002 user brief @ task input v1)
- **SC-004**: **Source** — Every attempt to select live mode from a developer or simulation environment is refused, and connector code cannot enable live mode. (src: SIM-MCK-08 @ Integration Simulation Specification v1.5; NFR-INT-05 @ Non-Functional Specification v1.5; F-002 user brief @ task input v1)
- **SC-005**: **Source** — Every mock refuses real-system credentials and is excluded from client deployment; no real data is used in a mock. (src: SIM-PRN-01 and SIM-MCK-18 @ Integration Simulation Specification v1.5; NFR-INT-10 @ Non-Functional Specification v1.5)

## Assumptions

- **Assumption A-01**: The shared framework is built once and later used by backend-specific connector and mock work; no specific backend is delivered by F-002. **Source:** F-002 user brief @ task input v1; SIM-CON-01 and SIM-MCK-13 @ Integration Simulation Specification v1.5.
- **Assumption A-02**: Mock seeds and run state contain synthetic data only and exist in memory only; request logs and status views retain metadata only, not request payloads, credentials or personal information. **Source:** D-04 approved decision; SIM-PRN-01 and SIM-MCK-18 @ Integration Simulation Specification v1.5; CF-11 and CF-15 @ Connector framework standard v2.7.0; DC-06 and DC-13 @ Data classification and privacy standard v2.4.0.
- **Assumption A-03**: A person may enable live only in a client environment after connector certification and any required target approvals; the shared feature itself does not enable live. **Source:** SIM-CON-09 @ Integration Simulation Specification v1.5; NFR-INT-05 and NFR-INT-12 @ Non-Functional Specification v1.5; F-002 user brief @ task input v1.

## Scope coverage (governed-sdd)

| Baseline ID | Source doc @ version | Spec section | Status (in / out / deferred) |
|---|---|---|---|
| SIM-PRN-01, SIM-PRN-07, SIM-PRN-09, SIM-PRN-10, SIM-PRN-12, SIM-PRN-13 | Integration Simulation Specification v1.5 | FR-006 to FR-014; Success Criteria | In: synthetic-only boundary, mode parity, no-tenant startup and simulation limitations |
| SIM-CON-01 to SIM-CON-10 | Integration Simulation Specification v1.5 | FR-001 to FR-006; FR-009; FR-013 to FR-016 | In: shared connector behavior; deferred: each backend's actual connector and certification record |
| SIM-MCK-01 to SIM-MCK-18 | Integration Simulation Specification v1.5 | FR-006 to FR-015, FR-017 and FR-018; Success Criteria | In: common mock contract, state, reset, faults, tokens, access-copy and local offline run; deferred: backend-specific mock behavior and the F-011 shared Australian host |
| SIM-TEN-08 | Integration Simulation Specification v1.5 | FR-012; SC-003 | In: local mock run needs no tenant |
| NFR-INT-03, NFR-INT-05, NFR-INT-08 to NFR-INT-12 | Non-Functional Specification v1.5 | FR-002, FR-004, FR-006, FR-010 to FR-014 | In: retries, safe modes, classification/location, offline mocks, simulation evidence and certification boundary |
| NFR-ARC-02, NFR-SEC-D03 | Non-Functional Specification v1.5 | FR-004, FR-008, FR-015, FR-017; D14 assessment | Local in-memory scope is in F-002; the shared-host Australia residency obligation is deferred to F-011 |
| CF-01 to CF-22 | Connector framework standard v2.7.0 | FR-001 to FR-018; assumptions; D14 assessment | In: common framework requirements; deferred: backend-specific field mappings, credential acquisition and Microsoft interface details |

## Actors and access

| Persona or role | What they do in this feature | Scope and sensitivity they need |
|---|---|---|
| Developer / connector author | Uses shared connector and mock behavior for local development and tests. **Source:** F-002 user brief @ task input v1; SIM-TEN-08 @ Integration Simulation Specification v1.5. | Synthetic data only; no live target access. **Source:** SIM-PRN-01 and SIM-MCK-08 @ Integration Simulation Specification v1.5. |
| Test runner | Starts mocks, uses mock tokens, reads request metadata and resets state. **Source:** F-002 user brief @ task input v1; SIM-MCK-04, SIM-MCK-06 and SIM-MCK-15 @ Integration Simulation Specification v1.5. | Mock-only credentials and synthetic run state. **Source:** SIM-MCK-18 @ Integration Simulation Specification v1.5. |
| Authorized person in client environment | May select live mode only after certification and required approvals. **Source:** SIM-CON-09 @ Integration Simulation Specification v1.5; NFR-INT-12 @ Non-Functional Specification v1.5. | Access determined by the target and approved catalogue entry; no live use is included in F-002. **Source:** NFR-INT-05 and NFR-INT-08 @ Non-Functional Specification v1.5. |

## Data and classification

| Entity or field (glossary term) | Data class | New or existing | About a person? |
|---|---|---|---|
| Synthetic mock seed and run state | Data classes follow the future target's approved catalogue entry; synthetic only. **Source:** D-04 approved decision; SIM-PRN-01 and SIM-MCK-15 @ Integration Simulation Specification v1.5; DC-03 @ Data classification and privacy standard v2.4.0. | New in-memory framework capability; no backend-specific seed or persistent store is included. | No real person data; synthetic work-related fields only if a future approved seed includes them. **Source:** SYN-SAF-09 @ Synthetic Data Specification v1.3. |
| Request identifier, operation, outcome and retry metadata | `security`; payload-free. **Source:** CF-11 @ Connector framework standard v2.7.0; DC-06 and DC-13 @ Data classification and privacy standard v2.4.0. | New shared diagnostic behavior. | No, if payloads and credentials are excluded. **Assumption A-02.** |
| Mock token | `security`; synthetic, valid only for mocks, and carries a fixed mock persona plus synthetic scope and sensitivity. **Source:** D-05 approved decision; SIM-MCK-04 and SIM-MCK-18 @ Integration Simulation Specification v1.5; CF-20 @ Connector framework standard v2.7.0. | New shared mock capability. | No. |
| Mock contract and status summary | No business record values; status summary exposes metadata only. **Source:** SIM-MCK-01 and SIM-MCK-07 @ Integration Simulation Specification v1.5; DC-05 @ Data classification and privacy standard v2.4.0. | New shared mock capability. | No, provided it excludes payloads and credentials. **Assumption A-02.** |

## Integration touchpoints

**Source:** F-002 user brief @ task input v1. This feature adds no specific backend touchpoint, makes no external calls and creates no `SYS-*` or `CON-*` catalogue entry. Later backend-specific connectors and mocks remain out of scope.

| System (`SYS-…`) | Connector (`CON-…`) | Direction | What is exchanged | Data classes | Live in which release? |
|---|---|---|---|---|---|
| None in F-002 | None in F-002 | None | No external exchange; mock activity is local and synthetic. | Synthetic test data only | No live use in F-002 |

## Non-functional requirements referenced

| NFR ID | Why it applies to this feature |
|---|---|
| NFR-ARC-02 | Connector target and mock data processing must respect Australia-only residency. |
| NFR-SEC-D03 | Data class and sensitivity context must be retained for test records and connector filtering. |
| NFR-INT-03 | Shared connector behavior must report failures, retry safely and avoid losing items. |
| NFR-INT-05 | All connectors need the defined three modes, while live remains limited to eligible client environments. |
| NFR-INT-08 | Connectors filter by allowed data class and refuse targets outside Australia. |
| NFR-INT-09 | Mocks must support simulated test runs without a tenant or external system. |
| NFR-INT-10 | Mocks must not hold real data or credentials usable by real systems and must not be deployed to clients. |
| NFR-INT-11 | Mock behavior is early warning only, not evidence for real-service access, AI, report or platform behavior. |
| NFR-INT-12 | A named person certifies each connector before live use. |

## Governance flags

| Flag | Yes / No | If yes |
|---|---|---|
| Adds a surface where a record can be seen (screen, search, report, export, notification, feed, AI) | Yes | The mock status view and request log are new surfaces. D14 draft records payload-free metadata, synthetic data and a refusal-test requirement before G3. |
| Scores, ranks, profiles or records opinion about a person | No | No person scoring, profiling or opinion feature is included. |
| Uses any backend in the integration catalogue (Microsoft 365 included) | No | F-002 defines a shared framework only and has no specific target or external call; a D11 is required for each later backend-specific connector. |
| Needs live use of a system the catalogue marks `not_approved` | No | No system is live or connected in F-002. |
| The web app would call a service directly, not through the backend-for-frontend | No | The feature adds no web-app call. |
| Sends anything to a person or system outside the organisation | No | The mock run is local, synthetic and has no internet access. |
| Adds an AI behaviour, source or agent | No | No AI behavior is included. |
| Adds a licence, service or usage charge | No | F-002 has no shared-host provision or recurring service charge. F-011 carries the shared Australian mock service and its D13 cost model. |
| Touches a regulatory obligation | Yes | REG-001 (ring-fencing), REG-002 (Australia residency), REG-003 (privacy by design), REG-005 (critical-infrastructure security, To confirm) and REG-010 (prohibition on OT/market systems). Applicability decisions remain with the compliance owner. |

## Assumptions and proposals

| ID | Type (Assumption / Proposal) | Statement | Owner to confirm | Due |
|---|---|---|---|---|
| A-01 | Assumption | Only the reusable shared framework is in scope; specific backend contracts, mappings, connectors and mocks are excluded. | Product owner | G2 |
| A-02 | Assumption | Mock seeds and run state are synthetic only; logs and status summaries contain no payloads, credentials or personal information. | Compliance owner | G2 |
| A-03 | Assumption | Non-client environments cannot enable live mode; a person enables live only in an eligible client environment after certification and approvals. | Product owner / security lead | G2 |
| D-01 | Approved decision | One command starts all mocks with no tenant or internet and readiness completes within five minutes. | Product owner | Recorded 2026-12-01 |
| D-02 | Approved decision | Mock state is isolated per run and reset affects only the selected run. | Product owner | Recorded 2026-12-01 |
| D-03 | Approved decision | F-001 is complete and merged; F-002 may proceed with that repository foundation prerequisite satisfied. | Product owner | Recorded 2026-12-01 |
| D-04 | Approved decision | Mock state and seeds remain in memory only, with no persistent storage. State is synthetic data only. | Product owner | Recorded 2026-12-01 |
| D-05 | Approved decision | Fixed mock personas and synthetic scope and sensitivity values are carried in the mock token. | Product owner | Recorded 2026-12-01 |

## Terms used

| Term | Plain-language meaning | Status |
|---|---|---|
| Connector | The shared path a hub request uses to reach an external system. | Proposed; glossary has no approved connector term. |
| Mock service | A test-only stand-in that responds like the represented system using synthetic data. | Proposed; glossary has no approved mock-service term. |
| Connector mode | The selected simulated, sandbox or live context for a connector. | Proposed; glossary has no approved mode term. |
| Request identifier | A label that lets a person follow one request through its call path. | Proposed; glossary has no approved request-identifier term. |
| Mock token | A test-only credential accepted by a mock and not by a real system. | Proposed; glossary has no approved mock-token term. |
| Mock seed | The known starting set of synthetic test data for a mock run. | Proposed; glossary has no approved seed term. |
| Fault mode | A controlled failure used to check connector behavior. | Proposed; glossary has no approved fault-mode term. |

## Gate status

G2: not approved (filled only by the approval record).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| User task input (not file-backed) | F-002 brief, 2026-12-01 | n/a |
| governance/baseline/BASELINE-MANIFEST.md | Approved manifest, 2026-11-30 | 32138aa29f9a |
| governance/baseline/functional-spec.md | v1.5 | 40af607252ed |
| governance/baseline/nfr-spec.md | v1.5 | aa7beebf95af |
| governance/baseline/integration-simulation-spec.md | v1.5 | 8c40d051c99b |
| governance/baseline/synthetic-data-spec.md | v1.3 | dcb73641ab2f |
| .specify/workflows/runs/963834ca/inputs.json | F-002 invocation metadata | 1199ad0506b9 |
| governance/standards/connector-framework-standard.md | v2.7.0 | 9ec22835bc2e |
| governance/standards/integration-architecture-standard.md | v2.7.0 | 7b5197993ef7 |
| governance/standards/data-classification-privacy-standard.md | v2.4.0 | d4356d34f448 |
| governance/regulatory/domain-overlay-applicability.md | v2.4.0 | fd8752be20b0 |
| governance/harness/glossary.yaml | v2.2.0 | b6a9bbc541ef |
