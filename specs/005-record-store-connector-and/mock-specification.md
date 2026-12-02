# Mock service specification — records mock (D15)

**Status**: Ready for review (G3). After approval, `mocks/record-store/SPEC.md` points here.

## 1. Identity

| Field | Value |
|---|---|
| Mock name | Records mock |
| Stands in for | `SYS-006` Dataverse |
| Serves connector | `CON-08` |
| Wave | 1 |
| Version of this mock | 1.0.0 |
| Real interface it copies | Dataverse Web API v9.2 and Dataverse search v2.0 [Confirm, DEC-F005-15]; contract `record-store-webapi.openapi.yaml` 1.0.0 |

## 2. Operations offered

| Operation | Real address and method it copies | Notes |
|---|---|---|
| List / changes | `GET /api/data/v9.2/{set}` | `$select` required; `$filter` subset (eq, ne, gt, ge, lt, le, and, or, contains, any on links); `odata.maxpagesize`; `@odata.nextLink`; `odata.track-changes` → `@odata.deltaLink` |
| Read one | `GET /api/data/v9.2/{set}({id})` | 404 for missing and for hidden alike |
| Create / change / archive | `PATCH /api/data/v9.2/{set}({id})` | `If-None-Match: *` creates; `If-Match` changes; stale version → 412 |
| Delete | `DELETE /api/data/v9.2/{set}({id})` | Kept because FR-030 and SIM §5.16 require the mock to delete and T-MCK-01 tests it; CON-08 never calls it (T-ARC-02, T-OPS-06). The mock applies RS-09 to it (a record the caller may not see returns 404, the same as a missing one) and answers 503 in down mode like every other operation. A delete is audited (FR-028) |
| Associate | `POST /api/data/v9.2/{set}({id})/{nav}/$ref` | topics, consulted, informed |
| Change history | `GET /api/data/v9.2/audits` | Entries for create, change, archive (FR-028). RS-09 applies to the record the history is about: a hidden or missing record gives 404 with the same body, never an empty list (T-ACC-05) |
| Search | `POST /api/search/v2.0/query` | Keyword match on the columns CHK018 lists (names, titles, subjects, free text of class `general` or `sensitive`) that the caller may read; never an `opinion` column, `restricted` free text or an archived record. At most 100 per call, `skip` as the cursor, ranked by simple match order (the real store's ranking is left out). `Count` counts only visible records (T-ACC-06) |
| Status, reset, fault | F-002 mock-control API | Shared run manager; one run, many seeded users |

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| Rows of every FS §5.2 table, with versions | `data/synthetic/seeds/sys-006.json` (SYN §8.4 Records row: organisations, people, interactions, links, commitments, issues, positions, risks, assessments; reference rows for roles, settings and a stakeholder group) | The seed, dates re-based to the run's simulation time |
| Audit entries | Created by writes in the run | Empty |
| Change-tracking tokens | Created by list calls | None issued |
| Request log and counter | F-002 request log (caller's request id, field names, classes, outcome) | Empty |

The mock refuses a seed whose `packVersion` differs from the current pack (SYN-SEED-04). It never reads the answer key (SYN-KEY-04).

**Viewers** (**Decision** DEC-F005-16, decision 5, product owner, pr gate feedback #1, 2026-12-01): a seed row names the two mock personas (`MOCK-READONLY-PERSONA`, `MOCK-TEST-PERSONA`) in `permittedViewers`, as the pack does. Which seeded user (`SEED-USER-001` to `006`) may read a row is decided by RS-09 in the mock, not by a seed field; the tests work out the expected viewers independently of the mock (`expectedViewers` in `tests/support/records-fixtures.ts`).

**Real-interface form** (**Decision** DEC-F005-16, decision 6): for the pack's own items (interactions, commitments, issues and the access plants), the seed keeps the pack's real-interface form, and the row the mock holds is the mock-seed form of the same item. The equality check of SIM-DAT-10 (real-interface form against mock-seed form) therefore covers the hub-only records (organisations, people, links, positions, risks, assessments and reference rows); for the pack's own items the pack's form is the one a person loads into the sandbox.

## 4. Access copy

| Rule copied | How |
|---|---|
| RS-09 scope and clearance | Seeded user's scopes and clearance against the row's `srih_scope` and `srih_sensitivity`; `network-and-retail-facing` needs both scopes; `hub-wide` is visible to all |
| RS-10 column security | `opinion` columns `null` and unsearchable without the column profile; an AI suggestion's value follows the class of its target field |
| RS-13 no change after creation | A write to an existing record that sets `srih_scope` or `srih_sensitivity` is refused 400 with `SRIH:RS-13:<column>`; nothing is applied (T-SCP-06) |
| RS-01 to RS-08, RS-11, RS-12 (RS-13 is the row above) | As data-model.md §5; refusals use the `SRIH:<rule>:<column>` token in the message |
| Token check | Only run-bound `MOCK-TOKEN-` tokens from the F-002 framework; a real-looking token (for example a JWT) gets 401 (SIM-M365-04) |
| TLS | HTTPS only, minimum TLS 1.2 (NFR-SEC-D01) |

## 5. Fault modes

| Mode | Behaviour |
|---|---|
| Down | 503 with the Dataverse error body; nothing applied |
| Slow | 10-second delay before the request is processed |
| Throttled | 429 with `Retry-After` (seconds) and the Dataverse error body; nothing applied |
| Bad data | 200 with a body that fails the table's contract schema (`FAULT-SYS006-MALFORMED`) |
| Duplicate | A list page contains the same row twice (`FAULT-SYS006-DUPLICATE`) |

## 6. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Full OData (`$expand`, `$apply`, batch, functions other than `contains` and `any`) | A connector using them would break in simulated mode | Contract tests (CON-08 uses only the subset) |
| Real security-role privileges per table and action | Role and action model is F-006 | F-006 sandbox suite |
| Business-unit hierarchy and sharing | Not used by the hub | — |
| Real search ranking and fuzzy matching | Results order may differ | Sandbox search tests |
| Plug-in pipeline and real rule placement | RS-01 to RS-05, RS-07, RS-13 run in mock code only | DEC-F005-02 (new backlog feature); sandbox |
| Real service-protection limits and timings | Headroom evidence | Sandbox or F-036 |
| Calculated columns (`rating`, `priorityScore`) | Values stay as seeded | Feature that owns them |
| Audit retention and immutability | NFR-DAT-02 | Real service |
| Change notifications | Not sent by the copied Web API | — |
| Prohibited-data columns on the standard Contact table | Real table has them; the connector cannot read or write them (DEC-F005-04 decided) | A sandbox test in the Dataverse solution feature (DEC-F005-02) |
| Cross-record rules on the real store (RS-01 to RS-05, RS-07, RS-13) | The mock runs them in its own code | The Dataverse solution feature (DEC-F005-02, decided option A); sandbox |

## 7. Safety checks

Synthetic data only; "SIMULATED DATA" marking on every seeded row; loopback only; never in a client package (`product-code-never-imports-mocks`); no real token accepted; no credential that works on a real system issued; status view shows no payload.

## 8. Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | T-CTR-01 (planned) |
| Each fault mode behaves as specified | T-FLT-01 to T-FLT-05 (planned) |
| A real-looking token is refused | T-MCK-04 (planned) |
| Same contract tests give the same result in sandbox (run by a person) | T-PAR-01 (person) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D15-mock-service-specification.md` | Unversioned | `28d10839384b` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
