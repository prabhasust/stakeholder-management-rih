# Independent review: tasks gate

Blocking findings: 0

Pass: 2. Checked each pass 1 finding and the changes made for `review/tasks-feedback-1.md`, against `spec.md`, the design files, the waivers, E05 and the existing code the changed tasks rely on. `S/` means `specs/040-azure-integration-services-connector/`.

## Blocking
- None.

## Worth fixing
- **`S/tasks.md` T030 (line 152), T-LIM-01 integration half:** "the other 20 end `throttled`" is true only if all 40 publishes start together. Run one after another, the breaker (threshold 5; `S/contracts/messaging-port.md` "Breaker rule" counts `throttled`) opens after five, and the other 15 end `unavailable` (`circuit_open`). The case also injects `now` but not `wait`, so a real wait could run for the full call budget. An implementer must not change the approved breaker rule to make this pass. Fix: say the 40 are started together, with `wait` injected as well as `now`.
- **`S/tasks.md` T040 (line 181), sandbox preconditions:** it names the catalogue entry for `general`, but not the matching change to `SYS020_APPROVED_DATA_CLASSES` (`S/data-model.md` §8, T-DCF-02). T045 requires both. With the catalogue entry alone, the connector still refuses every send. Fix: add the code change, with its review, to the hand-off.

Both can be settled in `S/implementation-notes.md` during the build; neither needs another round.

### For the approver: choices accepted by approving
No default is marked `(assumed - pending review)`. These are the open choices in the revised tasks.

| Choice | Where |
|---|---|
| The "required field not approved" case approves only `general-personal`, because all six fields are `general` and the case cannot arise with `["general"]` as the feedback worded it | T026, T033 |
| The person running the sandbox suite names their own token module in `CON22_PARITY_TOKEN_SOURCE`; it is not committed | T045 |
| Out-of-range inputs are refused as `bad_data` | T030 |
| `quickstart.md`, `data-model.md`, `messaging-port.md` and `threat-model.md` change at implement, so G3 shows stale until the code gate | T004, T045 |

## Checked and found sound

### Pass 1 findings
| Pass 1 finding | Result |
|---|---|
| B1 data-class filter on a workflow call | Fixed: T033 has the planted-field and required-field cases, T034 makes them pass, and `analysis.md` maps Story 3 scenario 4 to them |
| B2 sandbox contract suite | Fixed: T045 builds it through the eight port operations, with one harness, no fallback to simulated and the target stated in the output. T040 names the command. T045 corrects the quickstart sentence |
| Mover check, `"F-040"`, `checkedBy` | Fixed (T035) |
| Ajv 2020 for the seed schema | Fixed (T013, T018, T019) |
| T-SEED-07 before-values and mutation | Fixed (T006, T013) |
| `local-start-simulation.test.ts` | Fixed (T022) |
| Four unhappy paths | Fixed (T029 to T032); `forceReply` with `skip`, used by T029, is in the mock design |
| Request id on listing and forward | Fixed (T029) |
| Both halves of T-LIM-01 | Fixed (T030), with the wording point above |
| Loopback guard in a shared setup | Fixed ("Tests" paragraph, T036, T045). The existing `tests/support/offline-setup.ts` does what the tasks assume, and no global Vitest setup would block a sandbox run |
| "`general` is approved" wording; T039's list | Fixed as tasks (T004, T039) |
| "Required task types" numbers; T043 as the full run; test ID count | Fixed; 66 rows counted in `test-strategy.md` |
| WVR-E2E-01 not in the checkout | Fixed: the file is present, and the tasks' summary matches it, WVR-PERF-01 and DEC-TEST-LOAD-01 |
| Approver notes (F-004 change request, message size) | Decided and written in: T044, "Tasks gate decisions", T040 |

### Other checks
- `check_gate.py --feature 040 --gate G3` passes (WVR-001 noted), and `check_traceability.py --feature 040 --stage tasks` passes (**Observed**).
- The SHA-256 values of `tasks.md`, `analysis.md` and `traceability.md` match `G4-pack.md` §1 (**Observed**).
- The new order holds: T044 before T009, T045 after all eight operations exist, T042 the last build task.
- No task writes a human-owned file, edits `spec.md` or adds a package.

No build, test or lint was run: there is no F-040 code yet.
