# Contract: in-process interfaces of F-032 (`TeamsNotificationPort` 1.0.0 and the notification parts)

**Ready for review (G3).** Written before code (P5). Names and values are those of `data-model.md` §1 to §5.
Versioning (IA-14): each interface carries a semantic version; a breaking change is a new major version plus a change
request on this file.

## 1. `TeamsNotificationPort` 1.0.0 (CON-04; `connectors/teams/port.ts`)

```ts
import type { ConnectorResult } from "../shared/result";
import type { NotificationKind } from "../../packages/notification-rules/kinds";

export interface CallContext { requestId: string }          // 1 to 64, [A-Za-z0-9-]; sent as client-request-id

export interface SendInput {
  recipient: string;        // hub user id = directory object id (uuid); general-personal (OI-02)
  kind: NotificationKind;   // mapped to the fixed kind words; nothing else is sent
}

export interface TeamsNotificationPort {
  sendNotification(context: CallContext, input: SendInput): Promise<ConnectorResult<{ sentAt: string }>>;
  health(): Promise<{ state: "available" | "unavailable"; breaker: "closed" | "open"; mode: "simulated" | "sandbox" }>;
  capabilities(): readonly ["sendNotification", "health", "capabilities"];
}
```

**Refusals before any request, in this order (T-CON-03, T-MODE-*)**: live mode or location not `Australia` → the
factory refuses to build the connector; recipient not on the hub-user list (`isHubUser` injected, fail closed) →
`not_allowed`; input outside limits → `bad_data` with `fieldName`; limiter full → `throttled`; breaker open →
`unavailable`.

**After the request**: 204 → success; 400 → `bad_data`; 401 → `unauthorised`; 403 → `forbidden`; 404 → `not_found`;
429 → `throttled` after the retries (waits at least Retry-After); 502/503/504 or refused → `unavailable`; no reply in
8,000 ms → `timeout`; a reply that fails the contract → `bad_data`.

**Guarantees**: one request per attempt; never reports success without a 204; keeps no state between calls other than
tokens (CF-04); removes no repeat; one payload-free diagnostic per call (operation, outcome, duration, retries, request
id; never the recipient or the text, FR-021).

## 2. `teamsAllowedFor` (`packages/notification-rules/teams-allowed.ts`)

```ts
export type Sensitivity = "general" | "sensitive" | "restricted";
export function teamsAllowedFor(sensitivity: Sensitivity | undefined, scope: string | undefined,
  ringFencedScopes: readonly string[] | undefined): "yes" | "no";
```

`no` when sensitivity is `restricted`, or scope is in `ringFencedScopes`. Fails closed: an unknown or missing
sensitivity or scope, or an unreadable list, gives `no` (P7). Pure; one definition (P3).

## 3. `NotificationEvent` and `notificationRowsFor` (`services/bff/src/notifications/raise.ts`)

```ts
export interface NotificationEvent {
  kind: Exclude<NotificationKind, "commitment-reminder">;
  eventKey: string;                       // data-model §4
  recordTable: "position" | "risk" | "person" | "organisation";
  record: string;                         // uuid
  scope: string; sensitivity: Sensitivity;// the record's, at the event
  namedRecipients: readonly string[];     // hub user ids, before any check
  occurredOn: string;                     // ISO date-time
}

export interface NotificationRow {        // the srih_notification create (data-model §2)
  id: string; eventKey: string; kind: NotificationKind; recordTable: string; record: string;
  recipient: string; raisedBy: string | null; raisedOn: string;
  teamsAllowed: "yes" | "no"; teamsState: "pending"; scope: string; sensitivity: Sensitivity;
}

export function notificationRowsFor(event: NotificationEvent, causingUser: { hubUserId: string })
  : Promise<{ rows: NotificationRow[]; notNotifiedCount: number }>;
```

Steps: de-duplicate recipients (FR-008); keep hub users only (F-012 `HubUserDirectory`, fail closed); keep those for
whom `accessOfNamedUser` + `mayOpen` is true (FR-010); set `teamsAllowed` with `teamsAllowedFor`; `id` = UUID v5 of
`eventKey:recipient`. Left-out recipients are counted, never named, returned or logged. The caller adds `rows` to its
own change set (F-014, F-023) or store action (F-022). Never reads the job's state; sends nothing.

## 4. `NotificationRowStore` port (`services/background/src/domain/ports/notification-row-store.ts`)

```ts
export interface PendingRow {
  id: string; version: string; eventKey: string; kind: NotificationKind; recordTable: string; record: string;
  recipient: string; raisedOn: string; teamsAllowed: "yes" | "no";
  teamsState: "pending" | "held-aside" | "outcome-unknown"; scope: string; sensitivity: Sensitivity;
}
export type ClaimOutcome = "claimed" | "refused_teams_not_allowed" | "conflict";
export type FinalOutcome =
  | { teamsState: "sent"; teamsSentOn: string }
  | { teamsState: "not-sent"; notSentReason: "muted" | "teams-not-allowed" | "not-a-hub-user" | "stale" }
  | { teamsState: "held-aside" | "outcome-unknown" }
  | { teamsState: "discarded"; notSentReason: "stale" | null };

export interface NotificationRowStore {
  listPending(limit: number): Promise<readonly PendingRow[]>;                 // RS-46 columns only, oldest first
  claim(id: string, version: string): Promise<ClaimOutcome>;                    // RS-47: pending|held-aside|outcome-unknown -> sending
  recordOutcome(id: string, version: string, outcome: FinalOutcome): Promise<void>; // RS-47 moves only
  createReminderRows(rows: readonly NotificationRow[]): Promise<{ created: number; alreadyThere: number }>; // RS-45, kind commitment-reminder, raisedBy null
}
```

**Guarantees**: `claim` is the single decision point (research R-03): it succeeds only if `teamsAllowed` is `yes` and
the version matches, so a row whose record was reclassified before the claim is never sent. `createReminderRows` is
idempotent by `id` (the store's alternate key). The job identity reads no business record through this port.

## Sources used

As `plan.md` "Sources used".
