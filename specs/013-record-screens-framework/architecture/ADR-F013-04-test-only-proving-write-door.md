# ADR-F013-04 — A test-only proving door for the form and save conventions

- **Status**: Proposed; decision **DEC-F013-01**, owners product owner and security lead (WVR-001), by G3
- **Requirements**: FR-022 to FR-028, Story 4 scenarios 2 to 12, G2 decision Q2 option (a), constitution P7, P10

## Context

G2 decided: no generic write door; F-006's scope-change door is not the proving ground; Story 4 scenarios 9 and 11
are proved through the started system's records mock at the backend-for-frontend level and recorded as a P10 gap
carried to F-014. No merged door edits an ordinary field or links several records (Observed: F-006's scope change
refuses every caller until F-049, CR-F006-04).

## Options

1. **Test-only proving door** in `tests/stand-ins/framework-write-door.ts`, mounted in the started backend only by
   the shared helper with `{ provingWriteDoor: true }` and `SRIH_TEST_HARNESS=1`, through a `testRoutes` option of
   `createBackendServer` that the server refuses outside simulated mode or without that marker. It calls F-005's
   `updateRecord` and `associate` as the signed-in user through F-006's access request, with F-006's
   `createIdempotentReplies` (decide before replay).
2. Component tests only, with a stubbed fetch.
3. A product write door behind a setting.

## Decision (proposed)

Option 1. The form's saves then pass the real backend steps, CON-08 and the records mock in each fault mode
(down, slow 10 s, throttled 429, bad data), and the mock's request log counts the calls (SC-005). It is reported as
**GAP-F013-01**, never as done: F-014's first write door repeats Story 4 scenarios 2 to 11 through its own door.

## Consequences

- Option 2 does not reach the records mock's fault modes, weaker than G2 asks. Option 3 is a generic write door,
  refused by G2 (FR-028).
- Risk: a test route reaching a deployable build. Controls: the module lives under `tests/`; a layout test fails if
  `services/`, `apps/` or `scripts/start-local.ts` imports it; `createBackendServer` refuses `testRoutes` unless the
  profile mode is `simulated` and `SRIH_TEST_HARNESS=1`; the door inventory checks the command's system has no
  `/api/test/` path (threat T-08, TS-30).
