# SRIH Architecture

**Status:** Proposal for plan-gate review

## 1. Goals and scope

F-001 establishes a repository foundation. F-002 adds shared connector behavior and a test-only local mock suite. It creates no product business record, external integration, cloud resource or shared mock host. F-003 adds the synthetic data pack and seeds. **Proposal (F-008, G3):** F-008 adds the first backend connectors (CON-12, CON-13, CON-14), their mocks, the shared module `packages/security-domain`, elevation routes in the backend-for-frontend and three background jobs (section "F-008"). Everything runs in simulated mode; nothing is deployed.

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
| `tests` | Developer workstation or CI runner | Test code |
| `packages/security-domain` | Developer workstation or CI runner; UST Australian region when F-011 hosts it | F-008 proposal: elevation rules, approval check, event builder, outbox rules, ports |
| `services/bff` elevation routes, `services/background` jobs | As above | F-008 proposal |
| `connectors/audit-labels`, `connectors/security-monitoring`, `connectors/privileged-access` | Inside the services above | F-008 proposal; simulated mode only |
| `mocks/sys-010-…`, `mocks/sys-011-…`, `mocks/sys-012-…` | Loopback on workstation or CI runner | F-008 proposal; test-only |
| Dataverse tables `srih_elevationrequest`, `srih_elevationstep`, `srih_securityeventoutbox`, `srih_readcursor` | Australia geography (SYS-006) | F-008 proposal (ADR-001); reached through CON-08 from F-005; not created in this build |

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

## F-008 audit, labels, security monitoring and privileged access

**Status:** Proposal for G3 (revised after plan feedback 2). **Source:** `specs/008-audit-labels-security-monitoring/spec.md` (draft for G3 re-approval, `104a8be1c81a`; G2 approved `729baa642f0b`) and `plan.md`.

### Context view

```text
 UST support administrator --request / end early--> +-------------------------+
 Compliance reviewer -------access report----------> |  SRIH hub               |
                                                    |  bff + background jobs  |
 Client approver --approve / deny--> [SYS-012 privileged access tool] <--CON-14-- |
                                    [SYS-011 security monitoring tool] <--CON-13-- |
                                    [SYS-010 M365 audit and Purview]  <--CON-12-- |
                                    [SYS-006 Dataverse]               <--CON-08-- |
                                                    +-------------------------+
 Client security team <-- alerts -- [SYS-011]
```

In simulated mode each `SYS-0xx` box is its mock on loopback. SYS-001 (support group change) is F-009; SYS-003 (alert channel message) is F-032.

### Container view

```text
+-------------------+      +--------------------------------+      +------------------------+
| services/bff      |----->| packages/security-domain       |<-----| services/background    |
| elevation routes  |      | elevation, approval check,     |      | reconcile-elevations   |
| (token from F-004)|      | events, outbox, labels, ports  |      | forward-audit-events   |
+-------------------+      +---+---------+---------+--------+      | dispatch-security-ev.  |
                               |         |         |               +------------------------+
                     port impl |         |         |
            +------------------+   +-----+-----+   +------------------+
            | connectors/       |  | connectors/|  | connectors/       |   record store port
            | privileged-access |  | security-  |  | audit-labels      |   -> CON-08 (F-005)
            | CON-14            |  | monitoring |  | CON-12            |
            +---------+---------+  | CON-13     |  +---------+---------+
                      |            +-----+------+            |
   ===================|==================|===================|====== trust boundary: hub / backend
                      v                  v                   v
              PAM mock /pam        SIEM mock /siem     audit-labels mock /m365   (one loopback server,
              (SYS-012)            (SYS-011)           (SYS-010)                  per-run, mock tokens)
```

**As built (implement check, T114):** the BFF routes (`services/bff/src/api/elevation-routes.ts`) are exercised only through tests and a test-only authenticator until F-004 merges. Each job writes one payload-free log record per run (`services/background/src/jobs/job-log.ts`: job, outcome, duration, counts, run identifier). The adapters behind the record store port are in-memory and test-only; the Dataverse adapters are held for F-005. The `audit-labels` connector and the forward job are not built in this run (held, OD-2 and OD-3).

### Trust boundaries and data flows

