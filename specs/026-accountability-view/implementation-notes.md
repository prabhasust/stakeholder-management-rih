# Implementation notes — F-026

## How to read this change

Work is in the order of `tasks.md`. Read each task's commit-sized change in this order: the test first, then the code it
drives. So far (Phase 1) the change is:

- `tests/contract/accountability-bff-contract.test.ts` — T001: the contract files parse, every `$ref` resolves, every object
  refuses undeclared properties, and each operation lists 401, 403, 429 and 503.
- `tests/helpers/accountability-reply-validator.ts` — `validateAccountabilityReply(door, status, body)`; T063 and the door
  tests call it.
- `tests/contract/record-door-conventions.test.ts` — the F-026 contract is added to the list that RDC-01 to RDC-12 check.
- `package.json`, `tests/performance/playwright.accountability.config.ts`, `apps/web/src/features/accountability/accountability-types.ts`
  — T003: the `test:perf:accountability` script and the generated types.

## Plan documents updated

None so far.

## Progress

- T001 — 2026-12-10 — `npm test -- tests/contract/accountability-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — 15 passed. **Observed** failure first: the answer-key schema test reported `views.items.expected.pinnedGroupOf` as open. It is a map (row id to a word) whose `additionalProperties` is a value schema, so the contract is right and the test's rule was too strict; the rule now counts a map with a value schema as closed. No contract file was edited, so G3 is not made stale by T001.
- T002 — 2026-12-10 — baseline recorded (below). The full `npm test` is not run in this round: `prompts/implement-guardrails.md` (WVR-E2E-01) puts the full run in the round that writes the G5 pack. `npm ci` not run; `node_modules` was already installed.
- T003 — 2026-12-10 — `npm run generate:api-types` and `npm run type-check`, both pass; the nine earlier generated type files are unchanged.

## Baseline (T002)

- **Observed:** `data/synthetic/seeds/sys-006.json` holds 132 issues, 98 commitments and 59 risks (distinct ids), pack 2.16.0 (`data/synthetic/config/pack.json`).
- Next free pack minor: **2.17.0** (no other feature's plan or tasks names it). T010 sets it in `pack.json` only.

## Earlier verification failure (F-021's `commitment-pack.test.ts`)

An earlier round recorded two failing F-021 tests that read a base commit missing from history. Commit 667727dc changed that
test to compare with the merge parent, and it is merged into this branch. Not re-run in this round; it belongs to the full
`npm test` of the G5 round.

## Stopped here

Phase 2 onward is not started in this session (see the status block). `tasks.md` has T001 to T003 ticked and nothing else changed.

### Continuation run, 2026-12-10 (stopped, no task built)

- **Observed:** G4 check passed (`check_gate.py --feature 026 --gate G4`). No checklist item is open.
- **Observed:** the `implementer` subagent, given Phase 2 (T004 to T011), was refused Bash and made no change. It was not retried under another agent type, so as not to go round the refusal.
- **Observed:** no file was written, no test was run, and no task was ticked in this run. T004 to T062 remain open.
- Read for the next run: F-021's pack path is the model (`data/synthetic/commitment-layout.ts`, `commitment-items.ts`, `commitment-answer-key.ts`, `tests/integration/commitment-pack.test.ts`; wiring in `generate-pack.ts` lines 346 to 391 and 524 to 538, 836 to 838).
- **Inferred, to check at T004 and T007:**
  - The pack's cast people (`PACK-PER-3008`) get their person row from `registerPeople()` in `register-items.ts` (numbered from 3001 over the sorted government cast), not from `hubRowId("person", n)` rows 1 to 8, which are the hub's placeholders.
  - Issue and risk row numbers must be chosen clear of the ranges already in `data/synthetic/seeds/sys-006.json`; they were not measured yet.
  - `tests/helpers/pack-version.ts` has `BASE_PACK_VERSION = "2.15.0"`. Taking 2.17.0 means setting it to `2.16.0` there and `packVersion` in `config/pack.json`, which T010's "set the pack version in `config/pack.json` only" does not mention. Decide at T010 and record it.
  - Adding the `ACV-CANARY` phrase to `plants/canary-phrases.json` (41 phrases today, last `0141`) may change tests that count them.
- **Needs a person:** the build is about 59 tasks across the pack, rules, three BFF doors, the web page, the board, access evidence and closing documents. Run it in several sessions with Bash allowed for any subagent, or without a subagent.
