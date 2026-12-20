# Quickstart: validate F-041 in simulated mode

**Prerequisites**: Node.js 24.18.0, npm 11.16.0; `npm ci`; no tenant, no internet beyond loopback.

| Step | Command | Expected outcome |
|---|---|---|
| 1 Generate the pack | `npm run generate` then `npm run validate` | `data/synthetic/seeds/sys-017.json` names pack 2.11.0, holds ≥ 20 records, ≥ 4 webhook events, 4 plants, 2 fault fixtures (data-model §8) |
| 2 Start everything | `npm run start:local` | `saas-product-mock` ready on `https://127.0.0.1:3448` within 5 minutes; no `mock-SYS-017` part |
| 3 Send refused | As the seeded hub administrator, `POST /api/v1/saas/send-requests` `{ "sourceItemRef": "COM-001" }` with an `Idempotency-Key` UUID, on `https://127.0.0.1:4443` | `422 not_sent`; the mock's status view shows no `POST /saas/records` (Story 1 s1) |
| 4 Change read | `GET /api/v1/saas/changes?changedSince=<T-1 day>` | `200` with product ids and change times only; the same `X-Request-Id` in the mock's request log (Story 6 s5) |
| 5 Webhook | Ask the mock's control action to deliver `SAAS-EVT-001` signed, then again, then unsigned | `202`, `202` (no second outcome), `401`, a `request.refused` log line and an `access.denied` event (Story 2) |
| 6 Faults | Switch the mock to `down`, check `GET /api/v1/saas/health` | `state: unavailable`, both function names |
| 7 Probe, no backend | `npm run probe` | `webhookDoor=not-run`; the webhook rows are `not-tested`, never passed |
| 7a Probe, started system | `npm test -- saas-probe` (starts the system, writes the plan with `writeWebhookDoorPlan()` and runs the probe with `--webhook-door <plan>`) | `webhookDoor=pass`: deliveries refused, inbox and outcome counts unchanged |
| 8 Tests | `npm test -- saas` | All F-041 suites pass (`test-strategy.md`) |
| 9 Checks | `npm run build`, `npm run lint`, `npm run type-check`, `python3 governance/scripts/check_residency.py` | Pass |

Contracts: `contracts/`. Data shapes: `data-model.md`. Nothing here reaches a real product; sandbox and live are refused.
