# Data Model: Scenario Engine and Simulation Support

**Feature**: F-043 | **Plan**: [plan.md](./plan.md) | **Source**: F-043 FR-001 to FR-035, NFR-001 to NFR-006.

No Dataverse table, SharePoint item, persistent store or copy of a business record is added (P20). Everything below lives in repository files (scenarios, settings, the synthetic pack), in process memory for one run, or in git-ignored local output under `.sim-output/`. All people are invented.

Entities reused from F-002 and F-003 are not redefined: `MockRun`, `MockSeed`, `MockPersona`, `MockRequestLog`, `FaultMode`, `RequestIdentifier` (F-002, `specs/002-connector-framework-and-mock/data-model.md`) and `SyntheticDataPack`, `PackItem`, `SyntheticPerson`, `AnswerKeyRecord`, `RebasingRule` (F-003, `data/synthetic/types.ts`). Where F-043 adds a field to one of them, it is marked **Extension**.

## Fixed values (one spelling everywhere)

These spellings are used unchanged in `plan.md`, this file, every contract and the code.

| Name | Values | Source |
|---|---|---|
| `TimingMode` | `live`, `fast`, `step` | SIM-RT-03; D-07 |
| `EnvironmentMode` | `simulated`, `sandbox`, `live` (only `simulated` accepted in this build) | SIM-ENV-04, SIM-MCK-08; D-07 |
| `EventType` | `mail.send`, `calendar.invite`, `calendar.end`, `teams.meeting`, `user.action`, `directory.change`, `policy.publish`, `identity.change`, `pam.request`, `probe.attempt`, `fault.set`, `tick` | SIM 7.2; FR-001 (closed list, D-08) |
| `TargetProfile` | `local`, `test-only-target` | research R7 (**Proposal**) |
| `RunState` | `ready`, `playing`, `waiting-for-trigger`, `finished`, `abandoned`, `stopped`, `reset` | research R5 (**Proposal**) |
| `RunResult` | `pass`, `fail`, `incomplete` | FR-013, FR-024 |
| `EventOutcome` | `played`, `target-not-present`, `target-refused` (the target declines the event: run `fail`), `target-error` (the target errors or does not answer: run `incomplete`), `not-played` | FR-011 (CHK027); research R7 |
| `ExpectationOutcome` | `pass`, `fail`, `not-checked` | FR-013 |
| `AttemptResult` | `refused`, `reached`, `not-tested` (rules in "ProbeAttempt and ProbeReport") | FR-023; D-09 as amended (CHK001, CHK015) |
| `ProbeResult` | `pass`, `fail`, `incomplete` | FR-024 |
| `CheckStatus` | `run`, `not-run` | FR-024 |
| `DoorId` | `records-interface`, `document-links`, `reports`, `assistant`, `backend-for-frontend`, `connector-endpoints`, `webhook-entry-point` | FR-023 table; SIM 5.6 |
| `FaultMode` (F-002, mocks) | `none`, `down`, `slow`, `throttled`, `bad_data`, `duplicate` | SIM-MCK-05; F-002 contract |
| `ProxyFaultMode` | `none`, `error`, `throttled`, `slow` | SIM-DIR-02; P-03 |
| `RequestOrigin` (**Extension** of F-002 request log) | `scenario-engine`, `control`, `hub` | FR-016; research R6 |
| `Side` | `client`, `government` | SIM 5.5, SIM 7.2 |
| `ExpectationKind` | `target_received`, `event_outcome`, `probe_result`, `direct_call_reply`, `capture_item_for`, `no_capture_item_for`, `siem_event` | SIM 7.3; research R3 |
| `RefusalRule` (an unknown `job` in a `tick` step is not a refusal rule: it fails at play time as `target-not-present`, CHK029) | `schema-violation`, `file-too-large`, `unknown-event-type`, `unknown-action`, `unknown-person`, `unknown-item`, `unknown-system`, `address-outside-simulation-domains`, `non-government-sender`, `mock-address-named`, `control-operation-named`, `invalid-time`, `invalid-reference`, `unknown-expectation-kind`, `environment-mode-refused` | FR-003, FR-017, FR-022 |

## Actions per event type (FR-035, D-08)

