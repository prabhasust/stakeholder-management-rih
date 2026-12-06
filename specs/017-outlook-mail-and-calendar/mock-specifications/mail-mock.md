# Mock specification (D15) — mail mock (SYS-002)

**Ready for review (G3).** `mocks/outlook-mail/`; test-only, never deployed to a client (FR-030). Its machine-readable description is `mocks/outlook-mail/description.ts`, checked by T-MCK-03.

| Field | Value |
|---|---|
| Mock version | 1.0.0 |
| Copies | Microsoft Graph v1.0 message and attachment (`contracts/outlook-mail-graph.openapi.yaml` 1.0.0) [Confirm] |
| Address | `https://127.0.0.1:3445/v1.0` (override `OUTLOOK_MAIL_MOCK_PORT`); TLS 1.2 minimum; shared `.local/tls` certificate |
| Started by | `npm run start:local` (part `outlook-mail`, after `document-store`); the generic part `mock-SYS-002` is removed (ADR-F017-02) |
| Seed | `data/synthetic/seeds/sys-002.json` via F-002 `loadMockSeed` (refuses another pack version) |
| Tokens | Only run-bound tokens it issued per seeded user (`MockRunManager.issueCredential`); `x-mock-token-kind` must be `delegated` |

## State per run

One mailbox per seeded hub user (the seed's `ownerUserId` copies plus messages taken in from the scenario engine). Dates re-based at load (shift by start time − `calendarAnchorT`). The run manager's reset returns every mailbox to the seed (SIM-MCK-06, SIM-MCK-15).

## Business rules it applies (FR-027)

OM-01 own mailbox only (404 `ErrorItemNotFound` for another user's or a missing id, same body); OM-02 token; OM-03 `/me` only; OM-06 self-throttle 30 requests per user per 1,000 ms → 429 `Retry-After: 1` (**Proposal** P-05: reached by a short throttle test, not by ordinary suites; not taken from Microsoft's documentation, Q8); OM-07 intake refuses anything above `sensitive`; OM-08 content returned unchanged, never acted on.

## Fault modes (F-002, SIM-MCK-05)

| Mode | Reply |
|---|---|
| down | connection refused |
| slow | 10,000 ms delay, then the normal reply |
| throttled | 429 `ApplicationThrottled` with `Retry-After` (F-002 default 30 s; tests set it lower) |
| bad data | the `FAULT-SYS-002-MALFORMED` fixture in place of the asked message (fails the contract) |
| duplicate | the asked message served from the `FAULT-SYS-002-DUPLICATE` copy: same `internetMessageId`, different `id` |

## Scenario engine intake (F-043 Q2 option A)

`SYS-002` / `mail.send`: `send` and `reply` put one copy of the played item in each addressed seeded engager's mailbox, as a Graph message, with the played attachments. Refusals (engine reports `target-refused`): `unknown-recipient` (no seeded hub user addressed), `class-above-target` (item above `sensitive`), `bad-payload`. Nothing is dropped silently.

## What it leaves out (SIM-M365-05; also in SIM §13 list of the plan)

List and search of a mailbox; send, reply, forward; change, move, mark, delete; mail change notifications (subscriptions on messages) — the connector uses none of them (Decisions Q1, Q4); a later feature that uses one adds it here first. Also: the scope claim check on the token (DEC-F017-17), real throttling limits, folders other than the inbox, MIME content (`$value`), large-attachment upload sessions.

## Status view

F-002's status view: counts of requests by operation and outcome, fault mode, run id. **No subject, body, address or attachment content** (P-04).

## Request log

F-002 `MockRequestLog`: request id (from `client-request-id`), field names and classes received, outcome, origin (`hub`, `scenario-engine`, `control`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/baseline/integration-simulation-spec.md` (SIM-MCK, SIM-M365, §5.16) | v1.5 | `8c40d051c99b` |
| `mocks/shared/engine-intake-registry.ts` | F-043 | `a0858e5cc64c` |
