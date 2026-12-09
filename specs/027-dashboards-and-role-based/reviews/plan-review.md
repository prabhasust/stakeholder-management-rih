# Independent review: plan gate

Pass: 1

Blocking findings: 1

Reviewed against `E02` and `E03`, `prompts/author-self-check.md` (Plan and checklist), the baseline and the standards. The plan files and contracts were read as they stand in the working tree. Their SHA-256 values match the G3 pack §1 for the 13 files I re-hashed (spec, plan, data-model, threat-model, all six contracts, test-strategy, change-requests, architecture). The G2 record was relied on for the earlier gate. I did not run the G3 check, because G3 is the gate under review.

## Spec changed since G2 approval (first item, as required)
`spec.md` differs from the G2-approved text (`6d58e4875387`) by SCH-01 to SCH-05 (`checklists/spec-changes.md`):
- **SCH-01:** no embedded report in any mode (FR-048, Story 1 scenario 16, Q5 text, governance flag).
- **SCH-02:** FR-024 theme-file wording.
- **SCH-03:** FR-042, Story 6 scenario 5 and the data table: no organisation name and no responsible-person id in report rows.
- **SCH-04:** CON-12 not used, OI-05 decided, OI-06's catalogue part closed.
- **SCH-05:** status line.

SCH-01 is a design departure, not a wording change (see Worth fixing 1). Approving G3 re-approves the spec as changed.

## Blocking
- `data-model.md` §4.3 (second check), `threat-model.md` "Residual risks", `plan.md` P7 row and "Access design": the hub's second check uses the scope and sensitivity carried **on the report row, as of the last refresh**.
  - A record raised to a higher level, or moved to another scope, after the refresh still passes `canSee` and is still counted until the next refresh. The threat model admits this ("may still be counted… the second check cannot see a newer level without a store read per row").
  - This contradicts FR-010: "decided by F-006's one access decision … **at the moment of the request**… A record the viewer may not open MUST add nothing to any figure and leave no trace on the page." It also contradicts the plan's own P7 claim that "every request is decided … afresh".
  - It is more than a count. Drill-through, exports and the board pack carry record titles and subjects, so a viewer could see the title of a record that has since become restricted or ring-fenced against them, for as long as the refresh interval.
  - Fix, either:
    1. Make the second check re-read the current scope, sensitivity and state of the rows' record ids as the viewer. `report-names.ts` already batches reads with `whereIn` 100, and F-006 `listRecords` or `readOne` applies `canSee` live. Drop any row the store no longer returns, and add a test where a record's level is raised after the seed's refresh and the viewer then sees nothing.
    2. Or have the security lead decide, as a named decision, to accept the lag, and change FR-010 and the spec's P7 wording through a recorded spec change, with the exposure limited to counts only (no titles in drill-through, export or pack).
  - Option 1 is the one consistent with the approved spec. As written, approving the plan accepts a weakened access control that the spec forbids.

## Worth fixing
1. **Baseline departure not stated as one.** The baseline says "Embedded Power BI: Board, Executive, Engager tabs" (`functional-spec.md` S14, line 634) and "Power BI reports embedded in the web app and Teams" (line 111).
   - Only FS-RPT-04's method (line 355) and O13 (line 778) carry **[Confirm]**. SYS-008's `pattern` in the catalogue says "embedded" too.
   - The plan handles this through DEC-F027-04, ADR-F027-01 and OI-03, and the reasoning is sound: embedding needs a direct call whose result needs hub access rules, which NFR-INT-06 forbids. But O13 belongs to "UST architecture" with OI-03 "before pilot".
   - Under WVR-001 the product owner holds the architect role, so approving G3 settles it. The G3 pack §6 should say so plainly and cite S14 and lines 111 and 634, so the approver knows they are deciding a baseline departure and not a wording change.
2. **Pre-approval checks are not done.** OI-F027-05 says E09 on the `FILTER-014` provision must run "before G3 approval", and G3-pack §4 lists E02, E03, E09 and E12 as not run.
   - E02 and E03 are this review. E09 and E12 still need the coordinator before approving.
3. **DEC-F027-07 gate is inconsistent.** It says "Before G3 (record)", the pack asks for the record before approval, and the status is still Open.
   - Either the person records the permissions in the register before approving, or the gate is relabelled "before sandbox".
   - Simulated mode is safe either way, since CON-10 refuses sandbox (T-MODE-03).
4. **Rollback wording conflicts with itself.** "Revert the F-027 merge commit" removes all eight CRs, including CR-F027-03's additive log keys. The same paragraph then says CR-F027-03 "is kept on a rollback" so that existing entries stay valid.
   - State the rollback as "revert, then restore the CR-F027-03 pattern in a follow-up commit", or exclude it from the revert.
