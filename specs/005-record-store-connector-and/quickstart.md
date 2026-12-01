# Quickstart: validate F-005 in simulated mode

**Status**: Ready for review (G3). A run guide for the reviewer and the implementer once tasks are built. No tenant, no internet, synthetic data only.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines).
- `openssl` on the PATH (the records mock makes a throw-away TLS certificate at start; DEC-F005-11).
- The branch includes base commit `bdacbb6` (SYS-006 lists `public`; DEC-F005-14) and `d08acd0` (a connector may import `connectors/shared/`; DEC-F005-09). Both came from the base branch `chore/sdd-factory-setup`, which a person has merged into the feature branch (**Observed**: both are ancestors of HEAD); T001 stops implement if they are missing.
- No `CON08_*_URL` for sandbox or live is set. `CON08_MODE` is unset or `simulated`.

## 1. Install and run the checks

```bash
npm ci
npm run build
npm run lint
npm run type-check
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

Expected: every command exits 0.

## 2. Regenerate the pack and seeds

```bash
npm run generate
npm run validate
```

Expected: `data/synthetic/generated/pack.json` has the new `packVersion`; all 24 files in `data/synthetic/seeds/` carry it; `sys-006.json` holds the nine hub-record kinds, reference rows and the two fault fixtures (data-model.md §6). Running `npm run generate` twice gives identical files (T-SEED-01).

## 3. Start all mocks

```bash
npm run start:local
```

Expected within 5 minutes, with the network off: `local-start: mock-control … result=ready` and a ready line for the records mock on `https://127.0.0.1:3443`. A seed from another pack version makes start fail (T-SEED-03).

## 4. Run the feature's tests

```bash
npm test
```

Expected: all suites of F-005 in test-strategy.md pass. P-RATE-01 is F-036's (DEC-F005-05) and is not in this run; the limiter unit test is. T-PAR-01 is run by a person in sandbox mode and is never marked passed by an agent.

## 5. Scenarios a reviewer can check by reading the test output

| Scenario | Test | Look for |
|---|---|---|
| A user in one scope cannot see another scope's record by any route | T-ACC-01 | 20 plants × 2 users × 4 routes, zero leaks |
| A hidden opinion field comes back empty | T-ACC-03 | `null` values; search finds nothing |
| A link to a restricted person is hidden | T-SCP-04 | Link absent for the user without clearance |
| A record's scope or sensitivity cannot be changed after creation | T-SCP-06, T-SCP-07 | `bad_data` naming the field; values unchanged |
| The history and search count of a hidden record reveal nothing | T-ACC-05, T-ACC-06 | `not_found`, never an empty list; `Count` equals the visible hits |
| Throttled, slow and down modes never report an unsaved change as saved | T-FLT-01 to T-FLT-03 | One row or none; never two; no "saved" on failure |
| Live mode is refused | T-MODE-02 | Explicit refusal error |
| One request id end to end | T-RID-01 | Same id in three logs |
| 100 searches | P-SRCH-01 | At least 95 under 5 s, labelled early warning |

## 6. Sandbox (a person, not an agent)

Set `CON08_MODE=sandbox` and `CON08_SANDBOX_URL` in the sandbox environment profile (human-owned `environments/`), and run the contract suite (T-PAR-01). This needs the real solution from DEC-F005-02.

Data model: data-model.md. Contracts: `contracts/`.
