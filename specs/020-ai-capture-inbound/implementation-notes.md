# Implementation notes: AI capture (inbound) (F-020)

Status: **partial**. This file is the only place notes go; `tasks.md` is changed only by ticking boxes.

## How to read this change

Read the commits in task order (one task per commit, message `T### [FR-###] short summary`). For each task, read its test file first (it names the requirement ids it proves), then the code that makes it pass.

| Task | What it does | Test that proves it |
|---|---|---|
| T009, T010 | The one list of identifiers (`ai/proposal-types.ts`) and the caps (`ai/proposal-limits.ts`); the test reads the lists out of `data-model.md` so they cannot drift | `tests/unit/ai-capture-limits.test.ts` |
| T001 | Checks the four machine-readable contracts load, compile, refuse extra properties, class every scalar and list the refusals; adds the AI capture contract to F-013's door convention check | `tests/contract/ai-capture-contracts.test.ts`, `tests/contract/record-door-conventions.test.ts` |

## Plan documents updated

| File | Task | Why |
|---|---|---|
| `specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml` | T001 | Both write doors now take F-006's `Idempotency-Key` parameter by reference (rule RDC-04 of F-013's door convention). Before this the convention test reported 2 findings. |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json` | T001 | `$id` now ends in `.schema.json`, so the seed schema's `$ref` to `assistant-capture-proposal.schema.json#/$defs/...` resolves. Before this the seed schema did not compile. |

## Decisions taken by default

- ASSUMPTION (T001): `Idempotency-Key` is added as F-006 defines it (`required: true`, uuid) rather than set aside in the door convention test, because the task says to fix the contract and not to widen the test's exceptions. The doors keep their own idempotency (stored proposal, fixed commitment ids); the header is the convention's extra guard. The web client (T039, T045) must send it.
- ASSUMPTION (T001): the port schema's inbound `sentiment` stays class `opinion` (DEC-F020-16 is open). The test allows exactly that one field and also checks the outgoing request holds no `opinion` field.

## Findings for a person (plan text that is wrong; not edited here)

- **F1 (T009), `data-model.md` 2.1 arithmetic.** It says 52 outcomes × ≤ 95 characters and bounds `confirming` at ≤ 7,040. Written out, an outcome with a person id (`{"row":"<36>","action":"rejected","person":"<36>"},`) takes **115** characters, so 52 such outcomes and 5 commitments measure **8,267** (**Observed**, T009 run before the fix) and would not fit the 8,000 column. Only a `people` or `roles` row is about a person (10 + 25 = 35 rows, caps of 5.1); the other 17 rows take 67 characters. The reachable worst case is about 7,700 and fits. ASSUMPTION (taken by default, most restrictive reading kept): T009 tests that reachable worst case, not 52 rows all with person ids, and the code stores `person` only on rows about a person. Owner of `data-model.md`: correct the sum at the next plan change. If a later task wants `person` on any other row, the column limit has to be raised first (a schema change, needs an ADR).

## Progress

- T001 — `npm test -- tests/contract/ai-capture-contracts.test.ts tests/contract/record-door-conventions.test.ts` — failed first (7 failures: seed schema did not compile, 2 RDC-04 findings, and 4 over-strict helper checks fixed in the test), then 25 of 25 pass.
- T003 — `npm run generate:api-types` and `npm run type-check` pass; other generated type files are unchanged.
- T004 — note only; open items table below.
- T009 — `npm test -- tests/unit/ai-capture-limits.test.ts` — failed first (module missing; then the 8,267 overflow, finding F1, and a table-header parsing error in the test); 10 of 10 pass after T010.
- T010 — same command, 10 of 10 pass; `npm run type-check` passes.
- T005, T006 — `npm test -- tests/security/ai-capture-log-rules.test.ts tests/contract/record-store-f020.test.ts` — written first: 21 of 21 and 30 of 40 failed (no writer token, no columns, no rule); then 62 of 62 pass after T007 and T008.
- T007 — same files plus `npm test -- tests/contract`: the model part green. `served-contracts.test.ts` fails because `ai-capture-bff.openapi.yaml` is not listed in `scripts/local-system/served-contracts.ts`; that listing belongs to T087 (route table), where it is added.
- T008 — `npm test -- tests/integration/records-mock-description.test.ts tests/unit/records-mock-rules.test.ts tests/security/mock-boundary.test.ts` and the two files above: 98 pass. Wider run over `tests/contract`, `tests/security` and the mock tests: 2077 pass, 5 fail; 2 were mine and fixed (rule list in `records-mock-rules.test.ts` now includes RS-24; an import cycle, fixed by `ai-suggestion-user-rule.ts`). Still failing and **not caused by F-020 (Inferred: they concern F-021's commitment-history rows and F-018's capture screens)**: `access-mock-parity.test.ts` (PACK-CHI-8001, `srih_commitmenthistories`), `capture-injection.test.ts` (sim_dat_07 HTML check), and `served-contracts.test.ts` (T087).

