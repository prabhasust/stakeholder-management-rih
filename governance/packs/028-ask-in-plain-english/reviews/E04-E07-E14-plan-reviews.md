# E04 / E07 / E14 reviews — F-028 (plan gate)

An independent reviewer agent ran these read-only reviews on 6 Dec 2026, at the coordinator's request. The reviewer had no shell, so the coordinator ran the E07 manifest diff afterwards: `git diff --stat chore/sdd-factory-setup -- package.json package-lock.json` gave empty output (**Observed**, coordinator). No dependency changes.

## E04: NFR review
**Verdict: Ready for human decision.** 0 critical, 0 high.
| ID | Sev | Location | Finding | Fix |
|---|---|---|---|---|
| E04-1 | Medium | nfr-verification-plan.md:5-24 | NFR-DAT-10 has no row, but it is binding at MVP (nfr-spec.md:263) | Add a row: interim option A, not met here, carrier F-051 or per OI-01, with an owner |
| E04-2 | Medium | nfr-verification-plan.md:7,13,16,18 | The gaps name a later feature or a handoff, with no owner and no gate or date | Add owner and gate/date columns (test-strategy.md:76-83, plan.md:345-371) |
| E04-3 | Low | nfr-verification-plan.md:14 | The NFR-AI-08 target is restated in a form that cannot be measured | Quote the baseline measure: "Injection test set passes" |
| E04-4 | Low | nfr-verification-plan.md:9 | T-HAND-07 is cited for location, but it compares configuration fields | Cite F-019 OI-02, or add a location check |
| E04-5 | Low | nfr-verification-plan.md:5-24 | NFR-INT-02 has no row, and the Sources table omits test-strategy.md | Add both |

Sound: T-SPEED-01 (at least 90% within 30 s) and T-AXE-01 (0 violations) are measurable. The [Proposed] status matches the baseline. Simulated results are kept apart from sandbox evidence (NFR-INT-11).

## E07: Dependency and licence review
**Verdict: Ready for human decision.** 0 findings. The manifest diff is empty (coordinator, Observed above).
- E07-1 (Low): the list of existing pins at plan.md:35 leaves out `jose` and some dev tooling. Say the list is a subset.
- E07-2 (Advisory): CR-F028-07 edits `package.json` scripts. At G5, confirm the change is scripts only and that `package-lock.json` is unchanged.

Sound: every dependency is pinned exactly, and no new package is proposed.

## E14: Cost review
**Verdict: Ready for human decision**, with 1 high finding.
| ID | Sev | Location | Finding | Fix |
|---|---|---|---|---|
| E14-1 | High | cost-model.md:15-21 | It ignores the baseline capacity figures of 500 / 3,000 / 10,000 AI questions a month (nfr-spec.md:99). LIC-004 is 0 for years 1 to 3, and there is no pilot column. NFR-LIC-02 requires each usage charge with its quantity | Add a pilot column. Put the quantities against LIC-004. Leave the unit cost as `<...>`. Raise how questions convert to messages or credits (OI-05, DEC-F028-09). Show build-stage zero apart from the run estimate |
| E14-2 | Medium | cost-model.md:18 | Transcript storage is not mapped to LIC-003 or NFR-CAP-01 | Cite LIC-003, and list the sizing as a question for the cost owner |
| E14-3 | Medium | cost-model.md:7-21 | Core costs and client-specific costs are not split | Separate the lines |
| E14-4 | Low | cost-model.md:9 | The coding agent's cost per feature (LIC-012) is missing | Add a line with the quantity left open |
| E14-5 | Low | cost-model.md:7-19 | No FO-06 tags | Tag each line |

Sound: no new licence type, the class is proposed for finance, the AI spend cap is carried by F-034 (no sandbox or live run without a cap), no new Azure resource, no invented price.
