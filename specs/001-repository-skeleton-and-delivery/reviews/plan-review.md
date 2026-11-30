# Independent review: plan gate

Spec change: `spec.md` sections Clarifications, FR-005 and SC-003 now record approved decisions that every branch push and pull request update triggers the pipeline, and that local start continues after a runnable-placeholder failure before reporting overall failure. `check_gate.py --gate G2 --feature F-001 --no-chain` reports G2 STALE until the product owner re-approves the current spec or a change request is raised; this is the expected plan-gate re-approval, not a separate earlier-gate failure.

Blocking findings: 1

## Blocking
- `specs/001-repository-skeleton-and-delivery/architecture/architecture.md` and `docs/architecture/architecture.md`, architecture views: the design has repository context/container information but no sequence view showing the local-start or pipeline-check execution paths. Fix: add text sequence diagrams for local start and for branch/PR pipeline execution, including failure and non-success outcomes, before G3 approval.

## Worth fixing
- `specs/001-repository-skeleton-and-delivery/plan.md`, Constitution Check: the section uses narrative P1/P3/P4/P5/P6-P9/P10/P18/P20 labels, but does not show the gate-control `GTE-*` findings required for a complete gate constitution check. Fix: add explicit gate-control IDs and evidence for the applicable checks, or state why each absent gate control is not applicable.
- `specs/001-repository-skeleton-and-delivery/cost-model.md`, cost evidence: the estimate records package licences and runner consumption as G3 questions but does not identify the package licence allow-list check or a measured runner usage ceiling. Fix: at G3 record the selected package licences and the approved runner-cost/usage basis, or retain an explicit zero-cost result only when that can be evidenced.

## Checked and found sound
- `specs/001-repository-skeleton-and-delivery/spec.md`, FR-001 through FR-006 and SC-001 through SC-005: requirement coverage and the exclusions for business behavior, real connectors and Azure resources are consistent in the plan.
- `specs/001-repository-skeleton-and-delivery/plan.md`, Architecture boundaries and integration decisions: the layout follows SIM section 10.1 and `.dependency-cruiser.cjs`; no integration touchpoint, SYS/CON entry or direct call is introduced.
- `specs/001-repository-skeleton-and-delivery/architecture/ADR-001-repository-layout.md`: the layout ADR has approved alternatives, a selected decision and a reversal method.
- `specs/001-repository-skeleton-and-delivery/architecture/ADR-002-root-command-tooling.md`: the tooling ADR presents npm, Make, shell and separate-area tools and correctly defers exact pins to G3.
- `specs/001-repository-skeleton-and-delivery/threat-model.md`: TM-001 through TM-008 cover credentials, pipeline triggers, mock leakage, import boundaries, synthetic data, failed status, merge protection and fork access with testable controls.
- `specs/001-repository-skeleton-and-delivery/test-strategy.md`: acceptance tests cover partial local start, pipeline non-success states, merge protection, fork isolation and repeated pipeline events.
- `specs/001-repository-skeleton-and-delivery/ring-fencing-residency.md`, `plan.md` and `docs/architecture/architecture.md`: no business record, external processing or Australian-residency-sensitive hub data is introduced.
- `governance/approvals/project/G0.yaml` and `G1.yaml`, plus `governance/approvals/001-repository-skeleton-and-delivery/G2.yaml`: relied on existing approval records rather than re-opening earlier gates.
- `python3 governance/scripts/check_gate.py --baseline`: baseline hashes passed.
- `python3 governance/scripts/check_gate.py --gate G2 --feature F-001 --no-chain`: correctly reports G2 stale after approved spec clarification changes.
