# F-024 Implementation Notes: Documents and correspondence

Branch `sdd/F-024`. Nothing is committed, pushed or opened as a pull request (implement-guardrails). Evidence is **Observed** (run in this session) unless marked **Inferred** or **not run**.

The repository root also holds an `implementation-notes.md` that belongs to F-043. It is not touched here; `tasks.md` names this file.

## How to read this change

(Written at T105. Until then the Progress list below is the record.)

## Plan documents updated

- `specs/024-documents-and-correspondence/contracts/document-bff.openapi.yaml` and `contracts/document-answer-key.schema.json` (T001, below).
- `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (T009), `specs/006-access-model/data-model.md` §13 rule 1 (T014), `mocks/record-store/SPEC.md` and `connectors/record-store/SPEC.md` (T010, T011).
- `specs/007-document-store-connector/contracts/document-store-port.md` (version 1.1.0), `specs/007-document-store-connector/connector-specification.md`, `connectors/document-store/SPEC.md` and `mocks/document-store/SPEC.md` (T012, T013).
- `docs/architecture/architecture.md` §20.4 S1 (T003): the success line now lists `already_stored` with a note that nothing new is applied (M-26), and the failure list names `document_removed` (M-27). This was carried G3 item 1.

## Decisions taken by default

- **ASSUMPTION (T008, T014): the soft-delete versus archive split is F-024's own check, `mayRemoveDocument` in `services/bff/src/documents/removal-rights.ts`; F-006 is not changed.** `plan.md` line 288 and BRU-010 say the S&E Lead soft-deletes and the Data Steward archives. F-006's `decideAction` only tells the kind apart for the interaction and the commitment (`TABLES_WITH_REMOVAL_KINDS`), and F-006's answer key (an approved artifact) says both roles may delete a document whichever kind is asked. **Observed:** I first added `srih_document` to that list; `tests/security/access-mock-parity.test.ts` then failed on four `delete srih_documents none` rows, so I reverted it. Option taken: keep F-006 as is, and have the `removeDocument` door ask F-006 first and then `mayRemoveDocument`, which allows the kind's one role and nothing else, and refuses a delete that names no kind (fail closed, no new grant). CR-F024-02 does not name this; a person may prefer to move it into F-006 at G5.

## Fail-first evidence (P10)

- **T001 (Observed):** `npm test -- tests/contract/document-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` first failed with 3 failures: `DocumentSettingsView` slots built with `allOf` left an object schema without `additionalProperties: false` (3 places in the schema, 6 in the two settings operations), and `AttemptCase.input` in the answer-key schema was an open object. Both are contract defects and are fixed in `contracts/` (T001 allows this): the three slots are now explicit objects with `value` and `version`; `input` lists the property names the request bodies and path parameters use. `SettingSlot` is now unused and left in place.

- **T005 (Observed):** `npm test -- tests/contract/record-store-f024.contract.test.ts` first ran 33 tests: 31 failed (`could not create document: bad_data … parentTable` from the unchanged mock; the answer-key part fails because `data/synthetic/answer-key/document-answer-key.json` does not exist). **Two passed before any code**: "a parentTable outside the enum is bad_data" and "a refused second write applies nothing". Both pass today only because the unchanged store refuses the unknown column `parentTable`; they become meaningful once T009 to T011 add it. They are not recorded as failing runs (P10 gap, recorded here).
- **T007 (Observed):** `npm test -- tests/contract/record-store-f024-cascade.test.ts`: 3 of 4 failed (`bad_data parentTable`). The fourth (a document with no `parentRecord` keeps today's person-link selection) passes on the unchanged mock by design: it guards that behaviour, so it is a regression guard and not a fail-first test.
- **T008 (Observed):** `npm test -- tests/unit/document-access-grant.test.ts`: 4 of 9 failed. The tables `srih_documentlink` and `srih_documenthistory` have no class, and **`delete` on `srih_document` is allowed to both the S&E Lead and the Data Steward whichever removal kind is named**, because `TABLES_WITH_REMOVAL_KINDS` lists only the interaction and the commitment. See "Decisions taken by default": the test was then reshaped so the kind split is asserted on F-024's `mayRemoveDocument` (which did not exist, so the file failed to load: **Observed**) and F-006's actual behaviour is asserted as it is. 11 tests pass after `removal-rights.ts` was written.

- **T006 (Observed):** `npm test -- tests/contract/document-store-f024.contract.test.ts`: 24 tests, 11 failed (retention label not sent; `relabelDocument is not a function`; a type code over the old seven or of 100 characters is `bad_data`; the answer key file is missing). **13 passed before any code and are regression guards, not fail-first tests** (P10 gap, recorded here): a failed label call gives `stored_label_not_applied`; a service identity is refused on `storeDocument`; the four malformed type codes are refused; live mode is refused; the four store fault shapes (their retention-label input is ignored by the unchanged connector, so they prove the fault behaviour only). The labels mock is stood in for by F-007's CON-12 test double (`tests/helpers/document-store-harness.ts`), which this task extends to record and read back `retentionLabelName`. Until T013 the test reaches `relabelDocument` through a local type (`WithRelabel`); T013 removes that cast.

## Progress

- T001 — 2026-12-10 — `npm test -- tests/contract/document-bff-contract.test.ts tests/contract/record-door-conventions.test.ts` — 13 passed (2 files).
- T005, T006, T007, T008 (failing tests written and seen to fail; their green runs are T009 to T014 and, for the answer-key parts, T020) — 2026-12-10 — see "Fail-first evidence".
- T009 — 2026-12-10 — `npm run type-check` passed; `npm test -- tests/contract/record-store-f024.contract.test.ts` read back the seven columns and accepted the two new tables.
- T010 — 2026-12-10 — `npm test -- tests/contract/record-store-f024.contract.test.ts tests/contract/record-store-f024-cascade.test.ts tests/integration/records-mock-description.test.ts` — all pass except the answer-key part of T005 (fully green at T020, by the task).
- T011 — 2026-12-10 — same run; `npm run type-check` passed; F-005, F-016 and F-018 record-store suites run (see the T014 line).
- T014 — 2026-12-10 — `npm test -- tests/unit/document-access-grant.test.ts tests/contract/record-store-f024-cascade.test.ts tests/integration/records-mock-scope-change.test.ts tests/integration/access-scope-change.test.ts tests/unit/access-decide-action.test.ts tests/security/ring-fencing-surfaces.test.ts tests/security/document-store-ring-fence-probe.test.ts tests/unit/access-vocabulary.test.ts` — all pass.
- T012 — 2026-12-10 — `mocks/document-store/description.ts` and `SPEC.md`: "Holds (F-008 D-Q5)" replaces "Retention labels and holds (F-008)". `tests/integration/documents-mock-state.test.ts` changed to match (it asserted the old text).
- T013 — 2026-12-10 — `npm test -- tests/contract/document-store-f024.contract.test.ts`: 22 of 24 pass; the two failures are the answer-key reads (T020). `relabelDocument` and `retentionLabelName` are in the port (1.0.0 to 1.1.0), the connector and the gateway (`relabel`). `tests/integration/document-store-identity.test.ts` (T-OPS-01) changed from eight to nine operations, which the port change requires. The F-007 and F-018 suites (`document-store-*`, `documents-*`, `f009-mover-documents`, security doors): 260 of 262 pass. **`document-store-offline.test.ts` is red only because it re-runs every `document-store-*.test.ts`, the T006 file included, whose answer-key tests wait for T020**; it goes green with them. `tests/support/f009-documents-world.ts` gains a refusing `relabelDocument` so the port type holds.
- T003 — 2026-12-10 — read §20.4 S1 beside `plan.md` Summary item 2 (the plan's `already_stored` and `document_removed` now appear in S1's success and failure lines); no code test applies.
- T002 — NOT DONE (2026-12-10) — `npm test` (full suite) was started twice: once in the foreground (moved to the background at 600 s) and once as that background task; the harness stopped it at its 10-minute background limit with no summary line (**Observed**: no "Test Files" line, so no pass or fail result exists). The sandbox allows no longer run, and the guardrails forbid re-running full suites for a cleaner result. T002 stays unticked. Next free pack minor version: `2.17.0` (**Observed**: `data/synthetic/config/pack.json` is `2.16.0`; no other `2.17.0` in `specs/` except this feature's `research.md`). A person should run `npm ci` and `npm test` outside the harness limit, or split the run by directory, and record the result here.
- T004 — 2026-12-10 — `npm run generate:api-types` wrote `apps/web/src/features/documents/document-types.ts`; `npm run type-check` passed.

## Verification failure review (fix-failures round)

Verify log had two failing tests; no code or test was changed.

- `tests/contract/record-store-f024.contract.test.ts` sc_011 ("every SYS-006 entry has CON-08 results"): expected. It reads `data/synthetic/answer-key/document-answer-key.json`, which T018 and T020 write (both still unticked). T005 says this part is green only at T020. Nothing to fix before then.
- `tests/unit/timeline-block.test.tsx` "focus moves to the new 'Try again' button": passes when run alone (observed); failed under the full parallel run. Load-timing flake, not touched by F-024.
- Same file, `sim_mck_05 duplicate succeeds with nothing doubled` (first shape): fails intermittently when the setup `create` hits the 100 ms `attemptTimeoutMilliseconds`; passed in the full run and in 3 of 4 shapes on re-run. Cold-start timing; a person may want to give the setup create a longer timeout.
