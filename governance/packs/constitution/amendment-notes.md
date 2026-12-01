# Constitution Amendment Notes — F-002 Replanning

**Decision:** No constitution amendment.

## Evidence reviewed

- `specs/002-connector-framework-and-mock/spec.md`
- `specs/002-connector-framework-and-mock/plan.md`
- `specs/002-connector-framework-and-mock/tasks.md`
- `specs/002-connector-framework-and-mock/analysis.md`
- `implementation-notes.md`

## Why no amendment is earned

F-002 established a shared connector framework and an isolated local mock framework.
The implemented decisions remain within existing constitution principles:

- P1 covers traceability and test evidence.
- P3 covers the smallest approved solution and shared framework boundaries.
- P4 and P18 cover connector/mock boundaries and simulated-mode behaviour.
- P6 covers identity and credential handling.
- P7 and P9 cover access-copy limits and Australian/local residency.
- P10 covers test-first behaviour and synthetic data.
- P17 covers updated architecture and ADR evidence.
- P20 covers the absence of a new persistent authoritative record store.

The F-002 specification and planning review required several corrections before
implementation, including identity boundaries, fixture-backed reliability values,
visible simulated limitations, and an end-to-end simulated connector-to-mock test.
The implementation added tests before code and resolved the analysis findings.
These are feature-specific completeness corrections, not evidence of a recurring
governance failure or a principle that proved wrong or unworkable.

No `## Phase N: Convergence` section is present in F-002 `tasks.md`. The merge is
therefore also not evidence of a convergence-discovered repeated implementation
miss. F-002 adds no shared product rule beyond the existing non-negotiables.

The default no-change outcome applies. `.specify/memory/constitution.md` remains
unchanged, and `governance/packs/constitution/constitution.draft.md` remains
unchanged.
