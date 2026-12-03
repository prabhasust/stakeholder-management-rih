# Independent review: tasks gate

Pass: 1 (E05 test adequacy, plus the tasks and analyze items of `prompts/author-self-check.md`)

Blocking findings: 2

Gate check (earlier gates only): `check_gate.py --gate G3 --feature 007-document-store-connector` **Observed** PASSED (waiver WVR-001 in force). I did not run the G4 check. `tasks.md` is `4b6765edb57c` per the pack and analysis; I did not recompute it.

## Blocking
- `tasks.md` T053, T058, T062, T064, T078 (and the plan's P6 row, ADR-003): The cross-scope move removes the old item as the **service** (`deleteItem`, `Sites.Selected` write) while a signed-in user is present. I checked the sources: `integration-simulation-spec.md` §3.2 line 194 lists "CON-05 SharePoint (**folder set-up only**)" as the service use, and SIM-CON-06 (line 221) and NFR-SEC-A11 (nfr-spec line 144) require the signed-in user wherever a user is present. SYS-004 `acts_as` reads "signed-in user; service for folder set-up" (catalogue line 96). The plan's P6 row (plan.md line 67, line 83) calls P6 a "Condition" and says "no waiver needed". This confirms C1 of `analysis.md`. Approving the tasks would build a service-identity step the baseline does not allow, and nobody has decided it. Fix: a person decides one of: (a) a Part C.5 waiver with owner, compensating controls and expiry, plus a baseline change request for §3.2 and SYS-004; (b) a redesign with no user-present step run as the service; or (c) a recorded interpretation. Then update the plan P6 row and ADR-003, change FR-011 to match (analysis H1), re-approve G3, and revise T053, T058, T062, T064, T078 to the outcome.
- `tasks.md` T071, T075 (test T-AUDIT-01), `mock-specification.md`: T071 expects CON-12's audit read (the SYS-010 mock from F-008) to return an event with the request id of a read made against the documents mock (SYS-004). No plan element, mock specification section or task connects the two mocks. I found nothing in `mock-specification.md` on audit. T075 says "fix the gateway wiring if T071 fails", which leaves the design undecided. As written the test cannot pass in simulated mode, so FR-034 / FS-ACC-08 would be ticked without a working mechanism or left failing. This confirms H2 of `analysis.md`. Fix: state the mechanism in the plan or mock specification (for example the audit mock reads the documents mock's request log, or both use F-008's audit sink), and add the task that builds it. Or narrow T071 to what simulated mode shows (request id in the documents mock log; no access-log operation on CON-05) and move the cross-system evidence to T088.

## Worth fixing
- `tasks.md` T002 / G4 pack item 3: implement stops until F-008 is merged into this branch (**Observed** by the pack: F-008 is not on `main`). That is a correct stop condition, but the approver should know no implement run can start until F-008 merges.
- `tasks.md` T019, T027, T087 (hard-coded "24 seeds"): the count was observed before F-008 merged. Have T002 record the real count and T019 count the files in `data/synthetic/seeds/`. (Analysis M1.)
- Plan P5 says contract lint closes "by G4"; the tasks hand it to T088 and leave it open. The approver should either run Spectral or record that the deadline moves to G5. (Analysis H3.)
- `test-strategy.md`, `connector-specification.md`, `mock-specification.md`, `ring-fencing-residency.md`, `nfr-verification-plan.md`, `privacy-assessment.md` and ADR-001 to ADR-004 are not in the G3 hash list, yet the tasks build from them. The G4 approver should confirm them by hash in the G4 record. (Analysis M2.)
- SC-013's clause "zero label calls by F-018 or F-024" has no task or hand-off. Add it to T089. (Analysis M3.)
- Spec Story 4 s20 says the mock sends change notifications "where real SharePoint sends them", while DEC-F007-09 subscribes to none. T023 checks the description only. Clarify the wording. (Analysis M4.)
- `tasks.md` T006 lists a TLS 1.1 refusal that "passes once T045 exists". That is a test in an earlier phase that stays red until Phase 5. State this in T006, or move the TLS part to Phase 5, so the implementer does not read it as a failure.
- T009 (the port types) and T046, T047, T048 have no test of their own and rely on the type-check or later tests. This is acceptable, because the later tests assert the behaviour, but the first-failing-run table has no row for them.
- T071 should record that it depends on F-008's audit mock shape, which is unknown until F-008 merges.

## Checked and found sound
- E05 check 1: every FR and NFR in the Coverage table has a test task before its build task; test numbers are lower than build numbers in every phase. I read all 41 rows.
- E05 check 3 (unhappy paths): refusals, `forbidden` vs `not_found` equivalence, oversize file, conflict, bad parent, label failure, step failure at each move step, repeat after partial failure, and held-state are all named with observable outcomes (T038, T039, T041, T053 to T056).
- E05 check 4 (grant and refusal): DS-01 to DS-09 each have a grant and a refusal case (T021), and access plants test both MOCK-TEST-PERSONA (grants) and MOCK-READONLY-PERSONA (refusals) (T039). The ring-fence probe has a deliberate-leak test (T044).
- E05 check 5 (connector): contract tests T004 and T020; all five fault types T065 and T024; data-class filter T068; request id T069; nothing lost on failure T065 and T054.
- E05 check 6: tests use the synthetic pack, SEED-USER-nnn personas and "SIMULATED DATA" footers; T014 forbids items outside the pack.
- E05 check 7: T079 and T088 name the tests a person must run in sandbox mode (T-PAR-01) and the evidence they produce.
- Human-owned files: no task writes under `governance/**`, `.github/**`, `prompts/**` or `AGENTS.md`. The one exception, T001 (plan.md and the G3 pack), was asked for by the G3 approval note, and the tasks state it. `tasks.md` carries the rule that it is changed only by ticking boxes.
- Each task names requirement ids, files and a test. Commit format matches AGENTS.md. `[P]` marks are not on same-file tasks, and the same-file order is stated.
- Analysis report: one critical count in one place (`Critical Issues Count: 1`), consistent with the G4 pack.
- No new dependency is added; T003 checks this by comparing the plan's pins.

## Assumed defaults for the approver
None found in `tasks.md`. Decisions DEC-F007-01 to DEC-F007-17 are cited from the plan, not new.
