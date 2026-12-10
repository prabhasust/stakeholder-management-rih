Needs input

# G6 pack — 040-azure-integration-services-connector — prepared by the converge agent (B09)

## 1. What you are approving

Outcome: **tasks_appended**. Round 2 re-check (10 Dec 2026): T046 to T049 are done and verified. Phase 12: Convergence (T050, one LOW documents-only task) is added to `tasks.md`. **F-040 is not finished:** T042 and T043 are still open and wait for a person.

| File | SHA-256 (first 12) |
|---|---|
| `specs/040-azure-integration-services-connector/tasks.md` (Phase 12 appended) | ff5bca965d7e |
| `specs/040-azure-integration-services-connector/uat.md` (new draft, not run) | 0a89dc5bb8c3 |

## 2. Summary in five lines

1. The connector, mock and seed do what the spec asks in **simulated** mode, apart from the gaps in §4.
2. The main gap is already a task: the pack version is not raised (T042), so the final run (T043) has not happened.
3. The four earlier convergence tasks (T046 to T049) are done. One new LOW task (T050) fixes a stale sentence in the notes.
4. Nothing has run against a real service.
5. No code was changed by this run. **Observed** this session (simulated mode): 31 test files / 349 tests pass (con-22, messaging seed, pack version, served contracts, seed contract); type-check, lint, residency and graph-scopes pass. Full build, full test run and security scan: not run.

## 3. Trace coverage and classification

All evidence is simulated mode (mocks), so it is early warning only.

| Items | Status | Evidence or gap |
|---|---|---|
| FR-001, 002, 005 to 011, 013 to 017 | met | code read; F-040 suites pass |
| FR-003, FR-004 | met | suites pass; answer-key comparison is T048 |
| FR-012 | partial | `health()` sends no request id (T047) |
| FR-018 to FR-022 | met | suites pass; test-first evidence gap (T046) |
| FR-023, 025 to 029 | met | seed, answer-key and boundary tests pass |
| FR-024, SC-011, US4/AC17 | **missing** in part | pack not raised; seed access fields, dates and refusal rules are met (T042, T043) |
| NFR-001 | met in transit | encryption at rest needs a person |
| NFR-002 | partial | `health()` bypasses the request limit (T047); headroom moves to F-036 |
| NFR-003 | met | offline test passes |
| NFR-004 | met as a refusal rule | the real region needs a person (OI-03) |
| SC-001 to SC-010, SC-012 | met | F-040 suites |
| US1, US2, US3, US6 acceptance scenarios | met | US6/AC6 only for its simulated half |
| US4 acceptance scenarios | 16 of 17 met | AC17 above |
| US5 acceptance scenarios | met | its independent test is partial (T048) |
| Extra | CR-F040-02 | two pack schemas of F-008 and F-048 gained values; recorded, needs your acceptance at G5 |

`check_traceability.py --stage converge`: **FAILED** (Observed) for 13 ids that no test names: FS-NOT-02 to 06, NFR-INT-07, SIM-SBX-01 and 02, SYN-EXT-01 to 05. Every FR and NFR-001 to 004 has tasks and tests. The implementer's reasons are in `implementation-notes.md`, "Traceability".

## 4. Review results (convergence findings)

