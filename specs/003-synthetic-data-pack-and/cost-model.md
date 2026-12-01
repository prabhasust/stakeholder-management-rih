# F-003 Cost Model

## Summary

| | Pilot (MVP) | Year 1 | Year 3 | Three-year total |
|---|---|---|---|---|
| Build | Unpriced | Unpriced | Unpriced | Unpriced |
| Run | None identified | None identified | None identified | None identified |
| Total | Unpriced | Unpriced | Unpriced | Unpriced |

**New licence types:** None identified. A data-writing AI would require a separate approved cost, licence and ADR at G3.

## Cost lines

| # | Item | Register ID | Quantity | Unit cost | Monthly | Proposed class | Tag | Core or client |
|---|---|---|---|---|---|---|---|---|
| 1 | Repository build and CI generation | QP-29 | Unknown at G3 | Blank | Blank | run/build split finance decides | maintenance | core |
| 2 | Storage for generated repository files | NFR-ARC-12 | Repository size | Blank | Blank | build or run | new capability | core |
| 3 | Approved data-writing AI, if selected later | NFR-AI-09 | Not proposed | Blank | Blank | run | usage | core |

No quantity or unit cost is invented. Finance and cost owner decide classifications.

## Options compared

| Option | Three-year cost | Difference | Chosen? |
|---|---|---|---|
| Manual/approved pre-generated content | Unpriced | No AI charge or approval; slower content production | Proposed fallback |
| Microsoft-hosted approved data-writing AI | Unpriced until approval | Adds licence, meter, threat model and residency decision | Not selected |

## Assumptions

No Azure resource or external service is required. GitHub runner and repository storage costs remain F-001/F-003 shared build costs and are not guessed.

**Implemented reconciliation:** F-003 adds repository-static generation only. ADR-003's build-time
writer remains optional and no paid runtime AI, service, licence or Azure resource is selected.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| FinOps cost standard | 2.7.0 | `Not separately calculated` |
