# tasks gate feedback #1

Tasks gate decision for F-040, tasks review pass 1, product owner, 8 Dec 2026. **Not approved.** Fix the two blocking findings, apply every "worth fixing" item, then return to this gate.

The coordinator has already merged the base into `sdd/F-040` (`d1f5e9b`). WVR-E2E-01 and WVR-PERF-01 are now in this checkout under `governance/decisions/`. Check that the tasks' summary of them matches the files (analysis M2).

## Blocking
- **B1, the data-class filter on a workflow call (Story 3 scenario 4):** add to T033, with `["general"]` approved:
  - planted `restricted`, `opinion` and `prohibited` fields on `startWorkflow` never reach the mock, and only their names are logged;
  - a required field whose class is not approved gives `forbidden` and no call.

  T034 makes them pass. Correct `analysis.md` so its scenario mapping is true.
- **B2, the sandbox contract suite (FR-016, Story 6 scenario 6, CF-13): build it in this feature; do not defer.** Add a task before T040 for a parity suite that:
  - uses only the eight port operations;
  - takes its target settings and `tokenSource` from one harness;
  - runs in simulated mode here;
  - states in its output which target it ran against.

  T040 and the quickstart name that command. A run that does not state the sandbox target is never sandbox evidence.

## Worth fixing: all accepted
Apply every item in the review's "Worth fixing" list:
- the T035 mover check (any reply other than 401 is a leak), with `"F-040"` added to `builtBy` and `checkedBy`;
- Ajv 2020 for the seed schema;
- the T-SEED-07 before-values fixture and its mutation;
- `local-start-simulation.test.ts` in T022;
- the four unhappy paths in T029 to T032;
- the request id on listing and forward calls in T029;
- both halves of T-LIM-01;
- the loopback-only guard in a shared setup;
- the "general is approved" wording in `data-model.md` and `messaging-port.md`, with those two files added to T039's list;
- the task numbers in "Required task types" (analysis M1);
- T043 as the full test run;
- the test ID count in `analysis.md`.

## Decided for the G4 record
- **H1, F-004's identity contract:** accepting ADR-F040-04 at G3 is the approval of the change. Write it down as a change request, as F-019 did:
  - Add a task before T009 to record it in `specs/040-azure-integration-services-connector/architecture/change-requests.md`. The record names F-004's contract file and the version change (1.0.0 to 1.1.0), says what changes in the contract and the identity mock, and says that F-004's G3 approval goes stale when T009 lands and is re-approved at F-040's code gate.
  - F-004's tests must still pass after T011 and T012.
- **M4, message size:** 1,024 bytes is DEC-F040-04's test-only value for simulated mode, accepted. The SYS-020 value (256 KB, to be confirmed) is set under OI-06 before sandbox, and sandbox stays refused while `CON22_LIMITS_APPROVED` is not `true`.
- **M3:** the spec change was re-approved with G3 on 8 Dec 2026, and E09 and E12 ran in plan review pass 2. Record this in `implementation-notes.md` at T001; do not edit the approved plan.
- **L5:** the seed review records are written by a person after T042.

## Tests (WVR-E2E-01)
Planning only; no test suites.
