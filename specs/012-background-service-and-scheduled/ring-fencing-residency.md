# Ring-fencing and residency assessment (D14): Background Service and Scheduled Work (F-012)

**Status**: Draft for the compliance owner (role held by the product owner under WVR-001). The agent drafts; the compliance owner decides. **Trigger**: spec governance flag "adds a surface where a record can be seen": Yes.

## Surfaces added

| Surface | What can appear | Class | Who may see it | Scope and sensitivity handling | Test |
|---|---|---|---|---|---|
| Run history (`GET /v1/jobs/{jobId}/runs`, `GET /v1/runs/{runId}`) | Job, run, times, outcome, counts, categories, item references, audit-record references | `general` (D-CLS) | Hub administrators, UST support | No record content; no person identifier (D-B2); no hub-user list or refused recipient (D-B1) | TS-03, TS-16 |
| Support alert (to SYS-011 via CON-13) | Job, run, time, failure category | `general` (D-CLS) | Hub administrators, UST support | Five fields only; sent to SYS-011 only when its catalogue entry in this branch lists `general` (OI-01) | TS-09 |
| Held-aside list (`GET /v1/held-aside-items`) | Item reference, job, run, failure category, scope, sensitivity | `general` | Hub administrators, UST support | Scope and sensitivity shown, content not | TS-14 |
| Held-aside content (`GET …/content`) | The source item's content | Source item's class | Caller with an approved elevation only; hub administrator role alone is not enough (D-Q5) | Content keeps its class, scope and sensitivity; every read and refusal audited | TS-14 |
| Notification from the synthetic test job | Synthetic message text to hub users | `general` text; recipients `general-personal` | Hub users on the hub-user list | Outside recipients refused; the job never widens a user's scope (FS-ACC-03, FS-ACC-04) | TS-16, TS-17 |
| Flows mock replies | Synthetic flow runs | `general` | Personas in `permittedViewers` | Early-warning copy of access rules only (NFR-INT-11) | TS-36 |

**Not added**: no screen, search, report, export, feed or AI source.

## Points for the compliance owner

1. **Held-aside content retention** (D-Q5): kept until sent back or discarded; never deleted on its own; keeping period = retention rule of the source record. With DEC-F012-02 the durable home must honour this. Confirm.
2. **Discard reason** (DEC-F012-05, decided 2026-12-01, option b): the run history holds a fixed reason category (class `general`); optional free text up to 500 characters is kept only in the audit record (`security`). The run history has no free text. The spec changed to match (US2 scenario 8, FR-004, SC-008; `checklists/spec-changes.md`). Confirm.
3. **Regulatory rows** (spec): `REG-001` (scope and sensitivity on held-aside and seed items — met by the design), `REG-002` (CON-09 target Australia only — met by the residency check), `REG-005` (route for operational alerts — SYS-011 / CON-13), `REG-010` (no job reaches operational technology or market systems — no such connector exists or may be listed). Whether each applies is the compliance owner's decision.

## Residency

| Component | Location | Australia? |
|---|---|---|
| Background service, stores, CON-09, flows mock (F-012) | Developer workstation or CI runner, loopback | Yes for local runs; hosted region at F-011 |
| Power Automate (SYS-007) | Australia geography (catalogue) | Yes |
| Security monitoring (SYS-011) | `<client to confirm>` (catalogue) | **Not confirmed**; CON-13 refuses a target with no Australian location (FR-008, CF-12) |
| Logs and telemetry | Local console in F-012; Azure Monitor in an Australian region at F-011 | Yes for F-012 |

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
