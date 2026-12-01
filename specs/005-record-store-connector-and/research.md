# Research: Record Store Connector and Data Model (F-005)

**Status**: Ready for review (G3). Each item: **Decision** (what the plan chooses, or **Proposal** where a person must confirm), **Rationale**, **Alternatives considered**. Open choices are named decisions `DEC-F005-nn` in `plan.md`, each with an owner and a gate; none is treated as settled.

**Observed** facts were checked in this checkout on 2026-12-01.

## R-01 Stack and versions

- **Decision**: Reuse the repository's pinned stack: Node.js 24.18.0, npm 11.16.0, TypeScript 5.9.3 (strict), tsx 4.20.6, Vitest 4.0.15, ESLint 9.39.1, Prettier 3.7.4, dependency-cruiser 18.9.0 (`package.json`, **Observed**). HTTP to the record store and the mock uses `node:https` (no HTTP client package).
- **Decision** (DEC-F005-07, ADR-003; approved 2026-12-01): add three packages, each pinned exactly at install: `yaml` 2.8.0 (licence ISC; reads the OpenAPI file, so the mock and the connector read the same contract, FR-007), `ajv` 8.17.1 (MIT) and `ajv-formats` 3.0.1 (MIT) (validate replies against the contract, so malformed content is reported as `bad_data` and never passed on, Story 5 scenario 4, and so contract tests refuse undeclared properties). The lock file is reviewed at G5.
- **Alternatives**: a hand-written validator for the JSON Schema subset the contract uses (no dependency; about 150 lines the pair must own and keep correct); writing the contract as JSON to avoid a YAML parser (harder to review). Rejected in the recommendation because the validator is easy to get subtly wrong and it guards the "no malformed content passed on" rule.

## R-02 What the records mock copies (ADR-002)

- **Decision**: The records mock copies the Dataverse Web API for the operations CON-08 uses: entity-set addresses under `/api/data/v9.2/`, logical column names, `$select`/`$filter`/`$orderby`, `Prefer: odata.maxpagesize` with `@odata.nextLink`, `If-Match`/`If-None-Match` with `@odata.etag`, `Prefer: odata.track-changes` with `@odata.deltaLink`, the `{ "error": { "code", "message" } }` error body, 429 with `Retry-After`, and the `audits` entity set. Keyword search copies Dataverse search `POST /api/search/v2.0/query`. Contract: `contracts/record-store-webapi.openapi.yaml`.
- **Rationale**: SIM-M365-01 and CF-19 require the same addresses, field names, paging and errors so the connector needs no change between simulated and sandbox mode.
- **[Confirm]** against the vendor's documentation by a person before the first sandbox run, not before G4 (MS-01; DEC-F005-15, tasks gate feedback #1, 2026-12-01; each fact stays marked until then, connector-specification §11a; the mock is built to the shapes stated there): Web API version; search request and response shape; audit `action` codes; the request-identifier header the service records; whether a read by id of a record the user may not see returns 404. The Microsoft Learn source was not reachable from this session. Where the sandbox differs, the mock is fixed (CF-22).
- **Alternatives**: a hub-shaped REST mock (breaks SIM-M365-01); Dev Proxy (it simulates Graph, not Dataverse rules and state).

## R-03 Where the record rules live on the real record store (ADR-001)

- **Decision** (DEC-F005-02 option A, architect and product owner, 2026-12-01): the rules of data-model.md §5 are enforced by the record store, as SIM §5.16 assumes, and the records mock applies a copy. Platform features cover RS-06 (required columns, choices), RS-08 (undeclared columns), RS-09 (owning team per scope and sensitivity, MS-17), RS-10 (column security profile), RS-11 (optimistic concurrency) and RS-12 (state). Cross-record rules (RS-01 to RS-05, RS-07, and RS-13, a later change of scope or sensitivity) need server-side logic in the store: a Dataverse plug-in. The real solution (tables, columns, choices, security roles, column security, owning teams, plug-in) is source under `solutions/` (standards README layout) and needs Power Platform CLI and a plug-in language on the technology radar. **Recommendation**: a new backlog feature carries that solution before the first sandbox run; F-005 delivers the canonical model, connector, mock, seed and answer key, which is everything simulated mode needs.
- **Rationale**: an agent cannot sign in to a tenant to prove a solution (MS-03), and neither tool is on the radar (P15). Putting the cross-record rules in the backend-for-frontend instead would let any other writer (a flow, an import) skip them, and the mock would then copy a rule the real store does not have.
- **Alternatives**: (B) F-005 also writes the solution source without plug-ins (needs the CLI on the radar; cannot be verified here); (C) enforce RS-01 to RS-05 and RS-07 in a BFF records module and make the BFF the only writer (one language, testable here; weaker guarantee).

