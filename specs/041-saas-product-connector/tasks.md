# Tasks: SaaS Product Connector

**Input**: Design documents under `specs/041-saas-product-connector/`: `spec.md`, `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `nfr-verification-plan.md`, `threat-model.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `connector-specifications/CON-23.md`, `mock-specifications/saas-mock.md`, `contracts/`, `architecture/ADR-F041-01` to `ADR-F041-04`.

**Prerequisites**: G3 valid (**Observed**: `python3 governance/scripts/check_gate.py --feature 041-saas-product-connector --gate G3` printed `GATE CHECK PASSED` on 2026-12-08, waiver WVR-001 in force). The G3 record carries the five "worth fixing" items of plan review pass 2 into this list: T003 writes them into the plan documents; T016, T023, T033 and T041 prove them.

**Tests**: Included. A test is written and seen failing before the code that makes it pass (P10). A test asserts what a caller observes: a status and body, a refusal, a count, a log line, an alert, an entry in the mock's received-fields record. Test IDs (`T-…`) are those of `test-strategy.md`; that file's row is the pass and fail rule. Expected values come from the answer key or the contracts, never from what the code returns. Each first failing run is recorded in `S/implementation-notes.md` ("First failing run" table). **Regression guards**: a test of something already true cannot fail first. These are T-CTR-00, T-SEED-08, T-KEY-02, T-SEC-01, T-WEB-01, T-MODE-01, T-TLS-01 (for parts already served over TLS), T-SEND-03 and T-OFF-01. Each is recorded as `regression guard` with one mutation that makes it fail (named in its task, run once, reverted). Every test file names the spec IDs of its task in its header, so the traceability check at implement finds them.

**Size**: 49 tasks is over the 40-task limit. **Decision** (product owner, tasks feedback 1): F-041 stays one feature, because a split would leave a connector with no send-back, held-aside or webhook path; the size is accepted at G4.

