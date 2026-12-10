# Independent review: tasks gate

Blocking findings: 0

Pass: 2. Reviewed `tasks.md` (`dfe8fa34255b`), `traceability.md` (`afe632ef41b8`) and `analysis.md` (`4ea53c082e0d`); the hashes match the G4 pack. `check_gate.py` passes for G3 and for the baseline. No build or test was run: no F-023 code exists yet. F-051 code was read from branch `sdd/F-051`.

**Approve only after `sdd/F-051` is merged into this branch.** It is not merged yet (**Observed**), and feedback 1 makes the merge a condition of approval.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1 CR-F023-06 not written | Fixed by decision: no CR and no Home card; T056 to T058 removed; T005 records it. FR-031 and SC-011 are now not met (see the approver table) |
| B2 F-051 not merged | Text fixed (header, T002). **The merge is still to be done** by the coordinator |
| B3 type strip | Fixed: DEC-F023-15; T044, T051, T053, T072 assert the icon tile and the word "Risk" |
| B4 thin answer key could pass | Fixed: T014 asserts the "Answer-key minimum", shown failing first; tests that read the key fail on a count of 0. One small gap below |
| B5 duplicate fault result | Fixed: T027 follows the F-014 rule and checks totals, cell counts and the escalated list |
| Dropped assertions (T033, T042, T047, T060, T065, T074, T077) | Fixed |
| T068 order; T055 check command | Fixed |
| T044 shared parts; G4-3 design-system pattern; T084; T085 | Fixed |
| `analysis.md` M3, sensitivity raised while escalated | **Not fixed**: see the first point below |
| WVR-PERF-01 record | Still pending, as the feedback allows; owner places it before G5 |

## Blocking
- None.

## Worth fixing
- `tasks.md` T061 and `analysis.md` M3: the test is told to raise sensitivity through `changeRecordScopeAndSensitivity`. That route refuses **every** caller with 403 until F-049 (`services/bff/src/api/scope-change-route.ts`, lines 4 to 8 and 44). The task's fallback ("if that door does not take a risk") does not cover this, because the door accepts the table and then refuses. As written, the assertion cannot pass. Fix: raise the level in the test through the store connector's bound action or the mock's own data, or drop the assertion and note that no door can do it yet. The route must not be opened to make this test pass.
- `analysis.md` H4, `G4-pack.md` section 3 and `tasks.md` T091: they say the implement-stage traceability check will report FR-031 with no test. It will not. `check_traceability.py` searches every test file in the repository, and many tests of earlier features already name FR-031 (**Observed** by search). The gap will look covered at G5. Fix: correct the wording, and have T090 and the G5 pack state by hand that FR-031 has no test, whatever the table shows.
- `tasks.md` "Answer-key minimum" (T014, T016): FR-027 also requires the expected result of each connector test that uses an item. The schema has `connectorTests` for it, but no row of the table asks for it. Fix: name it for the cases the connector tests use, or say where those expected results are held.

## For the approver: what approving confirms
| ID | What you accept | Note |
|---|---|---|
| OI-F023-12 | **No "Open risks" card on Home.** FR-031, Story 2 scenario 6, SC-011 and TS-39 are not met; Home shows F-051's empty note | FR-031 says MUST, and its "carried" clause covers only F-051 being absent, which will not be the case. Feedback 1 decides it; the product owner should see it among the delegated decisions, and `spec.md` still needs a change note |
| DEC-F023-15 | Icon tile and the word "Risk" instead of the type strip | `spec.md` FR-030 wording is still to be corrected by a person |
| Fault wording | Duplicate: reads 200 once, writes once | `spec.md` edge case still to be corrected; T087 fixes TS-31 |
| No trust strip, no sorting | Risk screens show the sensitivity badge only | |
| Risk matrix | Built inside this feature; `design-system.md` unchanged | Pattern is a proposal for its owner |
| WVR-PERF-01 | Quick speed checks only; the 95% measure is deferred, not passed | Record pending |
| G3 staleness | T003, T014 and T087 change G3-approved files during the build | Re-approve at G5 |
| Size | 88 tasks against a cap of 40 | Accepted in feedback 1 |

## Checked and found sound
- Every FR and NFR except FR-031 has a test task placed before its build task. The task count is 88, and `traceability.md` matches the removal of T056 to T058.
- The shared parts named in the screen tasks exist on `sdd/F-051`, including `TitleRow`, `IconTile`, `SensitivityBadge`, `FilterPills`, `DetailPanel`, `FormSection` and `ModalCard`. The reason for not registering the Home card matches the code: it accepts only a 3 × 3 grid.
- DEC-F023-15 and OI-F023-12 are unused numbers. Renumbering the feedback's "OI-F023-10" to 12 is right, because 10 is taken.
- The answer-key minimum covers the named risks of FR-026 item 3 and the case groups of items 1, 2 and 5 to 8.
- Grant and refusal are paired for escalate, clear, links and relations. The clearing note is checked as masked on write replies.
- This revision changes no human-owned file, `spec.md`, `plan.md` or contract.

Verdict (E05): Ready for approval once F-051 is merged in — 0 blocking, 3 worth fixing.
