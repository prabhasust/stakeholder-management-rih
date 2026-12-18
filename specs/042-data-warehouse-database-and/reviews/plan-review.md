# Independent review: plan gate

Blocking findings: 0

Pass: 3. Verdict: **Ready for review**, with one check for a person to run (the contract lint, below). Both pass 2 blockers are fixed in the design.

**Spec changes since G2** (the G2 check is expected to report STALE for `spec.md`). `checklists/spec-changes.md` lists them. Rows 1 to 12 were seen in earlier passes. Row 13 is new in this round:
- FR-009 and the new US3-8: a push is refused, logged, with no call, when the export right removes any record inside the report's audience.
- The OI-01 row in the spec's open-items table now reads "Decided: DEC-F042-OI01".

## Blocking
None.

## Worth fixing
- **Contract lint was not run.** The feedback asked for it before returning. The G3 pack says so honestly ("Needs input"), and I could not run it here either (`npx` was refused). Run `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/042-data-warehouse-database-and/contracts/*.openapi.yaml --ruleset .spectral.yaml` before approving, or accept CI at G5. Fix `srih-operation-declares-security` errors. Record vendor `srih-errors-use-problem-details` errors as exceptions, as the feedback says.

## Earlier findings

| Finding | State |
|---|---|
| N1 OI-01 open and the tests written for it staying open | **Fixed.** DEC-F042-OI01 is in `governance/decisions/DECISIONS.md`. The connectors stay `blocked`, and T-BLK-01, T-DB-08, T-RP-06, T-BLK-03 and quickstart step 5 are unchanged. The "test catalogue with an empty list" note is gone from the live design files (the only matches are in the clarification record, which quotes the catalogue as it was). `plan.md`, DEC-F042-10, `open-items.md` (OI-01, OI-04), `spec.md`, `ring-fencing-residency.md` RF-F042-02 and the G3 pack all cite it. |
| N2 a narrower export right replaces the report | **Fixed.** FR-009 and US3-8. `data-model.md` §5 step 3 and `ExportRead.notExportableInAudienceCount`. `wider-backend-ports.md` §5 "Push". ADR-F042-02 item 5. `EXPORT-PARTIAL` rule id. Threat T-05. Architecture §32. The refusal writes one count-only log entry and makes no call. The dataset keeps its last full load. The count is taken inside the audience, not `notExportableCount`. Test T-RP-09 `CT-RP-PUSH-OWN-NARROWER` asserts 0 new mock entries, one log entry and an unchanged dataset. DEC-F042-26 is recorded. |
| T-WH-11 cannot count `notReadableCount` | Fixed. It now injects `not_found` on one `readRecord` between the feed and the read. |
| T-EXP-02 and T-KEY-02 run-time record | Fixed. T-KEY-02 exempts `CT-WH-LOAD-OWN` and `CT-RP-PUSH-OWN-NARROWER`. |
| RF-F042-04 omits a later opinion value | Fixed. |
| WVR-PERF-01 not recorded | Fixed. It is in `DECISIONS.md`. |
| Contract lint | **Not fixed** (see above). |

## Assumed and proposed defaults you confirm at this gate

| Item | Default |
|---|---|
| A-02, A-03, P-01 to P-06, DEC-F042-02 to -25 | Accepted at plan feedback, as changed |
| DEC-F042-26 | A push is refused (`EXPORT-PARTIAL`) when the export right removes any record inside the audience. This is the most restrictive option, which feedback 3 chose. |
| CR-F042-01 to 03 | Generator and routing change; new routes and ports; export reads in F-006 |

**Effect to accept knowingly**: under DEC-F042-25 and the opinion rule, an executive's load holds no interaction, and most seeded interactions (154 of 201 hold a sentiment) are never loaded by anyone. Under DEC-F042-26, a person with only the "own" right can never push a report whose audience holds records they do not own. Both are the intended fail-closed behaviour.

**OI-04** (manifest decision 3: every connector seen working in simulated mode) stays unmet for CON-24, CON-25 and CON-26 because of DEC-F042-OI01. The person accepts it by approving.

## Checked and found sound
- The gate check for the gates before G3 was relied on, not re-run. The only governance file changed in the working tree is the G3 pack, which the run is allowed to write.
- The refusal path is the same in every file that describes it: FR-009, `data-model.md`, the ports contract, ADR-F042-02, the threat model, the test strategy and architecture §32.
- Ring-fenced, restricted and opinion rules still agree across the data model, connector specifications, mock rules, threat model and spec.
- Step 1 of the push requires the requester to see the whole audience, so the in-audience count in step 3 cannot hide a record the requester cannot see.
- No service identity, Graph scope, package, hub store or direct browser call is added. Each target has its own token audience.

Not run: build, tests, contract parse, Spectral lint, residency and Graph scope scripts. The findings come from reading the design files and the decision record.
