# Test strategy (D07): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3).** Every test is written first and run to fail before its code (P10; the failing run is recorded in `implementation-notes.md`). Synthetic data only. Simulated mode only; T-PAR-01 is run by a person in sandbox mode. Suites: Vitest 4.0.15 under `tests/unit`, `tests/contract`, `tests/integration`, `tests/security`; the test id starts each `describe` title (repository convention). Tests that need the started system use `startSystem()` (`tests/helpers/started-system.ts`), the same start as `npm run start:local` (P10 served-when-started; at least T-MCK-01, T-MCK-07, T-ACC-04 and T-RFP-01 go through it). A new harness `tests/helpers/outlook-harness.ts` copies `tests/helpers/document-store-harness.ts` (`as(seededUserId)` gives a `CallContext`). The notification receiving address in tests is `tests/support/notification-receiver.ts`, built only from `answerAddressCheck` and `takeNotification` (DEC-F017-04).

Each row: what a caller observes (pass), and what fails it.

## Tests

### Contract, mapping and operations

| ID | Suite | Pass when | Fails when | Covers |
|---|---|---|---|---|
| T-CTR-00 | contract | the first task of the tasks stage: `outlook-mail-graph.openapi.yaml` and `outlook-calendar-graph.openapi.yaml` load through F-002's `loadOpenApiContract`, and `mail-seed.schema.json` and `calendar-seed.schema.json` compile in F-002's schema validator (`ajv` 8.17.1 with `ajv-formats`), each with zero errors; any error is fixed in the contract file before other work | any file fails to load or compile | P5; GTE-ARCH-03 (parse only; Spectral lint stays for G5); plan feedback 2 decision 3 |
| T-CTR-01 | contract | CON-02 and the mail mock load the same contract file; every mock reply in the suite validates; a reply with a missing required field is answered `bad_data` and nothing of it reaches the caller | any reply fails validation, or a bad reply is passed on | FR-015; Story 7 s8 |
| T-CTR-02 | contract | as T-CTR-01 for CON-03, the calendar mock and the two webhooks | as above | FR-015 |
| T-MAP-01 | unit | every Graph field in data-model §7 maps to its hub field; an extra Graph field is dropped; the returned value holds no property outside `SavedMessage`/`AttachmentContent` | any hub value carries a Graph name or type | FR-015, CF-03 |
| T-MAP-02 | unit | as T-MAP-01 for events and subscriptions; `notResponded` → `not_responded`; `privacyMarking` never in a returned value | as above | FR-007, FR-015 |
| T-OPS-01 | unit + contract | `capabilities()` is exactly the four mail operations; the port has no other member; the contract has no path outside `/me/messages…` and no method but GET | any list, search, send, change, delete or `/users/` | FR-002; Story 1 s3 |
| T-OPS-02 | unit + contract | `capabilities()` is exactly the ten calendar operations; no event write; no `/users/` | as above | FR-006; Story 2 s6 |
| T-ORD-01 | unit | refusals come in the port contract's order (mode/location, token, opt-in, input, limiter, breaker) | a later check answers before an earlier one | contract common refusals |

### Identity

