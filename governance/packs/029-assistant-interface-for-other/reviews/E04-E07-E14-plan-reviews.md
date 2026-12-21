# E04 / E07 / E14 reviews: F-029 (plan and tasks stage)

An independent reviewer agent ran these reviews read-only on 21 Dec 2026, at the coordinator's request, using E04 v2.7.0, E07 v2.7.0 and E14 v2.4.0. It had no shell: no `check_gate.py`, no `git diff`, no hash. G3 approval is **Observed** in `governance/approvals/029-assistant-interface-for-other/G3.yaml` (no conditions; it accepts the `not_found` 404 body and OI-F029-RATE-KEY). "When": **tasks now** (fix in tasks.md before G4), **build**, or **later gate**.

## E04: NFR review
**Verdict: Ready for human decision.** 0 critical, 0 high.

| ID | Sev | Location | Finding | Fix | When | Label |
|---|---|---|---|---|---|---|
| E04-29-01 | Medium | nfr-verification-plan.md:11-17 | Every access-rule and AI row (NFR-AI-05, NFR-INT-08/13, NFR-RF-01/04, NFR-SEC-A01/A03/L01, NFR-SEC-L03) is evidenced at G5 by a simulated test only, with no mode column or sandbox carrier; under NFR-INT-11 these count only from real services. T032 does not hand off the 50 × 4 permission pack through the interface. | T033 writes each row's result as "simulated, early warning". T032 adds the permission pack through the interface with real Copilot, or states that T-HAND-01 (IT-119) carries it. | Tasks now; evidence at sandbox | Observed |
| E04-29-02 | Medium | nfr-verification-plan.md:5-19 vs spec.md:373-382 | No plan row for NFR-AI-06, NFR-AI-08, NFR-AI-09, NFR-AI-11/12, NFR-INT-02, NFR-INT-10, NFR-INT-11 and NFR-SEC-A04, though tasks T012, T015, T016 and T021 tag them. | T033 adds the rows (target, method, test, owner, gate) and records the plan document as changed in implementation-notes. | Tasks now | Observed |
| E04-29-03 | Medium | ADR-F029-04:22; plan.md:448 (DEC-F029-13) | ADR-F029-04 says no baseline figure gives a record volume, but nfr-spec.md:95 gives 5,000 people records at year 3 [Proposed]; the 5,000-person name-read limit has no headroom, so a user who may open more than 5,000 people gets 503 on every interface question (edge of NFR-PERF-09). | Cite nfr-spec §3.1 for DEC-F029-13. The tech lead and compliance owner decide the figure and headroom; record it in implementation-notes (T037). | Later gate (G5; again at P-01) | Observed (figure); Inferred (cliff) |
| E04-29-04 | Low | nfr-verification-plan.md:21 vs test-strategy.md:42; tasks.md:151, :163 | "T-NAME-01 measures and reports the read", but no task records pages read or elapsed time. | In T022 record pages and milliseconds of the name read in simulated mode as early-warning data (no timing claim, no speed run), or remove the claim. | Tasks now | Observed |
| E04-29-05 | Low | tasks.md:211 (T033); nfr-verification-plan.md:10; analysis.md:78 | "WVR-PERF-01 record pending", but the record exists (approved 9 Dec 2026, `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`). | T033 cites the record; the 30 s budget (NFR-PERF-05) is checked in the end-to-end pass before F-036 G4; name the in-feature controls (planted delay T-NAME-05 and T-FLT-01 `slow`; store-call bound NCK-06 at 50 pages, T-NAME-04 count). | Tasks now (wording) | Observed |
| E04-29-06 | Low | nfr-verification-plan.md:28 | The Sources row for test-strategy.md has no hash. | Add the hash. | Later gate (G5) | Observed |

Sound (Observed): measurable targets; NFR-PERF-05 keeps its [Proposed] tag with an owner and gate for the deferral; NFR-AI-13 retention open, not claimed (DEC-F029-09); no speed run asked inside the feature.

## E07: Dependency and licence review
**Verdict: Ready for human decision.** 0 critical.

Observed: `package.json` lists 8 runtime and 19 development dependencies, each pinned exactly; the lockfile root matches; plan.md:87 and T014 add no package (scripts only; the `assistant-client` script uses existing `tsx`). Not run by the reviewer: a diff against the base (the coordinator records it).

