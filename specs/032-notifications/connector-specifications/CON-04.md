# Connector specification — CON-04 Microsoft Teams (notifications) — `connectors/teams/SPEC.md`

**Ready for review (G3).** D11 template 2.7.0. `connectors/teams/SPEC.md` points here. Source: FR-018 to FR-029,
NFR-002, NFR-004, NFR-005; CON-04 row and service-identity table @ SIM v1.5 §3.2; SYS-003 @ integration-catalogue.yaml
v2.7.0; research R-02, R-08; contract `contracts/teams-activity-graph.openapi.yaml`; port `contracts/teams-ports.md`.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Teams notification connector |
| Connector ID | `CON-04` |
| Target system (catalogue ID) | `SYS-003` Microsoft Teams |
| Wave | 1 |
| Mock service (its specification, D15) | `mocks/teams/` — `mock-specifications/teams-mock.md` |
| Acts as | **The hub's service identity for notifications** (SIM v1.5 §3.2): notifications are sent with no user present (FR-018). It never sends as a user. **Listed**: SYS-003 `acts_as` lists "the notification job's send (F-032 FR-043)" (**Observed**, commit `19ea4778f`; OI-F032-SVC-TEAMS closed). The send does nothing more than that text: hub users only, content-free, only for an entry whose stored "Teams allowed" is yes, never a restricted or ring-fenced record, nothing read from Teams. Permission not in the register (OI-01) |
| Owner | Tech lead (build); security lead (permission) |
| Requirement IDs served | FR-009, FR-018 to FR-029; NFR-002, NFR-004, NFR-005; IT-40 to IT-42, IT-47 to IT-49, IT-105 |
| Live in release | MVP (catalogue `release: MVP`); in this build simulated only, sandbox by a person, never live |
| Approvals for the target (NFR-INT-02) | Microsoft 365 baseline (NFR-INT-01) |

## 2. Pattern and port

- Integration pattern: background service + connector (catalogue "bff + connector"; the caller is the notification job,
  not the browser). IA-01 rows that decide it: "needs an application-only permission" and "target throttles"
  → connector; no direct call (no user present, and the browser never reaches Teams).
- Port: `TeamsNotificationPort` 1.0.0 (`connectors/teams/port.ts`, `contracts/teams-ports.md`).
- Called by: the `notification-send` job in `services/background` only. No other caller; no backend route reaches it.

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `sendNotification(context, {recipient, kind})` | write | `POST /users/{userId}/teamwork/sendActivityNotification` [Confirm] | sync (one call; the job is the queue) | **No** at the target. The connector keeps no state and removes no repeat (CF-04); once-only is the job's row claim (RS-47, FR-042) |
| `health()` | none | no call to Teams; reports breaker state and mode; in simulated mode also the mock's control health | sync | yes |
| `capabilities()` | none | none | sync | yes — exactly `["sendNotification", "health", "capabilities"]` |

No read of chats, channels, meetings, transcripts or messages; no channel post; no user search; no guest or outside
address (FR-019, MS-32).

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| Notification service identity | application (resource-specific consent preferred, MS-08) [Confirm] | The narrowest permission that allows `sendActivityNotification` — **not named in code** while unapproved (DEC-F032-14) | **None** (OI-01, security lead, before any use outside simulated mode) |
| Simulated mode | run-bound mock token, `x-mock-token-kind: service` | none | n/a |

Credentials are read from `SecretStore`: `LocalVaultStandIn` in simulated mode (no credential in code or settings,
CF-05); the key vault from F-011 in sandbox.

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `kind` → kind words (`previewText.content`, `templateParameters[0].value`) | general | Yes | FR-011: the only text a message carries |
| fixed topic (`SRIH notifications`, `CON04_LIST_LINK`) | general | Yes | Link to the recipient's own in-hub list (FR-012); names no record |
| `recipient` → `userId` | general-personal | Yes (path) | Needed to address the message; SYS-003 lists `general` only — OI-02 |
| `requestId` → `client-request-id` | general | Yes (header) | FR-027 |
| Anything else (title, name, date, badge, record link, any field) | any | **No** — dropped by `filterDataClassFields` and logged by field name | FR-025, IT-48 |

- Data classes the target may receive (catalogue): `general`.
- Processing location of the target: **not recorded** (`<confirm tenant location; must be Australia>`, OI-03).

## 6. Limits and behaviour