| ID | Gap type | Severity | Source | Evidence | Remaining work |
|---|---|---|---|---|---|
| F1 | missing | HIGH | FR-024, SC-011 | pack still `2.11.0`; base is at `2.12.0` (implementer's notes, not re-checked) | existing T042, T043; no duplicate task |
| F2 | partial | CRITICAL | Constitution P10 | mock tests written after their code; only two mutations recorded for them | T046 |
| F3 | partial | LOW | NFR-002, FR-012 | `messaging-connector.ts` `isReachable` calls the transport directly | T047 |
| F4 | partial | LOW | US5, test strategy | only T-KEY-01 reads the messaging answer key | T048 |
| F5 | partial | LOW | G3 correction 5 | `plan.md`, the OpenAPI description and `research.md` still say "a data class"; the code says `general` | T049 |

Checked: 29 FR, 4 NFR, 12 success criteria, 6 user stories, constitution P1 to P21 (screen and AI rules do not apply). Findings: missing 1, partial 4, contradicts 0, unrequested 0.

**Limits of this assessment.** I read the main connector and mock modules, lines 1 to 304 of the 494-line spec (clarifications, scenarios, requirements, success criteria; not the rest), the port contract, data model, connector and mock specifications. I did **not** read line by line: the three seed generator modules, `port.ts`, `duplicates.ts`, `outcome.ts`, the mock's `contract.ts` and `test-controls.ts`, or all of `plan.md`. Those rest on passing tests. This is not an independent code review.

## 5. Assumptions, open questions and what a person must still do

| # | Item | Owner |
|---|---|---|
| Q1 | G5 is not approved and nothing is merged. The converge skill asks for merged G5 PRs. I went ahead, as F-019's convergence did, because this run comes before the code gate. Confirm the order | Tech lead |
| Q2 | Merge `chore/sdd-factory-setup` into `sdd/F-040`, then T042; write the two seed review records; then T043. DLG-001 does not name F-040 | Product owner |
| Q3 | Accept or reject the P10 departure and CR-F040-02 at G5 | Code owner |
| Q4 | Re-approve at G5: six plan documents (G3 stale), `tasks.md` (G4 stale from this append) and F-004's identity contract | Approver |
| Q5 | Run `gitleaks`; run the Spectral contract lint (5 recorded exceptions) | A person |
| Q6 | Sandbox run (`sandbox-handoff.md`, T-SBX-00 and T-SBX-01): real permissions, delivery, duplicate detection, limits, region, encryption at rest, workflow behaviour (NFR-INT-11) | Person running the sandbox |
| Q7 | Run the acceptance scenarios in `uat.md` | Business owner |
| Q8 | Two untracked files in `test-results/` (`debug-t016.txt`, `register-duplicate-timing.json`) are not F-040 work; keep them out of the commit | Whoever commits |

## 6. Changes since last approval

G4 was approved on the tasks before Phase 11. G3 is stale for `data-model.md`, `plan.md`, `quickstart.md`, `threat-model.md`, the OpenAPI contract and `messaging-port.md`; the approved tasks told the implementer to edit these.

## 7. Agent self-check

Observed in this run:

| Check | Result |
|---|---|
| F-040 suites (`con-22` and `messaging-seed`) | 27 files, 292 passed |
| Ring-fencing pack, foundation scan, seed routing, served contracts | 4 files, 30 passed |
| Connector parity | simulated target only, passed |
| `build`, `lint`, `type-check` | pass |
| `check_residency.py` | passed; 12 unrecorded-location warnings |
| `check_graph_scopes.py` | passed |
| `check_gate.py --baseline` | passed (waiver WVR-001) |
| Full `npm test`, browser tests | **not run** here; `.sdd-verify/verify.log` had no summary line when read |
| `gitleaks`, Spectral | **not run** |
| Accessibility | not applicable: no screen |
| Performance, load | none (WVR-PERF-01) |

Only `tasks.md` (appended), `uat.md` and this pack were written. Hooks: the mandatory `before_converge` hook is the gate check. I ran its script (`check_gate.py --feature 040 --gate G4`) before the assessment, not through the `speckit-govgates-check` skill. It reported only the six stale G3 plan documents then; after the append it also reports G4 stale. There is no `after_converge` hook. No injection suspect seen.

## 8. Recommendation

**Agent's recommendation, not a decision:** do not close G6 yet. T042 and T043 stay open and need a person: a change request for the three pack-version constants in other features' contracts, then the seed review records. T050 is a one-sentence documents fix. Then run T042, T043 and converge again.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | approved | 9975a6e7c998 |
| `specs/040-azure-integration-services-connector/plan.md` | as updated by the tasks | 0c066a46ad6a |
| `specs/040-azure-integration-services-connector/tasks.md` | before the append | 2b776e15ec34 |
| `specs/040-azure-integration-services-connector/implementation-notes.md` | working | e8d2c4cd9218 |
| `.specify/memory/constitution.md` | 1.5.0 | 78ee5719561f |
