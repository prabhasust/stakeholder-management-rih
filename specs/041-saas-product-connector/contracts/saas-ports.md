# In-process interfaces: `SaasProductPort` 1.0.0 and the `packages/saas-domain` ports

**Status**: Proposal for G3 (public in-process interfaces, ADR-F041-01). Types as `data-model.md`. All results use F-002's `ConnectorResult<T>` and the shared error categories (`unauthorised`, `forbidden`, `not_found`, `conflict`, `throttled`, `unavailable`, `timeout`, `bad_data`, `duplicate`, `not_allowed`, `log_unavailable`); F-041 adds no category (FR-001).

## `SaasProductPort` (CON-23, `connectors/saas-product/port.ts`)

| Operation | Input | Success | Failures (category / detail) |
|---|---|---|---|
| `sendRecord` | `SaasCallContext`, `{ sendRequestId: UUID; record: OutboundRecord }` | `{ productId: string; repeated: boolean }` (`repeated` = the product answered `200` for a seen `Idempotency-Key`) | `bad_data` / `no_class_approved`, `location_not_approved`, `no_field_passes` (no call made); `unauthorised` (401), `forbidden` (403), `throttled` (429 after retries; carries `retryAfterMilliseconds`), `timeout`, `unavailable` (503, refused connection, breaker open), `bad_data` / `reply_not_contract` |
| `readChangedRecords` | `SaasCallContext`, `{ changedSince: date-time }` | `SaasRecord[]` (every page followed; each `productId` once) | as above, plus `bad_data` / `too_many_pages` (more than 20 pages; DEC-F041-11) |
| `health` | `SaasCallContext` | `{ state: "available" \| "unavailable"; mode; affectedFunctions: string[] }` | never fails; a refused mode is reported `mode: "disabled"` |
| `capabilities` | none | `["sendRecord", "readChangedRecords", "health", "capabilities"]` exactly (Story 6 s6) | — |

`SaasCallContext` = `{ requestContext: RequestContext (F-002); actingAs: "service" }`. There is no user token: SYS-017 acts as the service (FR-002, catalogue `acts_as: "service"`). The service key is read from the `SecretStore` on each call, never passed by the caller.

**Factory** `createSaasProductConnector(settings, secrets, options?)` in `connectors/saas-product/index.ts` is the only place the mode is read. It refuses (throws `ConnectorDisabled` with the reason, payload-free) when: the mode is `live` in a simulation environment; the mode is `sandbox` or `live` and `CON23_PROCESSING_LOCATION` is not exactly `Australia`; a required setting is missing; or `options.testOnlyApprovedDataClasses` is given outside `mode === "simulated"` with `NODE_ENV === "test"` (DEC-F041-03).

## `packages/saas-domain` ports (new shared module)

| Port | Operation | Result |
|---|---|---|
| `SaasSendRequestStore` | `put(request: SendRequest)`, `get(sendRequestId)`, `listPending()` | the stored request; `listPending` returns `state === "pending"` only |
| `SaasWebhookInbox` | `putOnce(delivery: AcceptedDelivery)` | `"stored"` \| `"already_stored"` (keyed by `eventId`) |
| | `listUnprocessed()` | `AcceptedDelivery[]` in `receivedAt` order |
| `SaasWebhookOutcomeStore` | `record(outcome: WebhookOutcome)` | `"recorded"` \| `"already_recorded"` (keyed by `eventId`) |
| | `latestFor(recordId)` | the outcome with the latest `changedAt`, or `undefined` |
| `SourceRecordReader` | `read(caller: { userId }, itemRef)` | `OutboundRecord` or `not_found` |

Domain functions (no HTTP, no connector import: they take the port as an argument, like F-012's jobs):

- `requestSend(deps, { requestedBy, requestIdentifier, sourceItemRef })` → `{ state: "refused", refusalDetail }` or `{ state: "pending", sendRequestId }`. Order: approved list empty → `refused no_class_approved` (nothing read); location → `refused location_not_approved`; source read through `SourceRecordReader` → `not_found`; filter (`outbound-filter.ts` through the port's `previewFilter`) → `refused no_field_passes` or `pending` with `filteredFields` only.
- `deliverPendingSend(deps, request)` → runs the filter and location check again on current settings, then `sendRecord`. Returns an F-012 `ItemOutcome`.
- `acceptDelivery(deps, delivery)` → `putOnce`.
- `processDelivery(deps, delivery)` → `superseded` check, read-back, one outcome; returns an F-012 `ItemOutcome`.

## F-012 jobs (`services/background/src/jobs/`)

| Job id | `connectors` | `identityByConnector` | `collectItems` | `handleItem` |
|---|---|---|---|---|
| `saas-send` | `["CON-23"]` | `{ "CON-23": "service" }` | `SaasSendRequestStore.listPending()` mapped to `WorkItem` `saas-send:<sendRequestId>`. **Creates no item of its own** (FR-012) | `deliverPendingSend` |
| `saas-webhook-readback` | `["CON-23"]` | `{ "CON-23": "service" }` | `SaasWebhookInbox.listUnprocessed()` → `saas-webhook:<eventId>` | `processDelivery` |

Both run on F-012's schedule (simulated `everyMinutes: 1`, Proposal) and can be triggered by the test runner (F-012 `test-runner` caller kind). A run with no item sends nothing.
