# Research (Phase 0): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Date**: 2026-12-08. **Labels**: **Source** (with ID), **Observed** (checked in this checkout on 2026-12-08), **Proposal** (this plan's choice; approving G3 confirms it), **Assumption**. Each decision is numbered `R-nn`, and the plan's decision register (`plan.md`, "Decisions and waivers") gives it a `DEC-F042-nn` id, an owner and a gate.

The Technical Context has no `NEEDS CLARIFICATION` left. Each unknown found while planning is settled below, or named as an open item with an owner.

## R-01 What a warehouse load and a report push are built from (DEC-F042-02, ADR-F042-02)

- **Decision**: the hub builds a load from its own records, read through F-005's record store connector CON-08 as the person who asks. It uses `RecordStorePort.listChangesSince(context, table, changeToken)` for the tables `interaction`, `commitment` and `risk`. The caller's "point" (FR-001) is the record store's change token, and no token means "from the start". F-006's `canSee(user, scope, sensitivity)` is then applied to every record the read returns. This is a second check: P7 decides each record against the current settings, and a record store mock that over-returns must not widen the load. A push is built the same way from `commitment` and `risk`, and is then limited to the report's recorded audience (R-09).
- **Rationale**: FR-001 says rows are "built from hub interactions, commitments and risks changed since a point the caller gives". A-07 limits the rows to what the requester may see. CF-04 keeps the access decision out of the connector. **Observed**: `listChangesSince` already exists (`connectors/record-store/port.ts:269`), and `canSee` is the single shared visibility rule (`packages/access-model/visibility.ts`), which F-007 and F-014 already reuse (P3).
- **Alternatives**: (a) take source rows from the warehouse seed. Rejected: the hub would load from the mock of the target, and no product path would exist. (b) A new "export view" in the record store. Rejected: a second definition, and a schema change with no requirement behind it.
- **Consequence**: the record store also holds hub-only records (pack kinds `hub-interaction` and `hub-commitment`; **Observed** in `data/synthetic/types.ts`). They are in the same tables, so a load includes them when the requester may see them. The answer key therefore holds, for each load or push test and each requesting person, the expected set of source record ids, the count and the checksum, computed by the generator over the SYS-006 seed (R-13). It also holds the per-item entries FR-029 asks for.

## R-02 Which pack items count as "interaction, commitment and risk" for the warehouse seed (DEC-F042-03)

- **Decision**: the pack kinds `interaction`, `commitment` and `risk` exactly. `hub-interaction` and `hub-commitment` are not counted. **Source**: the `PackItem` type comment, "A hub-only interaction or commitment is not one of the pack's counted ones (SYN-CHK-08)" (**Observed**).
- **Pack 2.10.0 counts** (**Observed** by the planning survey, counted with `grep` on `generated/pack.json`, not with a program; T001 recounts them with a program):

| Kind | network G / S / R | retail-facing G / S / R | hub-wide | network-and-retail-facing |
|---|---|---|---|---|
| interaction | 104 / 18 / 6 | 16 / 6 / 0 | 0 | 0 |
| commitment | 20 / 0 / 0 | 0 | 0 | 0 |
| risk | 11 / 1 / 1 | 1 / 1 / 1 | 0 / 1 / 1 | 0 |

  Under FR-026 and A-08, the warehouse seed at 2.10.0 would hold 178 ordinary rows (General or Sensitive, Network or Retail-facing), 8 restricted records as must-exclude items, 4 filter plants and 2 fault fixtures, which is 192 items. These numbers are illustrations only; the count test computes them from the pack (FR-026).
- **"Ministerial – restricted"** is the pack level `restricted` (**Observed**: `SENSITIVITY_LEVELS = ["general","sensitive","restricted"]` in `packages/access-model/vocabulary.ts`; there is no other string).

## R-03 What each mock holds at start, and what its seed is for (DEC-F042-04, ADR-F042-01)

- **Decision**: the warehouse and reporting mocks start holding **no received rows**. Each seed holds:
  1. the target's fixed definitions (the reporting mock: report `RPT-EXEC-001` and its dataset `DS-EXEC-001`);
  2. one item per row the target may be sent, in the form the target receives it (`realInterfaceForm`, SIM-DAT-10). This includes the must-exclude items: filter plants, restricted records and opinion fields;
  3. the 2 fault fixtures.

  The mock uses the seed to mark a received row as **never-receive** when its item is a plant or a must-exclude record, and to record each received field's data class (SIM-MCK-10). Tests count those marks. The database mock starts holding its 300 reference rows, which it serves.
