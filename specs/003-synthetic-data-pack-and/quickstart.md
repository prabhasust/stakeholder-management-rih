# F-003 Quickstart Validation

## Prerequisites

- F-001 root quality commands are available.
- F-002 mock seed-loader behavior is implemented.
- Fixed pack configuration and synthetic world facts are present.
- No tenant credential or external network access is used.

## Generate and validate

1. Run `npx tsx data/synthetic/generate-pack.ts --fixed-seed 2026-12-01 --config data/synthetic/config/pack.json --output data/synthetic/generated`.
2. Run `npx tsx data/synthetic/validate-pack.ts --pack data/synthetic/generated --catalogue governance/semantics/integration-catalogue.yaml`.
3. Confirm no phone values are emitted until fictional phone ranges are recorded.
4. Re-run with identical configuration and fixed seed.
5. Compare generated file hashes and assert equality.
6. Run name, prohibited-data, world-fact, marking and access-metadata checks.
7. Run seed reconciliation for every data-holding catalogue target.
8. Load seeds only through F-002's existing loader.

## Observed execution evidence

For this implementation session, `npm run generate` and `npm run validate` produced 24 catalogue-aligned
mock seeds, with SYS-011 and SYS-012 excluded by the approved catalogue role exception. The resulting
pack remains pending for named-person showcase review.

## Expected outcomes

- One current pack version is identified.
- Every required data-holding mock has a seed tied to it.
- The assistant seed has at least 60 source-backed questions, including the reference six-week question.
- No real person, real domain or prohibited identifier is present.
- Partial generation produces no accepted output.
- Mock startup proves simulated behavior only.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| F-002 plan | F-002 draft | `03b84aa6cf4f` |
| Synthetic Data Specification | v1.3 | `dcb73641ab2f` |
