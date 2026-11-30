# Implementation Plan: Repository Skeleton and Delivery Pipeline

**Branch**: `sdd/F-001` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-repository-skeleton-and-delivery/spec.md`

## Summary

**Source:** F-001 brief and FR-001 through FR-006. Create a tenant-free repository foundation following SIM section 10.1 and `.dependency-cruiser.cjs`. The foundation provides placeholder build targets in nine work areas, four root developer commands, and branch/PR pipeline checks. No business behaviour, real connector, external system call or Azure resource is added.

**Assumption:** TypeScript and the build runner versions remain `<pin at G3>` until G3 approval. Placeholder packages use the repository's supported package manager; no speculative framework or cloud dependency is required.

## Technical Context

**Language/Version:** TypeScript strict mode; exact runtime and compiler pinned at G3.

**Primary Dependencies:** Repository task runner and test runner; exact packages and versions pinned at G3.

**Storage:** N/A. No business records or persistent store.

**Testing:** Unit/build placeholders, shell or script integration checks for root commands, and YAML validation for pipeline configuration.

**Target Platform:** Developer workstation and GitHub-hosted runner.

**Project Type:** Monorepo foundation for a web app, BFF, background service, connectors and mocks.

**Performance Goals:** Local start reaches a runnable state without tenant or Azure resources; no baseline runtime target applies to placeholders.

**Constraints:** N/A for business throughput. No cloud resource, secret, real connector or external network dependency.

**Scale/Scope:** Nine requested areas plus shared configuration and one pipeline.

## Constitution Check

**P1 Traceability:** PASS. FR-001 to FR-006 map to plan sections and test strategy.

**P3 Simplicity:** PASS. Only placeholders and local/pipeline command wiring are added.

**P4 Boundaries:** PASS. The layout separates web, services, connectors and mocks; no imports cross the approved boundaries.

**P5 Contracts:** PASS for in-scope design. F-001 has no public or external interface, so no OpenAPI/AsyncAPI contract is introduced.

**P6-P9 Security:** PASS. No sign-in, secret, AI, personal data or cloud processing is introduced.

**P10 Test first:** PASS. Tests for root commands, placeholders and pipeline triggers are written before implementation.

**P18 Connectors:** PASS. Connector and mock directories remain placeholders; no real backend or mock service is implemented.

**P20 Authoritative records:** PASS. No record store or duplicate data store is introduced.

**Post-design re-check:** PASS for scope and constitution; G3 review confirms package pins and pipeline tooling.

## Project Structure

### Documentation (this feature)

```text
specs/001-repository-skeleton-and-delivery/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── architecture/
│   ├── architecture.md
│   ├── ADR-001-repository-layout.md
│   └── ADR-002-root-command-tooling.md
├── threat-model.md
├── nfr-verification-plan.md
├── test-strategy.md
├── cost-model.md
└── ring-fencing-residency.md
```

### Source Code (repository root)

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
  unit/
  contract/
  integration/
package.json
.dependency-cruiser.cjs
.github/workflows/
```

**Structure Decision:** Use the layout from SIM section 10.1 and the standards layout. F-001 creates one build-accepted placeholder per requested area. Declarative areas contain configuration or inert markers and are not running processes. Later features may run placeholder web, BFF or background processes only through later approved plans.

**Cross-feature dependencies:** None. F-001 supplies shared folder conventions and root commands for later features. It does not consume or redefine entities, contracts or APIs from another feature.

**Missing dependency provision:** None; later features may add shared modules under `packages/` only when reuse is established.

## Integration decisions

**Source:** IA-01. This feature has no integration touchpoint. `connectors/`, `mocks/`, `infra/` and `contracts/` are placeholders only.

| Touchpoint | Target (SYS ID) | Pattern | Why (IA-01) | Contract |
|---|---|---|---|---|
| None | N/A | N/A | FR-006 excludes external systems, real connectors and Azure resources | None |

No direct-call allowlist entry or Graph scope is needed. Processing locations are the local developer workstation and GitHub-hosted runner.

