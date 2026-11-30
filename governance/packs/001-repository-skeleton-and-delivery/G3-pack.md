# G3 pack — 001-repository-skeleton-and-delivery — prepared by agent for human review

**Ready for review** — this pack requests a human G3 decision; it does not approve the feature.

## 1. What you are approving

| Artifact | Version | SHA-256 |
|---|---|---|
| `specs/001-repository-skeleton-and-delivery/plan.md` | Draft | `5bf0e70c4cf7` |
| `specs/001-repository-skeleton-and-delivery/research.md` | Draft | `325f73c46881` |
| `specs/001-repository-skeleton-and-delivery/data-model.md` | Draft | `0da8a9181c06` |
| `specs/001-repository-skeleton-and-delivery/quickstart.md` | Draft | `60d489952b23` |
| `specs/001-repository-skeleton-and-delivery/threat-model.md` | Draft | `8a510fff5f04` |
| `specs/001-repository-skeleton-and-delivery/nfr-verification-plan.md` | Draft | `a66cef8caeab` |
| `specs/001-repository-skeleton-and-delivery/test-strategy.md` | Draft | `4114ec4d601c` |
| `specs/001-repository-skeleton-and-delivery/cost-model.md` | Draft | `2f7dc7b1fac1` |
| `specs/001-repository-skeleton-and-delivery/ring-fencing-residency.md` | Draft | `3d19fd078c0f` |
| `specs/001-repository-skeleton-and-delivery/architecture/architecture.md` | Draft | `194b0f094bb7` |
| `specs/001-repository-skeleton-and-delivery/architecture/ADR-001-repository-layout.md` | Proposed | `3e730328b3cd` |
| `specs/001-repository-skeleton-and-delivery/architecture/ADR-002-root-command-tooling.md` | Proposed | `2e029f91704f` |

## 2. Summary

- Selected the approved monorepo layout from SIM section 10.1.
- Kept the existing `.dependency-cruiser.cjs` boundaries unchanged.
- Planned root lint, type-check, test and local-start commands plus push/PR pipeline checks.
- Added no business entity, external interface, real connector, Azure resource or processing outside Australia.
- Produced architecture, threat, NFR, test, cost and residency evidence for G3 review.

## 3. Trace coverage

FR-001 through FR-006 and SC-001 through SC-005 are mapped in `plan.md`. Baseline IDs include NFR-ARC-03, NFR-ARC-05, NFR-ARC-06, NFR-MNT-02, NFR-SEC-D07, NFR-INT-09, SIM-TEN-08 and SIM-ENV-06.

Source gap: exact TypeScript/runtime/tool/package versions are intentionally pending G3 approval. No contract is required for F-001 because it has no external interface.

## 4. Review results

- G2 gate check: passed.
- Baseline check: passed.
- Independent E-review: not run.
- Build/test/lint/typecheck/scan: not run in plan stage.

## 5. Assumptions and open questions

- npm is proposed only; G3 must confirm package tooling or approve ADR-002.
- Runtime, compiler and test runner versions remain `<pin at G3>`.
- GitHub runner cost is not estimated without existing allowance or finance data.

## 6. Changes since G2

F-001 now has plan, research, data-model, quickstart, architecture, threat, NFR, test, cost and residency artifacts.

## 7. Agent self-check

No approved artifact, governance file, approval record or human-owned file was edited. No real data, external service, secret or live mode was used.

## 8. Recommendation

**Recommendation:** Approve G3 after a human reviewer confirms package tooling, runtime pins and residual-risk owners.

Waiting for human decision on G3.
