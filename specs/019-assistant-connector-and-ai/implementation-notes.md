# Implementation notes: Assistant Connector and AI Controls (F-019)

**Ready for review** of the tasks done so far (see "Progress"). Labels: **Observed** (run in this session and seen), **Inferred** (reasoned), **ASSUMPTION** (no approved source decides it; the most restrictive reading taken).

## 1. Contract parse and lint (T001; G3 condition 1, DEC-F019-11)

| Check | Result (**Observed** 2026-12-05) |
|---|---|
| `assistant-copilot-studio.openapi.yaml` parses as OpenAPI 3.1 (`yaml` 2.8.0, through F-002 `loadOpenApiContract`); every `$ref` resolves | Pass |
| `assistant-bff.openapi.yaml` parses as OpenAPI 3.1; every `$ref` resolves | Pass |
| `assistant-seed.schema.json` and `assistant-answer-key.schema.json` compile in Ajv 8.17.1, strict mode on, `x-data-class` registered as an annotation keyword | Pass; with the keyword not registered, strict mode refuses the seed schema (so strict is really on) |
| Every property of the four files carries `x-data-class` in `general`, `general-personal`, `sensitive`, `restricted` (T-DCF-01 (b)) | Pass |
| `AnswerSource` kind rule (T-CTR-02) | Pass: incomplete and mixed sources refused, complete sources of each kind accepted |
| Vendor `Activity.type` is an open string | Pass (`futureType` validates) |
| **Spectral** | **Spectral: not run (not installed).** No `spectral` on the path and none in `node_modules/.bin`; no package added. Handed to the tech lead by T037 with a G5 deadline. P5 is not marked passed |

Test: `tests/contract/assistant-contract-files.test.ts` (17 cases).

**ASSUMPTION (reading of "every property carries x-data-class")**: a property is classed when it carries `x-data-class` itself, or, when it only groups other fields (an object with `properties`, or an array of such objects or of `$ref`s to them), when every field inside it is classed. Conditional keywords (`if`, `then`, `else`, `not`) restate fields already declared and are not walked. Under this reading all four approved files pass unchanged; a stricter reading (a class on every grouping property too) would fail on `Activity.entities`, `AssistantAnswer.sources`, `questionSet`, `entries` and similar, and would need the approved contracts changed.

## 2. Base values read at T002 (re-read, not copied)

| Check | Command or file | Result (**Observed** 2026-12-05) |
|---|---|---|
| Pack base version | `data/synthetic/config/pack.json` `packVersion` | `2.5.0`; new version (base minor + 1, DEC-F019-01) **`2.6.0`**, as the plan expects |
| U1 (first Network engager cleared Sensitive with the column profile) | `data/synthetic/generated/seeded-hub-users.json`, file order | `0e5a1000-0000-5000-8000-ac15e6d010c5`: unchanged |
| U2 (first executive, both scopes) | same | `0e5a1000-0000-5000-8000-1c38d549135e`: unchanged |
| U3 (first Retail-facing engager, General) | same | `0e5a1000-0000-5000-8000-c47f46ebfaf4`: unchanged |
| U4 (first hub administrator) | same | `0e5a1000-0000-5000-8000-3e7f5db32526`: unchanged |
| U5 (first user with no hub role, A-13) | same | `0e5a1000-0000-5000-8000-c6f83a031727` (`board-report-reader`, roles `[]`): unchanged |
| U6 (first `ust-support-administrator`, A-13) | same | `0e5a1000-0000-5000-8000-4a5479298150` (role `support_admin`): unchanged |
| Seed files | `ls data/synthetic/seeds/` | **25** files (`sys-001-changes.json` and 24 `sys-NNN.json`); tests list them at run time |
| F-002 exports | `connectors/shared/retry.ts:35,67` (`parseRetryAfter`, `retryConnectorCall`, option `throttledWhenRetryAfterExceedsBudget` line 63), `circuit-breaker.ts:6`, `rate-limiter.ts:36`, `data-class-filter.ts:17`, `mode.ts:10`, `openapi-contract.ts:53`; `mocks/shared/run-manager.ts:84`, `mock-token-verifier.ts:39`, `seed-loader.ts:43,94` | All present |
| F-008 exports | `packages/security-domain/src/events/security-event.ts:23` (`ai.query`), `events/outbox.ts:20` (`enqueueSecurityEvent`), `mocks/sys-011-security-monitoring/rules/ai-permission-test-failure.ts` (rule `ai_permission_test_failure`, fires on `ai.query` with `permissionTest=failed`) | All present. The event detail keys F-019 uses (`step`, `door`, `requestId`, `rows`, `permissionTest`) are all on F-008's list (`security-event.ts:38`) |
| F-043 export | `mocks/ring-fence-probe/door-registry.ts:64` (`registerDoorAdapter`) | Present |
| Outbox gap | `services/bff/src/start-backend.ts:43` holds `securityEvents`; the `createBackendServer` call at line 104 does not pass it | Gap still there; closed by T022 |
| `npm ci` | — | exit 0 (317 packages; npm warns that the install scripts of `esbuild` and `fsevents` are not yet allowed; tests and type check run regardless) |
| `npm run build` | — | exit 0 (`foundation: all placeholders build-accepted`) |
| `npm test` (baseline, before any F-019 code) | — | **exit 1**: 5,064 tests, 5,033 passed, 8 failed in 6 files, 19 skipped, 4 todo; 364 s. See below |
| Dependencies | `package.json` | No dependency added by F-019 (checked again at each checkpoint) |