| Item | Value | Source |
|---|---|---|
| Rate limit | Own limiter `SIMULATION_ONLY_REQUEST_LIMIT` (test-only); Teams' real limit not recorded in SYS-003 (**Observed**); headroom measured at F-036 | FR-028, NFR-005, CF-07 |
| Time-out | 8,000 ms per attempt (< the mock's 10 s slow mode); 30,000 ms per call | `GRAPH_CONNECTOR_LIMITS`, DEC-F032-06 |
| Retries and back-off | 2 retries, 500 ms back-off with jitter, only on timeout, 429, 502, 503, 504; waits at least Retry-After | IA-09, MS-09 |
| Circuit breaker | Opens after 5 failures, for 30,000 ms; then `unavailable` with no call | IA-10 |
| Freshness | n/a (no read) | — |

## 7. Errors

Checked before any request, in this order: live mode or location not `Australia` → factory refuses (no connector);
recipient not on the hub-user list → `not_allowed`, no call (FR-019); input outside limits → `bad_data`; limiter full →
`throttled`; breaker open → `unavailable`.

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 204 | success (`sentAt`) | Job marks the row `sent` |
| 400 BadRequest | `bad_data` | Held aside (no retry) |
| 401 InvalidAuthenticationToken | `unauthorised` | Held aside; support alert |
| 403 Forbidden | `forbidden` | Held aside |
| 404 NotFound | `not_found` | Held aside |
| 429 TooManyRequests + Retry-After | `throttled` after retries | Held aside; never reported sent |
| 502 / 503 / 504, connection refused | `unavailable` | Breaker counts; held aside |
| No reply within 8,000 ms | `timeout` | Job marks `outcome-unknown`, held aside, no automatic resend (Ruling 6) |
| Reply not matching the contract | `bad_data` | Held aside; not reported sent |
| A second reply to one call (duplicate mode) | `duplicate` | Reported; nothing removed by the connector |

## 8. Modes

| Mode | Address (setting name) | Data | Available? |
|---|---|---|---|
| simulated (default) | `CON04_BASE_URL` = `https://127.0.0.1:3455/v1.0` | synthetic | Yes |
| sandbox | `CON04_BASE_URL` = `https://graph.microsoft.com/v1.0`, `CON04_MODE=sandbox` (one setting, no package change) | synthetic | Only by a person, with OI-01, OI-03 and OI-F032-RETENTION closed (OI-F032-SVC-TEAMS is closed) |
| live | — | real | Refused in every simulation environment (`selectConnectorMode`, IT-42); client environments only |

Other settings: `CON04_LIST_LINK` (https deep link to the in-hub list), `CON04_TARGET_LOCATION` (refused unless
`Australia`; not recorded counts as not Australia, P-05), `CON04_APPROVED_CLASSES` read from the catalogue.

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| T-CON-01 one message, to the recipient, by the service identity, kind words and list link only (Story 7 sc. 1) | Yes | Person |
| T-CON-02 capabilities exactly three (Story 7 sc. 2) | Yes | — |
| T-CON-03 recipient not a hub user → `not_allowed`, mock receives nothing (sc. 3) | Yes | Person |
| T-CON-04 throttled: waits ≥ Retry-After, success or `throttled` (sc. 4) | Yes | — |
| T-CON-05 slow 10 s → `timeout` (sc. 5) | Yes | — |
| T-CON-06 down → breaker, `unavailable` (sc. 6) | Yes | — |
| T-CON-07 bad data → `bad_data`, not sent (sc. 7) | Yes | — |
| T-CON-08 duplicate: connector removes nothing (sc. 8) | Yes | — |
| T-CON-09 health per fault mode; every failure is a shared error (sc. 9) | Yes | Person |
| T-CON-10 logs and telemetry: operation, outcome, duration, retries; no content, no recipient (sc. 10) | Yes | Person |
| T-CON-11 mapping in one place; caller gets hub form only (Story 10 sc. 8) | Yes | — |
| T-CON-12 contract parity: same contract file as the mock (Story 10 sc. 4, 8) | Yes | Person (same tests) |
| T-MODE-01 sandbox by one setting; no credential in code or settings (Story 10 sc. 1) | Yes | Person |
| T-MODE-02 live refused in simulation (sc. 2) | Yes | — |
| T-MODE-03 location outside Australia → not enabled (sc. 3) | Yes | — |
| T-MODE-04 location not recorded → not enabled (P-05) | Yes | — |
| T-MODE-05 one request id from raising request to the mock log (sc. 5, IT-47) | Yes | Person |
| T-MODE-06 data-class filter: one field of each of 7 classes, only `general` (+ `userId`, OI-02) arrives (sc. 6, IT-48) | Yes | — |
| T-MODE-07 connector specification complete (sc. 7) | Review E12 | — |
| T-MODE-08 own limiter holds back, loses none (sc. 9) | Yes | — |
| T-MODE-09 TLS below 1.2 or plain HTTP refused (sc. 10) | Yes | — |
| T-MODE-10 enabled only with location Australia (sc. 11) | Yes | Person |
| T-MODE-11 no Graph scope string in code (`check_graph_scopes.py`) | Yes | — |

## 10. What the simulation cannot prove (SIM-PRN-09)

- Whether the permission granted (application or resource-specific consent) allows exactly this send and nothing more.
- Teams' real request limits, Retry-After values and the 50% headroom (F-036).
- That Teams refuses a guest or outside recipient as the mock does; that the activity type is accepted only when the
  hub's Teams app is installed for the user.
- Real delivery time to the user's activity feed (NFR-PERF-08 is measured to the mock only).
- That Teams keeps no copy outside Australia (OI-03).

## 11. Operations

Down is seen as `unavailable` and an open breaker in `health()`, held-aside items in F-012's list, and one support alert
per held-aside item. Meanwhile every notification still reaches the in-hub list. A hub administrator replays a failed
item by F-012's send-back (checks run again, FR-045) or discards it with a reason category.

## 12. Certification checklist (ticked by a person; see `connector-framework-standard.md`)

- [ ] Catalogue entry complete, with owner, data classes and residency
- [ ] Approvals for the target system recorded
- [ ] Contract approved and lint clean
- [ ] Mapping spec reviewed by the data owner
- [ ] Parity tests pass in simulated and sandbox
- [ ] All five fault modes tested; no item lost
- [ ] Permissions least privilege and in the register
- [ ] Classification filter tested
- [ ] Telemetry visible end to end with the correlation ID
- [ ] Rate-limit headroom shown
- [ ] Threat model updated; security lead has reviewed
- [ ] Run book complete

Certified by: ____  Date: ____

## Sources used

As `plan.md` "Sources used".
