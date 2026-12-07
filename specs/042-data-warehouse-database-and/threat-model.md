# Threat model (D04): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: Proposal for the security lead at G3. STRIDE is used for security and LINDDUN for privacy. Each threat has a control and a test, with a pass criterion and a fail criterion. Simulated evidence is early warning only (CF-21).

## Elements and trust boundaries

| Id | Element | Trust boundary crossed |
|---|---|---|
| E1 | Web app (browser) | B1: browser → backend (`/api/v1/reference-data/*`) |
| E2 | Backend gateways: warehouse-load, report-push, reference-data | B2: gateway → CON-08 (record store), in process |
| E3 | Connectors CON-24, CON-25, CON-26 | B3: connector → target or mock (HTTPS, loopback in simulated mode) |
| E4 | Mocks: warehouse, database, reporting | B4: tests or the scenario engine → mock run settings |
| E5 | Pack generator, seeds, answer key | B5: build time (repository) → started system |
| E6 | Logs, diagnostics, F-008 security outbox | B6: hub → UST support view |

## Security threats (STRIDE)

| Id | Element | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| S-01 | E3 | A service identity reads or loads everything and filters afterwards | The ports refuse `identity.kind: "service"` before any request; no service persona is accepted by the mocks (WM-01) | T-ID-01, T-ID-02. **Pass**: `unauthorised` and 0 mock entries. **Fail**: any request reaches a mock |
| S-02 | E4 | A real token is accepted by a mock, or a mock token works on a real system | `verifyMockToken`: `MOCK-KEY-` key, `simulated: true`, seeded `oid` | T-ID-02. **Pass**: 401 for each of the 5 bad tokens. **Fail**: any 2xx |
| S-03 | E1 | A request with no user reads reference data | The shared token check runs before the route | T-DB-07. **Pass**: 401 and 0 mock entries. **Fail**: any row or mock entry |
| T-01 | E3 | A tampered or malformed target reply flows into the hub | Contract validation on every reply; undeclared properties → `bad_data`; nothing passed on | T-CTR-01, T-FLT-04, T-RP-04. **Pass**: `bad_data` and no field from the reply in the result. **Fail**: any field passed |
| T-02 | E2 | Free query text or an injected parameter reaches the database (SQL injection) | Named queries only (`NAMED_QUERIES`); declared kinds and patterns; `additionalProperties: false` at the backend, the connector and the mock (DS-07) | T-DB-03. **Pass**: 400 / `bad_data` and 0 mock entries. **Fail**: a mock entry, or a row returned |
| T-03 | E5 | The test-only approved list or location is used in a running environment, so that data leaves for a target not approved | `catalogueRecordForTest` accepted only in simulated mode and only from `tests/`; static check; the system definition never passes it | T-BLK-03. **Pass**: the static check finds 0 uses outside `tests/`, and a throw outside simulated mode. **Fail**: any use |
| T-04 | E2 | A load is replayed with a different person's access, or a re-run adds rows | The same `loadId` replaces; each run is decided again with `canSee` for its own requester (P7) | T-WH-05, T-WH-09. **Pass**: one row per source record, and only the requester's rows. **Fail**: duplicates or extra rows |
| R-01 | E6 | A failed load or push goes unnoticed | Reconciliation diagnostic; `flow.failed` on mismatch, bad data or breaker open | T-WH-04, T-RP-04, T-FLT-03. **Pass**: exactly one event per failure. **Fail**: none |
| I-01 | E2 | A load or push carries records the requester may not see | `canSee(requester)` on every record after the record store read; the connector acts as the requester (A-07) | T-WH-09, T-RP-07, T-RFP-01. **Pass**: 0 rows outside access. **Fail**: any |
| I-02 | E2 | A report push carries rows outside the report's audience | `canSee(audienceAccess) && canSee(requester)`; the audience comes from a validated setting, and a missing setting refuses every push | T-RP-01, T-RFP-01. **Pass**: 0 Retail-facing rows and 0 rows above General. **Fail**: any |
| I-03 | E3 | A restricted record, an opinion field or a prohibited field leaves the hub | The connector's class filter always drops `restricted`, `opinion` and `prohibited`, and drops any class not approved | T-WH-03, T-RP-02, T-DCF-01. **Pass**: 0 marked rows or fields at the mock (WM-03, WM-04). **Fail**: any mark |
| I-04 | E6 | A dropped value or a row value lands in a log | `DroppedFieldLogEntry` holds name, class and id only; diagnostics are payload-free | T-WH-03, T-WH-07, T-DB-05. **Pass**: 0 values found by the search. **Fail**: any value |
| I-05 | E2 | Reference rows outside the user's scope or above their level are returned, or their existence is revealed | The backend `canSee` on each row; filtered rows are dropped silently; the answer shape is the same whether rows were filtered or not | T-DB-09, T-DB-10, T-DB-11. **Pass**: 0 such rows, even with the mock filter off. **Fail**: any |
| I-06 | E2 | The hub keeps a copy of reference data or loaded rows (D12) | No cache, store or queue; logs hold ids and counts only | T-WH-07, T-DB-05. **Pass**: no row value found, and each read reaches the mock. **Fail**: otherwise |
| I-07 | E5 | The answer key is loaded by the hub or a mock, giving away the expected results | Layering check on `data/synthetic/answer-key/` | T-KEY-03. **Pass**: 0 imports. **Fail**: any |
| D-01 | E3 | A slow or down database blocks pages | A 1,000 ms single attempt on the backend path; `not_available`; breaker | T-DB-04, T-FLT-03. **Pass**: p95 ≤ 1,500 ms. **Fail**: above |
| D-02 | E3 | A runaway caller floods a target | Per-user limiter (test-only limit); 5,000-row cap | T-RATE-01. **Pass**: the call is held back unsent. **Fail**: sent |
| E-01 | E4 | The test-only `accessFilterOff` or `failAfterRows` setting reaches a non-simulated run | Run settings exist only in the mocks, which are never deployed (SIM-MCK-18) | T-SEC-01. **Pass**: no mock in the inventory. **Fail**: present |
| E-02 | E3 | Live or a non-existent sandbox is switched on | `selectConnectorMode`; each connector's sandbox gate | T-MODE-01, T-MODE-02. **Pass**: refused. **Fail**: accepted |
| E-03 | E1 | The web app reaches a target or mock directly | No address in `apps/web`; the direct-call proxy refuses | T-DIR-01. **Pass**: 0 matches, refused. **Fail**: otherwise |

