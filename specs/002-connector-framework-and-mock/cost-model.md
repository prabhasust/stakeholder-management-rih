# Cost Model

## 1. Summary

| | Pilot | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | To confirm | 0 recurring | 0 recurring | To confirm |
| Run | 0 recurring | 0 recurring | 0 recurring | 0 recurring |

**New licence types:** Unknown. F-002 adds no named licence or external service.
**Scope decision:** F-002 is local-only and introduces no recurring charge or shared-host provisioning cost. F-011 owns the future shared Australian mock host and its costs. The product owner is the cost owner.
**Build cost class:** Shared framework and local mock-suite implementation are proposed build-class investment; one-time costs are not invented. Finance confirms classification.
**Run cost class:** Developer workstation, local process and existing CI-runner use are proposed run or maintenance-class costs with no new F-002 licence or cloud resource. No unit prices are assumed.
**Rollback impact:** Reverting F-002 removes framework and local mock-suite code only. It creates no cloud-resource, data-migration or recurring-service rollback cost and does not affect F-011.

## 2. Cost lines

| # | Item | Register ID | Quantity | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Shared framework build effort | Not specified | To confirm | To confirm | N/A | Build | new capability | Core |
| 2 | Local mock suite runner | N/A | Developer/build hosts | N/A | N/A | Build/run | maintenance | Core |
| 3 | Shared mock simulation host | Deferred to F-011 | N/A | 0 for F-002 | 0 for F-002 | Future run proposal | cloud configuration | Core |
| 4 | Contract-test tooling | Technology radar | TBD | TBD | TBD | Build | development tool | Core |

No unit price or licence entitlement is invented.

## 3. Options

| Option | Three-year cost | Other differences | Chosen |
|---|---|---|---|
| Local mocks only | Unknown | Meets D-01 and D-04; no shared Australian host | **Assumption** |
| Local plus shared simulation host | Unknown | More infrastructure and residency evidence | Needs platform approval |

## 4. Open questions

| Item | Owner | Due |
|---|---|---|
| Shared mock host required and Australian region | Architect/platform owner | G3 |
| Contract-test and process-runner tooling costs | Cost owner | G3 |
| Build effort by implementation task | Tech lead/product owner | G3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-002 spec | Feedback-applied draft, 2026-12-01 | `2f74236774ef` |
| Technology radar | v2.7.0 | `9f509be5d13a` |
