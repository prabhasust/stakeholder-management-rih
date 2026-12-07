# Independent review: plan gate

Blocking findings: 8

Pass: 1. Followed E02 and E03 and the "Plan and checklist" list of `prompts/author-self-check.md`. Verdict: **Not ready**.

**Spec changes since G2** (G2 is STALE for `spec.md`, as expected; approving G3 re-approves it). I compared it with the approved version `497fee7cf753`. The changes match `checklists/spec-changes.md`:
- the executive's clearance line in Clarifications;
- US1-3 and SC-003 (the connector's own filter is also tested as the restricted-cleared executive and with plants given directly);
- US3-2 (plants given directly to CON-26);
- US4-17 and FR-028 (pack version is read when implement starts, 2.10.0 to 2.11.0).

## Blocking

- **B1. The change feed does not return the records the gateways need.** `contracts/wider-backend-ports.md` §5, `research.md` R-01, ADR-F042-02 and `architecture.md` §15.4 S1 and S3 build loads and pushes from `listChangesSince`, then apply `canSee` and map fields. The merged connector selects only the id column (`connectors/record-store/record-store-connector.ts:417-436`, `selectOf(table, [])` in `mapping.ts:335`). Each entry has an id and a version, with no scope, sensitivity or fields. As designed, `canSee` refuses every record and loads are empty. The existing `changesSince` (`services/bff/src/access/access-reads.ts:118`) reads each record again for this reason. Fix: design the second read (one `readRecord` per id, or paged `listRecords` with named fields). Say what happens to removed and archived entries (version `""`) and to a record that fails to read, and update the sequences.

- **B2. Loads and pushes skip the export right and export logging.** The design calls these exports (`ring-fencing-residency.md` §1) but checks only `canSee`, reads through the raw record store port and writes no access log entry.
  - This misses FS-ACC-02 (export is granted separately), FS-ACC-08 (every export and every restricted read is logged with user, time and record), NFR-SEC-L01, SC-26, NFR-SEC-D05 and DS-19 (export rights, logging, alert above 500 rows).
  - An engager, whose export right is "own" only (`packages/access-model/role-rights.ts:37`), could load everything they can view.
  - `exec-R` loads would read restricted records with no log.
  - The threat model has no threat or test for any of this.

  Fix: go through F-006's access path (`decideAction(…, "export", …)` and the logged read, as `exportRows` does at `access-reads.ts:148`). Fail closed if the log cannot be written, decide the bulk alert, and add tests. If a person decides that a warehouse load or report push is not an "export", record that decision with the baseline IDs.

- **B3. The new routing rule ids are already taken.** `data-model.md` §8, `research.md` R-12, ADR-F042-04 and CR-F042-01 add "new" rules R10, R11 and R12. `data/synthetic/config/seed-routing.json:9-10` already has R10 (organisations, people, risks and more to SYS-006) and R11 (audit events to SYS-010). Replacing them would empty most of the system of record seed and the audit seed. The rule shape (`derive-seeds.ts:12`) also has no scope filter and takes only one sensitivity value, and the new rules need both. Fix: use unused ids, say that R10 and R11 stay, and add the rule-shape change to CR-F042-01.

- **B4. The export contracts contradict the canonical model.**
  - `data-warehouse.openapi.yaml` (`RowFields`) and `reporting-tool.openapi.yaml` (`ReportRowFields`) declare `likelihood`, `consequence` and `rating` as strings. `risk.schema.json` has integers, and `rating` may be null.
  - Both declare `escalatedOn` as `date`. The model has `date-time`.

  Every load or push that holds a risk would be refused 400, or the connector would convert values with no stated rule. Fix: copy the types, nullability and limits from the canonical schemas, and have T-MAP-01 compare them, not only the classes.

- **B5. The answer key cannot hold the expected load checksum as designed.** `loadChecksum` covers whole rows (`research.md` R-07).
  - Rows carry `loadTime`, taken from the clock at run time.
  - They also carry `occurredAt`, `dueDate` and `escalatedOn`, which the record store mock shifts by the days between pack day T and today (`mocks/record-store/store.ts:106-111, 160`).

  A checksum computed by the generator will not match, so T-WH-01, FR-029 and US5-2 fail. Fix: define the checksum, or a second answer-key checksum, over values that do not change between runs (for example ids, scope and sensitivity). Alternatively, state how every load test pins both clocks while still running through the started system. Note that DS-14 reconciliation must still detect changed content.

- **B6. The opinion-field filter plants cannot pass their tests.** Two of the four plants per target are General-level records with an opinion field (`data/synthetic/test-plants.ts:196-225`). The connector (ports §2) drops the field and sends the row. T-WH-03 and T-RP-02 require "0 plants received", and WM-03 marks any received `mustExclude` row. The test then fails, or the implementer adds plant-specific logic to the connector. Fix: choose one rule and write it into the data model, mock rules and tests. The likely one is that a restricted plant's row is never received, and an opinion plant's field and value are never received. If the whole row must be excluded (US1-3 "none of them is received"), give the connector a stated rule that does it.

- **B7. An incremental push wipes the report.** `pushReport` takes a `changePoint` and returns `nextChangePoint` (ports §5, `data-model.md` §5), while a push replaces the whole dataset (DEC-F042-17). A second push using that point sends only changed records and deletes all the others. Separately, when no record is left the gateway makes no call. Rows that have since become restricted or left the audience then stay in the report. Fix: make a push always a full snapshot (remove `changePoint` from the push), or upsert with explicit removals. Say when an empty push empties the dataset: a requester who may see the audience but finds no rows is different from one who may see nothing (US3-7).

- **B8. The warehouse duplicate mode contradicts US6-5.** US6-5 says that in duplicate mode "a load holds one row per source record". `data-model.md` §7 and the warehouse mock specification §5 make the mock hold the last row twice. T-FLT-05 asserts both "one row per source record" and "the mock's extra row". Fix: in duplicate mode, deliver or answer the same item twice and keep one row per `(loadId, sourceRecordId)`. Force the reconciliation failure for T-WH-04 with a separate test-only run setting.

## Worth fixing

- **Mock tokens, audience** (`research.md` R-05, WM-01): the design cites the assistant mock's pattern but drops its `aud` check (`mocks/assistant/rules.ts:36`). `verifyMockToken` says each caller must judge the audience. As written, the user's hub sign-in token is passed to the database and accepted. Give each target its own audience and test the refusal.
- **Mock tokens, source**: the record store mock accepts only its own run-bound token, and the new mocks accept only identity-mock tokens. Say where the started system gets each one (`recordsToken` and a `tokenFor` per target, as the assistant and Outlook paths do).
- **Own rate limit** (`data-model.md` §6): the default of 10 a minute allows 5 calls per user. Reading `sites` (240 rows, 5 pages) and then `projects` is throttled, in T-DB-01 and in a running system. In T-DB-04, the limiter and breaker answer most of the 20 requests, so the "about 25 s" estimate and what it measures are wrong. State the limit each test and the started system use.
- **Port gaps** (ports §3 and §5): there is no way to tell CON-25 "one attempt, 1,000 ms". An outer `withTimeout` leaves the connector retrying after the answer has gone. A gateway also cannot tell that the breaker has just opened, so T-FLT-03's single `flow.failed` has no source.
- **Load size edges**: `LoadRequest.rows` has `minItems: 1`, and S1 has no "nothing to send" path, which is the normal result when nothing has changed. More than 5,000 records refuses the load with no way to split it.
- **Reconciliation record** (DEC-F042-07, FR-002, FR-004): `createPayloadFreeDiagnostic` (`connectors/shared/request-context.ts:29`) has no field for load id, counts or checksum, and the plan says F-002 is unchanged. Name the log entry, where it is written and how long it is kept.
- **DEC-F042-23 rests on a wrong fact**: `madeBy` is the enum `client` or `stakeholder` (`commitment.schema.json:12`), not a person's name. Correct `data-model.md` §3.2 and threat P-I1 before the compliance owner decides. `privacy-assessment.md` §2 also says "names are not mapped", but `responsiblePerson` and `escalatedTo` are mapped (and sent if approved).
- **Record identifiers**: the record store uses ids such as `5eed0003-…`, while pack items are `INT-001`. State that `sourceRecordId` in the seeds and answer key is the record store id. WM-03 marks, T-SEED-08 and `export-expectations.json` depend on it.
- **Ring-fenced class, for the compliance owner to confirm**: the data classification standard defines `restricted` to include any record "in a ring-fenced scope", and says it is not sent to a connector target. The spec's data table says the same. Loads send Retail-facing rows (Q4, FR-026), and the generator treats retail-facing as ring-fenced (`test-plants.ts:131-133`). Record why these rows are not `restricted`, or raise it as a conflict (G02).
- **Residual risks missing from `ring-fencing-residency.md`**:
  - a record later archived or made restricted stays in the warehouse from earlier loads;
  - a commitment's `sourceInteraction` id can point to an interaction the requester or audience may not see.
- **Contract and document consistency**:
  - the database and reporting contracts declare no 403;
  - connector `health` calls `/_srih/status`, which is in no contract, while T-MCK-01 expects 404 for anything outside the contract, and a real target has no such path;
  - `research.md:168` gives `incomplete` with `rows`, but the contract forbids them.
- **Readiness parsing**: say which catalogue `residency` strings count as Australia. SYS-006 uses "Australia geography (NFR-ARC-02)", so an exact match would keep a target blocked after OI-01.
- **Constitution Check, P3** (`plan.md:90`): "PASS (reviewed by E06)" reads as a review already done. No E06 has run.

**Assumed and proposed defaults the approver confirms at this gate**

| Item | Default |
|---|---|
| A-02, A-03 | Sites at suburb or facility level; retired rows returned and marked; unknown cursor means "incomplete" |
| A-04 to A-09 | Already confirmed at G2 |
| P-01 to P-04 | No recorded location means blocked; one minor pack bump; test-only rate limit; three ring-fence doors |
| P-05, P-06 | 1.5 s answer with a 1 s database limit; opinion never sent |
| DEC-F042-02 to 23 | As the plan's register (see B2, B5, B7 and the DEC-F042-07 and 23 notes above) |

Also for the approver:
- OI-01 is still open, although the G2 note said "due before G3". The connectors fail closed, so it does not block the build.
- WVR-PERF-01 is not recorded in `governance/decisions/`.
- Contract parsing and lint have not been run.

## Checked and found sound

- The baseline hash check passes (`check_gate.py --baseline`). Against `0978795`, the only changes under `governance/` are the G2 approval record and G2 pack. `AGENTS.md`, `CLAUDE.md`, `.github/` and `prompts/` are unchanged.
- The requirement-to-design map covers FR-001 to FR-030, FR-007a and FR-007b. The Constitution Check lists P1 to P20, and P5 is honestly marked not run.
- Fail closed while `data_classes: []` agrees with the catalogue as it stands, and the test-only record is limited to tests.
- No service identity, Graph scope, package, hub store or direct browser call is added. Live is refused, and sandbox is refused where none exists.
- The reference route filters every row on the server, with a test that switches the mock's own filter off. Named queries refuse free text at three layers.
- Three ADRs with options cover the new interfaces and structure; ADR-F042-04 covers the pack change (but see B3).
- Architecture §15 has context, boundaries and five sequences with failure paths (S1 and S3 need B1 and B7 applied).
- Processing locations, zero run cost with its reason, cost owner and rollback are stated.

Not run: build, tests, contract parse or lint, residency and Graph scope scripts. The findings come from reading the design files and the merged code.
