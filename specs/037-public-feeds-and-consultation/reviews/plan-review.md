# Independent review: plan gate

Blocking findings: 1

Pass: 2. Prompts followed: E02 and E03. Date: 2026-12-08.

**Spec changes since G2:** none. `check_gate.py --gate G2` passed (**Observed**).

**Verdict:** not ready. The four earlier blocking findings are fixed as plan feedback 1 asked. One blocking defect remains in the scenario engine path. Pass 1 missed it. It comes from reading the merged F-043 contracts; no scenario was run.

## Earlier findings

| Finding | State |
|---|---|
| B1 token check on a mounted mock | Fixed: own listener per mock with `findRunByCredential`; shared router unchanged |
| B2 connector cannot read engine runs | Fixed: grant on the engine's own run (ADR-F037-05, CR-F037-06) |
| B3 samples refused by the intake rules | Fixed as asked: mappings, mismatch refusal, R-11, `government-side.test.ts`. The samples are still refused, for another reason (B5) |
| B4 request log and status view | Fixed: own per-run log and status view, no cap, undeclared names recorded |
| Faults, fixtures, request id, retry values, paging, loopback, location, closed seed forms, receipt id, telemetry, ADR for CR-F037-05, small errors | Fixed |
| G2 note misquoted | Not fully fixed (first item under "Worth fixing") |
| Owner's "do before returning": parse, lint, gate ids, scripts | Done except the Spectral lint (second item under "Worth fixing") |

## Blocking

- **B5. The scenario engine accepts only `PACK-ITEM-` identifiers, so the changed samples cannot play.** Places: `plan.md` CR-F037-03 and DEC-F037-12; `data-model.md` §2 "Fixed identifiers"; both mock specifications, "Scenario engine intake"; `test-strategy.md` "Existing tests this feature changes". The plan has the samples name `SRC-DIR-8001`, `SRC-DIR-8002`, `SRC-CNS-0003` and `SRC-SUB-0003`. The merged F-043 contracts allow only `^PACK-ITEM-[0-9]{3,6}$`, all under `specs/043-scenario-engine-and-simulation/contracts/`:
  - `scenario.schema.json:56` (a step's `item`). `assertStepShape` in `scenario-validator.ts` refuses each of the three samples with `schema-violation` before anything plays.
  - `mock-control-extensions.openapi.yaml:395` (engine event item). `parseEngineEvent` would reject the event with 400.
  - `mock-control-extensions.openapi.yaml:449` (engine receipt `itemIds`).
  - `scenario-engine.openapi.yaml:529` (run log `itemIds`).

  As planned, FR-021, US4-16, SC-008, T-ENG-01 to T-ENG-04 and the showcase step 14 moment cannot be met. `tests/integration/samples.test.ts` (every sample passes, every scenario file validates) and `scenario-engine-repeat.test.ts` would also be affected. No change request covers these contracts, and changing them is a public interface change that needs an ADR and G3 approval.

  Fix: add a change request and ADR that widen those four patterns to also accept `SRC-(DIR|POL|CNS|SUB)-[0-9]{4}`. List the files in the plan's project structure, add a test that a step naming an `SRC-` item validates, plays and is logged, and record the change in `review/impact.md`. The other route is to give the four new kinds `PACK-ITEM-` identifiers in a range the simulation cast does not use; that leaves F-043 unchanged but rewrites the F-037 contracts.

## Worth fixing

- **G2 note.** `plan.md` DEC-F037-16, `ring-fencing-residency.md` RF-F037-02 and G3 pack §5 item 5 say the note "sets no gate". `G2.yaml` begins the sentence "Conditions carried to G3 (plan): OI-02 … and OI-04 … answered before the plan relies on them; until then the most restrictive reading applies." So OI-02 and OI-04 are conditions on this gate. Fix: quote the whole sentence, and ask the approver at G3 either to answer both or to accept the restrictive reading and set a new date.
- **Lint not run.** `plan.md` P5 and G3 pack §7. The owner asked for it before returning. Run the command in the pack before approving.

## For the approver

The spec has no assumed default left. DEC-F037-04 to 08, 16 and 17 were accepted in plan feedback 1. These are new or changed since then:

| Item | Default |
|---|---|
| DEC-F037-07 | A receipt is now keyed on `Idempotency-Key`, not the request id |
| DEC-F037-08 | Waits of 1,000 and 2,000 ms; 45,000 ms whole-call budget |
| DEC-F037-12 | One mapped official (`official.004`) and one mapped lodger (`sim.engager01`) |
| DEC-F037-19 | The engine grants the connector's identity a credential on its own run, handed over in process only |
| DEC-F037-20 | How F-045's job reads an engine run is left to F-045's plan; until then only tests show the showcase read |

## Checked and found sound

- The own-listener design works with F-002 as merged: issued credentials are found by `findRunByCredential`, state factories and engine intakes sit on the shared run manager, and F-008's mocks are untouched.
- The engine grant works with the merged run controller: runs are per system and acting user, and `issueFixedPersonaCredential` can add the service persona to one run.
- The intake mappings agree with how the engine passes the acting persona to a handler.
- The retry waits match `calculateRetryDelay`, and the diagnostic has fields for duration and retry count.
- Access fails closed: one viewer per item, 401 or 403 before any item is read, test controls refused to the service identity, and both the hub identity and test personas refused at lodging.
- No new package, BFF route, screen, Graph scope, store, region or charge. Rollback is stated.
- The G3 pack hashes spot-checked (plan, contracts, test strategy, mock specifications, ADRs, architecture) match the files.
- The run changed no human-owned file in the working changes.

**Not checked:** the OpenAPI files were not parsed or linted by this review; the residency and Graph-scope scripts were not re-run; no test was run.
