# Connector specification (D11) — CON-22 Azure integration services

**Ready for review (G3).** Source: FR-001 to FR-017, FR-013 in particular (Story 6 scenario 7: a missing item is a G3 finding); SIM-CON-01 to SIM-CON-10; CF-16; SIM §13. Labels as `plan.md`. Every number marked **Proposal** is a test-only value until OI-06 is answered (Q7); a simulated run is never evidence of the real service (NFR-INT-11, CF-21).

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-22 "Azure integration services" (SIM v1.5 §3.2) |
| Target | SYS-020 (catalogue 2.7.0: `kind: integration`, `pattern: connector`, `acts_as: service`, `data_classes: []`, `residency: "<Australian region>"`, `release: none`, `status: not_approved`) |
| Folder | `connectors/azure-integration/` (production code); mock `mocks/azure-integration/` (test-only, never deployed) |
| Version | 1.0.0; copies `contracts/azure-integration-services.openapi.yaml` 1.0.0 (Service Bus runtime REST and Logic Apps request trigger **[Confirm]** versions) |
| Owner | Tech lead |

## 2. Pattern and port

Connector (catalogue `pattern: connector`), called by hub services only; no web-app route, no direct call (NFR-INT-06). Port `MessagingPort` 1.0.0 (`contracts/messaging-port.md`). Vendor types never leave the connector (CF-02).

## 3. Operations (FR-001; nothing else)

| Operation | What it does | Vendor operations |
|---|---|---|
| `publishToQueue` | One hub message to `CON22_QUEUE` | `sendMessage` |
| `publishToTopic` | One hub message to `CON22_TOPIC` | `sendMessage` |
| `receive` | Up to 32 messages from the queue or the subscription; second copies removed and reported; malformed reported, and moved only while `general` is approved | `peekLockFromQueue` / `peekLockFromSubscription`; `deleteLocked…` (duplicates); `sendMessage` to `CON22_HELD_ASIDE_QUEUE` then `deleteLocked…` (malformed, `general` is approved), otherwise `unlock…` after the loop |
| `settle` | `done` or `give_back` | `deleteLocked…` / `unlock…` |
| `listHeldAside` | Up to 50 held-aside items with reason; all locked, then all given back | `peekLockFrom…DeadLetter` (queue, subscription, held-aside queue), `peekLockFromQueue` on the held-aside queue; then `unlock…` for each |
| `startWorkflow` | Starts a listed workflow with a hub message | `invokeWorkflowTrigger` |
| `health` | Reachability; sends no message | mock `GET /_srih/health`; sandbox: an unauthenticated call expecting 401 **[Confirm]** |
| `capabilities` | The eight names | none |

No operation reaches an operational technology, energy-market or customer system, or any entity or workflow not named in settings (FR-017, `REG-010`).

## 4. Authentication and permissions (FR-002; OI-02)

- Every call is made as CON-22's **own** service identity (ADR-F040-04), never the directory connector's: a managed identity in hosted environments (CF-05), supplied to the factory as `tokenSource` (DEC-F040-14; not built here, so sandbox is refused without it); in simulated mode a `client_credentials` app token from the identity mock for client `srih-sim-messaging`, audiences messaging and workflow only, no directory role. No user identity or token is accepted or passed (NFR-SEC-A11).
- **Permission (Proposal, DEC-F040-05, recorded for the security lead, OI-02)**: Azure role **Azure Service Bus Data Sender** and **Azure Service Bus Data Receiver**, scoped to the four entities of `data-model.md` §4 only; and the Logic Apps run permission on each workflow in ADR-F040-03 only **[Confirm role names]**. **Reason**: send and receive are the operations FR-001 needs; entity scope is the least that does the job; no namespace-wide or management role. These are Azure roles, not Microsoft Graph scopes: the Graph permission register and `check_graph_scopes.py` are not affected. `CON22_PERMISSION_APPROVED` stays not `true` until the security lead approves; sandbox is refused until then.
- No secret, shared-access key or trigger signature is held, logged or put in an address.

## 5. Data (FR-007, FR-008)

