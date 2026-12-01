# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. It creates no product business record, external integration, cloud resource or shared mock host.

**Proposal (F-005, plan-gate review):** F-005 adds the hub's first real integration: the canonical record model (`packages/canonical-model/`), the record store connector CON-08 to Dataverse (SYS-006) acting as the signed-in user, the records mock that copies the Dataverse Web API, a backend-for-frontend records gateway, and the records seed. It creates no cloud resource and provisions no Dataverse environment; where the real Dataverse solution is built is decision DEC-F005-02 in `specs/005-record-store-connector-and/plan.md`.

## 2. Repository layout

**Proposal:** The repository uses the following work areas:

```text
apps/web/
services/bff/
services/background/
connectors/
mocks/
contracts/
infra/
data/
tests/
```

This layout separates future browser, backend, connector, mock, contract, infrastructure and test concerns. Source: F-001 plan, approved baseline `SIM` section 10.1 and repository standards layout.

## 3. Processing locations

| Container or area | Processing location | Status |
|---|---|---|
| `apps/web` | Developer workstation | Placeholder |
| `services/bff` | Developer workstation | Placeholder |
| `services/background` | Developer workstation | Placeholder |
| `connectors` | N/A | Placeholder, not running |
| `connectors/shared` | Developer workstation or CI runner | F-002 framework; no vendor SDK or mock import |
| `mocks/shared` | Developer workstation or CI runner | F-002 test-only processes and isolated in-memory runs |
| `mock-control` | Loopback on developer workstation or CI runner | Local test trust boundary; synthetic metadata only |
| `connectors/record-store` (CON-08) | In the backend-for-frontend process: workstation or CI now; UST Azure Australian region when hosted (F-011) | F-005; calls SYS-006 (Australia geography) or the records mock |
| `services/bff/src/records` | As `services/bff` | F-005 records gateway; no HTTP route yet (F-013) |
| `packages/canonical-model` | Repository and the processes that import it | F-005 shared record model |
| `mocks/record-store` | Loopback HTTPS on workstation or CI runner | F-005 test-only records mock; synthetic data; never deployed |
| SYS-006 Dataverse | Australia geography | Sandbox only, run by a person; never live in this build |
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `tests` | Developer workstation or CI runner | Test code |

**Proposal:** No component is deployed and no Azure region is used.

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. F-005 adds the first: SYS-006 through CON-08 (see "F-005 record store boundary"). No connector is live.

**F-002 containers**

```text
+------------------------+       loopback       +---------------------------+
| Connector framework    | --------------------> | Mock suite                |
| connectors/shared      | <-------------------- | mocks/shared              |
+------------------------+                      +-------------+-------------+
                                                           |
                                                           | isolated
                                                           v
                                                +----------------------+
                                                | Run state and logs   |
                                                | in memory only       |
                                                +----------------------+
                                                           ^
                                                           |
+------------------------+       loopback       +-------------+-------------+
| Mock-control caller    | --------------------> | Mock-control API         |
| test runner / developer| <-------------------- | OpenAPI 3.1 contract     |
+------------------------+                      +---------------------------+
```

**Mock-control trust boundary**

The mock-control API is a test-only loopback boundary. It accepts only run-bound mock persona credentials, applies run ownership and persona scope, validates every input, and returns payload-free status. No browser code, product build, real credential or outbound network route crosses this boundary.

**Data flows**

1. A connector call carries operation, caller reference, request identifier and allowed data classes to `connectors/shared`.
2. In simulated mode, the caller reaches `mocks/shared` on loopback through the approved mock-control contract.
3. The mock loads a synthetic seed, creates isolated run state and returns payload-free outcome metadata or synthetic mock data.
4. The mock-control API changes only the selected run: reset, fault, status or end.
5. The mock request log receives field names, classifications and outcomes only. Payload values and credentials are excluded.
6. Reverting F-002 removes these containers and flows; no business record or infrastructure state is migrated.

**Text sequence: normal mock run**

```text
Test runner -> Mock-control API: create run (personaId, seedName)
Mock-control API -> Run manager: authenticate persona and create isolated run
Run manager -> Seed loader: load synthetic seed
Seed loader --> Run manager: approved synthetic seed
Run manager --> Mock-control API: created status
Mock-control API --> Test runner: 201, runId, ready=true

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: synthetic operation
Selected mock -> Run state: apply scope and data class
Selected mock --> Connector framework: synthetic result
Connector framework --> Test runner: shared outcome
```

