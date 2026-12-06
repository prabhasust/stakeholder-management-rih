Blocked

# G6 pack — F-019 Assistant Connector and AI Controls — convergence — prepared by agent for human review

> **Withdrawn, 2026-12-06.** Convergence feedback 1 (Decision CF1, `specs/019-assistant-connector-and-ai/review/convergence-feedback-1.md`) rejected this gate. The convergence assessment runs again only when implement has finished.
>
> The text below is the 2026-12-05 run, kept as a record. Its hashes, test counts and stop status are out of date:
> - The stop is answered.
> - The pack is back at 2.5.0.
> - C1 and T040 are narrowed to the F-019 content edits.
>
> See `implementation-notes.md` §10 and `tasks.md` Phase 11. Do not approve G6 from this pack.

Stage: converge (B09), 2026-12-05. Prepared by the agent; it approves nothing. No commit, push or pull request was made (the coordinator commits). Mode of every run: **simulated**.

**Outcome: `tasks_appended`, and the feature is not converged.** Implementation is stopped under G01 (`governance/stops/2026-12-05-019-implement-gen-011-review.md`), and that stop is still true (**Observed**: no `directory-review-GEN-011.yaml` or `change-records-review-GEN-009-R2.yaml` under `governance/approvals/`). 9 of 39 tasks are ticked (T001 to T007, T011, T018). The other 30 are the remaining work for most of the feature, and they are already tasks, so this run does not repeat them. It appends **Phase 11: Convergence, T040 to T042**, for three gaps that no existing task covers:
- one constitution P3 finding: edits to other features' files with no change request;
- one traceability gap that the existing tasks can never close;
- one awareness item: settings the plan documents do not list.

## 1. What you are approving