5. **Contract detail.** `reports-bff.openapi.yaml` `deletePersonalView` (line 328 on) lists no `400`, although the path id is validated for every other personal-view operation.
   - Add `400` for completeness (E02 check "every operation complete").
6. **DEC-F027-21 and the refresh lag.** It states that figures equal the app's counts only "when no record changed since the last refresh".
   - If the blocking item is fixed by option 1, restate it so it covers counts only. Access is then decided live and never lags.
7. **Uncommitted working tree.**
   - Thirteen plan files, the G3 pack and `change-requests.md` are edited or new but not in the snapshot commit, and the temporary contract test is deleted but not committed.
   - The hashes in the pack match the working tree, so the evidence is consistent. Make sure the commit that goes to the approver contains these files.
8. **Spectral not run.** Accepted and recorded (DEC-F027-11). A person must run it by G5.

## Assumed defaults for the approver (all proposed; approving G3 confirms them)
| Decision | What is assumed | Concern? |
|---|---|---|
| DEC-F027-01, -02, -14 | Pack 2.16.0, ten fixed viewers, port 3449 | No |
| DEC-F027-03 | `ACCESS-018` re-mapped, new `FILTER-014` | E09 check first (Worth fixing 2) |
| DEC-F027-04, -05 | No embedded report; `general` columns only, names from hub reads | See Worth fixing 1 |
| DEC-F027-06 | Time limits, retry, breaker, size caps | No |
| DEC-F027-08, -09 | Second check; `leftOut` in the log only | See Blocking |
| DEC-F027-12, -13, -15 to -18, -20, -22, -23 | Own Office writer, chart cap 1,000, owner-only views for six roles, and so on | No; each is the most restrictive or the smallest option |
| DEC-F027-19 | Ring-fenced General or Sensitive rows carried as `general` | Open for the compliance owner; interim as the spec, not weakened here |
| CR-F027-01 to -08 | Additive changes to merged features | No; all additive with ADRs or reasons |

## Checked and found sound
- **Coverage:** every FR-001 to FR-049, NFR-001 to NFR-005 and SC-001 to SC-014 maps to a component and a test id in the plan's requirement-to-design map and the test strategy.
- **Constitution Check:** all 21 principles are mapped to gate controls. The controls named (GTE-SEC-03, GTE-RF-01, GTE-PRV-01, GTE-READ-01, GTE-COST-01, GTE-A11Y-01, GTE-TEST-01, GTE-AGT-01, GTE-AGT-02) exist in `gate-catalogue.yaml`. Conditions, waivers and open items are stated and not marked passed.
- **System view:** `docs/architecture/architecture.md` §19 holds context, containers, trust boundaries, data flows, seven text sequences with failure paths, processing locations and rollback.
- **Integration:**
  - Each touchpoint names its connector, pattern, IA-01 row, mock and sandbox. IA-01 lines 24, 28 and 29 do decide "BFF + connector".
  - There is no direct call, which is consistent with NFR-INT-06.
  - CON-10 has a connector specification and a mock built first, and live mode is refused.
  - The deliberate non-use of CON-12 is recorded.
- **Technology and simplicity:**
  - No new package. The Office writer uses `node:zlib` and the alternatives are named in ADR-F027-03.
  - The simplicity table ties every addition to a requirement.
  - Design is no bigger than the spec needs.
- **Threat model (E03):**
  - STRIDE plus LINDDUN is complete across boundaries B1 to B5 and the export-file elements.
  - Every threat has a control, a test and a pass/fail criterion.
  - The viewer's own token is used on every reporting call, and the service-identity refusal is tested (S-01).
  - No browser secret. Mock tokens work only on the mock (S-04, E-05).
  - Authorisation is server-side on every route, with 401, 403 and 429 declared on every operation.
  - The `x-data-class` annotations and `additionalProperties: false` are used throughout.
  - Formula injection in exports is covered (X-01).
- **Residency and cost:** the SYS-008 region is unrecorded, and CON-10 refuses sandbox and live until it is. Run cost is stated as zero with the reason, and LIC-005 is deferred to a named owner.
- **Seed and plant changes:**
  - The seed schema edits and the pack bump are consistent across the plan, data model, CR-F027-08 and the contracts.
  - The working-tree edits since the snapshot (`"properties": true` in the `if/then` branches, the `x-data-class` additions, the seed record layout) are consistent with the contract check.
- **Human-owned files:** none were changed by the run (the catalogue wording and the permission and licence registers are left to their owners and listed).
