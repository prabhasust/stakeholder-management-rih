# Mock service specifications (D15) — SYS-010, SYS-011, SYS-012

**Status:** Ready for review (G3). Copied to `mocks/<folder>/SPEC.md` by the implementing task. All three are test code under `mocks/`, mounted on the F-002 loopback server (ADR-002), started by `npm run start:local`, and never deployed to a client.

Common to all three (FR-029): run-bound mock token (`MOCK-TOKEN-` prefix) or 401; F-002 five fault modes through `PUT /v1/mock-runs/{runId}/fault` (down → 503; slow → 10 s delay; throttled → 429 with `Retry-After: 30`; bad data → malformed reply; duplicate → item twice); request log with the caller's request identifier; reset; status page; a record of every field received with its class, and a test fails if an unapproved class arrives; synthetic data only. Personas: the F-002 persona `MOCK-TEST-PERSONA` stands for the hub service identity; `MOCK-READONLY-PERSONA` is the second seeded caller used for refusals and access plants.

## 1. Audit and labels mock — `mocks/sys-010-audit-labels/`

| Field | Value |
|---|---|
| Stands in for / serves | `SYS-010` / `CON-12` |
| Version of this mock | 1.1.0 (OD-3 decisions, convergence feedback 1; the first version was 1.0.0) |
| Real interface it copies | Microsoft Graph v1.0 operations in ADR-003 (accepted; facts confirmed by a person 2026-12-03) |
| Contract | `contracts/audit-labels-mock.openapi.yaml` |

**Operations:** create and read an audit query and its records (paged, `@odata.nextLink`; **application** token, D-OD3-1); assign a sensitivity label (202, metered); extract sensitivity labels; get and set a retention label (**delegated, user-context** token, D-OD3-3); a mock-only read of the configured label lists (D-OD3-2, D-OD3-6); status (includes the count of metered calls); received fields. The mock has **no** list-sensitivity-labels (beta) or list-retention-labels operation: both lists are settings.

**Settings it reads:** the sensitivity label list and the label-to-level mapping (FR-018), the retention label list (never a record-declaring label, D-OD3-5), and the monthly call cap for `assignSensitivityLabel` (D-OD3-4). Placeholder values come from the simulation settings file (A-03).