| Flow | From → to | Data classes | Boundary | Control |
|---|---|---|---|---|
| F1 Request, end early | Support administrator → bff | `security` | Browser → hub (token) | Token validation (F-004), role check, input limits |
| F2 Request, read, list, end | bff / reconcile → CON-14 → SYS-012 | `security` | Hub → backend | Service identity, data-class filter, location check |
| F3 Approve, deny | Client approver → SYS-012 | — | Outside the hub | Hub re-checks every approval (D-APR) |
| F4 Events | outbox → CON-13 → SYS-011 | `security` | Hub → backend | Detail grammar, data-class filter, idempotency key |
| F5 Audit read | forward job → CON-12 → SYS-010 | `security` | Hub → backend | Application permission (ADR-003), cursor, dedupe |
| F6 Labels | calling feature → CON-12 → SYS-010 | `general` | Hub → backend | Only file identifiers and label identifier sent |
| F7 Record | domain → CON-08 → SYS-006 | `security` | Hub → record store | Audit tables: append-only port, create-and-read-only role. Outbox (working state): updates its four delivery columns only |
| F9 Refused approval attempts (**Proposed**, P-16) | reconcile → CON-14 → SYS-012, then outbox → CON-13 | `security` | Hub → backend | Read-only list; one event per attempt, keyed by attempt id |
| F8 Report | Compliance reviewer ← bff | `security` | Hub → browser | Compliance reviewer role only |

### Text sequences (each with its failure path)

**S-1 Submit an elevation request (FR-002, FR-004, FR-007)**

```text
Support admin -> BFF: POST /v1/elevation-requests (role, reason, minutes), token, Idempotency-Key
BFF -> Authenticator: caller from token (directoryId, roles)
BFF -> Domain: submitRequest(caller, body, now)
Domain -> Domain: role on list? minutes <= max? reason present?
Domain -> Store: append request row (written once) and step requested
Domain -> CON-14: POST /pam/requests (user, role, reason, minutes)
CON-14 --> Domain: tool request id
Domain -> Store: append step tool_accepted (toolRequestId)       (outcome is derived: awaiting_approval)
Domain -> Outbox: privilege.elevated step=requested
BFF --> Support admin: 201 awaiting_approval (no access)

Failure: missing or malformed reason, role or minutes, or a body over 4 KB -> 400 naming the item, or 413; nothing stored
Failure: role not on list or over maximum -> append request row and step refused_at_submission (detail code); outbox step=refused_at_submission; 422 (maximum stated)
Failure: CON-14 unavailable after retries -> append step refused_at_submission (detail tool_unavailable; outbox detail step=refused_at_submission;refusal=tool_unavailable); the request row is not rewritten; 503; no access
Failure: caller not a support administrator -> 403; outbox access.denied with detail door=bff;requestId=<correlation id>
```

**S-2 Reconcile: approval, hub check, start, end (FR-003 to FR-007, D-APR, D-LAPSE)**

```text
Reconcile job -> Store: open requests
Reconcile job -> CON-14: GET /pam/requests/{id} (and GET /pam/requests?cursor=<stored cursor>, for P-06; store the returned cursor only after all pages are handled)
CON-14 --> Reconcile job: state approved, approverId, approverGroups, decidedAt (the tool's clock)
Reconcile job -> Domain: approvalCheck(request, approval, settings, A = hub clock now)
Domain -> Domain: approver in approver group, not in support group, not requester, S <= A < S + M
Domain -> Store: append steps approved, started (start = A, end = A + M; toolDecidedAt kept as evidence)
Domain -> Outbox: step=approved, step=started   (SIEM raises privilege_elevation on started)
... later, now >= approvedEnd ...
Reconcile job -> CON-14: GET -> removal done
Domain -> Store: append step ended; Outbox: step=ended

Failure: hub check fails (tool check off), or read at A >= S + M -> append approval_refused_by_hub (detail code); Outbox step=approval_refused_by_hub; no access
Failure: tool denied -> append refused; Outbox step=refused
Failure: no approval by S + M -> append lapsed; Outbox step=lapsed (computed by hub clock, no tool call needed)
Failure: removal failed -> hub check already answers no at approvedEnd; append removal_failed; Outbox step=removal_failed
Failure: tool reports a request the hub never made -> not active; Outbox event step=unmatched (an event only, no step row)
Failure: CON-14 down -> job retries next interval; active check unaffected (hub record)
Failure: the removal read fails at the approved end -> `ended` is still appended and the check answers no; the failed removal cannot be confirmed, so no removal_failed step is written (the job counts a tool failure)
Early end (requester, POST .../end): domain appends ended_early (hub check answers no from then), then calls CON-14 end; if that call fails it appends removal_failed. Not active -> 409; not the requester's, or none -> 404
```

**S-3 Dispatch security events (FR-009 to FR-012, D-Q9)**

