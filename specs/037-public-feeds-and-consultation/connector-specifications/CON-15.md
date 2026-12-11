# Connector specification (D11) — CON-15 Public directory and policy feeds

**Feature**: F-037. **Backend**: SYS-013 Public directory and policy feeds (Catalogue v2.7.0). **Status**: Proposal for G3. Labels as in `plan.md`.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-15, `connectors/public-sources/` (`createPublicFeedsConnector`) |
| Backend | SYS-013, `kind: public-source`, `pattern: connector`, `acts_as: service`, `data_classes: ["public"]`, `sandbox: none`, `release: R2`, `status: baseline` (**Observed** in the Catalogue) |
| Mock | Feeds mock `mocks/sys-013-public-feeds/` (SIM 5.4), built first (CF-17) |
| Contract | `specs/037-public-feeds-and-consultation/contracts/public-feeds-mock.openapi.yaml` 1.0.0, read by the connector and the mock |
| Owner | Tech lead (build); architect (design) |
| Consumers | F-044 (contact updates), F-045 (policy and consultation watch), F-047 (integration console). None in this feature (A-03) |

## 2. Pattern and port

Background connector: no browser and no BFF route. Called in process through `PublicFeedsPort` 1.0.0 (`contracts/public-sources-ports.md`). Read only (FR-007, NFR-INT-04). Stateless apart from the service credential; the read position is returned to the caller (ADR-F037-03).

## 3. Operations

| Port operation | Source call | Requirement |
|---|---|---|
| `readDirectoryChanges(ctx, position)` | `GET /directory/people?org=&changedSince=&limit=` | FR-001, FR-004 |
| `readPolicyItems(ctx, position)` | `GET /policy/items?since=&limit=` | FR-002 |
| `readOpenConsultations(ctx)` | `GET /policy/consultations?status=open` | FR-003 |
| `startPosition(feed, since, org?)` | none | FR-013 |
| `health()`, `capabilities()` | none | FR-011 |

No other operation. The mock's `PUT /directory/feed-mode` is a test control that the connector never calls.

## 4. Authentication and permissions

- Acts as the service (SIM 3.2, SIM-CON-06, NFR-SEC-A06, NFR-SEC-A11). Simulated: a mock token for `MOCK-FEEDS-SERVICE-PERSONA` issued on the run to be read, the start command's run or an engine run (ADR-F037-02, ADR-F037-05). The token is supplied by a `ServiceCredentialSource`, never logged, never a parameter.
- Permission: read the three feeds; nothing else. **Why**: public data is read on a schedule with no user present.
- Live (not built): the client's managed identity with read access to approved public sources only. No Microsoft Graph scope is used. No secret is in code or settings (P6).

## 5. Data

- **Sent** (FR-010, Decision Q3): `org`, `changedSince`, `since`, `status=open`, `limit`, all `public`. Any other field is dropped before sending by F-002's `filterDataClassFields`, and the drop is logged with the field name only. A person's name or a hub record is never sent.
- **Read**, classed per DC v2.4.0: organisation names, branches, policy items, consultations and papers `public`; `personName`, `workEmail`, `positionTitle`, `acting` `general-personal` (`data-model.md` §1).
- **Kept**: nothing. Items go to the caller in memory. Diagnostics are payload-free (F-002 `createPayloadFreeDiagnostic`): operation, source id, request id, category, duration and retry count per call (CF-11). As built, the counts of items, duplicates and rejected elements are not in the diagnostic (the shared type has no field for them); they are in the read's `report`. No item field (T-PRIV-01, T-SHR-01).

## 6. Limits and behaviour (**Proposal**, research R-08; confirmed by approving G3)

