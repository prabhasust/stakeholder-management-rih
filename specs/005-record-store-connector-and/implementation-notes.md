# Implementation notes: F-005 Record Store Connector and Data Model

Labels: **Observed** (seen in this run), **Inferred**, **Decision** (a person's), **Proposal** (mine, for the code gate), **Not run**.
Nothing is committed or pushed (`prompts/implement-guardrails.md`). `tasks.md` was changed only to tick boxes.

## Decisions of the product owner recorded for the build (T002)

- **DEC-F005-05** (tasks gate feedback #1). The SYS-006 catalogue entry has no request limit. Story 6 scenario 10 and P-RATE-01 move to F-036. T086 builds the per-user limiter and its unit test with a fixture limit. The catalogue is human-owned and is not edited.
- **DEC-F005-15** (tasks gate feedback #1). The seven vendor facts marked **[Confirm]** in `connector-specification.md` §11a are checked by a person before the first sandbox run. Each stays marked **[Confirm]**; none is treated as confirmed.
- **Code gate feedback #2 and #3** (this run). The access plants are the pack's four CON-08 plants (DEC-F005-16); a seed row names the two mock personas as viewers and RS-09 decides who may read; the seed keeps the pack's real-interface form. The merge `348973a` stays as it is: the F-005 local suite is `startLocalMocks`, F-004's `startLocalSuite` also starts the records mock on port 3443, `loadSeed` takes F-004's options, and credentials that are not `MOCK-TOKEN-` use a `test-only-` prefix.

## Results by phase

**Phases 1 and 2** (T001 to T015). **Observed**: each new test failed before its code and passes now.
- T001: `bdacbb6` and `d08acd0` are ancestors of HEAD. T003: `package.json` pins `yaml`, `ajv` and `ajv-formats`; nothing was installed.
- T005/T009: `ConnectorError` is in `connectors/shared/result.ts`, so `fieldName` and `ruleId` were added there. Additions are options with F-002 defaults: `CircuitBreaker(openPeriod, failureThreshold = 1)`; `RetryOptions.attemptTimeoutMilliseconds`, `.jitter`, `.throttledWhenRetryAfterExceedsBudget`.
- T015: the contract loader is `connectors/shared/openapi-contract.ts` so the connector and the mock share one implementation. This run added `validateDetailed` there (RS-06 and RS-08 need the problem's property name).

**Phase 3, seed and generator** (T016 to T030). **Observed**: `npm run generate` and `npm run validate` run. Pack 2.2.0 holds 82 hub-record items; `sys-006.json` holds them plus 2 fault fixtures. This run the generator also gave each seeded internal person a hub user (`_srih_hubuser_value`), because FR-022 pairs them one to one and RS-06 refuses an internal person without one. That changed `hub-records.ts`, `pack.json`, `canonical-hashes.json`, `answer-key/writing-audit.json` and `seeds/sys-006.json`; all were regenerated, not edited by hand.

**Phase 4 and the mock** (T031 to T039). **Observed**: the records mock, its contract, access rules and description are built; the identity test excludes the two fault fixtures from the expected rows (they are not records).

**US1, connector** (T040 to T056). **Observed**: `connectors/record-store/` (`mapping.ts`, `vendor-errors.ts`, `failure.ts`, `port.ts`, `web-api-client.ts`, `record-store-connector.ts`) and `services/bff/src/records/records-gateway.ts`. `mapping.ts` is the only file with vendor column names (T-MAP-01).

**US2, model rules** (T057 to T070). **Observed**: `mocks/record-store/record-rules.ts` holds RS-01 to RS-08 and RS-11 to RS-13; `access-rules.ts` holds RS-09 and RS-10. `mocks/record-store/SPEC.md` has the rule table.

**US5, faults** (T071 to T077). **Observed**: T071 (throttled save succeeds after the wait, and the always-throttled save gives `throttled`), T073 (the sixth call makes no request) and the success half of T-FLT-01 failed before `write-once.ts` and the retry wiring, and pass after. T072, T074 and T075 (slow, bad data, duplicate, reads) already passed before T077, because the connector made one attempt and checked every reply, so they were **never red** (see "Tests written after the code").

**US6, settings and filter** (T078 to T086). **Observed**: the four test files failed (missing modules, no diagnostic) before `index.ts`, `rate-limiter.ts`, the settings and the diagnostics, and pass after.

**Phase 9** (T087 to T098): results in the sections below.

## Differences from the specification (T084)

Each is a place where the build differs from `connector-specification.md`. **Proposal** unless stated.

1. **Back-off base.** `settings.ts` holds 250 ms, not 500: the F-002 `calculateRetryDelay` doubles the base on the first retry, so 250 gives the specified 500 ms, then 1,000 ms. Jitter adds up to half again.
2. **Breaker counts calls, not attempts.** §6 says 5 consecutive `unavailable` or `timeout`. The breaker counts a call that ended so after its own retries. Any other answer from the store resets it; `throttled` neither counts nor resets.
3. **Writes repeat only after `unavailable` or `throttled`.** A timed-out write is never repeated inside the call (§6, R-06). After a repeat, a 412 reads the record; if it already holds every value sent the call is a success, otherwise `conflict`. Lookup values are not compared (the row shows an id, the write sent an address); a write that sent only lookups is therefore `conflict`, not success. This is a limit, not a hidden case.
4. **412 on create** uses the same check, comparing the values sent, not only "the id is now readable" (§7). A reader of the stored row with the same id and different values would otherwise be called saved.
5. **Version after a write.** The mock sends an `ETag` header on a 204; the connector uses it, and reads the record back if it is absent. The header on a 204 is a **[Confirm]** item for the person who checks the vendor's documentation.
6. **Prohibited fields.** No contract column has the class `prohibited`. A field the table does not declare (such as `governmentId`) is refused as `bad_data` naming the field, before any call (T-DM-01, T-DM-10); §5 says "dropped". A field the table declares but whose class the store is not approved for is dropped and its name goes to the diagnostic (T-DCF-01). T-DCF-01 therefore takes the class `restricted` out of a store approved for six, and checks `security` against the settings, because no writable column holds `security`.
7. **Health** reads one settings row with `odata.maxpagesize=1` rather than a fixed row.
8. **Request limit.** Simulated mode holds a limit labelled simulation-only (1,000 a second, so 500 for each user); sandbox mode refuses to start without `CON08_REQUEST_LIMIT_PER_SECOND` (F-036 supplies it). The limiter is keyed by the user's reference, not the token, so no token is held.
9. **A local throttle** (the limiter) gives `throttled` with the wait and sends no request; the retry loop waits that long like a `Retry-After`.
10. **Throttled test timing.** The mock's `Retry-After` is 30 s by default, equal to the call budget, so a default throttled save ends as `throttled` at once (the "exceeds the remaining budget" rule). The wait-then-succeed test (T-FLT-01) sets the mock's `Retry-After` to 1 s through a new option (`retryAfterSeconds`, with `slowDelayMilliseconds` already there). It uses real, short waits, not fake timers, because the wait crosses a real HTTPS call.
11. **A slow reply the caller gave up on.** The mock does not apply a change whose caller left. The real store may still commit it; this is listed in the mock's "what it leaves out".

## Proposals the code gate confirms

- "Internal only" interaction types (FS-DM-02) are read from the setting `interaction.internalOnlyTypes`, a comma list, since no seeded row holds it.
- The owning team is a fixed id for each scope and sensitivity pair (`00000000-0000-4000-9000-0000000000<scope><sensitivity>`).
- An AI suggestion names its target as `<table>:<id>` and its field by canonical name; its suggested value follows the class of the target field (RS-10).
- `withoutSecuredNulls` (in `mapping.ts`): opinion columns arrive as `null` for a user without the profile, and the column schemas are not nullable, so those nulls are taken out before the contract check. The contract file was not changed.
- The nine FS 5.4 defaults are: roles, group, rating, sentiment, sensitivity, two review periods, stale days and reminders.

## Tests written after the code

T045, T046, T048, T049, T072, T074 and T075, and `tests/unit/records-handoff-notes.test.ts`, were written after the code they test (P10, constitution 1.1.1), so none was red first. Each was then shown able to fail (code gate feedback #4): one behaviour it covers was broken on purpose, the test was run, the code was put back exactly, and the test was run again. No test and no product behaviour was changed; a search of the code afterwards found no trace of any break.

**Observed**, 2026-12-03. Every command is `npm test -- <file>`.

| Test | Behaviour broken (temporarily) | File | Failure seen | Restored |
|---|---|---|---|---|
| T045 `tests/contract/record-store-replies.test.ts` | the mock's error body gains an undeclared property `extra` | `mocks/record-store/reply.ts` | "an error reply fits ODataError": `/error must NOT have additional properties`; 1 failed, 7 passed | 8 passed |
| T046 `tests/integration/record-store-archive.test.ts` | an archive is audited as a change | `mocks/record-store/store.ts` | "lists create, change, archive in order": expected `['create','change','archive']`, received `['create','change','change']`; 1 failed, 3 passed | 4 passed |
| T048 `tests/integration/record-store-conflict.test.ts` | RS-11 (the version check) turned off | `mocks/record-store/record-rules.ts` | expected the second save to be `conflict`, received `false` (it was saved); 1 failed | 1 passed |
| T049 `tests/performance/record-store-search.test.ts` | the first six searches wait 5.2 s | `connectors/record-store/record-store-connector.ts` | the test did not finish: `Test timed out in 5000ms` (the test's own time limit ended it, so the 95-of-100 count was not reached; it failed for the slowness it measures); 1 failed | passes: 100 of 100 within 5 s, slowest 15 ms |
| T072 `tests/integration/record-store-fault-slow.test.ts` | a timed-out save is repeated inside the call | `connectors/record-store/write-once.ts` | "makes one request…": `expected 2547 to be less than 600` (the call took 2.5 s, not one attempt); 1 failed, 2 passed | 3 passed |
| T074 `tests/integration/record-store-fault-content.test.ts` (bad data) | the contract check of a reply does nothing | `connectors/record-store/record-store-connector.ts` | `expected 'success' to be 'failure'` for the malformed list and read; 1 failed, 1 passed | 2 passed |
| T074 (duplicate) | a page keeps a repeated row | same file | "lists each id once": `expected 99 to be 100`; 1 failed, 1 passed | 2 passed |
| T075 `tests/integration/record-store-fault-reads.test.ts` | HTTP 429 mapped to `unavailable`, not `throttled` | `connectors/record-store/vendor-errors.ts` | the throttled case did not finish: `Test timed out in 5000ms` (reads kept retrying); 1 failed, 2 passed. The failure is a time-out, not a wrong category | 3 passed |
| `tests/unit/records-handoff-notes.test.ts` | `T-FLT-02` taken out of the hand-off section of these notes | this file | "lists T-FLT-02": the section does not contain `t-flt-02`; 1 failed, 19 passed | 20 passed |

For T048 this repeats the earlier RS-11 check with the command and failure written down.

## Hand-off: what a person runs in sandbox mode

A person runs these in the UST simulation tenant (a sandbox run); an agent does not. Simulated access results, and the timing results of T-TLS-01 and T-FLT-02, stay labelled early warning.

| Item | Who | Why the simulation cannot show it |
|---|---|---|
| T-PAR-01, the contract suite for parity; a difference is fixed in the mock | A person | The mock copies the contract; only the real service shows a difference |
| Access rules on the real store (row, column, team) | A person | The mock's rules are a copy (NFR-INT-11) |
| Opinion column security | A person | Real column profiles |
| Seven-year audit retention and that audit cannot be edited | A person | NFR-DAT-02 |
| Encryption at rest | A person | A platform property of the real store |
| Real service-protection limits and headroom (P-RATE-01) | F-036 | No limit in the catalogue (DEC-F005-05) |

The seven **[Confirm]** facts of DEC-F005-15, each checked against the vendor's documentation by the person before the first sandbox run:

1. Web API version v9.2 and search v2.0
2. Search request and response shape
3. Audit action codes for create, change, archive
4. The header the service records as the request identifier
5. 404 (not 403) for a read by id of a record the user may not see, and for its audit
6. Service-protection limits per user
7. Associating twice leaves one association

Also **[Confirm]**, added by this build: an `ETag` header on a 204 reply to a save.

## Left to other features

| Item | Carried by | Source |
|---|---|---|
| SIM-CON-09, NFR-INT-12: certification before live | A client environment, G7 | Spec coverage table; no connector goes live here |
| SIM-MCK-02: one mock package on the shared mock host | F-011 | F-002 FR-017 |
| SYN-SEED-06: the assistant mock's seed | F-019 (Assistant connector, CON-11) | Spec coverage table |
| NFR-DAT-05: approved disposal rules | A later feature, none named; no disposal rule exists yet | Spec coverage table |
| NFR-DAT-10: search by meaning | F-028 (its backlog entry does not yet list NFR-DAT-10, P-03) | Q3 decision |
| NFR-PRV-05, DC-10: find, correct and export a person's records | Named by the product owner at the next replanning (Q7, DEC-F005-12) | `review/replanning-items.md` |
| FR-022: keeping the directory pair in step | F-004 (CON-01) and F-009 | FS-DM-09 |
| SYN-CHK-08: the Local pack counts and the 5% tolerance | F-048 | Spec coverage table |
| FS-REG-01: register screens | F-014 | Spec coverage table |
| FR-014 reference rows: "written only by an administrator" | F-006 and F-034 | `data-model.md` §2 |
| P-RATE-01 and Story 6 scenario 10 | F-036 | DEC-F005-05 |
| S-16: rules RS-01 to RS-05, RS-07, RS-13 on the real store | The Dataverse solution feature (DEC-F005-02) | Not provable in simulation |

## Threat model map (T089)

**Security scan**: the repository's scan is `tests/security/foundation-scan.test.ts` (F-001) with `tests/security/records-mock-security.test.ts` and `record-store-boundary.test.ts`. **Observed** passing in the final run below.

| Threat | Test | Result |
|---|---|---|
| S-01 | T-ID-01 (`record-store-identity.test.ts`) | Observed pass |
| S-02 | T-MCK-04 (`records-mock-security.test.ts`) | Observed pass |
| S-03 | T-TLS-01 (`records-mock-security.test.ts`), T-TLS-02 (`record-store-settings.test.ts`) | Observed pass |
| S-04 | T-CON-01 (`record-store-conflict.test.ts`) | Observed pass |
| S-05 | T-FLT-01, T-FLT-02 | Observed pass |
| S-06 | T-ARC-01 | Observed pass |
| S-07 | T-ACC-01, T-ACC-02, T-ACC-05, T-ACC-06, T-OPS-04 | Observed pass |
| S-08 | T-SCP-02 to T-SCP-05 | Observed pass |
| S-09 | T-ACC-03 | Observed pass |
| S-10 | T-MCK-06, and the log scan in T-RID-01 | Observed pass |
| S-11 | T-DCF-01 | Observed pass (with difference 6) |
| S-12 | T-FLT-01, T-FLT-03 | Observed pass |
| S-13 | T-FLT-04 | Observed pass |
| S-14 | T-SEC-01 (`record-store-boundary.test.ts`) | Observed pass |
| S-15 | T-MODE-02 | Observed pass |
| S-16 | none: the real store's rules are not provable in simulation | **Not provable in simulation; not marked met** |
| S-17 | T-CTR-01 | Observed pass |
| S-18 | T-SCP-06, T-SCP-07 and `record-scope-no-change.test.ts` | Observed pass |
| L-01 | T-SCP-04 | Observed pass |
| L-02 | T-ACC-01 (search route) | Observed pass |
| L-03 | T-ARC-01 and the diagnostic scan in T-RID-01 | Observed pass |
| L-04 | T-ACC-02, T-ACC-05, T-ACC-06 | Observed pass |
| L-05 | T-ACC-03 | Observed pass |
| L-06 | T-DM-10 | Observed pass |
| L-07 | T-SEED-08 and the F-003 safety tests | Observed pass |
| L-08 | T-KEY-02 | Observed pass |

## NFR verification results (T090)

All simulated results are **early warning**, not evidence of the real store (NFR-INT-11).

| NFR | Result | Label |
|---|---|---|
| NFR-001 | P-SRCH-01: 100 of 100 keyword searches within 5 s, slowest 14 ms. Real evidence at year-3 volumes is F-036 | Observed, early warning |
| NFR-002 | T-TLS-01 (mock accepts TLS 1.2 and higher, refuses 1.1) and T-TLS-02 (the connector gets no handshake from a TLS 1.1 server) pass; http is refused. Encryption at rest is for the sandbox run | Observed (transit); at rest Not run |
| NFR-003 | Limiter unit test passes (5 of 10 a second for each user, a usage report at 50%). P-RATE-01 moved to F-036 | Observed (limiter); P-RATE-01 not run by decision |
| NFR-004 | T-OFF-01 passes: 40 files of the F-005 suite pass with every non-loopback connection refused; T-STR-01 is in that run | Observed |
| NFR-INT-03 | T-FLT-01 to T-FLT-07 pass | Observed |
| NFR-INT-05 | T-MODE-01, T-MODE-02 pass | Observed |
| NFR-INT-08, NFR-ARC-02 | T-DCF-01, T-LOC-01 pass; `check_residency.py` passed (0 region problems; 12 other systems have no location recorded, none is SYS-006) | Observed |
| NFR-INT-10 | T-SEC-01 passes | Observed; release contents are G7 |
| NFR-INT-11 | Every access result in this feature is a simulated result and is labelled early warning | Inferred |
| NFR-DAT-01, NFR-DAT-02 | T-ARC-01 passes on the mock; retention and immutability on the real store | Observed (mock); real Not run |
| NFR-DAT-06 | T-DM-11, T-DM-12 pass | Observed |
| NFR-PRV-02, NFR-PRV-04 | T-DM-10, T-ACC-03 pass | Observed, early warning |
| NFR-SEC-D03 | T-SCP-01 to T-SCP-07, T-SEED-02 pass | Observed |
| NFR-SEC-D07 | T-SEED-08 and the F-003 safety tests pass | Observed |
| NFR-CAP-03 | T-DM-07 passes | Observed |
| NFR-RF-01 | T-ACC-01 and T-CAN-01 (`records-canary.test.ts`) pass | Observed, early warning |

## Contract lint (T091)

**Not run.** Spectral is not installed in `node_modules` (`ls node_modules/.bin` shows none) and installing it is a new dependency, which needs an ADR and a change request. The contract file was not changed. The vendor-convention exceptions listed in the contract header stand.

## Quickstart validation (T096)

| Step | Result |
|---|---|
| `npm ci` | **Not run**: it would reinstall `node_modules` and no dependency changed; `package.json` and the lock file are unchanged |
| `npm run build` | **Run**, exit 0: `foundation: all placeholders build-accepted` |
| `npm run lint` | **Run**, exit 0 |
| `npm run type-check` | **Run**, exit 0 |
| `npm test` | **Run**, exit 0: 316 files, 2,201 tests (run twice in a row; an earlier run with the offline test using every worker made `proxy-log.test.ts` time out once, so the offline run is now limited to two workers) |
| `npm run generate` | **Run** earlier in this session (it rewrote the generated files listed above) |
| `npm run validate` | **Run**, exit 0: `Pack validation passed; showcase remains pending` |
| `npm run start:local -- --smoke` | **Run**, exit 0: `smoke seeds=24 ... result=success`. The full `npm run start:local` runs until stopped, so it was **Not run** as a long process; `records-mock-start.test.ts` starts every mock including the records mock and passes |
| `check_residency.py` | **Run**: `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)` (none is SYS-006) |
| `check_graph_scopes.py` | **Run**: `GRAPH SCOPE CHECK PASSED: 0 problem(s)` |
| `check_traceability.py --feature 005 --stage implement` | **Run**: `TRACEABILITY PASSED`; written to `traceability.md` |

## Plan documents updated

- `docs/architecture/architecture.md`: the seed version in the container drawing (2.1.0 to 2.2.0), the failure path of sequence 1 (a repeat after `unavailable`, never after a timeout), and the breaker text of sequence 5. ADR-001 to ADR-004 statuses are unchanged by the build.
- `mocks/record-store/SPEC.md`, `connectors/record-store/SPEC.md`: pointers.
- `docs/runbook-f005.md`, `docs/release-notes/F-005.md`: new drafts.
- Stale approvals: G3 and G4 may report STALE because `tasks.md` was ticked and the files above were updated; a person re-approves them at the code gate (AGENTS.md).

## How to read this change

Read in this order. Each file has a header that says why it exists.

1. **The rules, in words**: `specs/005-record-store-connector-and/data-model.md` §5 (RS-01 to RS-13) and `mocks/record-store/SPEC.md`.
2. **The shared contract**: `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (read only). Both the connector and the mock read it.
3. **The model**: `packages/canonical-model/`: one type for each of 25 tables, with no Dataverse name in it.
4. **The mock**: `mocks/record-store/server.ts` (routes, fault mode, who the caller is), then `access-rules.ts` (RS-09, RS-10: who may see what), then `record-rules.ts` (RS-01 to RS-08, RS-11 to RS-13: what a save may hold), then `operations.ts`, `store.ts`, `columns.ts`.
5. **The connector**: `connectors/record-store/port.ts` (what callers may do), `mapping.ts` (the only place Dataverse names appear), `vendor-errors.ts` (reply status to category), `web-api-client.ts` (one HTTPS request), `write-once.ts` (when a save may repeat), `record-store-connector.ts` (the operations, the retry loop, the breaker, the diagnostics), `settings.ts` and `index.ts` (limits, classes, and the only place the mode is read).
6. **The gateway**: `services/bff/src/records/records-gateway.ts`. It binds the signed-in user and the request id; it adds no route.
7. **The shared pieces**: `connectors/shared/rate-limiter.ts` (new), and the small additions to `retry.ts`, `circuit-breaker.ts`, `result.ts` and `openapi-contract.ts`.
8. **The data**: `data/synthetic/hub-records.ts` and the regenerated files under `data/synthetic/generated/` and `seeds/`. Do not read these by hand; run `npm run generate`.
9. **The tests**: `tests/integration/record-*.test.ts` (behaviour through the connector), `tests/contract/` (reply shapes), `tests/unit/` (mapping, rules, limiter, settings), `tests/support/` (the harness, samples, the network blocker).

In plain words: a person's request reaches the gateway with their own token and a request id. The connector checks they are signed in, drops any field the store may not receive, makes one HTTPS call as that user, checks the reply against the contract and returns a result. If the store is throttled or unavailable it waits and repeats within 30 seconds, never repeating a save that timed out, and stops calling for 30 seconds after five failed calls. The mock answers the same way the real store should, so the connector can be tested with no tenant.

Glossary names used: stakeholder, organisation, person, interaction, commitment, issue, risk, position, link, role (held on the link, never on the person; D2), scope, sensitivity, owning team, archive.

## Tests added after their code, by name

`tests/unit/records-handoff-notes.test.ts` was written before these notes existed but was not run until the notes were written, so it was not red first. T045, T046, T048, T049, T072, T074 and T075 were also written after their code. All eight were shown able to fail; see "Tests written after the code" for the command and failure of each.

## Decisions for the code gate

**Decision** (product owner, accepted as built under WVR-001, 2026-12-03, in code gate feedback #4):

1. The 11 differences from the connector specification (T084), listed in "Differences from the specification", stand as built.
2. The five Proposals listed in "Proposals the code gate confirms" stand as built.
3. The `ETag` header on a 204 stays a **[Confirm]** item for the person who runs sandbox mode. The connector reads the record back when the header is absent, so a store that omits it does not break a save.
