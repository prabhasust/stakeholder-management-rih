# Data model: Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3).** Values the two connectors take and return (in-process, hub form), the settings, the seeds, the answer-key entries and the one mapping per connector. Neither connector stores anything: there is **no hub table** in this feature (D12, P20). Spellings here are the ones used in `plan.md`, `contracts/` and `docs/architecture/architecture.md` §10. Labels as in `research.md`.

## 1. Call context (both connectors)

| Field | Type | Rule | Source |
|---|---|---|---|
| `identity` | `ConnectorIdentity` (F-002) | `kind` must be `signed-in`; `service` is refused `unauthorised` before any request | FR-001, FR-005; Q2 |
| `userToken` | string, 1 to 8,192 characters | Missing or empty → `unauthorised` ("not signed in"); never logged or kept | FR-001, FR-005, FR-023 |
| `requestContext` | `RequestContext` (F-002) | `requestIdentifier` sent as `client-request-id` | FR-019 |

Type name: `CallContext`, the same shape as F-005's (`identity`, `userToken`, `requestContext`; P3 reuse). It is declared in each connector's `port.ts`, because the rule `connectors-are-independent` forbids one connector importing another (**Observed** `.dependency-cruiser.cjs`). A unit test checks the two declarations stay identical.

## 2. Mail values (CON-02, `MailPort`)

### 2.1 `SavedMessage` (returned by `readSavedMessage`)

| Field | Type | Data class | Source |
|---|---|---|---|
| `messageRef` | string ≤ 512 | general | FR-003 |
| `stableIdentity` | string ≤ 998 (Graph `internetMessageId`) | general | FR-003, IT-125; DEC-F017-07 |
| `conversationRef` | string ≤ 512 | general | FR-003 |
| `subject` | string ≤ 1,024 | general | FR-003 |
| `sentAt`, `receivedAt` | ISO 8601 date-time | general | FR-003 |
| `sender` | `MailPerson {name, workEmail}` | general-personal | FR-003, BRU-13 |
| `recipients` | `MailRecipient {name, workEmail, kind: "to" \| "cc"}`[] (≤ 500) | general-personal | FR-003 |
| `body` | `{format: "text" \| "html", content: string}` | sensitive at most | FR-003, Q3 |
| `attachments` | `AttachmentSummary`[] (≤ 250) | general | FR-003, FR-004 |

### 2.2 `AttachmentSummary` and `AttachmentContent`

| Field | Type | Rule |
|---|---|---|
| `attachmentRef` | string ≤ 512 | |
| `name` | string ≤ 255 | |
| `kind` | `file` \| `attached_item` \| `link` | Graph `fileAttachment` → `file`; `itemAttachment` → `attached_item`; `referenceAttachment` → `link` (Q6) |
| `mediaType` | string ≤ 255 or `null` | |
| `sizeBytes` | integer ≥ 0 | |
| `isInline` | boolean | |
| `contentStatus` | `available` \| `not_read` | `not_read` for `attached_item` and `link` (FR-004) |

`AttachmentContent` (returned by `readAttachment` for `kind: file` only): the summary plus `content` (bytes, base64 in the contract) — class `sensitive` at most; `sizeBytes` and the decoded `content` are each at most the attachment ceiling (§4, DEC-F017-19). `readAttachment` on `attached_item` or `link` → `forbidden`, `ruleId: "not_read"`, no content and no `getAttachment` request. Above the ceiling → `bad_data`, `ruleId: "attachment_too_large"`, nothing returned. The request sequence is in `contracts/outlook-ports.md`.

## 3. Calendar values (CON-03, `CalendarPort`)

### 3.1 Inputs every calendar call carries (decision 2; FR-010)

| Field | Type | Rule |
|---|---|---|
| `optInState` | `opted_in` \| `opted_out` | Required on every operation except `removeSubscription`, `answerAddressCheck`, `health`, `capabilities`. `opted_out` or missing → `forbidden` (`ruleId: "opted_out"`), no request sent |
| `window` | `{start, end}` ISO 8601 | `end` > `start`; at most 31 days (**Proposal** input limit) |
| `changePoint` | opaque string ≤ 2,048 or `null` | `null` = first read; any other value must decode to `{deltaToken, window}` or → `bad_data` (DEC-F017-09) |
| `pageSize` | integer 1 to 100, default 50 | |

### 3.2 `CalendarEvent`

