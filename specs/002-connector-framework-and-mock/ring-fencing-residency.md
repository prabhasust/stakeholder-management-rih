# Ring-fencing and data residency assessment — Connector Framework and Mock Framework

**Needs input** — Plan draft; no obligation is claimed as met.

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Refusal test |
|---|---|---|---|---|---|
| Mock run state | Test runner | Read/change synthetic state | Mock persona scope | Synthetic target classification | mock_run_is_isolated |
| Mock request log | Test runner | Read metadata | Selected run | `security` | mock_log_excludes_payloads_credentials |
| Mock status | Test runner | Read activity summary | Selected persona/run | `security` | mock_status_hides_out_of_scope_records |
| Mock token | Test runner | Authenticate mock call | Fixed mock persona | `security` | mock_rejects_real_system_token |

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Counts or hints reveal hidden records | Implemented in framework | FR-015; payload-free status and run ownership |
| Errors confirm hidden records | Implemented in framework | No payload or record existence in mock status |
| Administrators get no standing access | Implemented as local-only | Local test runner only |
| Access log covers new records | Not applicable | No real records; mock log is early-warning metadata |

## 3. Where data goes

| Component/store | Catalogue/radar | Data classes | Processing location | Australia? |
|---|---|---|---|---|
| Mock run state and seed | D-04 | Target-specific synthetic classes | In-memory local process | Yes, no external processing |
| Request log/status | FR-008/FR-015 | `security` metadata | In-memory local process | Yes |
| Shared simulation host | Deferred to F-011 | Synthetic only | Compliance owner approves an Australian region at F-011 G3; G6 verifies release evidence | F-002 does not provision or deploy it |

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| RF-01 | Resolved in design | D-04 makes state in-memory only and D-05 fixes mock personas | NFR-ARC-02 | Spec and plan |
| RF-02 | Resolved in design | Mock status/log surfaces use payload-free metadata and run ownership | DC-05, DC-13 | Unit and HTTP tests |
| RF-03 | High | Shared mock host location is outside F-002 scope | NFR-ARC-02 | Deferred to F-011 with compliance-owner and release-gate requirements |
| RF-04 | Medium | Mock access evidence is only early warning | NFR-INT-11 | Spec and threat model |

## 5. Decision

F-002 uses in-memory synthetic data on loopback only. Shared-host and
real-service evidence remain outside this implementation.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| Data classification standard | v2.4.0 | `d4356d34f448` |
| D14 template | v2.4.0 | `ccbdda4a261d` |
