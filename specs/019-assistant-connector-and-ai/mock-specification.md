# Mock specification (D15) — assistant mock (SYS-009)

**Ready for review (G3).** Source: SIM §5.16 Assistant row, SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to SIM-M365-05; FR-024 to FR-027. Folder `mocks/assistant/`; version 1.0.0; copies `contracts/assistant-copilot-studio.openapi.yaml` 1.1.0 (plan feedback 2: data classes, open activity type, Retry-After date form, the `x-srih-mock-run` header declared). The mock reads the run credential from `x-srih-mock-run` (AST-01); the connector sends it from its settings, never by a mode check. Test-only; never deployed; holds synthetic data only.

**Hosting**: HTTPS on `127.0.0.1:3447` (DEC-F019-08; was 3445 until the 2.8.0 rebase, when F-017's Outlook mocks took 3445 and 3446), the shared local certificate, F-002's run manager (one run state per run). Started by `npm run start:local` as part `assistant-mock` (FR-027). Ready when its seed is loaded; refuses a seed of another pack version (AST-10, F-002 `assertSeedPackVersion`).

## State per run

The seed (questions, parts, sources and their access fields), the request log (F-002 `MockRequestLog`), the fault mode, the run clock. Reset returns to the seed state with an empty log (SIM-MCK-06, SIM-MCK-15).

## Business rules it applies

AST-01 to AST-12 (`data-model.md` §10.2; AST-12 added by F-028, CR-F028-03: a seed question of kind `off-topic` or `opinion` gives one `srih.declined` event and no message, after the run's fault): token and run credential (an expired mock JWT gets 401; a mock JWT without the agent-invoke permission gets 403, AST-11); exact question match; per-part access copy from the seed (`userMaySee`); "no sources found" when nothing remains, with no added delay; scripted write refusal (`srih.writeRefused`); no hidden field; field logging without text; no model, no outside address, no change notifications; F-002 fault modes; pack-version check.

**AST-14 (added by F-030, CR-F030-01; `specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md`, "What the mock does")**: for the event `srih.briefingLinesRequest` the mock finds the seed entry of `briefingLines[]` whose `subjectId`, `timeFrame` and sorted `roleIds` equal the request's and whose `userAlias` is the token's user, and answers its lines as one `srih.briefingLines` event. A meeting request is matched on the uuid v5 `subjectId`. Before answering it removes every citation that is not among the request's `candidateSources`, and every line left with none. No match gives a stream with no `srih.briefingLines` event. The test-only `plantBriefingLines` answers a chosen set instead, to prove that the BFF drops a line whose citation fails. Order in `server.ts`: token (AST-01, AST-11), then the run's fault (AST-09), then a planted set, then AST-14; `duplicate` last. The request log holds field names and classes only (AST-07), never a value. The mock calls no AI model.

## Routes

| Route | Purpose |
|---|---|
| `POST /copilotstudio/dataverse-backed/authenticated/bots/{agentSchemaName}/conversations` | start (contract) |
| `POST …/conversations/{conversationId}` | ask (contract); reply as server-sent events, then `event: end` |
| `GET /_srih/health` | readiness (mock only) |
| `GET /_srih/description` | the description below (mock only) |

Request log and status view are read through F-002's mock-control for the run (status view shows time, user id, request id, question id or `unknown`, outcome; never question text, answer text or a source title: P-01).

## Fault modes (F-002, SIM-MCK-05; switched by the scenario engine through `PUT /v1/mock-runs/{runId}/fault`)

| Mode | Behaviour |
|---|---|
| `down` | 503 on every call (retried once by the connector). 404 and 500, which are not retried, are tested against a stub client (T-FLT-09): F-002's fault modes have no such mode |
| `slow` | 10,000 ms before the reply |
| `throttled` | 429 with `Retry-After` in seconds (30 s default; a run setting may set 1 s). The HTTP-date form is tested against a stub client (T-FLT-10), not the mock |
| `bad_data` | a stream that does not parse and has no end event |
| `duplicate` | the message activity twice; a decline (AST-12): the `srih.declined` event twice |

The mode is recorded in each log entry.

## Change notifications (SIM-M365-03)

The real assistant sends no change notifications to the hub; the mock sends none.

## What it leaves out (SIM-M365-05; stated in its description)

The real agent's judgement of what is off-topic; generative answers and answer quality; real permission trimming and column security; in-region processing; conversation state beyond one question; topics, knowledge configuration, authentication flows of the real service, and its usage metering; the real agent's judgement of what a briefing line may say and cite: each set of briefing lines is scripted from the answer key, and the mock removes citations only by the request's candidate list.
## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `mocks/shared/fault-modes.ts` | F-002 | `38fa4789be25` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 2, 6, 11) | 2026-12-05 | `1465d6ad0a49` |