| ID | Sev | Location | Finding | Fix | When | Label |
|---|---|---|---|---|---|---|
| E07-29-01 | Low | tasks.md:93 (T002) | T002 says to resolve every `$ref` with the `yaml` package, which does not resolve references; the repository already has `tests/helpers/openapi-refs` (used at `tests/contract/reports-contracts-parse.test.ts:8`). A builder might import the indirect `@redocly/openapi-core` or add a resolver. | Name `tests/helpers/openapi-refs` in T002. | Tasks now | Observed |
| E07-29-02 | Low | tasks.md:128 (T014), :212 (T034) | `git diff --stat package-lock.json` compares only the working tree with the index. | Compare with the base: `git diff --stat <base>...HEAD -- package.json package-lock.json`; confirm the `package.json` change touches only `scripts`. | Tasks now; result at G5 | Observed |
| E07-29-03 | Advisory | tasks.md:93, :212 | "Run Spectral only if installed" could lead a builder to fetch an unpinned tool with `npx`. | State "do not install or `npx` Spectral or gitleaks; a person runs them". | Build | Inferred |

Sound (Observed): no new licence; CR-F029-07 is scripts only; SYS-018's radar entry is a service, not a package.

## E14: Cost review
**Verdict: Ready for human decision.** 0 critical. Every cost question is for the cost owner; an agent decides none of them.

| ID | Sev | Location | Finding | Fix (most restrictive interim) | When | Label |
|---|---|---|---|---|---|---|
| E14-29-01 | Medium | cost-model.md:20; plan.md:419 | The Microsoft 365 Copilot per-user licence is not in `licence-consumption-register.yaml` (LIC-001 to LIC-014); the cost model assumes the client pays (C-2). NFR-LIC-01/02, FO-02 and FO-03 apply. | Open item for the cost owner: C-2. Interim: treat it as a possible new licence type and allow no sandbox run with real Copilot until C-2 is answered; add C-2 to the T032 hand-off conditions. | Tasks now (T032); decision before sandbox | Observed |
| E14-29-02 | Medium | cost-model.md:22; ADR-F029-04:25; data-model.md:116 (NCK-07) | Each interface question writes F-006 read entries for the name read (inferred one per page, 1 to 50), kept seven years; a storage driver for LIC-003 and NFR-CAP-01 the cost model does not count. | Open item for the cost owner: sizing. Interim: count the worst case of 50 entries per question until T-NAME-04 fixes it; T022 records the observed count; T035 carries it into cost-model.md and lists the plan document as changed. | Tasks now; sizing at G5 | Observed (text); Inferred (count) |
| E14-29-03 | Low | cost-model.md:19; register:13 | LIC-004 is counted in messages or credits but the model counts questions; pilot, year 1 and year 3 share one cell; no core/client column (FO-08). | Add C-3 (how questions convert to messages or credits); split the columns. | Later gate (G5) | Observed |
| E14-29-04 | Low | cost-model.md:24 | Tags given only as "FO-06 as F-028". | Tag each line. | Later gate (G5) | Observed |
| E14-29-05 | Low | cost-model.md:10 | LIC-012 quantity left open (FO-17 agent cost per feature). | Record this feature's agent runs at G5. | Later gate (G5) | Observed |
| E14-29-06 | Advisory | G3.yaml decision 2 (OI-F029-RATE-KEY) | A caller varying its address can add nameless refusal entries to the audit log; no AI cost follows. | Note it with OI-F029-RATE-KEY before sandbox. | Before sandbox | Inferred |

Sound (Observed): zero run cost in simulated mode; spend cap enforced at start (`CON18_SPEND_CAP_IN_FORCE`, tasked in T016/T018); no new Azure resource; classes marked proposed for finance; no invented price.

## Sources used
| Path | Version |
|---|---|
| governance/prompts/reviews/E04-nfr-review.prompt.md | 2.7.0 |
| governance/prompts/reviews/E07-dependency-licence-review.prompt.md | 2.7.0 |
| governance/prompts/reviews/E14-cost-review.prompt.md | 2.4.0 |
| governance/baseline/nfr-spec.md | v1.5 (hash not checked) |
| governance/standards/licence-consumption-register.yaml; finops-cost-standard.md | 2.7.0 |
| specs/029-assistant-interface-for-other/ (plan, tasks, nfr-verification-plan, cost-model, test-strategy, data-model, analysis, ADR-F029-04, change-requests) | checkout of 21 Dec 2026 |
| package.json, package-lock.json | checkout of 21 Dec 2026 |
| governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md | approved 9 Dec 2026 |

INJECTION-SUSPECT: none.

E07 base diff (coordinator, Observed 21 Dec 2026): `git diff --stat chore/sdd-factory-setup...sdd/F-029 -- package.json package-lock.json` is empty.