| File | SHA-256 (12) |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` (unchanged) | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` (unchanged) | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/tasks.md` (Phase 11 appended; nothing else changed) | `fb5b73c2e1cc` |
| `specs/019-assistant-connector-and-ai/uat.md` (new, D09; 17 simulated and 3 sandbox scenarios, all `not run`) | `38c27b246104` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` (unchanged by this stage) | `ff8a13fd968d` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` (unchanged) | `a528ee34e31a` |

The code is branch `sdd/F-019` at `e2816d7`. Reading order:
1. the stop note;
2. the G5 pack;
3. `implementation-notes.md` §5 and §7;
4. §3 and §4 below.

**Stale approvals (expected at this stage):**
- `check_gate.py --feature F-019 --gate G4` **passed** (**Observed**; waiver WVR-001 noted). The mandatory `before_converge` hook (govgates check) ran the same check and passed.
- This stage appends Phase 11 to `tasks.md`, so G4 reads STALE from now on. A person re-approves it at the code gate.
- No plan documents were updated (`implementation-notes.md` §6: none).

## 2. Summary in five lines

1. **The feature is blocked, not converged.** The started system cannot start until a person writes the GEN-011 and GEN-009-R2 review records. Tasks T008 to T010, T012 to T017 and T019 to T039 all wait on that.
2. The parts that are built are the contracts, the change requests (CR-F019-01, 02, 04), the port, settings and mapping, the 65-question seed at pack 2.6.0, the answer key, and the connector's ask path. Their own suites pass, except one case that waits on the mock (**Observed** this session: `npm test` fails 49 of 5,224 tests, all for the known reasons in §7). No mock, BFF route, source check or AI control exists yet (**Observed**: `mocks/assistant/` and `services/bff/src/assistant/` are absent).
3. **C1, CRITICAL (P3):** DEC-F019-01 moved the pack-version pins in three F-006 and F-009 contract schemas, changed eight other features' tests, and changed one reconcile rule. No change request on the owning features covers these → T040.
4. **C2, MEDIUM (P1):** `check_traceability.py` fails on 34 ids. Most will be covered by the open test tasks. The nine ids carried to other features (FS-ASK-05, FS-ASK-07, FS-AIC-02, -03, -05, FS-BRF-04, NFR-AI-02, -03, -10) will never appear in a test: T037 writes only a Markdown hand-off → T041.
5. **C3, LOW (unrequested):** `settings.ts` reads four `CON11_*` settings that data-model §12 and the connector specification do not list → T042. All evidence is from mocks or unit stubs and is early warning only.

## 3. Trace coverage

**Checked:**
- FR-001 to FR-034, NFR-001 to NFR-004 and SC-001 to SC-015;
- the acceptance scenarios of Stories 1 to 7;
- the plan decisions DEC-F019-01 to DEC-F019-15 as the tasks carry them, and CR-F019-01 to 04;
- constitution P1 to P20.

`check_traceability.py --feature 019 --stage converge`: **FAILED** (**Observed**). No requirement is without a task and no task is without a trace id, but 34 ids have no test.

| Classification | Requirements | Evidence (mode) |
|---|---|---|
| **Met (built and unit/contract tested)** | FR-002, FR-012, FR-014, FR-015 (settings refusals), FR-023, FR-028, FR-029 (seed), FR-030 (key, T-KEY-01/02 only), FR-031 (seed at 2.6.0), FR-032; SC-007, SC-015; CR-F019-01, 02, 04 | `tests/contract/assistant-*.test.ts`, `tests/unit/assistant-*.test.ts`, `tests/security/assistant-mode.test.ts` (simulated, stub client; **Observed** in `implementation-notes.md` §7) |
| **Partial** | FR-001, FR-003, FR-009, FR-012, FR-016, FR-021, FR-022 (connector built; one T018 case waits on the mock); FR-030 (T-KEY-03 not written); FR-031 (`npm test` cannot pass, see the stop) | `implementation-notes.md` §7 rows T012, T016, T017, T021 |
| **Missing (open tasks, not repeated)** | FR-004 to FR-008, FR-010, FR-011, FR-013, FR-016 to FR-019, FR-024 to FR-027, FR-033, FR-034; NFR-001 to NFR-004; SC-001 to SC-006, SC-008 to SC-014; every scenario of Stories 1, 2, 3, 6 and 7 that runs through the started system | T008 to T010, T013 to T017, T019 to T039 (blocked by the stop) |
| **Contradicts** | Constitution P3 (cross-feature edits with no CR) | `implementation-notes.md` §5 → T040 |
| **Extra (unrequested)** | `CON11_AGENT_SCHEMA_NAME`, `CON11_HUB_ORIGIN`, `CON11_RECORD_STORE_ORIGIN`, `CON11_DOCUMENT_SITE_ORIGIN` | `connectors/assistant/settings.ts` compared with data-model §12 and the connector specification → T042 |
| **Handed on** | FR-020 (withdrawn), FS-ASK-05, FS-ASK-07, FS-AIC-02/03/05, FS-BRF-04, NFR-AI-02/03/10/11/12, NFR-INT-12, SIM-M365-06, SIM-MCK-03, SIM-CON-09 | T037 (not done); test of the carriers → T041 |

**What only a real service can prove (NFR-INT-11, P18; a person runs these in sandbox):**
- T-OBO-01 (the delegated user token reaches the assistant);
- T-SBX-00, T-SBX-01;
- T-WRT-03 (write attempts against the real assistant);
- the sandbox contract tests;
- the 50 × 4 permission pack (IT-33, IT-115; FS-ACC-06, NFR-AI-05).

All of these come only after OI-01, OI-02, OI-05 and OI-09 close: A-11 refuses sandbox until a spend cap is in force. Nothing in this pack counts as that evidence.

## 4. Review results

### Convergence findings

| ID | Gap | Severity | Source | Evidence | Task |
|---|---|---|---|---|---|
| C1 | contradicts | CRITICAL | Constitution P3 | Pins moved 2.5.0 → 2.6.0 in `specs/006-access-model/contracts/access-answer-key.schema.json` and two `specs/009-…/contracts/` schemas. Eight other features' tests were changed, and the `P-FILTER-PLANTS` rule was changed. These are recorded only in `implementation-notes.md` §5 and the stop note (item 2), not in `change-requests.md` | T040 |
| C2 | partial | MEDIUM | P1; tasks "Coverage" | `check_traceability.py --stage converge` lists 34 ids without tests. The 9 carried ids cannot get a test from any existing task | T041 |
| C3 | unrequested | LOW | data-model §12; connector specification §6 | Four settings in `settings.ts` that are recorded only as ASSUMPTIONs in `implementation-notes.md` §2 | T042 |
| — | missing | HIGH (rolled up) | FR-004 to FR-034, Stories 1 to 7 | 30 open tasks, already in `tasks.md` | none new |

**Summary metrics:**
- Checked: 34 FRs, 4 NFRs, 15 SCs, the scenarios of 7 stories, 15 plan decisions, 4 CRs and 20 constitution principles.
- Findings by gap type: missing 1 (rolled up, covered by existing tasks), partial 1, contradicts 1, unrequested 1.
- Findings by severity: CRITICAL 1, HIGH 1 (rolled up), MEDIUM 1, LOW 1.

### P10 gaps for the code gate to decide (reported, not tasks)

From `implementation-notes.md` §3:
1. T001's test passed at once, because its inputs are approved files. Failure was shown only on a broken in-memory copy.
2. T007: five cases passed on their first run. They test check functions on tampered copies.
3. P10 "served when started": the connector (T021) is reached only by unit tests with a stub client. No start-path test reaches it yet. This is not done, and T019 and T022 cover it.

## 5. Assumptions and open questions

| # | Question | Owner |
|---|---|---|
| Q1 | **The stop:** review GEN-011 and GEN-009-R2 and write the two review records (stop note option A) | Synthetic-data owner (product owner role) |
| Q2 | G5 is not approved: `governance/approvals/019-assistant-connector-and-ai/` holds G2 to G4 only, and no G5 PR is merged. This run carried on, as F-010's and F-013's convergence did. Confirm the order | Tech lead |
| Q3 | Accept or refuse the cross-feature edits once T040 files CR-F019-05 | F-005, F-006, F-009 and F-013 owners |
| Q4 | Accept the four extra settings (T042) or have them removed | Architect |
| Q5 | Spec wording proposal (`implementation-notes.md` §4: "bad data" → `bad_request` `field: question`) | Product owner, at G5 |
| Q6 | OI-09: the spend-cap carrier is due before this gate (Decision SF3). Without it the sandbox permission pack cannot run | Product owner and cost owner |
| Q7 | The P10 gaps in §4 | Code-gate approver |
| UAT | Run `uat.md` (all `not run`; most need the stop cleared first) | Product owner and testers |

## 6. Changes since last approval

G6 has not been approved before. This stage changed only:
- `tasks.md`: Phase 11 appended;
- `uat.md`: new;
- this pack: new.

No code, `spec.md` or `plan.md` changed.

## 7. Agent self-check

- Rules followed: A1, A4, A6 and the converge skill. No human-owned file was edited. `tasks.md` was changed only by appending Phase 11.
- Checks this session, all **Observed**:

| Check | Command | Result |
|---|---|---|
| Gate | `check_gate.py --feature F-019 --gate G4` and `--gate G4` | GATE CHECK PASSED (waiver WVR-001 noted) |
| Build | `npm run build` | passed |
| Lint | `npm run lint` | passed (exit 0) |
| Type check | `npm run type-check` | passed (exit 0). A first run failed on two ignored `__probe/probe.ts` files that `tests/integration/root-quality-commands.test.ts` was writing while the full suite ran at the same time. The re-run after the suite finished passed |
| Tests | `npm test` | **failed**: 29 files failed, 563 passed, 2 skipped. 49 tests failed, 5,076 passed, 95 skipped, 4 todo; 251 s. The failures fall into the same groups as `implementation-notes.md` §9:<br>(1) Start-path tests: 35 "The seed GEN-011 has no review record yet" messages, across `tests/system/*`, `tests/integration/*` and `start-token`. This is the stop.<br>(2) `served-contracts`: T015 and T022 close it.<br>(3) `assistant-connector`, "same contract file": T013 closes it.<br>(4) Load timeouts in other features' tests: `tests/infra/hosting-template-*`, `proxy-log`, `records-mock-access-decision`. `records-mock-access-decision` passes alone this session (10 of 10, **Observed**). The others passed alone at T002 and were not re-run alone this session |
| Traceability | `check_traceability.py --feature 019 --stage converge` | FAILED: 34 ids without tests (see C2) |
| Residency | `check_residency.py` | PASSED, 0 region problems (12 unrecorded locations, warnings) |
| Graph scopes | `check_graph_scopes.py` | PASSED, 0 problems |

- **Not run:**
  - gitleaks and Spectral: not installed.
  - `npm run test:e2e`, `npm run probe`, `npm run start:local`: the system cannot start (the stop).
- Stop events: the implement stop is still open; this run did not stop, because converge needs no started system. Injection suspects: none.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6.** The feature is about a quarter built. These steps are in order:
1. Clear the stop (Q1, Q3).
2. Restart `/speckit-implement` under G10 for T008 to T042, including the mid-build stop after T022.
3. Run converge again.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | re-approved at G3 | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/plan.md` | G3-approved | `c208ad21735d` |
| `specs/019-assistant-connector-and-ai/tasks.md` | after Phase 11 | `fb5b73c2e1cc` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` | G3 | `a6d5fe2e7916` |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | after the fix-failures run | `ff8a13fd968d` |
| `governance/stops/2026-12-05-019-implement-gen-011-review.md` | re-checked 20:03 | `fea0d7cff860` |
| `governance/packs/019-assistant-connector-and-ai/G5-pack.md` | implement stage | `ed26aa716b42` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
