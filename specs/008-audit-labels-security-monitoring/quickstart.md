# Quickstart: validate F-008 in simulated mode

Runs on a developer machine or the CI runner with no tenant and no internet. Everything is synthetic.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` `engines`); `npm ci` already run from the approved lock file.
- The branch includes the base-branch catalogue change for SYS-010 (OD-5).
- The simulation settings file: `export SRIH_SECURITY_SETTINGS=infra/profiles/proposed/security-settings.simulation.json` (placeholders; research R-15).

## 1. Build the pack additions and the SYS-010 seed

```bash
npm run generate
npm run validate
```

Expected: `data/synthetic/seeds/sys-010.json` holds 31 audit events and the document labels with scope, sensitivity, responsible person and permitted viewers; `data/synthetic/inputs/` holds the SYS-011 and SYS-012 test inputs; `data/synthetic/answer-key/faults.json` lists 6 fault fixtures. Running both commands twice gives identical files (TS-PACK-09). Counts: `tests/unit/f008-pack.test.ts` (TS-PACK-07).

## 2. Start the mocks

```bash
npm run start:local
```

Expected within 300 seconds: one `result=ready` line for the mock-control server and one for each of `sys-010`, `sys-011`, `sys-012` (TS-MOCK-06). Each mock's status (`GET …/siem/status`, `…/pam/status`, `…/m365/status`) states its own version and the interface it copies (TS-MOCK-07). Contracts: `contracts/*.openapi.yaml`.

## 3. Run the scenarios

```bash
npx vitest run tests/integration/elevation-lifecycle.test.ts   # US1: request to end, refusals, lapse, removal failure, monitor outage
npx vitest run tests/integration/access-report.test.ts         # US1-11, US1-17
npx vitest run tests/unit/siem-rules                           # US2-5 to US2-7, US2-12
npx vitest run tests/integration/security-event-dispatch.test.ts  # US2-1 to US2-4, US2-11
npx vitest run tests/integration/audit-labels.test.ts          # US3
npx vitest run tests/integration/connector-faults.test.ts      # US4-8 to US4-12 for all three connectors
```

Expected outcomes are the pass criteria in `test-strategy.md`. Key ones: a 60-minute request approved at minute 50 is active from 50 to 110, and approvals at 60 or 61 give no access, even with the mock's approval check off (US1-15); with the monitoring mock down for 30 minutes, the received count equals the sent count (SC-002); each alert rule fires on its positive case and not on its negatives (SC-003).

## 4. Full checks before reporting a task done

```bash
npm run build && npm run lint && npm run type-check && npm test
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

## 5. Sandbox (a person, not an agent)

A person sets CON-12's mode to `sandbox` for the simulation tenant and runs the CON-12 contract tests (TS-SBX-01). Results must equal step 3 (NFR-004). CON-13 and CON-14 have no sandbox.
