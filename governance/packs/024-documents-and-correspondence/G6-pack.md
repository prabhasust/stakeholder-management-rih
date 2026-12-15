# G6 pack — F-024 documents and correspondence — prepared by agent for human review

**Needs input.** Convergence (second run) found the feature still far from converged and blocked on a human step. The agent recommends against approving G6.

## 1. What you are approving
- `specs/024-documents-and-correspondence/tasks.md` — **not changed by this run**. Phase 12 (T107, T108) from the earlier run is still open and was not duplicated.
- `specs/024-documents-and-correspondence/uat.md` — new draft (D09), all scenarios `not run`.
- Hashes: not computed.

## 2. Summary in five lines
1. 27 of 108 tasks are ticked (**Observed** from tasks.md): T001, T003 to T019, T021 to T026, T034, T036, T037 — contracts, store model, mocks, connectors, answer key and items, upload checks, settings read, problems map, messages. T020 and T002 are not ticked.
2. Not built (**Observed**: `services/bff/src/documents/` holds only `documents-gateway.ts` and `removal-rights.ts`; `apps/web/src/features/documents/` holds only the generated `document-types.ts`; no `document-answer-key.json`): the synthetic pack (T015 to T020), the 15 doors, all screens, linking, settings, hand-over, removal and history.
3. All remaining gaps are already tasks (T002, T020, T027 to T033, T035, T038 to T108). No new task was appended.
   **Blocker (Observed, implementation-notes.md stop note):** `startSystem()` needs the human-owned records `directory-review-GEN-023.yaml` and `change-records-review-GEN-009-R13.yaml` for the 2.17.0 pack bump. Until a person writes them, the started-system, door and browser tasks cannot go green.
4. Two gaps had no task and are appended: T107 (unused `SettingSlot` in the contract, unrequested, LOW) and T108 (two changed `test-results/*.json` files, unrequested, LOW).
5. No constitution MUST violation was seen in the code reviewed. No `contradicts` finding.

## 3. Trace coverage (Observed from tasks.md and the file tree; **Inferred** for FR status)
| Class | Status |
|---|---|
| FR-002, FR-003, FR-007, FR-009, FR-020, FR-021 (model, store, access parts) | partial: mock, connector and access check done, no door or screen |
| FR-001, FR-004 to FR-006, FR-008, FR-010 to FR-019, FR-023, FR-024, FR-026 to FR-030 | missing (tasks T015 to T106) |
| FR-025, SC-011 | partial: contract tests pass (T001); door inventory not run |
| NFR-001 to NFR-003 | not run: T002 full suite did not finish (harness 10-minute limit) |
| Findings by type | missing: most of scope (already tasked); partial: as above; contradicts: 0; unrequested: 2 (T107, T108) |
| Findings by severity | HIGH: US1 to US7 work (P1 stories US1, US2, US3, US7 missing; already tasked); LOW: 2 |

## 4. Review results
No E-review run. Mode of all evidence: **simulated** (mocks, local tests). Access rules, AI behaviour, report security and Microsoft limits have no real-service evidence (NFR-INT-11). A person must run in sandbox: T099 (record-store and document-store contract tests, edit-address links on SharePoint and labels) once built.

## 5. Assumptions and open questions
- ASSUMPTION (implementation-notes.md): the soft-delete versus archive split lives in F-024's `mayRemoveDocument`, not F-006. Owner: code reviewer at G5.
- Open: T002 needs a person to run `npm ci` and `npm test` outside the harness limit and record it. Next free pack minor version: `2.17.0`.
- Two intermittent test timing failures (`timeline-block`, `sim_mck_05` duplicate) are noted in implementation-notes.md. Not F-024 defects as far as observed.
- Two P10 gaps are on record: tests that passed before code (T005: 2, T006: 13).

## 6. Changes since last approval
`check_gate.py --gate G4` reported G3 STALE for `contracts/document-answer-key.schema.json` and `contracts/document-bff.openapi.yaml`. Both are files T001 told the implementer to fix, so this is the expected carve-out. A person re-approves them at the code gate. G4 was not reported stale. G5 PRs: none merged (nothing committed as a PR), so the governance step "confirm all G5 PRs are merged" is **not met**.

## 7. Agent self-check
Appended only to `tasks.md`; no `spec.md`, `plan.md` or code changed. Wrote `uat.md` and this pack as the governance step requires. The prerequisites script was not executable (permission denied), so paths were read directly. No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's, not a decision)
Reject G6 for now. Run `/speckit-implement` on T002, T015 onward and T107 to T108, then converge again.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `specs/024-documents-and-correspondence/tasks.md` | on this branch | not computed |
| `specs/024-documents-and-correspondence/implementation-notes.md` | on this branch | not computed |
| `specs/024-documents-and-correspondence/spec.md` | G2-approved | not computed |
