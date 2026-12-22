# Quickstart: validate the assistant interface for other assistants (F-029)

Simulated mode only. No tenant and no internet are needed. Contract: `contracts/assistant-interface.openapi.yaml`. Values: `data-model.md`. Tests: `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0.
- `npm ci`.

## 1. Build the pack and the seeds

```bash
npm run generate      # new pack version; sys-018 holds 20 questions + 2 fault fixtures
npm run validate
npm run reconcile     # PL-WRITE-CON-18 and PL-CON18-COUNTS pass
```

Expected: `data/synthetic/seeds/sys-018.json` has 20 `questionSet` items, each with `askedBy`, `scope`, `sensitivity`, `responsiblePerson`, `permittedViewers` and `dateOffsetDays`. Every seed records the new pack version.

## 2. Start everything

```bash
npm run start:local
```

Expected: every part is ready within 300 s, `assistant-client` included (`local-start: part=assistant-client ... result=ready`).

## 3. Ask as each seeded user

```bash
npm run assistant-client -- --run quickstart
npm run assistant-client -- --describe
```

Expected:
- the run record `.sim-output/assistant-client/quickstart.jsonl` holds 20 asks, plus the two fault fixtures, every reply `contractValid: true`;
- write attempts give `write_refused`, out-of-scope items `no_sources_found`, and the six-week question `ask_in_hub` or `no_sources_found` per user;
- `--describe` prints version 1.0.0, interface 1.0.0 and the list of what it leaves out.

## 4. Refusals (any HTTP client, with tokens from the identity mock)

| Call | Expected |
|---|---|
| No bearer to `POST /api/v1/assistant-interface/questions` | 401 problem `not_signed_in` |
| Token for `copilot-stand-in` | 403 `not_allowed` |
| Token for `assistant-client-mock-a` on `POST /api/v1/assistant/questions` | 403 `not_allowed` |
| `DELETE /api/v1/assistant-interface/questions` | 404, fixed `not_found` problem |
| Body `{"question": "…", "page": "x"}` | 400 `bad_request`, body does not repeat the input |

## 5. Run the suites

```bash
npm test              # unit, contract, integration and security suites, F-029's included
npm run probe         # ring-fence probe, assistant-interface door: nothing given to the Retail-side user
npm run lint && npm run type-check && npm run build
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py   # unchanged: no new scope
```

## 5a. What was run in this build (T035, 2026-12-22)

- `npm run generate`, `npm run validate`, `npm run reconcile` (step 1): run; pack 2.35.0; 70 reconciliation rows pass.
- Steps 2 and 3 (`npm run start:local`, `npm run assistant-client -- --run quickstart`) and `npm run probe -- --assistant-interface-door <plan>`: **not run (GEN-038 review record missing)**. The new pack makes the started system stop with `The seed GEN-038 has no review record yet`; a person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-038.yaml`, then these run. `npx tsx mocks/assistant-client/run.ts --describe` was run and prints the description.
- Step 4 (refusals) is covered in process by `tests/integration/assistant-interface/access.test.ts`, `bad-request.test.ts` and `tests/security/assistant-interface/client-class.test.ts`. An assistant token on an **elevation** route is 401, not 403 (see `connector-specification.md` §7).
- Step 5 runs: `npm test` (see `implementation-notes.md` for the result), `npm run lint`, `npm run type-check`, `npm run build`, both Python checks. The F-029 suite alone: `npx vitest run tests/unit/assistant-interface tests/contract/assistant-interface tests/integration/assistant-interface tests/security/assistant-interface`. The offline run: `npx vitest run tests/security/assistant-interface/offline.test.ts`.
- Step 6 (`CON18_MODE=sandbox npm run start:local`): the refusal itself is tested in process by `tests/unit/assistant-interface/settings.test.ts`; the started-system exit code is `not run`.

## 6. Modes

```bash
CON18_MODE=sandbox npm run start:local    # refused: names every missing condition
CON18_MODE=live npm run start:local       # refused in a simulation environment
```