**Labels**: **Source** (spec or plan ID), **Decision** (a person's), **Proposal**, **Observed** (checked in this checkout).

## Format: `- [ ] T### [P?] [US#?] [IDs] Description — files (test: ID)`

- **[P]**: can run in parallel (different files, no unfinished dependency).
- **[US#]**: the user story the task serves (user-story phases only).
- One task per commit; message `T### [FR-###] short summary`. `tasks.md` is changed only by ticking boxes; anything else goes in `S/implementation-notes.md`.
- Paths are from the repository root; `S/` means `specs/041-saas-product-connector/`; `S12/` means `specs/012-background-service-and-scheduled/`.
- **No task writes a human-owned file**: nothing under `governance/`, `.github/`, `prompts/`, `.specify/memory/`, and not `AGENTS.md`, `CLAUDE.md`, `.dependency-cruiser.cjs`, `.gitleaks.toml` or `.spectral.yaml`. No CI workflow is needed; if one is, it goes under `pipeline/proposed/` with a hand-off note. **No task edits `S/spec.md`.**
- No new package (plan, Technical Context). Simulated mode only; synthetic data only.

## Build order and why it differs from priority order

Stories 1, 2 and 4 are P1, 3 and 5 are P2, 6 is P3. The phases follow the build dependency: the SaaS seed and mock come first (US4: the connector cannot be built before its mock, CF-17), then the answer key every later test reads (US5), then send and read (US1), the webhook (US2), failure handling (US3) and modes and telemetry (US6). Each phase builds only what its own story needs, so the next story's tests can fail first.

**The pack version is raised last (T045), not first.** Raising it changes two directory seeds, and the system then refuses to start until a person writes two review records (this stopped F-028, `governance/stops/2026-12-07-F-028-pack-version-review-records.md`). Until T045 the new SaaS content is generated at the base version, so no earlier task waits on a person.

## Required task types (preset addendum)

| Type | Where | Note |
|---|---|---|
| Contract files and contract tests before code | T002, T003, T008, T028 | The contracts exist in `S/contracts/` |
| Unit tests, then the code | every phase | |
| Access tests: grant and refusal; new surface in the ring-fencing pack | T008, T016, T018, T022, T023, T028, T032, T033, T041 | The webhook door joins F-043's probe |
| Mock service and seed before the connector | T006 to T013, before T018 | |
| Connector in simulated mode: specification, mapping, contract, five fault modes, data class filter | T018, T019, T035, T036, T047 | Specification: `S/connector-specifications/CON-23.md` |
| Note of what a person runs in sandbox mode | T048 | No sandbox exists (SIM Q11) |
| Accessibility checks | Not applicable | F-041 adds no screen (F-047 does) |
| Observability: correlation id, logs, metrics, alerts | T023, T028, T039, T043 | |
| Security: threat-model controls and tests; scans | T046 | |
| Residency check | T046 | |
| Performance test for each budget | T012 (mock ready in 5 minutes), T035 (time limits, rate limit) | No long speed run (WVR-PERF-01); headroom is F-036 |
| Infrastructure code | Not applicable | Nothing is deployed; no cloud resource changes |
| Documents and diagrams | T010, T019, T047, T048 | ADRs written at plan |

---

## Phase 1: Setup

- [x] T001 [FR-022, NFR-003, NFR-INT-09] Check stop conditions and record base values in a new `S/implementation-notes.md` (start its "First failing run" table and "Plan documents updated" list). Read, do not copy: `packVersion` in `data/synthetic/config/pack.json` (**Observed** `2.10.0`); the number of files in `data/synthetic/seeds/`; run `npm ci`, `npm run build`, `lint`, `type-check`, `test`, `generate`, `validate`, `reconcile`, `probe` on the base. **Expected failure**: `tests/contract/served-contracts.test.ts` fails because three F-041 contracts are unlisted (**Observed** 2026-12-08); T002 fixes it. Any other failure: stop with a G01 note. Look in `governance/decisions/DECISIONS.md` of this checkout for DEC-F041-OI01, DEC-F041-OI02, DEC-F041-REG and DEC-F041-DC02 (**Source**: tasks feedback 1 says they are recorded in the main checkout; do not read it). If they have reached this branch, compare the plan with each and stop if one contradicts it (data classes, location or the linked stakeholder reference). If not, record that, cite the notes of `governance/approvals/041-saas-product-connector/G3.yaml`, carry on, and look again at T049 — `S/implementation-notes.md` (test: the base `npm test` run shows only the expected failure)
- [x] T002 [FR-016, NFR-003, SIM-CON-03] T-CTR-00 (regression guard; mutation: break one `$ref` in a temporary copy): the three OpenAPI files load with F-002 `loadOpenApiContract` and `sys-017-seed.schema.json` compiles with Ajv 2020. Then list the contracts: the product slice in `EXCLUDED_CONTRACTS` ("Vendor interface"); the webhook and BFF contracts there too, each with the reason "not served until T029" and "not served until T042". Run Spectral only if already installed; otherwise record `not run` for T049 — `tests/contract/saas-contracts.test.ts`, `scripts/local-system/served-contracts.ts` (test: T-CTR-00; `served-contracts.test.ts` goes from failing to passing)
- [x] T003 [FR-010, FR-013, FR-014, FR-016] Write the five items carried from plan review pass 2 into the plan documents, and list each file in "Plan documents updated": (1) `RecordOffer.customFields` in the product contract: the class is set per value (data-model §3), `public` is only the floor; (2) data-model §3 step 4(c): `source.sensitivity` `sensitive` raises every field to at least `sensitive`; a ring-fenced scope setting that cannot be read, or a source sensitivity that is not a known value, raises every field to `restricted` (P7; T-DCF-04 already says both); (3) `saas-ports.md`: the backend and the background service share one connector instance in the started system; (4) BFF contract `/changes`: a disabled connector or a product `404` or `409` answers `503 unavailable`; (5) data-model §7.2: the probe plan file holds the backend address, certificate path, webhook address and a hub administrator token (a test route runs only after the token check), and the adapter returns "not tested" when a call fails. Note for G5 that the DC-02 approval must name `customFields` — `S/contracts/saas-product.openapi.yaml`, `S/contracts/saas-bff.openapi.yaml`, `S/contracts/saas-ports.md`, `S/data-model.md`, `S/implementation-notes.md` (test: T-CTR-00 still passes)

**Checkpoint**: base is green; plan documents hold the carried items.

---

## Phase 2: Foundational (blocks every story)

- [x] T004 [FR-007, FR-008, FR-012] Failing unit tests for the stores and the product source reader: `putOnce` returns `stored` then `already_stored` and `count()` stays 1; `record` returns `recorded` then `already_recorded`; `latestFor` returns only the `processed` outcome with the latest `changedAt`; `listPending` returns `pending` requests only; the refusing reader answers `not_found` for any item and user — `tests/unit/saas-domain-stores.test.ts` (test: this file)
- [x] T005 [FR-007, FR-008, FR-012] Create the shared module: types of data-model §1, §2, §4, §5 (state and result spellings exactly, including `not found`), the ports of `saas-ports.md`, in-memory adapters and the refusing source reader; it imports no connector, mock or service — `packages/saas-domain/types.ts`, `ports.ts`, `in-memory-stores.ts`, `refusing-source-reader.ts` (test: T004 passes)

---

## Phase 3: User Story 4 — SaaS seed and mock (P1)

**Goal**: a seeded SaaS mock that starts with every other mock and sends signed and faulty webhooks.
**Independent test**: start the mocks with no network; read records; make the mock send each delivery kind; reset.

- [x] T006 [US4] [FR-021, FR-022, FR-024, SYN-SEED-01, SYN-SEED-02, SYN-SEED-03, SYN-SEED-05, SYN-SEED-06, SYN-EXT-01, SYN-EXT-02, SYN-EXT-03, SYN-EXT-04, SYN-EXT-05, SYN-CHK-15, SYN-CHK-16, SYN-CHK-17, SYN-CHK-18, SYN-CHK-19, SYN-SAF-09, SIM-DAT-01, SIM-DAT-03, SIM-DAT-04, SIM-DAT-09, SIM-DAT-10, SIM-PRN-01, SIM-PRN-07, SIM-PRN-08, NFR-SEC-D07] Failing seed tests: T-SEED-01, T-SEED-03, T-SEED-05, T-SEED-07, T-SEED-09 and T-SEED-08 (regression guard; mutation: set one record of a temporary copy to a ring-fenced scope). Counts: at least 20 records each with title, date, linked stakeholder; at least 4 events with at least 2 out of order; 4 filter plants; exactly 2 fault fixtures. The version is read from `pack.json`, never written as a literal. SYN-SEED-06 (assistant mock only) and SYN-EXT-05 (when a product is named) are out of scope and noted so in the header — `tests/unit/saas-seed.test.ts`, `tests/contract/saas-seed-schema.test.ts` (test: T-SEED-01, 03, 05, 07, 08, 09)
- [x] T007 [US4] [FR-021, FR-022, FR-024, SYN-SEED-01, SYN-SEED-02] Extend the generator as data-model §8: `productId`, `linkedStakeholderRef` (an existing pack stakeholder), date and change-time offsets, product-term forms, `SAAS-EVT-…` items as pack items (ratio 40:200 rounded up, at least 4, at least 2 out of order with `outOfOrderPairOf`), the marker on both forms; route events to SYS-017 only. Run `npm run generate`, `validate`, `reconcile` at the **base** version. Confirm by diff that only `sys-017.json` changes among the seeds (SYS-016 and SYS-026 share commitments and must not change) — `data/synthetic/saas-items.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/derive-seeds.ts`, `data/synthetic/config/seed-routing.json`, `data/synthetic/seeds/sys-017.json` (test: T006 passes; `tests/contract/seed-routing.test.ts` still passes)
- [x] T008 [US4] [FR-016, FR-019, FR-022, SIM-MCK-01, SIM-MCK-02, SIM-MCK-04, SIM-MCK-06, SIM-MCK-07, SIM-MCK-10, SIM-MCK-13, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17, SYN-SEED-04, SYN-TIM-01] Failing mock tests, starting the mock directly: T-MCK-02, T-MCK-03, T-MCK-05, T-MCK-06, T-ID-02, T-SEED-02, T-SEED-04, and T-CTR-01 for mock replies (undeclared properties refused; every product field has `x-data-class`); a repeated `Idempotency-Key` answers `200` with the first `id` and creates nothing (SM-07). T-MCK-03 also starts the mock on a temporary copy of the seed with `serviceIdentityScopes` `["network","retail-facing"]` and `ringFencedScopes` `["retail-facing"]`, adding four items that each differ from a normal record in one way: scope `retail-facing` (ring-fenced), sensitivity `restricted`, scope `hub-wide` (outside the identity's scopes), class `opinion`. A read of everything returns none of the four and does return a normal record; an offer of the ring-fenced item's title gets `403`. The committed seed is not changed — `tests/integration/saas-mock.test.ts`, `tests/security/saas-mock-security.test.ts` (test: those IDs)
- [x] T009 [US4] [FR-019, FR-020, SIM-MCK-05] Failing tests: T-MCK-04 (five fault modes: down, slow 10 s, 429 with `Retry-After: 1`, bad data, duplicate); T-MCK-07 against a test receiver that checks the HMAC with its own code: variants `signed`, `repeat`, `unsigned`, `wrong_signature`, `late` (t − 301 s), `out_of_order` (newer first), each body valid against the webhook contract with no marker — `tests/integration/saas-mock-faults.test.ts`, `tests/integration/saas-mock-webhook.test.ts` (test: T-MCK-04, T-MCK-07)
- [x] T010 [US4] [FR-019, SIM-MCK-04, SIM-MCK-10, SIM-MCK-16, SIM-MCK-17, SIM-CON-10] Build the mock on F-002's run manager, request log, status view, seed loader and control server: HTTPS `127.0.0.1:3448`, rules SM-01 to SM-07, received-fields record, description with version `saas-mock 1.0.0` and what it leaves out. The seed path, `serviceIdentityScopes` (default `["network"]`) and `ringFencedScopes` (default `["retail-facing"]`, the mock's own copy: the seed holds no such list) are start settings; say so in SM-04 and list the file in "Plan documents updated" — `mocks/saas-product/server.ts`, `store.ts`, `access-rules.ts`, `received-fields.ts`, `description.ts`, `SPEC.md`, `S/mock-specifications/saas-mock.md` (test: T008 passes)
- [x] T011 [US4] [FR-019, FR-020, SIM-MCK-05] Add the five fault modes (SM-08) and the control action `deliver` (SM-09) with the mock's own HMAC code, importing nothing from the hub — `mocks/saas-product/faults.ts`, `webhook-sender.ts`, `server.ts` (test: T009 passes)
- [x] T012 [US4] [FR-020, NFR-INT-10, SIM-MCK-14, SIM-MCK-18, SIM-PRN-12, SIM-PRN-13] Failing start tests: T-MCK-01 through `startSystem()` (ready within 5 minutes, no `mock-SYS-017` part); T-SEC-02 (key and secret at least 32 bytes, different on each start, absent from logs, diagnostics and status view); T-SEC-01 (regression guard; mutation: a planted import of `mocks/saas-product` in a product file) — `tests/integration/saas-start.test.ts`, `tests/security/saas-secrets.test.ts`, `tests/security/saas-deployment.test.ts` (test: T-MCK-01, T-SEC-01, T-SEC-02)
- [x] T013 [US4] [FR-020, FR-002] Add the `saas-product-mock` part, add `sys-017` to `SEEDS_WITH_THEIR_OWN_PART`, and make `saas-service-key` and `saas-webhook-secret` at start-up in `LocalVaultStandIn` — `scripts/local-system/system-definition.ts` (test: T012 passes; the local start tests still pass)

**Checkpoint**: the mock runs under the one start command.

---

## Phase 4: User Story 5 — Answer key (P2, built early because later tests read it)

**Goal**: every SYS-017 seed item has its expected results.
**Independent test**: each seed item has an entry; neither the hub nor the mock loads the key.

- [x] T014 [US5] [FR-023, SYN-KEY-04, SYN-KEY-06] Failing tests: T-KEY-01 (every record, event, plant and fault fixture has `seededInto: ["SYS-017"]` and the expected results of data-model §9, including the out-of-order `winner`); T-KEY-02 (regression guard. In the isolation test's source scan, widen the pattern from `identity-answer-key` only to any `answer-key`, so the main `answer-key.json` is matched too, and add `packages/` to its folders; `mocks/` is already scanned. Mutation: a temporary file under `packages/saas-domain/` that imports `data/synthetic/answer-key/answer-key.json` fails it) — `tests/unit/saas-answer-key.test.ts`, `tests/unit/answer-key-isolation.test.ts` (test: T-KEY-01, T-KEY-02)
- [x] T015 [US5] [FR-023, SYN-KEY-06] Generate the SYS-017 answer-key entries and run `npm run generate` — `data/synthetic/saas-answer-key.ts`, `data/synthetic/generate-pack.ts`, `data/synthetic/answer-key/answer-key.json` (test: T014 passes)

---

## Phase 5: User Story 1 — Send only what may be sent; read changes once (P1) — MVP

**Goal**: every send refused while SYS-017 has no approved class; changes read back once.
**Independent test**: ask for a send and see the refusal and an untouched mock; read changes since a time; run the filter with a test-only list.

- [x] T016 [US1] [FR-010, FR-011, NFR-INT-08, NFR-ARC-02] Failing filter tests: T-DCF-03 (the factory throws for a test-only list or location outside `simulated` with `NODE_ENV=test`; the test list appears only under `tests/`); T-DCF-04 (a class is only raised; unclassed custom field is `prohibited`; ring-fenced or restricted source gives `restricted`; a `sensitive` source gives at least `sensitive`, so a list of `["general"]` sends none of it); T-LOC-01; an empty list refuses `no_class_approved` and reads no source. T-DCF-04 also: with the ring-fenced scope setting unreadable (its function throws or returns nothing), and with a source sensitivity that is not a known value, the filter refuses `no_field_passes` under a list naming all eight classes, so nothing is sent (P7) — `tests/unit/saas-outbound-filter.test.ts` (test: T-DCF-03, T-DCF-04, T-LOC-01)
- [x] T017 [US1] [FR-010, FR-011] Settings (data-model §7; approved list and location read from the catalogue on every check) and the filter in the order of data-model §3, wrapping F-002 `filterDataClasses`; never-sent set as a constant; an unreadable ring-fenced setting or unknown sensitivity counts as `restricted`; factory refusal of test-only options — `connectors/saas-product/settings.ts`, `outbound-filter.ts`, `index.ts` (test: T016 passes)
- [x] T018 [US1] [FR-001, FR-002, FR-003, FR-004, FR-010, NFR-INT-07, SIM-CON-01, SIM-CON-04, SIM-CON-06, SIM-CON-07, SIM-CON-08] Failing connector tests against the mock: T-OPS-01, T-MAP-01, T-ID-01, T-READ-01 (expected from the answer key), T-READ-02 (120 records, 3 pages), T-READ-03 (connector part: `too_many_pages`), T-DCF-01 (with the header check: no user id in the call), T-DCF-02 (4 plants never arrive), T-FLT-04, T-FLT-05, T-FLT-07. Create the harness with the test-only list `["general"]` and a seed-backed source reader — `tests/unit/saas-connector.test.ts`, `tests/integration/saas-connector-read.test.ts`, `tests/integration/saas-data-class-filter.test.ts`, `tests/helpers/saas-harness.ts` (test: those IDs)
- [x] T019 [US1] [FR-001, FR-002, FR-003, FR-004, SIM-CON-02, SIM-CON-04, SIM-CON-07] Build CON-23 with one attempt per call (retry, breaker and limiter are T036): port, mapping, `node:https` client (TLS 1.2 or higher, `X-Api-Key` from the `SecretStore`, `X-Request-Id`, `Idempotency-Key`, reply validation), error map, paging to at most 20 pages, one result per `productId`; `SPEC.md` points to `CON-23.md` — `connectors/saas-product/port.ts`, `mapping.ts`, `saas-client.ts`, `vendor-errors.ts`, `saas-product-connector.ts`, `index.ts`, `SPEC.md` (test: T018 passes)
- [x] T020 [US1] [FR-010, FR-012, FR-013] Failing domain tests with fake ports: `requestSend` gives `refused` / `no_class_approved` with `requestedBy` and `requestIdentifier` and no source read; `not_found` makes no request; `pending` holds filtered fields only. `deliverPendingSend` gives `not_sent` and makes no send for each of: list now empty, location changed, source missing or hidden, scope, sensitivity, data class, field class or value changed; success gives `delivered` with `productId`, using the stored `requestIdentifier` and `sendRequestId` as the idempotency key — `tests/unit/saas-send-requests.test.ts` (test: this file)
- [x] T021 [US1] [FR-010, FR-012, FR-013] Implement `requestSend` and `deliverPendingSend` (data-model §4.2); the result type has F-012's `ItemOutcome` shape but is declared in the package, which imports no service — `packages/saas-domain/send-requests.ts` (test: T020 passes)
- [x] T022 [US1] [FR-010, FR-012, NFR-INT-13] Failing tests through `startSystem()`: T-SEND-01, T-SEND-02, T-SEND-03, T-SEND-04, T-AUTH-01, and T-CTR-01 for send replies. **T-SEND-03** (regression guard; mutation run at T025: the `saas-send` job creates its own send request for a seeded item) runs with the test-only list and the seed-backed reader, so a send the hub started itself would reach the mock; with no user send it runs the `saas-send` job twice, asserts from run history that the job ran, and finds no `POST /saas/records` at the mock. **T-AUTH-01 kept replies** (P7): after an accepted send, the same user, no longer a hub administrator (change `identity.hubGroupRoles`, as `tests/integration/access-settings-routes.test.ts` does), repeats the same key and body and gets `403` with an `access.denied` event, no second send request and no further mock call; the same again after a kept `422`. They pass the test values as `startSystem({ saas: { approvedDataClasses, processingLocation, sourceReader } })` (data-model §7.1); also: these options are refused without `SRIH_TEST_HARNESS=1` — `tests/integration/saas-send.test.ts`, `tests/security/saas-send-auth.test.ts`, `tests/helpers/started-system.ts` (test: T-SEND-01 to T-SEND-04, T-AUTH-01)
- [x] T023 [US1] [FR-001, FR-017, FR-018, SIM-MCK-12] Failing tests: T-AUTH-02, T-READ-03 (the `502`), T-READ-04, T-RID-01; the reply carries product ids and change times only; a product `404` or `409` answers `503 unavailable`, not `403` (T003 item 4); T-CTR-01 for `/changes` replies, success and refusal (undeclared properties refused) — `tests/integration/saas-changes.test.ts`, `tests/security/saas-changes-auth.test.ts` (test: T-AUTH-02, T-READ-03, T-READ-04, T-RID-01, T-CTR-01)
- [x] T024 [US1] [FR-001, FR-012, FR-018] Add the send and changes routes (hub administrator only; required `Idempotency-Key`). The role is checked on every call **before** any kept reply is looked up. Kept replies use `createIdempotentReplies` (`services/bff/src/api/idempotent-replies.ts`), which neither compares bodies nor makes a concurrent repeat wait, so the send route adds both: it keeps the `sourceItemRef` with the reply and answers `409` when a repeat names another, and a repeat sent while the first is being served waits for it (as `register-write-doors.ts` does with `inFlight`). Add the problem kinds of CR-F041-03: `not_sent`, `payload_too_large`, `unsupported_media_type`, with neutral `bad_data` and `timeout` titles — `services/bff/src/saas/send-request-route.ts`, `changes-route.ts`, `settings.ts`, `services/bff/src/api/problem.ts`, `services/bff/src/server.ts` (test: T023 passes; refusal cases of T022 pass; existing problem tests pass)
- [x] T025 [US1] [FR-012, FR-013, NFR-INT-13] Add the `saas-send` job (success and `not_sent`; creates no item of its own) and wire one set of stores and **one connector instance** for the backend and the background service, with the test options through `StartOptions` — `services/background/src/jobs/saas-send.ts`, `scripts/start-background-simulated.ts`, `scripts/local-system/system-definition.ts`, `start-system.ts`, `tests/helpers/started-system.ts` (test: T022 passes in full; then run the T-SEND-03 mutation, see it fail, and revert)

**Checkpoint (MVP)**: nothing leaves under the catalogue's empty list; changes are read once.

---

## Phase 6: User Story 2 — Signed webhooks, no second effect (P1)

**Goal**: only signed, timely deliveries are accepted; each has one effect.
**Independent test**: send signed, repeated, unsigned, wrongly signed, late and out-of-order deliveries.

- [x] T026 [US2] [FR-005, FR-006] Failing unit tests: header parse; HMAC over `t.rawBody`; changed body or wrong secret fails; accepted at 299 s and refused at 301 s, past and future; a window setting above 300 stops start-up — `tests/unit/saas-webhook-signature.test.ts` (test: this file)
- [x] T027 [US2] [FR-005, FR-006] Implement the signature check with `timingSafeEqual` and the window setting — `services/bff/src/saas/webhook-signature.ts`, `settings.ts` (test: T026 passes)
- [x] T028 [US2] [FR-004, FR-005, FR-006, FR-007, FR-009, NFR-001, NFR-004, NFR-SEC-L01, NFR-SEC-S03] Failing tests through `startSystem()`: T-WH-01 (the `202` part), T-WH-02, T-WH-03 and T-WH-04 (each refusal in both also has its `request.refused` log line and one `access.denied` event, SC-003), T-WH-05 (one inbox entry; old secret refused), T-WH-07, T-WH-09, T-WH-10, T-WH-11, T-WH-12 (a backend given no `saas-webhook-secret`, or an empty one, fails to start with an error naming the secret; threat EP-01), T-CTR-01 for webhook replies, and T-TLS-01 for the webhook route — `tests/integration/saas-webhook.test.ts`, `tests/security/saas-webhook-refusals.test.ts`, `tests/security/saas-tls.test.ts` (test: those IDs)
- [x] T029 [US2] [FR-005, FR-007, FR-009] Add `POST /webhooks/saas` before the user-token step (the backend refuses to start without a non-empty `saas-webhook-secret`), checks in the order of data-model §5.2, `acceptDelivery`, the new log reasons, and one counted `access.denied` event path with the flood rule (count sent on server stop too); move the webhook contract to `SERVED_CONTRACTS` — `services/bff/src/saas/webhook-route.ts`, `packages/saas-domain/webhook-deliveries.ts`, `services/bff/src/server.ts`, `services/bff/src/logging/auth-log.ts`, `scripts/local-system/served-contracts.ts` (test: T028 passes; `served-contracts.test.ts` and `door-inventory.test.ts` pass)
- [x] T030 [US2] [FR-004, FR-008, NFR-AI-08, NFR-INT-03] Failing tests: T-WH-01 (one `processed` outcome after the job), T-WH-05 (one read-back, one outcome), T-WH-06 (winner from the answer key; tie rule), T-WH-08 (`not found`, `rejected`, waiting then `processed`), T-INJ-01; an outcome holds only event id, record id, change time, result and recorded time — `tests/integration/saas-webhook-processing.test.ts`, `tests/unit/saas-outcomes.test.ts` (test: T-WH-01, 05, 06, 08, T-INJ-01)
- [x] T031 [US2] [FR-008] Implement `processDelivery` (data-model §5.4; a retryable error returns `waiting`, and the retry limit is T040) and the `saas-webhook-readback` job, and register it with the shared stores. First extend T-SEND-03: deliver a signed seeded event, run the new job too, and assert from run history that **both** SaaS jobs ran, with still no `POST /saas/records` — `packages/saas-domain/outcomes.ts`, `services/background/src/jobs/saas-webhook-readback.ts`, `scripts/start-background-simulated.ts`, `scripts/local-system/system-definition.ts`, `tests/integration/saas-send.test.ts` (test: T030 and T-SEND-03 pass)
- [x] T032 [US2] [FR-009] Failing probe tests: T-RFP-01, T-RFP-02 (no plan, or backend or state route not answering: `webhookDoor=not-run`, exit 1, no crash; the state route is `404` on a plain start), T-RFP-03 — `tests/integration/saas-probe.test.ts` (test: T-RFP-01 to T-RFP-03)
- [x] T033 [US2] [FR-009] Register the webhook door adapter (catches a failed call and returns "not tested"; reads the state counts before and after), add `--webhook-door <plan>`, the plan writer of T003 item 5, the test-only state route and the door address — `mocks/ring-fence-probe/probe.ts`, `webhook-door-run.ts`, `mocks/simulation-settings/sim-local.json`, `tests/stand-ins/saas-webhook-state-door.ts`, `tests/helpers/started-system.ts` (test: T032 passes; existing probe tests pass)
- [x] T034 [P] [US2] [FR-018, NFR-ARC-11, SIM-DIR-03] T-WEB-01 (regression guard; mutation: a planted `/webhooks/saas` string in a temporary file under `apps/web`) — `tests/security/saas-web-isolation.test.ts` (test: T-WEB-01)

**Checkpoint**: the entry point is served, refuses what it must and is probed.

---

## Phase 7: User Story 3 — Lose nothing when the product fails (P2)

**Goal**: the hub keeps working; each record is delivered once or reported.
**Independent test**: turn on each fault mode during sends and read-backs, then recover and count.

- [x] T035 [US3] [FR-013, FR-017, NFR-002, NFR-PERF-10, SIM-CON-05] Failing tests with the test-only list and fake timers: T-FLT-01, T-FLT-02, T-FLT-06, T-RATE-01; five failed calls open the breaker for 30,000 ms with no call meanwhile (connector part of T-FLT-03) — `tests/integration/saas-resilience.test.ts`, `tests/unit/saas-rate-limit.test.ts` (test: those IDs)
- [x] T036 [US3] [FR-013, NFR-002] Add F-002 `retryConnectorCall`, `withTimeout`, `CircuitBreaker` and `createTargetRateLimiter` with the settings of data-model §7, and report `connectorCircuits["CON-23"]` to the job runner — `connectors/saas-product/saas-product-connector.ts`, `index.ts`, `scripts/start-background-simulated.ts` (test: T035 passes)
- [x] T037 [US3] [FR-013] Failing tests for CR-F041-04: a job with `alertNamesItem` gets `itemRef` in its alert and another job does not; `onSentBack` and `onDiscarded` run after the audit record and before any new run; `runId` is in the job context; an alert with `itemRef` is valid against schema 1.1.0 — `tests/unit/background-item-alerts.test.ts` (test: this file)
- [x] T038 [US3] [FR-013] Make the additive F-012 changes; list the schema in "Plan documents updated" — `services/background/src/domain/job.ts`, `job-runner.ts`, `held-aside.ts`, `S12/contracts/job-events.schema.json` (test: T037 passes; every existing background test passes)
- [x] T039 [US3] [FR-013, NFR-AVL-11, NFR-INT-03] Failing tests: T-HLD-01 (sign-in, record list and search still answer), T-HLD-02 (one alert per `not_sent`, holding the item ref and no content), T-HLD-03, the held-aside part of T-WH-08, and a non-retryable error holding the item aside at once — `tests/integration/saas-held-aside.test.ts` (test: T-HLD-01 to T-HLD-03, T-WH-08)
- [x] T040 [US3] [FR-013] Apply the result table of data-model §4.3 and §5.4 to both jobs (retry limit 2, then held aside; alert on `not_sent`; state moves on send-back and discard) — `packages/saas-domain/send-requests.ts`, `outcomes.ts`, `services/background/src/jobs/saas-send.ts`, `saas-webhook-readback.ts` (test: T039 passes)
- [x] T041 [US3] [FR-014, NFR-AVL-10, BI-21] Failing tests: T-HLT-01, T-HLT-02, T-AUTH-03, and T-FLT-03 in full: the breaker is opened by a **job run** and the backend's health route then reports `unavailable` with both function names, and `/changes` makes no call (T003 item 3); T-CTR-01 for `/health` replies, success and refusal (undeclared properties refused). Showing this on a screen (BI-21) is F-047 — `tests/unit/saas-health.test.ts`, `tests/integration/saas-health.test.ts` (test: T-HLT-01, T-HLT-02, T-AUTH-03, T-FLT-03, T-CTR-01)
- [x] T042 [US3] [FR-014] Add `health()` as `saas-ports.md` describes and the health route; move the BFF contract to `SERVED_CONTRACTS` — `connectors/saas-product/saas-product-connector.ts`, `services/bff/src/saas/health-route.ts`, `services/bff/src/server.ts`, `scripts/local-system/served-contracts.ts` (test: T041 passes; `door-inventory.test.ts` passes)

**Checkpoint**: faults lose and double nothing.

---

## Phase 8: User Story 6 — Modes, location and telemetry (P3)

**Goal**: one setting changes target; live and unrecorded locations are refused.
**Independent test**: change the mode; set live; use a placeholder location.

- [x] T043 [US6] [FR-011, FR-015, FR-017, NFR-001, NFR-SEC-D01, NFR-INT-02, NFR-INT-05, NFR-INT-12, SIM-MCK-03, SIM-MCK-08, SIM-MCK-09, SIM-MCK-11, SIM-PRN-04, SIM-PRN-10, SIM-SBX-01, SIM-SBX-02, SIM-SBX-03, SIM-CON-09] Failing tests: T-MODE-02, T-MODE-03 (also: `/changes` on a disabled connector answers `503`), T-TEL-01; T-MODE-01 (regression guard; mutation: ignore `CON23_BASE_URL` in a temporary factory copy); T-TLS-01 for the client and the mock (regression guard; two mutations: allow TLS 1.1 in a temporary server; and lower the client's `minVersion` to `TLSv1.1` against a test server that offers only TLS 1.1. That test server and the lowered client both need `ciphers: "DEFAULT@SECLEVEL=0"`, or the handshake fails for another reason and shows nothing). Sandbox evidence and certification are out of scope and noted so in the header — `tests/unit/saas-modes.test.ts`, `tests/integration/saas-telemetry.test.ts`, `tests/security/saas-tls.test.ts` (test: T-MODE-01 to 03, T-TEL-01, T-TLS-01)
- [x] T044 [US6] [FR-011, FR-015, FR-017] Return a disabled connector as `saas-ports.md` "Factory" says (F-002 `selectConnectorMode`), and emit one span and the three metrics per call through a payload-free sink — `connectors/saas-product/index.ts`, `telemetry.ts`, `saas-product-connector.ts` (test: T043 passes)

---

## Phase 9: Pack version and closing

- [ ] T045 [FR-022, SYN-SEED-04] T-SEED-06: set `BASE_PACK_VERSION` to the base read now (re-read the base branch; take its next minor, DEC-F041-09) and see it fail; then set `packVersion`, run `npm run generate`, `validate`, `reconcile`, and update the version notes in the F-009 scenario. **A person must then write two directory seed review records** under `governance/approvals/004-sign-in-with-entra/` and `009-joiners-movers-and-leavers/` for the new generation ids in `data/synthetic/directory/generation-log.json`; never write them yourself or bypass the check. Write a G01 stop note in `S/implementation-notes.md` naming both paths and seed hashes, and wait; after the records exist, run `npm run generate` again and the full suite — `tests/helpers/pack-version.ts`, `data/synthetic/config/pack.json`, `data/synthetic/seeds/`, `tests/scenarios/f009/every-change-kind.yaml` (test: T-SEED-06; every mock starts)
- [x] T046 [NFR-003, NFR-004, NFR-INT-09, NFR-SEC-S03, FR-018] T-OFF-01 (regression guard; mutation: a planted connection to a non-loopback address): the F-041 suites pass with only loopback. Map every row of `threat-model.md` to a passing test in the notes (EP-01's secret clause is T-WH-12); run `check_residency.py` and `check_graph_scopes.py`; run gitleaks if installed, else record `not run` — `tests/integration/saas-offline.test.ts`, `S/implementation-notes.md` (test: T-OFF-01)
- [x] T047 [P] [FR-016, SIM-CON-02, SIM-CON-06] Check `CON-23.md`, `saas-mock.md` and architecture §15 against the code and correct any difference; list changed files in "Plan documents updated" — `S/connector-specifications/CON-23.md`, `S/mock-specifications/saas-mock.md`, `docs/architecture/architecture.md` (test: T-CTR-00, T-OPS-01, T-MCK-02 pass)
- [x] T048 [P] [FR-013, FR-015, NFR-INT-11, SIM-SBX-03] Write the sandbox hand-off (nothing can run now: no vendor test system; list what a person proves once a product is named: parity, limits, signature scheme, location, access evidence), the run book (monitoring, send-back and discard of held-aside items, secret rotation, rollback by reverting the merge) and release notes — `S/sandbox-handoff.md`, `docs/runbook-f041.md`, `docs/release-notes/F-041.md` (test: the run book's send-back and discard steps match T-HLD-03)
- [x] T049 [NFR-001, NFR-002, NFR-003, NFR-004, NFR-AI-11, NFR-AI-12, NFR-LIC-02] Closing: record each row of `nfr-verification-plan.md` with its result (NFR-AI-11 and -12 not triggered; no licence charge); follow `quickstart.md`; repeat T001's look for the four DEC-F041 records; run build, lint, type check, tests and `check_traceability.py --feature 041 --stage implement`; write "How to read this change" and hand-offs (Spectral lint, DC-02 for `customFields`, hosted stores) — `S/implementation-notes.md`, `S/traceability.md` (test: `npm test` passes; the traceability report is attached)

---

## Dependencies and execution order

- Phase 1 → Phase 2 → US4 → US5 → US1 → US2 → US3 → US6 → Phase 9. Each story is testable on its own once the phases before it are done.
- US2 needs the stores (T005), the mock's sender (T011) and the connector (T019). US3 needs both jobs (T025, T031). US6 needs the connector and the health route (T042).
- Inside a phase, a test task comes before the task that makes it pass.
- T045 waits on a person; T046 and T049 run after it. T047 and T048 may be done while waiting.

## Parallel opportunities

Most tasks share `system-definition.ts`, `server.ts` or the connector, so the list is mainly sequential.

- T034 can run beside T032 and T033.
- T047 and T048 can run together.

## Implementation strategy

**MVP**: Phases 1 to 5 (T001 to T025): a seeded mock, the answer key, refused sends and one-time change reads. **Then** US2 (webhook), US3 (failures), US6 (modes), and the pack version with the closing tasks. Nothing is deployed at any point.

## Coverage

| FR / NFR ID | Tasks | Test tasks |
|---|---|---|
| FR-001 | T019, T024 | T018, T023 |
| FR-002 | T013, T019 | T012, T018 |
| FR-003 | T019 | T018 |
| FR-004 | T019, T029, T031 | T018, T028, T030 |
| FR-005, FR-006 | T027, T029 | T026, T028 |
| FR-007 | T005, T029 | T004, T028 |
| FR-008 | T005, T031 | T004, T030 |
| FR-009 | T029, T033 | T028, T032 |
| FR-010 | T017, T021, T025 | T016, T018, T020, T022 |
| FR-011 | T017, T044 | T016, T043 |
| FR-012 | T021, T024, T025 | T020, T022 |
| FR-013 | T021, T036, T038, T040 | T020, T035, T037, T039 |
| FR-014 | T042 | T041 |
| FR-015 | T044 | T043 |
| FR-016 | T003, T019, T047 | T002, T008 |
| FR-017 | T036, T044 | T023, T035, T043 |
| FR-018 | T024 | T023, T034, T046 |
| FR-019 | T010, T011 | T008, T009 |
| FR-020 | T011, T013 | T009, T012 |
| FR-021 | T007 | T006 |
| FR-022 | T007, T045 | T006, T008, T045 |
| FR-023 | T015 | T014 |
| FR-024 | T007 | T006 |
| NFR-001 | T019, T029 | T028, T043 |
| NFR-002 | T036 | T035 |
| NFR-003 | T049 | T046 |
| NFR-004 | T029 | T028, T046 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/041-saas-product-connector/spec.md` | G2 + three G2 conditions | `4a54f5d4722f` |
| `specs/041-saas-product-connector/plan.md` | G3 | `59acaee4a242` |
| `specs/041-saas-product-connector/data-model.md` | G3 | `e4a497e189c5` |
| `specs/041-saas-product-connector/contracts/saas-product.openapi.yaml` | G3 | `4d6c36835c93` |
| `specs/041-saas-product-connector/contracts/saas-bff.openapi.yaml` | G3 | `eb8c9280f7ba` |
| `specs/041-saas-product-connector/contracts/saas-webhook.openapi.yaml` | G3 | `b7a14b0fda45` |
| `specs/041-saas-product-connector/contracts/saas-ports.md` | G3 | `7731cd8e3b47` |
| `specs/041-saas-product-connector/threat-model.md` | G3 | `8cd4ee06636f` |
| `specs/041-saas-product-connector/test-strategy.md` | G3 + tasks feedback 1 | `f0294415f9fc` |
| `specs/041-saas-product-connector/review/tasks-feedback-1.md` | 2026-12-08 | `cf032d47c7d2` |
| `governance/approvals/041-saas-product-connector/G3.yaml` | 2026-12-08 | not hashed |
| `.specify/presets/governed-sdd/templates/tasks-template-governance.md` | governed-sdd | not hashed |

## Phase 10: Convergence

- [ ] T050 [FR-010, FR-013] CRITICAL: make the outbound filter read the **current** `access.ringFencedScopes`, not the rows of the pack file (`seededRingFencedScopes` in `scripts/simulated-saas-services.ts`), so a scope ring-fenced after a send is requested stops that send at delivery; an unreadable setting still sends nothing. Failing test first, through `startSystem()`: ring-fence the source's scope by the hub's own settings change between request and delivery; the send ends `not_sent` and the mock receives nothing per Constitution P7 and data-model §3 "Current settings" (contradicts)
- [ ] T051 [FR-013] Retry only a time-out, `429`, `502`, `503` and `504`. Today every `5xx` is `unavailable` and is retried inside the call and in later job runs. Another `5xx` is called once and reported as `unavailable`, not retryable, so its send is held aside at once. Failing test first for `500` and `501`; change CON-23 only, not F-002's shared mapping; correct the error row of `connector-specifications/CON-23.md` per FR-013 (contradicts)
- [ ] T052 [FR-013, NFR-002] Count towards the circuit breaker only a call that ended `timeout` or `unavailable`: a `throttled` answer, and above all a refusal by the hub's own rate limit, must not open it and make health say the product is `unavailable`. Waiting for the hub's own allowance must end as `throttled` and must make no request after the caller has been answered. Failing tests first. If the build's rule (throttled counts) is preferred, a person changes data-model §7 instead per data-model §7 and DEC-F041-11 (contradicts)
- [ ] T053 [FR-009] **Needs a person's decision first** (architect): FR-009 asks for the webhook door's address in the simulation settings, DEC-F041-14 gives an `https` one, and F-043's guard refuses it, so `webhook-entry-point` is still `null` in `mocks/simulation-settings/sim-local.json`. Either accept the plan-file address by a change request that amends FR-009 and DEC-F041-14, or change F-043's guard and record the address. Build nothing until decided per FR-009 and Story 2 scenario 9 (partial)
- [ ] T054 [FR-015] Make the started system take its connector limits and addresses from the `CON23_*` variables (`saasSettingsFromVariables`, used only by tests today) and the entry point's window and rate from `SAAS_WEBHOOK_WINDOW_SECONDS` and `SAAS_WEBHOOK_RATE_LIMIT`, keeping today's values as the simulated defaults and refusing a window above 300 seconds. Failing test first through the start path per FR-015 and data-model §7 (partial)
- [ ] T055 [FR-019] Make the SaaS mock's received-fields record hold the query values of each call, and the content of a body that is too large or is not a JSON object; update SM-06. Failing test first per FR-019 (partial)
- [ ] T056 [FR-001] When one change read returns the same `productId` twice, keep the copy with the latest `changedAt`, whatever the order of the reply. Failing test first per data-model §1 (partial)
- [ ] T057 [FR-013] Make the retry waits match data-model §7 (`jitterRatio` 0.2; the code adds up to half the wait through `jitter: true`), or record the change in data-model §7 for a person to approve per data-model §7 (partial)
