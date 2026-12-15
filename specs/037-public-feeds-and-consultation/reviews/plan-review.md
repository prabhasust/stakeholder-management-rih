# Independent review: plan gate

Blocking findings: 0

Pass: 3. Prompts followed: E02 and E03. Date: 2026-12-08.

**Spec changes since G2:** none. `check_gate.py --gate G2` passed (**Observed**).

**Verdict:** no blocking finding. The plan is not yet ready to approve: the Spectral lint has not run, and OI-02 and OI-04 need your answer or your acceptance of the default.

## Earlier findings

| Finding (pass 2) | State |
|---|---|
| B5 scenario engine refuses `SRC-` identifiers | Fixed, by the route plan feedback 2 chose: `PACK-ITEM-71nnnn` to `74nnnn`, and `79nnnn` for mock-made departures. F-043's contracts are not widened |
| G2 note misquoted | Fixed: the whole sentence matches `G2.yaml`, and the G3 pack puts both items to the approver with the restrictive default |
| Lint not run | **Not fixed** (below) |

B1 to B4 stayed fixed: this round changed nothing in their design.

## Blocking

None.

## Worth fixing

- **Lint not run** (`plan.md` P5; G3 pack §7). Plan feedback 2 says the pack stays "Needs input" until the lint and the parse pass. The pack records the parse as passed and is still "Needs input". Fix: run this before approving and record the result in the pack: `npx --yes @stoplight/spectral-cli@6.17.1 lint "specs/037-public-feeds-and-consultation/contracts/*.openapi.yaml" --ruleset .spectral.yaml`. If it forces a contract change, the pack hashes need updating.

## For the approver

**Decide these by approving or rejecting:**

- **OI-02 and OI-04** are G2 conditions on this gate and are unanswered (G3 pack §5). To approve with them open, record that you accept each default and give a date.
- **What "leave F-043 unchanged" means.** CR-F037-03 still edits three F-043 sample files and `government-side.test.ts`. CR-F037-02 and CR-F037-06 also change F-043 code. No F-043 contract, schema or validator changes. I find this reading consistent with plan feedback 2, which also asked for CR-F037-03 to be rewritten.
- **Two F-043 tests are expected to pass unedited, but have not been run.** My reading of the code agrees (**Inferred**). The build must run them.

The spec has no assumed default left. Defaults still resting on this approval:

| Item | Default |
|---|---|
| DEC-F037-07 | A receipt is keyed on `Idempotency-Key` |
| DEC-F037-08 | Waits of 1,000 and 2,000 ms; 45,000 ms whole-call budget |
| DEC-F037-12 | One mapped official and one mapped lodger; identifiers `PACK-ITEM-7nnnnn` |
| DEC-F037-16 | The receipt identifier is handled as not published while OI-04 is open |
| DEC-F037-19 | The engine grants the connector's identity a credential on its own run, in process only |
| DEC-F037-20 | How F-045's job reads an engine run is left to F-045's plan |

## Checked and found sound

- The new identifiers fit the merged `^PACK-ITEM-[0-9]{3,6}$` patterns (event item, receipt, run log, scenario step).
- The validator and event player read items from the generated `pack.json`, so the new items are found. Their scope, sensitivity and default data class fit the engine event contract.
- The range is unused: no `PACK-ITEM-7nn` in `data`, `mocks`, `tests`, `connectors`, `scripts`, `services` or `apps`.
- `samples.test.ts` names no item identifier and keeps its count of 14 samples. The reference week keeps the cast items and defaults to the test-only target.
- No `SRC-DIR`, `SRC-POL`, `SRC-CNS` or `SRC-SUB` identifier is left in the F-037 design files or the G3 pack.
- The mock contracts, seed schema, data model and mock specifications agree on which range each kind uses.
- T-ENG-05 and T-SEED-09 test the fix and the range.
- The G3 pack hashes of all 15 files changed in this round or listed with them match the files (plan, research, data model, quickstart, test strategy, ring-fencing, impact, replanning items, two OpenAPI files, seed schema, two mock specifications, ADR-F037-04, CON-16).
- The working changes touch no human-owned file.

**Not checked:** no test was run; the OpenAPI files were not parsed or linted by this review; the residency and Graph-scope scripts were not re-run.