## Architecture boundaries

- `apps/web/` does not import `services/` or `connectors/`.
- Service domain code does not import API, connectors or vendor SDKs.
- Vendor SDKs are restricted to connectors.
- Connectors are independent.
- Production code never imports mocks.
- Circular dependencies are forbidden.

These rules come from `.dependency-cruiser.cjs` and remain authoritative.

## Developer commands

| Task | Proposed command | Result |
|---|---|---|
| Lint | `npm run lint` | Run lint across the foundation |
| Type-check | `npm run type-check` | Run strict TypeScript checks |
| Test | `npm run test` | Run foundation tests |
| Local start | `npm run start:local` | Attempt every runnable placeholder; continue after a failure and exit non-zero if any failed |

**Assumption:** npm is proposed; G3 must pin the package manager, runtime and package versions or approve an ADR. The exact command names remain G3 implementation decisions, while the feature requires exactly one public invocation for each of lint, type-check, test and local start.

## Delivery pipeline

**Source:** FR-005. The pipeline runs build, lint, type-check and test on every branch push and pull request update. Each result is visible independently. No deployment occurs.

**Approved decisions:**

- **CHK006 / Option B:** Repository-root invocation and declarative-area behavior are approved plan assumptions. Runtime/package pins remain G3 decisions; assumptions are not additional binding requirements.
- **CHK010 / Option B:** `npm run start:local` starts locally runnable placeholders, reports readiness, and exits. It does not remain attached after readiness or failure.
- **CHK011 / Option A:** A failed start exits non-zero and prints a per-placeholder success/failure summary to standard error.
- **CHK012 / Option C:** F-001 defines no product-wide startup timeout. A later runnable-process feature must define readiness and timeout behavior.
- **CHK013 / Option B:** The local-start summary identifies every runnable placeholder and its success or failure result.
- **CHK019 / Option B:** The pipeline has explicit status handling: cancelled or timed-out runs are not success, unable-to-start jobs are reported as infrastructure/setup failures, and skipped jobs require an explicit documented reason. These states never pass merge protection.
- **CHK020 / Option A:** The merge is blocked until all required build, lint, type-check and test checks succeed. No merge is allowed with failed, cancelled, timed-out or unable-to-start checks.
- **CHK021 / Option A:** Fork and untrusted-branch pull requests run read-only, secret-free build and quality checks only. No tenant credential, deploy credential or other secret is available or required.
- **CHK030 / Option C:** Automatic retry, cleanup and port-conflict policies are deferred until a later feature implements runnable placeholders.
- **CHK032 / Option A:** Every push or pull-request update starts an independent pipeline run; F-001 does not deduplicate overlapping runs.

Acceptance tests for these decisions are in `test-strategy.md`.

## Data model

No business entities, fields, records or persistent storage are introduced. No fixture may contain real people or real domains.

## Cost and rollback

F-001 adds no Azure resource and no paid licence. GitHub runner minutes are covered by the existing GitHub plan and are excluded from this feature's cost estimate.

Rollback is reverting the merge commit. It has no data impact and no tenant impact.

## Requirements traceability

| Plan section | Requirement IDs |
|---|---|
| Project structure | FR-001, FR-002, FR-006, SC-001, SC-005 |
| Developer commands | FR-003, FR-004, SC-002, SC-004 |
| Delivery pipeline | FR-005, SC-003 |
| Architecture boundaries | FR-006, NFR-ARC-03, NFR-MNT-02 |
| Test and governance evidence | NFR-SEC-D07, NFR-INT-09, GTE-SPEC-02 |

## Complexity Tracking

No constitution exception is planned. Package and language pins remain open G3 decisions, not architecture exceptions.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| F-001 brief | v1, 2026-11-30 | Not a file |
| `specs/001-repository-skeleton-and-delivery/spec.md` | Draft | `85e9c1a6e136` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `.dependency-cruiser.cjs` | local | `d65a0cdca8a1` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `6ad2f7d4b25c` |
