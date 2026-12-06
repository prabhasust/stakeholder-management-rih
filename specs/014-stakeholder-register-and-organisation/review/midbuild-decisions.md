# Mid-build decisions (coordinator agent under DLG-001, 6 December 2026)

These were written after the coordinator's independent mid-build review at 20 of 40 tasks. They are written decisions for the implementer (G10). Apply them in the remaining tasks, and record each one in implementation-notes.md.

**Go-ahead:** continue with T021 to T040. Observed by the coordinator: `data/synthetic/seeds/sys-001.json` sha256 begins `d548438a6e28`, so it still equals the reviewed GEN-012.

## Must fix before the code gate
1. **B1, F-005 mock search columns (`mocks/record-store/search.ts:19-20`).** CR-F014-05 covers only the record-door fields, so widening the mock's contact search set is outside any CR. Mock-only behaviour must not carry FR-001 or the FR-008 duplicate check.
   - Decided: raise **CR-F014-08** on F-005. It covers the mock search set, the same columns in the real record-store connector's search set (so mock and real match), F-005's contract text, and a cost note.
   - The coordinator accepts it for the F-005 owner under DLG-001, for re-approval by a person at G5.
   - Add a parity test showing that the real connector's search set equals the mock's.
2. **B2, hand-written phone numbers (`tests/system/register-form-save.test.ts:73,75`).** "02 6000 0001/0002" look like real numbers.
   - Decided: remove `workPhone` from those cases and use another editable field for the version-conflict test.
   - No phone value appears anywhere until a fictional range is recorded (D-001).
   - Search the branch for any other hand-written phone-like value and remove it.
3. **B3, test-first evidence (implementation-notes.md:90-94).** Re-record the real first-failing runs for T015 to T020 from the snapshot commits, with true times. Where the order cannot be shown, say so plainly; do not invent it.
   - For TS-30 (`register-messages.test.ts`), show a failing run against a deliberately wrong message, then the passing run.
   - From T021 on, write the failing run before the code, every time.
4. **B4, F-006 shared modules (`services/bff/src/api/problem.ts`, `access-settings-routes.ts`).** Decided: raise **CR-F014-09** on F-006 for these signature changes. The coordinator accepts it for the F-006 owner under DLG-001, for re-approval at G5.

## Worth fixing, do in the remaining tasks
- W1: make the phone-search loop `it.todo` with a D-001 reference, or assert that the set is not empty.
- W2: count the hidden-404 and hidden-filter checks and `expect(n).toBeGreaterThan(0)`.
- W3: extend the canary sweep (TS-05) to the access log and diagnostics output.
- W4: split `register-doors.ts` (list and search, pages, reference values) and keep each door function within RD-03.
- W5 and W6: rewrite the nested ternaries as if or switch, and extract `sameNameUnderTop()` in duplicates.ts.
- W7: page through the search hits in duplicates.ts, or flag the result as incomplete when there are more than 100. Record it under OI-F014-09.
- T021 and T022 code already exists: land them as separate task commits with their failing tests first.

## For a person (not the implementer)
- W8: the "checked" text in directory-review-GEN-012.yaml describes GEN-011's change. That file is human-owned; the product owner corrects it.