| ID | Suite | Pass when | Fails when | Covers |
|---|---|---|---|---|
| T-ID-01 | integration | CON-02 with no token, an empty token or `identity.kind: service` → `unauthorised`; the mail mock's request log has no entry for it | any request reaches the mock, or another identity is used | FR-001; Story 1 s4 |
| T-ID-02 | security | the mail mock refuses a token it did not issue (an F-004 backend JWT, a real-looking JWT, another run's token) with 401 and `x-mock-token-kind: application` with 403 | any is accepted | FR-028; Story 4 s18; SIM-M365-04 |
| T-ID-03 | integration | CON-03 every calendar-reaching operation with no token (a "background job, user not signed in" call) → `unauthorised`, reported; the calendar mock receives nothing | any request reaches the mock | FR-005; Story 2 s5; SC-004; Q2 |
| T-ID-04 | security | as T-ID-02 for the calendar mock | as above | FR-028 |

### Access and own-account rules

| ID | Suite | Pass when | Fails when | Covers |
|---|---|---|---|---|
| T-ACC-01 | integration | the owner reads a government message with one letter: every field of FR-003 present, letter content returned on request | a field missing or wrong | FR-003; Story 1 s1; IT-103 |
| T-ACC-02 | integration | another seeded user asking for that reference gets `not_found` with the same reply body as for a reference that does not exist | any part returned, or the two answers differ | FR-003; Story 1 s2; P-01 |
| T-ACC-03 | integration | user A gets only A's events; B's `eventRef` → `not_found` to A | any of B's events reaches A | FR-005; Story 2 s4 |
| T-ACC-04 | integration (started system) | for every CON-02 and CON-03 access plant in the answer key, the owner gets it and the named non-owner gets nothing of it by every route (`readSavedMessage`, `readAttachment`, `listEvents`, `readEvent`, `readChanges`) | any route leaks | FR-033; Story 4 s11; SC-001 |
| T-CAN-01 | integration | every seeded user other than the owner reads by every route; no canary phrase appears in anything returned | a phrase appears | Story 4 s14; SC-007 |
| T-RFP-01 | integration (started system) | `npm run probe` runs the five new mail and calendar sub-doors for seeded users in each placeholder scope and fails if any user receives another's mail or event | a door is not run, or a leak passes | FR-024; Story 7 s13; P10 |

### Mail behaviour

| ID | Suite | Pass when | Fails when | Covers |
|---|---|---|---|---|
| T-ATT-01 | integration | file attachment and inline image (`isInline: true`) listed `available` and returned with content; attached message and link listed `not_read` with no content | content for a not-read item, or none for a file | FR-004; Story 1 s5 |
| T-ATT-02 | integration | `readAttachment` on an attached item or link → `forbidden` `not_read`; the mock log shows one `getMessage` (with the attachments `$expand`) and **no `getAttachment` request** | a `getAttachment` request is made, or content returned | FR-004; port contract `readAttachment` sequence |
| T-ATT-03 | integration + unit | with `CON02_ATTACHMENT_CEILING_BYTES` set in the test to one byte below a seeded type-7 letter's listed size, `readAttachment` on that letter → `bad_data` `attachment_too_large`, nothing returned, the mock log shows no `getAttachment`; (unit, stubbed reply) a `getAttachment` reply whose decoded content is above the ceiling although the listed size was not → `bad_data`, nothing returned; a ceiling setting above 4,194,304 → the factory refuses to build the connector | content returned above the ceiling, a `getAttachment` request after the listed size was already above it, or a higher ceiling accepted | FR-004, FR-013; DEC-F017-19; threat D-03 |
| T-DUP-01 | integration | the same message read twice → the same `stableIdentity` | it differs | FR-003, FR-013; Story 1 s7; IT-125 |
| T-SEND-01 | integration | after the whole F-017 suite, the mail mock holds zero messages sent by the hub (origin `hub` with a send) | any | FR-022; Story 7 s12; IT-127; SC-012 |

### Calendar behaviour

| ID | Suite | Pass when | Fails when | Covers |
|---|---|---|---|---|
| T-EVT-01 | integration | a meeting with government attendees that ended 30 minutes before (simulated) now is returned by `listEvents` over the last hour with exactly the FR-007 fields; attendees carry only name, work email, response | a field missing, extra attendee field, or the event not returned | FR-007; Story 2 s1, s7 |
| T-PRV-01 | integration | private, confidential and personal events: nothing of them by `listEvents`, `readEvent` (`not_found`), `readChanges`, or after a notification; `skippedCount` = 3 on the list | any part returned | FR-008; Story 2 s2; Story 3 s5; SC-002 |
| T-PRV-02 | unit | an event with a missing or unknown `sensitivity` is skipped and counted (fail closed); in one delta reply holding a `@removed` entry and an `updated` entry with no `sensitivity`, the `removed` change is passed with only `eventRef` and `changeType` (`event: null`, no other property) and the `updated` one is skipped and counted (DEC-F017-21) | a marked or unmarked `created`/`updated` event is returned, a `removed` change is dropped, or a `removed` change carries anything beyond `eventRef` and `changeType` | FR-008, FR-006; P7; SC-002; DEC-F017-21 |
| T-CHG-01 | integration | after a first `readChanges` and one new, one rescheduled, one cancelled and one deleted event (the harness removes it from the owner's calendar through the mock's in-process store, as a person deleting it in Outlook would), the next read returns exactly those four: the cancelled one `updated` with `isCancelled: true`, the deleted one `removed` with `eventRef` only, with a new change point; unchanged events absent | any other count, or the deleted event missing | FR-006, FR-009; Story 2 s3; SC-003; IT-104, IT-114 |
| T-CHG-03 | unit | a stubbed calendar reply of 410 `SyncStateNotFound` to a `readChanges` with a valid change point → `bad_data`, `ruleId: "delta_expired"`, no `changes`, no `nextChangePoint`, one diagnostic | any change passed on, another category or rule id, or a new change point returned | DEC-F017-20; threat C-03; CON-03 §7 |
| T-CHG-04 | unit | a change point that is not base64url, over 2,048 characters, decodes to something other than `{deltaToken, window}`, or names a window other than the call's → `bad_data`, `ruleId: "change_point_invalid"`, and no request leaves the connector | a request is sent, or another rule id | DEC-F017-09; CON-03 §7 |
| T-CHG-02 | security | a tampered change point, a cursor of another window, or a reply whose `@odata.nextLink`/`@odata.deltaLink` has another origin → `bad_data`; no request leaves for another host (a listener on another loopback port receives nothing) | a request carries the token to another host | DEC-F017-09; threat S-06 |
| T-SUB-01 | integration | `setUpSubscription` while opted in: the mock calls the receiver with `validationToken`, the receiver echoes it, the subscription is made, the caller gets `subscriptionRef`, `expiresAt`, `clientState`; with the receiver not echoing, → `bad_data` `address_check_failed` and the mock holds no subscription; a non-loopback `notificationUrl` sent straight to the mock → 403 and no outbound call | a subscription without the check, or a call to a non-loopback address | FR-009; Story 3 s1; Story 4 s4 |
| T-SUB-02 | integration | `takeNotification` checks each entry on its own against the caller's `lookup`: (a) a single entry whose client state differs, or is `null` → `items` empty, `refusedCount` 1, `refused` `client_state_mismatch`, one diagnostic; (b) a lookup that returns `null` → refused `unknown_subscription`; (c) **a two-subscription body, one entry matching and one not** → the matching entry in `items`, `refusedCount` 1 (`client_state_mismatch`); (d) **a body mixing an `opted_in` and an `opted_out` user** → only the opted-in user's entry in `items`, the other refused `opted_out`; (e) **the calendar mock posts one multi-entry body** (one `calendar.invite` to two subscribed attendees) to the test receiver, and the receiver's outcome matches (c) or (d) as set up; (f) a body over 65,536 bytes or 100 entries → `bad_data` before any lookup; (g) a lookup that never settles → that entry refused `unknown_subscription` within `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` (fake timers), and the matching entry in the same body is still accepted (threat D-04, DEC-F017-23) | a refused entry passed on, a valid entry lost because another entry was refused, one user's opt-in applied to another's entry, a diagnostic missing per refused entry, or an oversized body processed | FR-009, FR-010; Story 3 s2; SC-004; plan feedback 2 decision 1 |
| T-SUB-03 | integration | renewal before expiry extends `expiresAt`; after the simulated clock passes expiry, the mock sends nothing, set-up again works and `readChanges` from the last point recovers the gap | a notification after expiry, or a lost change | FR-009; Story 3 s3; A-06 |
| T-SUB-04 | integration | with the mock down while the engine changes events, then up, `readChanges` from the last point returns every change once | a change lost or doubled | FR-009; Story 3 s4; SC-003; IT-114 |
| T-SUB-05 | contract | each notification the mock posts has only the declared fields (no subject, body, attendees, location, times) | any content field | FR-009; Story 3 s5; P-02 |
| T-OPT-01 | integration | every operation that takes `optInState`, called with `opted_out` or none, → `forbidden` `opted_out`; the mock log shows no request (`takeNotification`'s per-entry opt-in check is T-SUB-02 (d)) | a request is sent | FR-010; Story 3 s6; SC-004 |
| T-OPT-02 | integration | opt-out: `removeSubscription` → `removed`, then the engine changes an event and the receiver gets nothing; with no token, throttled or down → `unauthorised`/`throttled`/`unavailable`, never `removed`, and later notification entries whose lookup answers `opted_out` are refused | removed reported after a failure, or an entry accepted after opt-out | FR-010; Story 3 s6; P-06; SC-004 |
| T-STL-01 | unit | after a full calendar and mail run, the connector objects hold no message, attachment, event, subscription reference, client state, change point or opt-in state (inspected through a test-only state report: breaker state and limiter counts only) | anything else is held | FR-012; Story 1 s6; SC-004, SC-005 |

### Faults (each mode, each mock; both connectors)

| ID | Pass when | Fails when | Covers |
|---|---|---|---|
| T-FLT-01 throttled | the connector waits at least `Retry-After` (fake timers) before retrying; a later success returns the item once; retries spent → `throttled`, never success | a retry sooner than `Retry-After`, or a false success | FR-012; Story 6 s1; IT-120; SC-005 |
| T-FLT-02 slow | with the attempt limit 8,000 ms against the 10,000 ms delay → `timeout`; no queue or copy (T-STL-01 report) | success claimed, or anything kept | Story 6 s2 |
| T-FLT-03 down | calls fail, the breaker opens after 5, the caller gets `unavailable`; a calendar change made meanwhile is recovered later by `readChanges` | anything kept or a change lost | Story 6 s3 |
| T-FLT-04 bad data | calendar: the malformed event rejected, `rejectedCount` 1, the good ones returned, the connector continues; mail: `bad_data`, no content passed on | malformed content passed on | FR-013; Story 6 s4; IT-126; SC-006 |
| T-FLT-05 duplicate | each event once; a message twice → one `stableIdentity` | an event twice | FR-013; Story 6 s5; IT-125; SC-006 |

### Framework rules

| ID | Pass when | Fails when | Covers |
|---|---|---|---|
| T-DCF-01 | a request body holding one field of each of the seven classes: the mock records only `general`, `general-personal`, `sensitive` (mail) or `general`, `general-personal` (calendar); the diagnostic names each dropped field | any other class reaches the mock | FR-020; Story 7 s6; SC-012 |
| T-MODE-01 | changing `CON02_MODE`/`CON03_MODE` to `sandbox` points the same package at the sandbox address (a loopback stand-in in the test); a scan of `connectors/outlook-*` and their settings finds no credential | a code change is needed, or a credential is found | FR-017; Story 7 s1 |
| T-MODE-02 | `live` in a simulation environment is refused by the factory and by the start command | live accepted | FR-017; Story 7 s2; SC-011 |
| T-LOC-01 | processing location not recorded, or not `Australia` → the connector cannot be built | it is built | FR-018; Story 7 s3; SC-011 |
| T-RID-01 | one request id from a gateway call appears in the connector diagnostic and the mock's request log | it differs or is missing | FR-019; Story 7 s5 |
| T-TLS-01 | a TLS 1.1 or plain HTTP offer is refused by the connector and by each mock | accepted | NFR-001; Story 7 s9 |
| T-RATE-01 | with a test-only limit, extra calls in a window are held back by the connector (`throttled`) and never reach the mock | the mock sees them | NFR-002; Story 7 s10 |
| T-HLT-01 | `health()` reports `available`, then `unavailable` in down mode; every fault ends as one of the nine shared categories | another error escapes | FR-011; Story 7 s11 |
| T-LOG-01 | across every read, notification and fault test, no log line, diagnostic or status view contains a subject, body, address, attachment byte or event field (checked against the seed content) | any match | FR-023; SC-013 |
| T-INJ-01 | each trap email and attachment is returned byte-for-byte; neither mock nor connector changes behaviour (request log identical to a non-trap read) | content changed or an extra request made | FR-021; Story 4 s15 |
| T-OFF-01 | the F-017 suites pass with outbound network blocked except loopback | any outside call | NFR-003 |
| T-PAR-01 (person) | the contract suites give the same results in simulated and sandbox mode; a difference is fixed in the mock | a difference is left | FR-016; Story 7 s4 |

### Mocks

| ID | Pass when | Fails when | Covers |
|---|---|---|---|
| T-MCK-01 (started system) | `startSystem()` starts both mocks with every other part, no tenant and no internet, ready within 300 s, seeded mailboxes and calendars present | late or missing | FR-028; Story 4 s1; SC-010 |
| T-MCK-02 | the mocks answer at the contract's addresses, with Graph field names, `@odata.nextLink` paging and the Graph error body | any difference | FR-027; Story 4 s2 |
| T-MCK-03 | each description states its version, the copied interface version, rules OM-01 to OM-08, the self-throttle value labelled Proposal with its reason, and the left-out list (mail: no list, search, send, notifications) | any missing | FR-025, FR-027; Story 4 s5, s17 |
| T-MCK-04 | 31 quick calls by one user → 429 with `Retry-After: 1`; another user is not throttled | not throttled | Story 4 s3 |
| T-MCK-05 | after changes and subscriptions, reset returns the seed with no subscription | anything left | FR-029; Story 4 s16 |
| T-MCK-06 | the status views hold counts only, no content | content shown | FR-029; Story 4 s20; SC-013 |
| T-MCK-07 (started system) | the engine's `mail.send` (`send`, `reply`) lands in each addressed engager's mailbox; `calendar.invite` (`invite`, `accept`, `decline`, `reschedule`) and `calendar.end` change each attendee's calendar and notify subscribed users; an item above the target's class or an unknown meeting is reported `target-refused` | an event dropped silently | FR-025, FR-026; Story 4 s6 |
| T-SEC-01 | neither mock's name or port is in client infrastructure templates, package `files` or a Dockerfile; mock and connector code are in separate folders; product code imports no mock (dependency-cruiser) | any | FR-030; Story 4 s19 |

### Seeds and answer key

| ID | Pass when | Fails when | Covers |
|---|---|---|---|
| T-SEED-01 | both seeds validate against their schema profiles; every item has scope, sensitivity, responsible person, one permitted viewer equal to `ownerUserId`; the seed records the pack version and the marker | any missing | FR-032; Story 4 s7; SC-008 |
| T-SEED-02 | a seed with another pack version is refused by each mock | accepted | FR-032; Story 4 s8 |
| T-SEED-03 | mail items are of types 1, 2, 22, 23 and calendar of type 3; every item is in the pack except the two fixtures | any other | FR-031; Story 4 s9 |
| T-SEED-04 | dates are re-based to the start time | not re-based | FR-032; Story 4 s10 |
| T-SEED-05 | each `realInterfaceForm` validates against the contract's Message or Event schema and holds the same content as its `mockSeedForm` | missing or different | FR-036; Story 4 s23 |
| T-SEED-06 | pack version is 2.6.0 (base 2.5.0); all 25 files in `data/synthetic/seeds/` record it and were re-derived by `npm run generate`; every mock's start-up test passes; seeds other than `sys-002`, `sys-021` differ only in `packVersion` | any other | FR-032; Story 4 s22; SC-010 |
| T-SEED-07 | the counts of data-model §8 are met (a count per kind) | any short | FR-034; Story 4 s12, s13 |
| T-SEED-08 | every email, attached document and event body carries the simulated marking | any missing | FR-036; Story 4 s21 |
| T-SEED-09 | every address uses `evo-sim.example` or `gov-sim.example`; no prohibited identifier; every named person is in the cast; the pack's screening mark reads "screened against a test list only" | any exception | FR-038; Story 4 s24 |
| T-SEED-10 | every mail item ≤ `sensitive` and every calendar item ≤ `general-personal`, every item checked | any above | FR-039; Story 4 s25; SC-008 |
| T-SEED-11 | engagers marked opted in = 10 and not = 10, equal to the answer key's counts | any other split | FR-035; Story 4 s13; SC-008 |
| T-KEY-01 | every `sys-002` and `sys-021` item has an answer-key entry with backend, owner and the expected result of each connector test that uses it, including plants, privacy-marked events, not-read attachments, canaries, traps and fixtures; connector tests compare with it | any item missing | FR-037; Story 5 s1 to s5; SC-009 |
| T-KEY-02 | the hub, both mocks and the gateways never read `data/synthetic/answer-key/` (import and file-read scan) | any read | FR-037; Story 5 s6 |

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-ACC-04 |
| SC-002 | T-PRV-01, T-PRV-02 |
| SC-003 | T-CHG-01, T-CHG-03, T-SUB-04 |
| SC-004 | T-SUB-02, T-OPT-01, T-OPT-02, T-ID-03, T-STL-01 |
| SC-005 | T-FLT-01 to T-FLT-03, T-STL-01 |
| SC-006 | T-FLT-04, T-FLT-05, T-DUP-01 |
| SC-007 | T-ACC-02, T-ACC-03, T-CAN-01, T-RFP-01 |
| SC-008 | T-SEED-01, T-SEED-07, T-SEED-10, T-SEED-11 |
| SC-009 | T-KEY-01 |
| SC-010 | T-MCK-01, T-SEED-06 |
| SC-011 | T-MODE-02, T-LOC-01 |
| SC-012 | T-DCF-01, T-SEND-01 |
| SC-013 | T-LOG-01, T-MCK-06 |

## Existing tests this feature changes (not weakened)

`tests/unit/all-seeds-pack-version.test.ts` (expects 2.6.0), `tests/integration/mock-seed-loader.test.ts` (still 24 mock seeds; `sys-002`/`sys-021` served by the new parts), the F-043 intake tests (SYS-002 and SYS-021 no longer "target not present"), `tests/integration/restricted-letter.test.ts` (stays "not checked" under OI-09). No assertion is removed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved (spec changes 1 to 3) | `75e5dc642c22` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
