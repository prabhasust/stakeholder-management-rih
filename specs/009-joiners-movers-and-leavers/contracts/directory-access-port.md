# In-process interfaces — F-009 (contract before code, P5)

TypeScript signatures that tasks implement. Names match `data-model.md`. Every function is pure, or reaches the
outside only through the ports named here. No vendor SDK outside `connectors/` (IA-02).

## 1. CON-01 addition (`connectors/entra-directory/index.ts`)

```ts
export interface DirectoryMemberAccount { objectId: string; accountEnabled: boolean }   // no name, no address

export interface DirectoryConnector {
  // … F-004's listUsers, listGroups, listGroupMembers unchanged …
  /** GET /groups/{id}/members?$select=id,accountEnabled, all pages. All or nothing: a failure returns no partial list.
   *  Refuses (category "forbidden", no request sent) a group id in `refusedGroupIds` — the support group (Q7). */
  listGroupMemberAccounts(groupObjectId: string, context: RequestContext): Promise<ConnectorResult<DirectoryMemberAccount[]>>;
  /** GET /users/{id}?$select=id,accountEnabled. Used only for a user who was in the previous record and is absent
   *  from every pick-up group in this run (data-model §1, disabled accounts kept). 404 → category "not_found". */
  getUserAccount(userObjectId: string, context: RequestContext): Promise<ConnectorResult<DirectoryMemberAccount>>;
}

export interface DirectoryConnectorSettings {
  // … F-004 fields unchanged …
  refusedGroupIds: readonly string[];   // new; F-008 supportGroupId
}
```

Errors use F-002's categories (`unauthorised | forbidden | not_found | conflict | throttled | unavailable | timeout |
bad_data | duplicate`). Retries use F-002's `retryConnectorCall`: **only `timeout | unavailable | throttled`** (a
time-out, 429, 503 or 504), with back-off honouring `Retry-After`, capped by `retryLimit`. **`bad_data` (502) is
reported, not retried.** The profile schema (`retryLimit`), this port and the CON-01 delta (§7) say the same (plan
feedback 1, item 8). There is no write operation, and a structural test checks that.

## 2. Directory pick-up (`services/bff/src/directory-access/`)

```ts
export interface HubClock { now(): Date }

export interface MembershipEntry { directoryObjectId: string; accountEnabled: boolean; groupIds: ReadonlySet<string>; groupSeenAt: ReadonlyMap<string, Date> }
export interface MembershipRecord { readAt: Date | undefined; entries: ReadonlyMap<string, MembershipEntry> }

export type PickupRunResult =
  /** readAt = startedAt: the clock is read once, BEFORE the first group request (data-model §1). */
  | { kind: "succeeded"; startedAt: Date; readAt: Date; finishedAt: Date; changes: AccessChange[]; groupsRead: number; usersSeen: number; disabledKept: number }
  | { kind: "failed"; startedAt: Date; category: ConnectorErrorCategory; groupsRead: number };

export interface DirectoryPickup {
  /** One read of every pick-up group. Never runs twice at once; a second call while running returns the running one.
   *  Takes startedAt = clock.now() before any request; on success the record's readAt and health's lastSuccessAt
   *  are startedAt, and new memberships' groupSeenAt is finishedAt. */
  runNow(): Promise<PickupRunResult>;
  /** Starts the read timer (anchor + n × everyMinutes on the hub clock) and runs once at start. */
  start(): void;
  /** Stops the read timer only. The health timer (§5) keeps running. */
  stop(): void;
  record(): MembershipRecord;
}

export function createDirectoryPickup(deps: {
  directory: Pick<DirectoryConnector, "listGroupMemberAccounts" | "getUserAccount">;
  settings: DirectoryPickupSettings;          // data-model §7
  clock: HubClock;
  events: AccessChangeEvents;                 // §4
  health: PickupHealth;                       // §5
  log: (line: PickupLogLine) => void;         // counts and categories only, no ids of people
}): DirectoryPickup;

