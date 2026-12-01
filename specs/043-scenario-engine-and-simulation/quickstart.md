# Quickstart: Scenario Engine and Simulation Support

How to prove F-043 works end to end once it is built. Commands and expected results only; behaviour details are in [plan.md](./plan.md), [data-model.md](./data-model.md) and [contracts/](./contracts/).

All results are from environment mode `simulated`: **early warning, not evidence**.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0; `npm ci` done.
- No tenant, no internet needed. Nothing in `mocks/simulation-settings/sim-local.json` points outside `127.0.0.1`.
- Pack regenerated with the F-043 additions: `npm run generate && npm run validate` (pack `srih-local-pack`, version as `data/synthetic/config/pack.json` holds it, 2.1.0 today).

## 1. Start everything (Story 5, FR-030)

```text
npm run start:local
```

Expected: one line per part — `mock-control`, `test-only-target`, `scenario-engine`, `government-side`, `ring-fence-probe`, `direct-call-proxy` — each `result=ready`, then `local-start: elapsed-seconds=<n>`. If any part fails, that line says `result=failure` and the command exits 1.

## 2. Play one sample per event type against the test-only target (Story 1, SC-001)

```text
npm run scenario:samples -- --profile test-only-target
```

Expected: 14 runs (12 event types, 1 probe, 1 proxy), each `result=pass`; exit code 0. This command, and `npm run scenario:reference-week`, set a simulated today (Sunday 23:59 and Monday 09:00) so the week-relative times in the files resolve the same way on every day it is run (CR-F043-06). Reports in `.sim-output/<runId>/run-report.json`, each with `marker: "SIMULATED DATA"` and `evidenceLabel: "early warning, not evidence"`.

## 3. Same samples against the real targets (early warning)

```text
npm run scenario:samples -- --profile local
```

Expected today: runs whose target mock has no intake yet report events `target-not-present` and the run `incomplete`; exit code 1. `fault.set` samples against seeded mocks play. This changes as each target's feature lands.

## 4. Refusals before anything plays (FR-003, FR-017)

```text
npm run scenario -- --scenario samples/mail-send --environment sandbox
npx vitest run tests/unit/scenario-validator.test.ts
```

Expected: the first command is refused with `environment_mode_refused`; no run is created and nothing is contacted. The validator tests show one refused file per refusal rule, each naming the failing step. Invalid scenario files are kept as test fixtures under `tests/fixtures/f043/invalid-scenarios/`, outside `tests/scenarios/`, so every file under `tests/scenarios/` stays valid (SC-007).

## 5. Step through a scenario (FR-004)

```text
npm run scenario -- --scenario samples/calendar-invite --timing step --profile test-only-target
```

Expected: nothing plays until Enter is pressed; each Enter plays exactly one step; the report names timing mode `step`.

## 6. Run the probe (Story 2)

```text
npm run probe -- --profile test-only-target
npm run probe -- --profile local
```

Expected: test-only profile → 28 attempts (24 reads at the six read doors, 4 unsigned webhook deliveries) all `refused`; each of the 24 read-door refusals (a 403, a 404 or an empty result with no item content) matched to an `access.denied` event; the webhook deliveries refused with `webhookEventMatch: not-applicable`; canary check `run`; result `pass`. Local profile → doors without an adapter `not-tested`, logging check `not-run` (no security monitoring mock yet), canary check `not-run` (no canary list until F-048), result `incomplete`. Searching `.sim-output/` for any canary phrase finds nothing. The 14 of 14 sample result in step 2 holds on the test-only target only: the probe attempt does not pass on the local profile until the door features build their refusals. A probe result of `fail` or `incomplete` always stops a run passing, whatever a scenario expects (CR-F043-03).

## 7. Proxy faults (Story 4)

```text
npm run scenario -- --scenario samples/proxy-faults --timing fast --profile test-only-target
```

Expected: pass-through unchanged with no fault, then `503`, then `429` with `Retry-After: 30`, then a reply after 10 seconds, each for calls that carry the run's `x-scenario-run-id` header; a call without it, or with another run's identifier, passes through unchanged; a call to an unlisted service gets `403 not_on_direct_call_list`; result `pass`.

## 8. Reset (FR-015)

Reset the last run through the engine API (`POST /v1/scenario-runs/{runId}/reset` with the control token from `.sim-output/simulation-control-token`). Expected: `204`; every mock run it used is back at seed, faults `none`, this run's proxy fault entry removed (other runs' entries untouched).

## Quality gate

```text
npm run build && npm test && npm run lint && npm run type-check
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, amended at plan feedback 1 | `cd55dda472ea` |
| `package.json` | As on branch | `ba49df9f2c24` |
| `scripts/start-local.ts` | As merged | `58354993d616` |
