# G6 pack — 006-access-model — prepared by agent for human review

**Ready for review.** G6 passes only after G5 does; the G5 pack now opens **Ready for review**. Section 00 is current. Section 0 is revise round 1. Sections 1 to 10 are the convergence run of 2026-12-03, kept as the record.

## 00. Update after revise round 2 (pr feedback 2, 2026-12-04)

**Convergence findings now:**

| ID | Status now |
|---|---|
| C1 (P10) | Unchanged from round 1: the gaps are listed in the notes. Every behaviour change this round failed first (**Observed**) |
| C2, C4 | Closed (round 1) |
| C3 (restore) | Moved to F-049 by CR-F006-04, starting from a hub table with an ADR (decision 6). Until then a restore is refused 403 with a refusal entry (T-FC-03) |
| C5 (RS-14) | Moved to F-049 with T121, starting with F-006's rules taking the next free ids (decision 7) |
| C6 (other features' contracts) | CR-F006-03 condition 2 read as "unchanged since the tasks gate" (decision 8), recorded in `change-requests.md`. Both conditions are met |
| C7 (scan) | Carried to G7. T106 is `[-]` |
| C8 (reviewer decisions) | Every item of the G5 list is applied or carried (G5 pack, section 4) |
| Blocking 3 (pr review pass 2) | Fixed: a repeated Idempotency-Key is decided again before its kept reply on every route that keeps replies |

**Tasks:** 114 ticked, 10 `[-]` (T066, T067, T068, T074, T075, T076, T093, T098, T121 moved to F-049; T106 scan carried to G7), 0 open.

**The five allowed test failures** (pr feedback 1 item D). Final full run (**Observed**, 2026-12-04): 4,399 tests, 4,362 passed, 5 failed, 28 skipped, 4 todo. The five failures are `records-seed-version`, `records-offline`, `local-start-simulation` (two cases) and `local-start-f008`. Each fails only because the GEN-009 seed review record (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-009.yaml`) does not exist yet. No other test failed in the final run. One earlier run had an extra failure, F-010's `use-shell-session`, which passed alone and in the final run (**Inferred**: timing; notes).

**Other checks** (**Observed**):

| Check | Result |
|---|---|
| Build, lint, type-check | ✔ |
| Residency, Graph scopes | ✔ |
| Traceability | ✘ only on SIM-MCK-17 (carrier F-049), BRU-003 (P-02) and FS-ACC-06 (F-019). FR-012, FR-013, FR-014, FR-026, FR-031 and FR-032 are partly covered (carrier F-049) |
| Scan | Not run (G7) |

**Requirement status changes:** FR-013 and FR-014 (the scope change) and the FR-031 restore are not built in F-006. Their routes refuse every caller safely until F-049. Everything else in section 4 below that was "Partial" for the log, the pack or the started backend is met in simulated mode (revise round 1).

Mode: simulated only. Sandbox items (section 6) are still not run.

## 0. Update after revise round 1 (pr feedback 1, 2026-12-04)

**Convergence findings now:**

| ID | Status now |
|---|---|
| C1 (P10) | T117 ticked. The gaps are listed, not hidden, in the notes ("P10 gaps for the code gate"); the tech lead accepts or rejects each at the code gate |
| C2 (search logging) | Closed: T118 built and ticked (`access-search-logging.test.ts`, failed first) |
| C3 (restore) | Open: CR-F006-01 is drafted and needs a decision. T066, T076, T085 and T088 wait on it (`it.todo`) |
| C4 (started backend) | Closed: T120 built and ticked |
| C5 (RS-14) | Open: CR-F006-02 is drafted; T121 waits on the decision |
| C6 (other features' contracts) | CR-F006-03 is accepted on two conditions. Condition 1 is met. Condition 2 **needs input** from the F-005/F-048 owner |
| C7 (scan) | No scan command exists; carried to G7 with the product CI (pr feedback 1 item 8). T123 ticked; scan `not run` |
| C8 (reviewer decisions) | T124 ticked; 22 decisions are listed in the G5 pack, section 5 |

**Tasks:** 111 of 124 ticked (T112 ticked in the continuation run, with each quickstart failure named). The 13 open tasks are T066, T067, T068, T074, T075, T076, T085, T088, T093, T098, T106, T111 and T121. Each waits on a named decision (G5 pack, section 3).

**The five allowed test failures** (pr feedback 1 item D). The full run (**Observed**, 2026-12-04, re-run in both continuation runs with the same result) has 4,389 tests: 4,369 passed, 5 failed, 11 skipped, 4 todo. The five failures are exactly the five the feedback allows:
1. `records-seed-version`
2. `records-offline`
3. `local-start-simulation` (case 1)
4. `local-start-simulation` (case 2)
5. `local-start-f008`

Each fails only because the GEN-009 seed review record (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-009.yaml`) does not exist yet. A person writes it. No other test fails.

**Other checks** (**Observed**):

| Check | Result |
|---|---|
| Build, lint, type-check | ✔ |
| Residency, Graph scopes | ✔ |
| Traceability | ✘ only on BRU-003 and FS-ACC-06, both carried by other features |
| Scan | Not run |

Mode: simulated only. Sandbox items (section 6) are still not run. `npm run check:access-platform -- --mode sandbox` now exists for the security lead.

The original convergence record follows.

---

The convergence run found 48 open tasks: the 40 of the approved list and 8 appended as Phase 10 (T117–T124). No G5 approval exists for F-006 and nothing is merged at G5. G6 cannot pass in this round. This pack gives the convergence result so the next build round and the decisions can start.

## 1. What you are approving

Nothing yet. This pack asks for three things:
1. Read the convergence result (section 3).
2. Make the decisions it lists (section 5).
3. Install the person's change in section 7.

The changes from this run:

| File | Change | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/tasks.md` | `## Phase 10: Convergence` appended, T117–T124. The first 132,606 bytes are unchanged (**Observed**: the prefix hash equals the pre-run hash `1a46b8232912`) | `26482da1e2bc` |
| `specs/006-access-model/uat.md` | New D09 draft, 12 scenarios | `91dc434eb78d` |
| `governance/packs/006-access-model/G6-pack.md` | This file, replacing build round 4's draft | — |

## 2. Summary in five lines

1. Story 1 (roles and action rights), Story 6 (one decision) and most of Story 2 (no leak by any route) are built and pass in simulated mode.
2. Story 3 (settings) is built except the restore. Story 4 (the log) writes entries but cannot yet be read. Story 5 (the 2.4.0 pack) waits on the base merge.
3. 76 of 116 approved tasks are ticked. The 40 open tasks wait on three things:
   - the coordinator's base merge (F-010, then F-007), then T035 and T046;
   - the AM-16 restore decision;
   - reviewer decisions.
4. The run found 8 gaps that no open task covers (section 3). One is a constitution P10 gap. Two are functional gaps: search hits are not logged, and a started backend answers 503 on every F-006 route.
5. All evidence is from simulated mode. Nothing has run in sandbox, so no access rule is proven yet (NFR-INT-11, P18).

## 3. Convergence result

**Checked**:
- 38 FRs, the SCs that need buildable work, and the acceptance scenarios of 6 user stories;
- the plan's decisions: contracts, the quickstart and the mock rule ids;
- constitution P1, P5, P6, P7, P10 and P18.

**Findings by gap type**: missing 1, partial 4, contradicts 2, unrequested 1.

**By severity**: CRITICAL 1, HIGH 3, MEDIUM 3, LOW 1.

| ID | Gap | Severity | Source | Evidence (**Observed** in this run unless marked) | Task |
|---|---|---|---|---|---|
| C1 | contradicts | CRITICAL | Constitution P10 | Some tests were written after their code or never seen failing:<br>- T066 repair parts and T081 were checked only by a mutation run;<br>- T067's "user totals null" case;<br>- T091 (failing without T095 is **Inferred**).<br>Source: implementation-notes rounds 4–6 | T117 |
| C2 | partial | HIGH | FR-016, FR-017, Story 4 sc. 1 | `search` in `services/bff/src/access/access-controlled-records.ts:360-376` drops unseen hits but writes no log entry for restricted, ring-fenced or opinion hits. T088's text does not name search | T118 |
| C3 | partial | HIGH | FR-031, FR-028 | Restore is refused 403, because F-005's change history holds no values. The T-FC-03 restore case fails | T119 (CR) |
| C4 | partial | HIGH | plan quickstart §4, FR-011 | `services/bff/src/start-backend.ts` holds no `access` wiring (grep finds none), so a started backend answers 503 on F-006 routes. `startBackgroundService` without a decision source refuses every job action | T120 |
| C5 | contradicts | MEDIUM | plan: mock rule ids | RS-14 means F-008's table privileges in `mocks/record-store/table-privileges.ts`, `description.ts` and `SPEC.md`. It means the bound action, with error codes `SRIH:RS-14:*`, in `contracts/record-store-access.openapi.yaml` | T121 (CR) |
| C6 | unrequested | MEDIUM | AGENTS.md change control | Approved contracts of other features were edited outside any task:<br>- F-005 `records-seed.schema.json` (not additive);<br>- F-048 `local-pack.schema.json` and `plants.schema.json`;<br>- the connector's default contract | T122 (CR) |
| C7 | missing | MEDIUM | T106, AGENTS.md checks | `package.json` has no security scan command. No scan has run in any round | T123 |
| C8 | partial | LOW | FR-017, T104, T111 | Five reviewer decisions are spread across the build notes | T124 |

**Already-open approved tasks (not re-appended)**, 40 in all:
- Blocked by the base merge, then T035 and T046: T035, T042, T045, T046, T049, T055, T056, T058, T059, T064, T067, T068, T069, T074–T078, T080–T085, T087–T089, T093, T098;
- also blocked, by the restore decision: T066 (restore) and T076;
- polish waiting on the above: T100, T102, T104, T106–T108, T111–T114.

## 4. Requirement status

| Area | Status | Evidence (simulated mode, early warning) |
|---|---|---|
| FR-003, roles and actions (Story 1) | Met in simulated mode | T-ACT-02, T-ROLE-03 and T-REF-01 pass. The mock's own decision (T-ACC-04) fails, blocked by T046 |
| FR-008 / FR-010, visibility and hidden fields (Story 2) | Partial | T-VIS, T-CAN (19 records-seed canaries), T-MASK and T-CNT pass. The full 52-canary set waits on T035 |
| FR-012 / FR-028 / FR-031, settings and repair (Story 3) | Partial | T-SET-* and T-FC-01/04 pass. The restore fails (C3). Scope change waits on T064/T068 |
| FR-013 / FR-014, scope change cascade | Missing (route and store) | Only the unit rule passes |
| FR-015 – FR-017, the log (Story 4) | Partial | Writing, holding and fail-closed pass (T-LOG-05/06/07/11/12/13). Reading, export and receipts are not built. Search is not logged (C2) |
| FR-019 – FR-023, pack (Story 5) | Partial | T024–T034 pass. T035 (2.4.0) is open, and T-GEN-04 fails |
| FR-011, one decision (Story 6) | Met in simulated mode, inside tests | T-BG-01, T-ONE and T-RFP-01 pass. A started backend is not wired (C4) |
| FR-035, door and adminRole | Met in simulated mode | T094/T096 pass. The RS-14 id clash is open (C5) |
| Extra, unrequested | C6 | — |

Traceability: `check_traceability.py --feature 006 --stage implement` → **FAILED** (**Observed**). Six requirements have no test:
- BRU-003 and FS-ACC-06: carried by other features (T111);
- FS-ACC-07: T064, T068;
- FS-ACC-08 and FS-RPT-05: T080;
- NFR-RF-05: T083.

## 5. Decisions needed, and who makes them

1. **Coordinator**: merge F-010, then F-007, into `sdd/F-006` (G4 note 5). This unblocks T035 and 30 other tasks.
2. **Product owner and architect**: decide the AM-16 restore option (CR-F006-01, T119).
3. **Architect**: decide which feature's RS-14 id moves (CR-F006-02, T121).
4. **Owners of F-005 and F-048**: accept or reject the edits to their contracts (CR-F006-03, T122).
5. **Tech lead**:
   - name the security scan command (T123);
   - accept or decide each P10 gap at the code gate (T117).
6. **Reviewer**: the five items of T124.

## 6. What a person must run in sandbox mode (from T107)

- The F-006 suites with `mode=sandbox` against the UST tenant's store (tech lead).
- `npm run check:access-platform -- --mode sandbox` (security lead). The script is T078 and is not built yet.
- The service identity as a Dataverse application user, create-only and count-only (security lead, T-LOG-11).
- Column security through the Web API (compliance owner, T-MASK-01).
- Record owner = owning team on the real store, FR-009 (security lead).
- Confirm the bound action shape, DEC-F006-04 (architect).
- The certification items of `connector-impact.md` §5 (tech lead).

None has been run. SC-019 stays "not run".

## 7. Person's change to install (G4 note item 4, unchanged)

`.dependency-cruiser.cjs` (human-owned): add the rule DEC-F006-18 from `specs/006-access-model/plan.md`. It refuses any import from `packages/access-model/**` to anything outside `packages/access-model/**`, `packages/canonical-model/**` and Node built-ins. Until then, `tests/security/access-model-layering.test.ts` (T004) covers it.

## 8. Checks run in this session (all **Observed**)

| Check | Result |
|---|---|
| `check_gate.py --feature 006 --gate G4` | Fails only on G3 STALE for six plan documents: `data-model.md`, `plan.md`, `threat-model.md` and three contracts. These are re-approved at the code gate (G4 note 3), so the run carried on |
| G5 merged | **No.** There is no G5 approval for 006. The run went ahead as a mid-build convergence pass, at the person's request and as in F-011 and F-043 |
| `npm test` | 3,442 tests: 3,411 passed, 22 failed, 9 skipped. These are the same 22 as build round 6, all known or blocked:<br>- T-ACC-04 ×10, T-GEN-04 ×2: T046/T035;<br>- GEN-005 review ×4;<br>- F-005 T-OFF-01;<br>- F-004 hub-group profile and the T042 counter: T045;<br>- T066 restore;<br>- T100 grant;<br>- T081 bound action |
| `npm run build` | Pass |
| `npm run lint` | Pass |
| `npm run type-check` | ✘: one known fail-first error (`canSeeRecord`, T027/T046) |
| `check_residency.py` | Pass (0 problems, 12 location warnings, none added) |
| `check_graph_scopes.py` | Pass |
| `check_traceability.py` | ✘ (six ids, section 4) |
| Security scan | Not run: no command (C7) |

Mode: simulated only.

## 9. Agent self-check

- Only a Convergence phase was appended to `tasks.md`; no existing task was changed or renumbered.
- `spec.md`, `plan.md` and all code are unchanged in this run.
- No human-owned file was edited.
- No commit was made: the coordinator commits.

## 10. Recommendation (the agent's, not a decision)

Do not pass G6 in this round. Do the base merge and make decisions 2–4. Then run `/speckit-implement` for the 48 open tasks, take G5, and run converge again.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | G3, stale (re-approved at the code gate) | `8a189013054f` |
| `specs/006-access-model/tasks.md` | before this run / after | `1a46b8232912` / `26482da1e2bc` |
| `specs/006-access-model/implementation-notes.md` | build round 6 | `c56b0d46b266` |
| `specs/006-access-model/quickstart.md` | G3 | `054b1e244002` |
| `specs/006-access-model/traceability.md` | round 6 report | `ff024a73d3c1` |
| `.specify/memory/constitution.md` | 1.2.0 | `37cd950b5362` |
| `governance/packs/006-access-model/G5-pack.md` | build round 6 | `95796c6a60c5` |
| `governance/approvals/006-access-model/G4.yaml` | build-round approval (working tree) | not hashed (human-owned) |