## R-04 Mock framework extensions (shared, not forked)

**Observed** gaps in F-002's `mocks/shared/`, each closed by extending the shared module so later mocks reuse it (plan.md, Cross-feature dependencies):

| Gap | Extension |
|---|---|
| Personas are two hard-coded entries with no scope or clearance (`persona.ts`); CHK037 A says personas come from the pack | Load seeded hub users (scopes, clearance, column-profile flag) from the pack; keep the two existing personas for F-002 tests |
| One credential per run; access plants need two users on the same run state | `issueCredential(runId, personaId)` and `findRunByCredential(credential)` on `MockRunManager` |
| Reset changes only the fault mode; there is no mutable state (`run-manager.ts`) | Optional per-run state created from the seed by a factory the backend mock registers; reset calls it again |
| `seed-loader.ts` does not compare `packVersion` with the current pack (SYN-SEED-04) | Refuse a seed whose `packVersion` differs from `data/synthetic/generated/pack.json` |
| No runtime date re-basing (`seed-rebasing.ts` only builds rule metadata) | `rebaseSeedDate(offsetDays, simulationNow)` in `mocks/shared/` |
| The request log records a random id, not the caller's | Backend mocks pass the caller's `x-ms-client-request-id` to `recordRequest` |
| `CircuitBreaker` opens on the first failure | Optional failure threshold, default 1 (F-002 behaviour unchanged) |
| `retryConnectorCall` uses one overall budget; a `Retry-After` longer than the remainder ends as `timeout`, not `throttled` | Optional per-attempt time limit; when `Retry-After` exceeds the remaining budget, return `throttled` with the retry time at once |
| `ConnectorError` has no field name | Optional `fieldName` and `ruleId` |

## R-05 Seed derivation per target and the new pack version (ADR-004)

- **Decision**: The generator gains hub-record kinds (`organisation`, `person`, `link`, `position`, `position-version`, `assessment`, plus the existing `interaction`, `commitment`, `issue`, `risk`) and the reference rows the rules need (roles, settings of FS §5.4, one stakeholder group). Seeds are derived per target: SYS-006 receives the hub-record kinds and its 2 fault fixtures; every other target keeps exactly the F-003 item set it has today, re-derived under the new pack version. The reconcilers (`derive-seeds.ts`, `reconcile-seeds.ts`) compare against the target's selection instead of "every pack item". **Proposal**: pack version `1.1.0`.
- **Rationale**: SYN §8.4 seeds each mock from its own content types; without a selection the mail mock would hold Dataverse rows. SYN-SEED-04 forces every seed to be re-derived in the same change (FR-037, SC-011).
- **Alternatives**: a second records-only pack (two packs break SIM-DAT-10, one pack for mocks and sandbox); leaving other seeds on 1.0.0 (they would be refused).

## R-06 Saving a change exactly once (FR-005, FR-043)

- **Decision**: `createRecord` generates the record id (UUID v4) once per call and sends `PATCH /{set}({id})` with `If-None-Match: *`. A retry after a lost reply gets 412; the connector reads the id back and returns success if it is there, because a fresh id can only exist if this call made it. `updateRecord` and `archiveRecord` send `If-Match` with the version read; on 412 during a retry the connector reads the record and returns success only if it already holds exactly the values sent, otherwise `conflict`. No outbox, queue or copy (D12).
- **Rationale**: documented Dataverse optimistic concurrency and "prevent update in upsert" give exactly-once without a hub store.
- **Alternatives**: `POST` with a server id (a retry could create a second record); an idempotency table in Dataverse (adds a table no source asks for).
- **Decision** (DEC-F005-10, option A, product owner, 2026-12-01): in slow mode a real store may still commit a write after the connector has returned `timeout`. The connector never says "saved", and a repeat of the same call completes exactly once. SC-004 now reads "never reported saved unless saved, and never saved twice" (spec changed), and T-FLT-02 tests that. A write whose attempt times out is not retried inside the call, because its outcome is unknown (CHK017). The unit of "the same change" is one call and its own retries; two calls are two changes, which F-013 prevents by disabling a second submit (CHK015).

