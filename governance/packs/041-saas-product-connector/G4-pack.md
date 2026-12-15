Ready for review

# G4 pack — 041-saas-product-connector — prepared by agent for human review

This pack is for the tech lead, who approves G4. Under WVR-001 the product owner holds that role. The approver is a named person, not an agent, and did not write the tasks. First prepared 2026-12-08; refreshed the same day after the product owner did not approve (tasks feedback 1).

## 0. Analysis result

Critical Issues Count: 0

Full report: `specs/041-saas-product-connector/analysis.md`. Summary: `analysis-report.md` in this folder.

| ID | Severity | What a person decides or does |
|---|---|---|
| M1 | MEDIUM | Record that SC-011 means "every probe run with a plan file" (accepted at G3). |
| M2 | MEDIUM | Carry forward: an outage longer than three job runs holds sends aside for support to send back (accepted at G3). |
| M4 | MEDIUM | T045 stops implementation until a person writes two directory seed review records (under `004-…` and `009-…`). |
| M6 | MEDIUM | Record the web-app hop of IT-47 as Partial, carried to F-047. |
| M7 | MEDIUM | Confirm that `GET /api/v1/saas/changes` (ids and change times only) is not a door that returns records under P10, or ask for a probe adapter. |
| M8 | MEDIUM | Spectral contract lint is not run (P5). G5 condition. |
| M9 | MEDIUM | Bring DEC-F041-OI01, -OI02, -REG and -DC02 to this branch before implement. Until then T001 cites the G3 record. |
| L2–L8 | LOW | Optional. L7: commit the untracked files before the G4 record hashes them. |

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/041-saas-product-connector/tasks.md` | `95a1d97565c2c80561c27bc477db21920f1426b56750a534cbd235e3f6f3b6fb` |
| `specs/041-saas-product-connector/test-strategy.md` | `f0294415f9fca32c4c9ee7a70f4762675f37e211cbd6c7b32c82910f99dbf270` |
| `specs/041-saas-product-connector/traceability.md` | `10f09da0e6f061328f09ee36750d2db8a247934ccc2133e847cc3370898d3d6d` |
| `specs/041-saas-product-connector/analysis.md` | `3b272575519a10e7422f218eaca5b8f0a5c3a057be5c7ae3317f53ea00494a4f` |

The files approved at G3 are unchanged (`check_gate.py --gate G3` **Observed** PASSED). `test-strategy.md` is not among them.

**Size**: 49 tasks, over the 40 limit. Your feedback keeps F-041 as one feature; approving G4 accepts the size. No task was added.

## 2. Summary in five lines

1. 49 tasks in 9 phases: setup, shared stores, seed and mock, answer key, send and read (the MVP), webhook, failures, modes and telemetry, pack version and closing.
2. The mock comes before the connector (CF-17). In every phase the failing test comes before the code. The nine regression guards each name a mutation that must make them fail.
3. T003 and T010 update plan documents. The AGENTS.md stale-approval rule allows this.
4. The pack version is raised last (T045), where implementation stops for two human-written review records. Simulated mode only; nothing is sent while SYS-017's approved list is empty.
5. Analysis: 0 critical, 0 high, 7 medium, 7 low.

## 3. Trace coverage

- FR-001 to FR-024 and NFR-001 to NFR-004 each have a build task and a test task. SC-001 to SC-012 each map to test tasks.
- `check_traceability.py --feature 041 --stage tasks`: **Observed** PASSED.
- Partial by design: the send half of IT-64 (OI-01), the web-app hop of IT-47 (M6), headroom (F-036), the BI-21 screen (F-047).

## 4. Review results

- Independent tasks review pass 1 (`reviews/tasks-review.md`): 3 blocking, 8 worth fixing. It describes the task list **before** these changes. A new pass is needed.
- Reviews carried in from G3: plan review passes 1 and 2 and PF-1; the five "worth fixing" items of pass 2 are in T003.

## 5. Assumptions and open questions

| Item | Owner | Due |
|---|---|---|
| M9: the four DEC-F041 records on this branch | Architect; compliance owner (product owner under WVR-001) | Before implement |
| Spectral lint (P5, M8) | Tech lead | G5 |
| DC-02 approval must name `customFields` (T003) | Compliance owner | G5 |
| Directory seed review records at T045 (M4) | Product owner | During implement |
| OI-01 send half of IT-64; OI-02 real location; hosted stores (DEC-F041-06) | Architect; compliance owner | G7 / before any hosted run |
| OI-04 Pilot volumes carrier | Product owner | Replanning |

## 6. Changes since the version you did not approve

| Feedback point | Change |
|---|---|
| B1 nothing is sent on its own | T022, T025, T031, T-SEND-03: test-only list and seed-backed reader, run history for both SaaS jobs, regression guard with a mutation |
| B2 mock refusal test | T008, T010, T-MCK-03: temporary seed with a ring-fenced, a `restricted` and an out-of-scope item, **and an `opinion` item (added by the author: that rule could not fail either)**; the ring-fenced scope list is now a mock setting |
| B3 kept replies | T022, T024, T-AUTH-01: demoted same user gets `403` and `access.denied` after a kept `202` and a kept `422` |
| Answer-key scan | T014, T-KEY-02: matches the main key; `packages/` added |
| Webhook refusal logging | T028, T-WH-03, T-WH-04 |
| Unreadable setting, unknown sensitivity | T016, T017, T003, T-DCF-04 |
| Missing webhook secret | T028, T029, new T-WH-12. **Choice made**: start-up fails (matches EP-01's wording) |
| Client TLS mutation | T043 |
| `/changes` and `/health` contract check | T023, T041 |
| Send route body compare and wait | T024 |
| Decision records | T001, T049 |
| Author self-check | T029 path; T-SEED-01 version wording; T001 names its test; T-DCF-04 holds the `sensitive` rule now, so T003 no longer edits `test-strategy.md` |

## 7. Agent self-check

- Rules followed: A1, A4, A6, `prompts/apply-feedback.md`, `prompts/author-self-check.md`. No human-owned file written. Nothing committed.
- Checks run: gate G3 and traceability **Observed** PASSED; hashes **Observed**. Build, test, lint, type check, scan, residency and graph scopes not run: there is no code at this stage.
- Stop events: none. Injection suspects: none in the artifacts. Tool-server notices for unrelated travel and document services arrived in the session and were not used.

## 8. Recommendation (the agent's, not a decision)

Approve after the next independent review, with M1, M2, M6 and M8 recorded as carried items and M9 settled before implement.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/tasks.md` | after tasks feedback 1 | `95a1d97565c2` |
| `specs/041-saas-product-connector/analysis.md` | re-check | `3b272575519a` |
| `specs/041-saas-product-connector/review/tasks-feedback-1.md` | 2026-12-08 | `cf032d47c7d2` |
| `governance/approvals/041-saas-product-connector/G3.yaml` | 2026-12-08 | `5fd54968f9b2` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