**Text sequence: fault run and failure path**

```text
Test runner -> Mock-control API: PUT fault mode bad_data
Mock-control API -> Run manager: validate ownership and persona
Run manager -> Selected mock: activate bad_data only for selected run
Selected mock --> Run manager: fault-active
Run manager --> Mock-control API: 204

Test runner -> Connector framework: simulated call
Connector framework -> Selected mock: operation
Selected mock --> Connector framework: malformed reply
Connector framework -> Connector framework: map to bad_data, do not lose item
Connector framework --> Test runner: shared bad_data failure

Alternative failure path:
Test runner -> Mock-control API: unauthenticated or wrong-run request
Mock-control API --> Test runner: 401 or 403; no state change

Alternative startup failure path:
Root command -> Mock suite: load contracts and health-check processes
Mock suite --> Root command: contract mismatch or timeout
Root command --> Test runner: unsuccessful exit; no ready result
```

**Shared-host boundary**

The shared Australian mock host is out of scope for F-002. F-011 delivers that deployment, carries `SIM-MCK-02`, `SIM-TEN-08` and `NFR-ARC-02`, and owns the Australian-region approval and release evidence. F-002 defines a deployable one-service shape but provisions no host.

## F-003 synthetic pack boundary

**Source:** F-003 revised spec and plan. F-003 adds repository build-time data tooling and generated seed files. It does not add a deployable product container or runtime external call.

```text
+----------------------+       fixed config/facts       +----------------------+
| Synthetic maintainer | -----------------------------> | F-003 pack generator |
+----------------------+                                +----------+-----------+
                                                                   |
                                                                   | validated pack + seeds
                                                                   v
                                                        +----------+-----------+
                                                        | data/synthetic       |
                                                        | JSON seed contracts  |
                                                        +----------+-----------+
                                                                   |
                                                                   | F-002 existing loader
                                                                   v
                                                        +----------+-----------+
                                                        | Isolated mock runs   |
                                                        | loopback/CI only     |
                                                        +----------------------+
```

**F-003 data flows**

1. The generator reads fixed synthetic configuration, world facts and organisation references.
2. It validates safety, source/check dates, pack version and simulated markings.
3. It emits one pack and seed files through the JSON schemas in `specs/003-synthetic-data-pack-and/contracts/`.
4. F-002's existing seed loader loads the seed into isolated mock run state.
5. The answer key remains outside mock business data and hub runtime data.
6. A failed reconciliation or prohibited-data check refuses output; it does not produce a partial ready seed.

**F-003 text sequence: normal generation**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Schema validator: validate pack and seed
Schema validator --> Pack generator: valid
Pack generator -> Safety checker: names, identifiers, facts and markings
Safety checker --> Pack generator: accepted
Pack generator -> Seed reconciler: compare item list and access metadata
Seed reconciler --> Pack generator: reconciled
Pack generator --> Maintainer: pack and seed files
```

**F-003 text sequence: generation failure**

```text
Maintainer -> Pack generator: fixed config and seed
Pack generator -> Safety checker: validate source and prohibited identifiers
Safety checker --> Pack generator: rejected item or missing source
Pack generator --> Maintainer: no partial output
Pack generator --> Reviewer: validation report

Alternative phone failure:
Pack generator -> Fictional-range checker: find recorded ACMA range
Fictional-range checker --> Pack generator: no approved range
Pack generator --> Maintainer: omit phone and mark incomplete
```

## F-005 record store boundary

**Status:** Proposal for plan-gate review, updated for plan gate feedback #1 (2026-12-01). **Source:** `specs/005-record-store-connector-and/` (spec G2-approved and changed by that feedback; plan, data model, contracts and ADR-001 to ADR-004).

**F-005 containers (simulated mode)**

```text
+-------------+  request id   +----------------------+  port call, user token  +----------------------+
| Web app     | ------------> | BFF records gateway  | ----------------------> | CON-08 connector     |
| (no screen  |               | services/bff/src/    |                         | connectors/          |
|  in F-005)  |               | records              |                         | record-store         |
+-------------+               +----------------------+                         +----+-----------+-----+
                                                                                    |           |
                                                         uses F-002 framework       |           | HTTPS >= TLS 1.2
                                                         connectors/shared  <-------+           | delegated / mock token
                                                                                                v
