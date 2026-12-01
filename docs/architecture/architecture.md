# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. F-003 adds a build-time synthetic pack generator and mock seeds. **Proposal (F-048, G3):** F-048 grows the pack to the SDS §9.1 Local size, adds name screening against an office-holder list, and adds a reconciliation against one table of required values. None of these creates a product business record, external integration, cloud resource or shared mock host.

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
| `contracts` | Repository only | Declarative |
| `infra` | Repository only | Declarative |
| `data` | Repository or local test execution | Synthetic data only |
| `data/synthetic` generator with a supplied office-holder list (F-048, proposed) | The data designer's own machine only; list in memory only | Never in the pipeline or a shared or hosted environment; location rule is decision DEC-05, option A (an Australian machine only, review-only), 2026-12-01 |
| `tests` | Developer workstation or CI runner | Test code |

**Proposal:** No component is deployed and no Azure region is used.

## 4. Delivery boundaries

GitHub-hosted runners execute build, lint, type-check and test for branch pushes and pull-request updates. Required merge checks block merge on failed, cancelled, timed-out or unable-to-start results. Fork and untrusted-branch jobs are read-only and secret-free.

**Proposal:** These boundaries implement plan decisions CHK019 through CHK021.

## 5. Data and integration boundary

F-001 has no business record, external system, `SYS-*` entry or `CON-*` entry. F-002 adds no specific backend, `SYS-*` entry or `CON-*` entry. No real connector or live integration is included.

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

## F-048 Local pack, name screening and reconciliation (proposal for G3)

**Source:** F-048 spec (G2-approved) and plan. F-048 extends the F-003 generator in place and adds no deployable
container, runtime call, package or loader. It changes three things: the pack contract becomes v2.0.0
(ADR-F048-01); each seed holds only the items routed to its mock, plus 2 fault fixtures (ADR-F048-02); and
names are screened against an office-holder list (ADR-F048-04).

```text
                         repository (committed inputs)
+-------------------+   config, cast plan, name lists,    +--------------------------+
| Synthetic-data    | -- phrase banks, plant content ----> | Pack generator           |
| maintainer / CI   |                                      | data/synthetic           |
+-------------------+   test list + probes (tests/        |  +--------------------+  |
                        fixtures/name-screening) -------> |  | Name screening     |  |
                                                           |  +--------------------+  |
+-------------------+   supplied list, IN MEMORY ONLY      |                          |
| Data designer's   | ===================================> | (refused in pipeline and |
| own machine       |   (file outside any git checkout)    |  inside any checkout)    |
+-------------------+                                      +-----+--------------+-----+
        ^                                                        |              |
        | supplied-list outputs (counts, date, identifier)       | test list    |
        +--------------- outside any checkout <------------------+ outputs      |
                                                                 v              |
                                      +---------------------------------+      |
                                      | data/synthetic/generated        |      |
                                      | pack.json, plants.json,         |      |
                                      | name-screen-report.md           |      |
                                      | data/synthetic/seeds (24)       |      |
                                      +----------+----------------------+      |
                                                 |                             |
        table of required values --------------> | Reconciliation              |
        (data/synthetic/reconciliation)          v                             |
                                      +---------------------------------+      |
                                      | pass / fail per value           |      |
                                      +---------------------------------+      |
                                                 seeds                         |
                                                   v                           |
                                      +---------------------------------+      |
                                      | F-002 mock suite, loopback,     | <----+
                                      | one isolated run per seed       |  start-local --smoke
                                      +---------------------------------+
```

**Trust boundaries:**

- B1: repository → generator.
- B2: the person's machine → generator. This boundary carries real names, which stay in memory and are never written or printed.
- B3: generator → repository, test list only.
- B4: generator → supplied-list output folder, outside any checkout.
- B5: seeds → F-002 mock suite on loopback.
- B6: build-time writer (WVR-002) → static content files.

**F-048 data flows**

1. The generator reads the committed inputs. It reads the test list, or a supplied list held only in memory.
2. Each person's candidates (probes first, then a seeded random stream) are screened. Matching is exact, then
   partial forms 1 to 4, then collision, against every list entry whatever its organisation. Rejected
   candidates are regenerated, and look-alike pairs are regenerated together.
