# Quickstart: validate F-012 end to end (simulated mode)

**Plan**: [plan.md](./plan.md) | **Tests**: [test-strategy.md](./test-strategy.md) | **Contracts**: [contracts/](./contracts/)

No tenant, no internet, synthetic data only.

## Prerequisites
- Node.js `24.18.0`, npm `11.16.0`.
- `npm ci` once.
- Settings for simulated mode. The default in `services/background/src/settings.ts` is the safe one: with no environment profile, `JOB_TRIGGER_RULE=client`. The simulated start script sets the simulation profile explicitly and passes the mock-token verifier from `tests/stand-ins/` to `main.ts`: `ENVIRONMENT_PROFILE=simulation`, `JOB_TRIGGER_RULE=simulation`, `CON09_MODE=simulated`, `CON09_BASE_URL=http://127.0.0.1:3007`, `FLOWS_MOCK_PORT=3007`, `JOB_CONTROL_PORT=3100`.
- Target limits: the real values are open with the catalogue owner until sandbox mode (DEC-F012-01), so simulated runs read `tests/fixtures/con-09-test-limits.json` (test only).

## 1. Build and check

```bash
npm run build
npm run lint
npm run type-check
npm test
```
Expected: all pass. `npm test` includes `tests/security/` (the security scan for this repository).

## 2. Rebuild the pack and the flows seed

```bash
npm run generate
npm run validate
```
Expected: `data/synthetic/seeds/sys-007.json` holds six `flow-run` records and two fault fixtures (also listed in `data/synthetic/faults.yaml`); every existing seed is re-derived from pack version `1.1.0` with its `records` unchanged, and every mock still starts. Other features in flight also extend the generator, so run `npm run generate` and `npm run validate` again after rebasing onto the base branch. Running `npm run generate` twice gives identical files (TS-34 to TS-37).

## 3. Start the mocks and the background service

```bash
npm run start:local          # all mocks, including the flows mock; prints result=ready within 5 minutes
npm run start:background     # the background service on 127.0.0.1:3100 (simulation profile, mock-token verifier)
```
`npm run start:background` runs `scripts/start-background-simulated.ts`, which is outside the service package. The service itself (`services/background/src/main.ts`) takes the verifier as a required argument and refuses to start under a client-environment profile with the mock-token verifier or the `simulation` rule (TS-39).

## 4. Scenarios to observe

| Scenario | How | Expected | Test |
|---|---|---|---|
| Manual trigger (tick) | `POST /v1/jobs/synthetic-test-job/runs` with a test-runner mock token and an `Idempotency-Key` | 202; run history entry `startedBy: manual`, `outcome: succeeded` | TS-02 |
| Flow start and status (IT-110) | Synthetic test job starts `synthetic-reminder-flow` through CON-09 | One new run in the flows mock; status read | TS-20 |
| Fault modes | Set each fault on the flows mock run through the F-002 mock-control API (`PUT /v1/mock-runs/{runId}/fault`) and trigger the job | `down` → items wait; `slow` → `timeout`; `throttled` → wait ≥ 30 s; `bad_data` → held aside; `duplicate` → one run | TS-22, TS-08 to TS-12 |
| Held-aside actions | `POST /v1/held-aside-items/{itemRef}/send-back` and `/discard` | As TS-14 | TS-14 |
| Nothing leaves | Run the full simulated test | No outside item; refusals counted | TS-17 |

Contract details: `contracts/job-control.openapi.yaml`, `contracts/power-automate-flows.openapi.yaml`.

## 5. Runs a person does (sandbox; not by the agent)
- Confirm the copied Power Automate interface against the vendor's documentation before sandbox mode (OI-02, carried to F-036).
- SC-005 and the real request limit and time limit values (DEC-F012-01).
- CON-09 contract tests against Evo-Sim with `CON09_MODE=sandbox` (TS-26, IT-40, IT-115).
- Request usage report for NFR-PERF-10.
- IT-77 sandbox leg.
- With F-011: durable restart (DEC-F012-02).

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `package.json` (scripts, engines) | F-003 merged | `ba49df9f2c24` |
| `specs/012-background-service-and-scheduled/spec.md` | G2-approved | `c5c7fc6d6cfa` |
| `specs/002-connector-framework-and-mock/contracts/mock-control.openapi.yaml` | 1.0.0 | `1f87cc543ed0` |
