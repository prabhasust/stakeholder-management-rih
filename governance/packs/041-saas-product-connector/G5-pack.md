# G5 pack — 041-saas-product-connector — prepared by agent for human review

**Needs input.** 48 of 49 tasks are done. T045 (raise the pack version) waits for a person: see section 5.

## 1. What you are approving

The code, tests and documents of F-041 on branch `sdd/F-041` (compare with `chore/sdd-factory-setup`). The last changes are not committed; the workflow commits after approval.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | `4a54f5d4722f` | unchanged |
| `specs/041-saas-product-connector/plan.md` | `59acaee4a242` | unchanged |
| `specs/041-saas-product-connector/tasks.md` | `5eb07e30a659` | ticks only |
| `specs/041-saas-product-connector/data-model.md` | `a7b5abc49687` | **updated by tasks; G3 stale** |
| `.../contracts/saas-bff.openapi.yaml` | `4eeb79162e9c` | **updated by tasks; G3 stale** |
| `.../contracts/saas-ports.md` | `1ac6078cb1cb` | **updated by tasks; G3 stale** |
| `.../contracts/saas-product.openapi.yaml` | `b07e0677b2a4` | **updated by tasks; G3 stale** |
| `.../contracts/saas-webhook.openapi.yaml` | `b7a14b0fda45` | unchanged |
| `.../connector-specifications/CON-23.md` | `a97e60ab7059` | updated (T047) |
| `.../mock-specifications/saas-mock.md` | `a09eb2f4f3a2` | updated (T010, T013) |
| `specs/012-.../contracts/job-events.schema.json` | `08bdea515f7b` | **another feature's file**: 1.1.0, optional `itemRef` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | `d60ebd37cc5a` | **another feature's file**: three problem types added |

What each plan document change was: `implementation-notes.md`, "Plan documents updated".

## 2. Summary

1. A connector to a generic SaaS product, its mock, three hub-administrator routes, a signed entry point and two background jobs, in simulated mode.
2. **Nothing can be sent**: the catalogue approves no data class, and live mode is refused.
3. A filter stops restricted, opinion, security and prohibited fields and the linked stakeholder reference, and checks again at delivery.
4. Send requests, change notices and outcomes are held in memory; a restart loses them.
5. How to read the code: `implementation-notes.md`, "How to read this change".

## 3. Trace coverage

`check_traceability.py --feature 041 --stage implement`: passed (`specs/041-saas-product-connector/traceability.md`). No requirement lacks a task or a test. For SIM-SBX-01 to 03 the tests show only the sandbox refusal and the use of the secret store. NFR-002 is partial: the headroom sum needs a named product.

## 4. Review results

No independent code review has been run on this change; a builder does not arrange its own. Threat-model rows are each mapped to a passing test (`implementation-notes.md`, "Security evidence").

### Checks

**Observed** 8 December 2026, simulated mode.

| Check | Result |
|---|---|
| `npm run build`, `lint`, `type-check` | pass |
| `npm test -- --maxWorkers=3` (full, DEC-TEST-LOAD-01) | 855 files pass, 2 failed; both were faults of this feature, fixed, and those files re-run and pass. The full suite was **not** run a second time |
| Browser smoke set (WVR-E2E-01, 7 files) | 55 pass, 2 skipped (web modes the simulated run does not use). F-041 adds no browser test; no shell, design, record framework or access model change, so the full browser set was not run |
| `generate`, `validate`, `reconcile` | pass, no tracked data changed |
| `check_traceability.py` (implement) | pass |
| `check_residency.py`, `check_graph_scopes.py` | pass |
| `check_gate.py --gate G4` | fails only on G3 being stale for four plan documents (expected) |
| gitleaks | **not run** (this run may not start it) |
| Spectral | **not run** (not installed) |
| Speed runs | not run (WVR-PERF-01) |
| Continuation run, same day | build, lint, type check pass; SaaS, secret scan, alert, contract and door tests (43 files, 295 tests) pass; residency, Graph scope and traceability pass. Full suite and browser set not run again |

The two faults: the repository's secret scan flagged three names that only looked like secrets; and reconciliation stopped with an error, instead of naming the broken value, for a pack whose commitment points at an unknown interaction.

## 5. Assumptions, open points and what a person does

**Blocking**

- **T045.** The base branch holds pack `2.12.0` and the next review ids. Commit this work, merge the base, raise to the next minor, then write two directory seed review records. Steps: `implementation-notes.md`, "Stop note: T045". T-SEED-06 has not run.

**For a decision at this gate**

- **Plan defect (architect).** DEC-F041-14 gives the webhook door an `https` address in `sim-local.json`; F-043's guard refuses any `https` address. The guard was not widened. The probe takes the address from its plan file, so without a plan the door is "not tested", never a pass.
- **Re-approve** the four stale plan documents and accept the two edits to other features' files.
- **Assumptions applied** (all in `implementation-notes.md`, "Decisions taken by default"): fail-closed answers where the plan was silent (unreadable webhook secret; no default limits outside simulated mode); the breaker's counting rule; a new optional `jobCircuits` setting; F-002's `ruleId` carries the detail codes.

**Hand-offs**: gitleaks and Spectral; DC-02 must name `customFields` (compliance owner); durable stores and a reader of hub records (architect); sandbox proof once a product is named.

## 6. Changes since the last approval

First G5. G3 is stale only for the plan documents the approved tasks told the implementer to update.

## 7. Agent self-check

- No commit, push, deploy, sign-in or live setting. No new dependency. Synthetic data only. No directory seed review record written.
- Two tests were seen failing only after their code existed, by switching the code off (`saas-outbound-filter`, `saas-send` routes); `saas-disabled` was not seen failing. The record is the "First failing run" table.
- Tests of my own that were wrong were corrected, not weakened; each is noted in "Progress".
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve yet.** Finish T045 and run the full suite again, then approve if the independent review finds nothing blocking. The rest of the change is ready for that review now.