| Direction | Fields | Classes |
|---|---|---|
| Out (publish, workflow) | the six `HubEventMessage` fields; `BrokerProperties.MessageId`, `ContentType`; request id; tracking id | all `general` (spec data table) |
| Out (malformed forward, **only while `general` is approved**) | the received bytes unchanged, `srih-held-reason`, `srih-original-message-id` | labelled `general`; never parsed; stays inside SYS-020 |
| In | message body (validated), `BrokerProperties` (`MessageId`, `LockToken`, `LockedUntilUtc`, `DeliveryCount`, `SequenceNumber`, `EnqueuedTimeUtc`, `DeadLetterReason`), run reference | `general` |

**Classes the target may receive**: none today (`data_classes: []`, **Observed**). The connector holds `SYS020_APPROVED_DATA_CLASSES = []` (equal to the catalogue, T-DCF-02), refuses every publish and workflow call with `forbidden` (`no_approved_data_class: SYS-020`) before any call, and moves no malformed message. The compliance owner has decided `general` only (OI-04, 8 December 2026); nothing is sent until a person records it in the catalogue. **Records**: hub-wide, General or Sensitive only (FR-009, OI-05 (c)). The data-class map per field is read from the contract's `x-data-class` (`mapping.ts`); F-002's `filterDataClasses` runs before every send; a dropped field is logged by name only; `prohibited` is never sent. Location passed to the filter: `Australia` in simulated mode (loopback mock); `CON22_PROCESSING_LOCATION` mapped to `Australia` only for the four Australian regions in sandbox.

## 6. Limits and behaviour (all test-only, accepted 8 December 2026, DEC-F040-04; values for SYS-020 are OI-06)

