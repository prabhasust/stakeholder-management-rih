# Quickstart: validate AI capture (inbound) in simulated mode

**Ready for review (G3).** A run guide, not code. Everything runs on loopback against the mocks with synthetic data; no tenant, no internet (NFR-001). Names and states are those of `data-model.md` §1; door shapes are in `contracts/ai-capture-bff.openapi.yaml`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`.nvmrc`).
- `npm ci`, then `npm run generate` (pack 2.17.0 after this feature; every seed re-derived).

## 1. Checks

```bash
npm run build && npm run lint && npm run type-check && npm test
npx vitest run tests/security/foundation-scan.test.ts
npm test -- tests/security/ai-capture-
```

Expected: all pass. `npm test -- tests/unit/ai-capture-pack` reports the FR-037 counts (80 hard cases, 15 traps, the showcase email, the S&E lead's 3 meetings and 2 emails) and fails if any is short.

## 2. Start the system

```bash
npm run start:local
```

Expected: every part ready, including `assistant-mock` (port 3447) with seed `sys-009` at pack 2.17.0.

## 3. Scenarios (by hand in the browser, or by the integration suite)

| # | Do | Expect | Spec |
|---|---|---|---|
| 1 | Sign in as U1 (engager with the column profile). Open the showcase email item (`CAP-C37`) | The review is usable at once; then "AI suggestion · Not saved", values marked "AI suggested", two roles for the official, one hard and one soft draft commitment, highlights in the original | Story 1 sc. 1 |
| 2 | Accept some values, edit one, reject one, leave one; choose "Confirm and save" | Refused, naming the value waiting; nothing saved | Story 2 sc. 3 |
| 3 | Resolve the last value; set a due date and owner on the soft commitment; confirm | One interaction; links with role source `ai-confirmed` or `user`; one commitment per accepted draft; log rows each with one outcome | Story 2 sc. 6; Story 4 sc. 3; Story 3 sc. 2 |
| 4 | Open a note item (`CAP-NOTE-LONG`) | "AI suggestions are not available for pasted notes"; the assistant mock's field log shows no request | Story 1 sc. 3 |
| 5 | As the hub administrator, switch AI off; open an item as U1 | "AI suggestions are switched off"; confirm and dismiss still work | Story 6 sc. 1 |
| 6 | Set the mock to each fault (`down`, `slow`, `throttled`, `bad_data`, `duplicate`) through F-043 (`PUT /v1/mock-runs/{runId}/fault`); open a new item | "AI suggestions are not available now", or one proposal for `duplicate`; never two proposals; the next opening asks again after a failure | Story 6 sc. 3 |
| 7 | Open an item carrying an injection trap | The trap shows as text only; nothing else changes | Story 7 sc. 2 |
| 8 | Sign in as U4 (no column profile), with sentiment in Suggest | No sentiment anywhere | Story 5 sc. 5 |

## 4. Access probe and scoring

```bash
npm run probe
npm run score:ai-capture
```

Expected: the probe runs the proposal door for every seeded user with no leak; the scoring report lists the six SYN §10.3 measures against their [Proposed] targets (simulated: proves the scoring only).

## 5. By a person, in the sandbox (not in CI)

After F-019's sandbox conditions, spec OI-03 and OI-04, T-SBX-03 (the log writer's real store control), the NFR-AI-12 approval and open item OI-08 are closed (the first two are enforced in code, T-MODE-01), run T-SBX-03 first, then the contract and fault tests in sandbox mode (T-SBX-01), and the scoring and trap run against the real assistant over `data/synthetic/plants/ai-capture-prompts.json` (T-SBX-02). See `test-strategy.md`.
