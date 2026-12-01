# Requirements Quality Checklist: Scenario Engine and Simulation Support

**Purpose**: Unit tests for the F-043 requirements. Each item asks whether the requirements are complete, clear, consistent, measurable or covered. None asks whether code works.
**Created**: 2026-12-01. **Updated**: 2026-12-01, after plan feedback 1 (`review/plan-feedback-1.md`).
**Feature**: [spec.md](../spec.md), [plan.md](../plan.md)
**Depth**: Standard, whole feature (spec, plan, data model, threat model, test strategy, NFR plan). **Audience**: product owner and tech lead at G3; author before `/speckit-tasks`.
**Scope of the read**: `spec.md` (G2 approved, then amended by the plan-gate decisions in `spec-changes.md`; re-approval at this gate), `plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `nfr-verification-plan.md`, `clarifications-pending.md`, `reviews/spec-review.md`, and the six contract files (read for the changes below; **not linted**, see Notes).

**Severity key**: **[CRITICAL]** changes what gets built or makes a stated acceptance result unreachable, so it is raised as a G3 blocker. **[WORTH FIXING]** is a clarity or hygiene defect. A ticked item names the decision that settled it; the person's decisions are in `plan.md` "Decisions at G3".

## Requirement Consistency

- [x] CHK001 **[CRITICAL]** Can the probe ever record "refused" for an out-of-scope item when FR-023 relies on SIM-MCK-16 and D-09 counted only an explicit access refusal? [Settled: option A. A 403, or a 404 or empty result, with no item content counts as refused only with the matching `access.denied` event; D-09, FR-023, FR-024, PD-15, classifier and the door intake rule]
- [x] CHK002 **[CRITICAL]** Do FR-018 and Story 1 scenario 15 agree with PD-11? [Settled earlier: the run exits 1 on `fail` or `incomplete` in every profile; PD-11 decides only which profile blocks a merge]
- [x] CHK003 **[CRITICAL]** Is P-01 ("from the existing cast and the invented name list", FR-032) consistent with the absence of a name list, PD-06 and manifest decision 5? [Settled: option A. PD-06 option A satisfies P-01 and decision 5; P-01, FR-032 and Story 2 scenario 9 reworded]
- [x] CHK004 **[CRITICAL]** Does the proxy fault held by one run agree with FR-015 and Story 1 scenario 18? [Settled: option B. Fault keyed by run, selected by `x-scenario-run-id`; FR-015 unchanged; `held-by-another-run` removed]
- [x] CHK005 Does Story 2 scenario 8 agree with FR-024 and TM-08? [Settled earlier: the scenario excepts the probe's read entries and the `access.denied` events]
- [x] CHK006 Is the hard result "ready within five minutes" in Story 5 scenario 1 consistent with NFR-002 and PD-01? [Settled: PD-01 option B; Story 5 scenario 1 reads "reports the time taken"; the five minutes binds at F-048]
- [x] CHK007 Is the count of attempts per probe run one number? [Settled: seven doors, 28 attempts (24 reads, 4 webhook deliveries) in every file]
- [x] CHK008 Do FR-033 and the plan agree on what the 14 sample scenarios are? [Settled earlier: 14 distinct files]
- [ ] CHK009 Does the status text of `spec.md` ("Status: Draft", "Gate status: G2 not approved") match the approval the plan relies on? [Hygiene. The approval tooling fills the status lines; no action here (plan feedback 1)]
- [x] CHK010 Is the term "live" used only for the two defined settings? [Settled earlier: `handedItem`, in the contract too]
- [x] CHK011 Is the retail-facing wording consistent with the glossary (P-07)? [Settled: the terms are accepted. The glossary is human-owned, so a person adds them before G5: `open-items.md`]
- [x] CHK012 Are decision identifiers unambiguous? [Settled earlier: identifier key in the spec]
- [x] CHK013 Is the Integration touchpoints table well formed? [Settled earlier]

## Requirement Clarity

- [x] CHK014 **[CRITICAL]** Is the webhook door's pass condition defined? [Settled: option A. Checked for refusal and no change only, no event match; the probe report says so (`webhookEventMatch: not-applicable`); FR-024]
- [x] CHK015 Is "an explicit access refusal" defined for every door, not only by status code, and how is a 401 treated? [Settled: option A. 403, or 404 or empty with no item content, plus the event; 401 means the probe's credential is broken, not tested; FR-023]
- [x] CHK016 Is it specified how the probe picks the target item for each door and identity? [Settled: option A. One fixed answer-key item per door, ring-fenced, `sensitive`, outside the Retail-facing scope; FR-023]
- [x] CHK017 Is there a requirement showing that a refusing door is working and not broken? [Settled: option B. Left to each door feature's own tests (intake rule item 7); the probe is not widened]
- [x] CHK018 **[CRITICAL]** Can a scenario express every time it must? [Settled: option A. `+1w` to `+26w` on `closes_at` and `new_at` only; weekend steps play at their time, outside the compressed window; FR-005]
- [x] CHK019 Is "the working week that contains T" defined when T falls on a weekend or mid-week? [Settled: PD-02 option A. A Monday-to-Sunday week of T; steps before T play at once in fast timing mode; FR-005]
- [x] CHK020 Is "joiner" for a seeded user meaningful? [Settled: option A. A pack user whose identity-mock account starts inactive; FR-008]
- [x] CHK021 Is "in about 30 minutes" a rate or an outcome? [Settled: PD-03. A rate (factor 208); FR-004, NFR-001]
- [x] CHK022 Is step-mode "abandoned" defined? [Settled earlier]
- [x] CHK023 Is the proxy's fault vocabulary defined in the spec? [Settled earlier: FR-007]
- [x] CHK024 Is "a mock present in the run" separate from "a mock whose intake is not built"? [Settled earlier: FR-011, SC-001]
- [x] CHK025 Is the "reference week" in SC-002 and NV-01 specified? [Settled: PD-03. 60 events, 12 types × 5 days, ±10%; NFR-001, SC-002]
- [x] CHK026 Is "a person MUST be able to lodge one by hand" (FR-021) verifiable in F-043? [Settled: option A. The clause moves to F-037; F-043 keeps the engine's lodging step]

## Requirement Completeness

- [x] CHK027 **[CRITICAL]** Does the spec define what the engine does when a target replies with a refusal or an error? [Settled: option A. FR-011 and Story 1 scenario 28: `target-refused` fails the run, `target-error` makes it incomplete]
- [x] CHK028 Are the limits that guard the engine written as requirements? [Settled: option A. NFR-007, Story 1 scenario 30]
- [x] CHK029 Is there a requirement for how scenarios name a job in a `tick` step? [Settled: option A. An unknown job fails at play time as `target-not-present`; FR-006, Story 1 scenario 29]
- [x] CHK030 Are the invalid-input cases of the probe and the proxy covered? [Settled: option A. A rejected credential and an empty or unreadable canary list give `incomplete` with a named reason; Story 2 scenario 10]
- [x] CHK031 Are edge cases beyond those listed addressed? [Settled: option A. Four edge cases added to the spec]
- [x] CHK032 Is the recovery path for a run that stops part way specified? [Settled earlier]
- [x] CHK033 Is the pipeline's handling of the run report specified so `general-personal` fields never reach job logs? [Settled: option A. Console and pipeline output carry the overall result, report path and pack identifiers only; FR-034]
- [x] CHK034 Is there a requirement for the probe's own credentials being unusable outside a run? [Settled earlier: FR-023]

## Dependencies & Assumptions

- [x] CHK035 **[CRITICAL]** Is the dependency "F-008 must add the request identifier and the door to `access.denied`" an assumption in the spec? [Settled earlier: A-04]
- [x] CHK036 Are A-01 to A-03 enough? [Settled earlier: A-01 lists the additive changes and names PD-12]
- [x] CHK037 Does Story 3 scenario 3 (a restricted letter) conflict with SIM-MCK-10 while S1 is open? [Settled: the scenario is "not checked" until the catalogue owner settles S1, before F-017 reaches G3]
- [ ] CHK038 Is the claim in FR-003 that "the same file can later be played in environment mode `sandbox`" validated? [Open by decision: the product owner names the owner of sandbox play (O3) before F-036 reaches G3. Not a G3 blocker]
- [x] CHK039 Is the dependency on canaries (F-048, A-03) stated for SC-004? [Settled earlier]

## Acceptance Criteria Quality

- [x] CHK040 Can SC-008 be objectively verified? [Settled: option A. All six fields correct for all three sampled files]
- [x] CHK041 Are SC-002 and SC-006 measurable before G3? [Settled: SC-002 by PD-03 (27 to 33 minutes on 60 events); SC-006 reports the time against the five-minute target, binding at F-048 (PD-01 B)]
- [x] CHK042 Does each FR-035 action have a testable acceptance scenario of its own? [Settled earlier]
- [x] CHK043 Is "the same results" (FR-014, NFR-004) defined for fields that legitimately differ between runs? [Settled earlier: FR-014]

## Notes

- **Items open (2 of 43)**: CHK009 (spec status lines, filled by the approval tooling) and CHK038 (owner of sandbox play, named by the product owner before F-036 reaches G3). Neither blocks G3. The other 41 are ticked.
- **Critical items (8)**: CHK001, 002, 003, 004, 014, 018, 027 and 035. All eight are settled.
- **Spec changed**: `spec.md` changed twice since G2 approval: the first set (checklist resolve, `spec-changes.md` changes 1 to 13) and the plan-gate decisions (changes 14 to 33). The person re-approves the spec at this gate.
- **Open items outside the checklist** (`open-items.md`): spec re-approval; glossary terms for a person to add before G5; one sentence for each feature brief in `features.yml`; F-048's binding of the five-minute start target; PD-16 (IA-01 and test harnesses); S1 and O3 as carried.
- **Not checked**: the six contract files (`contracts/*`) were not parsed or linted in this run (**not run**: Spectral and a JSON parse need approval this session did not have).
