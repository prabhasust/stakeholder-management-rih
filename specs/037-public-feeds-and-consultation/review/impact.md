# Impact of spec feedback 1 — F-037

Spec feedback 1 (`review/spec-feedback-1.md`) changed `spec.md` and `clarifications-pending.md` only.

## Downstream artifacts in this feature

**Observed** (2026-12-04): this feature has no `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`, plan-stage checklists or `tasks.md` yet. Nothing downstream needs rework. The plan, when written, must carry:

- Q1: CON-15 owns the consultations read; the portal mock has no consultations interface (SIM 5.5 as written).
- Q2: one scope per item (Network for public items; the lodger's scope for submissions); audience is the reading connector's service identity only; A-06 applies the same to the fault fixtures.
- Q3: the receipt identifier is sent as `public` for sending only; nothing else is sent (OI-04).
- FR-024: B4 consultation at T−8 months to T+21 days, also in the policy-items feed; policy item as a new pack kind with its answer-key record first (SYN-KEY-01); submission statuses received, under review, closed (Proposal P-07).
- FR-003 / P-06: the consultation paper is read as a reference (link and metadata), not the PDF body.

## Other features and human-owned files

- F-045 (`features.yml`) names CON-16 for consultations; by Decision Q1 it plans against CON-15 until its description is changed (OI-02, product owner).
- Catalogue SYS-023 `purpose` and SIM v1.5 §3.2 CON-16 row say "Reads consultations and submissions" (OI-02, Catalogue owner). Possible SYS-023 data-class change (OI-04). Not edited here: human-owned.
- F-044 and F-045 decide whether a seed item's scope carries to a hub record they create (Decision Q2).
- Roadmap items for the product owner: OI-01 (FS-R2-05), OI-05 (content type 13 drafts and review comments).
- `checklists/requirements.md` and the G2 pack were refreshed to match.

## Spec feedback 2 (2026-12-05)

`review/spec-feedback-2.md` repeats feedback 1 word for word. It again changed only `spec.md` and `clarifications-pending.md`. **Observed** (2026-12-05): there is still no plan, data model, contract, plan-stage checklist or task list in this feature, so nothing downstream needs rework. The plan, when written, must also carry:

- A-07: the B4 consultation is one pack item with one item identifier in both the policy-items and consultations reads. It is counted once and has one answer-key record naming both reads. F-045 can then remove duplicates by identifier.
- B4 dates re-confirmed (T−8 months to T+21 days). The `policy.publish` sample scenario (FR-021, US4-16) opens a consultation with a closing date during the run, for showcase step 14.

## Plan feedback 1 (2026-12-08)

`review/plan-feedback-1.md` changed the plan set and `docs/architecture/architecture.md` §15. `spec.md` is unchanged. **Observed**: there is no `tasks.md`, code or test yet, so nothing built needs rework. Two headings above ("Spec feedback") say there was no plan at the time; that was true then.

### What the tasks stage must now carry

- Each mock is its own listener (ports 3448, 3449) with its own token check, request log, status view and fault behaviour. Nothing in `mock-control-server.ts`, `request-log.ts` or the shared fault helper changes.
- A task for CR-F037-06 (engine credential grant) with T-ENG-01 to T-ENG-03.
- The cast mappings in both intakes, and the update of `tests/integration/government-side.test.ts` with the samples (CR-F037-03).
- Two ports in the port plan, and the two mock contracts in `served-contracts.ts` `EXCLUDED_CONTRACTS` (CR-F037-04).
- The `no_progress` failure, the retry budget, the parsed-address rule and `locationDescription`.

### Other features and human-owned files

- F-043: CR-F037-02, -03 and -06 change its probe, samples, one integration test and run controller. Run isolation (its FR-015) is unchanged.
- F-013: CR-F037-04 changes the start definition and the served-contract list.
- F-045: its plan decides how its job reads an engine run (DEC-F037-20, `review/replanning-items.md` item 7).
- F-002: only the two fixed personas (CR-F037-01).
- No human-owned file was edited.

### Approvals

G3 has not been given, so none becomes stale. G2 stays valid (`spec.md` hash unchanged). The G3 pack is rewritten with new hashes.

## Plan feedback 2 (2026-12-08)

`review/plan-feedback-2.md`. `spec.md` and `docs/architecture/architecture.md` are unchanged. There is no `tasks.md`, code or test yet, so nothing built needs rework. This supersedes the `SRC-` identifiers of the first G3 submissions.

### B5: item identifiers (F-043 not widened)

- The four new kinds use `PACK-ITEM-71nnnn` (directory change), `72nnnn` (policy item), `73nnnn` (consultation), `74nnnn` (submission); the feeds mock makes `79nnnn` for a departure with no item. The simulation cast uses `001` to `031`; how the range was checked is in data-model §2.
- Changed to match: both mock contracts, the seed schema, data-model §1 and §2, both mock specifications, ADR-F037-04, DEC-F037-12, CR-F037-03, the test strategy.
- **F-043**: its four contracts and schemas, validator, run log, `samples.test.ts` and `scenario-engine-repeat.test.ts` are **not** changed. CR-F037-03 still changes item references in three sample files and `government-side.test.ts` (reviewer note in `plan.md`, "Cross-feature dependencies").
- **Whether the two tests still pass**: **Inferred**, not run (this round runs no test suites). The reasons are in `test-strategy.md`, "Existing tests this feature changes". The build stage must run both unchanged and record the result.

### What the tasks stage must now carry

- T-ENG-05 (a step naming a new item validates, plays and is logged) and T-SEED-09 (range guard).
- The generator task before the sample-scenario task: the validator finds the new items in the generated `pack.json`.
- Running `samples.test.ts` and `scenario-engine-repeat.test.ts` unchanged.

### G2 conditions

OI-02 and OI-04 are conditions on G3. Neither is answered. The plan keeps the most restrictive reading of both; the G3 pack asks the approver.

## Tasks feedback 1 (2026-12-08)

`review/tasks-feedback-1.md` changed `tasks.md`, `traceability.md`, `analysis.md`, `test-strategy.md` (one row), the G4 pack and the copy `analysis-report.md`. No code or test exists yet. `spec.md`, the G3-hashed files and `contracts/` are unchanged.

- **OI-04** is now due before any sandbox or live use of CON-16. Older texts still show its earlier date and are not edited here: `plan.md` ("G2 conditions", DEC-F037-16), `ring-fencing-residency.md` (RF-F037-02), `review/replanning-items.md` item 3 and the notes of `G3.yaml` (human-owned). The G4 record carries the move.
- **F-043**: `tests/integration/local-start-simulation.test.ts` gains two table rows (CR-F037-04). `plan.md`'s CR table does not list the file.
