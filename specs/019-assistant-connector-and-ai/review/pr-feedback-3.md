# pr gate feedback #3

Code gate decision 3 for F-019 (coordinator agent under DLG-001, 6 Dec 2026). **This is a ring-fence finding, so the gate stays closed until it is explained and fixed.**

Observed by the coordinator on sdd/F-019 at 3f9d864, after the rebase (GEN-014 and GEN-009-R4 reviews recorded, generation log refreshed):
- npm test: 3 failed, 6,122 passed. Graph-scopes, residency, lint and type-check pass.
- `tests/system/access-probe-register.test.ts` (F-014 TS-03) fails at `expect(code).toBe(0)`. Its record-door part passes: 264 attempts, all refused (`.sim-output/probe-reports/*record-doors.json`). The probe's exit code is 1 because the **assistant door part fails**: `.sim-output/probe-reports/*assistant-door.json` has result `fail`, and all **308 attempts are "reached"** (for example retail-user-1 on Q-001). Under `classifyAssistantReply`, "reached" means the ask route answered, or the reply carried a phrase of a Network-only source, for a Retail-side user. That is a possible ring-fence leak through the AI.
- `tests/security/assistant-ring-fence-probe.test.ts` passes in the same run. So the difference is in how the register probe test starts the system, or in what it sends (`--profile test-only-target`, `writeRecordDoorPlan`, the raised rate-limit profile `sweepProfilePath`, or the assistant mock's port moving to 3447 and its access settings after the merge).
- `access-offline` and `records-offline` fail as wrappers. Find out whether this is the same cause.

Decided:
1. **Do not loosen or skip the probe or the assistant door check, and do not change what "reached" means.** The most restrictive reading holds: treat it as a leak until shown otherwise.
2. Diagnose with evidence. Run the register probe test alone and capture, for 2 or 3 attempts, the ask route's actual reply (status, outcome, whether a Network source id, title or phrase appears). Then state the cause:
   - (a) **A real leak:** the ask route or the assistant mock gives a Retail-side user Network content. Fix it in the code, test first: add a failing case that reproduces the leak in `tests/security/assistant-ring-fence-probe.test.ts` (or a new test), then make it pass.
   - (b) **A test-setup defect from the merge:** for example the assistant mock started without its access settings, the wrong port, or the wrong seed. Fix the setup so that the started system used by `access-probe-register` and the offline suites runs the assistant door exactly as the dedicated probe does. Show the assistant door passing (all refused) in this test.
3. Record the diagnosis, the captured replies (with no question or answer text beyond the ids and the outcome), and the fix in implementation-notes.md, as Observed.
4. Re-run the full suite, the two offline wrappers and the probe test. All must pass. Record the results. If the cause is (a), name it as a security finding in the G5 pack for the security lead.

Then stop at the pr gate. If you cannot tell (a) from (b), stop with a G01 note: the coordinator will not approve G5 while the assistant door probe fails.