| Field | Type | Data class | Source |
|---|---|---|---|
| `eventRef` | string ≤ 512 | general | FR-007 |
| `subject` | string ≤ 1,024 | general-personal at most | FR-007, Q3 |
| `start`, `end` | ISO 8601 date-time with `timeZone` | general-personal | FR-007 |
| `organiser` | `CalendarPerson {name, workEmail}` | general-personal | FR-007 |
| `attendees` | `CalendarAttendee {name, workEmail, response}`[] (≤ 500); `response` ∈ `none`, `accepted`, `tentative`, `declined`, `organiser`, `not_responded` | general-personal | FR-007, BRU-13 |
| `location` | string ≤ 1,024 or `null` | general-personal | FR-007 |
| `isOnlineMeeting` | boolean | general | FR-007 |
| `seriesRef` | string ≤ 512 or `null` | general | FR-007 |
| `isCancelled` | boolean | general | FR-007, IT-104 |
| `body` | `{format, content}` | general-personal at most | FR-007, Q3 |

`privacyMarking` (`none`, `personal`, `private`, `confidential`) is read from Graph `sensitivity` inside the connector, used only to skip, and **never returned** (FR-008, DEC-F017-08). A missing or unknown value is treated as not `none` and skipped (P7, fail closed). **One exception (DEC-F017-21)**: a `removed` change (§3.3) has no event and so no marking; it bypasses the skip and carries only `eventRef` and `changeType`, the same data a `deleted` notification already carries through `takeNotification`. A `created` or `updated` change with a missing or unknown marking is still skipped.

### 3.3 Pages and changes

| Type | Fields |
|---|---|
| `EventPage` (`listEvents`) | `events: CalendarEvent[]`, `skippedCount` (privacy-marked, Q5), `rejectedCount` (malformed, FR-013), `nextCursor` (opaque, bound to the same window; ≤ 2,048) or `null` |
| `ChangePage` (`readChanges`) | `changes: EventChange[]`, `skippedCount`, `rejectedCount`, `nextChangePoint` (when the read is complete) or `nextCursor` (more pages) |
| `EventChange` | `changeType: created \| updated \| removed`, `eventRef`, `event: CalendarEvent \| null` (`null` for `removed`); a cancelled event is `updated` with `isCancelled: true`. A `removed` change bypasses the privacy-marking skip and carries `eventRef` and `changeType` only (DEC-F017-21); `created` and `updated` pass the skip |

Duplicates (same `eventRef` twice in one read, fault mode `duplicate`) are returned once (FR-013).

### 3.4 Subscriptions and notifications (decision 2; held by the caller)

