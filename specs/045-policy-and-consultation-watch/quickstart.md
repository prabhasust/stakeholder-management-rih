# Quickstart: validate F-045 in simulated mode

**Status**: validation guide for after implementation. Nothing here signs in to a tenant, reads a real public source or
deploys. Contracts: `contracts/`; data: `data-model.md`; expected results: the answer key.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0; `npm ci`.
- OI-F045-SVC closed (the Catalogue SYS-006 `acts_as` lists "the policy watch read"). Until then the background
  service refuses to register `policy-watch-read` and scenarios 1, 4 and 6 below cannot run (expected; ADR-F045-01).

## Build the pack and start

```bash
npm run generate          # pack, seeds and answer key (new minor version)
npm run validate
npm run start:local       # mocks, BFF, background service, web app, engine; simulated mode
```

## Scenarios

| # | Do | Expect | Tests |
|---|---|---|---|
| 1 | Trigger a read: scenario `tick` with `job: policy-watch-read`, or wait for the interval | Watch items stored; read position saved; portal mock log has no entry for the read; records-mock log for `MOCK-RECORDS-POLICY-WATCH-PERSONA` shows only the two watch tables | T-READ-01, T-SVC-01 |
| 2 | Sign in as the Network S&E Lead; open `/policy-watch` | List matches the answer key; B4 consultation Open, closes T+21 days | T-LIST-01, T-LIST-02 |
| 3 | Open the B4 consultation; accept the suggested storyline-B issue; reject a suggested person | Issue linked and shown on the issue page; person not suggested again to anyone | T-SUG-01 to T-SUG-03, T-LNK-02 |
| 4 | Lodge a pack submission by hand at the portal mock as the first lodger; record its receipt on B4 | "Submission: Received" with time last checked; change the status at the portal mock and reopen | T-RCP-01, T-RCP-04 |
| 5 | Try `RCPT-123` and a pasted name as receipt ids | Refused before any portal call; input not repeated | T-RCP-05 |
| 6 | Play `tests/scenarios/f045/showcase-step-14.yaml` with `npm run scenario:samples -- --file …` (the engine CLI) | Step 14 passes end to end | T-SHOW-01 |
| 7 | Set the feeds mock to throttled, run a read, clear it, run again | Banner shows the failed read; then every missed item once | T-FLT-01 |
| 8 | As Hub Administrator, add an `.example` address to `policyWatch.approvedSources` | Refused with UI-F045-09; list unchanged; access-log entry | T-SRC-02 |
| 9 | `npm run probe` | The three F-045 doors are probed; Retail-facing and no-role users see nothing | T-PROBE-01, T-FENCE-01 |

## Checks before saying done

```bash
npm run build && npm run lint && npm run type-check && npm test
npx playwright test --config tests/e2e/playwright.config.ts policy-watch-
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

The exact form of the engine command for one scenario file is confirmed by the first scenario task against
`mocks/scenario-engine/cli.ts`.