- **Rationale**: the warehouse and reporting targets are written to, not read from (US1-9: no read-back). SYN 8.3 describes "rows built from hub records", which are the rows these targets would receive. A seed that is the expected content lets US4-16 compare a received row with its seed row field by field.
- **Alternative**: pre-load the warehouse mock with a "seed load". Rejected: a plant or a restricted record cannot sit in a load the hub is said to have sent, and no requirement reads it.

## R-04 Dedicated mocks, ports and the start path (DEC-F042-09, ADR-F042-01)

- **Decision**: three new HTTPS loopback mocks, each on F-002's `MockRunManager` with the shared `.local/tls` certificate and `minVersion: "TLSv1.2"`:

  | Mock | Folder | Default port |
  |---|---|---|
  | warehouse | `mocks/data-warehouse/` | 3448 |
  | database | `mocks/reference-database/` | 3449 |
  | reporting | `mocks/reporting-tool/` | 3450 |

  `scripts/local-system/system-definition.ts` starts them after `outlook-calendar`. `sys-016`, `sys-025` and `sys-026` are added to `SEEDS_WITH_THEIR_OWN_PART`, so the generic readiness-only parts `mock-SYS-016`, `mock-SYS-025` and `mock-SYS-026` are removed (P3: one seed, one serving part). This is the same step F-017 took (ADR-F017-02).
- **Observed**: ports 3000, 3001, 3002, 3007, 3100, 3101, 3443 to 3447, 4443 and 5173 are in use (`system-definition.ts`, `sim-local.json`). T001 confirms 3448 to 3450 are free in `PortPlan` and `settingsPorts()` before use. If one is taken, it takes the next free port and records it in `implementation-notes.md`.
- **Rationale**: SIM-MCK-14 and P10 ("served when started"). F-002's generic `/operation` route cannot offer `POST /warehouse/loads`, paged cursors or named queries (SIM 5.10 to 5.12 interface rows).

## R-05 Mock tokens: the signed-in person only (DEC-F042-15)

- **Decision**: each new mock accepts only a JWT issued by the identity mock (F-004), checked with `verifyMockToken(jwt, trust)` from `mocks/shared/mock-token-verifier.ts`. This is the pattern the assistant mock uses (`mocks/assistant/rules.ts` `checkCaller`, F-019). The token must carry `simulated: true` and an `oid` that is a seeded hub user in `seeded-hub-users.json`. The mock refuses with 401:
  - no token;
  - a token not signed by a `MOCK-KEY-` key;
  - a token without `simulated: true` (a real token);
  - a token whose subject is not a seeded hub user, which includes the background service persona `MOCK-BACKGROUND-SERVICE-PERSONA`.