+----------------------+   seed sys-006 (pack 1.1.0)   +-------------------------------+   +-----------------------+
| Pack generator       | ----------------------------> | Records mock (mocks/          |   | SYS-006 Dataverse     |
| data/synthetic       |                               | record-store) on the F-002    |   | sandbox, by a person  |
+----------+-----------+                               | run manager; same contract    |   | (Australia geography) |
           | answer key (tests only)                   +-------------------------------+   +-----------------------+
           v
+----------------------+         contract: record-store-webapi.openapi.yaml read by connector AND mock
| Test suites          |
+----------------------+
```

**Trust boundaries**

1. Gateway ↔ connector: in-process. The user's token crosses it and is never logged.
2. Connector ↔ record store or records mock: network. HTTPS with TLS 1.2 or higher; the user's own delegated token (a run-bound mock token in simulated mode); the data-class filter runs before anything is sent; an `http://` address is refused.
3. F-002 mock-control: unchanged loopback test boundary; the records mock shares its run manager and tokens.
4. Answer key: read by tests only; never by the mock or the hub.

**Data flows**

1. The web app's request id reaches the gateway, which calls CON-08 with the signed-in user's identity and that id.
2. CON-08 maps canonical fields to Dataverse columns (one mapping file), drops any field whose class SYS-006 may not receive, and calls the store with the id as `x-ms-client-request-id`.
3. The store (or mock) applies scope, clearance and column security for that user and the record rules RS-01 to RS-13 (RS-13 refuses any change of a record's scope or sensitivity after creation); it returns only rows the user may see, with secured columns empty.
4. CON-08 validates every reply against the contract, maps it back and returns a shared result. Nothing is cached, queued or copied.
5. At mock start, the run manager loads `sys-006.json`, refuses it if its pack version differs from the current pack, and re-bases its dates.

**Sequence 1: create a record as the signed-in user, with failure paths**

```text
Gateway -> CON-08: createRecord(table, fields) as user U, request id R
CON-08 -> CON-08: refuse if identity is a service; map; filter data classes; new id N
CON-08 -> Store: PATCH /{set}(N), If-None-Match: *, x-ms-client-request-id: R
Store -> Store: check U's privileges and rules RS-01..RS-08
Store --> CON-08: 204
CON-08 --> Gateway: success {id N, version}

Failure: rule broken
Store --> CON-08: 400 "SRIH:RS-03:srih_sensitivity"
CON-08 --> Gateway: bad_data, fieldName = sensitivity; nothing saved

Failure: reply lost, retry
CON-08 -> Store: PATCH /{set}(N), If-None-Match: * (retry)
Store --> CON-08: 412 (N already exists)
CON-08 -> Store: GET /{set}(N)
Store --> CON-08: 200
CON-08 --> Gateway: success (saved once)
```

**Sequence 2: keyword search**

```text
Gateway -> CON-08: searchRecords("keyword") as U
CON-08 -> Store: POST /api/search/v2.0/query (seven tables, top <= 100, skip = cursor)
Store -> Store: match only rows U may see and columns U may read (never opinion columns, restricted free text or archived rows)
Store --> CON-08: 200 { Count (visible rows only), Value: [ {Id, EntityName, display column} ] }
CON-08 --> Gateway: hits, count and nextCursor (no hidden row, no hidden-field match, no count that includes hidden rows)

Failure: keyword over 100 characters
CON-08 --> Gateway: bad_data; nothing sent
```

**Sequence 3: save while throttled**

```text
CON-08 -> Store: PATCH ...
Store --> CON-08: 429, Retry-After: S
CON-08 -> CON-08: wait at least S (with back-off); retry if within the call budget
CON-08 -> Store: PATCH ... (same id or version)
Store --> CON-08: 204
CON-08 --> Gateway: success (saved once)

Failure: retries run out, or S exceeds the remaining budget
CON-08 --> Gateway: throttled, retryAfter S; nothing reported saved; nothing queued
```

**Sequence 4: save while slow**

```text
CON-08 -> Store: PATCH ...
Store -> Store: 10-second delay (slow mode)
CON-08 -> CON-08: attempt time limit (8 s, proposal) reached
CON-08 --> Gateway: timeout; never reported saved; nothing kept; the write is not retried inside the call (its outcome is unknown)
Note: a real store may still commit late; a repeat of the same call then completes once (DEC-F005-10, decided: never reported saved unless saved, never saved twice)
```

**Sequence 5: save while the store is down**

```text
CON-08 -> Store: PATCH ...
Store --> CON-08: 503 (repeated)
CON-08 -> CON-08: after 5 consecutive failures, open the circuit for 30 s (proposal)
CON-08 --> Gateway: unavailable; row not in the store; nothing queued or copied
Gateway -> CON-08: next call while open
CON-08 --> Gateway: unavailable at once; no request sent
```

**Sequence 6: read a record the user may not see, and a hidden field**

```text
Gateway -> CON-08: readRecord(table, id) as U
CON-08 -> Store: GET /{set}(id)?$select=...
Store --> CON-08: 404 (same reply as a missing record)
CON-08 --> Gateway: not_found; no field of the record

Visible record, U without the opinion column profile
Store --> CON-08: 200 with srih_notes = null
CON-08 --> Gateway: record with notes empty

Change history of a record U may not see (or that does not exist)
Gateway -> CON-08: readChangeHistory(table, id) as U
CON-08 -> Store: GET /audits?$filter=_objectid_value eq id
Store --> CON-08: 404 (the same body as for a missing record; never an empty list)
CON-08 --> Gateway: not_found; no entry

Failure: conflict on change
Gateway -> CON-08: updateRecord(table, id, oldVersion, changes)
Store --> CON-08: 412 (version out of date)
CON-08 -> Store: GET /{set}(id) (does it already hold these values?)
CON-08 --> Gateway: conflict; the earlier change stays
```

**Sequence 7: records mock start**

```text
Root command -> Mock suite: start mock-control and records mock (one process, one run manager)
Records mock -> Seed loader: load sys-006.json
Seed loader -> Seed loader: compare packVersion with data/synthetic/generated/pack.json
Seed loader --> Records mock: seed accepted
Records mock -> Records mock: make throw-away TLS certificate; listen on 127.0.0.1:3443 (TLS >= 1.2)
Mock suite --> Root command: ready (within 5 minutes)

Failure: seed from another pack version, missing openssl, or contract mismatch
Mock suite --> Root command: unsuccessful exit; no ready result
```

**Sequence 8: change a record's scope or sensitivity after creation (refused)**

```text
Gateway -> CON-08: updateRecord(table, id, version, { sensitivity: "restricted" }) as U
CON-08 -> CON-08: scope or sensitivity in the changes
CON-08 --> Gateway: bad_data, fieldName = sensitivity, ruleId RS-13; no request sent; nothing saved

Failure path: a writer other than CON-08 (a flow, an import, a direct call) tries the same change
Writer -> Store: PATCH /{set}(id), If-Match: version, { srih_sensitivity: ... }
Store --> Writer: 400 "SRIH:RS-13:srih_sensitivity"; values, children and links unchanged
Note: who may change a scope or level, and the cascade to children and links, is designed in F-006
```

**Decisions that change this view, with their state**: DEC-F005-01 (scope of reference rows) decided; DEC-F005-02 decided (a new backlog feature builds the real solution and rules before the first sandbox run); DEC-F005-06 decided (RS-13); DEC-F005-05 (rate limit) open, before G4; DEC-F005-15 (vendor details to confirm) decided, a person confirms before G4. Full list: `specs/005-record-store-connector-and/plan.md`.

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process.

F-005: reverting its merge removes the connector, mock, canonical model and gateway and restores pack 1.0.0 and its 24 seeds. No tenant, store or cloud resource is touched.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Working draft | `d529b20de018` |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feedback-applied draft | `5a29775fda58` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 revised draft | `694a649f2e71` |
| `specs/003-synthetic-data-pack-and/plan.md` | F-003 G3 draft | `33bc95aae696` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/README.md` | 2.7.0 | `c5791a4bd9b4` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 (this checkout) | `54fc883f1800` |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.