## R-07 Time limits, retries and circuit breaker for CON-08 (connector specification §6)

**Proposal** (architect confirms in the connector specification at G3): per-attempt time limit 8,000 ms (shorter than the 10-second slow mode, FR-006; this is the limit FR-006 means, CHK017 option A, and a write whose attempt times out is not retried inside the call); at most 2 retries; back-off 500 ms doubling, with jitter (IA-09; jitter is added in the shared retry); overall budget 30,000 ms for a call a user waits on; a `Retry-After` longer than the remaining budget ends the call as `throttled` with the retry time; circuit opens after 5 consecutive `unavailable` or `timeout` outcomes and stays open 30,000 ms. No source gives these values; they are proposals.

## R-08 Rate limit and headroom (NFR-003, Q6)

- **Decided** (DEC-F005-05, product owner, tasks gate feedback #1): the catalogue has no limit, so Story 6 scenario 10 and P-RATE-01 move to F-036. F-002's `validateTargetLimits` refuses a connector with no rate limit, so F-005 takes the limit from a setting: a simulation-only value in simulated mode, and a refusal to start in sandbox mode until F-036 supplies one (**PROPOSAL**, T086). Earlier **Recommendation**, now F-036's: record in the SYS-006 catalogue entry the Dataverse service-protection limit per user for the licence in use, from Microsoft Learn [Confirm], and a peak load in requests per user per minute and concurrent users; CON-08 enforces 50% of the per-user limit per user token. The simulated peak run is early warning; evidence comes from a sandbox run or F-036.
- **Note**: F-002's `TargetRateLimiter` counts for one connector instance; the record store's limit is per user. CON-08 keeps one limiter per user token, which is state "between calls" of the kind CF-04 allows (like tokens).

## R-09 Keyword search (FR-002, NFR-001)

- **Decision** (CHK018 option A, product owner, 2026-12-01): Dataverse search across the seven tables in one call, returning id, table and one display column; the caller reads the record for detail (so search adds no new way to see a field). It searches the name, title and subject columns and free text classified `general` or `sensitive`, never an `opinion` column, `restricted` free text or an archived record; results are ranked by the store and capped at 100 per call with a cursor. The mock matches only columns the user may read.
- **Alternatives**: `contains()` on each of seven tables (seven calls; a table scan at year-3 volume). Dataverse search must be switched on in the environment; this is in the connector specification's prerequisites.

## R-10 Changes since a point (FR-002) and change notifications (SIM-M365-03)

- **Decision**: change tracking (`Prefer: odata.track-changes`, `$deltatoken`). The Dataverse Web API does not push change notifications in the way Graph does, so the mock sends none; SIM-M365-03 applies only where the copied interface sends them (spec coverage row). Listed in the mock's "left out" list so nobody assumes otherwise.

## R-11 Recommended classes for the nine unclassified fields (OI-02, for the compliance owner)

**Decision** (DEC-F005-03, compliance owner under DC-02, plan gate feedback #1, 2026-12-01): the classes below are adopted as recommended. The nine fields are in the contract, mapping and seed.

| Field | Recommended class | Why |
|---|---|---|
| Interaction summary, decisions, outcomes | `sensitive` | Narrative about government business, like issue state of play (DC) |
| Issue description | `sensitive` | As above |
| Commitment description, closure note | `sensitive` | As above |
| Risk actions | `sensitive` | Same class as risk description (DC) |
| Capture Item proposed summary and fields | `restricted` | Unconfirmed staging that may carry content nobody has checked |
| Briefing Pack body | `sensitive` | Generated from records up to sensitive; a pack drawing on restricted records takes the pack's own sensitivity |
| AI Suggestion suggested value | Class of the target field | The spec's own proposal |
| Knowledge Session transcript link | `general` | A pointer, not the transcript |
| Migration Row row data | `restricted` | Unchecked import that may carry prohibited content until screened |

Effect on canaries: the N2 minimum needs a canary in commitments and issues; their free-text fields (`description` for both) are now `sensitive`, so both canaries are placed and the canary test has no open case. "The class of the target field" for AI Suggestion is looked up per (table, column) in the canonical model, so it is fixed for each target field (CHK003 option A); when that class is `opinion` the value is secured (RS-10).

## R-12 TLS on the records mock (NFR-002, Story 6 scenario 9)

- **Decision** (DEC-F005-11, tech lead, 2026-12-01; accepted for the local mock only, no certificate or key committed): the records mock serves HTTPS on loopback with `minVersion: "TLSv1.2"`. At start it creates a throw-away self-signed certificate with the `openssl` command (present on macOS, Linux runners and Git for Windows) in a temporary folder, deleted on exit; no key is committed. The connector refuses any `http://` address in every mode and passes the mock's certificate as its trusted authority only in simulated mode. If `openssl` is missing, the mock suite does not report ready.
- **Alternatives**: a committed test key (trips secret scanning and GTE-SEC-04); a certificate package (new dependency).

## R-13 Canonical model location and types (canonical-model-and-mapping.md)

- **Decision**: JSON Schema per entity in `packages/canonical-model/` with `x-data-class`, `x-master` (`hub`, SYS-006, per `system-of-record-matrix.yaml`) and `x-requirement`, plus `x-scope-rule` (data-model.md §2). This is the new shared module later features extend.
- **Decision** (DEC-F005-08, architect, 2026-12-01): the standard says TypeScript types are generated, not hand-written; no generator is on the radar. Hand-written types beside each schema, with a unit test (T-CM-01) that fails when a type's field list and its schema's properties differ.

## R-14 Layering rule blocks connectors from using the shared framework

**Observed**: `.dependency-cruiser.cjs` rule `connectors-are-independent` forbids `connectors/<x>/` importing any other path under `connectors/`, which includes `connectors/shared/`. CON-08 is the first real connector and must import the F-002 framework. The file is human-owned. **Decision** (DEC-F005-09, tech lead, 2026-12-01): approved. **Observed** on the base branch `chore/sdd-factory-setup`: commit `d08acd0` ("Import rule: a connector may import connectors/shared") already changes the rule's `pathNot` to `^connectors/($1|shared)/`. This checkout still has the old rule, so the feature branch takes the base branch before implement (the same step as DEC-F005-14). Until then the rule would fail on CON-08 once dependency-cruiser runs in CI (it is not run by `npm run lint` today, **Observed** in `scripts/run-quality-checks.ts`).

## R-15 Request identifier header (FR-012)

- **Decision**: one UUID v4 from the web app travels through the backend-for-frontend and the connector and is sent as `x-ms-client-request-id`; the mock records it in its request log. [Confirm] the header Dataverse records (DEC-F005-15). With no screen in F-005, the web-app hop is driven by the test at the backend-for-frontend boundary; F-013 adds the HTTP route.

## R-16 Prohibited-data columns on the standard Contact table (FR-023)

**Observed** in the baseline: FS §5.2 uses the standard Contact table. That platform table has columns such as a government identifier, birth date, mobile phone and home address, which cannot be removed. The hub's contract does not declare them (so the connector and mock refuse them, RS-08) and the mapping never names them. **Decision** (DEC-F005-04, compliance owner, 2026-12-01; accepted as recommended): the standard Contact table's prohibited-data columns are not mapped and cannot be read or written through the connector. Securing them in the real store (a column security profile no hub role holds, removed from every form and view, with a sandbox test that proves a write to them is refused for every hub role) belongs to the new Dataverse solution feature (DEC-F005-02), not to F-005.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/semantics/canonical-model-and-mapping.md` | 2.4.0 | `bfdf17b74b49` |
| `.dependency-cruiser.cjs` | Unversioned | `665149f08819` |
| `package.json` | Unversioned | `ba49df9f2c24` |
| `specs/002-connector-framework-and-mock/plan.md` | F-002 | `03b84aa6cf4f` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 | `6b43422e2c4f` |
