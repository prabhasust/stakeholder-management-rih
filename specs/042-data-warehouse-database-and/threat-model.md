# Threat model (D04): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Status**: Proposal for the security lead at G3. STRIDE is used for security and LINDDUN for privacy. Each threat has a control and a test, with a pass criterion and a fail criterion. Simulated evidence is early warning only (CF-21).

## Elements and trust boundaries

| Id | Element | Trust boundary crossed |
|---|---|---|
| E1 | Web app (browser) | B1: browser → backend (`/api/v1/reference-data/*`) |
| E2 | Backend gateways: warehouse-load, report-push, reference-data | B2: gateway → F-006 access path → CON-08, in process |
| E3 | Connectors CON-24, CON-25, CON-26 | B3: connector → target or mock (HTTPS, loopback in simulated mode) |
| E4 | Mocks: warehouse, database, reporting | B4: tests or the scenario engine → mock run settings |
| E5 | Pack generator, seeds, answer key | B5: build time (repository) → started system |
| E6 | Logs, access log, diagnostics, F-008 security outbox | B6: hub → UST support and compliance view |

## Security threats (STRIDE)

| Id | Element | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| S-01 | E3 | A service identity reads or loads everything and filters afterwards | The ports refuse `identity.kind: "service"` before any request; no service persona is accepted by the mocks (WM-01) | T-ID-01, T-ID-02. **Pass**: `unauthorised` and 0 mock entries. **Fail**: any request reaches a mock |
| S-02 | E4 | A real token is accepted by a mock, or a mock token works on a real system | `verifyMockToken`: `MOCK-KEY-` key, `simulated: true`, seeded `oid` | T-ID-02. **Pass**: 401 for each bad token. **Fail**: any 2xx |
| S-03 | E1 | A request with no user, or no hub role, reads reference data | The shared token check runs before the route; no role → 403 | T-DB-07. **Pass**: 401 or 403 and 0 mock entries. **Fail**: any row or mock entry |
| S-04 | E3 | The hub sign-in token, or one target's token, is replayed to a target | One audience per target; the sign-in token is never passed on; each mock checks `aud` | T-ID-02, T-ID-03. **Pass**: 401, and the log shows the target's own audience. **Fail**: any 2xx or the sign-in token seen |
| T-01 | E3 | A tampered or malformed target reply flows into the hub | Contract validation on every reply; undeclared properties → `bad_data`; nothing passed on | T-CTR-01, T-FLT-04, T-RP-04. **Pass**: `bad_data` and no field from the reply. **Fail**: any field passed |
| T-02 | E2 | Free query text or an injected parameter reaches the database | Named queries only; declared kinds and patterns; `additionalProperties: false` at the backend, the connector and the mock (DS-07) | T-DB-03. **Pass**: 400 / `bad_data` and 0 mock entries. **Fail**: a mock entry or a row |
| T-03 | E5 | The test-only approved list or location is used in a running environment | `catalogueRecordForTest` accepted only in simulated mode and only from `tests/` | T-BLK-03. **Pass**: 0 uses outside `tests/`, and a throw outside simulated mode. **Fail**: any use |
| T-04 | E2 | A load is replayed with another person's access, or a re-run adds rows | The same `loadId` replaces; every run is decided again for its own requester (P7) | T-WH-05, T-WH-09. **Pass**: one row per source record, only the requester's. **Fail**: duplicates or extra rows |
| T-05 | E2 | A partial push or a changes-only push silently deletes or keeps report rows; a person whose export right is narrower than the audience (an engager with "own") replaces the report with only their own rows | A push is always a full snapshot; any failed page sends nothing; an empty snapshot empties the dataset; **a push is refused (`EXPORT-PARTIAL`), logged, with no call, when the export right removes any record inside the audience** (`notExportableInAudienceCount` above 0) | T-RP-08, T-RP-09. **Pass**: a sent dataset equals the current audience rows exactly; after a failed read or an `EXPORT-PARTIAL` refusal the dataset is untouched, the mock has 0 entries and the log has one refusal. **Fail**: any sent dataset that lacks an audience row, or any call after a refusal |
| R-01 | E6 | A failed load or push goes unnoticed | Reconciliation line; `flow.failed` on mismatch, failed status read, bad data or breaker opening | T-WH-04, T-RP-04, T-FLT-03. **Pass**: exactly one event per failure. **Fail**: none, or several for one opening |
| R-02 | E6 | Someone exports records and no one can tell who, when or which | Every load and push writes an `export` access log entry with ids before sending; restricted and ring-fenced reads are logged; nothing is sent if the log fails (never held) | T-EXP-03, T-EXP-04. **Pass**: entry before the mock's request; `log_unavailable` and 0 mock entries when it fails. **Fail**: a send with no entry |
| I-01 | E2 | A load or push carries records the requester may not see | F-006's store read as the user, then `canSee` on every record (A-07) | T-WH-09, T-RP-07, T-RFP-01. **Pass**: 0 rows outside access. **Fail**: any |
| I-02 | E2 | A report push carries rows outside the report's audience | Audience scopes, `canSee(audienceAccess)` and `canSee(requester)`; a validated setting; missing setting refuses every push | T-RP-01, T-RFP-01. **Pass**: 0 rows outside the audience. **Fail**: any |
| I-03 | E3 | A restricted, ring-fenced or opinion-holding record, or an opinion or prohibited field, leaves the hub | Row rules of data-model §3.3 in the connector, fail closed when opinion columns are hidden; then the class filter | T-WH-03, T-WH-10, T-RP-02, T-DCF-01. **Pass**: 0 marked rows or fields at the mock. **Fail**: any mark |
| I-04 | E6 | A dropped value or a row value lands in a log | Name, class and id only; the access log holds ids and counts | T-WH-03, T-WH-07, T-DB-05. **Pass**: 0 values found. **Fail**: any |
| I-05 | E2 | Reference rows outside the user's scope or above their level are returned, or their existence is revealed | `canSee` on each row; filtered rows dropped silently | T-DB-09, T-DB-10, T-DB-11. **Pass**: 0 such rows, even with the mock filter off. **Fail**: any |
| I-06 | E2 | The hub keeps a copy of reference data or loaded rows (D12) | No cache, store or queue | T-WH-07, T-DB-05. **Pass**: no row value found, each read reaches the mock. **Fail**: otherwise |
| I-07 | E5 | The answer key is loaded by the hub or a mock | Layering check on `data/synthetic/answer-key/` | T-KEY-03. **Pass**: 0 imports. **Fail**: any |
| I-08 | E2 | A large export takes data in bulk unnoticed | `record.export` carries the whole load's row count; F-008's `mass_export` alerts above 500 rows (DS-19) | T-EXP-05. **Pass**: alert at 501, none at 500. **Fail**: otherwise |
| D-01 | E3 | A slow or down database blocks pages | One 1,000 ms attempt, aborted at the limit; `not_available`; breaker | T-DB-04, T-FLT-02. **Pass**: p95 ≤ 1,500 ms and one request each. **Fail**: above, or a late retry |
| D-02 | E3 | A runaway caller floods a target | Per-user limiter; 5,000-row cap | T-RATE-01, T-WH-12. **Pass**: held back unsent. **Fail**: sent |
| E-01 | E4 | A test-only mock setting (`accessFilterOff`, `failAfterRows`, `reconciliationFault`) reaches a real run | The settings exist only in the mocks, which are never deployed (SIM-MCK-18) | T-SEC-01. **Pass**: no mock in the inventory. **Fail**: present |
| E-02 | E3 | Live or a non-existent sandbox is switched on | `selectConnectorMode`; each connector's sandbox gate | T-MODE-01, T-MODE-02. **Pass**: refused. **Fail**: accepted |
| E-03 | E1 | The web app reaches a target or mock directly | No address in `apps/web`; the direct-call proxy refuses | T-DIR-01. **Pass**: 0 matches, refused. **Fail**: otherwise |
| E-04 | E2 | A person with no export right, or only "own", exports more than they may | F-006 role step and `decideAction(…, "export", …)` per record (FS-ACC-02) | T-EXP-01, T-EXP-02. **Pass**: refused, or only their own record. **Fail**: any other row |