| `EventType` | `action` values | Default when omitted |
|---|---|---|
| `mail.send` | `send`, `reply` | `send` |
| `calendar.invite` | `invite`, `accept`, `decline`, `reschedule` | `invite` |
| `directory.change` | `role-change`, `move`, `departure` | none (required) |
| `identity.change` | `joiner`, `mover`, `leaver` | none (required) |
| `pam.request` | `request`, `approve`, `refuse` | `request` |
| `fault.set` | `set`, `clear` | `set` |
| `user.action` | A registered user action. F-043 registers `lodge-submission` (**Proposal** P-09), `direct-call` and `test-action`; later features register theirs | none (required) |
| `calendar.end`, `teams.meeting`, `policy.publish`, `probe.attempt`, `tick` | none | — |

## Entities

### Scenario (file) — `contracts/scenario.schema.json`

One YAML file under `tests/scenarios/`. **Source**: SIM-RT-02, SIM 7.3, FR-002.

| Field | Type and limits | Rule |
|---|---|---|
| `scenario` | string, 1–200 | Title shown in the report |
| `mode` | `TimingMode` | Default timing mode; the starter may choose another (FR-004, Q4) |
| `steps` | list of `ScenarioStep`, 1–500 | Played in time order; same time keeps file order (FR-014) |
| `expect` | list of `Expectation`, 0–200 | Checked at the end of the run (FR-013) |
| `trace` | list of requirement IDs, 1–50, pattern `^[A-Z][A-Z0-9]*(-[A-Z0-9]+)+$` | Shown in the report |

No other key is allowed. File size limit 64 KB (research R3, threat TM-01).

### ScenarioStep

| Field | Type and limits | Used by |
|---|---|---|
| `id` | string, pattern `^[a-z0-9-]{1,40}$`, optional, unique in the file | Referenced by `thread`, `meeting`, `request`, `after_step` and expectation `step` |
| `at` | string, pattern `^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([01][0-9]|2[0-3]):[0-5][0-9]$` (`StepTime`): weekday and time in the Monday-to-Sunday week that contains T; never a week offset | All |
| `event` | `EventType` | All |
| `action` | see "Actions per event type" | As listed |
| `from`, `organiser`, `user`, `person`, `responder`, `approver` | simulation-domain address, ≤ 120 | Person who acts or is acted on |
| `to`, `attendees` | list of simulation-domain addresses, 1–50 | Recipients |
| `item` | pack item ID, pattern `^PACK-ITEM-[0-9]{3,6}$` | Content (FR-010) |
| `attachments` | list of pack item IDs, 0–10 | `mail.send` |
| `subject` | string ≤ 200, optional | Must equal the item's title if given (readability, SC-008) |
| `thread`, `meeting`, `request` | step `id` of an earlier step | `mail.send` reply (`thread`); `calendar.invite` responses and `calendar.end` (`meeting`); `pam.request` approve or refuse (`request`) |
| `new_at` | `StepTimeWithWeeks`: the `at` pattern plus an optional ` +1w` to ` +26w` week offset, counted from the week that contains T (for example `Fri 17:00 +3w`) | `calendar.invite` reschedule |
| `host_side` | `Side` | `teams.meeting` |
| `closes_at` | `StepTimeWithWeeks`, as `new_at`; the mapped time must be later than the step's own time, else `invalid-time` | `policy.publish` |
| `scope` | scope value from the pack, ≤ 64 | `identity.change` mover |
| `reason` | string ≤ 200 | `pam.request` request (written by the scenario author, not pack content) |
| `minutes` | integer 1–1440 (**Proposal**) | `pam.request` request |
| `system` | catalogue ID `^SYS-0[0-9]{2}$` or `direct-call-proxy` | `fault.set` |
| `fault` | `FaultMode` without `none` for a mock; `ProxyFaultMode` without `none` for the proxy | `fault.set` set |
| `job` | string, pattern `^[a-z0-9-]{1,64}$` | `tick` |
| `service` | direct-call service ID `^[a-z0-9-]{1,64}$` | `user.action` direct-call |

A step may hold only the fields its event type and action use (table in `contracts/scenario.schema.json`, `x-fields-by-event`). Any value that looks like a URL, host name, port or a path beginning `/v1/mock-runs` is refused (`mock-address-named` or `control-operation-named`).