- **Rationale**: FR-015, FR-007b, Q7, A-05, SIM-MCK-04, SIM-M365-04 and CF-20. No service identity is added. The database mock reads the user's clearance from the token's `oid` to apply its copy of the access rule (SIM-MCK-16, US2-11).
- **Open**: no on-behalf-of exchange exists yet (F-004; the same gap as F-017's OI-F017-03). In simulated mode the backend passes the signed-in user's mock token through to the connector. In sandbox mode this needs F-004's exchange, which is not needed here because there is no sandbox for CON-24 or CON-25, and none is named for CON-26 (OI-02).

## R-06 Fail closed while the catalogue approves no class (DEC-F042-10)

- **Decision**: each connector reads its target's `data_classes` and `residency` from `governance/semantics/integration-catalogue.yaml` at construction. It uses F-002's `validateTargetLimits` to decide **readiness**: `ready`, or `blocked` with `ruleId: "OI-01"`. A blocked connector makes no network call. Every operation returns `createFailureResult({category: "not_allowed", ruleId: "OI-01"})`. The text "blocked: no approved data class (OI-01)" is one exported constant, `BLOCKED_NO_APPROVED_DATA_CLASS`, in a new file `connectors/shared/readiness.ts`, an additive file in F-002's shared module. It goes there because the layering rule `connectors-are-independent` lets a connector import only its own folder and `connectors/shared/` (**Observed** in `.dependency-cruiser.cjs`). The gateways and F-047 show that constant for `ruleId: "OI-01"`.
  - **Observed**: `not_allowed` is already in `SharedErrorCategory` (F-006), so the shared taxonomy does not change.
  - **Observed**: `ConnectorError` has `ruleId` but no message, so no change is made to F-002's `result.ts`.
  - A target whose residency is not `Australia` is also `blocked`, with `ruleId: "NFR-ARC-02"` (FR-018, P-01).
- **Test-only record (A-04)**: a factory option `catalogueRecordForTest: {approvedDataClasses: ["general"], processingLocation: "Australia"}` is accepted only when the environment profile's mode is `simulated`, and only from code under `tests/`. A security test checks two things: no file outside `tests/` passes the option, and the started system never passes it.
- **Rationale**: Q1, FR-012, FR-018 and SC-011. P7 says a missing setting grants nothing.

## R-07 Load checksum, size and re-run (DEC-F042-05, DEC-F042-06)

- **Checksum**: lower-case hex SHA-256 over the load's rows. The rows are sorted by `sourceRecordId` and each is written as JSON with keys in sorted order, one line per row, joined with `\n`. The hub computes it over the rows it sent after the class filter. The mock computes it over the rows it holds for that `loadId`. A function `loadChecksum(rows)` in a new file `connectors/shared/load-checksum.ts` is the one definition, and both use it. This is allowed because a mock may import product code, but product code may not import a mock.
- **Size**: at most 5,000 rows per load request. More is refused before the call with `bad_data` and `ruleId: "LOAD-SIZE"`. **Proposal**: the pack has fewer than 200 rows. A product's batch limit is a fact for when a product is named (SYN-EXT-05).
- **Re-run**: `POST /warehouse/loads` with a `loadId` that already exists replaces that load's rows (Q5). The mock run setting `failAfterRows: n` makes the mock keep the first `n` rows and then answer 503 (IT-81 "fails part way"). The re-run replaces them, so the result is one row per source record.
- **Load time**: one `loadTime` per load, taken from the clock when the gateway starts the load (DS-15).

## R-08 Recording the reconciliation and the failures (DEC-F042-07)

- **Decision**: the hub keeps no table for loads. The result `{loadId, sentRowCount, sentChecksum, reportedRowCount, reportedChecksum, outcome: "reconciled" | "reconciliation_failed"}` is:
  1. returned to the caller;
  2. written as one payload-free diagnostic entry `warehouse.load.reconciliation` (F-002 `createPayloadFreeDiagnostic`, with the counts and hashes only).

  On `reconciliation_failed`, on a reporting `bad_data`, and when a breaker opens, the gateway also enqueues one F-008 security event of type `flow.failed`. Its `detail` is `flowId=warehouse-load|report-push|reference-read;step=<step>;refusal=<category>;requestId=<id>`. This is where UST support sees connector failures, and it follows the precedent of `documents-gateway.ts` `reportIncompleteMove`.
- **Rationale**: DS-14 says the result "is logged", and FR-004 keeps nothing else. DS-04 (a new store needs an ADR) is not triggered. NFR-AVL-11 and FR-011.
- **Alternative**: a Dataverse table of loads. Rejected: a schema change with no requirement to read it back.

## R-09 Report audience: a versioned setting (DEC-F042-13)

- **Decision**: a new setting `services/bff/src/config/report-audiences.json` (schema `contracts/report-audiences.schema.json`, version 1.0.0). It holds one entry:
  - `reportId: "RPT-EXEC-001"`;
  - `datasetId: "DS-EXEC-001"`;
  - `tables: ["commitment","risk"]`;
  - `audience: {scopes: ["network"], highestSensitivity: "general"}`.

  A row is sent only if `canSee(audienceUser, scope, sensitivity) && canSee(requester, scope, sensitivity)`. The `audienceUser` is a `UserAccess` built from the audience: its scopes, and clearance equal to `highestSensitivity` in each scope.
- **Rationale**: Q2 and FS-RPT-04, with one access rule (P7) and no second rule (P3). Audiences are client values, so they are a setting (P16).
- **Report rows**: the executive report covers commitments and risks. The pack's commitments are Network only and its risks are in both scopes (R-02), so "rows from both scopes" (SYN 8.3) holds. **Proposal**.

## R-10 The push replaces the dataset (DEC-F042-17)

- **Decision**: `POST /reporting/datasets/{id}/rows` with `{pushId, rows}` replaces the dataset's rows. Rows are keyed by `rowId` (= source record id). A repeated push, or the duplicate mode, leaves one row per report row (US6-5).
- **Alternative**: append with de-duplication. Rejected because it gives the same result with more state.

## R-11 Reference data: tables, named queries, paging (DEC-F042-11, DEC-F042-12)

- **Tables**: `projects` (60 rows) and `sites` (240 rows), which makes 300 (SYN 8.3).
- **Each row**: `{rowId, table, name, storyline: "C"|"D", scope: "network"|"retail-facing", sensitivity: "general"|"sensitive", retired: boolean, projectId (sites only), locality (a suburb or a named facility, never a premises)}`.
- **Mix (A-06, Proposal)**:
  - at least 15 rows Retail-facing only, and the rest Network;
  - at least 15 rows Sensitive;
  - at least 10 rows retired.
- **Named queries** (the connector's own list, `connectors/reference-database/named-queries.ts`):
  - `sites-for-project` with `{projectId: string, pattern ^PRJ-[0-9]{3}$}`;
  - `projects-by-storyline` with `{storyline: "C"|"D", includeRetired: boolean}`.

  Unknown names, free text (a `sql`, `query` or `text` property) or an undeclared parameter are refused with `bad_data` before the call. The mock refuses the same requests with 400.
- **Paging**: page size 50. The cursor is opaque and was issued by the mock. A cursor the mock no longer recognises, for example after a reset, is answered with 400 `cursor_unknown`, which the connector maps to `bad_data`. The backend answers `incomplete` (Edge case; A-03).
- **Storylines**: SYN 8.3 asks for rows consistent with storylines C and D. The baseline defines C as "EV charging, batteries and grid connections" and D as "Land development and new suburbs" (**Source**: SYN v1.3 lines 269 and 289). **Observed**: the generator's `phrase-banks.json` puts these subjects under other letters. The new reference rows follow the **baseline** text. The phrase-bank mismatch is outside this feature and is written to `review/replanning-items.md` for the product owner. It is not fixed here.
- **New pack kind**: `reference-row`. This needs:
  - the `PackItem.kind` union to gain `reference-row`;
  - a routing rule R10 sending it to SYS-025 only;
  - `connectorSystems` to gain `"CON-25": "SYS-025"` (**Observed** missing).

  These are additive changes to F-003's generator and routing (CR-F042-01).

## R-12 Seed routing changes (CR-F042-01)

- **Observed**: today R7 sends General commitments to `SYS-017`, `SYS-016` and `SYS-026`, and nothing sends interactions or risks to SYS-016. So `sys-026` is a copy of `sys-016`, and neither meets SYN 8.3.
- **Decision**:
  - R7 keeps `SYS-017` and drops `SYS-016` and `SYS-026`.
  - New rule R11: kinds `interaction`, `commitment` and `risk`; scopes `network` and `retail-facing`; levels `general`, `sensitive` and `restricted` → SYS-016. Restricted items are tagged `mustExclude: true` in their seed form.
  - New rule R12: kinds `commitment` and `risk`; scopes `network` and `retail-facing`; levels `general` and `sensitive` → SYS-026.
  - R10 sends reference rows to SYS-025.
  - Filter plants (R6) and fault fixtures (R9) are unchanged.

  The `seed-routing.test.ts` rule "keeps restricted content out of SYS-016 … except listed filter plants" (**Observed** line 89) gains "and the restricted records R11 tags `mustExclude`". The test is changed, not weakened: it still fails on any restricted item without the tag.
- **Who approves**: the change is to F-003's shared configuration, so it goes through CR-F042-01 to the tech lead (P3).

## R-13 Answer-key entries (FR-029)

- **Per item**: each item in `sys-016`, `sys-025` and `sys-026` gets an `AnswerKeyRecord` whose `seededBackends` lists every SYS it is in (for example `["SYS-006","SYS-016"]`). Its `expectedConnectorResults` holds `{test, requester, expected}` entries using the test ids of `test-strategy.md`, for example `CT-WH-LOAD-EXEC-SENSITIVE`. Fault fixtures, which have no entries today (**Observed**), get `{test: "CT-<SYS>-FAULT-DUPLICATE", expected: "counted once"}` and `{test: "CT-<SYS>-FAULT-MALFORMED", expected: "bad_data; nothing passed on"}`.
- **Per test**: a new file `data/synthetic/answer-key/export-expectations.json` holds `{test, requester, sourceRecordIds[], rowCount, checksum}` for each load and push test. Reference read tests use `{test, requester, rowIds[]}`. The generator computes it with `userMaySee` (`data/synthetic/seed-access.ts`), the data-side mirror of `canSee` (P3), over SYS-006 for loads and pushes and SYS-025 for reference reads. The expected checksum assumes the test-only approved list `["general"]` (A-04).
- **Never loaded**: the answer key is not loaded into the hub or any mock (SYN-KEY-04). A layering test checks that no file under `services/`, `connectors/` or `mocks/` reads `data/synthetic/answer-key/`.

## R-14 Seeded people for the tests (DEC-F042-19)

**Observed** in `seeded-hub-users.json`, pack 2.10.0. Every id starts `0e5a1000-0000-5000-8000-`. T001 re-reads these after the pack bump and stops if one has moved.

| Role in tests | Persona key, id suffix | Clearance |
|---|---|---|
| Executive (A-07) | `executive` `e2c2c2ccf3c3` | network sensitive, retail-facing sensitive |
| Restricted-cleared executive (G2 note item 1) | `executive` `1c38d549135e` | network restricted, retail-facing restricted |
| Person with less access (US1-10) | `engager` `716cdfc6d2b0` | network general |
| Retail-facing only (US3-7, US2-9, US2-12) | `engager` `c47f46ebfaf4` | retail-facing general |
| Network user (US2-9) | `engager` `879eb0247763` | network general |

## R-15 Backend-for-frontend reference routes (DEC-F042-14, ADR-F042-03, CR-F042-02)

- **Routes**:
  - `GET /api/v1/reference-data/{table}?after=<cursor>`
  - `POST /api/v1/reference-data/queries/{name}` (body: the parameters)

  The `/api/v1/` prefix follows API-10 and the existing backend routes (**Observed** in F-019's `assistant-bff.openapi.yaml`).

  Both are added in `services/bff/src/server.ts` following the five steps the survey found (path constant, `ApiRoute` member, `apiRouteOf`, `QUERY_ROUTES` or `BODY_ROUTES`, `handleApi` dispatch). The handler is in `api/reference-data.ts`.
- **Answer**: `{status: "available", rows, nextCursor}`, `{status: "not_available", reason}` or `{status: "incomplete", rows, reason}`. A missing or invalid token gets the existing 401, and the rate limit gives the existing 429.
- **Limits**: the gateway calls CON-25 through `withTimeout(…, 1000)` with no retry, and answers `not_available` when the limit passes (P-05). The other operations use FR-014's limits.
- **Rationale**: US2-7 ("not signed in") and US2-4 (1.5 seconds at the backend) both need a backend entry point. NFR-INT-06 and IA-01 row "warehouse, database or reporting tool" give BFF + connector. The routes are a public interface, so they need an ADR and a G3 change request (AGENTS.md).

## R-16 Limits (DEC-F042-08)

| Item | Value | Source |
|---|---|---|
| Attempt time limit | 8,000 ms (below the mock's 10,000 ms slow mode) | FR-014; same as F-007 and F-017 |
| Retries | 2, only for timeout, unavailable or throttled (IA-09) | F-002 `retryConnectorCall` |
| Back-off | 500 ms, doubling, with jitter; honour `Retry-After` | IA-09 |
| Call budget | 30,000 ms | F-007 DEC-F007-08 |
| Breaker | opens after 5 failures in a row, for 30,000 ms | IA-10 |
| Rate limit (test-only) | 10 requests a minute; per-user limiter allows 50% | FR-021, P-03; F-002 `createPerUserRateLimiter` |
| Backend reference call | 1,000 ms, single attempt | P-05 |
| Backend reference answer | 1,500 ms at the 95th percentile | P-05, SC-005 |

These are **Proposal** values for the architect. They are not catalogue values, because the catalogue has none for these targets.

## R-17 Ring-fence probe doors (FR-030)

- **Decision**: reuse the existing `DoorId` values (P3):
  - `reference-read` is a sub-door of `backend-for-frontend`;
  - `warehouse-load` and `report-push` are sub-doors of `connector-endpoints`, in the way F-017 added `OUTLOOK_DOORS`.

  Two lists, `EXPORT_DOORS` and `REFERENCE_DOORS`, go in `mocks/ring-fence-probe/door-registry.ts`. The `reports` door is not used: it is F-027's Power BI door, and it has no adapter (**Observed**).
- **How the probe tests them**:
  - For the export doors, the probe runs a load or push as each probe identity and reads what the mock received, failing on any row outside the requester's access, the audience, or on a canary phrase.
  - For `reference-read`, it calls the backend route as each identity.
- **Rationale**: P10 says a door that returns records is run by the access probe.

## R-18 Sandbox for CON-26 (DEC-F042-20)

`CON26_MODE=sandbox` is refused unless the setting `CON26_SANDBOX_SYSTEM` names a vendor test system (OI-02). CON-24 and CON-25 refuse `sandbox` in every case. `live` is refused by F-002's `selectConnectorMode` (**Observed**). Each connector's `settings.ts` holds its own sandbox gate, which follows the precedent of `connectors/assistant/settings.ts`.

## R-19 Readiness for the integration console (DEC-F042-21)

Each port has `readiness(): ConnectorReadiness = {state: "ready" | "blocked", ruleId?, reasonText?}`. F-047, which is not built (**Observed**), reads it to show "blocked: no approved data class (OI-01)". This feature adds no console screen.

## R-20 Speed evidence inside this feature (DEC-F042-22)

US2-4 and SC-005 are checked in this feature by a quick test: 20 reference requests with the database mock in slow mode, the 95th-percentile answer at or below 1,500 ms, all `not_available`. It takes about 25 seconds, which is a quick check under the owner's standing rule that long speed runs move to one end-to-end pass. Load, soak and capacity runs are F-036's.

## R-21 Pack version and seed reviews (DEC-F042-01)

- **Observed**: the base is at pack `2.10.0` (`data/synthetic/config/pack.json`), so F-042 takes `2.11.0`, re-read at T001. All 25 seed files are re-derived.
- **Observed**: changing `packVersion` changes the directory seeds `sys-001.json` and `sys-001-changes.json`. `mocks/shared/seed-review-check.ts` refuses them until a person writes two version-only review records under `governance/approvals/` (precedents: F-014 GEN-012, F-019 GEN-014, F-028 GEN-016 and GEN-009-R6).
- **Observed**: the three F-042 seeds carry no `generationId`, so they need no such record. They are built by script.
- **Plan**: the pack bump is an early task, so that the stop for the two records comes before the mock and connector work. It is not left until the end.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/042-data-warehouse-database-and/spec.md` | G2-approved `497fee7cf753`, changed at plan stage (`checklists/spec-changes.md`) | see the G3 pack |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-stores-warehouse-reporting-standard.md` | 2.7.0 | `ca1bbd5eb178` |
| `connectors/record-store/port.ts` | F-005 as merged | `4b6aa100b2dc` |
| `packages/access-model/visibility.ts` | F-006 as merged | `14fa8ac074c7` |
| `packages/canonical-model/schemas/interaction.schema.json` | F-005 | `206c43ccd212` |
| `packages/canonical-model/schemas/commitment.schema.json` | F-005 | `3c0f2c9ad26b` |
| `packages/canonical-model/schemas/risk.schema.json` | F-005 | `3369156efc30` |
| `data/synthetic/config/pack.json` | 2.10.0 | `508a8c222e9e` |
| `data/synthetic/config/seed-routing.json` | pack 2.10.0 | `d9c1570eebd7` |
| `data/synthetic/generated/pack.json` | 2.10.0 | `7ec89482f97f` |
| `data/synthetic/generated/seeded-hub-users.json` | 2.10.0 | `d699b1f0b52d` |
| `data/synthetic/seeds/sys-006.json` | 2.10.0 | `e2915cf1ab93` |
| `data/synthetic/seeds/sys-016.json` | 2.10.0 | `220a923ed644` |
| `data/synthetic/seeds/sys-025.json` | 2.10.0 | `e96df4aa2685` |
| `data/synthetic/seeds/sys-026.json` | 2.10.0 | `0dba7fdf444f` |
| `mocks/ring-fence-probe/door-registry.ts` | as merged | `4c14ee83d158` |
| `scripts/local-system/system-definition.ts` | as merged | `569add26322c` |
| `services/bff/src/server.ts` | as merged | `e073ad5b6713` |