/** Pure. Every difference between two successful reads (data-model §5). */
export function diffMemberships(previous: MembershipRecord, next: MembershipRecord, observedAt: Date): AccessChange[];
```

## 3. Membership confirmation (`services/bff/src/directory-access/confirm-membership.ts`)

```ts
export type MembershipDecision =
  | { kind: "confirmed"; groups: readonly string[] }
  | { kind: "refused"; problem: "identity_unavailable"; reason: "membership_unconfirmed" }
  | { kind: "refused"; problem: "not_signed_in"; reason: "account_disabled" }
  | { kind: "refused"; problem: "not_signed_in"; reason: "token_predates_change" };

/** Pure. data-model §3, rules 1 to 5 in order. */
export function confirmMembership(
  claims: { oid: string; groups: readonly string[] | undefined; iat: number | undefined },
  record: MembershipRecord,
  now: Date,
  settings: Pick<DirectoryPickupSettings, "membershipMaxAgeMinutes">,
): MembershipDecision;
```

Wiring (one seam): `decideAuthOutcome` (F-004) gains a `membership: () => MembershipRecord` and `clock` dependency.
After verification and the audience and guest checks, it calls `confirmMembership`. The verified claims passed on
to `checkHubGroups`, `rolesHeldBy` and every later step carry `groups = confirmed.groups`. `jose-token-verifier.ts`
also returns `iat`.

## 4. Access-change events (`services/bff/src/directory-access/access-change-events.ts`)

```ts
export interface AccessChangeEvents {
  /** One permission.change per change, through F-008's enqueueSecurityEvent (eventKey per data-model §5). */
  recordChanges(changes: readonly AccessChange[], readSlot: Date): Promise<void>;
  /** One flow.failed per last-success slot (data-model §6). The outage id and eventKey come from lastSuccessSlot,
   *  which every replica that succeeded in that slot shares. */
  recordLatePickup(outage: { lastSuccessSlot: Date; category: ConnectorErrorCategory | "stopped" }): Promise<void>;
}
```

F-008's outbox is unchanged. The builder refuses any field or detail key outside its fixed lists, so an event F-009
builds wrongly fails its test, not silently.

## 5. Pick-up health (`services/bff/src/directory-access/pickup-health.ts`)

```ts
export interface PickupHealth {
  /** startedAt of the successful run, not its finish (data-model §6). */
  onSuccess(startedAt: Date): void;
  onFailure(at: Date, category: ConnectorErrorCategory): void;
  /** Sends flow.failed when due (data-model §6). Called by its own timer and after each run. */
  check(at: Date): Promise<void>;
  snapshot(): { lastSuccessAt: Date; lastSuccessSlot: Date; eventSentForSlot?: Date; lastFailureCategory?: ConnectorErrorCategory };
}

/** The health check's own timer: once a minute on the hub clock, independent of the pick-up's read timer, so a
 *  stopped pick-up or a run that never returns still raises flow.failed (FR-025, Story 4 scenario 6). */
export interface PickupHealthTimer {
  /** Runs health.check(clock.now()) now. Registered as the engine job trigger `directory-pickup-health` (FR-013). */
  checkNow(): Promise<void>;
  start(): void;
  stop(): void;
}

export function createPickupHealthTimer(deps: { health: PickupHealth; clock: HubClock }): PickupHealthTimer;
```

## 6. Support access (`services/bff/src/directory-access/support-access.ts`)

```ts
export type SupportAccess =
  | { kind: "not_support_admin" }                                   // F-006 decision applies unchanged
  | { kind: "elevated"; scopes: readonly string[]; clearance: readonly SensitivityLevel[] }
  | { kind: "refused"; reason: "elevation_not_active" | "elevation_check_failed" };

