# G4 pack — 007-document-store-connector — prepared by agent for human review

**Ready for review.** Tasks feedback 1 and 2 (product owner, also security lead and architect, under WVR-001; feedback 2 repeats feedback 1 word for word) are applied. The analyze checks were run again and report **Critical Issues Count: 0** (`specs/007-document-store-connector/analysis.md`, summary in `analysis-report.md`).

## 0. Analysis result (run 2)

Critical Issues Count: 0

| ID | Severity | What a person decides or does |
|---|---|---|
| N1 | MEDIUM | Confirm the DS-10 remove check: the folder permissions are read as the user and matched against the token's `groups` claim, and real SharePoint must report a user's remove right that way. This is a [Confirm] fact under DEC-F007-11. Or name a different read. It does not block simulated-mode implementation. |
| N2 | MEDIUM | **Reviewer note** on item 9: F-006's approved plan (DEC-F006-21, `srih_incompletemove`) is not in this checkout. **Observed**: `sdd/F-006` holds no F-006 commit, and `git grep` finds neither name. So the field names could not be copied. T002 reads them from the base branch and T009 renames to match, listing each rename. Say whether F-006's plan will be on the base branch before implement. |
| N3 | LOW | **Reviewer note** on item 2: F-008's `AuditLogRecord` has no request-id field (`auditData` refuses undeclared properties, **Observed**). The request id therefore travels in the event `id` (`DOC-{client-request-id}-{nn}`), and F-008's contract is unchanged. Moves and label changes map to `FileModified`. The alternative, `auditData.CorrelationId`, would change F-008's contract and is a replanning item for F-008. |
| N4 | LOW | New tasks T093 to T095 are placed in their phases, out of number order, so existing references do not change. |

