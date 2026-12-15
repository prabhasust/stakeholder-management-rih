# plan gate feedback #1

Plan gate decision for F-037, pass 1 review, product owner, 8 Dec 2026. **Not approved.** Revise the plan for every item below, then return to this gate. Where the review offered a choice, the choice below is the least intrusive and more restrictive one.

## Blocking findings
- **B1, tokens on a mounted mock: give each new mock its own listener**, as the records mock does with `findRunByCredential`. It accepts credentials issued on its run and tells the handler the persona. Do not change the shared router in `mock-control-server.ts`, so the F-008 mocks are untouched. Keep the "403 for another persona of this run" rule and test it.
- **B2, engine-played items: the engine issues the connector's service identity a credential on the engine's own run**, valid for that run only. No state is shared across runs (F-043 FR-015 run isolation stays). Add the change request to F-043 this needs, with an ADR, and the tests T-ENG-01 to T-ENG-03.
- **B3, sample scenarios:**
  - Intakes accept simulation-cast people through an explicit mapping (cast person to seeded user or directory entry), listed in the mock specification. The hub's own identity and fixed test personas stay refused, as PP-02 says.
  - When a directory step's `person` and the item's person differ, the step is refused (no rule picks one).
  - Correct `research.md` R-11: `PACK-ITEM-020` to `024` are in `simulation-cast.json`.
  - Add `tests/integration/government-side.test.ts` (lines 61, 67, 70-74) and any other affected F-043 test to CR-F037-03.
- **B4, evidence: each new mock keeps its own per-run log and status view**, as the privileged access mock does with `received-fields`. No change to F-002. Record every received parameter, header and body field name, including undeclared ones, with persona, path (receipt id redacted), reply status and origin. No 100-entry cap per run. T-DCF-01 must fail when an undeclared field arrives.

## Worth fixing (all accepted)
- The new mocks implement the contract's fault behaviour themselves (not the shared helper's `Retry-After: 30`, 502 or doubled body).
- Fault fixtures: `FAULT-SYS-013-DUPLICATE` names the item it repeats; say how the malformed payload is placed in a reply that still parses.
- Request id: require UUID v4 in the contracts.
- Retry values: correct the first wait (R-08), give the whole-call budget a value, and say how the 30,000 ms `Retry-After` cap is applied.
- Paging: define a no-progress failure for a page that does not advance (200 or more items at one instant, or every item rejected).
- Loopback address: `settings.ts` parses the URL, checks the host and refuses user info; add `http://127.0.0.1:80@other.example/` to T-SRC-01.
- Location: exact value `Australia`, with any description in a separate field.
- Seed: a closed schema for each kind's `realInterfaceForm` and `mockSeedForm`, so T-SEED-01 refuses an extra personal field.
- Receipt id: the mock log redacts it too, not only hub-side logs.
- G2 note: quote it as written. Until OI-02 and OI-04 are answered, the most restrictive reading applies; any date is a new proposal for the owner.
- Connector telemetry: add duration and retry count per call (CF-11).
- Add an ADR for CR-F037-05 (schema change).
- Fix the small errors: `startSimulationEnvironment`; §15 cites CR-F037-01 to 05; D14 names the credential the status view really accepts.

## Proposals
DEC-F037-04 to -08, -16 and -17 are accepted as proposed.

## Not checked by the review: do before returning
Parse and lint the OpenAPI files, compare gate-control ids with the gate catalogue, and re-run the residency and Graph-scope scripts. Record Observed results.
