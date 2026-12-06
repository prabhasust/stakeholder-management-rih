# pr gate feedback #4

Code gate decision 4 for F-019 (coordinator agent under DLG-001, 6 Dec 2026). The ring-fence diagnosis is accepted: the register probe test never passed `--assistant-door`. The fix only adds the plan and stricter assertions, and the probe and the meaning of "reached" are unchanged. **The gate stays closed for one reason: the two offline wrappers fail, and the cause is not machine load.**

Observed by the coordinator on sdd/F-019 at 58dc364 plus the uncommitted §13, with each file run alone, one at a time, after the builders' test runs had ended:
- `tests/infra`: 10 files, 71 tests passed. The bicep time-outs were load. Closed.
- `tests/integration/access-offline.test.ts`: refusal passes; **grant fails, the child run ends with status 143 after 168 s**, well inside its 420 s limit. The last 3,000 characters of output are only `con-01` log lines, so the cause is not shown.
- `tests/integration/records-offline.test.ts`: **"passes" fails, the child run ETIMEDOUT at 600 s** (status 143).
- Run directly, the access offline suites pass (§13). Both wrappers pass on the base branch (F-017 closed with them green). So something F-019 added makes the wrapped child runs end badly or never end. A likely suspect, not proven: a started system, the assistant mock or a server from `tests/helpers/started-system.ts` or `assistant-mock-harness.ts` that is not closed, so the child Vitest never exits, or a process signal that reaches the child.

Decided:
1. Run each wrapper's child exactly as the wrapper does (`node node_modules/vitest/vitest.mjs run --config vitest.access-offline.config.ts --maxWorkers=2`, and the records one), with its full output saved to a file. Find what is still running or what stops it: open handles, servers left listening, child processes, a hanging test file. Compare with the base branch if needed.
2. Fix the cause in the code or the test helpers, test-first where it is a behaviour (for example a failing test that the started system closes every server and port it opened). **Do not raise a time limit, skip a suite, drop a file from an offline config or loosen an assertion.** Do not mark anything flaky.
3. Record the cause, the evidence and the fix in implementation-notes.md §13, as Observed. Commit-ready.
4. Re-run: both wrappers alone, then the full `npm test`, build, lint, type-check, residency and graph scopes. All must pass. Refresh the G5 pack (it is stale) and note the stale G3 and G4 files for re-approval.

Then stop at the pr gate. If after two real attempts the cause is still unknown, stop with a G01 note that holds the saved child output.
