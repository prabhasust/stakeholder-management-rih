# Threat Model

## Scope and data flows

**Source:** F-002 architecture. Components are `connectors/shared/`, `mocks/shared/`, the local mock-control interface and isolated run state. No external system or real credential is in scope.

## Security threats

| ID | Element | Threat | Likelihood | Impact | Control | Test / evidence | Owner |
|---|---|---|---|---|---|---|---|
| TM-01 | Connector call | Real credential embedded or loaded into browser/shared code | Low | High | CF-05, secrets prohibited in browser; D11 owns credentials | Secret scan and real-token refusal test | Security lead |
| TM-02 | Connector mode | Code or developer environment enables live mode | Medium | High | Environment eligibility guard; live unavailable in agent mode | Live-mode refusal test FR-006 | Security lead |
| TM-03 | Data-class filter | Field sent to an unapproved target or location | Medium | High | Drop field for class mismatch; reject non-Australian target | classification-filter tests FR-004 | Architect |
| TM-04 | Correlation data | Payload or credential leaks into telemetry/log | Medium | High | Metadata-only spans and mock request logs | log leakage test FR-005/FR-008 | Security lead |
| TM-05 | Mock control | Cross-run state or reset affects another run | Medium | Medium | Run identifier isolation and selected-run reset | two-run reset test FR-008 | QA lead |
| TM-06 | Mock token | Real credential accepted or mock credential usable against real service | Medium | High | Fixed mock-only tokens and real token refusal | real-looking token test FR-010 | Security lead |
| TM-07 | Mock status | Status reveals out-of-scope records or payload hints | Medium | Medium | Payload-free status and synthetic persona scope | status refusal test FR-015 | Compliance owner |
| TM-08 | Mock startup | Contract mismatch or unavailable process reported ready | Medium | Medium | Readiness is false until contract and process checks pass | startup and contract mismatch tests FR-012 | QA lead |
| TM-09 | Duplicate fault | Replay causes duplicate business delivery | Medium | Medium | Shared duplicate category and receiving idempotency test | duplicate fault test FR-009 | Architect |
| TM-10 | Retry behavior | Retry loop or infinite retry | Medium | Medium | Framework default is proposed: 3 attempts total (initial plus two retries), with proposed exponential back-off 1 second then 2 seconds; D11 or catalogue values take precedence. D11 fields supply production target values and are test-covered. | retry/time-out tests FR-002 | Architect |
| TM-11 | Mock create operation | Wrong persona creates or obtains a run; unauthenticated or real credentials reach control | Medium | High | Run-bound mock persona token, reserved mock identity and 401/403 refusal before state creation | wrong-persona, unauthenticated and real-credential create tests FR-010/FR-011 | Security lead |
| TM-12 | Mock reset operation | Wrong persona resets another run or cross-run state is changed | Medium | High | Run ownership check and run-bound token; reset is a selected-run no-op for unauthorised callers | wrong-persona, wrong-run, unauthenticated and real-credential reset tests FR-008/FR-010 | Security lead |
| TM-13 | Mock fault operation | Wrong persona or run activates a fault outside the selected run | Medium | High | Persona and run ownership check plus run-isolated fault state; all refusal paths return 401 or 403 | wrong-persona, wrong-run, unauthenticated and real-credential fault tests FR-009/FR-010 | Security lead |
| TM-14 | Mock status operation | Wrong persona reads another run or status leaks payload | Medium | High | Run ownership check, payload-free status and 401/403 refusal; real credentials are rejected | wrong-persona, wrong-run, unauthenticated, real-credential and status leakage tests FR-010/FR-015 | Security lead |

## Privacy threats

No real personal or opinion data is in F-002 scope. Synthetic personas are not real people. Residual risk: future seeds must remain synthetic and must not copy real addresses or domains.

## LINDDUN privacy-threat table

| Category | Surface | Threat | Applicable state or flow | Control | Test / evidence | Owner |
|---|---|---|---|---|---|---|
| Linkability | Synthetic state | A synthetic persona or run identifier is reused or linked across isolated runs | Persona and seed flows | Run-bound identifiers and persona scope; reset and destruction stay within the selected run | two-run isolation and process-exit destruction tests FR-008/FR-011 | Privacy / compliance owner |
| Identifying | Mock-control inputs | A mock control parameter leaks a real identity or real credential into synthetic state or logs | Create, reset, fault and status inputs | Real-credential refusal, reserved mock identifiers and payload-free request metadata | access refusal and real-credential tests FR-010/FR-015 | Security lead |
| Non-repudiation | Status and log surfaces | Status or audit metadata suggests an activity or approval not performed on a real system | Status, request log and closing evidence | Labels distinguish simulated evidence and omit payload, credentials and personal data | visible limitation and payload-free status tests FR-014/FR-015 | Compliance owner |
| Detecting | Persona and seed flows | A synthetic seed is patterned too closely to a real person or organisation | Persona loading and fixed seed selection | Approved synthetic-only pack, prohibited real address/domain checks and scope/sensitivity mapping | synthetic-data-only scans and persona scope tests FR-008/FR-011 | Privacy / compliance owner |
| Data disclosure | Status and log surfaces | Status or logs reveal out-of-scope records, field values or credentials | Status, request log and diagnostic output | Payload-free metadata-only fields and persona/run scope checks before status | status leakage and log leakage tests FR-005/FR-008/FR-015 | Security lead |
| Unawareness | Persona and seed flows | A person treats synthetic persona results as evidence about a real system or approved real access | Mock startup, status and quickstart | Visible limitation field stating what simulated runs cannot prove | visible limitation test and quickstart review FR-014 | Product owner |
| Non-compliance | Synthetic state and mock-control inputs | Synthetic state or control inputs breach residency or retain data beyond run end | In-memory state, loopback control and process exit | In-memory-only state, Australian/local processing boundary and run-end destruction | residency, isolation and destruction tests FR-008/FR-017 | Compliance owner |

## Connector and mock threats

Covered by TM-01 to TM-14: credential theft, over-broad scope, wrong data class, replay, live mode, real tokens, mock deployment and operation-specific mock-control authorisation.

## Residual risk

**Source:** No threat is marked accepted by this artifact. Acceptance belongs to the security lead at G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `docs/architecture/architecture.md` | Plan-review draft | `dc86e78a956f` |
| Connector framework standard | v2.7.0 | `9ec22835bc2e` |
| `governance/standards/security-standard.md` | v2.7.0 | `4b287bcff04c` |
