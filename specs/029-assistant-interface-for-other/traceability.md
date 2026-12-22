# Traceability: Assistant interface for other assistants (F-029)

Written at T037. Every requirement of `spec.md` (FR-001 to FR-030, NFR-001 to NFR-004) with the tasks that build it and the tests that check it. Test names are those of `test-strategy.md`; the file is in the last column. `IF/` is `services/bff/src/assistant-interface/`. Results are in `implementation-notes.md`. A result marked "in process" is simulated, early warning only (NFR-INT-11).

Test files, by short name:

- `ask`, `bad-request`, `access`, `class-and-name`, `withheld`, `faults`, `log-entries`, `no-text-kept`, `read-only`, `sc001-sweep`, `client-mock`: `tests/integration/assistant-interface/<name>.test.ts`
- `client-class`, `leak-sweeps`, `no-outbound`, `offline`: `tests/security/assistant-interface/<name>.test.ts`
- `settings`, `reply-class`, `name-check`, `client-mock-description`, `sandbox-handoff`, `profile-1-5-0`, `identity-mock-client`: `tests/unit/assistant-interface/<name>.test.ts`
- `contract-file`, `replies-match-contract`, `changes-to-other-features`: `tests/contract/assistant-interface/<name>.test.ts`
- `con18-question-set`, `con18-seed-and-key`: `tests/unit/synthetic/<name>.test.ts`
- `fence`: `tests/security/assistant-interface-fence.test.ts` and `tests/security/ring-fencing-surfaces.test.ts`

## Functional requirements

| Requirement | Tasks | Tests (file) |
|---|---|---|
| FR-001 ask as the signed-in user | T007, T021, T023 | T-ASK-01, T-RID-01 (`ask`, `sc001-sweep`) |
| FR-002 same result as the Ask pane, marked AI, with sources | T021, T023 | T-ASK-01, -02, -04, -05 (`ask`, `replies-match-contract`) |
| FR-003 plain text, sources the only links | T021, T023 | T-ASK-03 (`ask`) |
| FR-004 one request id end to end | T021, T023 | T-RID-01 (`ask`; client run record leg in `client-mock`, started system, not run) |
| FR-005 token user only | T015, T017, T022, T023 | T-AUTH-01, -02, -03 (`access`) |
| FR-006 no leak beyond what the user may see | T022, T023, T024 | T-LEAK-01, -02, T-WITH-01 (`leak-sweeps`, `withheld`) |
| FR-007 reply class and name check | T019, T020, T022, T023 | T-CLS-01, T-NAME-01 to -05 (`reply-class`, `name-check`, `class-and-name`) |
| FR-008 ring-fencing surface and probe door | T025, T026 | T-FENCE-01, -02 (`fence`; the started-system probe is `not run`, GEN-038) |
| FR-009 read only; no write operation | T027, T028 | T-WRITE-01 to -03 (`read-only`, `settings`) |
| FR-010 approved assistants only | T004, T015, T017, T018, T022, T023 | T-AUTH-03, -06 (`access`, `client-class`, `profile-1-5-0`) |
| FR-011 no call from the hub to the assistant | T027, T028 | T-OUT-01 (`no-outbound`) |
| FR-012 one mode setting; sandbox and live refused | T016, T018, T032, T036 | T-MODE-01 (`settings`) |
| FR-013 AI off before any name check | T007, T021, T023 | T-OFF-01 (`ask`) |
| FR-014 fixed outcome for every fault | T029, T030, T033 | T-FLT-01, -02 (`faults`); T-OFFLINE-01 (`offline`) |
| FR-015 one entry per question, refusals logged | T006, T022, T029, T030, T036 | T-LOG-01 to -04 (`log-entries`, `no-text-kept`) |
| FR-016 assistant client mock | T005, T012 to T014, T035 | T-MOCK-01 (`client-mock`, started system, not run), T-MOCK-02 (`client-mock-description`) |
| FR-017 question set in the pack | T008, T010 | T-PACK-01 (`con18-question-set`) |
| FR-018 seed item fields, markers, version check | T008, T010, T011 | T-PACK-02, -03 (`con18-question-set`, `con18-seed-and-key`) |
| FR-019 `sys-009` additions | T008, T010 | T-PACK-04 (`con18-question-set`) |
| FR-020 answer key entries | T009, T021 | T-PACK-05 (`con18-seed-and-key`) |
| FR-021 pack version | T011 | T-PACK-06 (`con18-seed-and-key`) |
| FR-022 sandbox hand-off | T031, T032 | T-HAND-01 to -06 listed (`sandbox-handoff`); review at G5 |
| FR-023 client class on every token route | T004, T005, T015, T017 | T-AUTH-04 to -08 (`client-class`, `profile-1-5-0`, `identity-mock-client`) |
| FR-024 contract read by both sides | T002, T012 to T014, T021, T023, T035 | T-CTR-01, T-CTR-02, T-CTRD-02 (`replies-match-contract`, `contract-file`, `client-mock`) |
| FR-025 filter judged from the key and the pack | T024 | T-LEAK-04 (`leak-sweeps`) |
| FR-026 location Australia | T016, T018, T034 | T-MODE-02 (`settings`); `check_residency.py` |
| FR-027 live needs certification | T016, T018 | T-MODE-03 (`settings`) |
| FR-028 permission pack through the interface | T024 | T-LEAK-03 (`leak-sweeps`) |
| FR-029 withheld reply, entry and alert | T022, T023 | T-WITH-01 (`withheld`) |
| FR-030 bad body | T021, T023, T037 | T-BAD-01 (`bad-request`) |

## Non-functional requirements

| Requirement | Tasks | Tests (file) and result |
|---|---|---|
| NFR-001 no network beyond this machine | T012, T033, T037 | T-OFFLINE-01 (`offline`) |
| NFR-002 no processing outside Australia | T016, T018, T034 | T-MODE-01, -02 (`settings`); `check_residency.py` |
| NFR-003 same contract result in both modes | T031, T032 | T-CTR-01 simulated (`replies-match-contract`); T-HAND-05 by a person |
| NFR-004 90% within 30 s | T033 | T-SPEED-01 **not run, deferred** under WVR-PERF-01; the stop rule T-NAME-05 (`name-check`); no timing claim |

The other NFR ids in the tasks are in `nfr-verification-plan.md` with a test for each row.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/029-assistant-interface-for-other/test-strategy.md` | this change | n/a |
| `governance/scripts/check_traceability.py --feature 029 --stage implement` | run at T037 | n/a |
