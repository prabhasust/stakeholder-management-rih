# Feature Specification: Repository Skeleton and Delivery Pipeline

**Feature Branch**: `sdd/F-001`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Feature F-001 - Repository skeleton and delivery pipeline. Create the feature with --number 1 --short-name repository-skeleton-and-delivery. Describe WHAT is wanted and why, never how it is built. Brief: The empty but working structure every later feature fills: apps/web, services/bff, services/background, connectors, mocks, contracts, infra, data and tests, each with a placeholder that builds. One command each to lint, type-check, test and start everything locally. A pipeline that runs those checks on every change. Out of scope: Any business behaviour, any real connector, any Azure resource."

## Clarifications

### Session 2026-11-30

- **Question:** What should the local-start command do if a runnable placeholder fails to start? → **Approved decision:** Start the remaining runnable placeholders, then report failure overall.
- **Question:** Which repository events count as "every change" for pipeline execution? → **Approved decision:** Every branch push and every pull request update.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start feature work in a consistent repository (Priority: P1)

**Source:** F-001-brief @ task input v1 (2026-11-30); BI-04 and BI-05 @ Business Intent v1.0; NFR-ARC-03 and NFR-ARC-06 @ Non-Functional Specification v1.5; SIM-PRN-05 @ Integration Simulation Specification v1.5.

**Source:** F-001-brief @ task input v1. A developer opening the repository needs the agreed work areas to be present and usable, so later features can add their work without first creating the project foundation.

**Why this priority**: **Assumption** — Every later feature depends on a working, shared repository structure.

**Independent Test**: **Proposal** — Check all nine requested areas and verify the complete foundation passes its build validation without business behavior or cloud resources.

**Acceptance Scenarios**:

1. **Given** a fresh checkout, **When** a developer inspects the repository, **Then** `apps/web`, `services/bff`, `services/background`, `connectors`, `mocks`, `contracts`, `infra`, `data` and `tests` are present.
2. **Given** those areas, **When** the foundation build is checked, **Then** every area's placeholder is accepted by the build and no Azure resource is created.

### User Story 2 - Work locally with one command per common task (Priority: P1)

**Source:** F-001-brief @ task input v1 (2026-11-30); SIM-TEN-08 and SIM-MCK-14 @ Integration Simulation Specification v1.5; NFR-INT-09 @ Non-Functional Specification v1.5.

**Source:** F-001-brief @ task input v1. A developer needs a simple way to run the common quality checks and start the locally runnable foundation, so they can work without manually coordinating each area or using a tenant.

**Why this priority**: **Assumption** — A consistent local workflow lets each later feature build on the foundation with quick feedback.

**Independent Test**: **Proposal** — From a fresh checkout, run each advertised developer task with its single command and verify the local start does not need a tenant.

**Acceptance Scenarios**:

1. **Given** a developer at the repository root, **When** they run the lint, type-check or test command, **Then** that check runs across the foundation and reports its result.
2. **Given** a developer at the repository root, **When** they run the local start command, **Then** all runnable placeholders are attempted locally without requiring a tenant or Azure resource.
3. **Given** one runnable placeholder fails to start, **When** the local start command continues with the others and finishes, **Then** it reports overall failure.

### User Story 3 - Get consistent checks on each change (Priority: P1)

**Source:** F-001-brief @ task input v1 (2026-11-30); NFR-ARC-05 @ Non-Functional Specification v1.5; SIM-ENV-06 @ Integration Simulation Specification v1.5.

**Source:** F-001-brief @ task input v1. A contributor needs the repository's build and quality checks to run automatically for every change, so problems are visible before the foundation is reused.

**Why this priority**: **Assumption** — Automated, repeatable validation protects all subsequent work from an unstable starting point.

**Independent Test**: **Proposal** — Submit a change and verify the pipeline runs the build, lint, type-check and test checks and records their results.

**Acceptance Scenarios**:

1. **Given** a change to the repository, **When** the delivery pipeline runs, **Then** it runs the build, lint, type-check and test checks.
2. **Given** one of those checks fails, **When** the pipeline reports its run, **Then** the failed check is identifiable and the run is not reported as successful.
3. **Given** a push to any branch or an update to a pull request, **When** the repository event occurs, **Then** the delivery pipeline runs the foundation build, lint, type-check and test checks.

