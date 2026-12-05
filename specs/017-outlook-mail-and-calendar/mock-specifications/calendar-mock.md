# Mock specification (D15) — calendar mock (SYS-021)

**Ready for review (G3).** `mocks/outlook-calendar/`; test-only, never deployed to a client (FR-030). Machine-readable description: `mocks/outlook-calendar/description.ts` (T-MCK-03).

| Field | Value |
|---|---|
| Mock version | 1.0.0 |
| Copies | Microsoft Graph v1.0 event, calendarView, calendarView delta, subscription, change notification (`contracts/outlook-calendar-graph.openapi.yaml` 1.0.0) [Confirm] |
| Address | `https://127.0.0.1:3446/v1.0` (override `OUTLOOK_CALENDAR_MOCK_PORT`); TLS 1.2 minimum |
| Started by | `npm run start:local` (part `outlook-calendar`, after `outlook-mail`); the generic part `mock-SYS-021` is removed |
| Seed | `data/synthetic/seeds/sys-021.json` via `loadMockSeed` |
| Clock | F-002 `SimulatedClock` (expiry and "ended in the last hour" tested without waiting) |

## State per run

One calendar per seeded hub user (one copy per seeded attendee); a change log per calendar from which delta tokens are cut (a delta token is never expired by the mock within a run); subscriptions `{id, ownerUserId, notificationUrl, clientState, expiresAt, state}` with states `active`, `expired`, `removed`. Reset returns to the seed with **no subscription left** (Story 4 scenario 16).

## Business rules it applies (FR-027)

| Rule | What it does |
|---|---|
| OM-01 | Events returned only to the calendar's owner; another user's or a missing id → 404, same body |
| OM-02, OM-03 | Own tokens only, `delegated` kind; `/me` paths only |
| OM-04 | `sensitivity` held as seeded and returned to the owner, as the real service does (the connector skips) |
| OM-05 | Subscription only after a 200 echo of `validationToken` from `notificationUrl` within 10,000 ms (else 400 `ValidationError`); `notificationUrl` must be `https://127.0.0.1:*` or `https://localhost:*` (else 403); expiry = min(asked, `maxSubscriptionMinutes` 4,230); a notification entry `{subscriptionId, clientState, changeType, resource, resourceData.id, subscriptionExpirationDateTime}` for each change to the owner's calendar. Entries caused by **one** change (an engine event or a store change) that reach several active subscriptions with the same `notificationUrl` are posted as **one** `NotificationCollection` body with one entry per subscription (at most 100 per body; more are split), as the real service may batch them; a change reaching one subscription is a one-entry body. This gives T-SUB-02 (e) a multi-entry body from the mock (plan feedback 2 decision 1). Nothing after expiry or removal; renew or remove by a user other than the maker → 404 |
| OM-06 | Self-throttle 30 requests per user per 1,000 ms → 429 `Retry-After: 1` (**Proposal** P-05) |
| OM-07 | Intake refuses anything above `general-personal` |
| OM-08 | Content returned unchanged; never acted on |

**Removing an event (test-only, in-process)**: `calendar-store.ts` offers `removeEvent(ownerUserId, eventRef)`, reached only by tests through the harness, never over HTTP (no new control route; the F-002 control contract is unchanged). It deletes the owner's copy, appends a removal to the change log (a later delta read gives an `@removed` entry with the `id` only) and notifies with `changeType: deleted`. It stands for a person deleting the event in Outlook (T-CHG-01, DEC-F017-21).

While the mock is in `down` mode, changes from the scenario engine are still recorded in the change log and no notification is delivered, so a later delta read recovers them (Story 3 scenario 4).

## Fault modes

| Mode | Reply |
|---|---|
| down | connection refused (notifications not delivered) |
| slow | 10,000 ms delay |
| throttled | 429 with `Retry-After` |
| bad data | the `FAULT-SYS-021-MALFORMED` event placed among good ones in a page |
| duplicate | the `FAULT-SYS-021-DUPLICATE` copy of an event in the same page (same `id`) |

## Scenario engine intake

`SYS-021` / `calendar.invite` (`invite`, `accept`, `decline`, `reschedule` with `details.new_at`) and `calendar.end` (`meeting`): each changes every seeded attendee's copy as the real service would show it, appends to their change logs and notifies their active subscriptions. Refusals: `unknown-meeting`, `unknown-recipient`, `class-above-target`, `bad-payload`.

## What it leaves out (SIM-M365-05)

Create, change, accept, decline or delete of an event by the hub (no write route); shared and delegated calendars; rich notifications with content; lifecycle notifications; real subscription and delta-token lifetimes; the scope claim check (DEC-F017-17); real limits; public notification addresses (loopback only); time zones other than the seed's (`Australia/Sydney` → UTC in replies).

## Status view

Counts by operation and outcome, active subscriptions by count only, fault mode. **No subject, body, attendee, location or time** (P-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/baseline/integration-simulation-spec.md` (SIM-MCK, SIM-M365-03, §5.16) | v1.5 | `8c40d051c99b` |
| `governance/standards/m365-power-platform-guardrails.md` (MS-10, MS-11) | 2.7.0 | `8e4df2fc3e55` |
