# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` (hash `883dd7024729`), `analysis.md` and `review/tasks-feedback-1.md` against the pass-1 review, E05 and the Tasks and analyze list in `prompts/author-self-check.md`. The hashes of `spec.md`, `plan.md`, `tasks.md`, `data-model.md`, `test-strategy.md`, `threat-model.md`, `nfr-verification-plan.md`, `change-requests.md` and the feedback file match those in `tasks.md` "Sources used" and `analysis.md` (Observed, `shasum`). I did not run the G4 check.

## First item: stale approval (expected)
- `check_gate.py --gate G3` reports G3 STALE: `plan.md` (`e6a384496534`) differs from the approved `c316f73c9cb4`. The only change I found is PD-16 recorded as Decided (plan.md lines 260, 357, 378), which the product owner's feedback told the author to make. The person re-approves `plan.md` with G4, as `analysis.md` and the G4 pack say.

## Earlier findings (pass 1)
| Finding | Status |
|---|---|
| Blocking: `fault.set` refusal for `direct-call-proxy` untested | Fixed. T032 adds `proxy-fault-refused.yaml` (`down`). T033 expects `unknown-action` naming the step and the `fault` field, and accepts `error`, `throttled` and `slow`. T055 builds the rule. FR-007 lists T032, T033 and T055. |
| Blocking: T007 lacks the 429 case | Fixed. T007 tests the 101st call in a minute gets 429 with `Retry-After`. |
| Blocking: PD-16 open | Fixed. Decided (option A) in the plan table and in tasks.md rules; T130 copies it to `implementation-notes.md`. |
| Control token wording | Fixed. Recorded in the rules, T007, T012, T026, T065 and T130. |
| T115 and the government-side ready line | Fixed. T115 asserts the engine's ready line covers the government side. |
| SC-008 has no task | Fixed. T130 names the three files, the six items, the recording place and the pass rule. |
| `non-government-sender` in two places | Fixed. T055 owns it; T094 calls it. |
| Weekend factor | Fixed. T036 and T054 state the same factor (208). |
| `[P]` on T051 | Fixed. T033, T051, T074, T077 and T093 carry no `[P]`. |
| T092 Proposal recorded | Fixed. T130 names it. |
| "Sources used" hashes | Fixed. Every row has 12 characters. |
| T031 and T118 change existing tests | Still a G5 check (analysis U2); T130 records it. |
| Sandbox tests named | Fixed. T130 says none, because F-043 builds no connector. |
| Glossary entries | Still open as a person's action before G5 (CHK011). Not blocking. |

## Blocking
- None.

## Worth fixing
- None new. The fixes changed only the lines above, and I found nothing they broke: the 14-sample count in T051 matches T067–T070, T088, T089, T096–T102 and T114 (4 + 2 + 7 + 1), and every build task still has a lower-numbered fail-first test task.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| PD-16 | Option A: the IA-01 matrix does not apply to touchpoints that carry no hub data and are never deployed | plan.md line 378 |
| Control token | The run-bound `MOCK-TOKEN-` credential is the NFR-007 token | tasks.md rules |
| Weekend steps | Same factor (208) | tasks.md rules, T036 |
| Proxy fault refusal | `unknown-action`, no new `RefusalRule` | tasks.md rules, T033 |

All four are decided by the product owner in the feedback file, so they are not open items.

## Checked and found sound
- Every FR and NFR has a task and a fail-first test task in the coverage table; the analysis metrics (131 tasks, 35 FR, 7 NFR, 0 critical) agree with the files.
- Tests assert observable behaviour (statuses, refusal rules, report fields, exit codes, log content) and counts (28 probe attempts, 9 cast people, 7 probe targets, 60-event week, 14 samples).
- Access rules have grant and refusal tests (T007, T012, T041, T042, T103, T105).
- Synthetic data only and loopback only are tested (T014, T018, T042, T107).
- No task writes a human-owned file; CI work goes to `pipeline/proposed/`.
- The one new dependency (`js-yaml` 4.3.2, exact pin) has an ADR and a change request.
