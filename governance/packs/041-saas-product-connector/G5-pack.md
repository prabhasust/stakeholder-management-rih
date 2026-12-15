# G5 pack — 041-saas-product-connector — prepared by agent for human review

**Needs input.** All 57 tasks are done. Two points need your decision before approval: whether the test evidence counts (section 4), and one statement in convergence feedback 2 that does not match the build (section 5).

## 1. What you are approving

The code, tests and documents of F-041 on branch `sdd/F-041` (compare with `chore/sdd-factory-setup`, which has no commit this branch lacks). Workflow snapshots commit the work as it goes; check `git status` before merging.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | `4a54f5d4722f` | unchanged |
| `specs/041-saas-product-connector/plan.md` | `59acaee4a242` | unchanged |
| `specs/041-saas-product-connector/tasks.md` | `59f4d01f66af` | Phase 10 added by converge, then ticks only; G4 stale |
| `.../data-model.md` | `52c930ef898d` | **updated by tasks; G3 stale** |
| `.../contracts/saas-bff.openapi.yaml` | `4eeb79162e9c` | **updated by tasks; G3 stale** |
| `.../contracts/saas-ports.md` | `a2656b202198` | **updated by tasks; G3 stale** |
| `.../contracts/saas-product.openapi.yaml` | `b07e0677b2a4` | **updated by tasks; G3 stale** |
| `.../contracts/saas-webhook.openapi.yaml` | `b7a14b0fda45` | unchanged |
| `.../connector-specifications/CON-23.md` | `677e4aa4cefa` | updated (T047, T051) |
| `.../mock-specifications/saas-mock.md` | `4f02a139d8c4` | updated (T010, T013, T055) |
| `.../quickstart.md` | `03414eb67de4` | unchanged; step 1 still says pack 2.11.0 |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | `d60ebd37cc5a` | **another feature's file**: three problem types added |
| `specs/006-access-model/contracts/access-answer-key.schema.json` | `4a502a034480` | **another feature's file**: pack version |
| `specs/012-.../contracts/job-events.schema.json` | `08bdea515f7b` | **another feature's file**: 1.1.0, optional `itemRef` |

The pack version also changes two F-009 contract schemas and one F-009 scenario. What each plan document change was: `implementation-notes.md`, "Plan documents updated".

## 2. Summary

1. A connector to a generic SaaS product, its mock, three hub-administrator routes, a signed entry point and two background jobs, in simulated mode.
2. **Nothing can be sent**: the catalogue approves no data class, and live mode is refused.
3. A filter stops restricted, opinion, security and prohibited fields and the linked stakeholder reference. It checks again at delivery against the ring-fenced scopes in the running hub's settings; if they cannot be read, nothing is sent.
4. Send requests, change notices and outcomes are held in memory; a restart loses them.
5. How to read the code: `implementation-notes.md`, "How to read this change" and "Convergence feedback 1".

**Since the last G5 pack**: T045 closed (pack `2.14.0`, both seed review records written by the product owner), one test case for the record-store-down decision, and corrections to the run book and `uat.md`. No product code changed.

## 3. Trace coverage

`check_traceability.py --feature 041 --stage implement`: passed (`traceability.md`, `af5202e50927`). No requirement lacks a task or a test. For SIM-SBX-01 to 03 the tests show only the sandbox refusal and the use of the secret store. NFR-002 is partial: the headroom sum needs a named product.

## 4. Review and check results

No independent review has been run on the Phase 10 code; a builder does not arrange its own. Threat-model rows are each mapped to a passing test (`implementation-notes.md`, "Security evidence").

**Observed** 8 December 2026, simulated mode.

