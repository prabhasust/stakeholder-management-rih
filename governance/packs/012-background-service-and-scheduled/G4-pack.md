Ready for review

# G4 pack — F-012 Background Service and Scheduled Work — prepared by agent for human review (revision 2, after tasks feedback 1)

Approver: tech lead (held by the product owner under WVR-001). No Critical finding remains. The agent recommends approving with the conditions in section 6.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/012-background-service-and-scheduled/tasks.md` | `c0d211e3b59c6a0f09153c75db96088246fe6ba358e34f9bc76d7895e53ffe7d` |
| `specs/012-background-service-and-scheduled/analysis.md` (= `analysis-report.md` in this folder) | `4dd7e9739413c5542c7789684fe8c2e4d6af085fb1cf8e63bdecb63b249ef73f` |

Plan documents changed by tasks feedback 1, so their G3 approval is stale until you re-approve them with this gate (**Observed**, `check_gate.py` reports STALE for the first two; the third is listed for the same reason):

| File | SHA-256 (12) | Change |
|---|---|---|
| `plan.md` | `886534b096d6` | OI-01 lines say the base branch was merged by a person and T008 only confirms it |
| `data-model.md` | `f840c876b701` | `CallerVerifier` `kind` field (`verifierKind`), start-up refusal and refusal reason by caller kind |
| `test-strategy.md` | `f14ef5176d45` | TS-39 unset-profile refusal and `kind` case; TS-03 reason by caller kind |

Unchanged since G3: `spec.md` `c5c7fc6d6cfa…`, `threat-model.md` `3bf7e65960e9…`, the contracts.

## 2. Summary

- 98 tasks in 9 phases, ordered by dependency: seed (US5) → mock and CON-09 (US4) → service and synthetic test job (US1) → failures (US2) → nothing leaves (US3). Tests come first for every behaviour.
- Coverage is 31 of 31 requirements. `check_traceability.py` passed (**Observed**).
- Stand-in scenarios (D-Q7) are tagged `stand-in:F-004/F-006/F-008`. Sandbox-only evidence is listed for a person (T090).
- Findings: 0 Critical; all first-round High, Medium and Low items cleared; 1 Low open for you (R1).

## 3. What changed for your feedback

| Feedback | Where |
|---|---|
| OI-01: base branch merged by a person; T008 confirms only | plan OI-01 lines; `tasks.md` line 5 and T008 (**Observed**: `bdacbb6` is an ancestor of `HEAD`; SYS-011 lists `general`) |
| TS-39 unset profile refuses start-up | T055 (1a), T062, TS-39 |
| `CallerVerifier` `kind` field | `data-model.md`, T009, T007, T055 (3a), T062 |
| Contract check offline by default, `spectral: not run` | T001 |
| P20: no business job uses hold-aside until DEC-F012-02 closes | T095, section 6 |
| Task-number reference, T050 reasons, T061 rate-limit setting, failing run first, T085 gaps, T071 counts in code, ID citations, hashes | T061, T050, T047, T063, T083, T085, T071, T006, T070, T078, T093, Sources used |

## 4. Checks run (this session)

| Check | Result |
|---|---|
| `check_gate.py --feature 012 --gate G3` | STALE for `plan.md` and `data-model.md` only; expected (**Observed**) |
| `check_traceability.py --feature 012` | PASSED; no requirement without tasks; no task without trace IDs (**Observed**) |
| build / test / lint / type-check / scan | not run (tasks stage; no code) |

## 5. Open items carried (not blockers of G4)

DEC-F012-02 (durable adapters, F-011 G3); plan OI-02 (confirm the copied interface, F-036); T-19 (`/health/ready` exposure, F-011). OI-01 is closed.

## 6. Decision needed and conditions

1. **Refusal reason by caller kind (Proposal).** The approved documents list the three reasons without a mapping. T050 now asserts: scenario-engine and test-runner get `caller-kind-not-allowed`; hub-user gets `not-hub-administrator`. Accept it, or tell the author which split you want.
2. **Condition (P20):** no business job may use hold-aside until DEC-F012-02 closes at F-011 G3. F-012's only items are synthetic and in memory.
3. **Condition:** the full contract check (Spectral per `.spectral.yaml`) is run by a person or the pipeline before G5; the tasks record `spectral: not run`.
4. Re-approve `plan.md`, `data-model.md` and `test-strategy.md` with this gate.

## 7. Recommendation

Approve G4 with conditions 2 and 3, after deciding item 1.