/** Calls F-008's hasActiveElevation(store, directoryObjectId, now) once per request for a user holding support_admin. */
export async function supportAccessFor(
  roles: readonly RoleId[], directoryObjectId: string, now: Date,
  check: (directoryId: string, at: Date) => Promise<{ active: boolean; scopes: string[]; levels: SensitivityLevel[] }>,
): Promise<SupportAccess>;
```

Used in **both** places a business item is read (FR-026 "a business record or document"): F-006's
`services/bff/src/access/access-controlled-records.ts` (after `accessOf`, before the store call) and F-007's
documents gateway `services/bff/src/documents/` (after the confirmed-access `canSee` check, before any CON-05
call). Tests: TS-F009-ELV-01 and ELV-02 each have a record case and a document case. For `elevated`, the `UserAccess` scopes and clearance are replaced by the check's answer. For `refused`, the
reply is 403 `not_allowed` and no `record.read` is sent.

## 7. Backend start (`services/bff/src/start-backend.ts`)

```ts
export interface StartBackendOptions {
  // … existing …
  clock?: HubClock;                                  // default: system clock
  elevationCheck?: (directoryId: string, at: Date) => Promise<ActiveElevationAnswer>;
}
export interface StartedBackend {
  server: Server;
  directoryPickup: Pick<DirectoryPickup, "runNow" | "record" | "stop">;
  pickupHealth: Pick<PickupHealthTimer, "checkNow">;
}
```

`startBackend` starts the pick-up's read timer and, separately, the health timer. `start-local` registers
`directoryPickup.runNow` as the engine job trigger `directory-pickup`, `pickupHealth.checkNow` as
**`directory-pickup-health`**, and F-008's reconcile and dispatch jobs as `elevation-reconcile` and
`security-event-dispatch` (research R-05, R-06, R-08).

## 7a. Job-control relay (`services/bff/src/job-control/relay.ts`; DEC-F009-04 (b), ADR-006)

```ts
export interface JobControlRelayDeps {
  /** profile jobControl.baseUrl; absent → routes not registered (404). */
  baseUrl: URL;
  /** F-006 decision from packages/access-model, asked with the CONFIRMED groups (data-model §11). */
  mayTakeJobAction: (confirmedGroups: readonly string[], oid: string, action: "manual-trigger" | "send-back" | "discard") => Promise<Decision>;
  /** The caller's identity in the form F-012 accepts (G3 carry-in 1): an on-behalf-of token for the background
   *  service's audience when hosted (F-004's exchange), the persona's mock token in simulation. Never the backend's
   *  own bearer unchanged; F-012's audience check is not widened. Called only after the decision allows. */
  tokenFor: (caller: ConfirmedCaller) => Promise<string>;
  /** node fetch to the background service; time limit as F-004's backend calls. */
  send: (request: RelayedRequest) => Promise<RelayedReply>;
}

/** Runs after F-004 verification, confirmMembership, checkHubGroups and rolesHeldBy. Refuses with the backend's
 *  problem types (401, 403, 503) and sends nothing when the decision refuses; otherwise forwards the identity from
 *  tokenFor, with Idempotency-Key and X-Elevation-Ref unchanged, and returns the background service's reply unchanged. */
export function relayJobControl(request: VerifiedApiRequest, confirmed: ConfirmedCaller, deps: JobControlRelayDeps): Promise<ApiReply>;
```

## 8. Privileged access mock hook (`mocks/sys-012-privileged-access/state.ts`, additive)

```ts
export type SupportGroupChange = { user: string; supportGroupId: string; change: "add_membership" | "remove_membership" };
// new optional constructor option; called after approval and after finish (not when removal fails)
onSupportGroupChange?: (change: SupportGroupChange) => void;
```

## 9. Identity mock (`mocks/identity/identity-run-state.ts`, additive)

```ts
applyDirectoryChange(change: DirectoryChange): DirectoryChangeResult;   // contracts/identity-mock-directory-changes.openapi.yaml
```

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `packages/security-domain/src/events/security-event.ts` | F-008 | `663f91de8fac` |
| `packages/security-domain/src/elevation/active-check.ts` | F-008 | `620bf543b8bb` |
| `sdd/F-006:specs/006-access-model/contracts/access-model-port.md` | F-006 | `0c02acc2b8bc` |
| `connectors/entra-directory/directory-connector.ts` | F-004 | `f035aa6682e5` |
| `sdd/F-006:services/background/src/adapters/access-decision-source.ts` | F-006 | `cf8787d65c0a` |
| `specs/012-background-service-and-scheduled/contracts/job-control.openapi.yaml` | 1.0.0 | `22db4c831cae` |
