# ADR-F013-01 — One definition of the started system for the command and the test helper

- **Status**: Proposed (F-013 plan; a person accepts at G3)
- **Requirements**: FR-001 to FR-007, constitution 1.4.0 P3 and P10, G1 approval 2026-12-04 decision 1

## Context

`scripts/start-local.ts` holds three starts that overlap and drift (Observed): `startLocalMockSuite`,
`startLocalSuite` (F-004) and `startLocalSimulation` (F-043), with two mock-control services and two run managers.
The background service and the web app are started by separate commands; F-008's elevation routes are not mounted on
the started backend. Tests start parts by hand in several helpers. W1 found the result late (F-006 T120, F-007 T098).

## Options

1. **One ordered list of parts, one start function, two callers** (command and helper) that differ only in options.
2. Keep the three functions and have the helper call all of them.
3. An external process manager or container compose file.

## Decision

Option 1. `scripts/local-system/system-definition.ts` lists the parts; `scripts/local-system/start-system.ts`
starts them, checks readiness, writes result lines and stops all on failure. The command passes settings ports; the
helper (`tests/helpers/started-system.ts`) passes free ports. One `MockRunManager` serves every mock, so one reset
returns all of them to their seeds. The web app is started through Vite's JavaScript API (the pinned `vite` 7.3.8
devDependency): no new package.

## Consequences

- A merged feature adds a part or a door by one line in the definition or in `served-contracts.ts`; the door
  inventory fails until it is wired (FR-003).
- FR-004 applies to every test that needs the running system (G3 item 2). The eight files that start parts by hand
  today move onto `startSystem()`, keeping what each asserts: `tests/security/start-token.test.ts`,
  `tests/integration/local-start.test.ts`, `local-start-f008.test.ts`, `local-start-simulation.test.ts`,
  `local-start-simulation-failure.test.ts`, `access-started-backend.test.ts`, `start-background.test.ts` and
  `tests/e2e/global-setup.ts`. A guard test (TS-39) fails if any test imports `startLocalMockSuite`,
  `startLocalSuite`, `startLocalSimulation` or `startBackgroundSimulated`. A test that runs the command itself as a
  process (for example `local-start-failure.test.ts`) is testing the command, not starting parts by hand, and stays.
- Option 2 was rejected because it keeps two run managers (reset cannot reach every mock) and three code paths.
  Option 3 was rejected: a new tool on the radar, and tests would lose in-process access to addresses and credentials.