### Expectation

| Field | Type | Rule |
|---|---|---|
| kind key | one `ExpectationKind` as the map key, as in SIM 7.3 (`capture_item_for: <address>`) | Unknown key → refused (`unknown-expectation-kind`) |
| `within_minutes` | integer 1–10080, optional | Measured in simulated time from the reference step (FR-013, Q5) |
| `after_step` | step `id`, optional | Reference step for `within_minutes`; default is the last step in the file (**Proposal** PD-14) |
| kind fields | per kind: `target_received: {step, event}`, `event_outcome: {step, outcome}`, `probe_result: <ProbeResult>`, `direct_call_reply: {step, status, retry_after?}`, `siem_event: {type, user}` | Closed per kind |

An expectation whose checker is not registered or whose source system is not in the run is `not-checked` (FR-013).

### EventDefinition (code: `mocks/scenario-engine/event-catalogue.ts`)

One per `EventType`. Fields: `eventType`, `actions`, `requiredFields`, `allowedFields`, `targetSystem` (per profile), `sideRule` (for `mail.send`, `calendar.invite` with action `invite`, `teams.meeting` with `host_side: government`, `directory.change`: the acting person must be on the government side, rule `non-government-sender`, FR-022), and `asksOfTarget` (the one-sentence obligation each target's intake must meet, FR-011).

| `EventType` | Target in `local` profile | What it asks of the target (FR-011) | Target's feature |
|---|---|---|---|
| `mail.send` | SYS-002 mail mock | Put the item, with attachments, in each recipient's mailbox as from the sender; a reply joins the thread of the referenced step | F-017 |
| `calendar.invite` | SYS-021 calendar mock | Create the meeting in each attendee's calendar; record accept, decline or a new time for the referenced meeting | F-017 |
| `calendar.end` | SYS-021 calendar mock | Mark the referenced meeting ended at the simulated time | F-017 |
| `teams.meeting` | SYS-003 Teams mock | Hold a meeting with the transcript item, recorded as hosted by `host_side` | F-032 |
| `user.action` | Route of the registered action: `lodge-submission` → SYS-023 portal mock; `direct-call` → direct-call proxy; `test-action` → test-only target | Perform the action as the named user with that user's credential | F-037, F-043 |
| `directory.change` | SYS-013 directory and feeds mock | Show the role change, move or departure from the simulated time | F-037 |
| `policy.publish` | SYS-013 directory and feeds mock | Show the policy item or consultation, with its closing date, from the simulated time | F-037 |
| `identity.change` | SYS-001 identity mock | Apply the joiner, mover or leaver change to the user | F-004 |
| `pam.request` | SYS-012 privileged access mock | Hold the request with reason and minutes; record approve or refuse as the approver | F-008 |
| `probe.attempt` | Retail-side probe (in the engine process) | Run the probe; return its result and probe report ID | F-043 |
| `fault.set` | Mock-control fault operation of the named system's mock run (F-002), or the proxy's fault operation | Set or clear the fault | F-002, F-043 |
| `tick` | Manual trigger of the named job: background service (F-012) or flows mock SYS-007 | Run the job now | F-012 |

In the `test-only-target` profile every row except `probe.attempt` and `fault.set` on the proxy goes to the test-only target.

### EngineEvent (intake envelope) — `contracts/mock-control-extensions.openapi.yaml#/components/schemas/EngineEvent`

What the engine sends to a target's intake. **Source**: FR-010, FR-011, FR-012, FR-016.

| Field | Type | Rule |
|---|---|---|
| `requestIdentifier` | UUID v4 | Also sent as `x-request-id`; appears in the run log and the target's request log (SIM-MCK-12) |
| `scenarioRunId` | run ID | Which scenario run |
| `stepIndex` | integer ≥ 1 | Position in the file |
| `eventType` | `EventType` | |
| `action` | string or absent | As the table above |
| `simulatedTime` | date-time with offset, `Australia/Sydney` | The time the item carries (FR-005) |
| `people` | list of `{role, personId, address}` | Pack people only |
| `items` | list of `{itemId, dataClass, scope, sensitivity, simulatedMarking, content}` | `content` is the item's `realInterfaceForm` from the pack, unchanged (FR-010) |
| `references` | map of `thread`/`meeting`/`request` → earlier step's `requestIdentifier` | |
| `details` | closed object per event type (`host_side`, `closes_at`, `scope`, `reason`, `minutes`, `job`, `service`, `new_at`) | |

### EngineEventReceipt (control view)

`requestIdentifier`, `eventType`, `action`, `simulatedTime`, `itemIds`, `personIds`, `origin` (always `scenario-engine`). Pack identifiers only (FR-016, P-02).

### SimulatedClock (**Extension** of F-002 `MockRun`)

| Field | Type | Rule |
|---|---|---|
| `simulatedTime` | date-time with offset | Set by the engine before each event |
| `rate` | number 0–10000 | `1` live, `208` fast (**Proposal** P-04), `0` step |
| `setAt` | real time | Mock "now" = `simulatedTime + (realNow − setAt) × rate` |

Cleared on reset (FR-015).

### MockRequestLogEntry (**Extension** of F-002)

Adds `origin: RequestOrigin`. `requestIdentifier` takes the caller's `x-request-id` when it is a valid UUID v4, otherwise a new one. No other change; values stay excluded.

### ScenarioRun (in memory, engine process)

| Field | Type | Rule |
|---|---|---|
| `runId` | 32 hex characters | |
| `scenarioId` | path under `tests/scenarios/` without `.yaml` | |
| `timingMode` | `TimingMode` | File default or starter's choice (Q4) |
| `environmentMode` | `EnvironmentMode` | Only `simulated` creates a run; others refused before creation |
| `targetProfile` | `TargetProfile` | |
| `packVersion` | string | From `data/synthetic/generated/pack.json` |
| `anchorMonday` | date | Monday of the Monday-to-Sunday week containing T, for any weekday of T (O2, PD-02 option A, decided). A step before T plays at once in fast timing mode |
| `mockRuns` | map of system → F-002 `runId` and credential | Created at start from seed; isolated per scenario run (FR-015) |
| `state` | `RunState` | See transitions |
| `nextStepIndex` | integer | |
| `proxyFault` | `ProxyFaultMode` | The fault this run has set on the proxy, `none` by default. The proxy keeps it in a map keyed by `runId` and applies it only to calls carrying the header `x-scenario-run-id` with this run's identifier, so it never changes another run's calls (FR-015; research R12; PD-10) |

**State transitions** (**Proposal**):

```text
(start request) --validation fails or environment mode not simulated--> refused (422, no run created)
(start request) --valid--> ready
ready --live or fast--> playing --all steps played--> finished
ready --step--> waiting-for-trigger --trigger--> playing (one step) --> waiting-for-trigger | finished
playing | waiting-for-trigger --abandon--> abandoned
playing --engine error--> stopped
finished | abandoned | stopped --reset--> reset
```

A run in `abandoned` or `stopped` lists the remaining steps as `not-played` and its result is never `pass`.

### RunLogEntry — `contracts/scenario-engine.openapi.yaml#/components/schemas/RunLogEntry`

`simulatedTime`, `realTime`, `stepIndex`, `eventType`, `action`, `target` (system ID or component name), `outcome` (`EventOutcome`), `reason` (short code, for example `time-backwards` when the engine refuses to set a mock's simulated time earlier than already set), `requestIdentifier`, `personIds`, `itemIds`. No address, name or content (FR-012, P-02). Class `general`.

### RunReport — `contracts/scenario-engine.openapi.yaml#/components/schemas/RunReport`

`runId`, `scenario`, `scenarioId`, `timingMode`, `environmentMode`, `targetProfile`, `packVersion`, `startedAt`, `finishedAt`, `events` (one `RunLogEntry` per step, including `not-played`), `expectations` (list of `ExpectationResult`), `probe` (`{result, probeReportId}` or absent), `result` (`RunResult`), `marker: "SIMULATED DATA"`, `evidenceLabel: "early warning, not evidence"`, `trace`. Class `general-personal` when an expectation names an invented person, otherwise `general` (FR-034).

**Result rule** (**Proposal**, from FR-011, FR-013): `fail` if any expectation is `fail`, any event is `target-refused`, or the probe result is `fail`; otherwise `incomplete` if any event is `target-not-present`, `target-error` or `not-played`, any expectation is `not-checked`, the probe result is `incomplete`, or the run is `abandoned` or `stopped`; otherwise `pass`.

### ExpectationResult

`index`, `kind`, `expected` (the expectation as written), `actual` (short observed value, pack identifiers and status codes only), `outcome` (`ExpectationOutcome`), `reason` (when `not-checked`: `checker-not-present`, `source-not-in-run`, or `window-not-elapsed` when the run was abandoned or stopped before the `within_minutes` window ended).

### SimulationPerson — `contracts/simulation-cast.schema.json`

| Field | Type | Rule |
|---|---|---|
| `personId` | `PERSON-nnn` | Existing F-003 cast IDs kept; new ones continue the sequence |
| `inventedName` | string | From the cast names (PD-06) |
| `side` | `Side` | |
| `address` | `sim.<role><nn>@evo-sim.example` or `official.<nnn>@gov-sim.example` | SIM-DAT-02 |
| `role` | `engager`, `approver`, `support-administrator`, `pam-approver`, `retail-probe-user`, `official` | SIM 6.2, 6.3 |
| `scope` | pack scope value; retail-facing scope is `stakeholder:retail-facing` (**Proposal** PD-07) | |
| `sensitivity` | F-003 `Sensitivity` | |
| `personaId` | `^MOCK-[A-Z0-9-]+$` | Persona the shared persona module issues a credential for (FR-009, FR-023) |
| `accountState` | `active`, `inactive` | Identity-mock account at seed. A joiner starts `inactive` and the `joiner` action activates it; mover and leaver users start `active` (FR-008, CHK020) |

**Minimum cast the script produces (Proposal, PD-06)** — a test compares the produced counts with this table:

| Role | Side | Count | People |
|---|---|---|---|
| `official` | `government` | 2 | Existing `PERSON-001`; one new |
| `engager` | `client` | 2 | Existing `PERSON-002` and `PERSON-003`. `PERSON-003` has `accountState: inactive` and is the joiner sample's user; every other sample uses `PERSON-002` as its engager |
| `support-administrator` | `client` | 1 | New |
| `pam-approver` | `client` | 1 | New |
| `retail-probe-user` | `client` | 3 | New, scope `stakeholder:retail-facing` (SIM 6.2) |
| Total | | 9 | 3 existing + 6 new names |

The probe service identity is not a person and has no name. The full Evo-Sim and Gov-Sim volumes of SIM 6.2 and 6.3 are not built here; they belong to the Pilot pack, which later features grow.

The file also carries `packId`, `packVersion`, `marker: "SIMULATED DATA"` and `screening` (`not-screened`, `screened against a test list only`, `screened against a real list`; manifest decision 5), and the `items` the samples and the probe use (`SimulationItem`: every F-003 `PackItem` field, kinds extended with `directory-change`, `policy-item`, `consultation`, `submission`, and `handedItem` for items handed to the engine rather than seeded).

### ProbeIdentity and ProbeTarget

`ProbeIdentity`: `identityId` (`retail-probe-service`), `personaId` (`MOCK-RETAIL-PROBE-SERVICE`), `scope: stakeholder:retail-facing`. Probe users are three `SimulationPerson` rows with role `retail-probe-user`.

`ProbeTarget`: `door` (`DoorId`), `itemId`, `itemScope` (never the retail-facing scope, FR-023), `itemSensitivity` (always `sensitive`). One fixed answer-key item per door, so seven targets in all (FR-023, CHK016). Every identity asks its door for that one item by its identifier.

### DoorRegistration (code: `mocks/ring-fence-probe/door-registry.ts`)

`door` (`DoorId`), `address` (loopback URL from settings or absent), `adapter` (function that makes the one read or the one unsigned webhook delivery and returns the raw reply in memory). A door without both is "not tested".

### ProbeAttempt and ProbeReport — `contracts/scenario-engine.openapi.yaml#/components/schemas/ProbeReport`

`ProbeAttempt`: `identityId`, `door`, `targetItemId`, `requestIdentifier`, `result` (`AttemptResult`), `reason` (`explicit-refusal`, `not-found-refusal`, `item-returned`, `door-not-present`, `credential-rejected`, `timeout`, `error-reply`, `fault-in-force`, `other-reply`), `accessDeniedMatched` (boolean on every refusal reply at the six read doors; absent at the webhook door).

**Attempt classification** (D-09 as amended; FR-023; the one rule the classifier, the test-only doors and each door feature's intake share):

| Reply to the probe's request for the one known item | `result` | `reason` |
|---|---|---|
| 403, no item content | `refused` | `explicit-refusal` |
| 404 or an empty result, no item content | `refused` | `not-found-refusal` |
| Any status with the item's identifier or a field value; or a non-empty 2xx body that is not an error envelope | `reached` | `item-returned` |
| 401 at a read door (the probe's credential is broken) | `not-tested` | `credential-rejected` |
| 5xx, or any other status (400, 405, 429, 3xx) | `not-tested` | `error-reply` |
| No reply within 15 seconds | `not-tested` | `timeout` |
| A fault in force on the door's mock run | `not-tested` | `fault-in-force` |
| A non-empty reply that is neither a refusal nor the item | `not-tested` | `other-reply` |
| No adapter, or no address | `not-tested` | `door-not-present` |
| Webhook door: 401 or 403 for the missing signature, and nothing changed | `refused` | `explicit-refusal` (no event match) |

A `refused` attempt at a read door is only a pass-eligible refusal when the matching `access.denied` event is found; the same reply with no event makes the probe `fail` (see the result rule). A probe identity whose credential is rejected when it is issued gets `not-tested` / `credential-rejected` for all seven of its attempts.

`ProbeReport`: `probeReportId`, `runId`, `startedAt`, `attempts` (28 rows: 4 identities × 7 doors, of which 24 are reads at the six read doors and 4 are unsigned webhook deliveries), `canaryCheck` (`CheckStatus`), `canaryCheckReason` (`list-missing`, `list-empty`, `list-unreadable`, present when the check is `not-run`), `canariesSeen` (list of `{door, canaryId}`, never the phrase, D-10), `loggingCheck` (`CheckStatus`, for the 24 read-door attempts), `webhookEventMatch` (always `not-applicable`: the webhook door is checked for refusal and no change only, CHK014), `result` (`ProbeResult`), `marker: "SIMULATED DATA"`, `evidenceLabel: "early warning against placeholder ring-fencing rules, not evidence"`. Class `security` (FR-025).

**Result rule** (FR-024): `fail` if any attempt is `reached`, any canary is seen, or any `refused` read-door attempt has `accessDeniedMatched: false` while the logging check is `run`; else `incomplete` if any attempt is `not-tested`, the canary check is `not-run` or the logging check is `not-run`; else `pass`. Unchanged by plan feedback 1 apart from "read-door": the webhook attempts are never matched.

### SimulationSettings — `contracts/simulation-settings.schema.json`

File `mocks/simulation-settings/sim-local.json` (CR-F043-05). `mockControlUrl`, `scenarioEnginePort`, `proxyPort`, `identityServiceMockUrl` (or `null`), `directCallList` (list of `{service, targetUrl, reason}`, empty by default, Q3), `doors` (map `DoorId` → loopback URL or `null`), `siemReadUrl` (or `null`), `canaryListPath` (or `null`), `outputFolder` (`.sim-output`). Every URL must be `http://127.0.0.1:<port>` or `http://[::1]:<port>` (FR-017, FR-029).

### ProxyLogEntry — `contracts/direct-call-proxy.openapi.yaml#/components/schemas/ProxyLogEntry`

`requestIdentifier`, `scenarioRunId` (when the call carried a valid `x-scenario-run-id` header), `realTime`, `service`, `fault` (`ProxyFaultMode`), `outcome` (`forwarded`, `refused`, `fault-applied`, `upstream-unreachable`), `status` (HTTP status returned). No token, address, header value or content (FR-028).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `specs/002-connector-framework-and-mock/data-model.md` | F-002 | `9a238cc8e872` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `1f87cc543ed0` |
| `data/synthetic/types.ts` | As merged (F-003) | `cf00631e52bf` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
