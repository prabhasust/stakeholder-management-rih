# Test Strategy

## Test levels

- **Unit:** shared call result, error mapping, retry eligibility, timeout, circuit breaker, data-class filter and mode guard.
- **Contract:** mock-control provider and consumer against `contracts/mock-control.openapi.yaml`.
- **Simulation:** isolated mock runs, seed/reset, five faults and tenant-free startup.
- **Security:** real-looking and real-system token refusal, no payload/credential telemetry and no mock deployment.
- **Sandbox:** later backend connector parity only. F-002 adds no real target and requires no agent sandbox run.

## Test naming

Each test name includes the FR, SC, NFR or SIM ID it proves.

## Test first

Write and run failing tests before shared connector or mock implementation. Do not weaken or delete a test to pass.

## Synthetic data

Use fixed synthetic seeds only. No real person, address, domain or government identifier is allowed.

## Fault suite

| Mode | Required assertion |
|---|---|
| down | Shared unavailable outcome |
| slow | 10-second delay; timeout outcome |
| throttled | HTTP 429; Retry-After; bounded retry |
| bad data | Shared bad-data outcome; no item loss |
| duplicate | Duplicate category; receiving flow handles once |

## Plan-gate matching tests

| Area | Required assertion |
|---|---|
| CHK021/CHK048 | Missing or unknown processing location refuses live delivery; D11 supplies target location, requests, unit and enforcement fields; the framework supplies no target default |
| CHK022 | UUID v4 identifiers and propagated correlation identifiers are unique, observable and collision refusals are covered |
| CHK025 | Live activation rejects all callers except the named D11-certified authority with NFR-INT-02 approval evidence |
| CHK029/CHK030 | Failed runs cannot reset, process exit destroys runs and request logs, and reset changes only the selected run |
| CHK033 | Seconds and HTTP-date `Retry-After` values are parsed and the greater wait is combined with bounded back-off |
| CHK035/CHK036 | Run-bound mock credentials expire, use the reserved mock prefix and are refused outside the mock service or against real services |
| CHK037 | Fixed personas are loaded only from the approved synthetic seed pack and carry synthetic scope and sensitivity |
| CHK043 | Offline startup succeeds with loopback and pre-populated approved caches while external network is blocked |
| CHK046/CHK057 | F-002 starts only the local suite; shared-host selection and provisioning remain an F-011/G3/G6 obligation |
| CHK059 | Proposed glossary additions are listed in the plan and remain unapproved implementation names until a person applies them |
| Mock-control operations | Create, reset, fault and status have 401/403/429 behavior and refuse wrong persona, wrong run, unauthenticated and real-credential cases |
| TM-09/TM-10 | Duplicate replay is delivered once by the receiving flow; proposed 3-total-attempt cap and 1-second/2-second back-off proposal is test-covered and D11 overrides are applied |

## Evidence limits

Mock tests are not evidence for access rules, platform limits, AI behavior or report security. Those require real sandbox/client evidence under NFR-INT-11.

## Implementation evidence

The F-002 implementation provides unit tests for shared results, retry,
data-class filtering, circuit-breaking and mode guards. Contract-loader,
mock-run isolation, persona credential, mock-control HTTP and mock package
boundary tests cover the shared framework. Full closing results are recorded
by the implementation test run and traceability check.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Draft, 2026-12-01 | `ea12fb441820` |
| Quality standard | v2.7.0 | `<verify at G3>` |
| Contract testing skill | v2.7.0 | `<loaded in session>` |
