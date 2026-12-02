# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Method: read the pass 1 review, `review/tasks-feedback-1.md`, the current `tasks.md` and `analysis.md`. Hashes checked in this session (Observed): `tasks.md` `166b462f8a13`, `plan.md` `8aff682d212a`, `spec.md` `9847645c67e2`; these are the hashes `analysis.md` cites. `check_gate.py --feature 011 --gate G3` passed in this session (WVR-001 noted); I relied on the G3 record. The G4 record does not exist yet and is not a finding. Compared T010 with ADR-004 line 10.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| Blocking: T010/T006 keyword subset smaller than ADR-004 | Fixed. T010 lists exactly the ADR-004 subset (all 18 keywords and the four annotations). T006 has one case per keyword, including `items` by index, `oneOf`, `$ref` outside `$defs` refused, `propertyNames`, `maxProperties`, and `additionalProperties` as a schema. |
| Blocking: region reason codes had two sources | Fixed. T010 skips every region field; T020 makes the region rule the only source of `region-not-australian` and `region-missing`; T006 repeats that the schema step reports nothing for region fields; T013 asserts exactly one reason per bad region field. |
| T005 missing `SharedAccessSignature=` and `Pwd=` | Fixed (T005). |
| [P] on tasks writing `implementation-notes.md` | Fixed. T066 to T068, T071 to T075, T078 and T079 carry no [P]; "Parallel examples" lists them as never parallel. T076 and T077 write their own files and keep [P]. |
| T070 ADR status undefined | Fixed by the product owner's decision (feedback 1). See the first item under Worth fixing. |
| Registry size `Premium` for `private` | Settled by decision: no rule; T065, T067 and the implementer notes say only S-01 catches it. |
| T067 tag exemption list, T077 certificate-expiry alerting | Fixed. |
| T063 not a failing-then-passing test | Fixed. It is worded as a guard test, and the notes say it passes from the start. |
| `retentionDays` 29, 731 and client with no retention | Fixed (T006). |
| Split of `hosting-parameters.test.ts` | Fixed (Notes for the implementer). |

## Blocking
None.

## Worth fixing
- `tasks.md` T070 and `architecture/ADR-001` to `ADR-006` line 3: the ADR files say `proposed (accepted only by the architect at G3)`, or similar, for ADR-001 to ADR-006. T070 now records them as Accepted by citing the product owner's decision in `review/tasks-feedback-1.md`, and that decision is in the approver's hands. This is fine as a decision. The ADR-004 text says it was accepted by two roles and others by the architect only; WVR-001 puts all roles on one person, so the claim holds. Nothing to change unless the approver wants the ADR files themselves edited, and T070 copies them to `docs/adr/` with the new status.
- Dependencies section: "T033 and T034 need T026 (not marked on the tasks)". An implementer reading only the task list can start T033 early. Mention T026 in the T034 text if the ordering is reread. Not blocking, because T034 stops unless the profile is `accepted` and its tests (T028) cannot pass without the check.
- `analysis.md` L5 (the `spec.md` status line) stays open as a person's or the approval tooling's item. It is not a task defect.

## Checked and found sound
- **Tests first (E05-1):** failing-test tasks precede implementation in every phase, and each implementation task names the test that must pass. The Coverage table gives all 27 FR and 8 SC a task and a test task. FR-024 is a cost-model review, and the table says so.
- **Tests assert behaviour:** test tasks state what a caller sees (reason code, JSON pointer, exit code, compiled template content). Grant and refusal pairs exist for people's access, deploying identity and the hub grant (T043, T044, T048). Unhappy paths are covered by T013 to T019 and T028, and T019 includes a deeply nested file refused without hanging.
- **E05-4 access rules:** each has a refusal test (elevation groups, user principals, roles outside the conditioned four, no role on hub resources by the environment template).
- **No human-owned file is written:** the CI job goes to `pipeline/proposed/` (T068). No task targets `governance/`, `.github/`, `.claude/`, `prompts/`, `environments/` or `AGENTS.md`. `tasks.md` changes only by ticking boxes.
- **Safety:** no `az`, sign-in, deploy or new npm package (T029, T075). Fixtures are synthetic (all-zero identifiers, `example.invalid`), and non-Australian regions and secret shapes are built in memory (T003, T005, T013).
- **E05 items 5 and 7:** no connector is added, so no contract or five-fault tests apply. Sandbox checks S-01 to S-10 are listed for a person (T067).
- **Sizes:** T062 states exactly 12 placeholders; T042 states zone and endpoint counts per kind.
- **Analysis report:** one critical count (0) in the Findings, Metrics and Next Actions sections; coverage 35 of 35; hashes match the files.
- **Human-owned files:** the run did not touch any; the working tree changes are the feature's own folders and `docs/architecture/architecture.md`.

## Assumed defaults for the approver
None. `tasks.md` contains no assumed-pending-review answers. The product owner's decisions in `review/tasks-feedback-1.md` (ADR status, no registry-size rule) are recorded decisions, not assumptions.
