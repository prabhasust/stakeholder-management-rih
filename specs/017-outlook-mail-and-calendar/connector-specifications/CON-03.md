# Connector specification (D11) — CON-03 Outlook calendar

**Ready for review (G3).** Copied to `connectors/outlook-calendar/SPEC.md` as a pointer at implement. Tested against `mocks/outlook-calendar` in simulated mode; sandbox is run by a person. Labels as in `research.md`.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Outlook calendar |
| Connector ID | `CON-03` |
| Target system | `SYS-021` Outlook calendar (catalogue 2.7.0: `pattern: bff + connector`, `acts_as: signed-in user (delegated, own calendar only)`, classes `general`, `general-personal`, residency placeholder, note "Opt-in and revocable") |
| Wave | 1 |
| Mock service | `mocks/outlook-calendar` (built in F-017 before the connector, CF-17) |
| Acts as | The signed-in user only, own calendar only, in their session (Decision Q2). No service identity, application permission, standing grant or offline token. **No read is made with no user present** (OI-08) |
| Owner | Connector engineer (tech lead in this build) |
| Requirement IDs | FR-005 to FR-024, NFR-001 to NFR-004 |
| Live in release | MVP (catalogue); refused on every path in this build |
| Approvals for the target | Graph `adopt`; permission per §4 (OI-01) |

## 2. Pattern and port

