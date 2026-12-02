# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed: the fixes made after pass 1 (`plan.md`, `data-model.md`, `threat-model.md`, `test-strategy.md`, `ring-fencing-residency.md`, `mock-specification.md`, `connector-specification.md`, the contract) against `E02`, `E03` and `review/plan-feedback-1.md`. **Observed**: `check_gate.py --gate G2` reports STALE because `spec.md` changed after approval (hash `00f0192541f6`); that is expected at this gate and the person re-approves the spec here. The spec changes are listed in `checklists/spec-changes.md`. Hashes of `spec.md`, `clarifications-pending.md`, `plan-feedback-1.md`, `package.json`, `features.yml` and `.dependency-cruiser.cjs` match the plan's Sources table. **Not run**: a YAML and JSON parse of the contract and seed schema (needed an approval this session cannot give), and Spectral. The pack itself says the edits to the OpenAPI file were not parsed, so parse the file before approving.

## Earlier findings
- Blocking (child more visible than its parent, DEC-F005-06): **fixed**. Option B is decided. RS-13 is in `data-model.md` §2 and §5 (lines 61, 153), `mock-specification.md` line 46, the port (line 26), the contract, threat S-18, and tests T-SCP-06 and T-SCP-07. The Access design sentence now says why the invariant holds.
- T-ACC-01 gaps (history, count): **fixed**. T-ACC-05 tests change history of a hidden, a missing and a visible record. T-ACC-06 tests the search `Count`.
- Contract `/audits` has no answer for a hidden record: **fixed**. It states 404 with the same body (contract line 217), matched in the plan.
- `deleteRecord` has no 503 or RS-09 line: **fixed**. The contract has 404 and 503 and says RS-09 applies. The mock specification and T-MCK-07 agree. The delete is kept because FR-030 requires it, which is stated in the Simplicity check.
- `public` missing from SYS-006 and the import rule: **fixed in the checkout, text is stale**. See the first item below.
- P7, P12, P15 read as conditions: **fixed**. The Constitution Check and its re-check say so; P15 is PASS after DEC-F005-07.
- Open decisions: **fixed**. DEC-F005-01 to -04 and -06 to -15 are recorded as decided in `plan-feedback-1.md`. DEC-F005-05, DEC-F005-14 and DEC-F005-15 remain open before G4 or implement, with an owner each.
- E12 and E13 not run: **not fixed, still worth running** (see below).

## Blocking
None.

## Worth fixing
- `plan.md` DEC-F005-14 (line 349), `Structure decision` (line 161), Constitution Check P4 (line 65) and `checklists/open-items.md` item 7: they say this checkout lacks `public` for SYS-006 and lacks the import rule. **Observed**: this branch already holds both. `integration-catalogue.yaml` line 143 lists `public`, `.dependency-cruiser.cjs` allows `connectors/shared` (line 48), and `bdacbb6` and `d08acd0` are in `git log`. Fix: mark both observed as met, and keep the implement stop condition only as a recheck.
- `plan.md` Sources table: the row "`integration-catalogue.yaml` (this checkout) `54fc883f1800`" is out of date. The file now hashes `f6ac116901df`, the same as the "on `chore/sdd-factory-setup`" row. Fix: drop the duplicate row and give one hash. `docs/architecture/architecture.md` is listed "before this change" (`967b5bfe5500`); the current file is `53f7016f0b04`, so add the after-change hash.
- `governance/packs/005-record-store-connector-and/G3-pack.md` line 91 says no gate, traceability, residency or graph-scope script, and no contract parse, was run. The approver should run the contract parse and `check_traceability.py` before approving.
- `plan.md` DEC-F005-05 (request limit, open before G4) and DEC-F005-15 (Dataverse facts to confirm against vendor documentation) are open items with a fallback and a named step. They are not defaults, so the approver should read them as conditions on G4, not as settled.
- DEC-F005-02 is decided as "a new backlog feature before the first sandbox run", but that feature does not exist yet (`review/replanning-items.md`). Until it does, S-16 is unmitigated and access evidence stays simulated. Fine for G3, but the person must place it at the next replanning.
- E13 (ring-fencing, residency, privacy) and E12 (connector) reviews have not been run. They are worth running given the access-control scope. The compliance owner's decision in `ring-fencing-residency.md` §5 and `privacy-assessment.md` is yet to be recorded.

## Assumed defaults for the approver
| Item | Default | Where |
|---|---|---|
| ADR-002 records mock copies the Dataverse Web API | Approved if G3 is approved | `plan.md` decisions table |
| ADR-004 per-target seeds, pack version 1.1.0, all 24 seeds re-derived | Approved if G3 is approved | same |
| Time limits and retry numbers (8,000 ms attempt, 30,000 ms call, 2 retries, 500 ms back-off, 5 failures, 30 s open) | Proposals, confirmed by approval | `plan.md` CHK016 |
| Hand-written types, three packages, TLS certificate at start | Already decided in feedback #1 | decisions table |

None contradicts an approved source, weakens a control or adds scope.

## Checked and found sound
- Every FR-001 to FR-043 and NFR-001 to NFR-004 maps to a design element and a named test.
- Constitution Check lists P1 to P20 with gate controls and states "no catalogue control" where true.
- Spec changes are limited to what feedback #1 decided and are listed in `checklists/spec-changes.md`. The plan cites the current spec hash.
- The nine free-text fields (DEC-F005-03) are classified in the contract and mapping, with commitment and issue canaries placed.
- The new packages have an ADR, exact pins and licences. No new service, region or Graph scope. No direct call from the web app (NFR-INT-06).
- Threat model covers each flow, including S-18 for scope and sensitivity change. Controls are testable and each has a named test. The mock is token-bound, test-only and never imported by product code.
- Processing locations are recorded for every component. The one outside Australia (the build-time writer) is covered by WVR-002 with no hub data.
- Cost, run and rollback are stated, with a zero run cost and the reason.
- The simplicity check names a requirement and a rejected simpler option for each addition, including RS-13.
