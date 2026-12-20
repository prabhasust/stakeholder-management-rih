# Connector specification (D11) — CON-19 Dynamics 365

**Ready for review.** Proposal for G3, 2026-12-18. `connectors/dynamics-365/SPEC.md` will point here. Values marked test-only are DEC-F039-11. Vendor facts marked [Confirm] are DEC-F039-12.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Dynamics 365 |
| Connector ID | `CON-19` |
| Target system | `SYS-015` |
| Wave | 3 |
| Mock service | Dynamics 365 mock, `mock-specifications/dynamics-365-mock.md` |
| Acts as | **The signed-in user**: their own delegated token. No permission of its own. A service identity is refused (SIM 5.13; FR-001) |
| Owner | Architect (connector); tech lead (code) |
| Requirement IDs served | FR-001 to FR-003, FR-010 to FR-016, FR-018, FR-034, FR-035; IT-69; NFR-INT-07 |
| Live in release | none (catalogue `release: "none"`, `status: not_approved`) |
| Approvals for the target (NFR-INT-02) | None. Live refused |

## 2. Pattern and port

- Pattern: BFF + connector. IA-01 rows: "Must hub access rules … be applied" (filter), "Is the token audience anything other than the service being called" (the BFF's token is not Dynamics 365's), "Does the target throttle". The catalogue's pattern is `"bff + connector"`.
- Port: `DynamicsPort` 1.0.0 (`contracts/connector-ports.md`).
- Called by: the BFF's `/api/v1/dynamics/*` routes only.

## 3. Operations (FR-001; nothing else)

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `listAccounts` | read | `GET /api/data/v9.2/accounts` | sync | yes |
| `readAccount` | read | `GET /api/data/v9.2/accounts({id})` | sync | yes |
| `listContacts` | read | `GET /api/data/v9.2/contacts` | sync | yes |
| `readContact` | read | `GET /api/data/v9.2/contacts({id})` | sync | yes |
| `health`, `capabilities` | — | see `connector-ports.md` | sync | yes |

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| The signed-in user | delegated | The user's own Dynamics 365 security roles; delegated `user_impersonation` on the environment [Confirm] | Not a Graph scope. The permission is recorded here. The on-behalf-of exchange is F-004 open item OI-F017-03, needed before sandbox |

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| `$select`, paging, request id | `general` | yes (query only) | Needed to read; no hub data is sent |
| Account and contact fields (data-model §3.1) | `public`, `general`, `general-personal` | No (read only) | Passed to the hub only when the catalogue approves the class |

- Data classes the target may exchange (catalogue): **none** (`data_classes: []`). Every field is held back (FR-013).
- Processing location of the target: **not recorded** (`<must be Australia>`). Until it is recorded (OI-01) every call is refused before any request: `forbidden`, rule `location_not_approved`, and `health()` gives `{unknown, disabled}`. The BFF answers 503 `connector_disabled` (a connector set to `live`, or one with a setting missing, is off in the same way, rule `live_refused` or `setting_missing`). The catalogue is read on every call.

## 6. Limits and behaviour (test-only values; DEC-F039-11)

| Item | Value | Source |
|---|---|---|
| Rate limit | 10 calls per second (`CON19_RATE_LIMIT`); the service limit is [Confirm] (service protection limits per user) | CF-07; NFR-PERF-10 at F-036 |
| Time-out | 2,000 ms per attempt; 9,000 ms per call | below the 10-second slow mode |
| Retries and back-off | 2 retries; 200 ms × 2^n; honour `Retry-After`; `throttled` at once when it does not fit the budget | IA-09 |
| Circuit breaker | 5 failures in a row (time-out, unavailable, throttled) → open 30,000 ms | IA-10 |
| Freshness | Not cached; every read goes to Dynamics 365 | IA-12 |
| Paging | 50 per page; at most 20 pages per call; same-origin next links only | IA-13 |

## 7. Errors

| Vendor response | Taxonomy | What the hub does |
|---|---|---|
| 401 | `unauthorised` | 401 to the caller; no retry; no other identity |
| 403 | `forbidden` | 403 |
| 404 | `not_found` | 404 (the same body for hidden and missing) |
| 400 | `bad_data` | 502 to the caller; logged as a connector defect |
| 429 | `throttled` | Retried within the budget, then 429 with `Retry-After` |
| 500 | `unavailable` | 503; not retried |
| 502, 503, 504, time-out, refused connection | `unavailable` / `timeout` | Retried (except a refused connection), then 503 or 504 |
| Reply fails the contract | `bad_data` | 502; nothing is passed on |
| An item repeated across pages | `duplicate` (internal) | Returned once |

## 8. Modes

| Mode | Address (setting) | Data | Available? |
|---|---|---|---|
| simulated | `CON19_BASE_URL` (default `https://127.0.0.1:3464`, loopback only) | synthetic | Built. **Disabled while OI-01 is open** |
| sandbox | `CON19_BASE_URL` (Evo-Sim environment) | synthetic | Only if UST holds a licence (SIM Q12). Run by a person |
| live | — | real | Client environments only; refused here |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-01 | T-SBX-01 (by a person) |
| Fault: down, slow, throttled, bad data, duplicate | T-FLT-01 to 05 | T-SBX-01 |
| Classification filter | T-DCF-01 | — |
| No item lost on failure | T-FLT-01 to 05 | — |
| One request identifier reaches the target's log | T-RID-01 | T-SBX-01 |
| Switch-over (refused now; data flow after OI-01) | T-IT69 | — |

## 10. What the simulation cannot prove

- That Dynamics 365's own security roles, business units and teams give each user exactly what the seed's `permittedViewers` say (SIM-MCK-16, NFR-INT-11).
- The real throttling limits and `Retry-After` values.
- The on-behalf-of exchange (OI-F017-03).
- Column names and lengths in a client's customised environment [Confirm].
- Field-level security on columns.

These are added to SIM §13 through its owner (FR-024).

## 11. Operations

- **Down**: `health()` gives `unavailable` and the BFF routes answer 503. Every other hub function keeps working.
- **Disabled**: `health()` gives `{unknown, disabled}` and the diagnostic `connector_disabled` names the reason.
- Nothing is queued, so there is nothing to replay.

## 12. Certification checklist (for a person before live; live is out of scope)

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