**Baseline failures and why they are not a stop condition (Observed):**
- `tests/contract/served-contracts.test.ts` "no OpenAPI file under specs/ is left unlisted" fails on F-019's own two contract files, which the plan stage added and nothing serves yet. This feature's own work closes it (the mock serves the vendor contract, the backend the BFF routes): fixed in T015 and T022.
- `tests/infra/hosting-template-*.test.ts` (4 files, 6 cases) and `tests/security/proxy-log.test.ts` (1 case) each timed out at Vitest's 5,000 ms default while the whole suite ran in parallel. Run alone (`npm test -- <the five files>`), all 31 of their tests pass. They are load-related timeouts in other features' tests, not a broken baseline; recorded and not changed.

**ASSUMPTION (agent schema name)**: no approved source names the published agent; the connector reads it from `CON11_AGENT_SCHEMA_NAME`, default `srih_hubAssistant` for the simulated agent (contract pattern `^[A-Za-z0-9_]{1,100}$`). Data-model §12 does not list this setting; plan P16 says the agent name is a setting.

**ASSUMPTION (sandbox request limit, most restrictive)**: in sandbox `CON11_REQUEST_LIMIT` has no default and sandbox is refused without it, because connector specification §6 says the sandbox value is set by a person from the vendor's published limits. Simulated mode keeps the simulation-only 1,000 per second.

**ASSUMPTION (citation addresses, data-model §9 [Confirm])**: the three forms `mapping.ts` recognises are `<hubOrigin>/records/<table>/<uuid>`, `<recordStoreOrigin>/api/data/v9.2/<srih_ entity set>(<uuid>)` and `<documentSiteOrigin>/drives/<driveId>/items/<itemId>`. In simulated mode the origins are the local backend (`https://127.0.0.1:4443`), records mock (`:3443`) and documents mock (`:3444`). In sandbox they come from `CON11_HUB_ORIGIN`, `CON11_RECORD_STORE_ORIGIN`, `CON11_DOCUMENT_SITE_ORIGIN`; one left unset matches nothing, so an answer citing that kind is withheld (fail closed). Only `srih_` entity sets map (data-model §9), so `accounts` and `contacts` addresses map to `unknown`; F-005's entity-set list is read from its contract file, not imported, because a connector may not import another connector.

## 3. First failing run

One row per test task, filled as each test is seen failing before its code.

