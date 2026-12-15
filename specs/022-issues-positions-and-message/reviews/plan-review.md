# Independent review: plan gate

Pass: 4

Blocking findings: 0

Verdict: **no blocking finding.** All six blocking items of plan gate feedback 3 are in the files. The specialist reviews (E04, E09, E12, E13, E14) were not re-run as separate files; I re-checked the changed assistant design (E09) by reading it, and say so below. `spec.md` is unchanged since G2 (`a09a91dedfbf`, matches the G3 pack), so there are no spec changes to list. This is a later pass of the E02 and E03 review.

Paths below are relative to `specs/022-issues-positions-and-message/`.

## Blocking

None.

## Worth fixing

- **Who approves (for the approver, not a defect in the plan).** `governance/decisions/agent-delegation.yaml` (DLG-001) now names F-022. It also lists "any change to security controls, data handling, residency or cost" as **not delegated**, and this plan makes such changes (draft audience in the store, three store actions, new return-reason table, assistant source rule, new costs). So the coordinator should not approve G3 as a delegated decision. Record the open items with the most restrictive interim option, and leave G3 to the product owner. The delegation also expires 2026-12-18.
- **Contracts not parsed by this review.** I could not run a YAML parser (permission refused). `record-store-f022.openapi.yaml` and the changed BFF contract were read, not parsed. The G3 pack §7 records a pass; T-CTR-01 repeats it at build. Re-run `check_gate.py --hash` and the parse after any further edit.
- **E09 re-run.** Feedback 3 asked for E09 to run again on the changed assistant design. I read it (below) and found it sound, but no new E09 file exists. If the approver wants the specialist record, run E09 before G3.
- `contracts/record-store-f022.openapi.yaml`, `changePositionState` 200: `PositionVersion` is required, but the `Version` description says it is absent for `retire` and `name-approver`. State what `PositionVersion` holds for those two changes (the position's row version, if that is the intent).

## Earlier findings (pass 3) and feedback 3 blocking items

| Item | Result |
|---|---|
| Pass 3 worth-fixing: discarded values stay on the position row | Fixed. `data-model.md` §2.1, §2.2 and §3, RS-21, ADR-F022-01, research R-20 and the G3 pack lines 50 and 97 all say the restart write resets `title`, `positionType`, `issue` and `audience`. Threat T9 and residual R-22-03 (earlier history entries) added |
| Feedback 3 B1: row reset and T-DRF-08 | Fixed. T-DRF-08 plants a phrase in the discarded title and a discarded issue choice, and asserts none is found by read, list, feed, export or search |
| Feedback 3 B2: speed safeguards | Fixed. A store-call budget table (25 doors; the BFF contract has 25 operations) counts the access-log write; T-SPEED-02 re-checks F-014's ≤ 8, ≤ 16, ≤ 24 and shows a budget one lower fails; T-SPEED-03 planted delay; T-SPEED-04 0 font requests; T-SPEED-01 names its worst cases |
| Feedback 3 B3: Ask test data | Fixed. `data-model.md` §9.1: `AQ-F022-01` to `-08` (draft, in-review, discarded, earlier approved, retired, never-approved, control, injection trap), expected outcome per user class; it is T-ASK-01's pass rule (CR-F022-04, -08) |
| Feedback 3 B4: assistant mock draft-audience rule | Fixed in CR-F022-04. A non-audience user gets the "no sources" reply, and T-ASK-01 compares it with the unknown-question reply |
| Feedback 3 B5: real assistant source rule | Fixed. CR-F022-12 (configuration 1.0.0 to 1.1.0, CHANGELOG, approved-only filters, return and interaction tables excluded, T-CONF-04, PA-1 AI path, sandbox check run by a person), owners named |
| Feedback 3 B6: store action contract | Fixed. `contracts/record-store-f022.openapi.yaml`: path, `If-Match`, bodies, replies, 409 with `SRIH:<rule>:<reason>` and a closed list of 15 reasons that matches `data-model.md` §6, 503 naming `srih_accesslogentryid`, `x-data-class` on every field. CR-F022-03 adds `vendor-errors.ts`, `failure.ts`, `contract.ts` and the mock routes; T-CON-06 tests that every reason survives and a 409 is never retried |
| E09-W1 named reviewer of generated wording | Done (`data-model.md` §9.3; T-PACK-03) |
| E09-W2 SAF-F022-01 trigger and marker lists | Done (§9.2) |
| Feedback 3 decisions (PA-1, PA-4, SC-009, WVR-002) | Applied as written in CR-F022-03, CR-F022-12 and the threat model |
| WVR-PERF-01 decision record | Present in `governance/decisions/` |

## Assumed and open defaults for the approver

| Item | Default | Reviewer note |
|---|---|---|
| Q7, Q8, A-09, DEC-F022-01, -03, -07, -09, -11 | As accepted in feedback 3 | No concern |
| PA-1 | State of play is `sensitive`, not masked | Decided by the compliance owner in feedback 3 |
| PA-4, DEC-F022-12 | Nobody signed in reads return reasons in simulated and sandbox runs | Decided; the open item must be recorded before G7 |
| SC-009, R3 | Refused direct writes recorded, proven in sandbox before the refusal is lifted | Decided; residual until then |
| R-22-03 | Earlier change-history entries (no values) stay readable after a restart | Accepted by the product owner |
| Peak request total (1,800 for one burst) | Marked `[Confirm]`; platform limit not guessed | Open item for sandbox and F-036 |

## Checked and found sound

- `check_gate.py --gate G2` and `--baseline` pass; `check_residency.py` passes with 0 region problems (12 unrecorded locations are warnings on other systems, not on F-022). **Observed** in this review.
- Hashes of spec, plan, data model, research, BFF contract, store delta, change requests, threat model, test strategy and the architecture document equal the G3 pack's. **Observed** with `sha256sum`.
- Plan, data model, contracts and tests use the same reason list, action names and rule numbers (RS-20 to RS-26; SCK-08; AQ-F022-01 to -08).
- The store-call budgets cover reads and decision doors, count the log write, and name F-014's budgets as re-checked after CR-F022-05.
- Cost model has the full D13 shape (feedback 3 asked for it); not re-priced here.