| Item | Value |
|---|---|
| Time limit per attempt | 3,000 ms (`CON22_ATTEMPT_TIMEOUT_MS`); below the mock's 10-second slow mode |
| Attempt cap | 3 (1 call and 2 retries) (`CON22_ATTEMPT_CAP`) |
| Call budget | 12,000 ms (`CON22_CALL_BUDGET_MS`) for each vendor call with its retries; `receive` and `listHeldAside` take no new lock after it |
| Failure part way | partial result with `interruptedBy` (`messaging-port.md`) |
| Retried | time-out of an attempt, 429, 502, 503, 504 (IA-09) |
| Not retried | 400, 401, 403, 404, 410, 413, 500, any other status, malformed reply, connection refused or reset. F-002's retry loop decides on the category alone, so the call handed to it throws only the retryable failures (`messaging-port.md`, "Retry rule", which also gives the 410-after-retry rule; DEC-F040-11) |
| Back-off | waits of 400 then 800 ms (base 200 in `calculateRetryDelay`), random jitter ±20% |
| Retry-After | honoured, seconds or HTTP date (`parseRetryAfter`); wait longer than the time left → `throttled` at once |
| Circuit breaker | opens after 5 failed operations in a row for 30,000 ms; counts only `timeout`, `unavailable`, `throttled`; success resets (IA-10) |
| Request limit | 20 calls per fixed one-second window for the connector (`createRequestRateLimiter`, a new export beside F-002's `createTargetRateLimiter` that needs no data classes) — test-only; the sandbox value is set from OI-06 and the service's limits; NFR-PERF-10 headroom is measured at F-036 (Q7) |
| Largest message | 1,024 bytes body (`CON22_MAX_MESSAGE_BYTES`); the service accepts 256 KB on the Standard tier **[Confirm]** |
| Receive | 1 to 32 per operation (default 10); Peek-Lock `timeout=1` s; lock 60 s **[Confirm]** |
| List held aside | up to 50 items per call |
| Already-received list | up to 1,000 ids per `receive` |
| TLS | 1.2 or higher; https only |

## 7. Errors (each backend error, FR-013)

The case table in `contracts/messaging-port.md` is the full list. Summary: 400, 413 → `bad_data`; 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found`; 410 → `conflict` (`lock_lost`); 429 → `throttled` (retried within budget); 500 → `unavailable` (not retried); 502, 503, 504 → `unavailable` (retried to the cap); time-out → `timeout` (`outcome_unknown`); invalid reply → `bad_data`; breaker open → `unavailable` (`circuit_open`). The connector never tells a caller `published`, `done` or accepted unless the target answered 201, 200 or 202 to that call.

## 8. Modes (FR-010, FR-011)

| Mode | Address | Allowed when |
|---|---|---|
| simulated | `CON22_SIMULATED_URL` (`https://127.0.0.1:3451`) | this build's mode; the address and the token URL must be loopback, anything else is refused |
| sandbox | `CON22_SANDBOX_MESSAGING_URL`, `CON22_SANDBOX_WORKFLOW_URL` (hosts with the suffixes of `data-model.md` §8) | a person sets it, supplies a `tokenSource`, and all of: `CON22_PROCESSING_LOCATION` one of the four Australian regions (OI-03; the placeholder `<Australian region>` is refused, Q8); `CON22_PERMISSION_APPROVED=true` (OI-02); `CON22_LIMITS_APPROVED=true` (OI-06). Each missing condition is named in the refusal. Sandbox target: the UST Azure subscription. Data classes are still those of the catalogue, so until it records `general` nothing is sent in sandbox either |
| live | — | refused in every simulation environment (`selectConnectorMode`); never set by this feature; needs NFR-INT-02 approval and NFR-INT-12 certification |

Same package in every mode; only settings change (IA-19). Settings: `data-model.md` §8.

## 9. Tests

`test-strategy.md`: contract tests in simulated mode (sandbox by a person, T-SBX-01); one per fault type (T-FLT-01 slow, T-FLT-02 throttled, T-FLT-03 down, T-FLT-05 bad data, T-DUP-01 duplicate); no retry of 400 and 403 (T-FLT-04); duplicates and redelivery (T-DUP-02 to 05); malformed (T-MAL-01, 02); failure part way and the 410 rule (T-REC-04, T-RET-01); identity (T-ID-01, 02); record rule (T-SCOPE-01); data-class filter (T-DCF-01 to T-DCF-04); request id (T-RID-01); mapping (T-MAP-01); modes (T-MODE-01 to T-MODE-03); limiter (T-LIM-01, 02); TLS (T-TLS-01); the same contract suite against the mocks or a sandbox (T-PAR-01).

## 10. What the simulation cannot prove (CF-16, SIM §13)

- The real service's delivery guarantees: at-least-once delivery, lock expiry and redelivery timing, duplicate-detection window and whether it is switched on for each entity.
- Ordering: the connector promises no order; the real order (sessions are not used) is unknown.
- Limits: request quotas, throttling thresholds, the real largest message, `MaxDeliveryCount` and lock duration defaults.
- Processing location: the region of the namespace and the workflow host (OI-03); encryption at rest is a property of the service (NFR-SEC-D01), not testable here.
- That the real REST interface lacks an explicit dead-letter operation, how listing raises delivery counts, and when exactly the service dead-letters (ADR-F040-02).
- Whether the real workflow trigger honours the tracking id (DEC-F040-03): `duplicate: false` never proves a first run; and what a workflow sends onward (ADR-F040-03).
- A second stored copy: with duplicate detection on, a sandbox cannot show one, so the duplicate fixture is expected there as received once.
- What is inside a malformed message that is moved to the held-aside queue: its bytes are not read, so they cannot be class-filtered (they stay inside SYS-020).
- That the Azure roles of §4 are the least that work.

Evidence for these comes only from the sandbox run by a person (NFR-INT-11, CF-21).

## 11. Operations

Payload-free diagnostic per call (`data-model.md` §10). Health through `health()`. Local run book: `runbook.md`; hosted monitoring is F-011's.

## 12. Certification checklist (for a person before any live use, NFR-INT-12; live is out of scope)

- NFR-INT-02 approval for live use of SYS-020; catalogue `status` changed by its owner.
- The catalogue's `data_classes` changed by a person to `[general]` (OI-04 answer), with `SYS020_APPROVED_DATA_CLASSES` changed to match in the same reviewed change (T-DCF-02).
- The record rule of FR-009 re-checked against the client's real ring-fenced scopes (A-02).
- Region recorded (OI-03); permission approved (OI-02); OI-06 values set.
- Every entity created with duplicate detection on; the held-aside queue with `MaxDeliveryCount` 2,000.
- Every enabled workflow listed and approved in ADR-F040-03.
- Every **[Confirm]** fact checked (DEC-F040-09); sandbox contract tests passed (T-SBX-01).

## Sources used

As `plan.md`.
