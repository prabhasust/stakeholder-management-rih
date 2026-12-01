# Independent review: pr gate

Pass: 1

Blocking findings: 5

Gates before G5: `check_gate.py --feature 005 --gate G4` fails (**Observed**) on G3 STALE for `contracts/records-seed.schema.json`. G4's own record stands. See finding 5.

## Blocking
- `specs/005-record-store-connector-and/tasks.md`: only 28 of 98 tasks are ticked (**Observed**: 28 `[x]`, 70 `[ ]`). T029 to T098 are not built, and the first of them is the mock service, the connector, the retry/breaker wiring and the BFF-facing port. The branch delivers the seed work and shared extensions, not "Record Store Connector and Data Model". Fix: finish T029 to T098 (G4 decision 6 says to continue in order, test first), then send the branch back to G5.
- `mocks/record-store/` (missing), `connectors/record-store/` (one 22-line `contract.ts` only), `scripts/start-local.ts`: the SYS-006 mock server, the connector, its error mapping and `startLocalSuite` do not exist (**Observed** by listing the folders). FR-030 to FR-034 and the connector requirements have no implementation. Fix: build T031 to T036 and the connector tasks.
- `npm test`: red (**Observed**, this run): 8 test files and 3 tests fail (691 of 694 tests pass). Failures include `tests/integration/records-mock-start.test.ts` (`startLocalSuite` is not a function) and the `mocks/record-store` boundary and operations tests. Tests were written first and stay red because the code is absent. AGENTS.md requires all five checks before "done". `npm run build` and `npm run lint` pass. Fix: build the missing code until `npm test`, type check and scan pass.
- `specs/005-record-store-connector-and/implementation-notes.md` ("How to read this change", line ~36): reads "Written at T098"; there is no note, and no `G5-pack.md` in `governance/packs/005-record-store-connector-and/`. Standard E06 check 7 and the readability standard need the note to match the diff. The file also still describes the two stop notes as open; the G4 note (G10 decision) says they are closed. Fix: write the note and the G5 pack once the build is complete; update the notes to the current state.
- `specs/005-record-store-connector-and/contracts/records-seed.schema.json`: changed after G3 approval (G3 hash `4c8842db08b7…` against disk `99adb7fe04b9…`), and no task tells the implementer to update it, so this is not the allowed stale exception. The G4 note (decision 4) accepts the edit as a decision, but the G3 record is still stale, and `spec.md` FR-041 (line 282) still carries the old counts rather than decision 3 ("the pack's CON-08 access plants, four today"). Fix: the person re-approves G3 for the contract change, and FR-041 and its tests are amended as decision 3 states, then spec re-approved at the code gate.

## Worth fixing
- `governance/approvals/005-record-store-connector-and/G4.yaml` is edited in the working tree (uncommitted) and `governance/stops/…converge-g3-stale-seed-schema.md` is untracked. G4.yaml is human-owned; its notes are a person's decision, so this is expected, but commit them with the branch so the record matches what is reviewed.
- `implementation-notes.md` "Plan documents updated: None yet". Decision 6 asks for a mock-specification note on the pack's real-interface form; confirm it is made once the mock is built.
- The "Verification fix attempt" sections in the notes repeat each other; merge them when the notes are rewritten.

## Checked and found sound
- Seed generation: `npm run build` and `npm run lint` pass (**Observed**). The notes report 82 hub-record items and 20 access plants in the pack, and 84 rows in `sys-006.json`; I did not recount these, because the seed files sit under F-048's generator and the access-plant count is under a G4 decision. A later pass should count `data/synthetic/seeds/sys-006.json` against Story 3 scenarios 12 and 17.
- Shared extensions (`connectors/shared`, `mocks/shared`) keep F-002 defaults per the notes, and 133 test files pass.
- Protected files: the only human-owned files differing from `bdd8b0c` are `G4.yaml` (a person's decision record) and the stop note; no run edit to `AGENTS.md`, `CLAUDE.md`, `.github/` or standards found.
- No connector set to live, no secret or region outside Australia found in the files I opened (the full diff was not read, since the feature is incomplete).
