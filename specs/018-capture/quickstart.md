# Quickstart — F-018 Capture (validation guide)

Run in simulated mode, with no tenant. Contracts: [`contracts/capture-bff.openapi.yaml`](./contracts/capture-bff.openapi.yaml),
[`contracts/capture-ports.md`](./contracts/capture-ports.md), [`contracts/capture-screens-ui.md`](./contracts/capture-screens-ui.md).
Data: [`data-model.md`](./data-model.md). Tests: [`test-strategy.md`](./test-strategy.md).

## Prerequisites

Node.js 24.18.0 and npm 11.16.0; a checkout of `sdd/F-018`; no network needed after `npm ci`.

## Steps and expected outcomes

| Step | Command | Expected |
|---|---|---|
| 1 Install | `npm ci` | completes |
| 2 Build the pack | `npm run generate`, `npm run validate`, `npm run reconcile` | pack 2.13.0; capture answer key written; validation and reconciliation pass |
| 3 Contract check | `npx vitest run tests/contract/capture-bff-contract.test.ts tests/contract/capture-answer-key-schema.test.ts` | passes (TS-01) |
| 4 Start everything | `npm run start:local` | all parts ready; `/capture-inbox` opens for a seeded engager; the profile page says calendar matching is not switched on (DEC-F018-27) |
| 5 Scenarios (IT-07 to IT-10, IT-114, IT-122) | `npx vitest run tests/integration/capture-scenarios.test.ts` | the test starts the system with the matching test switch on and plays the six files; IT-07: engager01 gets one item within 30 simulated minutes, engager07 none; every report passes |
| 6 Shipped default and many files | `npx vitest run tests/system/capture-matching-not-switched-on.test.ts tests/integration/capture-many-attachments.test.ts` | no calendar read while not switched on; 250 files stored once each |
| 7 Tests | `npm test` (on a loaded machine `npx vitest run --maxWorkers=3`), `npm run lint`, `npm run type-check` | pass |
| 8 Access probe | `npm run probe` | 0 rows outside scope or owner on capture doors |
| 9 Browser suites | `npm run test:e2e` | capture specs pass |
| 10 Pictures | `npm run test:e2e:shots-capture` | pictures CAP-01 to CAP-18 in `specs/018-capture/evidence/pictures/`; compare with design-system §12.3 in `comparison.md` |
| 11 Quick speed | `npm run test:perf:capture` | inbox p95 < 3 s over 20 loads |
| 12 Bundle budget | `npx vitest run tests/performance/bundle-size.test.ts` | within F-010's budget |
| 13 Packages | `npm run package:teams-app`; `npm run package:outlook-add-in` (only if DEC-F018-13 is approved) | `dist/teams-app/` (and `dist/outlook-add-in/manifest.xml`) written; nothing deployed |

## Try it by hand (simulated)

1. Sign in as a seeded engager; open Profile ("Your profile"): calendar matching says it is not switched on.
2. Open the capture inbox and a seeded meeting item; give each person a role; choose who can see it and the
   sensitivity; "Confirm and save".
3. Add notes from "Add notes"; the type is empty for you to choose; dismiss the item; it leaves the inbox.
4. Sign in as an Executive: no capture inbox, and every capture door answers 403.

## Sandbox (a person)

Load the Outlook add-in and the Teams app package in the UST simulation tenant, after OI-01, OI-02 and OI-F017-03; check
the **[Confirm]** items of DEC-F018-19.