## Connector and AI cases

- **Data class drift**: a canonical field's class or type changes in F-005. T-MAP-01 reads F-005's schemas and compares, so a change fails the test.
- **Cursor tampering**: a cursor from another run gives `cursor_unknown`, then `incomplete`. A cursor's pattern is checked at the backend (`^[A-Za-z0-9_.~-]+$`, ≤ 256 characters). The connector rebuilds the URL from its setting, so a cursor cannot redirect the user's token to another host (T-DB-12).
- **AI**: no AI runs in the hub or the mocks. Reference and report row content is written at build time under WVR-002 (synthetic only). Reviewed at E09.

## Privacy threats (LINDDUN) for the new data flows

| Id | Flow | Threat | Control | Test: pass / fail |
|---|---|---|---|---|
| P-L1 | Load and push | **Linking**: `responsiblePerson` and `escalatedTo` (user ids) let rows be joined to people outside the hub | They are `general-personal`: sent only if approved. The catalogue approves nothing today; tests use `general` only | T-DCF-01. **Pass**: 0 `general-personal` fields at the mock. **Fail**: any |
| P-I1 | Load and push | **Identifying**: a free-text title or subject names a person | Only the mapped fields leave; the compliance owner approves classes per target (OI-01). `madeBy` (an enum, `client` or `stakeholder`, not a name) is not mapped either (DEC-F042-23) | T-MAP-01. **Pass**: only §3.2 fields. **Fail**: any other |
| P-N1 | Load and push | **Non-compliance**: opinion about a person leaves the hub | A record holding an opinion value is not sent at all | T-WH-03, T-RP-02. **Pass**: 0. **Fail**: any |
| P-D1 | Logs | **Disclosure**: a dropped value or row content is logged | Name, class and id only | T-WH-03. **Pass**: 0 values. **Fail**: any |
| P-D2 | Reference read | **Detecting** that a hidden reference row exists | The same answer shape and no count of filtered rows | T-DB-09. **Pass**: identical shape. **Fail**: a count or a gap |
| P-N2 | Warehouse and report | **Non-compliance**: a record later archived or restricted stays in the target | Residual risk RF-F042-04; no recall operation exists | Not testable here; compliance owner before live |
| P-U1 | Load and push | **Unawareness**: people do not know their records are copied | Out of scope for simulated mode. Before live, the compliance owner records the notice (NFR-INT-02, REG-003) | Not tested here |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | changed at plan stage | see the G3 pack |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
