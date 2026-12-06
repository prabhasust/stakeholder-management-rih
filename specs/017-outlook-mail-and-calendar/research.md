# Research: Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3).** Phase 0 of the plan. Each item: **Decision**, **Rationale**, **Alternatives considered**. Labels: **Source** (approved input, with ID), **Decision** (a person's), **Proposal** (this plan's; approving G3 confirms it), **Assumption**, **Observed** (checked in this checkout on 2026-12-05), **[Confirm]** (a Microsoft interface fact a person checks before the first sandbox run; Microsoft's documentation is not cited as a source, Decision Q8 and OI-07). No `NEEDS CLARIFICATION` is left: every unknown is resolved below or is a named decision with an owner (plan "Decisions and waivers").

## R-01 Which Outlook interface the connectors and the mocks copy

- **Decision (Proposal, DEC-F017-01, ADR-F017-01)**: both connectors and both mocks use Microsoft Graph v1.0, one contract file each: `contracts/outlook-mail-graph.openapi.yaml` (CON-02) and `contracts/outlook-calendar-graph.openapi.yaml` (CON-03). Every path is under `/me/...` or `/subscriptions`. No path takes a user id or user principal name (`/users/{id}` is not in either contract), so no operation can name another user's mailbox or calendar (FR-002, FR-005; Story 1 scenario 3, Story 2 scenario 4).
- **Rationale**: SIM-M365-01 needs the documented interface for the operations copied, so neither connector changes between simulated and sandbox mode; Graph is `adopt` on the radar ("Delegated permissions for mailbox and calendar (NFR-SEC-A07)"). F-007 made the same choice for SharePoint (F-007 ADR-001), and the connector framework's `loadOpenApiContract` already validates OpenAPI 3.1 files (**Observed** `connectors/shared/openapi-contract.ts`).
- **Alternatives**: Exchange Web Services (not on the radar; retired by Microsoft [Confirm]); F-002's generic operation route for the mocks (cannot copy Graph addresses, so fails SIM-M365-01; the generic seeded mocks for `sys-002` and `sys-021` are replaced, R-11); the Graph SDK (a new package; `node:https` is enough, as in CON-05).

## R-02 Operations and the Graph calls behind them

| Hub operation (port) | Graph v1.0 call (contract `operationId`) | Notes |
|---|---|---|
| `readSavedMessage` | `GET /me/messages/{message-id}` with `$select` and `$expand=attachments($select=id,name,contentType,size,isInline)` (`getMessage`) | `Prefer: IdType="ImmutableId"` so a reference survives a move between folders [Confirm] |
| `readAttachment` | `GET /me/messages/{message-id}/attachments/{attachment-id}` (`getAttachment`) | `#microsoft.graph.fileAttachment` carries `contentBytes`; `itemAttachment` and `referenceAttachment` carry none read (Q6) |
| `listEvents` | `GET /me/calendarView?startDateTime&endDateTime` (`listCalendarView`), paged by `@odata.nextLink` | Window ≤ 31 days (Proposal input limit) |
| `readEvent` | `GET /me/events/{event-id}` (`getEvent`) | |
| `readChanges` | `GET /me/calendarView/delta?startDateTime&endDateTime` first, then the `$deltatoken` (`calendarViewDelta`) | Deleted items come as `@removed`; cancelled ones with `isCancelled: true` [Confirm] |
| `setUpSubscription` | `POST /subscriptions` (`createSubscription`), resource `me/events`, `changeType` `created,updated,deleted` | Graph checks the address first with a `validationToken` call, expecting the token echoed as `text/plain` within 10 seconds [Confirm] |
| `renewSubscription` | `PATCH /subscriptions/{id}` (`renewSubscription`) | |
| `removeSubscription` | `DELETE /subscriptions/{id}` (`deleteSubscription`) | |
| `answerAddressCheck`, `takeNotification` | No Graph call: the connector checks what the caller passes | R-05 |
| `health`, `capabilities` | No mailbox or calendar read; `health` reports the breaker and a TLS connect to the configured address | CF-01, CF-08 |

Each vendor fact marked [Confirm] stays marked until a person checks it before the first sandbox run (DEC-F017-11).

## R-03 Which Graph fields map to the spec's fields

