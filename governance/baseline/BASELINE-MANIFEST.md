# Baseline manifest

Approved inputs every agent must use. Only the product owner edits this file.
Prepared by `setup_product_repo.py`: the hashes are filled in, the owner and approval date are not.

| Input | Path | Version | Owner | Approved date | SHA-256 |
|---|---|---|---|---|---|
| Business intent | governance/baseline/business-intent.md | 1.0, 30 Nov 2026 | Prabha Periasamy (product owner) | 2026-11-30 | 387784909ee6ce63506519ac1c42db587a5bde45b9dfd7ab3fc688f6691b6bca |
| Functional Specification | governance/baseline/functional-spec.md | v1.5 (from SRIH_Functional_Specification_v1_5.md) | Prabha Periasamy (product owner) | 2026-11-30 | 40af607252edeb72ccd148956dab297ddd36f7bbe519296259537a5c41f798cb |
| Non Functional Specification | governance/baseline/nfr-spec.md | v1.5 (from SRIH_Non_Functional_Specification_v1_5.md) | Prabha Periasamy (product owner) | 2026-11-30 | aa7beebf95af097c72473757b5a2e3779a6c33c91ef8dc2beb3b4c0cf50e4214 |
| Integration Simulation Specification | governance/baseline/integration-simulation-spec.md | v1.5 (from SRIH_Integration_Simulation_Specification_v1_5.md) | Prabha Periasamy (product owner) | 2026-11-30 | 8c40d051c99bb2346777fc01fbe95d84650305febb72c01bc184ddd2d9c126da |
| Synthetic Data Specification | governance/baseline/synthetic-data-spec.md | v1.3 (from SRIH_Synthetic_Data_Specification_v1_3.md) | Prabha Periasamy (product owner) | 2026-11-30 | dcb73641ab2fc9e7658be39ad19862637a59dfa3dda50c0194a45a9efbc0545a |
| Front-end design reference | governance/baseline/design-reference.md | draft, 30 Nov 2026 | Prabha Periasamy (product owner) | 2026-11-30 | 52f9b07ea5d14513d2ace0445e0d0d233daa7e56be7072479b84b2035db79677 |

## Status of these inputs
These documents are the working baseline for building and testing the product in simulated mode,
approved by the product owner. Where a document calls itself a draft or says it awaits the client's
approval, that approval is needed before a client release (gate G7), not before building.

## Decisions for this build
Made by the product owner for the Foundation and MVP/Pilot build. They settle these points for
this build; the open items stay open with the client for later releases.

| # | Point | Decision |
|---|---|---|
| 1 | Auto mode for AI output (FS-AIG-02, open item O21) against "a person approves before anything is used" (BI-18) | Auto mode is not built and not enabled in this build. A person reviews every AI output before it is saved or used |