| Limit | Value |
|---|---|
| Time limit per try | 5,000 ms |
| Retries | 2; waits 1,000 ms then 2,000 ms (back-off base 500 ms), jitter ±20 % |
| Whole-call budget | 45,000 ms, limiter waits included |
| `Retry-After` honoured | up to 30,000 ms, and only if it fits the budget left; otherwise `throttled` with the wait. The 30,000 ms cap is applied by the connector's `isEligible` function (ports contract) |
| Circuit breaker | opens after 3 failed reads in a row, for 30,000 ms |
| Limiter | 10 requests per second (test-only value; A-05; headroom F-036). As built, a try the limiter gives no turn to sends nothing and counts as one of the three tries (a one-second wait), so a read that cannot get a turn in its three tries ends `throttled` before the 45,000 ms budget is used (`implementation-notes.md`, "Decisions taken by default (T041 to T054)") |
| Page | 200 items; `hasMore` asks the caller to read again |
| Reply ceiling | 1 MiB |
| No progress | `bad_data` `no_progress` when every element of a page is rejected, or `hasMore` is true and nothing new arrived (ADR-F037-03) |

## 7. Errors

Shared categories only (FR-011, SIM-CON-04): `unauthorised` (401), `forbidden` (403), `not_found` (404), `conflict` (not used by these reads), `throttled` (429 after retries, or limiter), `unavailable` (5xx, refused connection, breaker open), `timeout` (no reply in 5,000 ms after retries), `bad_data` (input, page shape, ceiling, no progress), `duplicate` (not raised as a failure: duplicates inside a reply are reported in `report.duplicates`), `not_allowed` (source not approved, connector disabled). Per-item faults are reported, not failures (FR-015, FR-016). Order of refusals: `contracts/public-sources-ports.md`.

## 8. Modes

| Mode | Target | Allowed where |
|---|---|---|
| `simulated` | feeds mock on `http://127.0.0.1:3448` | developer, simulation (this feature) |
| `sandbox` | none exists (SIM-SBX-03; Catalogue `sandbox: none`) | refused everywhere with `connector_disabled` |
| `live` | an approved public source (`https://`) | client environment only, after certification (NFR-INT-12); refused in developer and simulation by `selectConnectorMode` |

Mode and addresses are settings (`infra/profiles/proposed/public-sources.simulation.json`); changing them needs no package change (FR-014, SIM-PRN-04).

## 9. Tests

Contract (T-CTR-00, T-CTR-01), mapping (T-MAP-01), reads (T-DIR-01 to T-DIR-06, T-POL-01, T-POL-02, T-CNS-01, T-CNS-02), position (T-POS-01 to T-POS-03, T-EDGE-01), the five fault types (T-FLT-01 to T-FLT-05, T-FLT-07), the limiter (T-RATE-01), the engine's plays (T-ENG-01, T-ENG-02), data-class filter (T-DCF-01), request identifier (T-RID-01), approved list (T-SRC-01), modes (T-MODE-01, T-MODE-02), address (T-ADDR-01), location (T-LOC-01), shared interface (T-SHR-01), privacy of diagnostics (T-PRIV-01), instructions as data (T-INJ-01). Detail: `test-strategy.md`.

## 10. What the simulation cannot prove (NFR-002, SIM §13 row "Real public sources")

- No real public source is approved yet (SIM Q7; OI-03). Its format, paging, time semantics (inclusive or not), limits, error bodies, authentication and processing location are unknown. The contract copies SIM 5.4 only.
- Whether a real directory publishes change records or only current entries (R-04).
- Whether a real feed ever puts 200 or more items at one instant, which stops the read with `no_progress` (ADR-F037-03).
- Mock access rules are early warning, not evidence (NFR-INT-11, CF-21).

## 11. Operations and support

Health shows `ready`, `breaker_open` or `disabled`. Failures reach the caller as shared categories; job alerting is F-012's (NFR-AVL-11). No run book is needed until a consumer schedules reads (F-044, F-045).

## 12. Certification checklist (before live; a person, at a client; SIM-CON-09, NFR-INT-12)

Approved source named and listed (NFR-INT-02, NFR-INT-04); contract re-checked against the real interface; processing location recorded in Australia or the source recorded as public data with nothing sent but `public` values; fault behaviour shown in the client Test environment (SIM-SBX-03); limits set from the real source.

## Sources used

See `plan.md` "Sources used".