3. Interactions, links, commitments, source items and plants are built from the generation plan. Every item carries its scope, sensitivity, viewers and `seedTargets`.
4. Seeds are derived per mock from `seedTargets`, with 2 fault fixtures each.
5. Everything is checked in memory. Only then are the pack, plants, name-screen report and seeds written. The committed build (`--output data/synthetic/generated`) writes seeds and the answer key to their usual folders; any other build, including every supplied-list build, keeps all its files under its own output folder (for a supplied list, outside any checkout), and the supplied-list report holds counts only.
6. The reconciliation reads only the table of required values and the built pack and seeds. It prints pass or fail per value.
7. `start-local --smoke` loads every seed through the F-002 run manager, on loopback only.

**F-048 text sequence 1: normal build with the test list**

```text
Maintainer -> Generator: npm run generate
Generator -> List reader: read test list (marker line required)
List reader --> Generator: entries (organisation ignored for matching)
loop each person in cast plan
  Generator -> Screening: candidate (probe or seeded draw)
  Screening --> Generator: rejected (exact | partial n | collision) or accepted
  Generator -> Generator: record rejection; next candidate; pair-regenerate look-alikes
end
Generator -> Generator: build interactions, links, commitments, plants; route seeds
Generator -> Generator: pack checks in memory (placement, screening coverage, structure)
Generator --> Repository: pack.json, plants.json, name-screen-report.md, 24 seeds
Generator --> Maintainer: exit 0; "list: test list; not cleared for a client showcase"
```

**F-048 text sequence 2: screening failure path**

```text
Generator -> Screening: candidate 25 for GOV-0nn
Screening --> Generator: rejected
Generator --> Maintainer: exit 1 "person-could-not-be-named GOV-0nn"
Generator -X Repository: nothing written; previous outputs unchanged
```

**F-048 text sequence 3: supplied list and its refusals**

```text
Data designer -> Generator: --office-holder-list <file> --list-date <date> --output <folder>
Generator -> Guard: pipeline variables set?
Guard --> Generator: yes -> exit 1 "supplied-list-in-pipeline" (file never opened)
Generator -> Guard: file or output inside a git checkout? (symbolic links resolved to the real path first)
Guard --> Generator: yes -> exit 1 "supplied-list-inside-checkout" / "output-inside-checkout"
Generator -> List reader: read once into memory
List reader --> Generator: missing | unreadable | empty | bad line n -> exit 1 code (+ line n), no content, no fallback
List reader --> Generator: entries
Generator -> Screening: as sequence 1 (rejections kept in memory only)
Generator --> Output folder: pack (listKind "supplied list", date, identifier), counts-only report with one total of rejections, seeds
Generator --> Data designer: exit 0; no name printed
Alternative: list date older than the age the designer sets -> warning "supplied-list-old <date> age-days <n>" (date and age, no name); the build goes on
Alternative: any unexpected error -> "unexpected-error" with no message or stack; nothing written
```

**F-048 text sequence 4: reconciliation and its failure path**

```text
Test lead / CI -> Reconciliation: npm run reconcile
Reconciliation -> Table: read required values (only source of targets)
Reconciliation -> Pack and seeds: count volumes, shares, shapes, plants; place plants; compare seed versions
Reconciliation --> CI: every value pass -> exit 0
Alternative failure:
Reconciliation --> CI: "<valueId> fail required <target or range> found <n> - <reason>" for each failing value; exit 1
Alternative seed mismatch:
Reconciliation --> CI: "CHECK-SEED-VERSION fail ... - sys-0nn has <version>" (seed packVersion differs from pack); exit 1
```

**F-048 text sequence 5: local smoke start and its failure path**

```text
Developer / CI -> start-local --smoke: one command, no tenant
start-local -> Mock-control API: listen on a free loopback port
start-local -> Run manager: create one run per seed (24)
Run manager -> Seed loader: load seed; start-local checks seed packVersion equals pack
Run manager --> start-local: ready
start-local --> Developer / CI: "smoke seeds=24 elapsedMs=<n> result=success"; exit 0
Alternative failure:
Run manager --> start-local: seed refused, contract mismatch or version mismatch
start-local --> Developer / CI: "result=failure" naming the seed; exit 1
```

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process. Reverting F-048 restores the F-003 1.0.0 pack, its seeds and the screening stub. A supplied-list build leaves nothing in the repository.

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
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/plan.md` | G3 draft, after plan feedback 1 | `b6d74cde11a7` |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.
