# Research (Phase 0): Data Warehouse, Database and Reporting Tool Connectors (F-042)

**Date**: 2026-12-08. **Labels**: **Source** (with ID), **Observed** (checked in this checkout on 2026-12-08), **Proposal** (this plan's choice; approving G3 confirms it), **Assumption**, **Decided (PF1)** (`review/plan-feedback-1.md`, product owner, 2026-12-08; `review/plan-feedback-2.md` repeats it word for word below its heading). Each decision is numbered `R-nn`, and the plan's decision register (`plan.md`, "Decisions and waivers") gives it a `DEC-F042-nn` id, an owner and a gate.

The Technical Context has no `NEEDS CLARIFICATION` left. Each unknown found while planning is settled below, or named as an open item with an owner.

## R-01 What a warehouse load and a report push are built from (DEC-F042-02, ADR-F042-02)

- **Decision** (**Decided (PF1)**: a load and a push are exports): the hub builds them from its own records through F-006's access path over CON-08, as the person who asks: role step for `export`, store read as the user, second check with `canSee`, `decideAction(user, "export", facts)` on every record, and the access log. The functions are new, in `services/bff/src/access/access-exports.ts` (CR-F042-03; ports §5).
- **The second read** (**Observed**: `listChangesSince` returns id and version only, `selectOf(table, [])`): a load reads each changed record with `readRecord` and every readable field, as `changesSince` already does (`access-reads.ts:118`). An entry with version `""` (removed or archived) is counted and not read; `not_found` is counted and left out; any other read failure fails the whole load and returns no change point. A push is a full snapshot read with paged `listRecords`; any failed page fails the push (data-model §2).
- **Why not `exportRows` itself**: it masks hidden fields to null, so the connector could not tell whether a record holds an opinion value (R-22), it reads one page, and it logs before the row rules have decided what is sent. The new functions reuse its steps (`secondCheck`, `decideAction`, `refuse`, `logReturnedRows`), so there is one access rule (P3, P7).
- **Rationale**: FR-001 ("changed since a point the caller gives"), A-07, FS-ACC-02, FS-ACC-08, NFR-SEC-L01, NFR-SEC-D05, DS-19; CF-04 keeps the decision out of the connector.
- **Alternatives**: (a) take source rows from the warehouse seed. Rejected: the hub would load from the mock of the target. (b) A new "export view" in the record store. Rejected: a second definition and a schema change.
- **Consequence**: the record store also holds hub-only records (pack kinds `hub-interaction` and `hub-commitment`; **Observed** in `data/synthetic/types.ts`), so a load includes them when the requester may export them. The answer key holds the expected ids, count and content checksum per test and requester (R-13).

## R-02 Which pack items count as "interaction, commitment and risk" for the warehouse seed (DEC-F042-03)

- **Decision**: the pack kinds `interaction`, `commitment` and `risk` exactly. `hub-interaction` and `hub-commitment` are not counted. **Source**: the `PackItem` type comment, "A hub-only interaction or commitment is not one of the pack's counted ones (SYN-CHK-08)" (**Observed**).
- **Pack 2.10.0 counts** (**Observed** by the planning survey, counted with `grep` on `generated/pack.json`, not with a program; T001 recounts them with a program):

| Kind | network G / S / R | retail-facing G / S / R | hub-wide | network-and-retail-facing |
|---|---|---|---|---|
| interaction | 104 / 18 / 6 | 16 / 6 / 0 | 0 | 0 |
| commitment | 20 / 0 / 0 | 0 | 0 | 0 |
| risk | 11 / 1 / 1 | 1 / 1 / 1 | 0 / 1 / 1 | 0 |

  Under FR-026 and A-08, the warehouse seed at 2.10.0 would hold 186 records (Network or Retail-facing, any level), 4 filter plants and 2 fault fixtures, which is 192 items. Of the 186, the restricted ones, the Retail-facing ones and those holding an opinion value are `mustExclude` (R-22). These numbers are illustrations only; the count test computes them from the pack (FR-026).
- **"Ministerial – restricted"** is the pack level `restricted` (**Observed**: `SENSITIVITY_LEVELS = ["general","sensitive","restricted"]` in `packages/access-model/vocabulary.ts`; there is no other string).

## R-03 What each mock holds at start, and what its seed is for (DEC-F042-04, ADR-F042-01)

- **Decision**: the warehouse and reporting mocks start holding **no received rows**. Each seed holds:
  1. the target's fixed definitions (the reporting mock: report `RPT-EXEC-001` and its dataset `DS-EXEC-001`);
  2. one item per record of the target's kinds and scopes, in the form the target would receive it (`realInterfaceForm`, SIM-DAT-10). The items the target must never receive are marked `mustExclude`: filter plants, restricted records, records in a ring-fenced scope and records holding an opinion value;
  3. the 2 fault fixtures.

  The mock uses the seed to mark a received row as **never-receive** when its item is a plant or a must-exclude record, and to record each received field's data class (SIM-MCK-10). Tests count those marks. The database mock starts holding its 300 reference rows, which it serves.
- **Rationale**: the warehouse and reporting targets are written to, not read from (US1-9: no read-back). SYN 8.3 describes "rows built from hub records", which are the rows these targets would receive. A seed that is the expected content lets US4-16 compare a received row with its seed row field by field.
- **Alternative**: pre-load the warehouse mock with a "seed load". Rejected: a plant or a restricted record cannot sit in a load the hub is said to have sent, and no requirement reads it.

## R-04 Dedicated mocks, ports and the start path (DEC-F042-09, ADR-F042-01)

- **Decision**: three new HTTPS loopback mocks, each on F-002's `MockRunManager` with the shared `.local/tls` certificate and `minVersion: "TLSv1.2"`:

  | Mock | Folder | Default port |
  |---|---|---|
  | warehouse | `mocks/data-warehouse/` | 3455 |
  | database | `mocks/reference-database/` | 3456 |
  | reporting | `mocks/reporting-tool/` | 3457 |

  `scripts/local-system/system-definition.ts` starts them after `outlook-calendar`. `sys-016`, `sys-025` and `sys-026` are added to `SEEDS_WITH_THEIR_OWN_PART`, so the generic readiness-only parts `mock-SYS-016`, `mock-SYS-025` and `mock-SYS-026` are removed (P3: one seed, one serving part). This is the same step F-017 took (ADR-F017-02).
- **Observed** (re-read at the tasks gate, G3 change request): `scripts/local-system/system-definition.ts` holds 3443 to 3454 (3448 F-041, 3449 F-027, 3450 F-037, 3451 F-040, 3452 F-037, 3453 and 3454 F-033), plus 3000, 3001, 3002, 3007, 3100, 3101, 4443 and 5173. The earlier choice of 3448 to 3450 was therefore wrong; DEC-F042-09 now takes 3455, 3456 and 3457. T001 confirms those three are free in `PortPlan` and `settingsPorts()` before use. If one is taken, it takes the next free port and records it in `implementation-notes.md`.
- **Rationale**: SIM-MCK-14 and P10 ("served when started"). F-002's generic `/operation` route cannot offer `POST /warehouse/loads`, paged cursors or named queries (SIM 5.10 to 5.12 interface rows).

## R-05 Mock tokens: the signed-in person only (DEC-F042-15)

- **Decision**: each new mock accepts only a JWT signed with the identity mock's run keys (F-004), checked with `verifyMockToken(jwt, trust)` from `mocks/shared/mock-token-verifier.ts`, then checks the audience itself, as the assistant mock does (`mocks/assistant/rules.ts` `checkCaller`, F-019; **Observed**: `verifyMockToken` leaves the audience to its caller). Each target has its own audience: `urn:srih:mock:warehouse`, `urn:srih:mock:database`, `urn:srih:mock:reporting`. The token must carry `simulated: true` and an `oid` that is a seeded hub user in `seeded-hub-users.json`. A seeded user with no hub role gets 403. The mock refuses with 401:
  - no token;
  - the hub sign-in token, or another target's token;
  - a token not signed by a `MOCK-KEY-` key;
  - a token without `simulated: true` (a real token);
  - a token whose subject is not a seeded hub user, which includes the background service persona `MOCK-BACKGROUND-SERVICE-PERSONA`.
- **Rationale**: FR-015, FR-007b, Q7, A-05, SIM-MCK-04, SIM-M365-04 and CF-20. No service identity is added. The database mock reads the user's clearance from the token's `oid` to apply its copy of the access rule (SIM-MCK-16, US2-11).
- **Where the tokens come from** (`scripts/simulated-wider-backend-services.ts`, simulated mode only): `recordsToken` from F-006's `access.storeTokenFor(claims)`, and `warehouseTokenFor`, `databaseTokenFor` or `reportingTokenFor(claims)` from a new `mocks/shared/person-token.ts`, which signs with the identity mock's run keys for that target's audience. The hub sign-in token is never passed to a target. In any other mode no services are built, so the route answers `not_available` and no gateway exists (fail closed).
- **Open**: no on-behalf-of exchange exists yet (F-004; the same gap as F-017's OI-F017-03). Sandbox would need it; there is no sandbox for CON-24 or CON-25, and none is named for CON-26 (OI-02).

## R-06 Fail closed while the catalogue approves no class (DEC-F042-10)

- **Decision**: each connector reads its target's `data_classes` and `residency` from `governance/semantics/integration-catalogue.yaml` at construction. It uses F-002's `validateTargetLimits` to decide **readiness**: `ready`, or `blocked` with `ruleId: "OI-01"`. A blocked connector makes no network call. Every operation returns `createFailureResult({category: "not_allowed", ruleId: "OI-01"})`. The text "blocked: no approved data class (OI-01)" is one exported constant, `BLOCKED_NO_APPROVED_DATA_CLASS`, in a new file `connectors/shared/readiness.ts`, an additive file in F-002's shared module. It goes there because the layering rule `connectors-are-independent` lets a connector import only its own folder and `connectors/shared/` (**Observed** in `.dependency-cruiser.cjs`). The gateways and F-047 show that constant for `ruleId: "OI-01"`.
  - **Observed**: `not_allowed` is already in `SharedErrorCategory` (F-006), so the shared taxonomy does not change.
  - **Observed**: `ConnectorError` has `ruleId` but no message, so no change is made to F-002's `result.ts`.
  - A target whose residency does not count as Australia is also `blocked`, with `ruleId: "NFR-ARC-02"` (FR-018, P-01). It counts only when it matches `^Australia( geography)?( \(NFR-ARC-02\))?$`: "Australia", "Australia (NFR-ARC-02)", "Australia geography" and "Australia geography (NFR-ARC-02)" (data-model §1). Every `<…>` placeholder is "not recorded".
- **Test-only record (A-04)**: a factory option `catalogueRecordForTest: {approvedDataClasses: ["general"], processingLocation: "Australia"}` is accepted only when the environment profile's mode is `simulated`, and only from code under `tests/`. A security test checks two things: no file outside `tests/` passes the option, and the started system never passes it.
- **Rationale**: Q1, FR-012, FR-018 and SC-011. P7 says a missing setting grants nothing.

## R-07 Load checksum, size and re-run (DEC-F042-05, DEC-F042-06)

- **Checksum**: lower-case hex SHA-256 over the load's rows. The rows are sorted by `sourceRecordId` and each is written as JSON with keys in sorted order, one line per row, joined with `\n`. The hub computes it over the rows it sent after the class filter. The mock computes it over the rows it holds for that `loadId`. A function `loadChecksum(rows)` in a new file `connectors/shared/load-checksum.ts` is the one definition, and both use it. This is allowed because a mock may import product code, but product code may not import a mock.
- **Two checksums**: `loadChecksum` covers every value, `loadTime` and dates included, and is what DS-14 reconciliation compares: a target holding any changed value disagrees with the hub. It cannot be in the answer key, because `loadTime` comes from the clock and the record store mock shifts dates to today. So the answer key holds a second `contentChecksum` (`data/synthetic/export-checksum.ts`): ids, scope, sensitivity and content fields, no `loadTime`, each date written as its offset from T (data-model §9.2). It proves the right content was sent.
- **Size**: at most 5,000 rows per load or push. More is refused before the log and the call with `bad_data` / `LOAD-SIZE` and the text `refused: more than 5,000 records in one load (LOAD-SIZE); nothing was sent`. Splitting is not built (**Proposal**: the pack has fewer than 200 rows; a product's batch limit is a fact for when one is named, SYN-EXT-05).
- **Nothing to send**: a load with no row left makes no request and no export entry, and its outcome is `nothing_to_send`. A push with no row left is still sent, because it empties the dataset (R-10).
- **Re-run**: `POST /warehouse/loads` with a `loadId` that already exists replaces that load's rows (Q5). The mock run setting `failAfterRows: n` makes the mock keep the first `n` rows and then answer 503 (IT-81 "fails part way"). The re-run replaces them, so the result is one row per source record.
- **Load time**: one `loadTime` per load, taken from the clock when the gateway starts the load (DS-15).

## R-08 Recording the reconciliation and the failures (DEC-F042-07)

- **Decision**: the hub keeps no table for loads. The result is:
  1. returned to the caller;
  2. written as one JSON line named `warehouse.load.reconciliation` to the backend's structured log (standard output) by the load gateway, with `loadId`, `loadTime`, `requestIdentifier`, acting user id, sent and reported counts and checksums, and `outcome` (data-model §9.1). F-002's `createPayloadFreeDiagnostic` has no field for these (**Observed**), so it is not used. In this build the line lasts only as long as the process output; seven years when hosted (DEC-F042-24, F-011).

  On `reconciliation_failed`, on a failed status read, on a reporting `bad_data`, and when a breaker opens (`ruleId: "BREAKER-OPENED"`, set on the one call whose failure opened it), the gateway also enqueues one F-008 security event of type `flow.failed`. Its `detail` is `flowId=warehouse-load|report-push|reference-read;step=<step>;refusal=<category>;requestId=<id>`. This is where UST support sees connector failures, and it follows the precedent of `documents-gateway.ts` `reportIncompleteMove`.
- **Rationale**: DS-14 says the result "is logged", and FR-004 keeps nothing else. DS-04 (a new store needs an ADR) is not triggered. NFR-AVL-11 and FR-011.
- **Alternative**: a Dataverse table of loads. Rejected: a schema change with no requirement to read it back.

## R-09 Report audience: a versioned setting (DEC-F042-13)

- **Decision**: a new setting `services/bff/src/config/report-audiences.json` (schema `contracts/report-audiences.schema.json`, version 1.0.0). It holds one entry:
  - `reportId: "RPT-EXEC-001"`;
  - `datasetId: "DS-EXEC-001"`;
  - `tables: ["commitment","risk"]`;
  - `audience: {scopes: ["network"], highestSensitivity: "general"}`.

  A row is sent only if its scope is in the audience, `canSee(audienceAccess, …) && canSee(requester, …)`, the requester may export it, and no row rule leaves it out (R-22). `audienceAccess` is a `UserAccess` built from the audience: its scopes, and clearance equal to `highestSensitivity` in each scope.
- **Rationale**: Q2 and FS-RPT-04, with one access rule (P7) and no second rule (P3). Audiences are client values, so they are a setting (P16).
- **Report rows**: the executive report covers commitments and risks. The pack's commitments are Network only and its risks are in both scopes (R-02), so the seed holds "rows from both scopes" (SYN 8.3). The Retail-facing ones are never sent (R-22). **Proposal**.

## R-10 The push replaces the dataset (DEC-F042-17)

- **Decision**: `POST /reporting/datasets/{id}/rows` with `{pushId, rows}` replaces the dataset's rows. Rows are keyed by `rowId` (= source record id). A repeated push, or the duplicate mode, leaves one row per report row (US6-5).
- **Always a full snapshot** (**Decided (PF1)**): the push takes no change point. A person who may see the whole audience but finds no row sends an empty snapshot, which empties the dataset. A person who may not see the audience is refused (`not_allowed` / `AUDIENCE-ACCESS`), logged, and no call is made (US3-7).
- **A narrower export right never replaces the report** (**Decided (PF3)**, N2): if the export right removes any record inside the audience, the push is refused (`not_allowed` / `EXPORT-PARTIAL`), logged, and no call is made; the dataset keeps its last full load. **Alternative**: accept a partial report and say so in it. Rejected: the report's other rows would be deleted with no sign that the report is partial.
- **Alternative**: append, or upsert with explicit removals. Rejected: more state for the same result.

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
  - a routing rule R17 sending it to SYS-025 only;
  - `connectorSystems` to gain `"CON-25": "SYS-025"` (**Observed** missing).

  These are additive changes to F-003's generator and routing (CR-F042-01).

## R-12 Seed routing changes (CR-F042-01)

- **Observed**: today R7 sends General commitments to `SYS-017`, `SYS-016` and `SYS-026`, and nothing sends interactions or risks to SYS-016. So `sys-026` is a copy of `sys-016`, and neither meets SYN 8.3.
- **Observed**: ids R1 to R16 are taken (`seed-routing.json`). R10 sends organisations, people, risks and more to `SYS-006`, R11 audit events to `SYS-010`, and R12 to R16 go to `SYS-013`, `SYS-023`, `SYS-020`, `SYS-005` and `SYS-022`. **All stay as they are; the new rules start at R17.**
- **Decision**:
  - R7 keeps `SYS-017` and drops `SYS-016` and `SYS-026`.
  - New R17: `reference-row` → SYS-025.
  - New R18: kinds `interaction`, `commitment` and `risk`; scopes `network` and `retail-facing`; any level → SYS-016.
  - New R19: kinds `commitment` and `risk`; the same scopes; levels `general` and `sensitive` → SYS-026.
  - **Rule shape**: `itemRules[]` gains an optional `scopes: string[]`, and `sensitivity` may be one value or a list (`derive-seeds.ts` `SeedRouting`, `routeItem`). Part of CR-F042-01.
  - Filter plants (R6) and fault fixtures (R9) are unchanged.

  The `seed-routing.test.ts` rule "keeps restricted content out of SYS-016 … except listed filter plants" (**Observed** line 89) gains "and the restricted records R18 tags `mustExclude`". The test is changed, not weakened: it still fails on any restricted item without the tag.
- **Who approves**: the change is to F-003's shared configuration, so it goes through CR-F042-01 to the tech lead (P3).

## R-13 Answer-key entries (FR-029)

- **Per item**: each item in `sys-016`, `sys-025` and `sys-026` gets an `AnswerKeyRecord` whose `seededBackends` lists every SYS it is in (for example `["SYS-006","SYS-016"]`). Its `expectedConnectorResults` holds `{test, requester, expected}` entries using the test ids of `test-strategy.md`, for example `CT-WH-LOAD-EXEC-SENSITIVE`. Fault fixtures, which have no entries today (**Observed**), get `{test: "CT-<SYS>-FAULT-DUPLICATE", expected: "counted once"}` and `{test: "CT-<SYS>-FAULT-MALFORMED", expected: "bad_data; nothing passed on"}`.
- **Per test**: a new file `data/synthetic/answer-key/export-expectations.json` holds `{test, requester, sourceRecordIds[], rowCount, contentChecksum}` for each load and push test (R-07). Reference read tests use `{test, requester, rowIds[]}`. The generator computes it with `userMaySee` (`data/synthetic/seed-access.ts`), the role-rights export table and the row rules (R-22), over SYS-006 for loads and pushes and SYS-025 for reference reads, with the test-only approved list `["general"]` (A-04). `sourceRecordId` is the record store id, in the seeds and in the answer key.
- **Never loaded**: the answer key is not loaded into the hub or any mock (SYN-KEY-04). A layering test checks that no file under `services/`, `connectors/` or `mocks/` reads `data/synthetic/answer-key/`.

## R-14 Seeded people for the tests (DEC-F042-19)

**Observed** in `seeded-hub-users.json`, pack 2.10.0. Every id starts `0e5a1000-0000-5000-8000-`. T001 re-reads these after the pack bump and stops if one has moved.

| Role in tests | Persona key, id suffix | Roles | Clearance |
|---|---|---|---|
| Executive (A-07) | `executive` `e2c2c2ccf3c3` | executive | network sensitive, retail-facing sensitive |
| Restricted-cleared executive (G2 note item 1) | `executive` `1c38d549135e` | executive | network restricted, retail-facing restricted |
| Person with less access (US1-10), holds the column profile | `engager` `716cdfc6d2b0` | engager, relationship_owner | network general |
| Retail-facing only (US3-7, US2-9, US2-12) | `engager` `c47f46ebfaf4` | engager | retail-facing general |
| Network user (US2-9) | `engager` `879eb0247763` | engager, relationship_owner | network general |
| "Own" export right only (T-EXP-02) | `engager` `e0c390ef7dae` | engager | network general |

**Observed**: no seeded person whose only role is `engager` is responsible for a Network interaction, commitment or risk. So the generator seeds one Network General commitment owned by `own-G` (data-model §8; constitution 1.6.0 P10, tasks feedback 1), with entries in `export-expectations.json`, and T-EXP-02 and T-RP-09 take their single row and their refusal from it. No test creates a record at run time and none is exempt from T-KEY-02. (Earlier text exempted these two tests because the generator could not know a run-time record's id; seeding the record removes that reason.)

## R-15 Backend-for-frontend reference routes (DEC-F042-14, ADR-F042-03, CR-F042-02)

- **Routes**:
  - `GET /api/v1/reference-data/{table}?after=<cursor>`
  - `POST /api/v1/reference-data/queries/{name}` (body: the parameters)

  The `/api/v1/` prefix follows API-10 and the existing backend routes (**Observed** in F-019's `assistant-bff.openapi.yaml`).

  Both are added in `services/bff/src/server.ts` following the five steps the survey found (path constant, `ApiRoute` member, `apiRouteOf`, `QUERY_ROUTES` or `BODY_ROUTES`, `handleApi` dispatch). The handler is in `api/reference-data.ts`.
- **Answer**: `{status: "available", rows, nextCursor}`, `{status: "not_available", reason}` or `{status: "incomplete", reason}` (no rows). A missing or invalid token gets the existing 401, a caller with no hub role 403, and the rate limit the existing 429. A page with ring-fenced rows writes one access log entry before the reply; if it cannot, 503 `log_unavailable`.
- **Limits**: the gateway passes CON-25 `{maxAttempts: 1, timeoutMilliseconds: 1000}` (the port's `CallLimits`), so the request is aborted at the limit and nothing retries after the answer has gone (P-05). The other callers use FR-014's limits.
- **Rationale**: US2-7 ("not signed in") and US2-4 (1.5 seconds at the backend) both need a backend entry point. NFR-INT-06 and IA-01 row "warehouse, database or reporting tool" give BFF + connector. The routes are a public interface, so they need an ADR and a G3 change request (AGENTS.md).

## R-16 Limits (DEC-F042-08)

| Item | Value | Source |
|---|---|---|
| Attempt time limit | 8,000 ms (below the mock's 10,000 ms slow mode) | FR-014; same as F-007 and F-017 |
| Retries | 2, only for timeout, unavailable or throttled (IA-09) | F-002 `retryConnectorCall` |
| Back-off | 500 ms, doubling, with jitter; honour `Retry-After` | IA-09 |
| Call budget | 30,000 ms | F-007 DEC-F007-08 |
| Breaker | opens after 5 failed operation calls in a row (counted after retries), for 30,000 ms | IA-10 |
| Connector limit, started system and every test but T-RATE-01 | 1,000 a second in simulated mode (500 a second per user), as CON-08 and other connectors (**Observed**) | FR-021, P-03; F-002 `createPerUserRateLimiter` |
| Connector limit, T-RATE-01 | 4 a minute (2 a user) | FR-021 |
| Backend limit, started system | 120 a minute per client address (existing `backend.rateLimit`, **Observed** in `simulated-local.json`) | F-013 |
| Outside simulated mode | A limit must be given, or the connector is not built | P-03 |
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

US2-4 and SC-005 are checked in this feature by a quick test: 20 reference requests sent **together** with the database mock in slow mode. Together, all 20 pass the breaker before any has failed, so each one measures the 1,000 ms limit (the mock's request log shows 20). The 95th-percentile answer is at or below 1,500 ms and all are `not_available`. A 21st request is then refused by the open breaker with no call. The run takes a few seconds. Sent one after another, the breaker would answer requests 6 to 20 and the test would measure almost nothing. Load, soak and capacity runs belong to the end-to-end pass before F-036 (owner decision of 2026-12-07; WVR-PERF-01 record pending).

## R-21 Pack version and seed reviews (DEC-F042-01)

- **Observed** (tasks gate): `data/synthetic/config/pack.json` holds `2.31.0`, so F-042 takes `2.32.0`, re-read at T001 and T035. (The planning survey saw 2.10.0; the base has moved. The counts and hashes below are illustrations from that survey; the count tests compute the real ones.) All 25 seed files are re-derived.
- **Observed**: changing `packVersion` changes the directory seeds `sys-001.json` and `sys-001-changes.json`. `mocks/shared/seed-review-check.ts` refuses them until a person writes two version-only review records under `governance/approvals/` (precedents: F-014 GEN-012, F-019 GEN-014, F-028 GEN-016 and GEN-009-R6).
- **Observed**: the three F-042 seeds carry no `generationId`, so they need no such record. They are built by script.
- **Plan**: the pack bump is an early task, so that the stop for the two records comes before the mock and connector work. It is not left until the end. **Decided (PF1)**: take the next free pack version at merge time; the product owner writes the seed review records then. So if another feature takes 2.32.0 first, the branch re-derives at the next minor before merge.

## R-22 Which records are never sent (CON-24 and CON-26; DEC-F042-25)

- **Decision** (**Decided (PF1)**), in data-model §3.3, applied by the connector, copied by the mocks (WM-03):
  - a `restricted` record;
  - a record in a ring-fenced scope (`access.ringFencedScopes`, today `retail-facing`): the data classification standard makes it `restricted`, "not sent to a connector target", and outranks the spec's Q4 and FR-026, which are changed (`checklists/spec-changes.md` rows 6 to 12);
  - a record holding any opinion value, the whole row (US1-3 "none of them is received").
- **Fail closed**: if the store hides a table's opinion columns from the requester, the hub cannot tell, so no row of that table is sent (`opinion_unreadable`).
- **Effect** (**Observed**, pack 2.10.0): executives do not hold the column profile, so an executive's load carries no interaction; 154 of 201 interaction rows in `sys-006` hold a sentiment, so most interactions are never loaded.
- **No plant-specific logic**: the plants are left out by these rules like any other record.
- **Alternative**: drop only the opinion field and send the row. Rejected by the product owner.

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