### Edge Cases

- **Source:** F-001-brief @ task input v1 (2026-11-30); SIM-ENV-06 @ Integration Simulation Specification v1.5. If a change breaks one placeholder, the build or relevant check reports failure rather than a successful result.
- **Source:** F-001-brief @ task input v1 (2026-11-30); SIM-TEN-08 @ Integration Simulation Specification v1.5. If a listed area has no runnable process, the local start workflow still starts all runnable placeholders without provisioning infrastructure.
- **Approved decision:** If a runnable placeholder fails to start, the local start command starts the remaining runnable placeholders, then reports failure overall.
- **Source:** NFR-SEC-D07 (Non-Functional Specification v1.5). Any test data added later must be synthetic or masked; this feature requires no sample business records.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: **Source** — The repository MUST provide the nine requested work areas: `apps/web`, `services/bff`, `services/background`, `connectors`, `mocks`, `contracts`, `infra`, `data` and `tests`, so later features can add work in a consistent place. (src: BI-04 and BI-05 @ Business Intent v1.0; NFR-ARC-03 and NFR-ARC-06 @ Non-Functional Specification v1.5; F-001-brief @ task input v1)
- **FR-002**: **Source** — Each requested area MUST contain a minimal placeholder that is accepted by the foundation build, without adding business behavior or a real connector. (src: NFR-MNT-02 @ Non-Functional Specification v1.5; F-001-brief @ task input v1)
- **FR-003**: **Source** — A developer MUST be able to run lint, type-check and test across the foundation with one command for each check. (src: F-001-brief @ task input v1)
- **FR-004**: **Source** — A developer MUST be able to start all locally runnable placeholders with one command, without requiring a tenant or Azure resource. (src: SIM-TEN-08 @ Integration Simulation Specification v1.5; F-001-brief @ task input v1)
- **FR-005**: **Approved decision** — The delivery pipeline MUST run the foundation build, lint, type-check and test checks for every branch push and every pull request update, and report each check's result. (decision: spec-feedback-1.md; src: NFR-ARC-05 @ Non-Functional Specification v1.5; SIM-ENV-06 @ Integration Simulation Specification v1.5; F-001-brief @ task input v1)
- **FR-006**: **Source** — This feature MUST NOT add business behavior, a real connector or an Azure resource. (src: F-001-brief @ task input v1)

- **FR-007**: **Source** — Feature requirements and implementation tasks MUST trace to FR-001 through FR-006; supporting artifacts and implementation tasks MUST identify the requirement or success criterion they satisfy. (src: P1 @ Constitution 1.1.0; GTE-SPEC-02)

This feature adds no `SYS-*` or `CON-*` integration-catalogue entry. The connector and mock work areas are placeholders only.

### Key Entities

**Source:** F-001-brief @ task input v1. No business entities or records are introduced; this feature establishes repository areas only.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: **Source** — All 9 requested work areas exist, each has a build-accepted placeholder, and the complete foundation build passes. (src: F-001-brief @ task input v1; NFR-MNT-02 @ Non-Functional Specification v1.5)
- **SC-002**: **Source** — Each of the 4 developer tasks—lint, type-check, test and local start—can be initiated with exactly one command. (src: F-001-brief @ task input v1; SIM-TEN-08 @ Integration Simulation Specification v1.5)
- **SC-003**: **Approved decision** — 100% of branch pushes and pull request updates trigger pipeline runs for build, lint, type-check and test, and each check's result is visible. (decision: spec-feedback-1.md; src: F-001-brief @ task input v1; NFR-ARC-05 @ Non-Functional Specification v1.5; SIM-ENV-06 @ Integration Simulation Specification v1.5)
- **SC-004**: **Source** — A developer can start all runnable placeholders from a fresh checkout without a tenant or Azure resource. (src: SIM-TEN-08 @ Integration Simulation Specification v1.5; F-001-brief @ task input v1)
- **SC-005**: **Source** — The foundation contains no business behavior, real connector or Azure resource. (src: F-001-brief @ task input v1)