Every run 1 finding (C1, H1–H3, M1–M4, L1–L7) is closed or accepted. `analysis.md` lists each one and where it is applied.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/007-document-store-connector/tasks.md` | `50a70c384e3ff7eacf4d350f6eb0f69927a3ae8d4bad81836dddb9064650812c` (first 12: `50a70c384e3f`) |

**Re-approved at this gate, because tasks feedback 1 and 2 changed them** (feedback preamble; each change is listed in `checklists/spec-changes.md` rows 12 onward and in `review/impact.md`). `check_gate.py --feature 007 --gate G3` **Observed** reports exactly these files as STALE, and nothing else:

| File | SHA-256 (12) | What changed |
|---|---|---|
| `spec.md` | `faeba7bbea25` | C1 (removal as the user; service for set-up only; remove check), FR-011 (H1), FR-034 audit mechanism, Story 4 s20 (no change notifications) |
| `plan.md` | `6f7c9c20abd2` | P5 (Spectral by G5), P6 (C1), DEC-F007-05 (F-006 names), new DEC-F007-18 (audit events), T001 renamed to T002 where meant |
| `data-model.md` | `0086f10db2c7` | DS-06 rewritten, new DS-10, the move states, the `IncompleteMove` note |
| `research.md` | `134d95ffce8b` | R-02, R-03, R-12, R-13 |
| `quickstart.md` | `bbb82ea4ce57` | The sandbox line: only set-up waits for `Sites.Selected` |
| `threat-model.md` | `df4efe3cd757` | E8, S-01, T-03, new T-04, new E-04, R-01 |
| `contracts/document-store-graph.openapi.yaml` | `a56b0809b480` | `deleteItem` security is `userDelegated`; text on the service scheme and `listPermissions` |
| `contracts/document-store-port.md` | `acd5392bc786` | Remove check (DS-10), user `deleteItem`, delete guard as the second guard |

**Confirmed by hash (item 4)**: the plan-stage files tasks build from, which are not in the G3 hash list.

| File | SHA-256 (12) | Changed by this feedback? |
|---|---|---|
| `test-strategy.md` | `be52ed41c00b` | Yes: T-ID-03, T-MOV-03, T-MOV-07, T-MCK-07, T-MCK-08, T-SEED-06, T-AUDIT-01; new T-MOV-13, T-ID-04, T-MCK-09 |
| `connector-specification.md` | `ef1859e3d4dd` | Yes: acts-as, permissions, §10 audit |
| `mock-specification.md` | `560f503f8ede` | Yes: tokens, DS-06/DS-10, `readOnlyPersonas`, the "Audit events" section |
| `ring-fencing-residency.md` | `8e31d914af3c` | Yes: the store / move row |
| `nfr-verification-plan.md` | `8a64b3c1e4d7` | No |
| `privacy-assessment.md` | `57d6a3627f9b` | No |
| `architecture/ADR-001-documents-mock-copies-graph-drive-api.md` | `0d019aa46f24` | No |
| `architecture/ADR-002-document-pointer-gains-drive-id.md` | `466d13abd817` | No |
| `architecture/ADR-003-service-role-for-folder-setup-and-cross-scope-removal.md` | `790889980d73` | Yes: the service is for folder set-up only, and the removal is made by the user. The file name is kept so links hold. |
| `architecture/ADR-004-cross-scope-move-through-staging-subfolder.md` | `3ffaf30c20c1` | Yes: the step list |

Also changed: `docs/architecture/architecture.md` (`e310f09cfb4f`; F-007 section, Sequences 3 and 4, data flow 5), `clarifications-pending.md` (`88f474d685ef`), `checklists/spec-changes.md` (`227c5442103f`), `analysis.md` (`a2f441568509`), `review/impact.md` (`a393e1439f6c`).

## 2. Summary

- **95 tasks, 10 phases.** The setup tasks are T001 to T003 and the foundations are T004 to T013. The story phases run in build order:
  - US4 mock and seed: T014 to T033, plus T093 and T094
  - US5 answer key: T034 to T036
  - US1 store, read and access (the MVP): T037 to T051
  - US2 moves: T052 to T060, plus T095
  - US3 folder set-up: T061 to T064
  - US6 fault modes: T065 to T067
  - US7 modes, data classes, request id and limits: T068 to T076

  Polish and closing tasks are T077 to T092.
- **How each feedback item is applied:**
  1. **C1**: the removal is made as the signed-in user. The service is used for folder set-up only.
     - The DS-10 remove check runs before any copy. A user who may not remove from the old folder gets `forbidden` `remove_not_permitted` and no copy is made.
     - The prefix delete guard stays as the second guard.
     - Changed tasks: T047, T052, T053, T057, T058, T062, T064 and T078.
     - New failing tests in T095: T-MOV-13 (refused before any copy) and T-ID-04 (the service is never used for a removal).
  2. **Audit**: T093 is the failing test and T094 builds the recorder in F-008's SYS-010 per-run store. Both come before T071. T071 reads the event through CON-12. T075 no longer says "fix the gateway wiring".
  3. **Spectral**: the deadline is G5 (plan P5, T088, this pack).
  4. **Hashes**: section 1 above.
  5. **SC-013**: the F-018/F-024 clause is a hand-off check in T089.
  6. **Story 4 s20**: the mock sends no change notifications (DEC-F007-09).
  7. **T006**: the TLS 1.1 case goes green only once T045 exists. The Phase 2 checkpoint says so.
  8. **First-failing-run rows**: T003 pre-fills rows for T009, T046, T047 and T048, each pointing to the test tasks that cover them.
  9. **F-006 field names**: these follow DEC-F006-21 (T002, T009, T060). See N2.
- **The coordinator's note** is applied too:
  - T002 records F-008's real audit mock shape. **Observed**: `AuditLogRecord` in `audit-labels-mock.openapi.yaml` `6be0cbb9cad4`, and the per-run rows in `mocks/sys-010-audit-labels/state.ts` `0d969445b30d`.
  - T002 also records the merge itself. **Observed**: `952834f3e680` is an ancestor of HEAD, the pack is `2.3.0`, F-005's contract is `1.1.0`, and there are 24 seed files.
  - T019 counts the seed files at run time.

## 3. Things a person should know

1. **No waiver and no baseline change request.** C1 was decided by the order of authority, in favour of the baseline. The permission asks change shape:
   - DEC-F007-03 (delegated, OI-01) now also covers the user's removal.
   - DEC-F007-04 (`Sites.Selected`, OI-02) covers folder set-up only.

   Both are still the security lead's.
2. **A new answer for users.** A requester who may open both folders but may not remove from the old one gets "not permitted" before anything is copied. F-006's cascade (OI-06) must expect this answer; the case is recorded in `review/impact.md`.
3. **F-008's mock is extended, not forked** (T094). The changes are an additive `appendAuditEvent`, a per-run lookup, and the label-assign route calling the same recorder. F-008's contract file is not changed, and F-008's mock tests must still pass.
4. **T001** is still the G3 carry-in (the spec hash in `plan.md`, and the parse result in the G3 pack). Its expected STALE list now includes the plan documents re-approved here.
5. **Not covered here, carried by others** (T089):
   - F-036: headroom against a real limit.
   - F-006: the held `IncompleteMove` in `srih_incompletemove`.
   - F-018 and F-024: IT-122 end to end, the routes, saving the Document record, and the SC-013 check.
   - F-012: hold-aside.
   - F-048: the Local-size pack.
6. `tasks.md` has no `[NEEDS CLARIFICATION]` marker.

## 4. Checks run in this step

| Check | Result |
|---|---|
| `check_gate.py --feature 007 --gate G3` | **Observed** FAILED, STALE only: G2 for `spec.md`, and G3 for the seven plan documents in section 1. All are re-approved at this gate by the feedback. |
| `check_traceability.py --feature 007 --stage tasks` | **Observed** PASSED (no requirement without a task, no task without an ID, no ID outside the spec) |
| `git merge-base --is-ancestor 952834f3e680 HEAD` | **Observed** exit 0 (F-008 merged) |
| Author self-check, "Tasks and analyze" | Applied; see section 5 |
| Spectral contract lint | **not run** (not installed); deadline G5 by decision |
| Build, test, lint, type check, scan, residency, graph scopes | **not run** (no code at this stage) |

## 5. Self-check ("Tasks and analyze")

- **Tests first.** Every requirement has a failing-test task placed before the task that builds it. T093 comes before T094, and T095 sits among the Phase 6 tests, before T057 and T058. The build tasks with no test of their own (T009, T046, T047, T048) have first-failing-run rows that point to their covering tests.
- **Tests assert behaviour.** T093, T095, T071 and T078 state the refusals, log entries and events a caller observes.
- **No human-owned file is written.** T001's edit of the G3 pack is stated and asked for by the G3 note. T094 changes F-008's mock code, which is not on the human-owned list, and leaves F-008's contract unchanged.
- **Each task names** its IDs, its files and its test.
- **Commands** use feature number `007`. The parallel sections list T093 (Phase 3) and T095 (Phase 6).
- **The analysis report** has one current critical count, 0, given once in each report.

## 6. Open questions for a person

- N1 (the remove-check mechanism) and N2 (where F-006's plan comes from). See section 0.
- Re-approve the spec and plan documents listed in section 1.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/review/tasks-feedback-1.md` | Tasks feedback 1 | `db7a4afe4fed` |
| `specs/007-document-store-connector/review/tasks-feedback-2.md` | Tasks feedback 2 | `66d37c28f95a` |
| `specs/007-document-store-connector/spec.md` | After tasks feedback 2 | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | After tasks feedback 2 | `6f7c9c20abd2` |
| `specs/008-audit-labels-security-monitoring/contracts/audit-labels-mock.openapi.yaml` | F-008, merged | `6be0cbb9cad4` |
| `mocks/sys-010-audit-labels/state.ts` | F-008, merged | `0d969445b30d` |
| `governance/approvals/007-document-store-connector/G3.yaml` | 2026-12-03 | not hashed |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
