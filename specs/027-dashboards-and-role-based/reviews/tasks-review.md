# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed `tasks.md` (71 tasks, T003 removed) and `analysis.md` against E05 and `prompts/author-self-check.md`. Earlier pass read first (5 blocking, 12 worth-fixing).

## Gate check (first item)
`check_gate.py --feature 027 --gate G3` now prints **G3: STALE** because `contracts/reports-bff.openapi.yaml` changed after approval. This is the `getDashboardsAccess` 503 line that tasks feedback 1, item 2, told the author to add, and `tasks.md` (preamble) and `analysis.md` list it as a plan-document update. It is not blocking, because a person directed the change. It does need a person's action: the approver should re-approve G3 (or raise a CR) with this gate. If that is skipped, an implement run will see G3 STALE for a file no task edits, which `AGENTS.md` does not let it carry on past. I did not run the G4 check (the gate under review).

## Earlier findings
| Earlier finding | Status |
|---|---|
| B1 T003 edits `spec.md` | **Fixed.** T003 removed; `spec.md` untouched in the working tree; SCH-07 is in `checklists/open-items.md` for the code gate |
| B2 `getDashboardsAccess` lacks 503 | **Fixed (Observed).** Line 54 lists 503; all ten operations list 401, 429, 503 |
| B3 sweeps not run over exports and board pack; `leftOut` check dropped | **Fixed.** T072 (after T050, T051) runs T-RF-01, T-RF-02, T-HID-01, T-CAN-01 over xlsx, docx, pptx and the pack, with a count-of-cases guard and a deliberately broken `export-content.ts`; T027 has the `leftOut` check against the key |
| B4 T045 pictures | **Fixed.** T045 sits in Phase 12 after T051, T057, T061 and lists all 22 pictures |
| B5 completion conditions out of order | **Fixed.** Key (T014, T015) before T013; T021 before T020; export and probe cases split to T070, T071; "passes once T0nn lands" wording; Phase 9 order stated |
| M1 to M8, L1 to L4 | **Fixed** as the analysis table says (T050 idempotency rule, T020 rule ids, T071 probe with positive control and 404 rule, T015 §4.6, T039 navigation check, T029 doors, T053 T-PV-05, StatusBar path, P10 gaps, T064 list, T044 not [P]) |
| L5, L6 (`plan.md` SCH range, `traceability.md`) | Open, with a person, noted in T069 and `review/impact.md`; documentation only |

I found no breakage from the fixes. The new tasks (T070 to T072) have placement and dependencies that agree with the Phase 9 order.

## Blocking
None.

## Worth fixing
- `tasks.md` T053, T056 (E05 checks 1 and 4): T028 says the V7 to V10 refusal, 401 and contract-validation checks for the personal-view routes are in T056. T053 does not contain them: it tests V2 and V8 only, and has no reply-against-contract check for the five routes. V7, V9, V10 and a missing token on those routes are covered only by the unit grant test in T052(b). Add to T053: V7, V9, V10 get 403 and no token gets 401 on the five routes; every reply validates against `reports-bff.openapi.yaml`.
- `analysis.md` Sources used: `tasks.md` hash `51ee6336b01b` matches the file now (**Observed**), but the line says it will change with later edits; the G4 pack must carry the final hash.
- T050 PROPOSAL (repeat of a successful export returns status and request id with no file) is a decision for the approver, not a gap; see the table.
- `analysis.md` L7 (no reporting terms in the glossary) stays with the glossary owner.

## Checked and found sound
- Every FR, NFR and SC maps to a task; `check_traceability` passed per `analysis.md`; the coverage table agrees with the task lines.
- Tests come first in every phase; each test task is seen failing and recorded; P10 gaps (T001, T062) are recorded as gaps.
- Access rules have grant and refusal cases (V1 to V6 granted; V7 to V10, restricted rows, hidden records, live-removed records refused); answer-key values with a zero-case guard; synthetic data only.
- The connector has contract tests, all five fault types (T058, T059), a data-class filter test (T005) and a request-id test (T022, T031); a person's sandbox runs (T-SBX-00, T-SBX-01, T-OBO-01) are named in T068.
- No task writes a human-owned file; CRs that edit other features' plan documents are listed for re-approval.
- Commands follow the worktree rules.

| Assumed default for the approver | Where |
|---|---|
| Commitments shown as counts by state only; no board (OI-F027-07) | Preamble |
| Spectral recorded "not run" unless installed | T001 |
| Second `T-FLT-07` renumbered `T-FLT-09`; new `T-PV-05` | Preamble, T053, T069 |
| Repeat of a successful export returns status and request id, no file | T050 |
| Plan governs SCH-07 until the spec is edited at the code gate | Preamble, open items |