- **Decision (Proposal)**: one mapping file per connector (`connectors/outlook-mail/mapping.ts`, `connectors/outlook-calendar/mapping.ts`; data-model §7). Message: `from`, `toRecipients`, `ccRecipients`, `subject`, `sentDateTime`, `receivedDateTime`, `body`, `conversationId`, `internetMessageId`, `attachments`. Event: `subject`, `start`, `end`, `organizer`, `attendees` (name, address, response only), `location.displayName`, `isOnlineMeeting`, `seriesMasterId`, `isCancelled`, `body`, `sensitivity`.
- **Stable identity (DEC-F017-07, Proposal)**: `internetMessageId`, the message's own header identity, which is the same each time the same message is read and the same in both copies when the mock sends a message twice (FR-003, IT-125). The reference used to read it is the immutable id [Confirm].
- **Private flag (DEC-F017-08, Proposal)**: Graph's event `sensitivity` (`normal`, `personal`, `private`, `confidential`) is mapped to the hub field `privacyMarking` (`none`, `personal`, `private`, `confidential`) so it is never confused with the hub's own `sensitivity` levels. Any value other than `normal`, including a missing or unknown one, is skipped (P7 fail closed; FR-008, Q5).
- **Alternatives**: Graph's `id` as the stable identity (changes when a message moves between folders [Confirm]); `conversationId` (shared by every message in a thread).

## R-04 How the calendar connector stays stateless (feedback decision 2)

- **Decision (Proposal, DEC-F017-03, ADR-F017-03)**: every calendar call takes `optInState` (`opted_in` or `opted_out`; missing is refused). `readChanges` takes the caller's `changePoint` (or none for the first read) and returns `nextChangePoint`. `setUpSubscription` makes a fresh `clientState` (32 random bytes, base64url, 43 characters, within Graph's 128 [Confirm]) and returns it with `subscriptionRef` and `expiresAt`; the connector keeps none of them. `takeNotification` takes the notification as received and a caller lookup, `lookup(subscriptionRef) → {clientState, optInState} | null` (**Decision**, plan feedback 2 decision 1). One body can hold up to 100 entries for several subscriptions and so for several users, because every subscription uses the one receiving address; a single expected value per body would either lose valid entries or apply one user's opt-in to another's, and would make the caller parse the Graph body (against FR-015, CF-03). Each entry is checked on its own: no subscription found → refused `unknown_subscription`; client state `null` or different (constant-time) → refused `client_state_mismatch`; looked-up state not `opted_in` → refused `opted_out`; otherwise accepted. Refused entries are counted (`refusedCount`, one diagnostic each) and never cause an accepted entry to be refused. The connector keeps nothing from the lookup (stateless, spec feedback 1 decision 2).
- **Deletions and the privacy skip (Decision DEC-F017-21, plan feedback 2 decision 2; owner security lead, to confirm before G5)**: a delta `@removed` entry has no `sensitivity`. It bypasses the skip and is passed as `{changeType: removed, eventRef, event: null}` only, the same data a `deleted` notification already carries through `takeNotification`. Every other entry with a missing or unknown marking is still skipped (fail closed).
- **Rationale**: FR-009, FR-010, FR-012, CF-04; Story 3; SC-004 ("the connector holds zero subscription records, client state values or opt-in states between calls"). The caller is F-018 through F-012.
- **Change point shape (DEC-F017-09, Proposal)**: an opaque hub string that holds only the Graph `$deltatoken` value and the window, base64url-encoded JSON, at most 2,048 characters. The connector rebuilds the delta address from its own configured address, so a change point can never send the user's token to another host (threat S-06). A `@odata.nextLink` or `@odata.deltaLink` is followed only if its origin equals the configured address's origin; otherwise `bad_data`.
- **Alternatives**: hold the delta link in the connector (breaks CF-04 and decision 2); pass the full delta link URL to and from the caller (lets a caller-supplied address receive a user token).

## R-05 The receiving address and change notifications (SIM-M365-03, MS-11)

