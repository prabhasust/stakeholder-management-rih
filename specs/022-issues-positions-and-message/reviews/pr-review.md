# Independent review: pr gate

Pass: 1

Blocking findings: 4

Gate state (Observed): `check_gate.py --feature 022 --gate G4` fails only on G3 STALE for three contract files that T002 and T021 told the implementer to change (`contracts/issues-positions-bff.openapi.yaml`, `contracts/message-library-answer-key.schema.json`, `contracts/record-store-f022.openapi.yaml`), and on G4 STALE for `tasks.md`. Both are expected at this gate. Plan documents also changed by the tasks (listed in `implementation-notes.md`): F-005 `record-store-webapi.openapi.yaml`, F-006 `access-bff.openapi.yaml` and `data-model.md`, `access-log-entry.schema.json`, and `plan.md`, `contracts/issues-positions-ui.md` and `test-strategy.md` from tasks feedback 1 and 2. A person re-approves these here.

## Blocking
- `tasks.md` T026–T085 (and T003): 62 of the 86 tasks are open. The branch holds only the data layer (T001–T025: contracts, canonical model, store mock and connector rules, access rights, synthetic pack). Observed: `services/bff/src/api` has no issue or position door files, and `apps/web/src/features` has no issues or message-library folder. US1 (issues), US2 (library), US3 (approval), US4 (draft privacy and discard) and US5 (review dates) are not built, and no screen exists. Approving would build the wrong thing: a feature whose user stories are missing. The G6 pack itself says "Blocked". Fix: complete T026–T085 (tests first), or the owner decides the scope split (OI-F022-TASKS-01) through a change request before the PR is approved.
- Full test run (`.sdd-verify/verify.log`, as recorded in `implementation-notes.md`): the run exits 1. The pack change to 2.31.0 breaks earlier-item tests (`document-pack` `syn_chk_02` digest, `fr_027`/`fr_032` "earlier row unchanged", `fr_041` pack version, `fr_015` audit entry). Fix: add the named F-022 exclusion lists as earlier features did (T086), then re-run only the failed files. A person must also write the GEN-034 review record under `governance/approvals/` (about 15 system suites cannot start without it).
- `implementation-notes.md`, "How to read this change": the section reads "(Written by T075.)" and T075 is open. The PR has no "How to read this change" note (E06 check 7, RD standard). Fix: write it once the code is built.
- `tasks.md` T003 is open and the approved plan documents still say RS-20 to RS-26 while the code and contracts use RS-38 to RS-44 (DEC-F022-10). The documents and the build disagree, and a person must decide the renumbering. Fix: a person rules, and the plan documents (or a change request) record RS-38 to RS-44.

## Worth fixing
- `implementation-notes.md` T020–T025: the changed Q-026 and Q-032 assistant outcomes that T024 asks for were not enumerated, and the F-028 comment in `assistant-question-set.ts` (SB-06) still describes the old assumption.
- `implementation-notes.md` T017: `access-visibility-routes.test.ts` (`network` and `retail-facing` engagers) fails because the seeded position rows hold no `audience`. It is said to be fixed at T023/T025, but the full run was not shown passing after that. Re-run it.
- Type-check has 2 errors the notes call pre-existing (`risk-register-view.test.ts`, `ProposalPanel.tsx`). Nothing here shows they are not caused by this branch's base. Confirm with the base branch.
- No security scan command exists in `package.json` (`scan: not run`), and `spectral` is not installed, so GTE-ARCH-03 is unproven. The AGENTS.md rule asks for all five checks before "done".
- `test-results/interaction-store-calls.json` is modified (125 lines removed) in the working tree. It looks like a test run artefact. Do not commit it, or say why.
- `uat.md` is untracked and the G6 pack says its scenarios cannot run until the features are built.
- Stack-wide wording: the status says T001–T025 are "met in simulated mode". Per the guardrails the mock is early warning only. Access rules, tamper and refused-write evidence need the sandbox run listed in T071 (not written).

## Checked and found sound
- The data-layer work as described is consistent: tests first with recorded failing runs (T001, T005, T008, T010, T012, T020), then passing runs; no expectation weakened, per the notes.
- Deviations are recorded as ASSUMPTIONs with reasons (contract versions 1.7.0 and 1.3.0, `discardOpenDraft` with `If-Match`, `timeout` versus `outcome_unknown`, fail-closed audience on `position-return`).
- `tasks.md` was changed only to tick boxes and to add T086, and the added notes went to `implementation-notes.md`; the implementer touched no human-owned file beyond the contracts the tasks named.
- Residency, Graph-scope, build and lint checks are reported as passing in the notes. I did not re-run them in this review (not run).
- The new `position-return` table is kept out of the generic doors and has no kind class (fail closed).
- No real data, secret, live connector or non-Australian region was seen in the files I inspected (inspection only).