- Pattern: BFF + connector (IA-01: hub rules on the result; the target throttles; personal data).
- Port: `CalendarPort` 1.0.0 (`contracts/outlook-ports.md`).
- Called by: `services/bff/src/outlook/calendar-gateway.ts` (F-017, no route); later F-018 (matching in the user's session; its notification receiving route; through F-012 for scheduled work, which makes no calendar read with no user present).
- State: none between calls (CF-04; ADR-F017-03). The caller supplies `optInState` and `changePoint` on each call, and for `takeNotification` a `lookup(subscriptionRef) → {clientState, optInState} | null` checked per entry (plan feedback 2 decision 1); the connector returns `nextChangePoint`, `subscriptionRef`, `expiresAt`, `clientState`.
- Settings: `CON03_MODE`, `CON03_SIMULATED_URL`, `CON03_SANDBOX_URL`, `CON03_PROCESSING_LOCATION`, `CON03_REQUEST_LIMIT_PER_SECOND`, `CON03_SIMULATED_CA_PATH`, `CON03_NOTIFICATION_ADDRESS`, `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, `CON03_SUBSCRIPTION_LIFETIME_MINUTES` (whole minutes, 1 to 4,230; 4,230 when left out; a higher value stops the factory; DEC-F017-10, [Confirm]; mid-build decision 3).

## 3. Operations

| Operation | Direction | Graph v1.0 call | Needs the user's token? | Idempotent? |
|---|---|---|---|---|
| List events in a window | read | `listCalendarView` (paged) | Yes | Yes |
| Read one event | read | `getEvent` | Yes | Yes |
| Report changes since a point | read | `calendarViewDelta` | Yes | Yes (same point, same answer until a change) |
| Set up a subscription | write (subscription only) | `createSubscription` (after the address check) | Yes | No: each call makes a new one; the caller keeps one per user |
| Renew a subscription | write (subscription only) | `renewSubscription` | Yes | Yes |
| Remove a subscription | write (subscription only) | `deleteSubscription` | Yes | Yes (`not_found` once gone) |
| Answer the address check | — | none | No | Yes |
| Take in a notification | — | none | No | Yes |
| Health, list of operations | — | none | No | Yes |

Not offered: create, change, accept, decline or delete an event; any operation naming a calendar. Every event from any read route passes the privacy-marking skip (`private`, `confidential`, `personal`, or missing/unknown → skipped and counted; FR-008, Q5). **One exception, DEC-F017-21** (owner: security lead; recorded by the coordinator at plan feedback 2 for the security lead to confirm before G5): a `removed` change from `readChanges` has no event and no marking; it bypasses the skip and carries only `eventRef` and `changeType`, the same data a `deleted` notification already carries. A `created` or `updated` change with a missing or unknown marking is still skipped (fail closed).

## 4. Authentication and permissions

| Identity used | Type | Permission | Register entry |
|---|---|---|---|
| The signed-in user (simulated: mock token mapped by the gateway; sandbox: the user's delegated Graph token) | delegated | The register's delegated calendar read entry (own calendar) | `proposed` (OI-01); not named in code while proposed (DEC-F017-17) |
| (none) for notifications | — | Checked by client state supplied by the caller (MS-11) | — |

No credential of the connector's own exists. **Gap (OI-F017-03)**: no on-behalf-of exchange exists yet (F-004).

## 5. Data

| Hub field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `eventRef`, window, delta token, `subscriptionRef`, request id | `general` | Yes | To read and subscribe |
| Subscription body: `changeType`, `resource` (`me/events`), `notificationUrl` (the setting), `expirationDateTime`, `clientState` | `general` | Yes | SIM-M365-03 |
| Returned event fields | `general-personal` at most | — | Q3 |
| `privacyMarking` | — | Never returned | FR-008 |

Classes the target may receive: `general`, `general-personal`; the F-002 filter drops any other (T-DCF-01). Processing location must be `Australia` (FR-018; OI-03).

## 6. Limits and behaviour (**Proposal**, research R-06, R-09)

| Item | Value |
|---|---|
| Rate limit | Per-user limiter (F-002) at half the configured limit, one count per request, checked before the breaker; a full limiter refuses `throttled` with the wait, and nothing is sent. Test-only limit; headroom F-036 |
| Time limit per attempt | 8,000 ms (< 10 s slow mode) |
| Budget per call | 30,000 ms |
| Retries and back-off | 2; 500 ms doubling with jitter; never sooner than `Retry-After`; ends at once when `Retry-After` uses the whole budget. Every request is retried, the subscription requests included (D-18b) |
| Circuit breaker | 5 calls in a row `unavailable` or `timeout` → open 30,000 ms |
| Lookup time limit (notifications) | 1,000 ms per `lookup` call, setting `CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`, may be lowered, never raised; a lookup not settled in time refuses that entry `unknown_subscription`. **Proposal** (DEC-F017-23): the architect confirms it before G5 |
| Health | A TLS connection to the configured address (no token, no calendar read) and the breaker closed |
| Window | ≤ 31 days |
| Page size | 1 to 100, default 50 |
| Subscription lifetime asked for | `CON03_SUBSCRIPTION_LIFETIME_MINUTES`, at most and by default 4,230 minutes [Confirm] |
| Notification body | ≤ 65,536 bytes, ≤ 100 entries |

## 7. Errors

| Vendor response or check | Shared category | What the hub does |
|---|---|---|
| No token or a service identity | `unauthorised` | Refused before any request; reported |
| Opt-in state `opted_out` or missing | `forbidden` (`opted_out`) | Refused before any request |
| Notification entry: lookup finds no subscription | entry refused (`unknown_subscription`) | That entry passed nowhere; counted in `refusedCount`; one diagnostic; other entries still checked |
| Notification entry: client state differs or is `null` | entry refused (`client_state_mismatch`) | as above |
| Notification entry: looked-up opt-in state not `opted_in` | entry refused (`opted_out`) | as above |
| Notification body fails the contract | `bad_data` | Nothing passed on |
| 400 `ValidationError` on set-up | `bad_data` (`address_check_failed`) | No subscription |
| 410 `SyncStateNotFound` | `bad_data` (`delta_expired`) | Nothing passed on; caller re-reads the window (DEC-F017-20) |
| Change point does not decode, or names another window | `bad_data` (`change_point_invalid`) | No request sent |
| A malformed event in a page | — | Rejected, counted in `rejectedCount`, reported; the good ones returned |
| 401 | `unauthorised` | The user signs in again (F-004) |
| 403 | `forbidden` | Report |
| 404 | `not_found` | One answer for a missing event, another user's, and a privacy-marked one |
| 429 + `Retry-After` | `throttled` | Wait, retry within budget |
| The per-user limiter is full | `throttled` (with the wait) | Refused before any request; nothing sent |
| 502, 503, 504, refused, breaker open | `unavailable` | Back off; breaker |
| No reply in 8,000 ms | `timeout` | Retry within budget |
| Same event twice in a read | — | Returned once |

## 8. Modes

| Mode | Address | Available? |
|---|---|---|
| simulated | `https://127.0.0.1:3446/v1.0` (calendar mock) | Yes |
| sandbox | `https://graph.microsoft.com/v1.0`, UST simulation tenant; the receiving address must be a public HTTPS address a person sets | Run by a person after OI-01, OI-03, OI-F017-03 |
| live | client tenant | Refused on every path |

## 9. Tests

See `test-strategy.md`: T-CTR-02, T-MAP-02, T-OPS-02, T-ID-03, T-ID-04, T-ACC-03, T-PRV-01, T-PRV-02, T-CHG-01, T-CHG-02, T-SUB-01 to T-SUB-05, T-OPT-01, T-OPT-02, T-STL-01, T-FLT-01 to T-FLT-05 (calendar), T-DCF-01, T-MODE-*, T-LOC-01, T-RID-01, T-TLS-01, T-RATE-01, T-LOG-01, T-PAR-01 (person).

## 10. What the simulation cannot prove

That a delegated token reaches only the user's own calendar on real Exchange Online (early warning only, CF-21); that real Outlook holds the privacy marking as the mock copies it; real subscription lifetime, validation timing and notification delivery; real delta-token lifetime (DEC-F017-20); real limits (F-036); tenant residency. **The own-connection check for reads with no user present (SIM §13) is not run: F-017 makes no such read (Q2; OI-08).**

## 11. Operations

Down: `unavailable`; nothing queued or kept; missed changes are recovered by `readChanges` from the caller's last point. Opt-out: the caller removes the subscription; if removal fails the caller gets the shared error and keeps answering `opted_out` from its lookup, so that user's notification entries are refused until expiry (P-06). Diagnostics: one payload-free diagnostic per call (target `CON-03`, operation, outcome `success` or the category, duration, retries, the caller's request id, the names of fields the class filter dropped) and one per refused notification entry (outcome `refused:<ruleId>`, the call's request id).

## 12. Certification checklist

- [ ] (all items in D11 section 12; ticked by a person before live, at a client only)

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/semantics/integration-catalogue.yaml` (SYS-021) | 2.7.0 | `1b2e5801a998` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
