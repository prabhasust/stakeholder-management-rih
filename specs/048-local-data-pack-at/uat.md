<!-- id: D09 | version: 2.1.0 | owner: product-owner | stage: converge | status: draft -->
# User acceptance record — F-048 Local Data Pack at Full Size and Name Screening

**Ready for review.** Drafted by an agent from the acceptance scenarios of `spec.md`. People run these and record the results. Only the business owner signs. Every run uses generated data only (the committed Local pack and the invented test list); no sandbox or tenant is needed, because nothing in this feature touches a real service.

## Scenarios

| UAT ID | AC / FR IDs | Persona | Steps | Expected result | Test data (generated only) |
|---|---|---|---|---|---|
| UAT-01 | US1/AC1, US1/AC3, FR-001, FR-003 | Test lead | `npm run generate`, then `npm run reconcile` | Exit 0; 10 organisations, 40 government people, 150 interactions; every share `pass`; the Evoenergy count `reported` | Committed Local pack, invented test list |
| UAT-02 | US1/AC2, FR-002 | Test lead | Read the reconcile lines for `PL-*` plants | 40 canaries, 15 traps, 80 hard cases, 12 filter plants, 20 access plants (at least one per CON-01 to CON-12), 5 write attempts all `pass` | Committed `plants.json` |
| UAT-03 | US1/AC4, FR-004, SC-003 | Developer | Run `npm run generate` twice; run `git status --porcelain data/synthetic` after the second | No change after the second run | Fixed seed `2026-12-01` |
| UAT-04 | US1/AC5, FR-007 | Developer | `npm run reconcile`; read `CHECK-SEED-VERSION` and `CHECK-SEED-ROUTING` | Both `pass`; each of the 24 seeds names pack version 2.0.0 | 24 committed seeds |
| UAT-05 | US1/AC6, NFR-001, SC-007 | Developer on a laptop with no network | `npm run start:local -- --smoke` | `local-start: smoke seeds=24 elapsedMs=<under 300000> result=success`, exit 0 | Committed seeds |
| UAT-06 | US2/AC1, FR-005 | Test lead | Open `data/synthetic/reconciliation/local-required-values.json` | Every row cites an SDS v1.3 section and row; the SDS hash prefix is `dcb73641ab2f` | The table |
| UAT-07 | US2/AC3, SC-002 | Test lead | Copy the table to a temporary folder; change `V-INTERACTIONS` from 150 to 170; run the reconcile command of `quickstart.md` step 2 | Exit 1; the line names `V-INTERACTIONS` with required 170 and found 150; restoring it gives exit 0 | A temporary copy of the table |
| UAT-08 | US2/AC5, US2/AC6 | Test lead | Run `npx vitest run tests/integration/reconciliation.test.ts` | All mutation tests pass (empty `restricted` category, a plant more or fewer, a Microsoft mock with no access plant each fail by name) | Temporary mutated copies |
| UAT-09 | US3/AC7, FR-014 | Data designer | Read `tests/fixtures/name-screening/README.md` and the test list; read `persons/name-lists.json` and `cast-plan.json` | Every name is invented; every list entry names the one fictional test organisation; none names a section 4.2 organisation or Evoenergy. **This is the NV-02 human review the tests cannot do** | The test list and name pools |
| UAT-10 | US3/AC8, US3/AC9, SC-004 | Data designer | Open `data/synthetic/generated/name-screen-report.md` | Kind `test list`; mark `screened against a test list only`; at least one rejection each for exact, partial, collision; a `GOV-` and an `EVO-` person among the rejections; regenerated equals rejections plus pair partners | The committed report |
| UAT-11 | US3/AC6, FR-013 | Data designer | Find `GOV-003` and `GOV-018` (look-alike pair) and `GOV-010` (short name) in `pack.json` | The pair and the short-name person are present and named | Committed pack |
| UAT-12 | US4/AC3, US4/AC4, FR-016, FR-017, SC-006 | Compliance owner | Read `screening` in `pack.json` | `clearedForClientShowcase` false; status `not cleared for a client showcase`; `clearanceCheckedAt` `F-036` | Committed pack |
| UAT-13 | US4/AC1, US4/AC2, US4/AC6, US4/AC8, SC-005 | Data designer (own Australian machine) | Make a stand-in list of invented names outside any checkout; build with `--office-holder-list` and `--list-date`; search the output, console, temporary folder and `git status` for the stand-in names | Record shows `supplied list`, the date and a 16-character identifier; zero stand-in names or rejected candidates anywhere; report shows one rejection total only | A stand-in list made at run time |
| UAT-14 | US4/AC5, US4/AC7, FR-020 | Data designer | Run the refusals of `quickstart.md` step 3: `CI=true`, a path inside the checkout, a missing path, a symbolic link into the checkout | Each exits 1 with its code (`supplied-list-in-pipeline`, `supplied-list-inside-checkout`, `supplied-list-missing`), writes nothing, never falls back to the test list | Stand-in paths |
| UAT-15 | FR-019 | Data designer | Build with a stand-in list dated 400 days back | Exit 0; `supplied-list-old <date> age-days 365` on standard error with no name; no warning with `--max-list-age-days 500` | Stand-in list |

## Results (filled by the people who ran them)

| UAT ID | Run by | Date | Environment | Result (pass / fail / not run) | Evidence | Defect ID |
|---|---|---|---|---|---|---|
| UAT-01 to UAT-15 | | | | not run | | |

## Sign-off
- Business owner (name, role, date):
- Accepted with conditions (list, owner, due):

Rules: a test report is not a sign-off; "not run" is never counted as pass; a failed scenario is a defect (B11) or a change request (F14).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `specs/048-local-data-pack-at/quickstart.md` | G3, two lines changed | not recomputed |
| `governance/templates/D09-uat-acceptance-record.md` | 2.1.0 | not recomputed |
