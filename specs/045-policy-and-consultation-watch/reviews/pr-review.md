# Independent review: pr gate

Pass: 6

Blocking findings: 1

## Gate state (first item)
- G3 is expected STALE for the plan documents and contract the tasks told the implementer to update (`plan.md`, `research.md`, `contracts/policy-watch-ui.md`, `architecture/change-requests.md`, CR-F045-14). A person re-approves them at this gate. I did not run the gate check for G5.
- Base drift is not a finding.

## Earlier findings (pass 5)
- Pass 5 blocking: none. Worth fixing: `test-results/` not restored — **not fixed** (`git status` still shows deleted and modified files there; feedback 5 asks for `git checkout HEAD -- test-results` as the last step). Nothing is committed (changes are uncommitted) — **not fixed**. Typo in the test name, stand-in test, bundle margin, FS-R3-03, person steps: unchanged, still open for the person.

## Feedback 5 rulings
- Ruling 1 (empty list on fresh start): **addressed.** `tests/e2e/policy-watch-screens.ts` `startWatchRead` starts the `policy-watch-read` job through the BFF job control and polls it; it writes to no store. It is called from `signInAndOpen`, the keyboard case in `policy-watch-a11y.spec.ts`, and the speed spec. The cause and the choice are in `implementation-notes.md`. The implementer reports 27 a11y cases passing from a fresh start. I did not re-run the browser specs.
- Ruling 3 (guard): **fixed.** `role-lens-key-f042-guard.test.ts` also removes F-045's issue ids before comparing. I ran it: 2 tests pass. The list holds four ids, not the three the ruling named, because `PACK-ISS-80003` is in the key too; this is explained in the code comment and notes. Answer key not touched.
- Ruling 2 (register list UI-01): **not fixed.** See Blocking.

## Blocking
- `implementation-notes.md` "Register list (ruling 2)" and no code or test change: the coordinator's ruling 2 (UI-01 fails on F-045, passes on base) is neither fixed nor ruled out. The implementer could not reproduce it, found that the owner filter's option 1 (`Synth InternalNET`) lists 0 stakeholders for the spec's user, and could not compare with the base. So the cause is undecided and a person must decide. Fix: a person runs the implementer's probe on base `b968ca88f3`. If NET lists stakeholders there, F-045's data changes it: fix the data and add the failing test that ruling 2 asks for. If not, record in `implementation-notes.md` that the spec is order- or timing-dependent on base too, and have the coordinator withdraw ruling 2.

## Worth fixing
- `test-results/` still not restored and nothing committed (see above). Do the checkout last and commit as `T### [FR-009] summary`; commit nothing under `test-results/`.
- The a11y fix depends on a job-control admin token (`SRIH_E2E_ADMIN_TOKEN`) from global setup. The implementer says it works; a person should see one fresh-start run pass.
- The notes record a full `npm test` failing 15 tests under load (timeouts), re-run alone passing. That is a test-configuration decision for a person (DEC-TEST-LOAD-01); it is recorded, not hidden.
- Bundle: unchanged web code, 179,990 of 180,000 bytes (Inferred by the implementer; I did not run bundle-size).

## Checked and found sound
- **Observed (by me):** `vitest run tests/unit/role-lens-key-f042-guard.test.ts`: 1 file, 2 tests pass.
- Diffs read: the change is limited to the e2e setup, the guard, and notes. `tasks.md` is not changed. No production code was touched, so no budget, secret, region or live-connector concern arises.
- `startWatchRead` asserts the run is accepted (202), ends `succeeded` or `partial`, and did at least one item, so it would fail if the read did nothing.
- I did not run lint, type check, build or the browser specs.

## Assumed defaults for the approver
| Default | Where | Effect |
|---|---|---|
| An administrator need not see the responsible person's id in settings until a name can be shown | `implementation-notes.md`, round 3 ruling 6 | Stricter data handling; no control weakened |
