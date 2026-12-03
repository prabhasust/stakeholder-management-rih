Ready for review

# G6 pack — F-008 Audit, Labels, Security Monitoring and Privileged Access — prepared by agent for human review

Stage: pr feedback 1 applied (2026-12-03), on top of convergence feedback 4. **Outcome: done for the tasks and the nine requested fixes; the traceability check still FAILS on 9 requirements with no citing test (accepted by the reviewer, section 5). 124 of 124 tasks ticked.** Prepared by the agent; it approves nothing. No commit was made.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/008-audit-labels-security-monitoring/tasks.md` (ticks only; unchanged this round) | `bb7b4e407162` |
| `specs/008-audit-labels-security-monitoring/spec.md` (`hub_administrator` in FR-010) | `99176c4147c3` |
| `specs/008-audit-labels-security-monitoring/data-model.md` | `e032ed4c5813` |
| `specs/008-audit-labels-security-monitoring/plan.md` | `1e013d676179` |
| `specs/008-audit-labels-security-monitoring/research.md` | `3d284ea26cc8` |
| `specs/008-audit-labels-security-monitoring/threat-model.md` | `762616e87b44` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | `4869ac9db63e` |
| `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` | `27d6bcb7416d` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (F-005's file) | `93c5c555460a` |
| `infra/dataverse/proposed/srih-security-tables.md` | `0832e7f79bde` |
| `specs/008-audit-labels-security-monitoring/implementation-notes.md` | `31d08217e7fb` |
| `specs/008-audit-labels-security-monitoring/handoff.md` | `2a107692cb65` |

G2, G3 and G4 read STALE for documents that earlier feedback or this feedback changed; you re-approve them with this gate (reviewer's decision; `prompts/apply-feedback.md`). See `review/impact.md`.

### Changed plan documents: what changed and which decision required it

- `plan.md`: a "Changes after PR feedback 1" paragraph naming the classifier, the refusal audit, the 409, the role identifier and the alternate keys. Required by PR feedback 1, items 2, 3, 4, 6, 8.
- `research.md`: new R-17 (how a forwarded audit event is labelled; the 24-hour replay window, an ASSUMPTION). Required by PR feedback 1, items 2 and 8.
- `threat-model.md`: three rows added, T-C12-07 (unlabelled forwarded event), T-BFF-05 (refusal not audited), T-BFF-06 (replayed key and memory growth), each with a control and a pass and fail test. Required by PR feedback 1, items 2, 3, 8.
- `contracts/elevation-api.openapi.yaml`: version 1.1.0 and a declared 409 on `POST /v1/elevation-requests` (additive). Required by PR feedback 1, item 8.
- `contracts/pack-additions.schema.json`: persona value `hub_admin` is now `hub_administrator`. Required by PR feedback 1, item 4 (F-006's identifier).
- F-005 `record-store-webapi.openapi.yaml`: version 1.0.0 to 1.1.0, and `x-alternate-key` on the four F-008 tables. Required by PR feedback 1, items 5 and 6 (the version is additive; the keys let the store refuse a second writer).

Other documents touched: `spec.md` and `data-model.md` (role identifier; `data-model.md` also the audit-to-event label rule), `test-strategy.md` (role identifier), `infra/dataverse/proposed/srih-security-tables.md` (alternate keys as required), `handoff.md`, `implementation-notes.md`.

## 2. Summary of this round (PR feedback 1)

1. **Test-first (item 1).** The table of every task with no assertion-level red run is in `implementation-notes.md` ("PR feedback 1") and is copied in section 4. For T063, T067 to T071, T089 and T104 the implementation was broken on purpose, the assertion failure recorded, the code restored and the pass recorded (**Observed**).
2. **Forwarded audit events (item 2).** No `general` default. The classifier reads the record's scope and sensitivity through CON-08; unknown or unreadable means `restricted`, with `action=restricted_record_not_found` or `action=restricted_record_unreadable` in the detail. `tests/integration/audit-forwarding-classifier.test.ts` (6 tests, written first).
3. **Refusals audited (item 3).** `readOne` and `endEarly` for another caller's request write `access.denied` with `door` and `requestId`; the reply stays 404.
4. **`hub_administrator` (item 4).** Renamed everywhere in code, data, pack and documents; the rule is tested for `hub_administrator` and `support_admin`. The word `hub_admin` stays only in review history and in the task text of T043 (tasks.md is ticks only).
5. **F-005 contract 1.1.0 (item 5)**, with the two tests that pinned 1.0.0 updated.
6. **Look-then-write (item 6).** The mock enforces the alternate key; the adapters read its refusal as "already written"; the keys are required in `srih-security-tables.md`. Two concurrent writers leave exactly one row (5 tests, written first).
7. **SYS-011 list routes (item 7)** answer 503 while the mock is down; the one test that listed while down was adjusted.
8. **BFF maps (item 8):** entries older than their window are dropped; a replayed key with a different body is 409 with a problem detail, declared in the contract and tested.
9. **SIEM address (item 9):** the sample holds the base address without a path.

## 3. Checks (all run in this session, **Observed**)

| Check | Result |
|---|---|
| build (`npm run build`) | pass ("foundation: all placeholders build-accepted") |
| type check (`npm run type-check`) | pass |
| lint (`npm run lint`) | pass |
| test (`npm test`) | pass: 361 files, 2839 passed, 2 skipped (the sandbox checks, run by a person), 0 failed |
| scan | **not run**. Spectral and gitleaks are not installed. The foundation secret-scan test inside `npm test` passes and is the evidence |
| residency (`check_residency.py`) | pass: 0 region problems, 12 unrecorded locations (existing) |
| graph scopes (`check_graph_scopes.py`) | pass: 0 problems |
| `check_traceability.py --feature 008 --stage implement` | **FAILED**, as the reviewer accepted: no requirement without a task, no task without a trace ID, none unknown. 9 requirements have no citing test (section 5) |

The residency, graph-scope and traceability scripts were run as `python3 governance/scripts/<name>.py`, not through `uv run --with pyyaml --with jsonschema`, because `uv run` was refused in this session; they ran and gave the results above.

Mode: simulated. Nothing is live, nothing is deployed.

## 4. Test-first (P10) table, copied from `implementation-notes.md`

| Task | Evidence kind before this round | Disposition |
|---|---|---|
| T063 | retroactive | Done: break `>=` to `>` at minute 60; 1 of 15 failed; restored, 15 pass |
| T067 | retroactive | Done: lapse `>=` to `>`; 2 failed ("expected 'awaiting_approval' to be 'lapsed'"); restored, pass |
| T068 | retroactive | Done: hub refusal skipped; 9 failed; restored, pass |
| T069 | retroactive | Done: `refusal=` dropped from the detail; 1 of 11 failed; restored, 11 pass |
| T070 | import-level | Done: 4 KB limit made 16 KB; 1 failed ("expected 400 to be 413"); restored, 34 pass |
| T071 | retroactive | Done: retention start moved a year; 1 failed; restored, 10 pass. **Gap:** an end-of-period mutation was not caught; no test covers a request exactly at `to` (not fixed; not asked) |
| T089 | import-level | Done: label access made permissive, 1 failed; classifier set to `general`, 3 of 6 failed; restored, pass. The access-plant test (TS-AUD-02) was not caught by the first break |
| T104 | import-level | Done: `event` made updatable; 1 of 12 failed; restored, 12 pass |
| T005 to T007 | none | Accepted as they stand |
| T041, T048 | import-level | Accepted |
| T042 to T045, T047 | import-level | Accepted |
| T046, T049 | import-level | Accepted |
| T062 | none | Accepted |
| T064 to T066 | none | Accepted |
| T093 | import-level | Accepted |
| T019, T023 to T026 | import-level | Not named by the reviewer; listed for completeness |
| T088, T098, T100, T108 | no record found | Not named by the reviewer; listed for completeness |

## 5. Needs a person

1. **Re-approve G2, G3 and G4** documents listed in section 1.
2. **Traceability stays failing (accepted).** The 9 uncited requirements are FS-ACC-07, FS-ACC-08, FS-DOC-04, NFR-DAT-04, NFR-INT-01, NFR-INT-02, NFR-RF-05, NFR-SEC-L04 and NFR-SEC-S08. Their carriers are in `implementation-notes.md` ("Convergence feedback 4", point 4) and `handoff.md` (b).
3. **Replanning:** the run-manager and status circular dependency is accepted and goes to the next replanning.
4. **Decide, not decided by the reviewer:** (a) the `action=` key for the restricted-label code (PROPOSAL, no grammar change); (b) the 24-hour replay window (ASSUMPTION, `idempotencyWindowSeconds`); (c) whether to add a test for a request submitted exactly at the end of an access-report period (gap found in T071); (d) the word `hub_admin` in the T043 task text.
5. **Wiring, still open (`handoff.md`):** `startForwardAuditEvents` has no production caller. Whoever wires it passes `createRecordAuditClassifier` and a `callContext`; CON-08 acts as a signed-in identity, so how the service gets one is open.
6. **Real tables:** apply `infra/dataverse/proposed/srih-security-tables.md` including the alternate keys; run UAT-014 against the real role. The mock enforces the keys but is early warning, never proof (NFR-INT-11).
7. **Commits.** The working tree holds all changes; commit one task at a time as `T### [FR-###] short summary`, or tell the agent to.
8. **Install Spectral and gitleaks**; scan stays "not run" until then.

## 6. Differences from the plan

- No `graph-client.ts`; the calls are in `connectors/audit-labels/index.ts`.
- Built with 16 audit events, 9 labels and 1 plant (task text says 31 and 20) and no `Sites.Selected`; the full list is in `implementation-notes.md`.
- A mock-only `x-mock-token-kind` header separates application from delegated tokens.
- Adapters sit in `services/background/src/adapters/` (task T105 PROPOSAL); lists are held as JSON text.
- The classifier for forwarded audit events is `services/background/src/adapters/record-audit-classifier.ts` (PR feedback 1, item 2).

## 7. Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/review/pr-feedback-1.md` | PR feedback 1 | not hashed |
| `specs/008-audit-labels-security-monitoring/data-model.md` | with this round's edits | see section 1 |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.1.0 | see section 1 |
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-004.yaml` | GEN-004 | not hashed |
| `governance/standards/graph-permission-register.yaml` | with the four OD-2 entries | not hashed |
