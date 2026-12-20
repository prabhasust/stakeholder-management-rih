# In-process contracts (F-039): DynamicsPort 1.0.0, PortalSubmissionsPort 1.0.0, Power App reply filter 1.0.0, job `portal-submission-read`

**Ready for review.** Proposal for G3. These are TypeScript interfaces, not network contracts. Types are listed in `data-model.md` §4. Names are as in `data-model.md` §1. Every operation returns F-002's `ConnectorResult<T>`. A failure carries one of the nine shared categories and nothing else (FR-010).

## Common to the three connectors (FR-010 to FR-013)

| Member | Behaviour |
|---|---|
| `health(): Promise<{ state: "available" \| "unavailable" \| "unknown"; mode: "simulated" \| "sandbox" \| "live" \| "disabled" }>` | A disabled connector answers `{ unknown, disabled }` with **no** call. CON-19: one `GET accounts?$top=1` as the user only when a user context is given, otherwise `unknown`. CON-21: one `GET …?$top=1` with its own token. CON-20: no call. `available` while the catalogue view allows it |
| `capabilities(): { operations: string[]; actsAs: "signed-in user" \| "service" }` | CON-19 `["listAccounts","readAccount","listContacts","readContact"]`, signed-in user. CON-21 `["readNewSubmissions","readSubmission"]`, service. CON-20 `["callAppAction"]` plus the four `AppActionId`s, signed-in user |
| Factory | `createDynamicsConnector(settings, options?)`, `createPowerPagesConnector(settings, options?)`, `createPowerAppsDoor(settings, options?)`. `options.testOnlyCatalogueEntry` is refused unless `mode === "simulated"` and `NODE_ENV === "test"` (DEC-F039-03). Each `…FromEnvironment()` entry never passes it |
| Mode | One setting per connector (`CON19_MODE`, `CON20_MODE`, `CON21_MODE`); `live` is refused by F-002 `selectConnectorMode`, and `start-system.ts` refuses any `CONnn_MODE` that is not `simulated` (FR-012) |

## DynamicsPort 1.0.0 (CON-19; `connectors/dynamics-365/port.ts`)

```ts
interface DynamicsCallContext {
  identity: ConnectorIdentity;      // must be "signed-in"; a service identity is refused `unauthorised` before any request
  userToken: string;                // the user's own delegated token, 1 to 8,192 characters; never logged or kept
  requestContext: RequestContext;   // F-002; requestIdentifier sent as x-ms-client-request-id (FR-014)
}
interface DynamicsPort {
  listAccounts(ctx: DynamicsCallContext, page: { pageSize?: number; pageToken?: string }): Promise<ConnectorResult<DynamicsPage<DynamicsAccount>>>;
  readAccount(ctx: DynamicsCallContext, accountId: string): Promise<ConnectorResult<DynamicsAccount>>;
  listContacts(ctx: DynamicsCallContext, page: { pageSize?: number; pageToken?: string }): Promise<ConnectorResult<DynamicsPage<DynamicsContact>>>;
  readContact(ctx: DynamicsCallContext, contactId: string): Promise<ConnectorResult<DynamicsContact>>;
}
```

- The port has no record-type parameter and no write method. Any other request cannot be expressed. The BFF has no route for it (FR-001, Story 1 sc. 3).
- `pageToken` is an opaque, signed (HMAC with a per-process key) wrapper of the same-origin `@odata.nextLink`. A token that does not verify gives `bad_data`, and no call is made.
- **401** from the target gives `unauthorised`, and the connector does not retry with any identity (edge case). **403** gives `forbidden`. **404** gives `not_found`. **429, 502, 503, 504 and a time-out** are retried (data-model §7). **400** gives `bad_data`. **500** gives `unavailable` with no retry. A reply that fails the contract gives `bad_data`.
- An empty result is a success with `items: []`. It is never `not_found` (FR-002 edge case).

## PortalSubmissionsPort 1.0.0 (CON-21; `connectors/power-pages/port.ts`)

```ts
interface PortalCallContext { requestContext: RequestContext }   // no user; CON-21's own service token is taken inside
interface PortalSubmissionsPort {
  readNewSubmissions(ctx: PortalCallContext, handedOn: HandedOnSubmissions): Promise<ConnectorResult<SubmissionReadResult>>;
  readSubmission(ctx: PortalCallContext, submissionId: string): Promise<ConnectorResult<PortalSubmission>>;
}
interface HandedOnSubmissions { has(id: string): boolean; addAll(ids: string[]): void; count(): number }
```

- `readNewSubmissions` follows research R-09. Each id is handed on once: those in `handedOn` and duplicates in this read are skipped and counted in `duplicatesSkipped`. Items that fail the contract go to `rejected` and are not added. The good items' ids are added **before** the result is returned. After a part failure the result holds what was read so far and `interruptedBy`. With nothing read, it is the failure itself.
- `readSubmission` does not add to `handedOn`. It reads one submission for a test or a support check.
- There is no write, reply, send or delete. The HTTP client has GET only (FR-007, FR-009).

## Power App door (CON-20; `connectors/power-apps/`)

```ts
type CallerApplication = "web-app" | "power-app" | "unknown";          // services/bff/src/auth/caller-application.ts
function callerApplicationOf(azp: string | undefined, settings): CallerApplication;
function isOfferedAction(actionId: string): actionId is AppActionId;  // connectors/power-apps/offered-actions.ts
function filterAppReply(input: {
  records: { scope: string; sensitivity: string; fields: Record<string, unknown>; maskedFields: string[] }[];
  fieldClasses: Record<string, string>;            // built by the BFF from the canonical model's x-data-class
  ringFencedScopes: readonly string[];             // current access.ringFencedScopes
  catalogueEntry: { dataClasses: string[]; residency: string | undefined };
}): { items: Record<string, unknown>[]; heldBack: "no_class_approved" | "location_not_approved" | null };
```

- `filterAppReply` is pure and applies PAR-01 to PAR-06 in order (data-model §3.3). It returns nothing for a record with no field left, and no count.
- The BFF handler for `/api/v1/app-actions/{actionId}`:
  1. Checks the caller application (`power-app`).
  2. Checks that the action is offered.
  3. Calls the reused web-app read handler **as the same user**, with the request id.
  4. Passes the result through `filterAppReply` with the catalogue entry read now and the access settings read now.

  It keeps nothing.

## Job `portal-submission-read` (F-012 `Job`; `services/background/src/jobs/portal-submission-read.ts`)

| Item | Value |
|---|---|
| Trigger | `test-runner` and the job-control route only. **No schedule** (FR-007, Q5) |
| Identity | CON-21's service identity, taken inside the connector |
| Request id | Created by the job run (`createRequestContext()`), so it starts at the background service (FR-014) |
| Work | One call of `readNewSubmissions` with the in-memory `HandedOnSubmissions` |
| Run result | `{ handedOn: n, rejected: n, duplicatesSkipped: n, interruptedBy }`. Counts only, no content |
| Disabled connector | The run ends `refused`, naming `location_not_approved`. No call is made |

## Versioning

A breaking change to any interface here is a new major version and a change request (IA-14).