| Task | Test file | First failing run (**Observed**) |
|---|---|---|
| T001 | `tests/contract/assistant-contract-files.test.ts` | **Passed at once**, as the task foresees: the four contract files are approved artefacts that already exist and the test only reads them. Proof the check can fail: two deliberately broken in-memory copies are part of the test and are refused (one with `AnswerSource.title`'s `x-data-class` removed, reported as `AnswerSource.title: no x-data-class`; one with a source field classed `opinion`) |
| T003 | `tests/contract/assistant-change-requests.test.ts` | Failed 7 of 14 (before T005): `ai-query` not in the action enum and `aiOutcome` not in the detail pattern; `PROBLEMS[kind]` undefined for `timeout`, `bad_data`, `auto_not_available`; `questionKind`, `permissionPack`, `plantIds`, `answerParts` refused as additional properties |
| T004 | `tests/unit/assistant-settings.test.ts`, `tests/security/assistant-mode.test.ts`, `tests/unit/assistant-mapping.test.ts` | Failed: cannot find module `connectors/assistant/settings` and `connectors/assistant/mapping` (before T006) |
| T-START-01 routes part (T035) | `tests/integration/assistant-start.test.ts` | Its failing-first evidence is T019, T020 and T028, which reach the same six BFF operations through `startSystem()` and fail before T022 and T029 (TF1 item 7); T035 also runs it once against a backend started without the assistant module and records that failure |

## 4. Spec wording for re-approval at G5 (DEC-F019-14)

No task edits `spec.md`. Proposals:

1. **Edge case "bad data" for an empty or too-long question.** The spec's edge case calls the answer to an empty or too-long question "bad data". The contract and data-model §1 answer it `400 bad_request` with `field: question` (the "bad data" wording names the caller's view, not the problem type). Proposal: the edge case reads "`bad_request`, naming the field `question`" (analysis L2).

## 5. Decisions taken by default

- **ASSUMPTION (CR-F019-02 copies, T005).** CR-F019-02 names the canonical access-log schema and F-006 data-model §8. The same action list and detail pattern are also held in two other F-006 contract places that read or write the same entries: `access-bff.openapi.yaml` `AccessLogEntry` (the log-read reply) and `record-store-access.openapi.yaml` `AccessLogEntryCreate.srih_action` (the records mock checks every write against it). Leaving them would make every `ai-query` write fail in the records mock. They gain the same additive values; the TypeScript unions `LogAction` (`packages/access-model/vocabulary.ts`) and `AccessLogEntryRow.action` (`packages/canonical-model/types.ts`) too. `access-bff.openapi.yaml` and `record-store-access.openapi.yaml` go from 1.0.0 to 1.1.0. The canonical schema, F-003's mock-seed schema, F-006's data model and `problem.ts` carry no version field, so a description line records the change instead.
- **CR-F019-04 titles (T005).** The spec gives only the detail "Auto is not available in this build."; the titles of the three new problems are this build's plain words ("The assistant took too long to answer.", "The assistant's answer could not be read.", "This mode cannot be set."). `tests/unit/outcome-unknown-problem.test.ts` lists every problem kind with `satisfies Record<ProblemKind, true>`, so the three kinds were added to its list (it then checks them against F-006's Problem schema too).

## 6. Plan documents updated

(none yet)

## 7. Progress

| Task | Time | Test command and result |
|---|---|---|
| T001 | 2026-12-05 19:24 | `npm test -- tests/contract/assistant-contract-files.test.ts`: 17 passed (**Observed**) |
| T002 | 2026-12-05 19:55 | `npm ci` exit 0; `npm run build` exit 0; `npm test` exit 1 (8 of 5,064 failed; see §2: one F-019-owned, the rest load timeouts that pass alone) (**Observed**) |
| T003 | 2026-12-05 19:40 | `npm test -- tests/contract/assistant-change-requests.test.ts`: 7 failed, 7 passed (as intended, before T005) (**Observed**) |
| T004 | 2026-12-05 19:45 | `npm test -- tests/unit/assistant-settings.test.ts tests/security/assistant-mode.test.ts tests/unit/assistant-mapping.test.ts`: 3 files failed to load (as intended, before T006) (**Observed**) |
| T005 | 2026-12-05 19:52 | `npm test -- tests/contract/assistant-change-requests.test.ts tests/unit/outcome-unknown-problem.test.ts tests/contract/seed-routing.test.ts tests/contract/access-contract-files.test.ts tests/contract/synthetic-data-contract.test.ts`: 59 passed (**Observed**) |
| T006 | 2026-12-05 19:58 | `npm test -- tests/unit/assistant-settings.test.ts tests/security/assistant-mode.test.ts tests/unit/assistant-mapping.test.ts`: 45 passed; `npm run type-check` exit 0; `npm run lint` exit 0 (**Observed**) |

## 8. How to read this change

Filled in T039.