```text
Dispatch job -> Outbox: due pending entries (<= 100)
Dispatch job -> CON-13: filter fields by data class and location
CON-13 -> SIEM: POST /siem/events [batch], Idempotency-Key, client-request-id
SIEM --> CON-13: 202 accepted
Dispatch job -> Outbox: mark delivered

Failure: 503 down or time-out (slow) -> category unavailable/timeout; next attempt after back-off; nothing lost
Failure: 429 -> wait at least Retry-After; retry same batch, same key
Failure: breaker open -> skip until open period ends
Failure: duplicate acknowledgement -> stored once by key; marked delivered once
Failure: 400 / malformed reply (bad data) -> batch held; error logged for the run team; not dropped
Failure: target location not Australia -> connector refuses to enable; events stay pending
```

**S-4 SIEM mock applies its rules (FR-013, FR-014)**

```text
CON-13 -> SIEM: event
SIEM -> Rules: mass_export | repeated_denials | privilege_elevation | admin_restricted_read | ai_permission_test_failure | flow_failure
Rules --> SIEM: zero or more alerts (rule, triggering events, channel message)
SIEM -> Status page: alert and channel message; elevation start and end
Failure: event fails the format -> 400; nothing stored; no alert
```

**S-5 Forward Microsoft 365 audit events (FR-016, FR-017, FR-021)**

```text
Forward job -> CON-12: POST /security/auditLog/queries (window from last cursor to now)
CON-12 -> Graph or mock: query; GET /records (paged by @odata.nextLink)
CON-12 --> Forward job: canonical audit events (scope, sensitivity mapped)
Forward job -> Outbox: one event per audit record, key audit:<id> (duplicates ignored)
Forward job -> Store: advance cursor only after all pages are queued

Failure: 429 -> wait Retry-After; retry the page
Failure: duplicate record -> second insert ignored by key
Failure: malformed record -> rejected and reported (bad_data); cursor not advanced past it
Failure: 401/403 -> reported; job stops; nothing forwarded
```

**S-6 Apply and read labels (FR-018 to FR-020)**

```text
Calling feature -> Domain: applyLabels(document, level, retentionLabel)
Domain -> Domain: level -> label id via mapping (refuse if not mapped)
Domain -> CON-12: POST assignSensitivityLabel {sensitivityLabelId}; PATCH retentionLabel {name}
CON-12 --> Domain: applied; read back with extractSensitivityLabels and GET retentionLabel

Failure: label not in mapping -> refused before any call; labels unchanged
Failure: document not held / not visible -> not_found
Failure: throttled -> wait Retry-After; retry
```

**S-7 Send refused approval attempts (FR-003, US1-20; Proposed until the baseline is changed, P-16, CR-F008-04)**

```text
Reconcile job -> CON-14: GET /pam/approval-attempts?cursor=<stored cursor, omitted on the first read>
CON-14 --> Reconcile job: refused attempts (attemptId, requestId, approverId, at, refusal) and the next cursor (opaque, issued by the tool; no clock compared)
Reconcile job -> Domain: for each attempt, build access.denied (user = approverId; detail action=approve_elevation;refusal=<code>)
Domain -> Outbox: insert-if-absent, key approval-attempt:<toolRequestId>:<attemptId>
Reconcile job -> Store (srih_readcursor): save the returned cursor, only after every page is queued
Dispatch job -> CON-13 -> SIEM: as S-3

Failure: an attempt the tool stamped earlier than the last read but recorded after it -> still listed, because the cursor orders by what the tool recorded; one event
Failure: the same attempt read twice -> second insert ignored by key; nothing more is sent
Failure: CON-14 down or throttled -> the job keeps its stored cursor and retries next interval; nothing lost
Failure: CON-14 answers 400 to the stored cursor (D-CUR-400) -> the job clears that cursor in srih_readcursor and re-reads from the first page; duplicates are ignored by eventKey; the new cursor is stored only after the whole re-read is queued
Failure: the tool lacks this operation (the real product, before CR-F008-04 is decided) -> category not_found or bad_data; the job logs it for the run team and elevations are unaffected
```

### Rollback (F-008)

Revert the merge commit and run `npm run generate` to restore the F-003 SYS-010 seed. No table, tenant or cloud resource exists to remove.

## 6. Rollback

Rollback is reverting the merge commit. F-003 adds no cloud resource, tenant, data migration or shared-host impact. Generated files are repository artifacts and mock run state is discarded with the process.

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
| `specs/008-audit-labels-security-monitoring/spec.md` | Draft for G3 re-approval (G2 approved `729baa642f0b`) | `104a8be1c81a` |
| `specs/008-audit-labels-security-monitoring/plan.md` | G3 draft | in the F-008 G3 pack §1 |

## 7. Implemented F-001 structure

The repository now contains build-accepted placeholders in all nine approved work areas. Root commands and the proposed workflow are implemented in `package.json` and `pipeline/proposed/ci.yml`. No component is runnable and no infrastructure resource is created.
