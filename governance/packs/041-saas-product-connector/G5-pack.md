# G5 pack — 041-saas-product-connector — prepared by agent for human review

**Needs input.** 56 of 57 tasks are done. T045 is built but not ticked: the product owner writes two seed review records first (section 5). Until then the system does not start.

## 1. What you are approving

The code, tests and documents of F-041 on branch `sdd/F-041` (compare with `chore/sdd-factory-setup`), including Phase 10 from convergence feedback 1. The pack version raise and the last document edits are not committed.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | `4a54f5d4722f` | unchanged |
| `specs/041-saas-product-connector/plan.md` | `59acaee4a242` | unchanged |
| `specs/041-saas-product-connector/tasks.md` | `fa1f2358d56f` | Phase 10 added by converge, then ticks only; G4 stale |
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
3. A filter stops restricted, opinion, security and prohibited fields and the linked stakeholder reference. It checks again at delivery, now against the ring-fenced scopes in the running hub's settings (T050).
4. Send requests, change notices and outcomes are held in memory; a restart loses them.
5. How to read the code: `implementation-notes.md`, "How to read this change" and "Convergence feedback 1".

**Convergence feedback 1**

| Task | Now |
|---|---|
| T050 (critical) | ring-fenced scopes are read as the user who asked for the send; if they cannot be read, nothing is sent |
| T051 | only 502, 503 and 504 are tried again |
| T052 | the hub's own limit does not count against the product, and never ends in a late call |
| T053 | product owner's decision recorded: the webhook address stays in the probe's plan file; F-043's guard unchanged |
| T054 | the started system reads the SaaS settings, `SAAS_WEBHOOK_*` included |
| T055 to T057 | mock records query values and unread bodies; the newest copy of a record is kept; retry waits spread by 20% |
| T045 | pack `2.14.0`; waiting for the two records |

## 3. Trace coverage

`check_traceability.py --feature 041 --stage implement`: passed (`traceability.md`, `af5202e50927`). No requirement lacks a task or a test. For SIM-SBX-01 to 03 the tests show only the sandbox refusal and the use of the secret store. NFR-002 is partial: the headroom sum needs a named product.

## 4. Review results

No independent review has been run on the Phase 10 code; a builder does not arrange its own. Threat-model rows are each mapped to a passing test (`implementation-notes.md`, "Security evidence").

### Checks

**Observed** 8 December 2026, simulated mode.

| Check | Result |
|---|---|
| `npm run build`, `lint`, `type-check` (pack 2.14.0) | pass |
| `generate`, `validate`, `reconcile` (2.14.0) | pass |
| `npm test -- saas-` (2.13.0, all Phase 10 code) | 39 files, 296 tests pass |
| Unit, contract and secret-scan tests (2.14.0) | 452 files pass, **3 fail**: each "The seed GEN-020 has no review record yet" |
| `npm test -- --maxWorkers=3` (full, at 2.13.0) | no failed test in 980 files, but **not a clean run**: `tls-web-dev-server` could not start (port 5173 in use); `risk-offline` was run on its own after I stopped the run too early. No summary line |
| Full suite at 2.14.0 | **not run** (needs the review records) |
| Browser smoke set (2.13.0) | 55 pass, 2 skipped. Not run at 2.14.0 |
| `check_residency.py`, `check_graph_scopes.py` | pass |
| `check_gate.py --gate G4` | fails only on the stale plan documents and `tasks.md` listed above (expected) |
| gitleaks | **not run** (this run may not start it) |
| Spectral | **not run** (not installed) |
| Speed runs | not run (WVR-PERF-01) |

## 5. Assumptions, open points and what a person does

**Blocking: two review records (product owner)**

| Record | `seedSha256` |
|---|---|
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-020.yaml` | `e93da2eafc35d180726ce6a1fafe529df2635d3641e734e40002a27846f9fe9d` |
| `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R10.yaml` | `80a583b944b217082d54477dad11392488facd631cd92c26c636942b27959f31` |

Only the generation id and pack version differ in the two seeds (Observed by word diff). Then: `npm run generate`, the full suite and the browser smoke set with port 5173 free, and tick T045.

**For a decision at this gate**

- **Re-approve** the four stale plan documents and `tasks.md`, and accept the edits to other features' files.
- **A send can now end where it used to wait.** If the record store is unavailable at delivery, the ring-fenced scopes cannot be read, so the send ends `not_sent` and is not tried again. This follows data-model §3 and §4.2 and fails closed. If it should wait instead, that is a change request.
- **Commits**: not one per task, as the feedback asked. This run may not commit; two workflow snapshots hold T050 to T057 together. Files per task: `implementation-notes.md`.
- **Approved text now behind**: `spec.md` FR-009, `plan.md` and DEC-F041-14 still put the webhook address in the simulation settings (T053 decided otherwise); `quickstart.md` names pack 2.11.0.
- **Assumptions applied**: `implementation-notes.md`, "Convergence feedback 1" and "Decisions taken by default".

**Hand-offs**: gitleaks and Spectral; DC-02 must name `customFields` (compliance owner); durable stores, a reader of hub records, and a way to act for the requesting user at delivery (architect); sandbox proof once a product is named.

## 6. Changes since the last approval

There is no earlier G5 approval. Since the last G5 pack: Phase 10 (T050 to T057), the base merge `9b92d77d` and pack `2.14.0`. `G6-pack.md` and `uat.md` describe the code before Phase 10; converge runs again after this gate.

## 7. Agent self-check

- No push, deploy, sign-in or live setting. No new dependency. Synthetic data only. No seed review record written.
- Each Phase 10 behaviour test was seen failing before its code ("Progress" table).
- From the first build: two tests were seen failing only after their code existed, by switching the code off (`saas-outbound-filter`, `saas-send` routes); `saas-disabled` was not seen failing.
- Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve yet.** Write the two records, run the full suite and browser smoke set cleanly, then have the Phase 10 code reviewed independently.
