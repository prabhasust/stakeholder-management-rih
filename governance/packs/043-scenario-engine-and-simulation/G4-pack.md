# Ready for review

# G4 Pack — F-043 Specification Analysis (revised after tasks feedback 1)

## Decision asked for

Approve or reject G4 (tasks). Approver: tech lead, with the QA lead consulted. Under WVR-001, the product owner holds both roles.

## What changed since the first G4 pack

Feedback: `specs/043-scenario-engine-and-simulation/review/tasks-feedback-1.md`.

| Feedback item | Where applied |
|---|---|
| PD-16 option A, decided | `plan.md` decisions table (Decided); tasks.md "Rules every task obeys" |
| Run-bound `MOCK-TOKEN-` credential is the NFR-007 control token | tasks.md rules, T007, T065; copied to `implementation-notes.md` by T130 |
| Weekend steps play at the same factor | T036, T054 |
| 1. Proxy fault refusal | T032 (`proxy-fault-refused.yaml`), T033 (`unknown-action`), T055; no new `RefusalRule` |
| 2. 429 on the 101st call | T007 |
| 3. Government side in the engine's ready line | T115 |
| 4. SC-008 files, result place, sandbox tests | T130: `calendar-invite.yaml`, `pam-request.yaml`, `policy-publish.yaml`; "SC-008 result" in `implementation-notes.md`; no test needs sandbox mode |
| 5. One owner of the sender rule | `scenario-validator.ts` (T055) owns it; T094 calls it |
| 6. T051 not parallel | `[P]` removed; also from T033, T074, T077, T093, which depend on unfinished tasks |
| Other "Worth fixing" and analysis findings | Hashes in Sources used; T130 notes (T092 proposal, I4, U2); I5 wording |

## Analysis evidence

- Full report: `specs/043-scenario-engine-and-simulation/analysis.md`. Summary: `analysis-report.md` in this folder.
- Traceability at tasks stage: **passed** (Observed, re-run after the edits). No requirement lacks a task, no task lacks a trace ID, tasks cite no ID that is not in the spec.
- Hashes now (Observed): `spec.md` `cd55dda472ea` (matches G2); `data-model.md` `9681deeabcc6` (matches G3); `plan.md` `e6a384496534` (G3 held `c316f73c9cb4`; the only change is PD-16 recorded); `tasks.md` `883dd7024729`.
- G3 gate check was not re-run for this revision. The plan hash differs from G3.yaml because of the PD-16 record, which `AGENTS.md` expects you to re-approve with this gate.
- Critical Issues Count: 0. Open: 1 MEDIUM (I3), 1 LOW (U2).

## What the approver should look at

| ID | Severity | Action | Who |
|---|---|---|---|
| I3 | MEDIUM | Add glossary terms (CHK011) | A person, before G5 |
| U2 | LOW | Check at G5 that existing F-003 and F-002 tests changed only in the version string and the new output lines | Code reviewer |
| Reviewer note | n/a | The proxy fault refusal uses the existing rule `unknown-action`. Adding a rule would change the approved `data-model.md`. Reject if you prefer a new rule | Tech lead |

## Constitution

No breach. P7 is conditional and P19 is unresolved, as the G3 plan states: probe and IT-127 results are early warning only; the evidence comes from the G5 ring-fencing pack and F-036.

## Gate effect

No CRITICAL or HIGH finding is open. `/speckit-implement` must not start until a person approves G4 and re-approves the changed `plan.md`.

## Next human action

Review this pack, `analysis.md` and the Reviewer note, then approve or reject G4.
