# Independent review: tasks gate

Pass: 2

Blocking findings: 1

## Blocking
- `specs/003-synthetic-data-pack-and/tasks.md`, Phase 5, lines 99-104: Prior finding for `SIM-CON-08` is not fixed. The scope boundary defers per-connector fault, data-class and request-identifier tests, and T046-T048 do not name all five fault modes (down, slow, throttled, bad data and duplicate), a data-class filter test, or request-identifier propagation for every qualified connector. Fix: Remove this feature-level exclusion and add a task matrix or named fail-first tasks covering each qualified connector, all five fault modes, data-class filtering and request-identifier propagation, or establish an approved baseline-owned deferral for the named scope before G4.

## Worth fixing
- None. The earlier FR-021 and FR-006 worth-fixing items are now addressed by T042 and T019 respectively.

## Checked and found sound
- Prior C1 finding: fixed. `analysis.md`, lines 11-15 and `governance/baseline/BASELINE-MANIFEST.md`, decision 4, record WVR-002 and the approved build-time, repository-only AI process.
- Prior SC-004 finding: fixed. `tasks.md`, line 50 adds T020 with reconciliation of every source-defined pack volume and distribution and failure beyond 5%.
- Prior FR-014 finding: fixed. `tasks.md`, line 79 gives T035 named positive and negative filter-plant assertions and catalogue-wide coverage.
- Prior FR-023 finding: fixed. `tasks.md`, line 80 gives T036 fail-first completeness and exclusion assertions; T049 and T051 add isolation and payload-free audit coverage.
- `analysis.md`, lines 54-57: the current critical count is 0 and the 35 applicable requirements have task coverage, with FR-021 explicitly deferred.
- `tasks.md`, lines 9-116: test tasks precede implementation tasks for determinism, safety, pack review, seed derivation and mock loading.
- `tasks.md`, lines 101-104: mock fixture, contract, ring-fencing and catalogue reconciliation work is represented.
- `tasks.md`, lines 118-160: setup, foundation, user-story, mock and polish dependencies remain ordered and parallel tasks map to the task list.
