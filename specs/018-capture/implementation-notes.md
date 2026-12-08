# F-018 Capture — implementation notes

## Progress

- T001, 8 Dec 21:54: `npm test -- tests/contract/capture-bff-contract.test.ts tests/contract/capture-answer-key-schema.test.ts` — first run 1 failed, 5 passed (**Observed**: all 16 operations lacked their own `security`); after T002's edit 6 passed.
- T003, 8 Dec 21:57: documents only, no test (proved by T040, T054, T057).
- T004, 8 Dec 22:03: `npm test -- tests/unit/capture-schema.test.ts tests/contract/record-store-capture.test.ts` — first run (**Observed**) 85 failed, 3 passed of 88 (for example `ENOENT ... schemas/capture-rate.schema.json`; the 3 that passed check what `capture-item` already did; planted fault run under T007).
- T005, 8 Dec 22:08: `npm test -- tests/unit/capture-access.test.ts tests/security/capture-owner-only.test.ts` — first run (**Observed**) both files failed: `Cannot find module '../../services/bff/src/capture/capture-access'`; security file 13 failed, 2 passed, 40 skipped (set-up failed: no table).
- T006, 8 Dec 22:11: `npm test -- tests/contract/calendar-port-1-1.test.ts tests/contract/capture-parity.test.ts` — first run (**Observed**) 9 failed (for example `expected undefined to be 'synthetic-uid-parity'`), 14 passed of 23 (the 14 check what 1.0.0 already does; planted fault runs under T009).

- T007, 8 Dec 22:20: `npm test -- record-store records- canonical-model classification capture-schema capture-owner connector-spec` — 1 failed (CAP-C36, waits for T020), all others passed (**Observed**; count in "Test evidence"). Planted fault for the "no email body column" refusal: with a column `srih_emailbody` added to the contract the test failed (`expected false to be 'bad_data'`); plant removed.

## Facts recorded by tasks

- T001 (**Observed** 8 Dec): the base `data/synthetic/config/pack.json` is at `packVersion` **2.14.0**, not the 2.12.0 the plan recorded (other features merged since). By DEC-F018-09 (next minor) **F-018 takes pack 2.15.0**. Wherever the plan documents say "2.13.0" for this feature's pack, read 2.15.0.
- T002 (**not run**): `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/018-capture/contracts/capture-bff.openapi.yaml --ruleset .spectral.yaml` was refused permission in this run. The per-operation `security` block is added to all 16 operations (T001 passes). **The coordinator or a person runs Spectral; T002 stays unticked until a 0-error result is recorded.**

## Plan documents updated

- `contracts/capture-bff.openapi.yaml` (T002: per-operation `security` only).
- `test-strategy.md` (TS-49), `data-model.md` §9.2, `contracts/capture-screens-ui.md` §3, `plan.md` "Performance and reliability" (T003: the four points of plan review pass 3). G3 reports STALE for these; expected.

## Decisions taken by default

## How to read this change
