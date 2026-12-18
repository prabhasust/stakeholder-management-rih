# Independent review: plan gate

Blocking findings: 2

Pass: 2. Verdict: **Not ready**. B1 to B8 are fixed in the design. One blocker waits on a person (OI-01, with a test design that it will break). The other comes from combining two of the fixes.

**Spec changes since G2** (the G2 check fails only as STALE for `spec.md`, as expected). `checklists/spec-changes.md` lists them:
- Rows 1 to 5 are unchanged since pass 1.
- Rows 6 to 12 are new and apply the plan-gate decisions:
  - ring-fenced records are never sent;
  - a load or push is an export, with the export right, a log entry and the bulk alert;
  - a record holding an opinion value is left out whole;
  - a push is a full snapshot;
  - US3-7 is now a refusal;
  - the answer key holds a content checksum.

## Blocking

- **N1. OI-01 is still open, and the tests are written for it staying open.**
  - `integration-catalogue.yaml` still has `data_classes: []` and `residency: "<must be Australia>"` for SYS-016, SYS-025 and SYS-026. Your decision (`plan-feedback-1.md`) is that this gate does not pass until OI-01 is recorded.
  - Recording it as the G3 pack recommends makes all three connectors `ready`. T-BLK-01, T-DB-08, T-RP-06 and `quickstart.md` step 5 then fail, because they expect `blocked` from the real catalogue through the started system.
  - `checklists/open-items.md` says T-BLK-01 would read a test catalogue with an empty list instead. No design provides this. The only override is `catalogueRecordForTest`, and T-BLK-03 says the system definition never passes it.

  Fix:
  1. A person records OI-01.
  2. In the same revision, say how a test gives the started system an empty-list target.
  3. Update T-BLK-01, T-DB-08, T-RP-06, T-BLK-03, quickstart step 5, DEC-F042-10, `data-model.md` §1 ("Today it is `blocked`") and the "catalogue as it stands" wording in US1-7, US2-8 and US3-6.

- **N2. A person with only the "own" export right can replace the executive report with just their own rows.**
  - Where: `data-model.md` §5 steps 1 to 4, `wider-backend-ports.md` §5 "Push", ADR-F042-02.
  - An engager cleared to Network General passes the audience check, because they can see it and a role grants `export` (`role-rights.ts`: `on("business", "own")`).
  - The export right then removes every record they are not responsible for. With one own record left, the full snapshot replaces `DS-EXEC-001` with one row. The report's other rows are deleted and nothing says it is partial.
  - Threat T-05 says the dataset "equals the current audience rows", which is then false. No test covers this case; T-EXP-02 covers a load only.

  Fix (the more restrictive option, for you to confirm): refuse the push, log it and make no call when the export right removes any record inside the report's audience. The gateway needs the removed records, or their count inside the audience; `ExportRead.notExportableCount` is counted before the audience filter. Add the test and update FR-009 and T-05. The alternative is to accept partial reports and record that decision.

## Worth fixing

All of these are in text the fixes changed.

- `test-strategy.md` T-WH-11: "made unreadable to the requester ... counts them in `notReadableCount`" cannot happen as written. The record store mock leaves a record the caller cannot see out of the change feed (`mocks/record-store/operations.ts:102-113`), so the count stays 0. Make the record unreadable between the feed and the read, for example by injecting `not_found` on that one `readRecord`.
- `test-strategy.md` T-EXP-02 and T-KEY-02: `CT-WH-LOAD-OWN` loads a commitment that the test creates at run time. The generator cannot put its id or checksum in `export-expectations.json`, yet T-KEY-02 requires an entry for every `CT-WH-` test. Exempt this test, or seed the owned record.
- `ring-fencing-residency.md` RF-F042-04: the residual risk names records later archived, restricted or ring-fenced. It omits a record that later gains an opinion value, whose earlier row also stays in the warehouse.
- Contract lint: still not run, although the feedback asked for it before returning. `plan.md` and the pack say so honestly. Run quickstart step 9a before approving, or accept CI at G5.

## Earlier findings

| Finding | State |
|---|---|
| B1 second read | Fixed (see the T-WH-11 note) |
| B2 export right and logging | Fixed for loads and pushes (N2 is a new effect on pushes) |
| B3 routing ids | Fixed: R12 to R14 are unused; R10 and R11 stay |
| B4 contract types | Fixed: both export contracts match the canonical schemas |
| B5 checksum | Fixed |
| B6 opinion plants | Fixed: the whole record is left out |
| B7 push wipes the report | Fixed for changes-only and empty pushes (see N2) |
| B8 duplicate mode | Fixed |
| Token audience and source; rate limits; port limits and breaker signal | Fixed |
| Load size edges; reconciliation record; `madeBy`; record ids | Fixed |
| Ring-fenced class; residual risks | Decided and applied; fixed (one omission above) |
| 403, health path, answer shape; residency strings; P3 wording | Fixed |
| Contract parse and lint | Parse reported passed (not re-run here); lint **not fixed** |

## Assumed and proposed defaults you confirm at this gate

| Item | Default |
|---|---|
| A-02, A-03, P-01 to P-06, DEC-F042-02 to -22 | Accepted at plan feedback, as changed |
| DEC-F042-23 | `madeBy` not mapped |
| DEC-F042-24 | Reconciliation line kept seven years once hosted |
| DEC-F042-25 | A requester who cannot read a table's opinion fields sends no row of that table |
| CR-F042-01 to 03 | Generator and routing change; new routes and ports; export reads in F-006 |

**Effect of DEC-F042-25 and the opinion rule, to accept knowingly**: an executive's load holds no interaction, and the design reports 154 of 201 seeded interaction rows holding a sentiment, so most interactions are never loaded by anyone.

Also open: WVR-PERF-01 is not yet recorded in `governance/decisions/`.

## Checked and found sound

- The baseline hash check passes. The only file under `governance/` changed in the working tree is the G3 pack.
- The export design matches the merged code it relies on:
  - `executive` holds the export right, so the executive load and push tests can run;
  - `listChangesSince` without a token reads from the start, and an archived record comes back with version `""`;
  - the `mass_export` rule reads `rows` and alerts only above the threshold.
- Export entries are written before the first request and are never held. A failed second read or snapshot page sends nothing.
- Ring-fenced, restricted and opinion rules are the same in the data model, connector specifications, mock rules, seed profile, threat model and spec.
- Each target has its own token audience. No service identity, Graph scope, package, hub store or direct browser call is added.
- Architecture §15 sequences S1 to S3 show the new read, log and failure paths.

Not run: build, tests, contract parse, Spectral lint, residency and Graph scope scripts. The findings come from reading the design files and the merged code.