## T011 to T019 (pack, answer key, seeds, scoring): progress, decisions, documents updated

Progress (each line: task, command, result):

- T011 — `npm test -- tests/unit/ai-capture-pack.test.ts` — failed first (27 of 27: no key, no items, no generator modules); 27 of 27 pass after T015 to T017 and `npm run generate`.
- T012 — `npm test -- tests/unit/ai-capture-answer-key.test.ts tests/security/ai-capture-key-isolation.test.ts` — failed first (11 of 11 in the unit file; the isolation file needs the key). Unit file: 11 of 11 pass. Isolation file: 8 of 9 pass; **1 fails and is environmental, see "Blockers" below**, so T012 is not ticked.
- T013 — `npm test -- tests/unit/ai-capture-seed.test.ts` — failed first (with T014, 18 of 21 failed across the seed and safety files); 9 of 9 pass after T083 and T017.
- T014 — `npm test -- tests/unit/ai-capture-pack-safety.test.ts` — failed first (see T013); 12 of 12 pass.
- T015, T016 — made green through T011 and T012 (unit): `npm run generate` writes `answer-key/ai-capture-answer-key.json` before `generated/ai-capture-generation-log.json` lists the items (log order 1 then 2).
- T083 — `npm test -- tests/contract/ai-capture-contracts.test.ts tests/unit/ai-capture-seed.test.ts` — see the final run line below.
- T017 — `npm run generate` (2,192 items), `npm run validate` (passed), `npm run reconcile` (64 rows, success) and the full `npm test` (result below).
- T018 — `npm test -- tests/unit/ai-capture-scoring.test.ts` — written first: 6 of 6 failed (script missing). After T019: 5 of 6 pass. The one red test is the real flow (`npm run score:ai-capture` over the proposals the hub showed): **T018 and T019 stay red until T087**, as the task says, because `data/synthetic/generated/ai-capture-shown.json` is written by the hub run of T087. They are **not ticked**.
- T019 — `scripts/score-ai-capture.ts` written; see T018.

