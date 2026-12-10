# In-process interfaces: `SaasProductPort` 1.0.0 and the `packages/saas-domain` ports

**Status**: Proposal for G3 (public in-process interfaces, ADR-F041-01). Types as `data-model.md`. All results use F-002's `ConnectorResult<T>` and the shared error categories (`unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`, `not_allowed`, `log_unavailable`); F-041 adds no category (FR-001).

## `SaasProductPort` (CON-23, `connectors/saas-product/port.ts`)

| Operation | Input | Success | Failures (category / detail) |
|---|---|---|---|
| `sendRecord` | `SaasCallContext`, `{ sendRequestId: UUID; requestedBy?: { userId }; record: OutboundRecord }` | `{ productId: string; repeated: boolean }` (`repeated` = the product answered `200` for a seen `Idempotency-Key`) | `bad_data` / `no_class_approved`, `location_not_approved`, `no_field_passes` (no call made); `unauthorised` (401), `forbidden` (403), `not_found` (404), `conflict` (409), `throttled` (data-model §7; carries `retryAfterMilliseconds`), `timeout`, `unavailable` (502/503/504, refused connection, breaker open), `bad_data` / `reply_not_contract`; `not_allowed` / `connector_disabled` |
| `readChangedRecords` | `SaasCallContext`, `{ changedSince: date-time }` | `SaasRecord[]` (every page followed; each `productId` once) | as above (no filter codes), plus `bad_data` / `too_many_pages` (more than 20 pages; DEC-F041-11) |
| `health` | `SaasCallContext` | `{ state: "available" \| "unavailable" \| "unknown"; mode; affectedFunctions: string[] }` | never fails |
| `capabilities` | none | `["sendRecord", "readChangedRecords", "health", "capabilities"]` exactly (Story 6 s6) | — |

**How `health` finds the state**: breaker open → `unavailable`, no call. Otherwise one attempt, no retry, of `GET /saas/records?changedSince=<now>&pageSize=1`: a contract-valid `200` → `available`; `timeout` or `unavailable` → `unavailable`; anything else (`429`, `401`, `403`, a reply failing the contract, no limiter slot), or a disabled connector (no call) → `unknown`. `unknown` is never shown as `available`. `affectedFunctions` names both functions unless the state is `available`. The health probe does not move the breaker.

`SaasCallContext` = `{ requestContext: RequestContext (F-002); actingAs: "service" }`. There is no user token: SYS-017 acts as the service (FR-002, catalogue `acts_as: "service"`). The service key is read from the `SecretStore` on each call, never passed by the caller.

**Factory** `createSaasProductConnector(settings, secrets, options?)` in `connectors/saas-product/index.ts` is the only place the mode is read. It returns a **disabled connector** (it does not throw) when the mode is `live` in a simulation environment, when the mode is `sandbox` or `live` and `CON23_PROCESSING_LOCATION` is not exactly `Australia`, or when a required setting is missing. A disabled connector makes no call: `sendRecord` and `readChangedRecords` return `not_allowed` / `connector_disabled`, its gate refuses `location_not_approved` or `no_class_approved`, `health` reports `mode: "disabled"`, `state: "unknown"`, and one payload-free diagnostic gives the reason. The factory **throws** only for the programming error of giving `options.testOnlyApprovedDataClasses` or `testOnlyProcessingLocation` outside `mode === "simulated"` with `NODE_ENV === "test"` (DEC-F041-03). Both options are functions read on every check.

**One instance**: in the started system the backend-for-frontend and the background service use the same connector instance, so they see one circuit breaker and one rate limit.

**Telemetry** (FR-017, CF-11): for each call the connector gives its `SaasTelemetry` sink one span `saas.call` and three metrics, `saas.calls` (count), `saas.call.duration` (ms) and `saas.call.retries` (count), each labelled with target, operation and outcome; the span also carries duration, retry count and request identifier. No payload, field value or credential. No telemetry package exists in the repository: the simulated sink writes payload-free JSON lines, as the record-store diagnostics do.

## `packages/saas-domain` ports (new shared module)

