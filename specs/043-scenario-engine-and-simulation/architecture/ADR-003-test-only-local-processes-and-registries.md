# ADR-003: Engine, probe and proxy as test-only local processes, reached through registries

**Status**: Proposed; PD-08 (option A) and PD-11 (option A) were decided on 2026-12-01 and ADR-003 follows them. Approved with G3 | **Date**: 2026-12-01 | **Feature**: F-043 | **Related decisions**: PD-08, PD-11

## Context

The engine, the probe and the proxy must never ship to a client (FR-029, NFR-006, SIM-PRN-13), must run from the one start command with no tenant (FR-030), and must play into targets that later features build (A-02, Clarification Q2). The repository already forbids product code from importing `mocks/` (`.dependency-cruiser.cjs`, rule `product-code-never-imports-mocks`).

## Decision

- Place the three parts under `mocks/` (`scenario-engine/`, `ring-fence-probe/`, `direct-call-proxy/`) and run them as loopback Node.js processes started by `scripts/start-local.ts`. Use `node:http`; add no server or proxy library.
- Build no separate government service: the government side is event rules in the engine that play into the target mocks as invented officials (FR-019 to FR-022).
- Reach every target a later feature owns through a plain registry that feature fills in: intake handlers (`mocks/shared/engine-intake-registry.ts`), user actions (`mocks/scenario-engine/user-actions.ts`), expectation checkers (`mocks/scenario-engine/expectation-checkers.ts`), job triggers (in `target-map.ts`) and probe door adapters (`mocks/ring-fence-probe/door-registry.ts`). A missing entry gives `target-not-present`, `not-checked` or `not-tested`, never a silent skip.
- Offer two target profiles, `local` and `test-only-target`, chosen when a run starts, so one scenario file proves each event type now and its real target later.

## Consequences

- F-043 is complete in wave W1; each later feature adds a few lines to a registry and one sample scenario.
- Until those features land, the `local` profile reports `incomplete`; the pipeline gates on the `test-only-target` profile (PD-11) and F-036 moves the gate.
- The registries are the cross-feature interface; their shapes are fixed by the contracts and `data-model.md`.

## Alternatives considered

| Option | Why not chosen |
|---|---|
| F-043 builds intake and door adapters for every target now | Changes other features' mocks and guesses interfaces not yet contracted (Q2 option B, rejected at G2) |
| A government apps service of its own | No requirement needs it; SIM 5.5 simulates the government side through the mail, calendar, Teams, portal and directory mocks |
| Top-level `scenarios/` and `proxy/` folders as in SIM 10.1 | SIM 10.1 describes a separate simulation repository marked "[Confirm: one repository or two]"; this repository uses the F-001 layout |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `.dependency-cruiser.cjs` | As on branch | `665149f08819` |
| `docs/architecture/architecture.md` | Before F-043 update | `967b5bfe5500` |