**State and seed (the routed seed, D-OD3-7; counts follow the pack, read from `data/synthetic/generated/pack.json`):**

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| One audit record per routed audit-event item (`AUDIT-001` onward; 16 in pack 2.3.0, from 9 routed documents by the research R-14 rule) | content type 25 pack items routed to SYS-010 (rule R11; F-005 already used R10, the merge renamed this rule) | seed |
| One label record per routed document (`DOC-LABEL-001` onward; 9 in pack 2.3.0) | content type 27 pack items routed to SYS-010 (rule R11) | seed |
| The CON-12 access plants (`PLANT-ACCESS-…`; one in pack 2.3.0, the generation plan's `accessPlantSpread`) | rule R5, shaped as audit events | seed |
| Label lists | settings placeholders (mapping, A-03) | seed |
| 2 fault fixtures | `FAULT-SYS-010-DUPLICATE`, `FAULT-SYS-010-MALFORMED` (inside the seed records like every seeded system's, rule R9; listed in `faults.json`) | served only in duplicate and bad-data modes |

Seed pack version must equal the current pack version or the run refuses to start (SYN-SEED-04). Dates are offsets from T, re-based at run start (SYN-SEED-03).

**Access copy:** a record or document is returned only if the caller's persona is in its `permittedViewers`; otherwise audit records are left out and document label reads return 404 (D-LBL, SIM-MCK-16). The access plants are the items MOCK-TEST-PERSONA may see and MOCK-READONLY-PERSONA may not.

**Fault modes:** throttled replies use the Graph error body and `Retry-After`; duplicate returns one record twice in a page; bad data returns one malformed record.

**Leaves out:** change notifications (none assumed for these resources); real audit latency; the asynchronous completion of `assignSensitivityLabel`; encryption by a label; user principal names; tenant residency; **real billing** (the mock counts metered calls and enforces the cap but charges nothing, and the real call needs the linked Azure subscription and Microsoft's protected-API validation); whether a protected label can be set by the real service (some cannot be set app-only; the call is delegated here); the beta label-list API and any record-declaring label (not used). Each is confirmed in sandbox by the person who runs TS-SBX-01.

## 2. Security monitoring mock — `mocks/sys-011-security-monitoring/`

| Field | Value |
|---|---|
| Stands in for / serves | `SYS-011` / `CON-13` |
| Version / copies | 1.0.0 / SIM 5.2 (v1.5) |
| Contract | `contracts/security-monitoring-mock.openapi.yaml` |

**Operations:** receive events (one or a batch of up to 100; stores each once per `Idempotency-Key`; refuses with 400, and stores nothing, an event whose `detail` has a key outside the list in `data-model.md` §3, including `reason=`: reason text never leaves the hub, TS-EVT-03); list events by type, user and window; list alerts; reset; status (counts, alerts with channel messages, elevations with start and end); received fields.

**State:** no seed (§8.3); a run starts empty (seedless run, ADR-002). Rules: one file per `AlertRule` (`data-model.md` §4); the export threshold is read from the run's settings, default 500. Fault fixtures: `FAULT-SYS-011-DUP` (an event sent twice under one key), `FAULT-SYS-011-BAD` (an event with an undeclared field).

**Access copy:** only the hub service persona may send; other personas get 403.

**Leaves out:** the real product's format and rules; delivery of the channel message to Teams (F-032, D-Q3); real-time figures; retention.

## 3. Privileged access mock — `mocks/sys-012-privileged-access/`

| Field | Value |
|---|---|
| Stands in for / serves | `SYS-012` / `CON-14` |
| Version / copies | 1.0.0 / SIM 5.3 (v1.5), with additions P-F008-04 and P-09 |
| Contract | `contracts/privileged-access-mock.openapi.yaml` |

**Operations:** create, read and list requests; approve and deny (the client approver, not the hub); end; list refused approval attempts (`GET /pam/approval-attempts?cursor=`, **Proposed**, P-16, CR-F008-04, test TS-PAM-05, TS-ATT-01 to 02 and TS-CUR-01; each attempt carries a unique `attemptId`); list requests (`GET /pam/requests?cursor=`). Both lists return an opaque `cursor` that the mock issues in the order it recorded each change, not by timestamp, so an item stamped earlier than the last read but recorded after it is still listed on the next read. The mock refuses a cursor it did not issue with 400 (D-CUR); the hub then clears its stored cursor and re-reads from the first page (D-CUR-400, TS-CUR-02); reset; PAM fault mode; group set-up; status (support group members now, approval attempts); received fields. The mock's `decidedAt` is its own clock and is evidence only for the hub (D-CLK).

**State:** no seed; groups and members come from the pack-built test inputs through `PUT /pam/groups`. Rules in `data-model.md` §5, including D-LAPSE. Fault modes of its own: `approval_never_arrives`, `removal_fails`, `approval_check_off` (FR-030). Fault fixtures: `FAULT-SYS-012-DUP` (the same request created twice with one key), `FAULT-SYS-012-BAD` (a request with a malformed `minutes`).

**Sends nothing** to the security monitoring mock (D-Q11).

**Leaves out:** the real approval workflow and notifications; the change to the directory group (F-009 applies it to the identity mock); the tool's own event feed.

## Safety checks (all three)

- [x] Synthetic data only (planned; TS-PACK-08)
- [x] Mock tokens only; a real token refused (planned; TS-MOCK-04)
- [x] Under `mocks/`; no product code imports it (dependency-cruiser rule)
- [x] Starts with the other mocks from one command, no tenant, no internet (TS-MOCK-06)
- [x] Anything returned for display carries "SIMULATED DATA" (status pages and seed items)

Ticks above are design commitments, not results; results are recorded at G5.

## Tests

| Test | Result |
|---|---|
| Connector contract tests pass against the mock | at G5 |
| Each fault mode behaves as specified | at G5 |
| A real-looking token is refused | at G5 |
| Same contract tests in sandbox (SYS-010 only, by a person) | at G6 |
