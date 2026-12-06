# Independent review: tasks gate

Pass: 2

Blocking findings: 0

Reviewed: `specs/017-outlook-mail-and-calendar/tasks.md` (`7273f9179dd8`, 40 tasks; pass 1 read `b3693392fe67`) and `analysis.md` (`a73773ea3bf1`), against `spec.md` (`75e5dc642c22`, unchanged), `plan.md` (`40a907c2a8da`, unchanged), `test-strategy.md` (`50c90c8fe5e4`, unchanged), `data-model.md`, `mock-specifications/calendar-mock.md`, and `review/tasks-feedback-1.md` (the decisions this round applies). Review prompt: `governance/prompts/reviews/E05-test-adequacy-review.prompt.md`, plus the "Tasks and analyze" items in `prompts/author-self-check.md`. I read the full `git diff` of `tasks.md` since pass 1.

Gates before this one (**Observed** in this session): `check_gate.py --feature 017 --gate G3` → `GATE CHECK PASSED` (chain G0–G3, WVR-001 in force). `check_traceability.py --feature 017 --stage tasks` → `TRACEABILITY PASSED` (no unknown IDs). The task count is 40 (**Observed**). I relied on these records.

## Earlier findings (pass 1)

| # | Finding | State |
|---|---|---|
| B1 | T002 edits `spec.md` and makes G2 STALE; L20 misstates AGENTS.md | **Fixed.** No task writes `S/spec.md` (**Observed**: grep finds `spec.md` only in T002's "no change" text, the pending-change note, and Sources). T002 records the Story 1 s8 wording in `implementation-notes.md` for G5, and its test now asserts the `spec.md` hash is still `75e5dc642c22` and G2 passes. L20 now says only G3 goes STALE, only for plan documents, and that any other STALE result is a stop. This matches AGENTS.md. Feedback item 1 decided this route, not my option (a). |
| W1 | T022/T025 marked `[P]` while sharing a file and the harness | **Fixed.** Both lose `[P]`. The dependency line and "Parallel opportunities" put T025 after T022, and the parallel example is corrected. |
| W2 | `health()` missing from the read-path builds | **Fixed.** T023 and T026 add an `unavailable` stub, and A-T3 says T-HLT-01 fails against it first. A-T4 adds the same kind of stub for the six calendar change and subscription operations. Each stub refuses and never reports success, so T028 still fails first. |
| W3 | T001 open-ended "fix the contract" | **Fixed.** Only parse-blocking syntax or schema fixes are allowed, each listed. Any change to an operation, field or response is a stop with a G01 note. The rule is also stated at L22. |
| W4 | FR-019 / US7-s5 Partial not recorded | **Fixed.** T038 cites FR-019 and US7-s5 and lists it as Partial under "Carried elsewhere" (F-018). The Coverage row says the same. |
| W5 | US7 scenario IDs missing from tasks | **Fixed.** s1, s2, s3 and s9 are on T007; s8 on T001 and T006; s4 and s5 on T038. |
| W6 | T010 and T020 hard-code 10/10 | **Fixed in part.** T020 now checks the summary against the seeds. For T010 see "Worth fixing" below. |
| W7 | T012 claim "grant and refusal for each OM rule" not true (OM-07, OM-04) | **Fixed.** T012 excepts OM-07 and points to T014, which now names an OM-07 grant (an item at the cap is delivered) and an OM-07 refusal (one class above it, or an unknown meeting → `target-refused`, absent from every store). OM-04 now has a refusal case (see "Checked and found sound"). |
| W8 | `test-strategy.md` Sources row cites the old `spec.md` hash | **Fixed.** T003 now refreshes the row to `75e5dc642c22` and asserts it. |
| W9 | Analysis R1, pack-version merge order | **Fixed.** DEC-F017-14 "next minor at merge" is decided. T016 re-runs T004's base reads first and records them, and T011 reads the refreshed values. |
| W10 | Analysis I2 and I3 need a person's acceptance | **Fixed.** Decided in feedback item 11, stated in `tasks.md` "Choices", and flagged in the G4 pack §0 for the approval record. |

## Blocking

None.

## Worth fixing

- `tasks.md` T010 "Opt-in" (L167) against T004 (L98): T010 reads the expected opted-in and not-opted-in counts "from T004's recorded value". But T004 records only the total engager count (20), not the split. T010 runs in Phase 3, before T021 writes the answer-key summary, so in practice it has no recorded split to read. The implementer will either fall back to a literal, which is what feedback item 7 forbids, or invent the derivation. **Fix:** have T004 also record the expected split from DEC-F017-13 and A-07 (half true, half false; the A-07 rule for an odd count). Or state in T010 that the split is computed from T004's recorded engager count by the A-07 rule.

## Decisions taken this round (for the approver)

These are decided in `review/tasks-feedback-1.md` (coordinator under DLG-001, on the product owner's batch instruction). They settle the items for this build, and I checked the tasks against them:

| Item | Decision | Effect to be aware of |
|---|---|---|
| Spec Story 1 s8 (analysis G1, I1) | The spec is not edited during implement. The wording goes to G5 as a pending change. | Until G5, T022 tests the port contract's behaviour: a listed size within the ceiling is fetched, then refused on its decoded size. The approved spec text still says that content is never fetched. Re-approving `spec.md` at G5 closes the gap (T038 and T040 list it). |
| I2 / I3 | `CalendarPort` has 10 operations, and `removeSubscription`/`answerAddressCheck` carry no opt-in state | Write this into the G4 approval record, as the G4 pack §0 asks. |
| DEC-F017-14 | Pack version is the next minor at merge | T016 re-reads the base first. |

## Assumed defaults for the approver

| Item | Default taken | Where | Contradicts a source? |
|---|---|---|---|
| A-T1 | T-CHG-01's deleted event is made through the mock's in-process store | L16, T018, T028 | No |
| A-T2 | T-CHG-03 (410) uses a stubbed reply | L17, T028 | No |
| A-T3 | Resilience parts come from T032/T036; `health()` is an `unavailable` stub until then | L21 | No |
| A-T4 (new) | T026 stubs the six calendar change and subscription operations, each refusing `unavailable` and sending nothing | L22, T026 | No. It is fail-closed, and T028 still fails first. |
| P-T1 / DEC-F017-23 | Per-lookup limit 1,000 ms, labelled Proposal; the architect confirms it before G5 | L20, T003, T007, T038 | No |

## Checked and found sound

- **What the fixes changed:** no fix weakens a test. The T012 and T014 changes add cases. T001's narrowing reduces what the implementer may change on its own. The T010/T020 change replaces literals with derived checks. A-T4's stubs fail closed. The Coverage table was rewritten into "test / build / other" columns. I checked every row against the task lines: each build task comes after its test task, and the only rows with no build task (FR-014, FR-016, NFR-003) are docs, sandbox or suite properties, as stated.
- **OM-04 refusal (T012):** `data-model.md` L129 and `calendar-mock.md` L24 define OM-04 as a pass-through. The new refusal case is that a non-owner asking for a private, confidential or personal event gets the same 404 as a missing id. This is OM-01 applied to marked events, consistent with both sources, and it adds coverage without contradicting them.
- **Stale-approval rule:** after the fix, the only STALE result the implementer can trigger is G3, for plan documents named in the G3 approval (`plan.md`, `outlook-ports.md`, `data-model.md`, `threat-model.md`). AGENTS.md covers this case. `test-strategy.md` is bound by no record.
- **Human-owned files:** no task writes under `governance/`, `.github/`, `prompts/` or `policy/`. This round's uncommitted changes are limited to `specs/017-…/` and `governance/packs/017-…/` (**Observed**, `git status`).
- **Analysis consistency:** `analysis.md`, `analysis-report.md` and `G4-pack.md` all cite `tasks.md` `7273f9179dd8`, which matches the file (**Observed**). They agree on what is still open: HIGH 0; MEDIUM I1, C1 and C2, each carried to G5 and listed in T038; LOW I4, I6, A1, D1 and T1.
- **Pass-1 soundness items** (test-first order, access-rule coverage, connector framework, unhappy paths, synthetic data, sandbox hand-off): the text behind them has not changed apart from the fixes above. They still hold.
