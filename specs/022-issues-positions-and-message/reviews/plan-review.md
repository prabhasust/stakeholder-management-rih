# Independent review: plan gate

Pass: 3

Blocking findings: 0

Verdict: **no blocking finding**. B11 is fixed, and so are the pass 2 "worth fixing" item and the DEC-F022-13 decision. One small gap left by the blank restart is listed below. E09 is still due before G3. `spec.md` is unchanged since G2 (`a09a91dedfbf`), so there are no spec changes to list. This was a later pass of the E02 and E03 review.

Paths below are relative to `specs/022-issues-positions-and-message/`.

## Blocking

None.

## Worth fixing

- `data-model.md` §2.1 ("A restarted draft is blank"), §2.2 and §3; `contracts/record-store-delta.md` RS-21: discarding a never-approved version copies its title, type and issue to the position row. The blank restart creates only a version, so the row keeps the discarded values until approval. The hub's F-022 cards, filters and search use the open version's values, but a plain read of the position row still returns the old ones, including to the named approver once the new draft is submitted. The list order also follows the old title. Wording is not exposed, and FR-011 does let a discarded position be found by its title. Fix: have the store set the row's `title`, `positionType` and `issue` from the new draft when it is created (add this to §2.2 and RS-21), and have T-DRF-08 plant a phrase in the discarded title as well as the wording. Or state that the row keeps them until approval.

## Earlier findings

| Finding | Result |
|---|---|
| B11 `return` stays internal | Fixed (`data-model.md` §1.7; CR-F022-01 B). No new `action`, `outcome` or access-model value |
| B11 `positionEvent` in the three closed key lists | Fixed (CR-F022-01 J; plan Project Structure). The three places match what is in the checkout |
| B11 one table of store calls and log entries | Fixed (`data-model.md` §1.7, with refusals, failures and writer; T-AUDIT-01; threats R2, R3) |
| B11 state check | Fixed: action `read`, no `positionEvent`. `read` is right, as the log has no `view` value |
| Worth fixing: condition for lifting the refusal outside simulated mode | Fixed (RS-20 to RS-24 and RS-26; RS-25 for its table) |
| DEC-F022-13 blank restart | Applied (`data-model.md` §2.1, §4; research R-20; contract; T-DRF-08). See "Worth fixing" |
| B3 contract parse (open at pass 2) | The G3 pack §7 records a pass, after an alias fix. **Not re-run by this review**: permission was refused |

## Assumed and open defaults for the approver

| Item | Default | Reviewer note |
|---|---|---|
| Q7 | No route to a hidden never-approved Draft | No concern |
| Q8, R-22-02 | Nobody else may act; classification stays frozen | Stated honestly |
| A-09 | A user who may update retires; final | No concern |
| DEC-F022-01, -03, -07 | Pass 3 readings; `refused` type; field classes | No concern |
| DEC-F022-09 | Body limit on five routes, not three | No concern |
| DEC-F022-11 | A Relationship Owner cannot retry a partial link | No right is added |
| DEC-F022-12, PA-4 | Nobody reads return reason records | Restrictive interim |
| PA-1 | State of play is `sensitive`, not masked | Compliance owner decides |
| Pack §5 readings | State check logs `read`; "blank" is an empty form; no `restart-draft` store change | All three are consistent with feedback 2 |
| SC-009, threat R3 | A refused write sent straight to the store has no hub log entry | Residual until the real store's auditing is proven in sandbox (DEC-F022-05). Accept it knowingly |

## Before approving

- **E09 has not run** (no E09 review in `reviews/`). The spec and plan feedback 2 require it before G3. E04, E12, E13 and E14 have not run either; plan feedback 1 asked for them.
- **Who may approve:** `governance/decisions/agent-delegation.yaml` does not name F-022 and does not delegate changes to security controls or data handling. This plan makes both, so G3 needs the product owner.
- WVR-PERF-01 has no entry in `governance/decisions/`.
- `tests/contract/served-contracts.test.ts` fails on this branch until CR-F022-10 is applied (reported in the G3 pack; not re-run here).

## Checked and found sound

- `check_gate.py --gate G2` and `--baseline` pass, and `check_residency.py` passes with 0 region problems (run in this review).
- Ten hashes match the G3 pack: spec, plan, data model, research, the BFF contract, the store delta, change requests, threat model, test strategy and the architecture document.
- The `positionEvent` values fit the published value pattern. The key is not on F-008's event detail list, so it cannot reach a security event.
- Reusing number 1 for a restarted draft meets no unique key on version numbers in the current schema, and agrees with FR-017.
- The contract's `createPositionVersion` text and body schema support the blank restart.
- The uncommitted edits (security event wording, store-written entries in the contract description, CR-F022-10 note) are consistent with the design.
