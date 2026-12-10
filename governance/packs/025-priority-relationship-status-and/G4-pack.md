Blocked

# G4 pack — 025-priority-relationship-status-and — prepared by agent for human review

Addressed to the tech lead (G4 approver; held by the product owner under WVR-001). Prepared 2026-12-09 by the tasks agent (role B06). Updated the same day by the analyze agent (role B07). The approver is a named person, not the author of the tasks.

The pack is **Blocked** because `/speckit-analyze` found **3 CRITICAL** issues (Critical Issues Count: 3). `tasks.md` leaves out required "carry into tasks" items from the G3 approval (§4). OI-F025-04 (CR-F025-06) also still needs a written decision (§5).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/025-priority-relationship-status-and/tasks.md` | `b80584d6fa36d43df27266451f9eee4f4f291b724d0c7e015cf8b79b237d6806` |

Plan-stage inputs the tasks build from (hashes **Observed** with `sha256sum` in this step; each equals `G3.yaml` where listed there): `spec.md` `917e7f28ce77`, `plan.md` `e983596a04c1`, `data-model.md` `80ba2beb35b1`, `research.md` `35326336b120`, `quickstart.md` `9f7a6b5a9e44`, `threat-model.md` `b101ff75bd3c`, `contracts/relationship-bff.openapi.yaml` `d431679f0e6a`, `relationship-screens-ui.md` `fa03a43744bc`, `relationship-settings.schema.json` `44069e61ea6e`, `relationship-answer-key.schema.json` `ffed85e3fda9`, `test-strategy.md` `3d79d5e288ab`, `nfr-verification-plan.md` `529e84a37039`.

## 2. Summary in five lines

1. 97 tasks in 11 phases: setup (T001–T004), foundational access, store and shared modules (T005–T019), pack for Story 7 (T020–T026), cross-door tests and plumbing (T027–T038), then Stories 1, 2, 6, 3, 4, 5 (T039–T083), and closing (T084–T097). F-023, a feature of similar size, had 88.
2. Every requirement has a "Failing test" task before the task that builds it; each says what a caller observes. T001 is the contract check (P5). T020 measures SYN 9.4's count of 4 before any generator change.
3. No task writes a human-owned file, `spec.md`, or anything under `governance/`, `.github/` or `prompts/`. No CI workflow is needed. The sandbox run (T089) is handed to a person.
4. The seven change requests are tasks: CR-F025-01 (T008), -02 (T009), -03 (T052, T055), -04 (T082), -05 (T038), -06 (T004, T053), -07 (T011).
5. MVP is Phases 1 to 8 (Stories 7, 1, 2, 6, 3, all P1); the heat map (P2) and needs attention (P2) follow.

## 3. Trace coverage

- Observed: `check_traceability.py --feature 025 --stage tasks` gave **TRACEABILITY PASSED**: requirements without tasks: none; tasks without trace IDs: none; IDs in tasks not in spec: none.
- FR-001 to FR-028, NFR-001 to NFR-003 and SC-001 to SC-010 each map to test and build tasks (`tasks.md` "Coverage").
- Carried, not built here: NFR-PERF-01 (F-036), NFR-PRV-01 (F-036), NFR-PRV-05 (P-02 open), FS-R2-09 and FS-R2-11 (Release 2), FS-RPT-01 (F-027). T093 names each carrier.

## 4. Review results

`/speckit-analyze` ran on 2026-12-09 (**Observed**). The full report is in `analysis-report.md` in this folder, and the same text is in `specs/025-priority-relationship-status-and/analysis.md`.

Result: 18 findings (3 critical, 3 high, 8 medium, 4 low). Coverage is 100%: 41 requirement keys, 97 tasks. No constitution breach.

**Critical Issues Count: 3.** Each critical finding breaks a required G3 condition ("Carry into tasks … all required", `G3.yaml`):

| ID | Severity | Summary |
|---|---|---|
| C1 | CRITICAL | No test for 401 (no token, bad token, role claimed in a header or body), 413 on `recordAssessment`, or the backend's own 429 (G3 item 1; T-14) |
| C2 | CRITICAL | `AttentionReason` is still not a `oneOf` (contract lines 759-766, **Observed**), and there is no contract test for it (G3 item 2) |
| C3 | CRITICAL | Same `Idempotency-Key` with a different body: no stated behaviour and no TS-10 test (G3 item 7) |
| C4 | HIGH | No door → logged-fields table for the derived views, so TS-06 cannot assert it (G3 item 3) |
| C5 | HIGH | Home is not in TS-33 or the store-call budgets, and its access-log behaviour is not stated (G3 item 4) |
| I1 | HIGH | The decisions table and T004 gate T075 (backend) on OI-F025-04 where T076 (heat-map web) is meant |

The medium and low findings are in the report.

## 5. Assumptions and open questions

| ID | Item | Owner | Needed by |
|---|---|---|---|
| OI-F025-04 | Accept CR-F025-06's scatter and count-grid patterns into `design/design-system.md`. T004 applies them; T069, T070, T076 wait for it. **Written G4 decision needed: accepted, or amended.** | product owner | before G4 |
| DEC-F025-10 | SYN 9.4's exact 4. T020 measures first and stops if earlier items already make others stale. Recommended (a). | product owner (synthetic-data owner) | when T020 first runs |
| OI-F025-01 | D12 (Q2, Q3) still open; restrictive interims stand. No task shows a score. | compliance owner | before G7 |
| OI-F025-02, -03 | Sandbox store roles; D14 confirmation (T089 hands them to a person). | architect, security lead, compliance owner | first sandbox run; before G7 |
| ASSUMPTION | Home shell paths for CR-F025-04 (`HomeRowCards.tsx`, `HomeBoard.tsx` under `apps/web/src/features/shell/`) come from the plan and were not re-checked here; T082 tells the implementer to use the real paths and note them. | tech lead | T082 |
| ASSUMPTION | T001 may find a defect in a G3-approved contract; the fix makes that G3 file STALE, which `AGENTS.md` allows. | approver | G5 |

## 6. Changes since last approval

None. G3 is valid (**Observed**: `check_gate.py --gate G3` passed). No plan document was changed in this stage.

## 7. Agent self-check

- Rules followed: A1, A4, A6; `prompts/author-self-check.md` Tasks and analyze list: tests first; tests assert behaviour; no human-owned file; each task names IDs, files and a test; commands and task numbers in the parallel section checked against the list; the analysis-count item is for the analyze stage.
- Checks: gate G3 ✔, traceability ✔ (Observed). Build, test, lint, type check and scan: not run (no code in this stage).
- `setup-tasks.sh` was not executable here (permission denied); FEATURE_DIR was taken from `.specify/feature.json`.
- Stop events: none. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Do **not** approve G4 as the tasks stand. First:
1. Amend `tasks.md` to carry G3 items 1, 2, 3, 4 and 7: C1 to C5.
2. Fix I1 (T075 → T076) and I2 (T019 → T020).
3. Record a decision on OI-F025-04, saying whether G3's acceptance of CR-F025-06 closes it (I4).
4. Re-run `/speckit-analyze`, expecting Critical Issues Count: 0. The 97-task count is above F-023's 88 because of the 13 doors, seven change requests and the 594-assessment pack.

Waiting for human decision on G4.
