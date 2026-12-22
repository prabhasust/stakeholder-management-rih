# Mock Framework

The shared mock framework is test-only code. It loads the mock-control
OpenAPI contract, keeps state in memory per run, loads synthetic seeds and
provides fixed persona credentials, payload-free status and the five fault modes.

The framework does not deploy to a client and accepts no real credential or
real business data. Start everything with `npm run start:local`.

## F-043: scenario engine and simulation

Three test-only folders sit beside `shared/`. Nothing that ships may import them (the `product-code-never-imports-mocks`
rule covers all of `mocks/`). Everything runs on loopback, with synthetic data, in environment mode `simulated` only.
Results are early warning, never evidence.

| Folder | What it is |
|---|---|
| `scenario-engine/` | Reads a YAML scenario, refuses a bad one before anything plays, plays the 12 event types in `live`, `fast` or `step` timing mode, logs each event and writes a run report. Includes the government side (invented officials in `gov-sim.example`) and the test-only target. |
| `ring-fence-probe/` | The retail-side probe: 4 identities by 7 doors, 28 attempts. Early warning that every door refuses a retail-facing identity. |
| `direct-call-proxy/` | A loopback proxy on the route of each direct call from the web app. Passes calls through, or injects `error`, `throttled` or `slow`, per scenario run. |
| `simulation-settings/` | `sim-local.json`: every address is loopback, the direct-call list is empty by default, and no credential is stored. |

### Registries other features fill in

A feature that builds a mock registers what the mock does, in one known place. Until it does, the engine reports "target not present".

| Registry | File | Who fills it |
|---|---|---|
| Engine intake, by system and event type | `shared/engine-intake-registry.ts` | Each target mock's feature: F-004, F-008, F-012, F-017, F-032, F-037 |
| Door adapters, by door | `ring-fence-probe/door-registry.ts` | Each door's feature: records, documents, backend-for-frontend, assistant, reports, connectors, webhook |
| Expectation checkers, by kind | `scenario-engine/expectation-checkers.ts` | F-018 (`capture_item_for`, `no_capture_item_for`), F-008 (`siem_event`) |
| Scheduled jobs a `tick` can run | `scenario-engine/target-map.ts` | F-012 |
| User actions | `scenario-engine/user-actions.ts` | The feature that adds the action |

### Commands

| Command | What it does |
|---|---|
| `npm run scenario -- --scenario samples/mail-send --timing fast --profile test-only-target` | Plays one scenario. Exit 0 only on `pass`. |
| `npm run scenario -- --scenario samples/calendar-invite --timing step` | Step timing mode: press Enter to play each step. |
| `npm run scenario:samples -- --profile test-only-target` | Plays all 14 samples. Exit 1 on any `fail` or `incomplete`. This is the pipeline job. |
| `npm run scenario:reference-week` | The opt-in 60-event week for NFR-001: about 30 real minutes. |
| `npm run probe -- --profile test-only-target` | Runs the probe on its own. |
| `npm run generate` then `npm run validate` | Rebuilds the synthetic pack, including the simulation cast. |

The `test-only-target` profile sends every event to the test-only target, so every sample can pass today. The `local`
profile sends each event to the mock that will receive it, so most samples are `incomplete` until those mocks have an intake.
Run logs and reports go to `.sim-output/`, which is git-ignored; the control credential is the file `.sim-output/simulation-control-token`.
## Backend mocks (F-008)

| Mock | Stands in for | Specification | State |
|---|---|---|---|
| `sys-011-security-monitoring` | SYS-011 (CON-13) | [`sys-011-security-monitoring/SPEC.md`](sys-011-security-monitoring/SPEC.md) | Built; no seed |
| `sys-012-privileged-access` | SYS-012 (CON-14) | [`sys-012-privileged-access/SPEC.md`](sys-012-privileged-access/SPEC.md) | Built; no seed |
| `sys-010-audit-labels` | SYS-010 (CON-12) | not written yet | **Held**, not built (OD-2, OD-3) |

The two built mocks are mounted on the shared server through the backend router
(`mountSecurityMonitoringMock`, `mountPrivilegedAccessMock`) and are used by the
tests. `npm run start:local` does **not** yet mount them (task T099 is not done).

## Public source mocks (F-037)

| Mock | Stands in for | Specification | State |
|---|---|---|---|
| `sys-013-public-feeds` | SYS-013 (CON-15): directory changes, policy items, open consultations | [feeds mock specification](../specs/037-public-feeds-and-consultation/mock-specifications/feeds-mock.md) | Built; seed `sys-013`; port 3452 when started (the start part is not built yet, T027) |
| `sys-023-consultation-portal` | SYS-023 (CON-16): lodge a submission, read its receipt | [portal mock specification](../specs/037-public-feeds-and-consultation/mock-specifications/portal-mock.md) | Built; seed `sys-023`; port 3450 when started (the start part is not built yet, T027) |

Each has its own loopback listener, request log (names only) and five fault modes, and accepts only a credential issued on
a run of its own seed. Only the reading connector's fixed service identity reads; the portal lodges only for a seeded hub
user, and refuses every other identity. Tests start both on free ports (`tests/helpers/public-sources-harness.ts`). Their
engine intakes are registered by `startSimulationEnvironment`: the engine plays a directory change, a consultation or a
lodging into its own run, and `ScenarioRun.connectorAccess()` gives a connector a credential for that run. The environment
does not yet make the two mocks (T026), so the F-043 samples for these two systems are not yet `pass` in the `local` profile.

**Used by F-045.** The watch read job reads the feeds mock (`playPolicyPublish` adds a consultation, and the fault modes `down`, `slow`, `throttled`,
`bad_data` and `duplicate` are what the failure tests use); the BFF reads receipts at the portal mock, whose `PUT /gov/submissions/{id}/status` (the test
persona) moves a status forward the way a person at the portal would. The records mock (CON-08) holds the five watch tables and the watch persona's rules
(RS-W1 to RS-W6). A mock applies a copy of the access rules: it is early warning, never proof (NFR-INT-11).

## Messaging mock (F-040)

| Mock | Stands in for | Specification | State |
|---|---|---|---|
| `azure-integration` | SYS-020 (CON-22) | [`azure-integration/SPEC.md`](azure-integration/SPEC.md) | Built; seeded; started by `npm run start:local` on `https://127.0.0.1:3451` |
