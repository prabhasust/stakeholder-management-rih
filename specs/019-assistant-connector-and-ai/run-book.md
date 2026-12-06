# Run book: Assistant Connector and AI Controls (F-019, T038)

**Ready for review (G5).** Simulated mode only, on a developer workstation or CI runner. Production monitoring is F-011's. Each step names a command or a file.

## 1. Start

| Step | Command or file | What you see |
|---|---|---|
| Start everything | `npm run start:local` | A ready line per part, `assistant-mock` among them, on `https://127.0.0.1:3445`. A seed of another pack version stops the start with exit 1 (connector specification §8; architecture §10, S4) |
| Check the mock is up | `GET https://127.0.0.1:3445/_srih/health` with header `x-srih-mock-run` (the run's credential) | `{"status":"ok"}`; `503 {"status":"unavailable"}` while the run is `down` |
| Read what the mock is | `GET https://127.0.0.1:3445/_srih/description` | Version, copied interface, rules AST-01 to AST-11 (`mocks/assistant/SPEC.md`) |
| Ask a question | `POST /api/v1/assistant/questions` on the backend, as a seeded user (`specs/019-assistant-connector-and-ai/quickstart.md`) | `200` with an `outcome` (data-model §1) |

## 2. Read what happened

| What | Where | Notes |
|---|---|---|
| The mock's status view and request log | Mock control `GET /v1/mock-runs/{runId}/status` (F-002, `mocks/shared/mock-control-server.ts`), with the simulation control credential from `<outputFolder>/simulation-control-token` (0600) | Time, user, request id, question id or `unknown`, outcome, fault mode. Never a question, answer or title |
| The connector's diagnostics | The backend's standard output: lines with `"source":"assistant-connector"` | Operation, outcome, duration, retries, dropped-activity count, request id. Never a token or text |
| `ai_setting_missing` | The backend's standard output: `{"diagnostic":"ai_setting_missing","requestId":…}` | `ai.enabled` is missing or not a boolean, so AI is off |
| An AI query entry | F-006's log read, `GET /api/v1/access-log/entries` (as an administrator); `action` `ai-query`, `detail` `aiOutcome=<outcome>` | One per question. Also one `ai.query` event in F-008's outbox |
| The SYS-011 alert | `mocks/sys-011-security-monitoring/` rule `ai_permission_test_failure` | Raised by an `ai.query` event whose detail holds `permissionTest=failed`, which is written when a cited source was `denied` |

## 3. Switch a fault

| Step | Command or file | Notes |
|---|---|---|
| Through a scenario | A scenario step `event: fault.set`, `system: SYS-009`, `fault: down` (example: `tests/fixtures/f019/sys-009-fault.yaml`), played by the scenario engine | Applies to the engine's own SYS-009 run and shows in its status view (T-MCK-06). **Limitation:** the backend's CON-11 uses the start's own run, so an engine fault does not reach hub questions |
| On the run the backend uses | In tests: `system.assistant.setFault(mode)` (`tests/helpers/started-system.ts`) | The five modes: `down`, `slow` (10 s), `throttled` (429 with Retry-After 30), `bad_data`, `duplicate`; `none` clears it. What the caller then sees: architecture §10, S5 |
| Clear | The same, with `none` (or `action: clear` in a scenario) | The next question is answered. If five questions in a row failed, the breaker stays open for 30 s and the questions get `ai_unavailable` until then |

## 4. AI switch and field modes

`GET`/`PUT /api/v1/ai/switch` and `GET`/`PUT /api/v1/ai/field-modes/{table}/{column}`, as the hub administrator (`contracts/assistant-bff.openapi.yaml`). Every change is in F-006's log as `settings-change` with old and new value hashes. With AI off, the record doors still answer.

## 5. Rollback

Revert the merge commit. There is no partial rollback. The revert removes all of these together:
- the connector (`connectors/assistant/`);
- the mock (`mocks/assistant/`);
- the BFF module and its routes (`services/bff/src/assistant/`, and the route lines in `services/bff/src/server.ts`);
- the generator extension (`data/synthetic/assistant-*.ts` and its calls in `generate-pack.ts` and `derive-seeds.ts`);
- the probe door (`mocks/ring-fence-probe/`);
- the four change requests' edits (CR-F019-01 to CR-F019-05);
- the pack, back to its base version with its seeds and without the `ai.enabled` row.

Then run `npm run generate`, `npm run validate` and `npm test`.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `docs/architecture/architecture.md` §10 | after plan feedback 2 | not recomputed |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3, §12 extended by T042 | not recomputed |
| `specs/019-assistant-connector-and-ai/quickstart.md` | G3 | not recomputed |
