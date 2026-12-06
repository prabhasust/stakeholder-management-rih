# Release notes (draft): F-019 Assistant Connector and AI Controls

**Ready for review (G5).** A draft for the release owner. Simulated mode only: nothing here was run against a tenant.

## What is new

- **Ask the hub's assistant** (`POST /api/v1/assistant/questions`). The hub asks as the signed-in user, and every cited source is checked as that user before anything is shown. One failing source withholds the whole answer. Each question writes one text-free AI query entry and one `ai.query` event. Nothing is kept: no cache, no history.
- **AI controls for the hub administrator.** The AI switch (`/api/v1/ai/switch`) and the field modes for capture items' seven AI-enabled fields (`/api/v1/ai/field-modes…`, `off` or `suggest`; `auto` refused). Each change is logged with old and new value hashes.
- **CON-11, the assistant connector** (`connectors/assistant/`). Simulated and sandbox modes; live refused. Sandbox is selectable, and refused until a person records its four conditions. Even then, the backend cannot yet ask in sandbox: the sandbox source of the user's assistant token (the on-behalf-of exchange) is not built, so the ask route answers 503 there (T043; `sandbox-handoff.md`, T-OBO-01). It has one retry in a new conversation (time-out, 429, 502, 503, 504 only), Retry-After, a breaker (5 failures, 30 s) and a per-user request limit.
- **The assistant mock** (`mocks/assistant/`, port 3445), started by `npm run start:local`, with the five fault modes.
- **The pack**: 65 assistant seed questions and their answer key (tests only), and a planted opinion marker that must never reach an answer.
- **The ring-fence probe's assistant door** (`npm run probe -- --assistant-door <plan>`).

## Not in this release (carried)

See `sandbox-handoff.md`: the AI spend cap (F-034), the Ask pane and the agent's configuration (F-028), Teams and Microsoft 365 Copilot (F-028, F-029), capture AI (F-020), briefing labels (F-030), vendor terms (F-036). Sandbox evidence for the permission pack, the on-behalf-of exchange and the write attempts is a person's step.

## Known on this branch

- The pack-version tests (`tests/unit/assistant-seed.test.ts`) assert the literal `"2.8.0"`: the merge order is F-014 (2.6.0), then F-017 (2.7.0), then F-019 (2.8.0). They fail on this branch until the rebase after F-017 merges; T012 stays open until then, and `sys-001` stays byte-identical to GEN-010 (pr feedback 1, item 3).
- An AI query entry names a document source by the uuid version 5 of `<driveId>:<itemId>` in the SRIH document namespace (data-model §5.2; pr feedback 1, item 1). An auditor recomputes it from the document's location.
- A scenario engine `fault.set` on SYS-009 applies to the engine's own run, not to the run the backend's CON-11 uses (`run-book.md` §3).

## Shared files changed (files owned by another feature; each is named in a change request)

| File | Change request |
|---|---|
| `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` | CR-F019-05 g1 |
| `data/synthetic/documents-seed.ts` | CR-F019-05 d |
| `data/synthetic/reconcile-local-pack.ts` | CR-F019-03; CR-F019-05 e |
| `data/synthetic/test-plants.ts`, `tests/contract/seed-routing.test.ts` | CR-F019-03 |
| `specs/048-local-data-pack-at/contracts/plants.schema.json` | CR-F019-05 c |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | CR-F019-01 |
| `mocks/document-store/server.ts` | CR-F019-05 h |
| `mocks/ring-fence-probe/door-registry.ts`, `mocks/ring-fence-probe/probe.ts` | CR-F019-05 j1 |
| `packages/access-model/vocabulary.ts`, `packages/canonical-model/types.ts` | CR-F019-05 a3, a4 |
| `packages/canonical-model/schemas/access-log-entry.schema.json`, `specs/006-access-model/data-model.md` | CR-F019-02 |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | CR-F019-04; CR-F019-05 a1 |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | CR-F019-05 a2 |
| `services/bff/src/api/problem.ts` | CR-F019-04 |
| `services/bff/src/server.ts` | CR-F019-05 g2 |
| `services/bff/src/start-backend.ts` | CR-F019-05 g3 |
| `scripts/local-system/served-contracts.ts` | CR-F019-05 i2 |
| `scripts/local-system/start-system.ts`, `scripts/local-system/system-definition.ts` | CR-F019-05 i1, k1 |
| `tests/helpers/started-system.ts` | CR-F019-05 i3, k2 |
| `tests/integration/local-start-simulation.test.ts` | CR-F019-05 i4 |
| `tests/integration/record-validation-reference.test.ts`, `tests/unit/framework-pack-items.test.ts` | CR-F019-05 f4, f3 |
| `tests/unit/access-plants.test.ts`, `tests/unit/test-plants.test.ts` | CR-F019-05 f2, f1 |
| `tests/unit/outcome-unknown-problem.test.ts` | CR-F019-05 b |
| `tests/security/ring-fencing-surfaces.ts`, `tests/security/access-ring-fencing-pack.test.ts` | CR-F019-05 j2 |
| `tests/system/access-probe-records.test.ts` | CR-F019-05 j3 |
| `vitest.offline.config.ts` | CR-F019-05 k3 |

F-019's own new files are under `connectors/assistant/`, `mocks/assistant/`, `services/bff/src/assistant/`, `scripts/simulated-assistant-services.ts`, `data/synthetic/assistant-*.ts`, `tests/**/assistant-*`, `tests/helpers/assistant-*.ts`, `tests/unit/f019-*.test.ts` and `tests/fixtures/f019/`.
