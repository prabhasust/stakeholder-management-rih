# tasks gate feedback #1

Fix all five blocking findings and the "worth fixing" items. Plan changes need a G3 change request, so re-approve G3 before G4 is re-run.

**Plan (`specs/042-data-warehouse-database-and/plan.md`, as a G3 change request):**
1. CR-F042-01 and routing: R12 (SYS-013), R13 (SYS-023), R14 (SYS-020), R15 and R16 already exist in `data/synthetic/config/seed-routing.json`. Re-plan the new rules with the next free ids, R17 onward. Do not redefine R12 to R14.
2. DEC-F042-09, ports: 3448 (F-041), 3449 (F-027) and 3450 (F-037) are taken in `scripts/local-system/system-definition.ts`. Pick three free ports and record them in the plan.
3. DEC-F042-01 (pack-version task early): keep the decision as it is and move T035 early in `tasks.md`. Do not amend the plan to accept a late bump. Remove the "Proposal for G4" label at L26.
4. Constitution Check: re-run it against constitution 1.6.0, not 1.4.0.

**`tasks.md` (and `analysis.md`, kept consistent):**
- T007 and T008: use the new routing ids from the plan. Rewrite the "only `sys-016/025/026.json` change" check to match.
- T001, T012, T014, T016, T031: use the new ports. Correct the T-DIR-01 mutation string `127.0.0.1:3448` to the new port.
- L7, T009, T017, T019, T021, T023, T025, T027: add the P10 rule (constitution 1.6.0, L167). Each answer-key test counts the answer-key cases it ran and fails when the count is zero. A single shared helper task before T017 is acceptable.
- T009 (T-KEY-02 exemption), T019 (`CT-WH-LOAD-OWN`), T027 (`CT-RP-PUSH-OWN-NARROWER`), T031 (T-DCF-01): seed the `own-G` commitment and the eight-class item through the generator, with answer-key entries. Take expected results from the answer key and remove the exemption.
- T001 and T035: `pack.json` holds 2.31.0, so write "Observed 2.31.0, giving 2.32.0".
- Tag FR-007a in T023, T024 and the Coverage table.
- T029 T-RATE-01: add "(2 a user)".
- T038: list the nine proposed glossary terms in the hand-offs. Note that F-047 carries the SC-011 "integration console sample calls" part. Record that Spectral lint is `not run` and needs a person before G4.
- T035 and T037: list `tests/helpers/pack-version.ts`, `S/sandbox-handoff.md`, `docs/runbook-f042.md` and `docs/release-notes/F-042.md` under "Plan documents updated".
- T005 and T006: mark `[P]` to match the "Parallel opportunities" text.
- Stay within 38 tasks, and no more than 40.

Rejected by the coordinator under DLG-001 (the cloud draft accepted as written; most restrictive option). The plan changes are a G3 change request: list them in the G3 pack for re-approval.
Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