## Scope coverage

**Source:** F-001-brief @ task input v1. This feature covers the requested empty but working repository foundation and its local validation and delivery workflow. Baseline alignment: BI-04 and BI-05 @ Business Intent v1.0; NFR-ARC-03, NFR-ARC-05, NFR-ARC-06, NFR-MNT-02 and NFR-INT-09 @ Non-Functional Specification v1.5; SIM-TEN-08, SIM-PRN-05 and SIM-ENV-06 @ Integration Simulation Specification v1.5.

**Source:** F-001-brief @ task input v1. Out of scope: business behavior, real connectors and Azure resources. The requested `connectors`, `mocks` and `infra` areas are placeholders only in this feature; they do not implement integrations or provision resources.

## Actors and access

**Source:** F-001-brief @ task input v1. Developers and contributors use the repository and local checks. This feature adds no product users, product sign-in, authorization rules or elevated pipeline identity.

## Data and classification

**Source:** F-001-brief @ task input v1; NFR-SEC-D07 @ Non-Functional Specification v1.5; DC-01 and DC-06 @ Data Classification and Privacy Standard v2.4.0. No business or personal records are introduced. Test data is absent unless needed for a check, in which case it must be synthetic or masked. No new data fields or records are in scope.

## Integration touchpoints

**Source:** F-001-brief @ task input v1; SIM-TEN-08 @ Integration Simulation Specification v1.5. No live external system, real connector, tenant or Azure resource is contacted. The requested connector and mock areas remain placeholders.

## NFRs referenced

- **Source:** NFR-ARC-03 and NFR-ARC-05 (Non-Functional Specification v1.5): component boundaries and automated pipeline.
- **Source:** NFR-ARC-06 (Non-Functional Specification v1.5): source held in version control.
- **Source:** NFR-MNT-02 (Non-Functional Specification v1.5): custom-code scope and quality.
- **Source:** NFR-SEC-D07 and NFR-INT-09 (Non-Functional Specification v1.5): synthetic or masked test data and tenant-free simulated tests.
- **Source:** SIM-TEN-08, SIM-PRN-05 and SIM-ENV-06 (Integration Simulation Specification v1.5): local environment, version-controlled setup and checks on every change.
- **Proposal:** SIM-MCK-14 specifies one-command mock startup but is marked proposed; this feature's one-command local start comes from the F-001 brief, not from adopting SIM-MCK-14 as a binding baseline requirement.

## Governance flags

- **Source:** Automated-decision relevant: No. This feature does not score, rank, profile or record opinions about people (DC-09 @ Data Classification and Privacy Standard v2.4.0).
- **Source:** Privacy impact: No new personal information is collected or processed (DC-06 @ Data Classification and Privacy Standard v2.4.0).
- **Source:** Ring-fencing or sensitivity change: No records or user-facing data surfaces are added (DC-01 and DC-05 @ Data Classification and Privacy Standard v2.4.0).
- **Source:** Australian residency: No cloud resource or external processing is introduced (NFR-ARC-02 @ Non-Functional Specification v1.5; F-001 brief).
- **Source:** Graph permissions: None; no Graph integration is in scope (F-001 brief).
- **Source:** Cost or licensing: No new service, Azure resource or licence is in scope (F-001 brief).
- **Source:** Regulatory overlay: No new sector data or system is introduced (domain-overlay-applicability.md v2.4.0).

## Assumptions

- **Assumption:** The one-command developer tasks are invoked from the repository root.
- **Assumption:** "Start everything locally" means start every runnable placeholder in this foundation; declarative-only areas are included in build validation but are not provisioned or treated as running services.
- **Approved decision:** The local-start command starts the remaining runnable placeholders, then reports failure overall if any runnable placeholder fails to start.
- **Assumption:** The delivery pipeline validates changes only and does not deploy.

## Sources used

| Path or source | Version | SHA-256 (first 12) |
|---|---|---|
| Current task input (F-001-brief) | v1, 2026-11-30 | Not a file |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `32138aa29f9a` |
| `governance/baseline/business-intent.md` | 1.0 | `387784909ee6` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `.specify/templates/spec-template.md` | Unversioned | `3945437fc35c` |