| Check | Result |
|---|---|
| `build`, `lint`, `type-check` | pass |
| `generate`, `validate`, `reconcile` (2.14.0) | pass; no seed changed after the review records |
| `npm test -- --maxWorkers=3` (full) | 976 files pass, **4 fail**; 8956 tests pass, 3 fail, 19 skipped, 4 todo |
| Browser smoke set | **1 fail** (`register-list-and-pages` UI-01); no total captured |
| `saas-held-aside` with the new case, added after the full run | 13 of 13 pass |
| `foundation-scan` | 6 of 6 pass |
| `check_residency.py`, `check_graph_scopes.py` | pass |
| `check_gate.py --gate G4` | fails only on the four stale plan documents and `tasks.md` (expected) |
| gitleaks | **not run** (this run may not start it) |
| Spectral | **not run** (not installed) |
| Speed runs | not run (WVR-PERF-01) |

The full browser set was not required: no change to the shell, theme, record screens framework or access model (WVR-E2E-01).

**Files that failed, and their re-runs (DEC-TEST-LOAD-01).** All reasons seen are time limits; none is an assertion about product behaviour.

| File | In the full or smoke run | First re-run | Second re-run |
|---|---|---|---|
| `contract/interaction-change-history` | 60 s hook limit | pass | — |
| `unit/register-pack-items` | 5 s limit | pass | — |
| `integration/register-offline` | inner run over 600 s | **fail**, same | pass (435 s) |
| `system/earlier-features-on-pack-2-8` | inner `register-pack-items` over 5 s | **fail**, same | pass, 4 of 4 |
| `e2e/register-list-and-pages` | filter not found in 5 s | pass, 7 of 7 | — |

**Your decision.** DEC-TEST-LOAD-01 says a file that also fails when re-run alone is a failure. The first re-run put four files in one command (one worker) while the machine was still busy; the second ran each file by itself. The agent does not decide that the second counts. **Inferred**: load, not F-041, since the same files pass unchanged when the load falls.

## 5. Assumptions, open points and what a person does

- **Record store down at delivery.** Kept as built, as you decided: `not_sent`, one support alert, nothing sent. **But support cannot send it back**, although feedback 2 says so: `not_sent` is final and send-back answers `409`. A hub administrator asks for the send again, with a new `Idempotency-Key`. Accept this, or raise a change request for a send-back.
- **Re-approve** the four stale plan documents and `tasks.md`, and accept the edits to other features' files.
- **Commits**: not one per task, as feedback 1 asked. Files per task: `implementation-notes.md`.
- **Approved text now behind**: `spec.md` FR-009, `plan.md` and DEC-F041-14 still put the webhook address in the simulation settings (T053 decided otherwise); `quickstart.md` names pack 2.11.0.
- **Assumptions applied**: `implementation-notes.md`, "Convergence feedback 1" and "Decisions taken by default".

**Hand-offs**: gitleaks and Spectral; DC-02 must name `customFields` (compliance owner); durable stores, a reader of hub records, and a way to act for the requesting user at delivery (architect); run `uat.md`; sandbox proof once a product is named.

## 6. Changes since the last approval

There is no earlier G5 approval. The last approval is G4; since then the build, Phase 10 (T050 to T057), the base merge `9b92d77d` and pack `2.14.0`.

## 7. Agent self-check

- No push, deploy, sign-in or live setting. No new dependency. Synthetic data only. No seed review record written by the agent.
- Each Phase 10 behaviour test was seen failing before its code. The new record-store case guards behaviour that already existed; it was seen failing with that behaviour broken on purpose.
- From the first build: two tests were seen failing only after their code existed, by switching the code off (`saas-outbound-filter`, `saas-send` routes); `saas-disabled` was not seen failing.
- Test runs rewrote or removed tracked `test-results/` files; each was written back from the last commit.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Approve, if you accept the second re-run as evidence and the behaviour with no send-back.** Have the Phase 10 code reviewed independently first; it holds the ring-fence fix (T050).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/review/convergence-feedback-2.md` | 8 Dec 2026 | — |
| `specs/041-saas-product-connector/spec.md` | G2 + conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/data-model.md` | updated at implement | `52c930ef898d` |
| `specs/041-saas-product-connector/test-strategy.md` | tasks and convergence feedback 1 | `b695ce57fe19` |
| `.specify/memory/constitution.md` | 1.4.0 | `78ee5719561f` |
