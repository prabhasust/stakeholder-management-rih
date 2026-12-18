# plan gate feedback #3

Plan gate decision for F-042, pass 2 review, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the two blocking findings as below, apply the "worth fixing" items, then return to this gate.

## Blocking
- **N1, OI-01: recorded as "nothing approved yet", the same way as F-041 (DEC-F041-OI02).** The product owner records DEC-F042-OI01: SYS-016, SYS-025 and SYS-026 keep `data_classes: []` and a placeholder location in the catalogue; the due gate moves from "before G3" to "before any sandbox run"; sandbox and live stay refused until both are recorded. The three connectors stay `blocked` in the started system, so T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 stay as written. Update `checklists/open-items.md` (OI-01 and OI-04), DEC-F042-10 and the G3 pack to cite DEC-F042-OI01, and remove the "test catalogue with an empty list" note, which is no longer needed.
- **N2, a narrower export right must not replace the executive report: refuse the push.** When the export right removes any record inside the report's audience, refuse the push, log the refusal and make no call to the target; the report keeps its last full load. Count the removed records inside the audience (`ExportRead.notExportableCount` is counted before the audience filter, so add the in-audience count). Add the test (an engager cleared to Network General with one own record: push refused, nothing sent, one log entry), and update FR-009, `data-model.md` §5, `wider-backend-ports.md` §5 "Push", ADR-F042-02 and threat T-05.

## Worth fixing
All of the pass 2 "worth fixing" items are accepted; apply them in this round.

## Before returning
Run the contract lint (`npx --yes @stoplight/spectral-cli@6.17.1 lint <contract files> --ruleset .spectral.yaml`) and record the result in the G3 pack. A vendor contract's `srih-errors-use-problem-details` errors are recorded as exceptions pending the owner's ruleset decision; `srih-operation-declares-security` errors are fixed.

## Tests (WVR-E2E-01)
Planning only; no test suites.
