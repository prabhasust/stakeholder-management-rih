# Research (Phase 0): Azure Integration Services Connector (F-040)

**Ready for review (G3).** Labels as `plan.md`: **Source** (with ID), **Decision** (a person's, with owner and date), **Proposal** (this plan's; approving G3 confirms the ones marked so), **Assumption**, **Observed** (checked in this checkout on 2026-12-08), **[Confirm]** (a vendor fact a person checks against Microsoft's documentation before the first sandbox run, DEC-F040-09). The spec left no `[NEEDS CLARIFICATION]` marker; every unknown below is either decided here as a Proposal or carried as a named open item with an owner and a gate.

## R-01 Which real interface the connector and the mock copy

- **Decision (Proposal, ADR-F040-01)**: the connector calls two documented HTTPS interfaces of Azure integration services, and the contract `contracts/azure-integration-services.openapi.yaml` copies only the operations it uses:
  1. **Azure Service Bus runtime REST interface** for messaging: *Send Message* (`POST /{entity}/messages`), *Peek-Lock Message* (`POST /{entity}/messages/head?timeout=n`, also on `/{topic}/subscriptions/{subscription}/messages/head` and on the `$DeadLetterQueue` sub-path), *Delete Message* (`DELETE /{entity}/messages/{messageId}/{lockToken}`, "settle as done") and *Unlock Message* (`PUT /{entity}/messages/{messageId}/{lockToken}`, "give back"). Message metadata travels in the `BrokerProperties` header as JSON (`MessageId`, `DeliveryCount`, `LockToken`, `SequenceNumber`, `EnqueuedTimeUtc`, `DeadLetterReason`) **[Confirm]**.
  2. **Azure Logic Apps request trigger** for the workflow call: `POST /workflows/{workflowName}/triggers/manual/paths/invoke`, answered `202 Accepted` with the run reference in the `x-ms-workflow-run-id` header **[Confirm]**.
- **Rationale**: both are plain HTTPS with an Entra ID bearer token, so the connector needs no vendor SDK (no new package, P15, A1 rule 10) and the mock can copy addresses, fields and error format exactly (FR-020, CF-19). The service identity's token audience is per interface (`https://servicebus.azure.net` for messaging; the Logic Apps audience for the trigger **[Confirm]**).
- **Alternatives considered**: (a) the `@azure/service-bus` SDK over AMQP: a new dependency (ADR and G3 change request), and a mock would have to speak AMQP 1.0, which F-002's mock framework does not; rejected. (b) The Logic Apps trigger's shared-access-signature URL: it carries a secret in the address (`sig=`), which the connector would have to hold and could log; rejected in favour of the service identity's token (FR-002, NFR-SEC-A11). (c) Event Grid: not named in SIM §5.17 ("a queue and a topic"); rejected.

## R-02 Message shape and the event kinds (FR-008)

- **Decision (Source Q2, spec feedback 1; names Proposal)**: one hub message, `HubEventMessage`, with exactly six fields: `messageId`, `eventKind`, `recordId`, `eventTime`, `scope`, `sensitivity` (`data-model.md` §2). `eventKind` is one of six values taken from FS-NOT-01 to FS-NOT-04 (FS v1.5 §6.17): `commitment_due_soon`, `commitment_overdue` (FS-NOT-01), `position_submitted_for_approval` (FS-NOT-02), `position_approved`, `position_returned` (FS-NOT-03), `risk_escalated` (FS-NOT-04). FS-NOT-01 and FS-NOT-03 each name two events, so each gives two kinds; no kind is about a person (FS-NOT-05 to FS-NOT-07 excluded, A-06).
- **Mapping to the service** (`data-model.md` §5): `messageId` → `BrokerProperties.MessageId`; the other five fields → the JSON body; `ContentType: application/json`. Nothing else is set.
- **Alternatives considered**: one kind per FS id (four kinds): "commitment overdue" would then not be a kind of its own, which FR-008 requires; rejected.

## R-03 Holding a message aside (FR-004) — the vendor gap

- **Finding [Confirm]**: the Service Bus runtime REST interface has no operation that moves a message to the dead-letter sub-queue with a reason; that operation exists only over AMQP. The service itself dead-letters a message whose delivery count reaches the entity's maximum, with `DeadLetterReason: MaxDeliveryCountExceeded`.
- **Decision (Proposal, ADR-F040-02; Decision on the no-class case, plan feedback 1 B3)**: "too many deliveries" is left to the service. A malformed message is reported at once; it is moved to the held-aside queue (send, then delete) only while a data class is approved, otherwise given back so that the service dead-letters it. Listing locks every item, then unlocks them all, across the three dead-letter sub-queues and the held-aside queue, and returns identifier, reason and source only.
- **Rationale**: only operations the real REST interface has, so the mock copies the service (CF-13, SIM-MCK-09); no send to a system with no approved class (FR-007).
- **Alternatives considered**: in ADR-F040-02.

## R-04 Exactly once to the caller (FR-003)

- **Decision (Proposal, DEC-F040-03)**:
  - **Publish twice with the same identifier**: the service's duplicate detection on `MessageId` keeps one copy. It must be switched on when a person creates each entity (`RequiresDuplicateDetection`, window 10 minutes by default **[Confirm]**); the mock always applies it and records the second send in its request log as `duplicate`. The publish result is `published` both times, which is true (the message is held once).
  - **Second copy or redelivery**: a duplicate is a second **stored** message with the same identifier and its own `SequenceNumber`; a redelivery is the same stored message again (same `SequenceNumber`). `receive` takes `alreadyReceived` (identifiers the caller has **finished** processing, up to 1,000) and `inHand` (identifier and sequence number of copies it still holds). A copy of a finished identifier, or a second copy of one in hand or already in this reply, is deleted and returned under `duplicates`; a redelivery is returned again. The connector keeps no list itself (CF-04).
  - **Settled as done**: Delete removes the message; the service never returns it again.
  - **Workflow called twice with the same identifier**: the workflow call carries `messageId` in the `x-ms-client-tracking-id` header **[Confirm]**; the mock starts no second run for an identifier it has already accepted and answers `202` with the first run reference and `x-srih-duplicate: true`; the connector reports `duplicate`. In sandbox, whether the real trigger honours this is a "cannot prove" item (connector specification §10); the workflow itself must be idempotent (IA-08), recorded in ADR-F040-03's workflow list, and `duplicate: false` does not prove a first run.
- **Alternatives considered**: a de-duplication store in the connector: breaks CF-04 (no state between calls); rejected.

## R-05 Time limit, retry, breaker and request limit (FR-005, NFR-002; OI-06)

- **Decision (test-only values accepted by plan feedback 1, labelled Proposal as Q7 requires; DEC-F040-04; values for SYS-020 are OI-06, tech lead)**:

| Item | Test-only value (Proposal) | Why this value |
|---|---|---|
| Time limit per attempt | 3,000 ms | Below the mock's 10-second slow mode, so the slow-mode test ends each attempt |
| Attempt cap | 3 attempts (1 call and 2 retries) | Small enough that the down-mode test ends within 10 seconds |
| Back-off | waits of 400 then 800 ms (F-002 `calculateRetryDelay` is base 200 × 2^attempt), random jitter of ±20% | IA-09 "back off with random jitter" |
| Retry-After | honoured, in seconds or as an HTTP date (F-002 `parseRetryAfter`); if the wait is longer than the time left in the call budget (12,000 ms), `throttled` at once | IA-09; CR-F013-04 pattern |
| Retried | time-out of an attempt, 429, 502, 503, 504 | IA-09; spec FR-005 |
| Not retried | 400, 401, 403, 404, 410, 413, 500, any other status, a malformed reply, connection refused or reset | IA-09 ("never retry a 4xx other than 429"); 500 and a refused connection not retried as F-019 decided (plan feedback 2 item 2, DEC-F019-15) |
| Circuit breaker | opens after 5 failed calls in a row, for 30,000 ms (the breaker-period test sets 1,000 ms); counts only `timeout`, `unavailable`, `throttled`; a success sets the count to zero | IA-10; F-019 plan feedback 2 item 5 |
| Request limit | 20 calls per fixed one-second window for the whole connector (test-only, CF-07); calls over it wait in the caller's call, never queued in the connector between calls | NFR-PERF-10 headroom measure moves to F-036 (Q7) |

- **Budget scope**: the 12,000 ms budget covers one vendor call with its retries; `receive` and `listHeldAside` take no new lock after it, and a failure part way returns what was already received (`messaging-port.md`).
- **A retried Delete or Unlock** answered 410: success if an earlier attempt got no reply and the lock had not expired; `outcome_unknown` if it had; `conflict` otherwise.
- **Limiter (Observed)**: F-002's `createTargetRateLimiter` throws when no data class is approved. **Decision (plan feedback 1 B2)**: add `createRequestRateLimiter` to `connectors/shared/types.ts` (rate only), with a test; no placeholder class.

- **Rationale**: the spec forbids inventing numbers for SYS-020 (Q7); these values exist only so the tests can run. Every one is a setting (`data-model.md` §8); sandbox refuses to start while `CON22_LIMITS_APPROVED` is not `true`, which a person sets only after OI-06 is answered (DEC-F040-04).
- **Alternatives considered**: F-019's values (20,000 ms attempt): the slow-mode test would then need a different attempt limit from the default; simpler to have one test-only default below 10 s.

## R-06 Sizes and paging

- **Proposal [Confirm]**: largest message body the connector sends: 1,024 bytes (a hub message is about 300 bytes); the Standard tier accepts 256 KB, so 1,024 bytes keeps far inside it; anything larger is `bad_data` before sending. Receive takes 1 to 32 messages per operation (default 10), one Peek-Lock call each, stopping at the first `204 No Content` (empty). List held aside returns up to 50 items per call. The Service Bus REST interface has no paging cursor for receive (IA-13 not applicable); each call reads the head.

## R-07 Identity and permission (FR-002; OI-02)

- **Observed**: the identity mock's `client_credentials` grant knows only CON-01 and issues a Graph token with `Directory.Read.All` (`mocks/identity/oidc-routes.ts`, `token-claims.ts`). **Decision (plan feedback 1 B1, ADR-F040-04)**: CON-22 gets its own client with the messaging and workflow audiences and no directory role; nothing borrows CON-01's.
- **Decision (accepted, DEC-F040-05; approved before sandbox, OI-02)**: CON-22's service identity (a managed identity in hosted environments, CF-05) with **Azure Service Bus Data Sender** and **Azure Service Bus Data Receiver** on the three hub entities and the held-aside queue only, and the **Logic App** run role on the listed workflows only **[Confirm role names]**. These are Azure roles, not Microsoft Graph scopes, so the Graph permission register and `check_graph_scopes.py` are unaffected. Recorded in the connector specification §4 with the reason; approved by the security lead before sandbox (OI-02). In simulated mode the identity mock issues CON-22's app token (`acts_as: service`); the messaging mock accepts nothing else (Q4). In sandbox the caller supplies the token source (DEC-F040-14).

## R-08 Location and mode (FR-010, FR-011)

- **Decision (Proposal, as F-005 and F-019)**: simulated mode passes `Australia` to the data-class filter because the mock runs on loopback on the same machine. Sandbox needs `CON22_PROCESSING_LOCATION` set by a person to one of the four Australian Azure regions (`australiaeast`, `australiasoutheast`, `australiacentral`, `australiacentral2`; architecture §3); the catalogue placeholder `<Australian region>`, an empty value or any other value is refused (Q8). Live is refused by F-002's `selectConnectorMode` in every simulation environment. Because simulated mode skips those checks, its address and token URL must be loopback, as CON-09 requires (**Observed** `LOOPBACK_HOSTS` in `connectors/power-automate/index.ts`; plan feedback 1 B10).

## R-09 Approved data classes until the catalogue records one (FR-007)

- **Observed**: no connector reads the catalogue at run time; each holds its target's approved classes as a constant in `settings.ts` or `limits.ts` (for example `connectors/document-store/settings.ts:26`, `connectors/security-monitoring/limits.ts:32`), and only tests parse the catalogue.
- **Decision (Source FR-007; mechanism Proposal, DEC-F040-06)**: `connectors/azure-integration/settings.ts` holds `SYS020_APPROVED_DATA_CLASSES = []`, the same as the catalogue (`data_classes: []`, line 363), and test T-DCF-02 fails if the constant and the catalogue entry ever differ, so acting on the OI-04 answer (`general` only, compliance owner, 8 December 2026) means a catalogue change by a person and a matching code change in the same reviewed change. With no class approved the connector refuses every publish and workflow call with `forbidden` and the reason `no_approved_data_class: SYS-020` before any network call. Tests that need an approved class pass `testOnlyApprovedClasses` to the factory; the factory accepts it only in simulated mode, it is never read from the environment, and `index.ts`'s environment entry never passes it (T-DCF-03).
- **Alternative considered**: reading the catalogue file at run time: no other connector does, and a hosted service would then ship a governance file; rejected.

## R-10 Seed and pack version (FR-023 to FR-027)

- **Observed**: the pack on this branch is `2.10.0` (`data/synthetic/config/pack.json`), not the `2.5.0` the spec observed on 2026-12-04; 25 seed files; `sys-020.json` holds only the two fault fixtures.
- **Decision (Proposal P-01 of the spec, as F-007 D4; DEC-F040-01)**: base version at plan start `2.10.0` → **`2.11.0`**; the first implement task re-reads the base and raises the minor from what it finds. All 25 seeds re-derived by `npm run generate`.
- **Observed** (kind counts in `data/synthetic/generated/pack.json`, pack 2.10.0): 20 `commitment`, 12 `hub-commitment`, 18 `risk`, 6 `position`, 7 `position-version`. How many are Network at General or Sensitive was not counted in this session (the parse command was not permitted); fewer than 100 records qualify in any case, so one record gives several events.
- **Decision (Proposal, DEC-F040-07)**: the generator adds a new pack item kind, `hub-event-message`, one per event, built from those records by the fixed rules MSB-01 to MSB-09 (`data-model.md` §6): a commitment gives due-soon notices at 7, 3 and 1 days before its due date and overdue notices at 1, 7 and 14 days after it while not completed; a position gives one event per state change of its versions; a risk gives one event per escalation. Events are ordered by time then record identifier and the first 100 are kept. If fewer than 95 result, the build fails naming the shortfall, and the first implement task adds Network commitments to `data/synthetic/config/local-generation-plan.json` (a pack change in the same new version) until 100 result. The items reach `sys-020.json` through `seed-routing.json` like every other seed (SYN-SEED-05). The two fault fixtures are kept and given real-interface forms.
- **G2 condition**: the G2 approval says OI-04 and OI-05 must be answered before any seed is built on the interim Network rule. DEC-F040-02 records how the plan keeps to it.

## R-11 Workflow list (FR-001, FR-017; OI-01)

- **Decision (Proposal, ADR-F040-03)**: `CON22_ENABLED_WORKFLOWS` holds the only workflow names the connector will call; any other name is refused `forbidden` before a call. In simulated mode it holds `srih-sim-event-relay` (synthetic, known to the mock) and the test sets `srih-sim-unknown` to prove `not_found`. For sandbox it is empty until the security lead approves a workflow row in ADR-F040-03 (name, what it sends onward, to whom).

## R-12 Mock port

- **Decision (Proposal, DEC-F040-08)**: the messaging mock listens on loopback HTTPS port **3448** (3444 documents, 3445 and 3446 Outlook, 3447 assistant: architecture §3, **Observed**), started by `npm run start:local` as a part of the started system (F-013).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | G2-approved | `a152ad182385` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `data/synthetic/config/pack.json` (observed only) | Pack 2.10.0 | `508a8c222e9e` |
| `data/synthetic/generated/pack.json` (kind counts, observed only) | Pack 2.10.0 | `7ec89482f97f` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