| Type | Fields | Kept by the connector? |
|---|---|---|
| `SubscriptionGrant` (`setUpSubscription`, `renewSubscription`) | `subscriptionRef` (≤ 512), `expiresAt`, `clientState` (43 characters, base64url; only on set-up) | No (CF-04) |
| `RemovalResult` (`removeSubscription`) | `removed: true` on success only; any failure is a `ConnectorFailureResult` | No |
| `IncomingNotification` (`takeNotification` input) | `notification` (the body as received, ≤ 65,536 bytes, 1 to 100 entries), `lookup` (the caller's function: `subscriptionRef` → `ExpectedSubscription` or `null`) | No |
| `ExpectedSubscription` (what `lookup` returns, per subscription) | `clientState` (string ≤ 128), `optInState` (`opted_in` \| `opted_out`) | No (looked up per call; F-018 holds it) |
| `NotificationOutcome` (`takeNotification` output) | `items: {subscriptionRef, changeType, eventRef}[]` for each accepted entry; `refusedCount`; `refused: {subscriptionRef, ruleId}[]` with `ruleId` ∈ `unknown_subscription`, `client_state_mismatch`, `opted_out` | No |

**Each notification entry is checked on its own** (plan feedback 2 decision 1): an entry is accepted only if `lookup` finds its subscription, its `clientState` equals the looked-up one (constant-time) and the looked-up `optInState` is `opted_in`. Other entries in the same body are refused and counted, with one diagnostic each; they never cause an accepted entry to be refused. Order and rule ids: `contracts/outlook-ports.md`.

**States of a subscription** (as the caller sees them; the connector holds none): `requested` → (address check passes) `active` → `renewed` (back to `active`) → `expired` or `removed`. Address check fails → `not_made` (`bad_data`, `ruleId: "address_check_failed"`). The mock holds the same states per run (`mock-specifications/calendar-mock.md`).

## 4. Settings (one setting per environment; read only by each connector's `index.ts`)

| Setting | CON-02 | CON-03 | Value in simulated mode |
|---|---|---|---|
| Mode | `CON02_MODE` | `CON03_MODE` | `simulated` (live refused, F-002 `selectConnectorMode`) |
| Address | `CON02_SIMULATED_URL`, `CON02_SANDBOX_URL` | `CON03_SIMULATED_URL`, `CON03_SANDBOX_URL` | `https://127.0.0.1:3445/v1.0`, `https://127.0.0.1:3446/v1.0` |
| Processing location | `CON02_PROCESSING_LOCATION` | `CON03_PROCESSING_LOCATION` | `Australia` for the mock; not recorded or other → cannot be enabled (FR-018, P-03) |
| Approved classes | catalogue SYS-002 | catalogue SYS-021 | `general`, `general-personal`, `sensitive` / `general`, `general-personal` |
| Request limit | `CON02_REQUEST_LIMIT_PER_SECOND` | `CON03_REQUEST_LIMIT_PER_SECOND` | test-only (Q8) |
| CA certificate | `CON02_SIMULATED_CA_PATH` | `CON03_SIMULATED_CA_PATH` | `.local/tls` certificate |
| Receiving address | — | `CON03_NOTIFICATION_ADDRESS` | a loopback HTTPS address (tests) |
| Subscription lifetime | — | `CON03_SUBSCRIPTION_LIFETIME_MINUTES` | 4,230 (DEC-F017-10) |
| Attachment ceiling | `CON02_ATTACHMENT_CEILING_BYTES` | — | 4,194,304 (4 MiB), also the maximum: a lower value is accepted, a higher one stops the factory. **Proposal** (DEC-F017-19): no approved source gives a value; 4 MiB is CON-05's document ceiling, so the connector never reads content the hub could not store. The architect confirms or changes it before G5 |
| Lookup time limit (`takeNotification`) | — | `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS` | 1,000, also the maximum: a lower value is accepted, a higher one stops the factory. A lookup that has not settled in time refuses that entry `unknown_subscription`. **Proposal** (DEC-F017-23, threat D-04): no approved source gives a value; the architect confirms it before G5 |

The connectors hold **no credential of their own** (FR-017): the user's delegated token is the only identity towards Outlook. The F-002 `SecretStore` is still the path for any later one; a test proves no credential is in code or settings.

## 5. Data classes each connector sends (FR-020, Q3)

What the connectors **send** to Outlook is references, windows, delta tokens, subscription fields and the receiving address, all `general`. The F-002 filter (`filterDataClassFields`) runs on every outgoing body with the target's classes; a field of any other class is dropped and named in the diagnostic (CF-09; T-DCF-01 sends one field of each of the seven classes).

| Target | Approved | Dropped |
|---|---|---|
| SYS-002 | `general`, `general-personal`, `sensitive` | `restricted`, `opinion`, `security`, `prohibited` |
| SYS-021 | `general`, `general-personal` | `sensitive`, `restricted`, `opinion`, `security`, `prohibited` |

## 6. Rules each mock applies (its copy; SIM-MCK-16, FR-027)

| Rule | Mail mock | Calendar mock |
|---|---|---|
| OM-01 own mailbox / own calendar only | A message is returned only to the seeded user who owns the mailbox copy; anyone else gets Graph's 404 `ErrorItemNotFound`, the same as for a missing id | Same for events |
| OM-02 token | Only a token this mock issued for this run, kind `delegated`; real or F-004 tokens → 401; `application` → 403 | Same |
| OM-03 `/me` only | No `/users/{id}` route exists | Same |
| OM-04 privacy marking | — | `sensitivity` held as seeded and returned to the owner, as the real service does (the connector skips) |
| OM-05 address check and expiry | — | Subscription only after a 200 echo of `validationToken` within 10,000 ms; expiry; nothing sent after expiry or removal; loopback addresses only |
| OM-06 self-throttle | 30 requests per user per 1,000 ms → 429, `Retry-After: 1` (P-05) | Same |
| OM-07 class ceiling at intake | Nothing above `sensitive` | Nothing above `general-personal` |
| OM-08 content as data | Returned unchanged; never acted on | Same |

Rule ids `OM-01` to `OM-08` are new (no merged mock defines rules for Outlook; **Observed** DS-* and RS-* belong to F-007 and F-005), so they are defined here for the first time (P3).

## 7. Mapping (one file per connector; FR-015)

**`connectors/outlook-mail/mapping.ts`**

| Graph field | Hub field |
|---|---|
| `id` | `messageRef` |
| `internetMessageId` | `stableIdentity` |
| `conversationId` | `conversationRef` |
| `subject` | `subject` |
| `sentDateTime`, `receivedDateTime` | `sentAt`, `receivedAt` |
| `from.emailAddress.{name,address}` | `sender.{name,workEmail}` |
| `toRecipients[]`, `ccRecipients[]` | `recipients[]` with `kind` |
| `body.{contentType,content}` | `body.{format,content}` (`html`/`text`) |
| `attachments[].{id,name,contentType,size,isInline,@odata.type}` | `attachments[].{attachmentRef,name,mediaType,sizeBytes,isInline,kind}` |
| `fileAttachment.contentBytes` | `content` |

**`connectors/outlook-calendar/mapping.ts`**

| Graph field | Hub field |
|---|---|
| `id` | `eventRef` |
| `subject`, `body` | `subject`, `body` |
| `start`, `end` (`dateTime`, `timeZone`) | `start`, `end` |
| `organizer.emailAddress` | `organiser` |
| `attendees[].emailAddress`, `attendees[].status.response` | `attendees[].{name,workEmail,response}` (`none` → `none`, `organizer` → `organiser`, `tentativelyAccepted` → `tentative`, `accepted` → `accepted`, `declined` → `declined`, `notResponded` → `not_responded`) |
| `location.displayName` | `location` |
| `isOnlineMeeting`, `seriesMasterId`, `isCancelled` | `isOnlineMeeting`, `seriesRef`, `isCancelled` |
| `sensitivity` | `privacyMarking` (internal only; never returned) |
| `@removed` | `changeType: removed` |
| `subscription.{id,expirationDateTime,clientState}` | `subscriptionRef`, `expiresAt`, `clientState` |

Any other Graph field is dropped by the mapping (no Outlook data type leaves the connector, CF-03; T-MAP-01).

## 8. Seeds (`data/synthetic/seeds/sys-002.json`, `sys-021.json`; pack 2.6.0)

Profiles of F-003's `mock-seed.schema.json`: `contracts/mail-seed.schema.json` and `contracts/calendar-seed.schema.json`.

**Every record** (SYN-SEED-02, FR-032): `itemId`, `scope`, `sensitivity`, `dataClass`, `responsiblePersonId`, `permittedViewers` (exactly one seeded hub user: the owner), `ownerUserId` (the mailbox or calendar it is in; new field), `dateOffset` (days, SYN-TIM-01), `rebasingRuleId`, `simulatedMarking`, `realInterfaceForm` (the Graph JSON), `mockSeedForm` (hub-side), `sentiment` (null). A message to several seeded users, or an event with several seeded attendees, is one record per owner, each with its own `itemId` suffix `-Unnn` and the same `stableIdentity` (FR-032 assumption).

**Mail `mockSeedForm`**: `subject`, `from`, `to[]`, `cc[]`, `body`, `simulatedFooter`, `receivedOffsetMinutes`, `conversationKey`, `stableIdentity`, `attachments[] {name, kind, mediaType, sizeBytes, isInline, contentItemId \| null}`, `contentType` (1, 2, 22 or 23).

**Calendar `mockSeedForm`**: `subject`, `organiser`, `attendees[] {personId, response}`, `body`, `simulatedMarking`, `startOffsetMinutes`, `durationMinutes`, `location`, `isOnlineMeeting`, `seriesKey \| null`, `isCancelled`, `privacyMarking`, `rescheduledFromOffsetMinutes \| null`.

**Minimum counts (FR-034; Story 4 scenarios 12 and 13)**: mail — one each of types 1, 22, 23; one type-2 thread of ≥ 2 messages; one message with a type-7 letter attached; one with an inline image; one with an attached message; one with a link; one received from a government sender in Retail-facing; the pack's CON-02 plants (3 in pack 2.5.0); 2 fault fixtures; ≥ 1 trap; ≥ 1 canary. Calendar — one ended event with government attendees (and one that ended within the last hour of T); one with no government attendee; one each `private`, `confidential`, `personal`; one series with one changed occurrence; one rescheduled; one cancelled; the CON-03 plants (2); 2 fault fixtures; ≥ 1 canary. Opt-in: 10 of the 20 engagers (DEC-F017-13).

**Classes (Q3, FR-039)**: every mail record ≤ `sensitive`; every calendar record ≤ `general-personal`.

**Opt-in mark**: `data/synthetic/generated/seeded-hub-users.json` gains `calendarOptIn: true | false` on each user with `personaKey` `engager` (seed and answer key only; F-018 holds the real opt-in).

## 9. Answer-key entries (`data/synthetic/answer-key/answer-key.json`; FR-037)

For every `sys-002` and `sys-021` record, `seededBackends: ["SYS-002"]` or `["SYS-021"]`, `ownerUserId`, and `connectorTests: {testId, personaId, expected}[]` (F-005's shape, **Observed**), where `expected` is one of: `returned`, `not_found`, `skipped` (privacy-marked; nothing returned by any route), `not_read` (attached item or link), `bad_data`, `returned_once`, `canary_owner_only`, `returned_unchanged_not_acted_on`. A summary entry `calendarOptIn {optedIn: 10, notOptedIn: 10}` (FR-035). Builder: `data/synthetic/outlook-answer-key.ts`, merged as `addOutlookAnswerKey` in `generate-pack.ts` (the F-007 pattern). Never loaded by the hub or a mock (SYN-KEY-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `specs/017-outlook-mail-and-calendar/research.md` | this stage | see the G3 pack |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `.dependency-cruiser.cjs` | Unversioned | `0896476c1943` |
