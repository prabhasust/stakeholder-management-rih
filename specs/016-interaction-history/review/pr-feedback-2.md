# pr gate feedback #2

PR gate decision for F-016, pass 2 review (0 blocking), coordinator agent under DLG-001, 8 Dec 2026, 03:10. **Not approved yet**, on purpose: F-016 cannot merge before F-051 merges and F-016 rebases to pack 2.12.0. Use this time for the reviewer's "worth fixing" items, then return to this gate.

## Decided at this gate
- **CR-F016-09 and ADR-F016-09 (store-side `hasHiddenLinks`): stay Proposed.** This is an elevated read inside the store, a security control, which DLG-001 does not delegate. The architect and security lead decide it; recorded as **OI-F016-21**. Most restrictive interim: in simulated mode the mock answers; in sandbox and live, `hasHiddenLinks` is not called and confirm and date change are **refused** ("unavailable") until the CR is accepted. Gate it with `runSimulatedOnly`, as `listAbove` does, with a test.
- **`register-list-search.test.ts:82` under `records-offline`:** not accepted as an unknown. Capture what the list shows when it fails (print the cards), find the cause, and fix the test or the code. If the cause is outside F-016, record it with evidence in `implementation-notes.md` as a named open risk.
- **Re-approvals:** G3 and G4 stale as expected; note them and carry on. `hiddenFields` in the CR-F016-08 reply is confirmed. F-006's owner agreement on the log changes (`several_tables`; query by record id only) is recorded as **OI-F016-22** for the owner.

## Fix in this round (all accepted)
- Delete `tests/system/zz-measure-f016.test.ts`; keep its counts in `implementation-notes.md`.
- `test-results/`: restore the three deleted files, keep `debug-t016.txt` deleted, as G5 pack section 7 says.
- `reapply-typed-values.tsx`: whenever the user changed Source, say that saving replaces the source held now; when both changed People or Topics, list the other names.
- A retried edit after someone else's change offers Reload (`interaction-write-doors.ts:346-351`, `interaction-messages.ts:180`).
- `Timeline.tsx:331`: keep focus on the last page (move it to the last entry or keep the button disabled); `SourceChooser.tsx`: a refusal of a pasted link focuses the paste box.
- Tests: remove the silent skips named (require at least one checked case, and 200 where the user holds the right); add a source change to `interaction-change-history.test.ts`; correct the header of `interaction-safe-retries.test.ts`.
- Secret scan through the project's npm script if one exists; if none, write "gitleaks not run" in the pack.

## Not in this round
- Rebase to the base and pack 2.12.0: after F-051 merges (`f016-pr-decision-rebase.md`). Do not merge anything.
- Organisation first page store calls (WVR-PERF-01, record pending), calendar-event sources (release), OI-F016-20 and topic names in change history: stay with the owner.
