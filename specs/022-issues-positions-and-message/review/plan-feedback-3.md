# plan gate feedback #3

Plan gate decision for F-022, plan review pass 3 with the E04, E09, E12, E13 and E14 reviews, product owner (also security lead and compliance owner under WVR-001), 8 Dec 2026. **Not approved.** Fix the six blocking findings and apply every "worth fixing" item of the six reviews, then return to this gate.

The coordinator merged the base (`1a1b9a5`; WVR-PERF-01 is now in `governance/decisions/`) and ran the five specialist reviews read-only (`618ab07`). They are in `reviews/`: `E04-nfr-review.md`, `E09-ai-safety-review.md`, `E12-integration-review.md`, `E13-ring-fencing-privacy-review.md` and `E14-cost-review.md`. Read each one in full.

## Blocking
1. **Discarded values on the position row (E13 B-E13-01, the pass 3 "worth fixing" item).** FR-035 rules out "the row keeps them until approval".
   - In the store write that creates the restarted draft, set the row's `title`, `positionType` and `issue` from that draft. Update `data-model.md` §2.1, §2.2 and RS-21 to match.
   - Correct ADR-F022-01, research R-20 and G3 pack line 84.
   - Extend T-DRF-08: plant a phrase in the discarded title and use a discarded issue choice. Assert the new approver finds neither by generic read, list, change feed, export or search.
   - Earlier change-history entries (action, user and time, with no values) are accepted as a residual. Record it in the threat model.
2. **Speed safeguards that WVR-PERF-01 keeps inside features (E04 B1).**
   - A store-call budget for every read door and every decision door. Count the access-log write, and say whether F-014's person and organisation budgets (≤ 8, ≤ 16) still hold. Check each with the store-call counter in a system test.
   - A planted-delay case that makes T-SPEED-01 fail.
   - 0 font requests on the new pages.
   - Name T-SPEED-01's worst cases (E04-W6).
3. **The Ask test has data to run on (E09 B1).** Extend CR-F022-04 and CR-F022-08 so the generator adds assistant questions. Their agreed answers cite:
   - a Draft version, an In-review version and a Discarded version;
   - an earlier approved version;
   - a retired position and a never-approved position row.

   Give the expected outcome for each seeded user, audience and non-audience, and make that T-ASK-01's pass rule.
4. **The assistant mock applies the draft-audience rule (E09 B2).** Add it to the assistant mock's access-rule copy under CR-F022-04: owner and authors, plus the named approver while In review; Discarded means nobody. Test that a non-audience user gets the same reply as for an unknown question.
5. **What the real assistant may draw on (E09 B3).** Raise CR-F022-12 against F-028's assistant configuration. Accepting owners: the architect, and the product owner for the AI source rule. It must:
   - issue a new version with a CHANGELOG entry;
   - restrict `srih_positions` to status `approved`;
   - restrict `srih_positionversions` to the current approved version of an approved position;
   - keep `srih_positionreturn` and `srih_issueinteraction` out of the assistant's knowledge;
   - add a sandbox check that the real assistant, asked by an author, leaves out draft, never-approved and retired content.
6. **A contract for the three store actions (E12 B1).** Write `srih_PositionOpenVersionState`, `srih_DiscardOpenDraft` and `srih_ChangePositionState` as an F-022 store overlay, as F-006 did. Include:
   - the path and `If-Match`;
   - the body and each reply;
   - the status and `SRIH:<rule>:<reason>` for each refusal;
   - the 503 that names `srih_accesslogentryid`;
   - `x-data-class` on every field.

   Add `vendor-errors.ts`, `failure.ts` (with a reason field), `contract.ts` and the mock routes to CR-F022-03. Add a unit test showing every reason in `data-model.md` §6 survives the error mapping, so a 409 is never retried.

## Worth fixing: all accepted
Apply every "worth fixing" item in the five reviews:
- E04-W1 to W9;
- E09-W1 to W5. W1: a named person, the product owner under WVR-001, reviews the generated message wording before the pack is used, recorded like the GEN reviews;
- E12-W1 to W8;
- E13-W-01 to W-06;
- E14-W1 to W9 (rewrite the cost model to D13, as F-006 did).

## Decided (compliance owner)
- **PA-1:** state of play stays `sensitive`, which the data standard allows; its own example is state of play on an issue. Add E13-W-05's settings-flip test and the field hint "where the issue stands, not views about a person". Add the AI path to PA-1 (E09-W3): if state of play is ever masked, the assistant configuration excludes it too.
- **PA-4 / DEC-F022-12:** no signed-in reader of return reasons through simulated and sandbox runs. Before G7, record the open item: the compliance reviewer only, every read logged, corrections made by appending a row, and retention under REG-006.
- **SC-009 / threat R3:** apply E13-W-01. Lifting the refusal outside simulated mode requires sandbox proof that a refused direct write and a refused action call are recorded. The mock writes a `refused` access-log entry when RS-21 or RS-23 to RS-26 refuse a write.
- **WVR-002:** manifest decision 4 and WVR-002 cover F-022's build-time content.
- The other defaults in the pass 3 table are accepted as stated: Q7, Q8, A-09, DEC-F022-01, -03, -07, -09 and -11, and the pack §5 readings.

## Next review pass
The review must confirm each of the six blocking items above against the files, and re-run E09 on the changed assistant design.

## Tests (WVR-E2E-01)
Planning only; no test suites.