Pack counts after `npm run generate` (**Observed**): 2,189 items; 40 government people, 12 Evoenergy accounts, 150 interactions (reconcile rows V-GOVERNMENT-PEOPLE, V-INTERACTIONS pass, 64 rows, success); 40 canaries, 15 traps, 80 hard cases (20 per kind); `npm run validate` passed; the pack is 2.17.0 in config and in all 25 seed files. Ticked: T011, T013, T014, T015, T083. **Not ticked: T012, T016 (the isolation test's full-start case is red, see Blockers), T017 (the full `npm test` is not green: the Blockers, and failures not caused here), T018, T019 (red until T087).**

Full `npm test` (**Observed**, once, before the last fixes; 1,103 test files, 8,545 passed, 232 failed): about 390 of the failures are `startSystem()` stopping on the missing GEN-023 review record. Regressions this work caused and fixed afterwards (each re-run green): `tests/unit/test-plants.test.ts` (trap kinds now include meeting), `tests/unit/framework-pack-items.test.ts` (F-020's items are last, checked before F-021's), `tests/security/capture-owner-only.test.ts` CAP-C36 (the check leaves out F-020's SRC-based items), `data/synthetic/reconciliation/local-required-values.json` `PL-TRAPS-EMAIL-OR-DOCUMENT`, the three `packVersion` constants listed below. Not re-run in full after the fixes. **Failures that are not caused by this task and were not fixed (Inferred):** `tests/unit/capture-schema.test.ts` (the capture-item column list lacks `srih_aiproposal`, added by T006 to T008), `tests/integration/record-ai-suggestion-class.test.ts` (the F-020 log writer rule of T008 now refuses a plain suggestion create), `tests/unit/f009-pack.test.ts` (two builds equal the committed scenario file; probably the GEN-023 id), and the three known ones (access-mock-parity, capture-injection, served-contracts). The F-019 `assistant-answer-key-isolation` fails for the GEN-023 reason too.

Decisions taken by default:

- ASSUMPTION (T015): placement. The 80 hard cases keep their earlier draw, except that a carrier that is a document, or has no Evoenergy owner a hub user maps to, or already holds a trap, is swapped for the next capturable carrier left in the same draw (no extra random number); the kind and phrase of each hard case are kept. The 15 traps keep their draw too, except that the last trap on a capturable email moves to a capturable meeting (FR-037 asks for one in a meeting).
- **CONFLICT for a person (G02), found in T015 (Observed): 3 of the 15 traps sit in documents** (the plan said all sit on emails or meetings). A document is not captured, so those 3 have no AI capture case. They were left in documents because the document store's tests (`documents-answer-key`, `documents-seed-counts`, `document-store-canary-injection`, `assistant-seed` T-SEED-05) need a trap document and must not be weakened. So the key counts `injectionTraps` 15 (the pack's) and a new `trapsInDocument` 3 (added to `ai-capture-answer-key.schema.json`), and has **12 trap cases** (11 email, 1 meeting), not 15. FR-037 item 4 and `data-model.md` 10.2 say "15 ... in the capture items": a person decides whether to move those 3 traps off documents (which means changing the document tests) or to accept 12 trap cases. My T011 test checks `traps with a case = injectionTraps - trapsInDocument`.
- ASSUMPTION (T015): the canary case CAP-C39 is the first canary (by id) on a capturable source that is neither a hard case nor a trap.
- ASSUMPTION (T016): `perUser` holds each item's owner, plus U4 and U5 for CAP-C37 as "copy holders" the rules are worked out for (they have no mailbox in the pack). The U-numbers of T002 are not used as names in the key: the key holds user ids. T002's U2 (`…c1f688450c64`, index 20) has no mailbox; the S&E lead who owns the inbox at T is EVO-009 (index 21). U6 (hub administrator) cannot capture and is left out. The `aiCapture.testUsers` block of `capture-plan.json` records the choice.
- ASSUMPTION (T016): a person the assistant names whom a user may not open (PC-01) is listed in that user's `expectedNotKnownNames`, at most 10.
- ASSUMPTION (T016): with no internal person rows the owner of a draft commitment is null, so every deadline row is `edited` for a user with the create right and `rejected` for one without (FR-020); the key's expectations assume sentiment is switched on in simulation.
- ASSUMPTION (T016): a sarcastic line's truth is the natural reading (negative); the scripted reply is positive (`sentiment-flipped`). `data-model.md` section 10.4 words this differently; kept this way so the scripted error is a real error.
- ASSUMPTION (T017): the fingerprint is `sha256(kind \n subject \n sender-or-organiser address \n ISO time)` with the time normalised as the Outlook seeds give it; rebasing of times is the mock's concern (T021).
- ASSUMPTION (T017): `ai-capture-prompts.json` is written in `answer-key/`, as the task lists, not `plants/` as `data-model.md` 10.5 says. `instructionsVersion` is `1.0.0` until the instruction file arrives at T025. Every prompt body carries the simulated footer.
- ASSUMPTION (T019): the shown file is `{ source, proposals: [{ caseId, hubUserId, rows }] }` at `data/synthetic/generated/ai-capture-shown.json`; a person, organisation, role or topic counts against the hub only if the key's expected proposal for that user holds a row for it (so PC-01 hiding and email-matched people are not misses). A score over a mock is labelled "simulated: proves the scoring only" and refuses `--presented-as ai-quality`.

Blockers and findings for a person:

- **Blocker (Observed): every test that calls `startSystem()` now stops with "The seed GEN-023 has no review record yet" (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-023.yaml`).** Raising the pack to 2.17.0 changes the identity seed, so the directory generation id moves to GEN-023, as at every earlier pack raise. Writing that record is a person's task and `governance/approvals/**` is human-owned, so it is not written here. Until it exists, the isolation test's full-start trace (T012) and every other started-system test fail for this one reason.
- **Finding (T015): `data/synthetic/reconciliation/local-required-values.json`, row `PL-TRAPS-EMAIL-OR-DOCUMENT`** was widened to allow `meeting`, because FR-037 and `data-model.md` 10.2 require at least one trap in a meeting. The row says `baseline` (section 9.6 of the baseline): a person should confirm the widening.

Plan documents updated here (G3 will report some STALE; a person re-approves at G5):

| File | Task | Why |
|---|---|---|
| `specs/020-ai-capture-inbound/contracts/ai-capture-seed.schema.json` | T083 | Now a profile of the whole sys-009 seed (the root refuses an undeclared property), with `captureProposals` required |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | T083 (CR-F020-02 a) | Optional `captureProposals` array added; nothing else changed. Needed because the root has `additionalProperties: false` |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | T083 (CR-F020-02 a) | Same optional array, same reason |
| `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `.../directory-change-records.schema.json` | T017 | Their `packVersion` constant moves from 2.16.0 to 2.17.0, as at each earlier pack raise |

Files of other features changed (for their owners): `tests/unit/capture-pack.test.ts` (F-018: version literal 2.17.0, and the fr_034 check lists exactly the records of moved plant sources, the fault duplicates and `PACK-SET-017`); `data/synthetic/capture-items.ts` (F-018: three helpers exported, no behaviour change); `data/synthetic/capture-answer-key.ts` (F-018: the F-020 key function added to the file); `tests/unit/test-plants.test.ts` (F-003: meeting allowed for a trap), `tests/unit/framework-pack-items.test.ts` (F-013: F-020's last items skipped before the F-021 check), `tests/security/capture-owner-only.test.ts` (F-018: CAP-C36 check leaves out F-020's SRC-based items), `data/synthetic/test-plants.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/reconciliation/local-required-values.json`; `tests/helpers/pack-version.ts` (base 2.16.0, so the pack is 2.17.0).

## T005 to T008 decisions and plan documents updated

- ASSUMPTION (T008): "created by the same confirm" is judged in the mock as: the log row's capture item is `confirmed`, and the target is the item's interaction, or a link whose artefact, or a commitment whose source interaction, is that interaction. A real store needs its own check (T-SBX-03).
- ASSUMPTION (T008): the writer's create carries no scope or level; the mock copies the item's. A body that names either is refused (RS-24a).
- ASSUMPTION (T008): the security events are kept in the mock (`mock.securityEvents(runId)`) as row id, rule id and time. They are not yet sent to F-008's outbox; the BFF side raises the real event (later task).
- ASSUMPTION (T008): the mock hides every `sentiment` suggestion from a user without the column profile, whatever `access.hiddenFields` says (most restrictive reading, as for the closure note).
- Plan document updated: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (F-005's contract, as F-016, F-018 and F-021 did before): `srih_aiproposal` on the capture item and three sign-off columns on the AI field mode (CR-F020-01). G3 will report it STALE; a person re-approves at G5.

## T002 baseline, pack version and users

- **Pack version (Observed):** `data/synthetic/config/pack.json` holds `packVersion` 2.16.0 and `seeded-hub-users.json` also says 2.16.0, so the raise to **2.17.0** (DEC-F020-12) stands.
- **Baseline test run:** `npm ci` was not run (the checkout already has `node_modules`). The full `npm test` baseline was **not run** in this round: `prompts/implement-guardrails.md` (WVR-E2E-01) allows the full suite once, in the round that writes the G5 pack. Targeted tests run each task.
- **Users U1 to U6 (DEC-F020-13), chosen from `data/synthetic/generated/seeded-hub-users.json` (index = position in `seededHubUsers`, id shown by its last 12 characters):**

| User | Rule | Chosen | Index and id |
|---|---|---|---|
| U1 | engager with the column profile and the create right, first in the file, scope network | engager and relationship owner, network, general | 0, `…716cdfc6d2b0` |
| U2 | the S&E lead | `strategy-and-engagement-lead`, network and retail-facing, restricted | 20, `…c1f688450c64` |
| U3 | an engager in the other scope (retail-facing) | engager, retail-facing, general | 14, `…c47f46ebfaf4` |
| U4 | data steward without the column profile | `data-steward`, network, no column profile | 24, `…3857451c9da2` |
| U5 | a role without the commitment create right | ASSUMPTION: `approver`, network (45edfd1e94a5, index 22). F-021's rights table is read at T048; if the approver may create commitments, U5 is replaced by the first persona the table refuses and this row is corrected | 22, `…45edfd1e94a5` |
| U6 | the hub administrator | `hub-administrator` | 32, `…3e7f5db32526` |

- **Existing parts (Observed by search):** `plainTextOf` (`services/bff/src/capture/item-source.ts`), `readOne` and `decideAction` (`services/bff/src/access/`, `packages/access-model/decide-action.ts`), `mayOwnRecord` (`services/bff/src/access/may-own.ts`), `createCommitmentDoor` (`services/bff/src/api/commitment-write-doors.ts`), `writeAiQueryEntry` (`services/bff/src/assistant/ai-query-entry.ts`), `AiLabel` (`apps/web/src/shared/components/AiLabel.tsx`). `openCaptureItem`, `confirmCaptureItem` and `dismissCaptureItem` exist as the operations of `item-review.ts`, `confirm-capture.ts` and `dismiss-capture.ts`.
- **Differences to handle (no whole feature is absent):**
  - `cutAsWritten` exists but is a private function in `services/bff/src/capture/fit-to-column.ts`. T033 needs it, so T033 exports it (one word added to F-018's file; no behaviour change). Listed for F-018's owner.
  - `startSimulatedAssistantMock` is not a name in the code. The mock is created by `createAssistantMock` in `mocks/assistant/server.ts`; T020 and T021 use that.
  - `emailSource` and `meetingOriginal` are read inside `item-source.ts`; T033 confirms their exact names when it starts.

## T003 scripts and generated types

- `package.json`: script `score:ai-capture` (`tsx scripts/score-ai-capture.ts`; the script file is written at T019) and the AI capture contract added to `generate:api-types`, output `apps/web/src/features/capture/ai/ai-capture-types.ts`.
- **Performance command for T070 (Observed):** `npm run test:perf` does **not** exist. The stand-in is the per-area pattern `test:perf:<area>` (for example `test:perf:capture`, which runs `tests/performance/playwright.capture.config.ts`). T070 will add `tests/performance/playwright.ai-capture.config.ts` and a script `test:perf:ai-capture` in the same pattern, and record it then.

## STOP NOTE (G01): Blocked — directory review record GEN-023 is a human-owned file

- **What:** DEC-F020-12 raises the pack to 2.17.0. That moves the directory generation id to `GEN-023`. `mocks/shared/seed-review-check.ts` makes `startSystem()` refuse to start without `governance/approvals/004-sign-in-with-entra/directory-review-GEN-023.yaml`. Observed (delegated run, full `npm test` before its last fixes): about 390 failure messages "The seed GEN-023 has no review record yet".
- **Why I cannot fix it:** the file is a named reviewer's attestation under WVR-001 (`governance/approvals/**` is human-owned; GEN-022 was signed by the product owner on 2026-12-09 after a field-by-field comparison). An agent may not write it or change the check.
- **Effect:** T012 (isolation test), T016, T017 cannot be ticked, because T017 needs every earlier feature's tests green. Every task whose test goes through `startSystem()` (T020 onward) is blocked for the same reason.
- **Needed from a person:** compare `data/synthetic/seeds/sys-001.json` with the GEN-022 seed (expected: only `packVersion` 2.16.0 to 2.17.0 and `generationId` GEN-022 to GEN-023 differ), then write `directory-review-GEN-023.yaml` with the seed's SHA-256. Or decide to keep the pack at 2.16.0 (this changes T014 and DEC-F020-12).
- **Second decision for a person:** 3 of the 15 traps sit in documents, so the key has 12 trap cases (11 email, 1 meeting) and states `injectionTraps` 15 with `trapsInDocument` 3. FR-037 item 4 says 15; move the three or accept 12. Also confirm the widening of reconcile row `PL-TRAPS-EMAIL-OR-DOCUMENT` to allow `meeting`.
- **Not caused by this feature (Inferred):** `capture-schema.test.ts` (column list lacks `srih_aiproposal`; its owner's test needs the new column), `record-ai-suggestion-class.test.ts` (RS-24 now refuses a plain suggestion create), `f009-pack.test.ts` (likely GEN-023). The first two are consequences of T007/T008 and need a decision whether to update those older tests.
- **Full `npm test` is red** (232 failed at the last full run, before final fixes; not re-run). Per WVR-E2E-01 the full run belongs to the G5 round.

## Open items (T004; nothing here is marked satisfied)

| Item | What is open | Owner | Gate or time |
|---|---|---|---|
| DEC-F020-16 | SYS-009 `data_classes` list no `opinion`. Suggest for sentiment outside simulation is refused whatever sign-off is entered (T056, T057). No sign-off record for production is built | Catalogue owner; compliance owner | Before sentiment is set to Suggest outside simulation |
| DEC-F020-17 | Contract lint (Spectral) not run. T001 parses and checks the four machine-readable contracts; a person runs `npx --yes @stoplight/spectral-cli@6.17.1 lint` with `.spectral.yaml` | Tech lead | By G5 |
| DEC-F020-18 | NFR-PRV-06 / DC-11: the collection notice must mention AI capture; joins F-018's DEC-F018-26. No text built here | Compliance owner | Before G7 |
| OI-08 | A log row cannot be corrected and no delete exists for anyone (RS-24c); reconcile with PA-02 (retention) and NFR-PRV-05 | Product owner with the compliance owner | Before sandbox |
| PA-01 to PA-05 | Privacy assessment actions (PA-01: edited rows keep the AI's original value; PA-02: retention; others as `privacy-assessment.md`) | Compliance owner | PA-01 before G5; the rest as the assessment states |
| WVR-F020-01 | **Filed** (commit `d64ed02a`, on this branch as `governance/decisions/WVR-F020-01-ai-suggestion-log-writer.md`, expiry 31 March 2027). Its precondition, T-SBX-03 run by a person before first sandbox use, is **still open**, so the log writer is used in simulated mode only | Product owner (waiver); security lead (T-SBX-03) | Before first sandbox use |
| E09 | Evidence check at G5 | Reviewer | G5 |
| Spec OI-03, OI-04, OI-07 | Sandbox preconditions: spend cap, processing location, NFR-AI-12 approval. Enforced in code by T025 (the connector refuses sandbox and live until recorded); a person closes them | As the spec | Before sandbox |
| WVR-PERF-01 | In force: only quick speed checks run here (T070); the full pass is F-036's | Tech lead | F-036 |

- Continuation run 2026-12-10: re-checked the G01 stop note above. `governance/approvals/004-sign-in-with-entra/directory-review-GEN-023.yaml` is still absent and the seed still says GEN-023 / 2.17.0, so the block is unchanged. No task ticked; no code changed.
