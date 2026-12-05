# Mock specification (D15) — assistant mock (SYS-009)

**Ready for review (G3).** Source: SIM §5.16 Assistant row, SIM-MCK-01 to SIM-MCK-18, SIM-M365-01 to SIM-M365-05; FR-024 to FR-027. Folder `mocks/assistant/`; version 1.0.0; copies `contracts/assistant-copilot-studio.openapi.yaml` 1.0.0. Test-only; never deployed; holds synthetic data only.

**Hosting**: HTTPS on `127.0.0.1:3445` (DEC-F019-08), the shared local certificate, F-002's run manager (one run state per run). Started by `npm run start:local` as part `assistant-mock` (FR-027). Ready when its seed is loaded; refuses a seed of another pack version (AST-10, F-002 `assertSeedPackVersion`).

## State per run

The seed (questions, parts, sources and their access fields), the request log (F-002 `MockRequestLog`), the fault mode, the run clock. Reset returns to the seed state with an empty log (SIM-MCK-06, SIM-MCK-15).

## Business rules it applies

AST-01 to AST-10 (`data-model.md` §10.2): token and run credential; exact question match; per-part access copy from the seed (`userMaySee`); "no sources found" when nothing remains, with no added delay; scripted write refusal (`srih.writeRefused`); no hidden field; field logging without text; no model, no outside address, no change notifications; F-002 fault modes; pack-version check.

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
| `down` | 503 on every call |
| `slow` | 10,000 ms before the reply |
| `throttled` | 429 with `Retry-After` (30 s default; a run setting may set 1 s) |
| `bad_data` | a stream that does not parse and has no end event |
| `duplicate` | the message activity twice |

The mode is recorded in each log entry.

## Change notifications (SIM-M365-03)

The real assistant sends no change notifications to the hub; the mock sends none.

## What it leaves out (SIM-M365-05; stated in its description)

Generative answers and answer quality; real permission trimming and column security; in-region processing; conversation state beyond one question; topics, knowledge configuration, authentication flows of the real service, and its usage metering.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `mocks/shared/fault-modes.ts` | F-002 | read 2026-12-05 |