## Connector and AI cases

- **Data class drift**: a canonical field's class changes in F-005. The mapping reads `x-data-class` from F-005's schema at build time (T-MAP-01), so a change is picked up and tested, not hidden.
- **Cursor tampering**: a cursor from another run gives `cursor_unknown`, then `incomplete`. A cursor's pattern is checked at the backend (`^[A-Za-z0-9_.~-]+$`, ≤ 256 characters). The connector rebuilds the URL from its setting, so a cursor cannot redirect the user's token to another host (T-DB-12).
- **AI**: no AI runs in the hub or the mocks. The reference rows and report row content are written at build time under WVR-002 (synthetic only). This is reviewed at E09.

## Privacy threats (LINDDUN) for the new data flows

| Id | Flow | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| P-L1 | Load and push (hub → client systems) | **Linking**: person fields let rows be joined to people outside the hub | `general-personal` is sent only if approved, and the catalogue approves nothing today. The test list is `general` only | T-DCF-01. **Pass**: 0 `general-personal` fields at the mock. **Fail**: any |
| P-I1 | Load and push | **Identifying**: `madeBy` (canonical class `general`) names who made a commitment | Not mapped (DEC-F042-23), so it is never sent | T-MAP-01. **Pass**: no `madeBy` in any mapped row. **Fail**: present |
| P-N1 | Load and push | **Non-compliance**: opinion about a person leaves the hub | `opinion` is never sent (P-06) | T-WH-03, T-RP-02. **Pass**: 0. **Fail**: any |
| P-D1 | Logs | **Disclosure**: a dropped value or row content is logged | Name, class and id only | T-WH-03. **Pass**: 0 values. **Fail**: any |
| P-U1 | Load and push | **Unawareness**: people do not know their records are copied to the warehouse | Out of scope for simulated mode. Before live, the compliance owner records the notice (NFR-INT-02, REG-003) | Not tested here; an item for the compliance owner |
| P-D2 | Reference read | **Detecting** that a hidden reference row exists | The same answer shape and no count of filtered rows | T-DB-09. **Pass**: the answer is identical in shape. **Fail**: a count or a gap is shown |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