- **Decision (Proposal, DEC-F017-04)**: the receiving address is a setting, `calendarNotificationAddress`, not a caller input. The HTTP route that receives notifications belongs to the calling service (F-018), because only it holds the expected client state (decision 2). F-017 gives that route two connector operations: `answerAddressCheck(validationToken)` returns the token to echo (only characters a Graph validation token may hold, at most 1,024; otherwise `bad_data`), and `takeNotification(...)` returns, per entry, either the changed event's reference and change type (accepted) or a refusal with its rule id (R-04). F-017 adds no HTTP route.
- **Mock side**: the calendar mock copies the address check (it calls the address with a `validationToken` and makes the subscription only on a 200 echo within 10,000 ms), gives each subscription an expiry, posts a notification carrying `clientState`, `subscriptionId`, `changeType` and `resourceData.id` only (no content, P-02) on each change to a subscribed calendar (entries from one change that reach several subscriptions at the same address go in one body, so a multi-entry body is tested), and sends nothing after expiry or removal. In simulated mode it posts only to `https://127.0.0.1:<port>/...` or `https://localhost:<port>/...`; any other address is refused at set-up (threat S-07).
- **Tests**: a test receiver under `tests/support/` serves the address and uses the connector's two operations, as F-018's route will. That receiver is test-only; it is not a part of the started system, because the route is F-018's (P10 applies to the two mocks, which are started).
- **Alternatives**: an F-017 route in the backend (would need F-018's subscription records, which do not exist); rich notifications with content (more data, needs a certificate; FR-009 asks for the reference only).

## R-06 Subscriptions, renewal and expiry

- **Decision (Proposal, DEC-F017-10)**: the connector asks for an expiry of `subscriptionLifetimeMinutes` (setting; default 4,230 minutes, which is Graph's documented maximum for events [Confirm]; the mock caps any request at its own `maxSubscriptionMinutes` setting with the same default). Renewal is asked for by the caller; the connector sets the new expiry the same way. No renewal is made without the user's own token (A-06, Q2). An expired subscription is set up again in the user's next session and the gap recovered by `readChanges` from the caller's last `changePoint` (FR-009).
- **Rationale**: the spec leaves the renewal moment to the caller (Story 3 scenario 3). The mock runs on F-002's `SimulatedClock`, so expiry is tested without waiting.

## R-07 Opt-out and the stopped-user list

- **Decision (Source, FR-010; Proposal P-06 for the failure path)**: `removeSubscription(subscriptionRef)` takes no opt-in state (it is the opt-out step). It returns `removed`, or `unauthorised` (no token), `throttled`, `unavailable`, `timeout` or `not_found`; it never reports `removed` after a failure. Every other calendar call passed `opted_out` or no opt-in state is refused `forbidden` before any request leaves the connector (T-OPT-01). There is no "stop a user" operation; the stopped-user list is F-018's.

## R-08 Shared errors: which spec word maps to which framework category

- **Decision (Source, CF-08; P3 reuse)**: the nine F-002 categories (`SHARED_ERROR_CATEGORIES`, **Observed** `connectors/shared/result.ts`) are used as they are: "not signed in" = `unauthorised`; "not allowed" = `forbidden`; "not found" = `not_found`; "conflict" = `conflict`; "throttled" = `throttled`; "unavailable" = `unavailable`; "timed out" = `timeout`; "bad data" = `bad_data`; "duplicate" = `duplicate`. F-006's `not_allowed` and `log_unavailable` are not used by these connectors (they are the access model's), so there is one meaning per word.

## R-09 Time limits, retries, breaker and request limits

- **Decision (P3 reuse of F-007 DEC-F007-08; DEC-F017-05)**: 8,000 ms per attempt (shorter than the 10-second slow mode, FR-014), 30,000 ms per call, 2 retries, 500 ms back-off doubling with jitter, never sooner than `Retry-After` (429 and 503), breaker opens after 5 calls in a row ending `unavailable` or `timeout`, for 30,000 ms. Reads only, so every retry is safe (IA-09). The `throttledWhenRetryAfterExceedsBudget` option is used, as CON-05 and CON-08 do (**Observed**; architecture §9.8.5).
- **Connector rate limit (Decision Q8)**: F-002's `createPerUserRateLimiter` with a test-only limit, as CON-05 (`SIMULATION_ONLY_REQUEST_LIMIT`, **Observed**); headroom is F-036's (OI-07).
- **Mock self-throttle (P-05, DEC-F017-06, Proposal)**: each mock throttles on its own above **30 requests per user per 1,000 ms**, answering 429 with `Retry-After: 1`. Reason: a throttle test reaches it with 31 quick calls in well under a second, while the ordinary suites make at most a few calls per user per second, so no other test trips it. SIM v1.5 gives no number (**Observed**); no value is taken from Microsoft's documentation (Q8). The setting is `selfThrottle {requests, windowMilliseconds, retryAfterSeconds}` in each mock's description.

## R-10 Attachments

- **Decision (Q6; Proposal for the shapes)**: `fileAttachment` (including `isInline: true`) is listed with `kind: file` and returned with content by `readAttachment`; `itemAttachment` is listed as `kind: attached_item` and `referenceAttachment` as `kind: link`, each with `contentStatus: not_read` and no content; `readAttachment` on them returns `forbidden` with reason `not_read` and reaches no content.
- **Request sequence (plan feedback 2 decision 5)**: the connector is stateless, so `readAttachment` first calls `getMessage` with `$expand=attachments($select=id,name,contentType,size,isInline)` to learn the attachment's kind and size, refuses `attached_item` and `link` (`not_read`) and anything above the ceiling before any `getAttachment`, and only then calls `getAttachment` (`contracts/outlook-ports.md`).
- **Size (DEC-F017-19, decided at plan feedback 2 decision 6: the most restrictive option)**: `readAttachment` refuses content above a ceiling with `bad_data`, `ruleId: "attachment_too_large"`, and returns nothing. **Proposal** for the value: 4,194,304 bytes (4 MiB), setting `CON02_ATTACHMENT_CEILING_BYTES`, which may be lowered but not raised. Reason: no approved source gives a value; 4 MiB is CON-05's simple-upload ceiling (DEC-F007-07), so the connector never holds in memory content that F-018 could not store. FR-004's "content of a file attachment" is still met for every attachment the hub can keep; a larger one is reported, not silently cut. Owner: architect, who confirms or changes the value before G5.

## R-11 Mock hosting, ports and the started system

- **Decision (Proposal, DEC-F017-02, ADR-F017-02)**: two dedicated mocks, `mocks/outlook-mail/` on loopback port **3445** and `mocks/outlook-calendar/` on **3446** (free: **Observed** ports in use are 3000, 3001, 3002, 3007, 3100, 3101, 3410, 3443, 3444, 4443, 5173), HTTPS with TLS 1.2 minimum and the shared `.local/tls` certificate (`scripts/create-local-certificate.ts`), as the documents mock. Both are new parts in `scripts/local-system/system-definition.ts`, after `documentStore`, on the shared run manager. The generic `seededMock` entries for `sys-002` and `sys-021` are removed from the `together` group, because two parts must not serve one seed (one definition, P3). Port overrides: `OUTLOOK_MAIL_MOCK_PORT`, `OUTLOOK_CALENDAR_MOCK_PORT`.
- **Alternatives**: one combined Outlook mock (two seeds and two contracts in one part; harder to fault one without the other, IT-120 vs IT-126); extending the generic seeded mock (cannot copy Graph addresses).

## R-12 Identity in each mode

- **Decision (Source FR-001, FR-005; Proposal for the simulated stand-in, DEC-F017-16)**:
  - Simulated: the BFF gateways map the signed-in user (`oid` claim, F-004 token) to that user's run token on the mail or calendar mock (`MOCK-TOKEN-…`, issued per seeded user by `MockRunManager.issueCredential`), exactly as the records gateway does (**Observed** `scripts/simulated-access-services.ts`, `storeTokenFor`). Each call also sends the mock-only header `x-mock-token-kind: delegated` (F-008 convention, **Observed** in `connectors/document-store/graph-client.ts`); the mocks refuse `application` with 403 and refuse any token they did not issue, including an F-004 backend token or a real one, with 401 (SIM-M365-04).
  - Sandbox (a person): the user's delegated Graph token for `Mail.Read` or `Calendars.Read`. **Observed**: no on-behalf-of exchange is built in this repository (F-004; `connectors/record-store/SPEC.md`). That is a gap for every Microsoft connector, recorded as OI-F017-03 for the F-004 owner, and is not built here (scope).
  - Live: refused on every path.
- **No scope string in code (DEC-F017-17)**: `Mail.Read` and `Calendars.Read` are `proposed` in the register; `check_graph_scopes.py` fails on any quoted scope that is not `approved` (**Observed**). So F-017's code names no scope; the mocks check the token kind and the user, not a scope claim, and list the scope check as left out (`mock-specifications/*.md`). The scope is named only in documents.

## R-13 The scenario engine intake

- **Decision (Source: F-043 Q2 option A, FR-011, A-02; F-043 plan line 107)**: the mail mock registers `SYS-002` / `mail.send` (actions `send`, `reply`), and the calendar mock registers `SYS-021` / `calendar.invite` (actions `invite`, `accept`, `decline`, `reschedule`) and `SYS-021` / `calendar.end`, through `manager.intakeRegistry.register(...)` (**Observed** pattern `mocks/identity/identity-engine-intake.ts`). Each addressed engager gets one copy; an address that is not a seeded hub user is ignored for the copy (government officials are senders and attendees only, A-02). An event the mock cannot take is refused with a reason (`unknown-recipient`, `unknown-meeting`, `class-above-target`, `bad-payload`), which the engine reports as `target-refused`, never dropped silently (Story 4 scenario 6).
- **Class check at intake**: a played item whose `dataClass` is above the target's (mail above `sensitive`; calendar above `general-personal`) is refused `class-above-target` (Q3). **Observed**: F-043's restricted-letter scenario (`tests/integration/restricted-letter.test.ts`) is "not checked" today and stays so (OI-09).

## R-14 Pack, seeds and the answer key

- **Base version (Source FR-032)**: **Observed** `data/synthetic/config/pack.json` `packVersion` `2.5.0` at the base commit `335fc20` (Merge R-F-013). This branch's tip moves with the driver's WIP snapshots (`8d8e1e0` when this was first written, `d3421a5` at the first plan review, later commits since); none changes `pack.json`, and T001 re-reads the base before changing it (DEC-F017-14), so no tip commit is relied on. The local `main` ref is older (`3f2852e`, pack 2.1.0) and is not the integration base the driver uses. Open branches `sdd/F-014`, `F-019`, `F-034`, `F-037`, `F-049` are also at 2.5.0. **Decision (DEC-F017-14, Proposal)**: F-017 takes **2.6.0**; task T001 re-reads the base and takes the next minor if another feature has merged first.
- **What the generator lacks today (Observed)**: content types 2, 22 and 23 are not generated; mail and calendar seed items have no owner, attachment, time of day, location or private flag; owners are mock personas (`MOCK-READONLY-PERSONA`, `MOCK-TEST-PERSONA`); `realInterfaceForm` and `mockSeedForm` are the same plain object; `sys-002` holds 1 restricted item and `sys-021` 12 sensitive and 5 restricted; there is no calendar opt-in mark; answer-key entries for these items say only "content and answer key match".
- **Owners (DEC-F017-12, Proposal, ADR-F017-04)**: the pack's cast has 13 Evoenergy people, 8 of them engagers; there are 43 seeded hub users, 20 with `personaKey` `engager` (**Observed**). The generator adds a fixed mapping from each Evoenergy cast person to one seeded hub user (engagers first, in id order, by the fixed seed), so a message to a cast person lands in that hub user's mailbox and names only cast people (A-09).
- **Opt-in (DEC-F017-13, Proposal; A-07)**: "engagers" are the 20 seeded hub users with `personaKey` `engager`; 10 are marked opted in, chosen by the fixed seed; the answer key records 10 and 10.
- **Times**: day offsets stay (`dateOffset`, SYN-TIM-01); calendar items add `startOffsetMinutes` and `durationMinutes` inside both forms, and mail items `receivedOffsetMinutes`, so "ended in the last hour" can be seeded relative to T.
- **Classes (DEC-F017-15; Q3)**: the restricted mail item becomes `sensitive`; the 12 sensitive and 5 restricted calendar items become `general-personal`; canaries stay only on ring-fenced (Retail-facing) items (A-08).
- **Forms (SIM-DAT-10)**: `realInterfaceForm` becomes the Graph message or event JSON from the contract; `mockSeedForm` keeps the hub-side fields; a test proves both hold the same content.

## R-15 Where the access rule is enforced

- **Decision (Source SIM-MCK-16, CF-21, NFR-INT-11)**: in Outlook itself, by the user's own delegated token on `/me` paths; the mocks apply a copy (own mailbox, own calendar, privacy marking as held) as early warning only. The connectors add the privacy-marking skip as data minimisation (FR-008), not as an access decision (CF-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/007-document-store-connector/plan.md` (DEC-F007-08 reused) | G3-approved | read in this checkout |
| `package.json` | Unversioned | `9cfe529c501e` |