| Port | Operation | Result |
|---|---|---|
| `SaasSendRequestStore` | `put(request: SendRequest)`, `get(sendRequestId)`, `listPending()` | the stored request; `listPending` returns `state === "pending"` only |
| `SaasWebhookInbox` | `putOnce(delivery: AcceptedDelivery)` | `"stored"` \| `"already_stored"` (keyed by `eventId`) |
| | `listUnprocessed()`, `count()` | `AcceptedDelivery[]` with no outcome, in `receivedAt` order; number ever stored |
| `SaasWebhookOutcomeStore` | `record(outcome: WebhookOutcome)` | `"recorded"` \| `"already_recorded"` (keyed by `eventId`) |
| | `latestFor(recordId)`, `count()` | the **`processed`** outcome with the latest `changedAt`, or `undefined`; number recorded |
| | `has(eventId)` | whether that delivery has an outcome (added at implement, so `listUnprocessed` can ask) |
| `SourceRecordReader` | `read(caller: { userId }, itemRef)` | `OutboundRecord` as that user may see it now, or `not_found` |
| `OutboundGate` (implemented by CON-23) | `checkTarget()` | `ok`, or `location_not_approved` / `no_class_approved` (data-model §3 steps 1, 2) |
| | `filter(record: OutboundRecord, requestedBy?: { userId })` | `{ keptFields, effectiveClasses }`, or `no_field_passes` (steps 4 to 8) |
| `SaasSender` (implemented by CON-23) | `sendRecord`, `readChangedRecords` | as `SaasProductPort` |

`OutboundGate` is not an operation of `SaasProductPort`, whose list stays at four. `sendRecord` and `filter` take a `SendableRecord`, an `OutboundRecord` whose title and date may be absent, so a delivery passes the held fields only (added at implement).

**Whose settings read** (T050): `access.ringFencedScopes` is read from the hub's settings on every check, as the user who asked for the send (P6: no identity with broader access). So `filter` takes `requestedBy`, and `sendRecord`'s input carries it too. With no user, or one whose settings cannot be read, every field counts as `restricted` and nothing is sent. A hosted run needs a way to act for that user at delivery (a hand-off, with the reader of hub records).

Domain functions (no HTTP, no connector import: they take these interfaces as arguments, like F-012's jobs):

- `requestSend(deps, { requestedBy, requestIdentifier, sourceItemRef })` → `{ state: "refused", refusalDetail }`, `not_found`, or `{ state: "pending", sendRequestId }` with `filteredFields` only. Order: data-model §3.
- `deliverPendingSend(deps, request, attempts)` → data-model §4.2, then the result table of §4.3. The call context carries `request.requestIdentifier`. Returns an F-012 `ItemOutcome`.
- `acceptDelivery(deps, delivery)` → `putOnce`.
- `processDelivery(deps, delivery, attempts)` → `superseded` check, read-back, one outcome (data-model §5.4); returns an F-012 `ItemOutcome`.

## F-012 jobs (`services/background/src/jobs/`)

| Job id | `connectors` | `identityByConnector` | `collectItems` | `handleItem` |
|---|---|---|---|---|
| `saas-send` | `["CON-23"]` | `{ "CON-23": "service" }` | `SaasSendRequestStore.listPending()` mapped to `WorkItem` `saas-send:<sendRequestId>`. **Creates no item of its own** (FR-012) | `deliverPendingSend` |
| `saas-webhook-readback` | `["CON-23"]` | `{ "CON-23": "service" }` | `SaasWebhookInbox.listUnprocessed()` → `saas-webhook-readback:<eventId>` | `processDelivery` |

Both run on F-012's schedule (simulated `everyMinutes: 1`, Proposal) and can be triggered by the test runner (F-012 `test-runner` caller kind). A run with no item sends nothing. Both set `alertNamesItem: true`; `saas-send` also implements `onSentBack` (state `pending`) and `onDiscarded` (state `discarded`). Work item values: data-model §4.4.

**Changes to F-012's interfaces** (CR-F041-04, each optional or additive): `JobRunContext.runId`; `Job.alertNamesItem`, `Job.onSentBack`, `Job.onDiscarded`; `SupportAlert.itemRef` (`^[A-Za-z0-9:-]{1,128}$`, class `general`), also added to `specs/012-background-service-and-scheduled/contracts/job-events.schema.json` as version 1.1.0.
