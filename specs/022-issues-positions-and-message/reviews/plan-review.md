# Independent review: plan gate

Pass: 5

Blocking findings: 0

Verdict: **no blocking finding.** This pass checks plan gate feedback 4 (three concrete fixes) and what they changed. Three files differ from pass 4: `plan.md`, `contracts/record-store-f022.openapi.yaml` and `reviews/E12-integration-review.md`. `spec.md` is not in the diff, so there are no spec changes to list. Paths are relative to `specs/022-issues-positions-and-message/`.

## Blocking

None.

## Worth fixing

- **G3 pack hashes are stale.** `plan.md` and `record-store-f022.openapi.yaml` changed after pass 4 matched them to the G3 pack. The pack must be refreshed, or the approver told the hashes moved. `check_gate.py --gate G2` passes (**Observed**). I did not run the G3 check, as this is the gate under review.
- **YAML parse and `--hash` not re-run by this review.** I could not run a YAML parser (permission refused). The edit to the contract is one added `description` string in single quotes, and the doubled `''` for the apostrophe is correct. I read it and it looks well formed (**Inferred**, not parsed). Feedback 4 item 3 asks the author to record the parse and `--hash` result as Observed. I found no such record in the diff, so the author should add it to the pack.
- **`PositionVersion` description is long.** `contracts/record-store-f022.openapi.yaml` (`changePositionState` 200) says what it holds for retire and name-approver, so pass 4's finding is fixed. The text does mix three cases in one sentence chain, and "unchanged if the change did not write the position row" is not tied to a named change. Splitting it into one line per change would be easier to read. This is not blocking.
- **Who approves (carried from pass 4).** DLG-001 does not delegate changes to security controls, data handling, residency or cost, and this plan makes such changes. The product owner should decide G3. The delegation expires 2026-12-18.
- **E09 re-run (carried).** No new E09 file exists. Run it before G3 if the approver wants the record.

## Earlier findings (pass 4) and feedback 4

| Item | Result |
|---|---|
| Feedback 4 (1): architecture citations §15 to section 31 | Fixed. A search of the feature folder for `§15` and `section 15` finds only the text of `review/plan-feedback-4.md`. Changed in `plan.md` (the E12 row, P4, P17, the integration table, the sequence note) and in E12 W6. `docs/architecture/architecture.md` has F-016 and F-023 at `## 15.` (lines 3212 and 3938) and F-022 at `## 31.` (line 7541), so the new citation is right. **Observed** |
| Feedback 4 (2): `PositionVersion` for retire and name-approver | Fixed (see above) |
| Feedback 4 (3): record the hash and parse result | Not in the files. Worth fixing, above |
| Pass 4 worth-fixing: `PositionVersion` meaning | Fixed |
| Pass 4: contracts not parsed | Still not parsed by a reviewer |
| Items left to the owner (draft audience, three store actions, return-reason table, CR-F022-12, D13 costs, E09, PA-1, PA-4, DEC-F022-12, SC-009, R3, R-22-03, 1,800 peak) | Not changed in this diff. **Observed** |

## Assumed and open defaults for the approver

Unchanged from pass 4: Q7, Q8, A-09, DEC-F022-01, -03, -07, -09, -11 as accepted; PA-1; PA-4 and DEC-F022-12; SC-009 and R3 (the refusal stays until sandbox proves it); R-22-03; the 1,800 peak total marked `[Confirm]`.

## Checked and found sound

- The diff touches only the three files named above. The `plan.md` change is the citation rewording plus a rewritten sentence under the architecture heading, which now says that section 15 holds F-016 and F-023. No requirement, control, cost or decision text changed.
- The plan's integration table and the architecture document use the same sequence names (S1 to S9).
- Pass 4's checks on the reason list, action names, rule numbers, store-call budgets and cost model are unaffected by this diff.
