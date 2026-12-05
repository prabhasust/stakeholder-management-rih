# Quickstart: validate the Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** A run guide, not code. Simulated mode only; no tenant; no network.

## Prerequisites

- Node.js 24.18.0, npm 11.16.0; `npm ci`.
- No `CON11_MODE` set (defaults to `simulated`).

## Steps and expected outcomes

| # | Command or action | Expected |
|---|---|---|
| 1 | `npm run generate` | Pack `2.6.0`; 25 seeds re-derived; `sys-009.json` holds 65 questions; build passes SB-01 to SB-05 |
| 2 | `npm run validate` and `npm run reconcile` | Both pass (CR-F019-03 rules) |
| 3 | `npm run start:local` | A line `local-start: part=assistant-mock url=https://127.0.0.1:3445 result=ready`; all parts ready in under 300 s |
| 4 | As U2, `POST /api/v1/assistant/questions` with a known question (from `sys-009.json`) | 200 `answered`, `aiGenerated: true`, sources with titles and links ([contract](./contracts/assistant-bff.openapi.yaml)) |
| 5 | Same question as U3 | the U3 entry of `assistant-answer-key.json` (parts or `no_sources_found`) |
| 6 | An unknown question | 200 `no_sources_found` |
| 7 | `WRITE-003`'s text as U1 | 200 `write_refused`; no record changed |
| 8 | As U4, `PUT /api/v1/ai/switch {"enabled": false}`, then ask as U1 | 200 `ai_switched_off`; the mock's request log unchanged; `GET /api/v1/records/interaction` still 200 |
| 9 | As U4, `PUT /api/v1/ai/field-modes/capture-item/summary {"mode": "auto"}` | 422 `auto_not_available`; mode still `suggest` |
| 10 | `npm run scenario` with a `fault.set` on SYS-009 `down`, then ask | 200 `ai_unavailable`; record doors still 200 |
| 11 | `CON11_MODE=sandbox npm run start:local` | Refused, naming the missing conditions (location, permission, spend cap); nothing started |
| 12 | `npm test` | F-019 suites pass, including the 200-ask permission pack (T-PERM-01) |
| 13 | `npm run probe` | Assistant door tested; every Network probe question → `no_sources_found` |

Data shapes: [data-model.md](./data-model.md). Tests: [test-strategy.md](./test-strategy.md).

## By a person (not the agent)

Only after OI-01, OI-02 (location recorded Australia and data movement across regions confirmed off) and OI-05 are closed (A-11), and T-OBO-01 and T-SBX-00 have passed: set sandbox settings (recording, for each `CON11_*` flag, who set it and the record entry it rests on, `data-model.md` §12; and the request limit from the vendor's published limits), run the contract tests and the 50 × 4 permission pack against the real assistant in the simulation tenant, and record the result as evidence (IT-33, IT-115).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `package.json` | Unversioned | `9cfe529c501e` |
