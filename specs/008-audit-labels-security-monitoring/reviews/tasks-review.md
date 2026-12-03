# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` (now `de7d294746b0`, the hash the G4 pack records) and `analysis.md` (`359f057f0249`, also as the pack records), against `E05-test-adequacy-review.prompt.md` and the Tasks and analyze list in `prompts/author-self-check.md`. Earlier pass: `Pass: 1`, four blocking findings. I did not run the G4 check (the gate under review); I checked the G1 to G3 records only as far as the tasks rely on them. G3 is approved in `G3.yaml` (`ceaa7557efea`), and the plan has changed since that approval (`10c7df73c984`, the OD-2 and OD-3 rows). The plan is re-approved with this gate, so that change is expected. Human-owned files: `git status` shows only `docs/architecture/architecture.md` modified; the import rule in `.dependency-cruiser.cjs` was committed by Prabha Periasamy (`e8aa82c`), not by the run.

## Earlier findings (Pass 1)
- Blocking 1 (`reason=` still in three documents, no task): **fixed.** T123 is the first task (`tasks.md:187`), cites FR-010 and the three lines.
- Blocking 2 (cursor reset has no failing test): **fixed.** T065 (`:298`) tests a cursor issued before reset gets 400; T077 (`:313`) builds it; T069 (`:302`) tests re-read from the first page with no event sent twice.
- Blocking 3 (closing tasks wait behind F-005): **fixed.** Phase 7 closing tasks (`:368` to `:387`) come before Phase 8 (`:389`), which holds only the adapter tasks; T124 (`:397`) closes the adapter rows.
- Blocking 4 (OD-2 and OD-3 as G4 conditions): **fixed by decision (option b).** T003 (`:190`) and the Phase 5 gate (`:331`) hold T086 to T096 until both are recorded as met; the plan's decisions table records the change (`plan.md:345` to `:346`).
- Worth fixing 1 (import rule absent): **fixed.** `.dependency-cruiser.cjs:28` has `security-domain-imports-nothing-outward`.
- Worth fixing 2 (F-009 and F-043 change not in change requests): **fixed.** `change-requests.md:43` (CR-F008-05).
- Worth fixing 3 (T022 `[P]` on a shared file): **fixed.** No `[P]` on T022 (`:224`), with its proof stated.
- Worth fixing 4 (Phase 5 dependency line): **fixed.** `:405` reads "after Phase 3 and the T003 gate".
- Worth fixing 5 (T032 fault names abbreviated): **fixed.** `:237` names all six.
- Worth fixing 6 (T003 test pointing at T096): **fixed.** `:190`, "test: none (recorded state)".
- Worth fixing 7 (NFR-DAT-03 row without test): **fixed.** Coverage row `:77` lists T087 and T089.
- Worth fixing 8 (FS-ACC-03 carrier): **partly fixed.** See the first worth-fixing item below.
- Worth fixing 9 (NFR-SEC-A06, A11, SIM-RT-08 without failing test): **accepted.** The coverage note (`:21`) states it.
- Worth fixing 10 (analysis wording L1, L4): **left for the next spec revision,** as the pass 1 review allowed.

## Blocking
None.

## Worth fixing
- `tasks.md:432`, Sources used, plan row: records `ce81b16f1028` "Ready for review (G3)". The plan now hashes to `10c7df73c984`, after the OD-2 and OD-3 rows were added. Fix: change the hash to `10c7df73c984` and the label to "revised at tasks feedback 1; re-approved with G4".
- `tasks.md:62` (Coverage row `FS-ACC-03 | T115 | —`) and `tasks.md:377` (T115): the coverage row says T115 carries FS-ACC-03, but T115 says it is "not claimed as covered" and has no carrier. The G4 pack's reviewer note (`governance/packs/008-audit-labels-security-monitoring/G4-pack.md:45`) concedes this, because dropping the ID fails `check_traceability.py`. Fix: change the coverage row to "no carrier yet (recorded in T115)". The approver should decide at this gate whether to accept that gap, or to add a carrier in a spec revision. This is a gap in what the spec claims, not in what gets built.
- `tasks.md:187` (T123 test): "`grep` finds no event detail" cannot be checked mechanically. `data-model.md:116` names the `reason=` key in prose and stays after the change. Fix: state the check as "no `reason=` pair in the event details at `data-model.md:118`, `architecture.md:276` and `:362`; `:116` names the key in prose and stays".
- `analysis.md:12` and `:58`: "Critical Issues Count: 0" appears twice. The author self-check asks for one count in one place. Fix: keep the count at the top and remove the one at `:58`.

## Checked and found sound
- **Test-first order (E05 check 1 and "tests come first"):** every FR-001 to FR-037 still has a "Write failing test" task. T123 is a document change, and its proof is T041, which comes after it. That is stated in the task.
- **Fixes did not break a count or an order.** The task count is 124 (`grep` on `- [ ] T`), matching the G4 pack and `analysis.md`. Each build task still names the test that precedes it. T077 and T069 cursor rules match the T065 test. The Phase 8 dependency line and the stop condition for F-005 (`:15`) agree.
- **Human-owned files (E05 check 6 and the no-write rule):** no task writes `AGENTS.md`, `CLAUDE.md`, `.github/**`, `governance/**`, `prompts/**`, `.dependency-cruiser.cjs`, `.spectral.yaml` or `policy/**`. T103 writes `connectors/README.md` and `mocks/README.md`, which are not human-owned.
- **Connector tests (E05 check 5):** T038 covers the five fault types for all three connectors; T039 covers the data-class filter and the request identifier. Unchanged from pass 1.
- **Synthetic data and sandbox (E05 checks 6 and 7):** T023 to T026 cover the pack; T097 is the sandbox hand-off. Unchanged from pass 1.
- **Pack matches the files (author self-check):** the G4 pack records `tasks.md` `de7d294746b0` and `analysis.md` `359f057f0249`, both matching the files as they stand. The spec hash `a94371522242` in the Sources table matches `spec.md`.
- **Cursor rule and contract:** the privileged-access contract declares `cursor` on both read operations (`contracts/privileged-access-mock.openapi.yaml:68`, `:109`). The reset operation (`:270`) says "empty starting state" and does not mention cursors. The G3 note carried the cursor rule to tasks, so T077 is where it is specified. I did not check the contract's 400 response bodies.
- **Import rule and base branch:** the rule now exists on `sdd/F-008`, so T002 passes on this branch. It was not merged into the base branch as the tasks assume; the base merge will have to carry the same hunk.
- **Dependency order:** bdacbb6 (the catalogue change T001 reads) is an ancestor of this branch.
- **Assumed defaults for the approver:** none in `tasks.md`. OD-2 and OD-3 are decisions (option b), not assumptions. The four open checklist items remain open by the G3 decision.

Verdict: no blocking findings. Four worth-fixing items, one of them (FS-ACC-03) needs the approver's decision at this gate.
