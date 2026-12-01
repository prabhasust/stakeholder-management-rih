# Research

## Decision: Repository layout

- **Decision:** Follow the SIM section 10.1 and standards layout with `apps/web`, `services/bff`, `services/background`, `connectors`, `mocks`, `contracts`, `infra`, `data` and `tests`.
- **Rationale:** This is the approved baseline layout and keeps later features in stable locations.
- **Alternatives considered:** An application-only layout was rejected because it would drift from the approved architecture.

## Decision: Local task runner

- **Decision:** Use root `lint`, `type-check`, `test` and `start:local` commands.
- **Rationale:** One command per common task is directly verifiable and supports later work.
- **Alternatives considered:** Separate scripts were rejected as less discoverable; exact tooling remains for G3.

## Decision: Pipeline

- **Decision:** Run build, lint, type-check and test on every branch push and pull request update.
- **Rationale:** This implements the approved clarification and FR-005.
- **Alternatives considered:** Default-branch-only pushes and PR-only triggers were rejected.

## Decision: Non-success and merge protection

- **Decision:** Cancelled, skipped, timed-out and unable-to-start checks are not successful, and required checks block merge.
- **Rationale:** CHK019 and CHK020 require visible non-success states and merge protection.
- **Alternatives considered:** Trusting runner defaults or allowing merge on a non-success state was rejected.

## Decision: Fork and untrusted branches

- **Decision:** Fork and untrusted-branch jobs are secret-free and read-only.
- **Rationale:** CHK021 keeps F-001 tenant-free and prevents privilege exposure.
- **Alternatives considered:** Secret-enabled fork workflows were rejected.

## Decision: Placeholder behavior

- **Decision:** Attempt every runnable placeholder, continue after failure and exit non-zero overall.
- **Rationale:** It follows the approved clarification and exposes partial startup accurately.
- **Alternatives considered:** Fail-fast startup was rejected.

## Decision: External interfaces

- **Decision:** Add no contract for F-001.
- **Rationale:** FR-006 excludes real connectors and external systems.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/spec.md` | Draft | `85e9c1a6e136` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `.dependency-cruiser.cjs` | local | `d65a0cdca8a1` |
