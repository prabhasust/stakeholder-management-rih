# Independent review: tasks gate

Pass: 1
Blocking findings: 4

Reviewed `tasks.md` (111 tasks, H1 to H6) and `analysis.md` against E05 and `prompts/author-self-check.md` (Tasks and analyze). G3 check: **Observed** `GATE CHECK PASSED` (I did not run G4). I rechecked the analysis report's main claims myself and they hold: `19ea4778f` is not an ancestor of HEAD (**Observed**; it is on `chore/sdd-factory-setup`), the G3 notes carry the quoted instructions (**Observed**), and `test-strategy.md` has no rows for the nine ids named in I2 (**Observed** for T-HARNESS-01, T-CALL-01 and T-NAV-01; the rest taken from the analysis).

## Blocking
- `tasks.md` T083, T103; `test-strategy.md` T-SRC-01 (analysis I1): The G3 ruling says the job's refusal entry "carries who (the service identity), when and what". T083 and T-SRC-01 check only target, operation, outcome and reason, and T103 says "target, operation, outcome and reason **only**". An implementation could drop who and when and still pass, which breaks FR-014 and US4-5 as the approver ruled. Fix: add the service identity and the time to the T083 checks and the T-SRC-01 row, and reword T103 to "no payload, receipt id or grant".
- `tasks.md` H1, T002(c), T046, T094, T098 (analysis G1): H1 still treats OI-F045-SVC as open, but G3 records it as approved in commit `19ea4778f`, which this branch does not contain (the catalogue here has no "policy watch" text). No task or action brings that base in. Left as written, the started system leaves the job unregistered. T094 and T098 could then pass on the "not registered" path alone, and FR-016, FR-017 and SC-006 would not be shown end to end. Fix: add a human action or first task to merge the base, change H1 to "approved at G3, commit 19ea4778f", and make T046, T094 and T098 prove the registered path through `startSystem()`, keeping "not registered" as a negative case with a test fixture.
- `tasks.md` (no task; analysis G2): The G3 notes tell the next stage to fill in `privacy-assessment.md` §6 from the product owner's answers (DEC-F045-P03-CON16) and to mark the G3 conditions P6 and P8 as met. No task does it (**Observed**: no mention of `privacy-assessment` or `DEC-F045-P03` in `tasks.md`). Threat L6 (REG-004 / DC-09) then has no recorded closure. Fix: add a task after the base merge that does this and lists both files under "Plan documents updated" for re-approval.
- `tasks.md` Rules line 20, T109, H4 (analysis G3): The G3 ruling says "The tasks stage adds a task for [the Spectral lint's] fixes". None exists, and the rules forbid editing `contracts/`, so a lint fix has no path at all. Fix: add a task after H4 that applies the Spectral findings to `policy-watch-bff.openapi.yaml` under a named change request and re-runs T-CTR-01. List the contract for G3 re-approval, and say in the rules that this task is the one exception.

## Worth fixing
- Analysis G4: FR-014 requires an audit of each watch item stored (who = service identity). `data-model.md` §7 meets it through the store's change history, but no test checks it. T039 asserts "0 access-log entries by the job", which is easy to misread. Add a check of one `watchItemStored` change-history entry per stored or updated item to T036 or T039, and make the T039 wording about access-log writes.
- Analysis G5: nothing tests that the schedule follows `policyWatch.readIntervalDays` (2 days runs after 2 days and not after 1). T013 tests the definition only.
- Analysis I2: the Format line says the test-strategy row is the pass condition, but nine test ids have no row. Add the rows or say the task text is the pass condition.
- Analysis I3: the narrowing of FR-010 and US3-1 by DEC-F045-07 and -08 (the cap on CON-16 calls, the receipt id shown only to Q4 roles) should be recorded in `G4.yaml` or raised as a spec change request, because the spec outranks the plan (A4 rule 1).
- Analysis L1 to L5: mistyped ids that the traceability script cannot see (`SYN SEED-02`, `NFR PERF-10`, `NFR UX-01`, `BRU-010`); T013 tagged FR-003 instead of FR-001; the FR-011 coverage row lists T106; T058 omits the 14-call lost-race budget; no test for a consultation already closed when first read; T028, T102 and T104 lack the "passes when written; say so in the notes" wording that T003 has.
- The coverage table (line 288) lists T106 as a build task for FR-011, which is wrong, as in L2.
- The report's metrics say 4 high findings but `Critical Issues Count: 0`. This is consistent with the analysis protocol, but I rate the high findings I1, G1, G2 and G3 as blocking for the reasons above. The approver should read them as such.

## Checked and found sound
- Tests come first: each build task names the test task it satisfies, and the order of test then build holds in every phase. The places where a test passes when written (T003, T017, T028) are flagged or provable by planted cases.
- Each test task says what a caller observes (a response, a refusal, a logged entry). Refusal cases are paired with grants for the access rules (T006, T021, T053, T056, T096).
- Zero-count guard on answer-key cases is a rule for every test (line 18). Synthetic data only is stated (line 15). Credentials in tests are fakes.
- No task writes a human-owned file. The `answer-key` isolation rule, the `contracts/` freeze and the CI-workflow rule are stated. Ids with no build task are listed with their carriers, and T110 covers the sandbox hand-off.
- Traceability: **Observed** by the analysis (`TRACEABILITY PASSED`), and the coverage table covers every FR and NFR. The analysis report has one critical count, in one place.
- No new package or external service. Changes needing a change request cite CR-F045-nn.
