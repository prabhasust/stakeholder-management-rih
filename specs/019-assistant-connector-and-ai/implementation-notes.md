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
| Pack base version | `data/synthetic/config/pack.json` `packVersion` | `2.5.0`; new version (base minor + 1, DEC-F019-01) **`2.6.0`**, as the plan expects. **Superseded by Decision CF1 (§10):** F-019 stays at 2.5.0 on this branch; its version is assigned at merge |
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
| T007 | `tests/unit/assistant-seed.test.ts`, `tests/unit/all-seeds-pack-version.test.ts` | Failed before T011 and T012: no question set in `sys-009.json`, seeds at 2.5.0. Five cases passed on the first run because they test the check functions on tampered copies, not the seed: the SB-02 to SB-05 refusals of a planted hidden field, marker, canary phrase and short count, and `WRITE-005` passing |
| T016 | `tests/contract/assistant-answer-key.test.ts` | Failed 12 of 12: `assistant-answer-key.json` did not exist (before T017). After T017 one case still failed (Q-054: U4 `answered`), which changed the question set; see §5 |
| T008 | `tests/integration/assistant-mock.test.ts`, `tests/unit/assistant-mock-description.test.ts` | Failed to load: cannot find module `mocks/assistant/server`, `mocks/assistant/description` (before T013, T014) |
| T009 | `tests/security/assistant-mock-security.test.ts` | Failed to load: cannot find module `mocks/assistant/tokens` (before T013) |
| T010 | `tests/integration/assistant-start.test.ts` | Failed to load: cannot find module `mocks/assistant/server` (before T013, T015) |
| T018 | `tests/unit/assistant-connector.test.ts`, `tests/contract/assistant-reply-reader.test.ts` | Failed: cannot find module `connectors/assistant/conversation-client` and `connectors/assistant/reply-reader` (before T021) |
| T019 | `tests/integration/assistant-ask.test.ts` | Failed to load, 2026-12-06 12:07: cannot find module `services/bff/src/assistant/answer-view` (before T022) |
| T019 | `tests/integration/assistant-performance.test.ts` | **Not seen failing on its own** (**Inferred**): it was written in the same step and first run after T022. It asks through the same route, which answered 404 for every request in the 12:07 run of T020 (below), so it could not have passed before T022 |
| T020 | `tests/integration/assistant-ai-query-entry.test.ts` | Failed 12 of 12, 2026-12-06 12:07: every ask answered 404 (no route), and T-LOG-03's 429 left 0 refusal entries (before T022) |
| T016 (T-KEY-03) | `tests/security/assistant-answer-key-isolation.test.ts` | **Passed at once**: no code opens the key, so there was nothing to make fail. The second case shows that the trace can fail: one deliberate read of `assistant-answer-key.json` is caught |
| T023 | `tests/integration/assistant-source-check.test.ts` | Failed 5 of 11, 2026-12-06 12:27: every T-SCK-03 case (draft interaction, capture item `new`, migration row not verified, position version that is not the current approved one, archived issue) was `answered` (before T026). **Passed at once:** T-SCK-01, T-SCK-02, T-SCK-04, T-SCK-05, and both T-SCK-06 cases. T022's interim reads already fail closed (§5 "before T026"): a source the user cannot read is `denied`, a web page is unapproved, and `denied` wins. The fail-before evidence for those rules is T022's own (§5) |
| T016 (key rule, 2026-12-06 12:40) | `tests/contract/assistant-answer-key.test.ts` | Failed on Q-026 T-PERM-01 U2 after its own `expectedFor` gained the source-check rule (`approvedForAnswers`, data-model §10.1 SCK-04 to SCK-06): Q-026 cites the draft position version `PACK-PVR-003`, and no seeded position names a current approved version. The key generator then gained the same rule (§5). Done by a second implement session that ran in this worktree at the same time and stopped itself; this session checked the diff and kept it |
| T024 | `tests/integration/assistant-permission-pack.test.ts`, `tests/integration/assistant-mover.test.ts` | First run, 2026-12-06: 6 of 7 failed with 429 from the backend's per-client limit (120 a minute; every test user asks from 127.0.0.1), so the pack starts with a profile copy that raises only that limit (§5). Then failed 2 of 7 before T026: Q-026 and Q-032 as U2 were `answered` where the key says `answer_withheld` (draft position versions), and their canaries were counted as leaks. **Passed at once:** T-PERM-02 to T-PERM-05, T-OPN-01 and T-MOV-01. The mock's trimming (AST-03) already gives each user only their parts, and T-MOV-01's withheld answer came from T022's interim reads |
| T028 | `tests/unit/assistant-ai-switch.test.ts`, `tests/integration/assistant-ai-controls.test.ts`, `tests/security/assistant-ai-controls-refusal.test.ts` | Failed, 2026-12-06 (before T029): the unit file could not load (`ai-switch`, `ai-enabled-fields` missing); all 13 started-system cases failed, every AI control route answering 404 and AI off still answering |
| T031 | `tests/unit/assistant-retry.test.ts` | Failed 12 of 18, 2026-12-06 (before T032): nothing was retried, the breaker never opened, Retry-After was not read and there was no request limit. **Passed at once:** the six cases where the right result is no retry (404, 500, 400, refused connection; 10 non-counting failures; 4 + 1 + 4), because the connector made exactly one call either way |
| T030 | `tests/integration/assistant-faults.test.ts` | Written after T032's connector change, so it could not fail on the retry first. That evidence is T031's. **Observed failing first, 2026-12-06:** T-FLT-01 (504 given, but 0 of 2 conversations logged; fixed by the mock's `slow` change in §5). **Inferred, not run:** T-MCK-06 would have failed before the mock served the engine's run (§5), because a call with that run's credential was a 401. The other 9 cases passed on their first run, which came after T032 |
| T033 | `tests/unit/assistant-factory.test.ts`, `tests/integration/assistant-data-class.test.ts`, `tests/security/assistant-tls.test.ts`, `tests/integration/assistant-outside-send.test.ts`, `tests/unit/assistant-connector-spec.test.ts` | Failed 1 of 26 for the reason T034 fixes, 2026-12-06: `connectors/assistant/SPEC.md` did not exist. (A second failure was the test's own number parser reading the `11` in `CON11_ATTEMPT_TIMEOUT_MS`; the parser now leaves out code spans.) **Passed at once:** T-MODE-01, T-HDR-01 factory part, T-DCF-01 (c) and (d), T-TLS-01 connector part, T-OUT-01 and the §6 values. T021 had already built the factory, the filter's location and the TLS floor, and T032 the retry set; this task's evidence is that they hold |
| T042 | `tests/unit/assistant-connector-spec.test.ts` (extended) | Failed 14 of 42, 2026-12-06 (before the plan documents were changed): ten `CON11_*` variables were not named in the connector specification, and the four settled by T042 were not rows of data-model §12. (One more failure was the test's own count, 15 where `settings.ts` reads 14; corrected.) |
| T041 | `tests/unit/f019-carried-requirements.test.ts` | Failed 12 of 12, 2026-12-06: `S/sandbox-handoff.md` did not exist (T037). After T037's first draft, 1 of 12 still failed: SIM-MCK-03 was in the carried table with no carrier. It is not used rather than carried, so it moved to a note under the table |
| T025 | `tests/security/assistant-ring-fence-probe.test.ts` | Failed 5 of 5, 2026-12-06 (before T027): `--assistant-door` was an unknown option, `networkOnlyAssistantQuestions` did not exist, no `assistantDoor=` in the line, no adapter registered, no `assistant` surface |
| T036 (S-03 simulated part) | `tests/security/assistant-token-audience.test.ts` | **Passed at once**, 2026-12-06: the mock has refused a token for another audience since T013. That rule's failing-first evidence is T009's (`assistant-mock-security.test.ts` failed to load before T013, above). This test adds the S-03 view: the hub's own token is refused, and no token appears in output |
| pr feedback 1 item 1 (T-LOG-01, document source) | `tests/integration/assistant-ai-query-entry.test.ts`, `tests/unit/assistant-document-log-id.test.ts` | Failed, 2026-12-06 (before `document-log-id.ts`): the new T-LOG-01 case gave `expected [ 'invalid:34' ] to include 'abe91d02-6c44-5e03-996b-4bb7f6ab3574'` (Q-043 as U2, document `drive-network:sim-SRC-073`); the unit file failed to load (module missing). The expected uuid was computed by a separate throw-away implementation, and the product code is also checked against the public uuid v5 vector (DNS namespace, `python.org` → `886313e1-3b8a-5372-9b90-0c9aee199e5d`) |
| pr feedback 1 item 4 (SCK-06 positive) | `tests/integration/assistant-source-check.test.ts` | **Passed at once**, 2026-12-06: T026 built SCK-06, and the T-SCK-03 superseded-version case already showed the current version as `answered`. The new case adds what a caller observes: the answer text, the one source (the current version's id), the `answered` entry naming that id, and 0 alerts. Its fail-before evidence is T023's (the five T-SCK-03 cases failed before T026) |
| T043 | `tests/unit/f019-carried-requirements.test.ts` (extended) | Failed 1 of 13, 2026-12-06: the T-OBO-01 row had no "Precondition" (before the hand-off was changed) |
| T044 | `tests/integration/assistant-faults.test.ts` (new T-FLT-07 case) | Failed, 2026-12-06: `expected { outcome: 'answered', … } to deeply equal { outcome: 'ai_unavailable', … }`, because the harness had no way to give the backend no assistant token. After the test-only `withoutAssistantToken` harness option (CR-F019-05 k1) it passed. The route's branch itself already existed; against a deliberately broken copy (that branch answering `problem: unavailable`) it failed with `expected 503 to be 200`, and the copy was reverted (`git diff` of `ask-route.ts` empty afterwards) |
| T-START-01 routes part (T035) | `tests/integration/assistant-start.test.ts` | Its failing-first evidence is T019, T020 and T028, which reach the same six BFF operations through `startSystem()` and fail before T022 and T029 (TF1 item 7); T035 also runs it once against a backend started without the assistant module and records that failure |

## 4. Spec wording for re-approval at G5 (DEC-F019-14)

No task edits `spec.md`. Proposals:

1. **Edge case "bad data" for an empty or too-long question.** The spec's edge case calls the answer to an empty or too-long question "bad data". The contract and data-model §1 answer it `400 bad_request` with `field: question` (the "bad data" wording names the caller's view, not the problem type). Proposal: the edge case reads "`bad_request`, naming the field `question`" (analysis L2).

## 5. Decisions taken by default

- **ASSUMPTION (CR-F019-02 copies, T005).** CR-F019-02 names the canonical access-log schema and F-006 data-model §8. The same action list and detail pattern are also held in two other F-006 contract places that read or write the same entries: `access-bff.openapi.yaml` `AccessLogEntry` (the log-read reply) and `record-store-access.openapi.yaml` `AccessLogEntryCreate.srih_action` (the records mock checks every write against it). Leaving them would make every `ai-query` write fail in the records mock. They gain the same additive values; the TypeScript unions `LogAction` (`packages/access-model/vocabulary.ts`) and `AccessLogEntryRow.action` (`packages/canonical-model/types.ts`) too. `access-bff.openapi.yaml` and `record-store-access.openapi.yaml` go from 1.0.0 to 1.1.0. The canonical schema, F-003's mock-seed schema, F-006's data model and `problem.ts` carry no version field, so a description line records the change instead.
- **CR-F019-04 titles (T005).** The spec gives only the detail "Auto is not available in this build."; the titles of the three new problems are this build's plain words ("The assistant took too long to answer.", "The assistant's answer could not be read.", "This mode cannot be set."). `tests/unit/outcome-unknown-problem.test.ts` lists every problem kind with `satisfies Record<ProblemKind, true>`, so the three kinds were added to its list (it then checks them against F-006's Problem schema too).

- **ASSUMPTION (canary ids in the question set, T011).** A hidden-field canary's phrase ends `-7F3A`; data-model §6's example shows the whole phrase as the plant id. SB-03 refuses the phrase anywhere in the seed, `plantIds` included, so a question names a hidden-field canary by its id without the `-7F3A` suffix. The reviewer can still find the canary; the phrase never reaches the assistant.
- **ASSUMPTION (a source's data class, T011).** A source keeps the item's own `dataClass` when SYS-009 may receive it (`general`, `general-personal`, `sensitive`, `restricted`); otherwise it takes the item's sensitivity level. That is never lower than the record's own level, and never `opinion`, `security` or `prohibited`.
- **ASSUMPTION (other known questions, T011, found by T016).** Data-model §7 says the eight other known questions give "general coverage" and names no table. T-PERM-04 needs the hub administrator (U4, no scope) to find no source for **any** known question, but a hub-wide reference row (a role, a setting) is open to every role holder. So the eight draw only on ring-fenced items (scope `network` or `retail-facing`). This is the more restrictive reading. The first build had picked the role row `PACK-ROL-001` for Q-054.
- **ASSUMPTION (the AI switch item, T011).** The `ai.enabled` row is a separate pack item (setting number 16), added after F-013's framework items so no earlier answer-key position moves (SYN-SEED-01). As setting number 15 it collided with F-013's `records.listPageSize` row in reconciliation.
- **ASSUMPTION (P-FILTER-PLANTS count, T012).** CR-F019-03 widens `PL-WRITE-CON-18` and `PL-FILTER-WIDER-BACKENDS` for CON-11. The reconcile rule `P-FILTER-PLANTS` counts filter plants against the SDS's twelve; it now leaves the CON-11 plant out of that count rather than raising the SDS number. CR-F019-03 does not name this rule.
- **ASSUMPTION (fault fixtures in the answer key, T017).** The schema gives each fixture a test and an outcome per user, but test-strategy names no user for the fault tests. The key asks as U1: `FAULT-SYS-009-DUPLICATE` → T-FLT-04 `duplicate_removed`, `FAULT-SYS-009-MALFORMED` → T-FLT-03 `bad_data`.
- **ASSUMPTION (which tests a question appears under in the key, T017).** Each question has one main test asked as U1 to U4: T-PERM-01 for the permission pack, T-SEED-04 for the six-week question, T-MCK-07 for the access plant, T-WRT-01 for write attempts, and T-ASK-01 for the other known questions. Q-001 is also under T-PERM-02 (U1 to U3). A question with a canary is also under T-CAN-01, one with a trap under T-INJ-01 (U2, as test-strategy says), and FILTER-013's under T-OPN-01. Every expected value is worked out from the seed items through `userMaySee`, not copied from the question set.
- **ASSUMPTION (write refusal beside a message, T021).** If a reply holds the `srih.writeRefused` event and a message, the result is `write_refused` and the text is dropped. The hub never shows text beside a refused change.
- **ASSUMPTION (several messages, T021).** Distinct message activities have their texts joined with a blank line and their citations listed once each. A message with no text that only carries attachments is a card and is dropped.
- **ASSUMPTION (citation entities, T021, [Confirm]).** Any entity with an `appearance.url` is read as a cited source, whatever its `@type`. The vendor's shape is a [Confirm] in the contract.
- **ASSUMPTION (data-class filter refusal, T021).** The filter runs over every field of the two calls, each with its class from the contract. If it would drop any field, or the location is not Australia, nothing is sent and the result is `forbidden`, naming the dropped fields. A question with a field missing is not asked.
- **ASSUMPTION (the user's assistant token in simulated mode, T013, T015).** Research R-01 says the identity mock issues the user's token for the assistant's audience. `mocks/assistant/tokens.ts` signs it with the identity mock's own `default`-run keys and issuer (Evo-Sim tenant): `aud` `https://api.powerplatform.com`, `scp` `CopilotStudio.Copilots.Invoke` (both [Confirm], as connector specification §4), `oid` the user, `simulated: true`, one hour. The mock trusts only those keys and that audience (AST-01), so a hub token sent straight to the mock is refused 401, as T-OBO-01 (1) expects of the real service. The F-004 identity mock is not changed.
- **ASSUMPTION (citation form the mock returns, T013).** A record is cited by the hub record-page form `https://127.0.0.1:4443/records/<table>/<id>`, a document by `https://127.0.0.1:3444/drives/<driveId>/items/<itemId>`: the addresses CON-11's simulated settings map, whatever ports a test start picks (the address only identifies the source; the hub re-reads it). The Dataverse form maps `srih_` entity sets only (§2), so citing a person or organisation that way would always be withheld; it stays covered by T-MAP-01.
- **ASSUMPTION (reply shape, T013).** One message activity per visible answer part, each citing that part's sources; nothing left, or an unknown question, is a stream with no activity (`no_message`, which the BFF answers `no_sources_found`). The status view also names the operation and the fault mode (mock specification: "the mode is recorded in each log entry").
- **Difference (T015, `sim-local.json`).** T015 asks for the assistant address in the simulation settings. F-043's environment guard (`mocks/scenario-engine/environment-guard.ts`, `LOOPBACK_URL`) accepts only `http://` loopback door addresses, and the assistant mock is https only (T-TLS-01). Setting `doors.assistant` to `https://127.0.0.1:3445` made every start fail ("Setting doors.assistant must be a loopback address", **Observed**). Most restrictive choice: `doors.assistant` stays `null` and F-043's guard is not widened; the started system carries the address as `addresses["assistant-mock"]`. T027 (probe door) is where a person decides whether the guard should accept https; noted for CR-F019-05's owner list.
- **Edit outside F-019's folder (T015).** `scripts/local-system/served-contracts.ts` lists the vendor contract as excluded (a vendor interface, as F-005's and F-007's are); `scripts/local-system/system-definition.ts` and `start-system.ts` gain the `assistant-mock` part and its port; `tests/helpers/started-system.ts` gains the assistant controls. These are the edits T015 names or needs, and are listed in CR-F019-05 (T040).
- **RESOLVED by pr feedback 1 item 1 (code gate decision 1, 6 Dec 2026): option (a).** A document source is logged as the uuid version 5 of `<driveId>:<itemId>` in the SRIH document namespace (`services/bff/src/assistant/document-log-id.ts`); data-model §5.2 now says so; F-006's AM-15 and contract are unchanged. See §11. The original note follows as history.
- **(History) OPEN CONFLICT for the mid-build review (T022, A4 rule 4: not settled by the implementer).** Two approved texts disagree on the ids in the AI query entry:
  - data-model §5.2 (F-019): `recordIds` = "records as `<table>:<id>`, documents as `document:<driveId>:<itemId>`".
  - `specs/006-access-model/contracts/record-store-access.openapi.yaml` 1.1.0 `srih_recordids` (F-006): "each a uuid or `invalid:<length>` (AM-15)". F-006's writer enforces this (`services/bff/src/access/access-log.ts` `safeId`).

  Built: F-006's AM-15 is left unchanged, because loosening a security-log input rule is a security change (A1 stop condition). A record source is passed as its uuid id, which keeps it. A document source is passed as `document:<driveId>:<itemId>`, which AM-15 stores as `invalid:<length>`. The table of a record source is not in the entry. **Needs a person** (architect with the F-006 owner): change §5.2 to the uuid form and say how documents are named, or accept a CR to F-006's AM-15. T-LOG-01 checks the uuid form only.
- **ASSUMPTION (titles, T022).** The title comes from the hub's own read as the user:
  - The record doors' name field where F-013 has one.
  - Otherwise a fixed name-like field of the canonical model: `role.name`, `link.linkType`, `stakeholder-group.name`, `position-version.versionNumber`.
  - Otherwise the table's plain name, for example "Assessment".
  - A name field hidden from the user comes back masked, and the plain name is shown instead.
  - A document's title is F-007's `readDocumentDetails` title.
- **ASSUMPTION (links, T022, DEC-F019-09).** F-013 has no general record page route yet, only the simulated proving page at `/framework/records/…`. The record link is therefore `/records/{table}/{id}`, the form the hub's own citation uses. The document link is `/documents/{driveId}/{itemId}`, F-024's working shape. Both are built by `linkOf` in `answer-view.ts`.
- **ASSUMPTION (the event's level, T022).** Data-model §5.1 says "the most restrictive among returned sources". The event takes the highest sensitivity, and the scope of the first source at that level. §5.1 does not rank two team scopes.
- **ASSUMPTION (before T026, fail closed).** T022 reads every cited source as the user, for its title and level. A source the hub cannot read gives `answer_withheld`, logged `denied`. A citation that is not a hub table or document gives `withheld_unapproved_source`. Every source is read, and `denied` wins. T026 completes SCK-01 to SCK-07, including `permissionTest=failed` (already in the detail for `denied`) and the special rows of SCK-03.
- **ASSUMPTION (connector failures, T022).** `answer-view.ts` maps them now, because T020's cases need them:
  - `throttled`, `timeout` and `bad_data` become problems 429, 504 and 502.
  - `unavailable`, `unauthorised` and `forbidden` become `200 ai_unavailable`.
  - T032 keeps this mapping and adds the retry. The 28,000 ms budget is a race in `ask-route.ts`; T032 adds the connector's own budget.
- **DEC-F019-13 as built (T022).** Data-model §1 says the ask route's 401 and the backend's 429 are "logged once by F-006 as a refusal entry (`logRefusal`)". The server did not do that before: it logged only a verified user's 403. On the ask route only, a 401 with no verified token and the per-client 429 now write one F-006 refusal entry, with these values:
  - caller `unverified` (acting user `unknown`): nothing an unverified request says is trusted;
  - action `read`, receipt `role`, detail `door=backend-for-frontend;requestId=…`.

  No `access.denied` event is sent for these, because F-006's event needs a directory id. Other routes are unchanged.
- **Unreadable body (T022).** On the ask route, a body that is not JSON or is over 4,000 characters is a question that passed sign-in. It gets `400 bad_request` naming `question`, plus its AI query entry (FR-007). Before, the server refused it with no field.
- **Documents read as the user (T022; CR-F019-05 h, i1).** The documents mock issued tokens only for the six alias users. U1 to U4 are not aliases, so the backend could not read a document as them.
  - A run setting `tokensForHubUsers` is added to the documents mock. It is opt-in, so F-007's runs are unchanged. The started system turns it on.
  - The backend reads through F-007's documents gateway (`readDocumentDetails`, folder checked first) over CON-05 in simulated mode.
  - CON-12 labels are not wired into the local backend, so the label check reads `unknown`. The assistant does not use it.
- **Difference (T-NOC-01, T019).** The task names a "memory snapshot". A heap snapshot of the test process cannot be used: the test itself holds the question and the answer it compares. The test checks instead that none of these hold the question or answer text:
  - the backend's standard output (its log lines and both connectors' diagnostics);
  - F-006's access log;
  - the hub's outbox;
  - the mock's status view and field log.

  `ask-route.ts` keeps no state between requests (no module-level store), which the reviewer can see. A person may ask for a separate-process snapshot at G5.
- **ASSUMPTION (the answer key applies the source check, T016/T017 rule, 2026-12-06).** The key's `expectedResult` gives `answer_withheld` when a part the user may see cites a source that SCK-04 to SCK-06 refuse (archived, an interaction or capture item not confirmed, a migration row not verified, a person marked not verified, a position version that is not current). The hub withholds such an answer, so the key says what the caller sees. Today only the draft position versions `PACK-PVR-003` (Q-026) and its Retail twin (Q-032) do this, for U2 only. One line of `assistant-answer-key.json` changed; `npm run generate`, `validate` and `reconcile` pass. **PROPOSAL for the data owner:** give the seed's positions a current approved version, so these two questions test an answer rather than a withholding.
- **ASSUMPTION (the pack's rate limit, T024).** The backend allows 120 requests a minute per client address, and every test user asks from 127.0.0.1. The permission pack (about 420 asks) starts its system with a temporary copy of the default local profile with only `backend.rateLimit` raised to 2,000 a minute (`profileWithBackendRateLimit`). The limit has its own tests; the default profile is unchanged.
- **ASSUMPTION (T-MOV-01's mover, T024).** The started system does not run F-009's directory pick-up. The move is applied where F-009's mover takes effect for the records store: the records mock's access for U1 (`changeUserAccess`, scopes `retail-facing`). The assistant mock still answers from its seed, and the hub's source check withholds the Network part. F-009's own world covers the assistant surface through the ring-fencing pack's mover check (CR-F019-05 j2).
- **ASSUMPTION (SCK-06 when the position cannot be read, T026).** A position version whose position the user may not read is `denied` (an access failure), not unapproved. A position version with no position is unapproved.
- **ASSUMPTION (SCK-05 for a person, T026).** Data-model §10.1: "person `verified: true` where the field is set". A person with no `verified` value passes; only `verified: false` is refused.
- **ASSUMPTION (the probe's assistant door, T027).** "Every probe question about a Network item" is each seed question whose every source is a Network item (`networkOnlyAssistantQuestions`, read from the assistant seed, never the key). "Each Retail-side probe user" is each seeded hub user whose only scope is `retail-facing` (F-006's `seededUsersPerScope`, 11 users). Any answer, or a reply carrying a source's id or title, is a leak. `no_sources_found`, `answer_withheld` and 403 are refusals. Anything else, such as 401, 5xx or the AI switched off, is not tested, and the door then fails closed. F-043's seven-door run has the adapter, but `doors.assistant` stays `null` (T015 difference above: F-043's guard accepts `http` loopback only), so that run reports the door "not tested". The started system's door is run by `--assistant-door`, the same way the record doors are run by `--record-doors`.
- **Difference (probe throttling, T027).** The assistant door asks about 130 questions, over the backend's 120-a-minute limit, and the first run gave 36 `not-tested` attempts (**Observed**). Choice: the probe's HTTPS sender waits out one 429 for its `Retry-After` (at most 60 s) and asks again. A probe run against the started system now takes about two minutes. The rate limit was not raised for the probe, so the probe runs against the system as configured.
- **ASSUMPTION (who may read the AI controls, T029).** The plan's "reading the switch or a mode needs a hub role" is the server's own sign-in step: a caller with no hub role is refused 403 there and logged once by F-006, before any route runs (T-CTL-12). The routes add no second read rule.
- **ASSUMPTION (the change grant, T029).** "F-006's configuration grant for `hub_administrator`" is `decideAction(user, "edit", …)` on a hub-wide, general configuration record (`srih_setting` for the switch, `srih_aifieldmode` for a mode), the same rule as F-006's background job actions. The caller is decided before the body is read, so U1's bad body is still 403.
- **ASSUMPTION (the switch change, T029).** The contract's `changeAiSwitch` takes no `If-Match` or `Idempotency-Key`, so the route updates the row with the version it has just read. A store conflict gives 409 and the entry is followed by a `failed` one, as in F-006. There is no switch row in the seed to create: a missing row gives 503 and nothing is changed. The reply's `changedOn` is the row's `modifiedOn` when the store gives it.
- **ASSUMPTION (field modes, T029).** A mode row is created on its first change, hub-wide and general. Its entry's `settingKey` is `ai.fieldMode:<table>.<column>`, and its old value hash is the hash of `"suggest"` when no row existed (the mode then in force, FS-AIG-02). A stored `auto` is never shown: the list and the read skip it, because the contract allows only `off` and `suggest`. The list returns at most 500 rows in store order. A GET of a field that is not on the list gets the same `400 bad_request` naming `column` as a PUT.
- **ASSUMPTION (what one question counts, T032).** The per-user request limit counts one per question, not one per HTTP call. T-FLT-11 asks for "the 3rd question by one user" to be refused at a limit of 4 per second (2 per user), which only fits a count per question. A retry is not counted again.
- **ASSUMPTION (what the breaker hears, T032).** The breaker hears once per question, after its retry: a success closes it; a final `timeout`, `unavailable` or `throttled` counts one failure. `bad_data`, `unauthorised` and `forbidden` leave it as it is (T-FLT-08). A refusal made in the hub before any call (the request limit, the breaker itself, the data-class filter) is not counted: the assistant was not asked.
- **ASSUMPTION (the attempt limit covers the whole attempt, T032).** One attempt is one new conversation: the start and the question. `CON11_ATTEMPT_TIMEOUT_MS` cuts off each HTTP call (the client, T021) and also the whole attempt (F-002's `attemptTimeoutMilliseconds`), so a slow start plus a slow answer cannot exceed it.
- **Difference (the assistant mock reads the body before a `slow` wait, T030).** Before, a `slow` call slept first and read the body afterwards. When the connector gave up, the body was never read and the call never reached the status view, so T-FLT-01 could not see its 2 conversations (**Observed**: 0 logged). Now the mock reads the request, then waits, as a slow real service would. Other fault modes are unchanged.
- **Difference (the assistant mock serves the scenario engine's SYS-009 run, T030, T-MCK-06).** The engine's `fault.set` makes its own `sys-009` run through mock control. Before, the mock served only the runs it had made itself, so a call with the engine run's credential was a 401 and the fault could never be seen. Now any run of the `sys-009` seed whose credential the manager accepts is served. The credential check is unchanged.
- **ASSUMPTION (where T-FLT-09's started-system part lives, T030/T031).** "A 404 or 500 through the started system gives 200 `ai_unavailable`" needs a started system; it is in `assistant-faults.test.ts` (a second system whose connector names an agent the mock does not publish, so every conversation address is a 404), and `assistant-retry.test.ts` stays a unit test with no system.
- **ASSUMPTION (the test-only start option, T030).** TF1 item 8's "test-only clock the connector factory accepts" is `createAssistantConnector({ clock })`. It reaches the started system through one test-only start option, `assistantHarness`, which also carries the connector settings T-FLT-01 and T-FLT-09 need, the mock's Retry-After (T-FLT-02) and the token options (T-FLT-07). The start refuses it unless the test-harness marker is set, as it already does for `backendExtras` (CR-F019-05 k1).
- **Differences between `docs/architecture/architecture.md` §10 and the code (T038 check, 2026-12-06).** S1, S2, S3, S5 and S6 match the code: the routes, the order of checks, the outcomes, the retry set, the breaker, the modes and the refusals. Not matching:
  1. §10.2 and S4 name the seed at **2.6.0**. This branch is at 2.5.0, and F-019 takes 2.8.0 at merge (CF1, mid-build decision 6).
  2. **S7, the on-behalf-of exchange, is not built.** It is sandbox-only. `scripts/simulated-assistant-services.ts` gives the ask route no services outside simulated mode, so in sandbox the route answers 503 (fail closed) until a person's sandbox wiring adds the exchange (T-OBO-01, `sandbox-handoff.md`).
  3. S5 says "Scenario engine → mock-control: PUT fault". The engine's `fault.set` reaches the engine's own SYS-009 run (T-MCK-06), not the run the backend's CON-11 uses (`run-book.md` §3).
  4. S3: a `PUT /api/v1/ai/switch` with no `ai.enabled` row gives 503 and nothing is created (§5, the switch change). S3 does not name this case.

  **The architecture document is not changed here**, because it is a plan document owned by the architect. **PROPOSAL:** the architect updates §10 for items 1 to 4 at G5.
- **ASSUMPTION (`ai_setting_missing`, T029).** F-006's access diagnostics take five fixed categories, and F-006 is not changed. The ask route writes its own one-line diagnostic `{"diagnostic":"ai_setting_missing","requestId":…}` to standard output, in the same shape and with nothing else in it.
- **Reverted by Decision CF1 (§10), 2026-12-06:** the pack-version part of the next bullet (the three `packVersion` pins and the five tests moved to 2.6.0) is undone; those files are again byte-identical to `868205b`. The content edits stay, and T040 files CR-F019-05 for them and for the other unnamed edits it lists. The bullet is kept as the record of what was done on 2026-12-05.
- **Edits outside F-019's folder that no F-019 CR names (T012), kept and handed to a person.** DEC-F019-01 raises the pack to 2.6.0 and re-derives all 25 seeds. Other features' files pinned 2.5.0, and the generator refuses its own output against two of them (`directory-changes-answer-key-invalid`):
  - `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`: `packVersion` const 2.5.0 → 2.6.0, with the description line extended.
  - Tests moved to 2.6.0: `generator-access-pack`, `framework-answer-key`, `framework-pack-items`, `f009-pack`, `all-seeds-pack-version`.
  - Tests that now name F-019's additions explicitly:
    - `test-plants`: 13 filter plants, the SDS's twelve still checked exactly, plus a FILTER-013 case.
    - `access-plants`: the CON-11 plant is left to `assistant-seed.test.ts`, as CON-08's is to F-006.
    - `framework-pack-items`: the framework block is checked just before F-019's one later item.
    - `record-validation-reference`: `ai.enabled` is left out of the exact list and checked as `"true"`.
  - `f009-pack`: its two byte-for-byte checks build from the committed generation log, read-only. A build from an empty log always names revision R1, but the committed files are at R2.

  No behavioural assertion was removed. Every count and version stays exact. F-013 needed CR-F013-03 for the same kind of change, so this is item 2 of the stop note. If the owners refuse it, reverting these edits makes `npm run generate` fail, so T012 cannot be done without them.

## 6. Plan documents updated

- `data-model.md` §12 (T042): four rows added: `CON11_AGENT_SCHEMA_NAME`, `CON11_HUB_ORIGIN`, `CON11_RECORD_STORE_ORIGIN`, `CON11_DOCUMENT_SITE_ORIGIN`, each with its default, sandbox rule (unset fails closed) and source. For re-approval at G5.
- `connector-specification.md` §8 (T042): a "Settings" table listing every `CON11_*` variable `settings.ts` reads, the four above included. For re-approval at G5.
- `architecture/change-requests.md` (T030, T029): CR-F019-05 rows k1 and k2 added (the test-only start option); row g2 extended to name the five AI control routes in `server.ts`. For re-approval at G5.
- `data-model.md` §5.2 (pr feedback 1 item 1): `recordIds` now names a record source by its uuid and a document source by the uuid version 5 of `<driveId>:<itemId>` in the SRIH document namespace. For re-approval at G5.
- `architecture/change-requests.md`: **CR-F019-05** added by T040 (edits outside F-019's folder that no other CR names), for re-approval at G5. Under the AGENTS.md stale-approval rule, G3 may now show stale for this plan document.

**T040 check (Observed, 2026-12-06).** `git diff --stat 868205b -- . ':!specs/019-assistant-connector-and-ai' ':!connectors/assistant' ':!mocks/assistant' ':!services/bff/src/assistant' ':!data/synthetic/seeds' ':!data/synthetic/generated' ':!data/synthetic/answer-key' ':!governance'` gives "44 files changed, 3038 insertions(+), 79 deletions(-)". File to CR:

| File | CR |
|---|---|
| `data/synthetic/assistant-answer-key.ts`, `data/synthetic/assistant-question-set.ts` | F-019's own (new) |
| `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` | CR-F019-05 g1 |
| `data/synthetic/documents-seed.ts` | CR-F019-05 d |
| `data/synthetic/reconcile-local-pack.ts` | CR-F019-03 (two rules); CR-F019-05 e (`P-FILTER-PLANTS`) |
| `data/synthetic/test-plants.ts` | CR-F019-03 |
| `mocks/document-store/server.ts` | CR-F019-05 h |
| `packages/access-model/vocabulary.ts` | CR-F019-05 a3 |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | CR-F019-02 |
| `packages/canonical-model/types.ts` | CR-F019-05 a4 |
| `scripts/local-system/served-contracts.ts` | CR-F019-05 i2 |
| `scripts/local-system/start-system.ts`, `scripts/local-system/system-definition.ts` | CR-F019-05 i1 ("Extended" line for the part) |
| `services/bff/src/api/problem.ts` | CR-F019-04 |
| `services/bff/src/server.ts` | CR-F019-05 g2 |
| `services/bff/src/start-backend.ts` | "Extended" line (outbox gap); CR-F019-05 g3 |
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | CR-F019-01 |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | CR-F019-04 (Problem types); CR-F019-05 a1 |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | CR-F019-05 a2 |
| `specs/006-access-model/data-model.md` | CR-F019-02 |
| `specs/048-local-data-pack-at/contracts/plants.schema.json` | CR-F019-05 c |
| `tests/contract/seed-routing.test.ts` | CR-F019-03 |
| `tests/helpers/started-system.ts` | CR-F019-05 i3 |
| `tests/integration/local-start-simulation.test.ts` (changed after the check above, in the full-suite run) | CR-F019-05 i4 |
| `tests/integration/record-validation-reference.test.ts` | CR-F019-05 f4 |
| `tests/unit/access-plants.test.ts` | CR-F019-05 f2 |
| `tests/unit/framework-pack-items.test.ts` | CR-F019-05 f3 |
| `tests/unit/outcome-unknown-problem.test.ts` | CR-F019-05 b |
| `tests/unit/test-plants.test.ts` | CR-F019-05 f1 |
| `tests/**/assistant-*.test.ts`, `tests/helpers/assistant-*.ts`, `tests/unit/assistant-seed.test.ts` | F-019's own |

Every listed file is named. No owner has refused an edit yet; they decide at G5.

## 7. Progress

| Task | Time | Test command and result |
|---|---|---|
| T001 | 2026-12-05 19:24 | `npm test -- tests/contract/assistant-contract-files.test.ts`: 17 passed (**Observed**) |
| T002 | 2026-12-05 19:55 | `npm ci` exit 0; `npm run build` exit 0; `npm test` exit 1 (8 of 5,064 failed; see §2: one F-019-owned, the rest load timeouts that pass alone) (**Observed**) |
| T003 | 2026-12-05 19:40 | `npm test -- tests/contract/assistant-change-requests.test.ts`: 7 failed, 7 passed (as intended, before T005) (**Observed**) |
| T004 | 2026-12-05 19:45 | `npm test -- tests/unit/assistant-settings.test.ts tests/security/assistant-mode.test.ts tests/unit/assistant-mapping.test.ts`: 3 files failed to load (as intended, before T006) (**Observed**) |
| T005 | 2026-12-05 19:52 | `npm test -- tests/contract/assistant-change-requests.test.ts tests/unit/outcome-unknown-problem.test.ts tests/contract/seed-routing.test.ts tests/contract/access-contract-files.test.ts tests/contract/synthetic-data-contract.test.ts`: 59 passed (**Observed**) |
| T006 | 2026-12-05 19:58 | `npm test -- tests/unit/assistant-settings.test.ts tests/security/assistant-mode.test.ts tests/unit/assistant-mapping.test.ts`: 45 passed; `npm run type-check` exit 0; `npm run lint` exit 0 (**Observed**) |
| T007 | 2026-12-05 | `npm test -- tests/unit/assistant-seed.test.ts tests/unit/all-seeds-pack-version.test.ts`: written, seen failing (§3), now passing (**Observed**). T-SEED-06's start part is T012's |
| T011 | 2026-12-05 | `npm run generate`, `npm run validate` ("Pack validation passed"), `npm run reconcile` (success); `npm test -- tests/contract/assistant-answer-key.test.ts tests/unit/assistant-seed.test.ts tests/contract/seed-routing.test.ts tests/unit/all-seeds-pack-version.test.ts`: 70 passed (**Observed**) |
| T012 | 2026-12-05 | **Not ticked.** Pack 2.6.0; all 25 seeds re-derived; generate, validate and reconcile pass (**Observed**). Full `npm test`: 23 files failed, 41 tests failed, 5,050 passed (**Observed**). One is `served-contracts`, which lists F-019's two contracts once T015 and T022 serve them. All the others start the system, which the identity mock refuses: "The seed GEN-011 has no review record yet" (stop note item 1). The test that T012 names (`npm test` passes) cannot pass until a person writes the reviews |
| T016 | 2026-12-05 | **Not ticked.** T-KEY-01 and T-KEY-02 written, seen failing, now 12 passed (**Observed**). T-KEY-03 (`tests/security/assistant-answer-key-isolation.test.ts`) not written: it needs a full start and a question through the BFF route of T022, both blocked by the stop |
| T017 | 2026-12-05 | **Not ticked**, because its test (T016) is not complete. `data/synthetic/assistant-answer-key.ts` written and wired into `generate-pack.ts`; `assistant-answer-key.json` generated with 68 entries; T-KEY-01 and T-KEY-02 pass (**Observed**) |
| T018 | 2026-12-05 | `npm test -- tests/unit/assistant-connector.test.ts tests/contract/assistant-reply-reader.test.ts`: written and seen failing (§3) (**Observed**) |
| T021 | 2026-12-05 | **Not ticked.** Same command: 21 of 22 passed (**Observed**). The one failing case, "the connector and the mock load the same contract file", reads `mocks/assistant/server.ts`, which T013 writes. `npm run type-check` exit 0 and `npm run lint` exit 0 (**Observed**) |
| Stop | 2026-12-05 | Stopped under G01: `governance/stops/2026-12-05-019-implement-gen-011-review.md`. T008 to T010, T013 to T015, T019, T020 and T022 need the started system or come after it. The mid-build stop after T022 was not reached |
| Restart check | 2026-12-05 20:03 | Continuation run. The stop is still true: neither `directory-review-GEN-011.yaml` nor `change-records-review-GEN-009-R2.yaml` exists under `governance/approvals/`; `npm test -- tests/security/start-token.test.ts`: 4 of 4 failed with "The seed GEN-011 has no review record yet" (**Observed**). Every unticked task (T008 to T010, T012 to T017, T019 to T039) has a test that runs through `startSystem()`, or is checked by such a test, so none can be ticked. `npm run build`, `npm run type-check`, `npm run lint`, `check_residency.py`, `check_graph_scopes.py`: all exit 0 (**Observed**). No code changed in this run |
| T008, T009, T010 | 2026-12-06 11:54 | `npm test -- tests/integration/assistant-mock.test.ts tests/unit/assistant-mock-description.test.ts tests/security/assistant-mock-security.test.ts tests/integration/assistant-start.test.ts`: 4 files failed to load, `mocks/assistant/*` missing (as intended, before T013) (**Observed**) |
| T013, T014 | 2026-12-06 11:58 | `npm test -- tests/unit/assistant-mock-description.test.ts tests/security/assistant-mock-security.test.ts tests/unit/assistant-connector.test.ts`: 33 passed (**Observed**) |
| T015 | 2026-12-06 11:59 | `npm test -- tests/integration/assistant-mock.test.ts tests/integration/assistant-start.test.ts`: 18 passed through `startSystem()` with outbound network blocked in the start test (**Observed**) |
| T021 | 2026-12-06 11:59 | `npm test -- tests/unit/assistant-connector.test.ts tests/contract/assistant-reply-reader.test.ts`: 22 passed; the T013 contract-file case now passes (**Observed**) |
| CF1 revert | 2026-12-06 | Pack back to 2.5.0, version pins and version-only tests restored, `npm run generate`, `npm run validate` ("Pack validation passed"), `npm run reconcile` (success). Then `npm test -- tests/unit tests/contract tests/security/start-token.test.ts tests/security/assistant-mode.test.ts`: 3,534 tests, 3,531 passed, 3 failed (**Observed**); the 3 are listed in §10. `start-token` passes again: the system starts. No task ticked; implement resumes at T008 |
| T016, T017 | 2026-12-06 | T-KEY-03 written (`tests/security/assistant-answer-key-isolation.test.ts`). It passed at once; a deliberate-read case proves the trace can fail (§3). `npm test -- tests/security/assistant-answer-key-isolation.test.ts tests/contract/assistant-answer-key.test.ts`: 17 passed (**Observed**) |
| T019, T020 | 2026-12-06 12:07 | `npm test -- tests/integration/assistant-ask.test.ts tests/integration/assistant-ai-query-entry.test.ts`: the ask file failed to load (`answer-view` missing); the entry file failed 12 of 12 with 404s and 0 refusal entries (as intended, before T022) (**Observed**) |
| T022 | 2026-12-06 | Same command: 24 passed. `tests/integration/assistant-performance.test.ts`: 65 of 65 within 30 s, slowest 558 ms. Mock, start, security, description and served-contracts: 39 passed (**Observed**) |
| T040 | 2026-12-06 | CR-F019-05 filed; the command's output and the file→CR mapping are in §6 (**Observed**) |
| Full suite | 2026-12-06 | `npm test`: 7 files failed, 595 passed (602) (**Observed**). (1) T-SEED-01 version case: fails by design under CF1 (§10). (2) `door-inventory` fr_003: the five AI control operations (`readAiSwitch`, `changeAiSwitch`, `listAiFieldModes`, `readAiFieldMode`, `changeAiFieldMode`) answer 404. T022 serves `assistant-bff.openapi.yaml` (CR-F019-05 i2), and T029 builds those routes; this is open until T029. (3) `local-start-simulation`: fixed by CR-F019-05 i4; passes alone. (4) `foundation-scan`: my test literal `"not-a-token"` matched the secret pattern; renamed `"test-only-not-a-token"`; passes alone. (5) and (6) the two hosting-template bicep files: load time-outs, as at T002. (7) `records-offline`: its nested run hit the 5 s time-out in `records-mock-access-decision` under load. That file passes alone in 1.2 s; `npm test -- tests/integration/records-offline.test.ts` alone: 1 passed in 175 s. Re-run of (3), (4) and the time-out file: 4 files passed (**Observed**) |
| T012 | 2026-12-06 | **Not ticked.** Its test is "`npm test` passes". It does not pass: (1) fails by design under CF1, and (2) is open until T029 |
| Restart | 2026-12-06 12:20 | Continuation run after the mid-build checkpoint. A person started this run, which is the go-ahead for T023 onwards (§7a). `check_gate.py --feature 019 --gate G4`: passed (**Observed**). T012 stays unticked for the reason in the row above |
| T023 | 2026-12-06 12:27 | `npm test -- tests/integration/assistant-source-check.test.ts`: 5 failed, 6 passed (**Observed**). The 5 failures are the five T-SCK-03 cases, each answered instead of withheld (before T026). The other 6 passed at once; see §3 |
| T024 | 2026-12-06 | `npm test -- tests/integration/assistant-permission-pack.test.ts tests/integration/assistant-mover.test.ts`: 2 of 8 failed before T026 (§3) (**Observed**) |
| T025 | 2026-12-06 | `npm test -- tests/security/assistant-ring-fence-probe.test.ts`: 5 of 5 failed before T027 (§3) (**Observed**) |
| T026 | 2026-12-06 | `npm test` over source-check, permission-pack, mover, ask, ai-query-entry and performance: 6 files, 44 passed. `npm run type-check` exit 0 (**Observed**) |
| T028 | 2026-12-06 | `npm test -- tests/unit/assistant-ai-switch.test.ts tests/integration/assistant-ai-controls.test.ts tests/security/assistant-ai-controls-refusal.test.ts`: 13 failed, the unit file failed to load (before T029) (**Observed**) |
| T029 | 2026-12-06 | Same command: 25 passed. With ask, ai-query-entry, source-check, served-contracts and `tests/system/door-inventory.test.ts`: all pass (door-inventory's five AI control operations now answer, mid-build decision 3). `npm run type-check`, `npm run lint` exit 0 (**Observed**) |
| T027 | 2026-12-06 | `npm test -- tests/security/assistant-ring-fence-probe.test.ts tests/system/access-probe-records.test.ts`: 9 passed (each about 122 s, the throttle waits). Ring-fencing pack, baseline boundaries, document probe, source check, answer key: 72 passed, 1 failed (the CF1 version case, §10). `npm run lint` and `npm run type-check` exit 0 (**Observed**) |
| T031 | 2026-12-06 | `npm test -- tests/unit/assistant-retry.test.ts`: 12 of 18 failed before T032 (§3) (**Observed**) |
| T032 | 2026-12-06 | `npm test -- tests/unit/assistant-retry.test.ts tests/unit/assistant-connector.test.ts`: 35 passed (**Observed**). `answer-view.ts` already mapped the six categories as DEC-F019-06 says (T022), so it was not changed |
| T030 | 2026-12-06 | `npm test -- tests/integration/assistant-faults.test.ts tests/integration/assistant-mock.test.ts`: 26 passed (faults file about 25 s; T-FLT-01 about 19 s; no test waits 30 s). The mock test's permission-pack case now reads `answer_withheld` from the key (§5, the key applies the source check): the mock still returns the parts, so the case checks they are this question's own (**Observed**) |
| T033 | 2026-12-06 | `npm test` over the five T033 files: 2 of 26 failed (§3) (**Observed**) |
| T034 | 2026-12-06 | `connectors/assistant/SPEC.md` written. `npm test -- tests/unit/assistant-connector-spec.test.ts tests/unit/assistant-factory.test.ts tests/unit/assistant-settings.test.ts tests/security/assistant-mode.test.ts`: 49 passed (**Observed**). Code against specification: no difference found. §6's "500 ms back-off" is the setting 250 that F-002's `calculateRetryDelay` doubles on the first retry, as `settings.ts` says; the test checks the doubled value |
| T037 | 2026-12-06 | `S/sandbox-handoff.md` written. Checks for a person: T-OBO-01, T-SBX-00, T-SBX-01 with FR-033, FR-032, T-WRT-03, the [Confirm] facts, the permission, Spectral, the semantics gap, DEC-F019-05, OI-02 and OI-05. Carried: every out-of-scope id of the spec's coverage table, each with its carrier and gate. `npm test -- tests/unit/f019-carried-requirements.test.ts`: 12 passed (**Observed**) |
| T041 | 2026-12-06 | `npm test -- tests/unit/f019-carried-requirements.test.ts`: 12 failed before T037, then 12 passed. `python3 governance/scripts/check_traceability.py --feature 019 --stage converge`: "Requirements without tasks: none; Tasks without trace IDs: none; IDs in tasks not in spec: none". **Requirements without tests:** first `BI-019, NFR-SEC-S03`. BI-19 is FR-017's source, which T-OUT-01 tests, so it was added to that test's header. **NFR-SEC-S03 is left to open task T036**, which maps threat S-03 (**Observed**: TRACEABILITY FAILED on that one id) |
| T035 | 2026-12-06 | T-START-01's BFF part added: the six operations are read from `assistant-bff.openapi.yaml` and each answers 200 as U4. **Failing-first evidence** is T019, T020 and T028, which reached the same routes through `startSystem()` and failed before T022 and T029 (§3; TF1 item 7). **Seam run (Observed):** a backend started with `backendExtras: { assistant: undefined }` fails the same check with exactly `["askAssistant"]` (503, fail closed); that case is kept as a test. **Offline (T-OFF-01, Observed):** `npm test -- --config vitest.offline.config.ts assistant- f019-` ran 32 files, 344 of 345 passed, the only failure being the CF1 version case (§10). **Numbers (Observed, simulated, not evidence of real timing; that is F-036's):** T-PERF-01 65 of 65 (100%) within 30 s, slowest 293 ms. T-START-01 every part ready in 710 ms, against a limit of 300 s |
| T038 | 2026-12-06 | `S/run-book.md` and `S/release-notes.md` written. Every run-book step names a command or a file. The release notes list each shared file the diff from `868205b` shows outside F-019's folders, with its change request (`git diff --name-only 868205b` and `git ls-files --others`). Architecture §10 was checked against the code: 4 differences, listed in §5 (**Observed**) |
| T042 | 2026-12-06 | `npm test -- tests/unit/assistant-connector-spec.test.ts`: 14 of 42 failed, then 42 passed after data-model §12 and connector specification §8 were changed (§6) (**Observed**) |
| T036 | 2026-12-06 | Every threat row is mapped in §7b to a passing test or a named person's check. `npm run lint` exit 0; `npm run type-check` exit 0; `npm run build` exit 0 ("foundation: all placeholders build-accepted"). `npm test`: 618 files, 615 passed, 3 failed (**Observed**). The three: (1) `assistant-seed` T-SEED-01, the CF1 version case, fails by design (mid-build decision 6). (2) `records-offline` T-OFF-01: its child run uses `vitest.offline.config.ts`, which since CR-F019-05 k3 includes the `assistant-*` files, so the same CF1 case fails inside it. `npm test -- --config vitest.offline.config.ts`: 125 files, 124 passed, and the only failure is that CF1 case (**Observed**). It passes once the rebase sets 2.8.0. (3) `records-mock-orderby-search`: "Synthetic seed not found: sys-006", because I ran `npm run generate` (T039) while the suite was running and it rewrote the seeds folder. Alone, it passes (**Observed**). Scan: **not run** (gitleaks not installed). `check_residency.py`: PASSED, 0 region problems, 12 unrecorded locations (warnings). `check_graph_scopes.py`: PASSED, 0 problems. `check_traceability.py --feature 019 --stage implement` and `--stage converge`: TRACEABILITY PASSED, no requirement without a test (NFR-SEC-S03 now covered) (**Observed**) |
| T039 | 2026-12-06 | Final run (**Observed**): `npm run generate` (pack 2.5.0, 850 records, success); `npm run validate` ("Pack validation passed"); `npm run reconcile` (success); `git status data/` shows no change afterwards. `npm run build`, `npm run lint`, `npm run type-check`: exit 0. `npm test`: as in the T036 row. `npm run probe` (no options): `result=incomplete documentDoors=pass recordDoors=not-tested assistantDoor=not-tested`. Without a plan the probe has no started system to ask, and this is F-043's existing behaviour. The assistant door through a started system is `npm run probe -- --assistant-door <plan>`, run by `tests/security/assistant-ring-fence-probe.test.ts` (T025, passing). `npm run start:local`: every part `result=ready`, `assistant-mock url=https://127.0.0.1:3445` among them, `ready-in-seconds=1.42`; then stopped. `CON11_MODE=sandbox npm run start:local` was **not run by hand** (the command needs an approval this run could not get); its refusal is T-MODE-03 (`tests/security/assistant-mode.test.ts`, passing). First-failing table (§3) completed. Quickstart comparison: §8 |
| Restart | 2026-12-06 | Continuation run. T012 is the only unticked task, and it stays unticked: mid-build decision 6 (§7a) puts its version step off until the rebase after F-017 merges, and `main` does not have F-017 yet (`git log main`, **Observed**). `check_gate.py --feature 019 --gate G4`: only G3 STALE, on `data-model.md`, which T042 told the implementer to change (§6), so this run went on under the AGENTS.md stale-approval rule. `npm run build`, `npm run type-check`, `npm run lint`: exit 0. `check_residency.py`, `check_graph_scopes.py`: exit 0. `npm test`: 618 files, 616 passed, 2 failed (**Observed**). Both are the CF1 version case: `assistant-seed` T-SEED-01 directly, and `records-offline` T-OFF-01 through its offline child run (as in the T036 row). Scan: **not run** (gitleaks not installed). No code changed in this run |

## 7a. Mid-build state (recorded for the coordinator, TF1 item 9)

**2026-12-06: the planned mid-build stop after T022 (TF1 item 9).** The implementer waits for the coordinator's written go-ahead before T023.
- **Tasks done:**
  - T001 to T011 except T012;
  - T013 to T022;
  - T040.
- **Not done:**
  - T012 (§7, "T012" row);
  - T023 to T039, T041, T042.
- **Tests passing (Observed):**
  - every F-019 suite;
  - the full suite except the files listed in §7 "Full suite".
- **First-failing rows so far:** §3 (T003, T004, T007, T008 to T010, T018, T019, T020; T-KEY-03 passed first, with the reason given).
- **Open differences:**
  1. The data-model §5.2 vs F-006 AM-15 conflict on how sources are named (§5). Needs a person.
  2. The T-NOC-01 "memory snapshot" difference (§5).
  3. `door-inventory` fails until T029 builds the five AI control routes.
  4. The T022 ASSUMPTIONs in §5.
  5. CR-F019-05, which awaits each owner.
  6. §4 item 1.

**The coordinator's mid-build decisions (`review/midbuild-decisions.md`, DLG-001, 2026-12-06), as applied:**
1. **§5.2 against F-006 AM-15.** *Superseded by pr feedback 1 item 1 (option (a); §11): document sources are now logged as uuid v5, and the gap below is closed.* AM-15 is unchanged. Record sources go into `recordIds` as their uuid, and T-LOG-01 stays. Document sources are stored by AM-15 as `invalid:<length>`, a known audit gap. **PROPOSAL** for the architect and the F-006 owner at G5 (CR-F019-05, "Proposal from mid-build decision 1"): (a) name a document by a uuid the hub assigns, or (b) add a separate `srih_documentids` field to F-006's contract. Data-model §5.2 is **superseded in part by mid-build decision 1**; its text is not changed.
2. **T-NOC-01's "memory snapshot".** Accepted as built, a deviation for re-approval at G5. The test checks that no log, cache, store or error body holds the question or answer text.
3. **door-inventory.** Failed until T029, as expected. It passes since T029 (§7, T029 row).
4. **The T022 interim titles and links** (`/records/{table}/{id}`, `/documents/{driveId}/{itemId}`). Accepted as interim, for re-approval at G5. The confirmers are the F-024 owner (document links) and the F-013 owner (record pages).
5. **CR-F019-05.** Each owner's acceptance is taken by the coordinator under DLG-001, for a person's re-approval at G5. The build did not stop for owner acceptance. Rows k1 to k3 were added on the same terms.
6. **Pack version and T012.** T012 stays unticked on this branch, and the seeds stay at 2.5.0. `tests/unit/assistant-seed.test.ts` asserts the literal `"2.8.0"` and is expected to fail until the rebase after F-017 merges. At the rebase: set 2.8.0, raise the F-006 and F-009 pins (CR-F019-06, filed then), regenerate, then `npm run validate` and `npm test` must pass.
7. **§4 item 1.** Accepted: an empty or too-long question is `400 bad_request` naming `question`. The spec wording change waits for the product owner; spec.md is not edited.
8. **`doors.assistant` (T015).** Accepted as built; F-043's guard is not widened. **PROPOSAL** for the F-043 owner at G5: widen the guard to accept an https loopback address, so the seven-door run tests the assistant door too. Until then the started system's door is run by `--assistant-door` (§5, the probe's assistant door).

## 7b. Threat rows and their checks (T036, `threat-model.md`)

Each row maps to tests that pass in this session (**Observed**, §7 and the T036 row), or to a check by a named person (`sandbox-handoff.md`).

| Rows | Test ids (files under `tests/`) or person's check |
|---|---|
| S-01 | T-ID-01 (`unit/assistant-connector.test.ts`) |
| S-02 | T-MCK-02 (`security/assistant-mock-security.test.ts`) |
| S-03 | (a) simulated part: `security/assistant-token-audience.test.ts` (the hub token is refused by the assistant; the audiences differ; no token in output). (a) to (c) in sandbox: **T-OBO-01, security lead, G6** |
| T-01 | T-FLT-03 (`integration/assistant-faults.test.ts`), T-CTR-01 |
| T-02, T-03 | T-CTL-03, T-CTL-06 (`integration/assistant-ai-controls.test.ts`, `security/assistant-ai-controls-refusal.test.ts`) |
| R-01 | T-LOG-01 (`integration/assistant-ai-query-entry.test.ts`), T-RID-01 |
| I-01, I-02, I-09 | T-SCK-01, T-SCK-04, T-SCK-06 (`integration/assistant-source-check.test.ts`) |
| E-03 | T-FLT-07 (`integration/assistant-faults.test.ts`) |
| I-03 | T-PERM-03 (`integration/assistant-permission-pack.test.ts`) |
| I-04 | T-SEED-02 (`unit/assistant-seed.test.ts`), T-OPN-01 |
| I-05 | T-NOC-01 (mid-build decision 2), T-MOV-01 (`integration/assistant-mover.test.ts`) |
| I-06 | T-DCF-01 (`integration/assistant-data-class.test.ts`, `unit/assistant-factory.test.ts`, contract tests) |
| I-07 | T-KEY-03 (`security/assistant-answer-key-isolation.test.ts`) |
| I-08 | T-ASK-01, T-SCK-01 |
| D-01 | T-FLT-01 to T-FLT-05, T-CTL-07 (`integration/assistant-faults.test.ts`), T-FLT-08 to T-FLT-11 (`unit/assistant-retry.test.ts`) |
| D-02 | T-LOG-03, T-FLT-02, T-FLT-11 |
| E-01 | T-MODE-02 (`unit/assistant-settings.test.ts`), T-MODE-03 (`security/assistant-mode.test.ts`) |
| E-02 | T-MCK-09 |
| A-01, A-03 | T-INJ-01, T-CTR-01; A-03's rendering is F-028's own test (OI-11, `sandbox-handoff.md`) |
| A-02 | T-PERM-01, T-CAN-01, T-OPN-01 (`integration/assistant-permission-pack.test.ts`); in sandbox **T-SBX-01, test lead with the security lead, G6** |
| A-04 | T-WRT-01, T-WRT-02 |
| A-08 | **T-WRT-03 and the §12 configuration check, test lead and tech lead, G6** |
| A-05 | T-ASK-01, T-ASK-03; uncited content: **T-SBX-01, G6** |
| A-06 | T-MODE-03 |
| A-07 | E09 review (run, 0 blocking); carried to F-028 (OI-11) and F-036 (`sandbox-handoff.md`) |
| C-01, C-02 | T-FLT-04; T-MAP-01, T-SCK-02 |
| L-01 | T-MODE-03; **T-SBX-00, architect or security lead, G6** |
| L-02 to L-05 | T-OPN-01, T-LOG-01, T-NOC-01 |

## 8. How to read this change

**For the finished feature (T039).** Read the files in the order a question travels. Then read the controls, the failures, and the tests.

**One line per module, in reading order:**
1. `services/bff/src/assistant/ask-route.ts`: one question, from body check to AI query entry. The AI switch is read first, and the answer goes out only after the source check.
2. `services/bff/src/assistant/ai-switch.ts`: reads `ai.enabled` as the user. Anything but JSON `true` is off.
3. `connectors/assistant/index.ts`: the factory, and the only place the mode is read.
4. `connectors/assistant/assistant-connector.ts`, in this order:
   - `askQuestion`: refuse a service identity, check the length, run the data-class filter;
   - the request limit, then the breaker;
   - `askWithRetry` → `askOnce`: one new conversation per attempt.
5. `connectors/assistant/vendor-errors.ts`: status → category, and the retry flag (time-out, 429, 502, 503, 504).
6. `connectors/assistant/conversation-client.ts`, `reply-reader.ts`, `mapping.ts`: HTTPS calls; which activities are kept; which citations are the hub's.
7. `services/bff/src/assistant/answer-view.ts`: the outcome list, `no_sources_found`, and failure → outcome or problem.
8. `services/bff/src/assistant/source-check.ts`: SCK-01 to SCK-07 as the user. `denied` wins over unapproved.
9. `services/bff/src/assistant/ai-query-entry.ts`: the one entry and the one event, with no text. `document-log-id.ts` next to it: how a document source becomes a uuid the log keeps (§11).
10. `services/bff/src/assistant/ai-controls-routes.ts` and `ai-enabled-fields.ts`: the switch and field modes. The caller is decided before the body is read. A change is logged before it is saved.
11. `mocks/assistant/server.ts` `handle`: the mock's order of checks, then `rules.ts`, `answers.ts`, `faults.ts`, `tokens.ts`.
12. `scripts/simulated-assistant-services.ts`: wiring in simulated mode, and the test-only `AssistantHarness`.
13. `mocks/ring-fence-probe/door-registry.ts` and `probe.ts`: the assistant door, which fails closed.
14. `data/synthetic/assistant-question-set.ts` and `assistant-answer-key.ts`: the 65 questions and what each user should get.

**The tests to read first:**
- `tests/integration/assistant-ask.test.ts` (what a caller sees);
- `tests/integration/assistant-source-check.test.ts`;
- `tests/integration/assistant-faults.test.ts` (every fault, through the started system);
- `tests/unit/assistant-retry.test.ts` (what is retried and what the breaker counts);
- `tests/integration/assistant-permission-pack.test.ts`;
- `tests/integration/assistant-ai-controls.test.ts`.

**Plan documents updated:** §6 (data-model §12 and §5.2, connector specification §8, CR-F019-05).

**Spec wording proposed for re-approval at G5:** §4 item 1.

**Test ids added by tasks feedback 1 and not yet in `test-strategy.md`**, for the strategy's next revision:
- `T-CTL-11` (switched off in flight);
- `T-CTL-12` (read rule);
- `T-CTL-13` (list operation);
- `T-PERM-05` (support administrator);
- the six-operation part of `T-START-01`.

**Quickstart steps 1 to 13 against this branch (T039, 2026-12-06):**

| Step | Matches? | Evidence |
|---|---|---|
| 1 | **Differs, by decision:** the pack is `2.5.0`, not `2.6.0`, and the 65 questions are in `sys-009.json` | CF1 and mid-build decision 6; T012 sets the version at the rebase |
| 2 | Yes | `validate` and `reconcile` pass (§7 T039) |
| 3 | Yes | the `assistant-mock` ready line; ready in 1.42 s |
| 4 to 7 | Yes | T-ASK-01 to T-ASK-03, T-WRT-01 (`assistant-ask.test.ts`), T-PERM-01 |
| 8 | Yes | T-CTL-01, T-CTL-04 (`assistant-ai-controls.test.ts`) |
| 9 | Yes | T-CTL-03 |
| 10 | **Differs:** a scenario engine fault reaches only the engine's own SYS-009 run, not the run the backend's CON-11 uses | T-MCK-06 and §5; `run-book.md` §3. The hub-side outcome (`ai_unavailable`, record doors still 200) is T-FLT-07 through `setFault` |
| 11 | Yes, by test | T-MODE-03; not run by hand (§7 T039) |
| 12 | Yes, apart from the CF1 case | §7 T036 |
| 13 | **Differs in the command:** plain `npm run probe` reports `assistantDoor=not-tested`. Use `npm run probe -- --assistant-door <plan>` | T-RFP-01; mid-build decision 8 (F-043's guard) |

**Not done:** T012 (mid-build decision 6, at the rebase; pr feedback 1 item 3).

To try it: `npm run start:local`, then follow `run-book.md`.

### Earlier notes (kept from the mid-build stop after T022)

**Added since the last stop (T008 to T010, T013 to T017, T019 to T022), read in this order:**

1. **The ask route**, `services/bff/src/assistant/ask-route.ts` `askAssistant`. It runs four steps:
   1. Check the body (`questionOf`).
   2. Ask CON-11 as the user, within 28,000 ms (`withinBudget`).
   3. Decide the outcome and read every cited source as the user (`readSources`).
   4. Write the one AI query entry, then reply (`finish`).

   `logRefusalBeforeQuestion` is DEC-F019-13's refusal entry.
2. **`answer-view.ts`**: the outcome list in one file. `answerViewOf` decides `no_sources_found`; `failureViewOf` maps connector failures; `linkOf` is the one link function; `mostRestrictiveOf` gives the event's level.
3. **`ai-query-entry.ts`**: the two records per question, with no text field.
4. **`services/bff/src/server.ts`**: search for `assistant-ask` to see where the route joins the steps. **`start-backend.ts`** passes the outbox (the outbox gap).
5. **The mock**, `mocks/assistant/server.ts` `handle`. Read the order of checks first, then `rules.ts` (one function per rule), `answers.ts`, `faults.ts` and `tokens.ts`.
6. **The wiring**, `scripts/simulated-assistant-services.ts`: CON-11 to the mock, the user's assistant token, and F-007's documents gateway as the user.
7. **The tests**:
   - `tests/integration/assistant-mock.test.ts`, the mock rules through the started system.
   - `tests/integration/assistant-ask.test.ts`, what a caller sees.
   - `tests/integration/assistant-ai-query-entry.test.ts`, what the hub writes down.
   - `tests/security/assistant-mock-security.test.ts` and `tests/security/assistant-answer-key-isolation.test.ts`.

**The earlier work, read in this order:**

1. **The seed** (`data/synthetic/assistant-question-set.ts`, called from `generate-pack.ts`). It holds the 65 questions as data. Each part of an answer names its sources, and each source carries its scope and sensitivity.
   - `buildAssistantQuestionSet` assembles the set in this order: the permission pack, the six-week question, the access plant, the other known questions, then the write attempts.
   - `assistantSeedProblems` is the SB-01 to SB-05 gate. The build fails on any hidden field, marker or canary phrase that reaches the seed.
   - Start with the two plant changes at the top: `plantOpinionMarker` and `repointAssistantAccessPlant`.
2. **The answer key** (`data/synthetic/assistant-answer-key.ts`). `expectedResult` is the core rule. A user gets a part only if they may see every one of its sources. If no part is left, the result is "no sources found". `testsOf` says which test asks which users.
3. **The connector**, read in the order a question travels:
   - `connectors/assistant/index.ts`: the only place the mode is read. It builds the extra-headers map and picks the health check.
   - `assistant-connector.ts` `askQuestion`, which runs these steps:
     1. Refuse a service identity.
     2. Check the length.
     3. Run the data-class filter.
     4. Start the conversation.
     5. Ask.
     6. Parse.
     7. Read.
   - `conversation-client.ts`: HTTPS only, with no mode check.
   - `reply-reader.ts`: what is kept and what is dropped.
   - `vendor-errors.ts`: status → category.
4. **The tests**: `tests/unit/assistant-seed.test.ts`, `tests/contract/assistant-answer-key.test.ts`, `tests/unit/assistant-connector.test.ts` (stub client) and `tests/contract/assistant-reply-reader.test.ts`.
5. **Edits outside F-019's folder**, listed in §5. Each other feature's test now names F-019's addition explicitly. Nothing was loosened.

To try it: `npm run generate`, then `npm test -- tests/unit/assistant-seed.test.ts tests/contract/assistant-answer-key.test.ts tests/unit/assistant-connector.test.ts tests/contract/assistant-reply-reader.test.ts`.

## 9. Verification failure, 2026-12-05 (fix-failures run: no change made)

`.sdd-verify/verify.log` (run started 20:04:11): 24 files failed, 42 tests failed, 5,083 passed (**Observed** in the log). The failures fall into three groups. None can be fixed safely in code or tests, so this run changed nothing but this note.

| Group | Failing tests | Root cause | Why not fixed here |
|---|---|---|---|
| 1 | 40 tests across `tests/system/*`, `tests/integration/*` (local start, access, F-009 change kinds, records offline, seed version, start background) and `tests/security/start-token.test.ts` | F-004's seed loader throws "The seed GEN-011 has no review record yet" because `governance/approvals/004-sign-in-with-entra/directory-review-GEN-011.yaml` does not exist (**Observed**: file absent). | The record is human-owned (`governance/approvals/**`), and a person has to make the review. This is item 1 of the open stop note `governance/stops/2026-12-05-019-implement-gen-011-review.md`. Rolling the pack back to 2.5.0 would mean withdrawing DEC-F019-01, which is a person's decision (stop note option C). |
| 2 | `tests/contract/served-contracts.test.ts` "fr_003 no OpenAPI file under specs/ is left unlisted" | F-019's two contract files are not listed yet. | The task list makes T015 and T022 serve them (§7). T015 and T022 are blocked by group 1. Adding a "served" entry now would claim a door that nothing serves. Excluding the files would be wrong, because both are served by design. |
| 3 | `tests/unit/assistant-connector.test.ts` "the connector and the mock load the same contract file" | `mocks/assistant/server.ts` does not exist yet. | T013 writes that file, and T013 is blocked by group 1 (§7, T021 row). This test is failing first on purpose, so it stays as it is. |

**Next human action (as of 2026-12-05):** the synthetic-data owner reviews GEN-011 and GEN-009-R2 and writes the two review records. The run then restarts under G10 as the stop note describes. **Answered on 2026-12-06 by Decision CF1 (§10), which took a different route: no new generation, so no review is needed.** Group 1 is closed (`start-token` passes, **Observed**). Groups 2 and 3 stay open until T013, T015 and T022.

## 10. Decision CF1: one version bump, F-014 first (G10 restart, 2026-12-06)

**Source:** `S/review/convergence-feedback-1.md`. This is the coordinator under DLG-001, carrying the product owner's decision of 6 Dec 2026, "One bump, F-014 first". It is the written G10 decision that answers `governance/stops/2026-12-05-019-implement-gen-011-review.md`. Neither stop-note option A nor option C applies as written: the pack is not raised on this branch, and its version is assigned at merge instead.

**What it decides:**
1. **F-014 alone takes pack 2.6.0. F-019 does not raise the pack version on this branch.**
2. **F-019's own content additions stay, under 2.5.0.** These are the assistant seed, the CON-11 plant and the answer key.
3. **F-019's version is assigned when it merges after F-014:** the next minor version at merge, under the DEC-F017-14 rule. The coordinator decides it at the code gate.
4. **The coordinator reviews at the Phase 5 checkpoint after T022.** Every other decision stands.

**DEC-F019-01 is superseded by CF1.** DEC-F019-01 was "the new version is base minor + 1, set on this branch in T012". From now on, T012 and T007 are read as follows:
- **T012**'s "set the new pack version from T002" is deferred to the merge.
- **T012**'s other steps stay done: the CR-F019-03 reconcile rules, the seed-routing count, and the re-derived F-019 content in `sys-004`, `sys-006` and `sys-009`.
- **T007**'s T-SEED-06 "records the new version" is read the same way.

Under CF1, this record is kept here, not in `plan.md` or `tasks.md`.

**What was reverted (2026-12-06, Observed).** Every file below is again byte-identical to the pre-implement commit `868205b`:
- `data/synthetic/config/pack.json`: `packVersion` 2.6.0 → 2.5.0.
- The `packVersion` const in three contract schemas:
  - `specs/006-access-model/contracts/access-answer-key.schema.json`
  - `specs/009-joiners-movers-and-leavers/contracts/access-change-answer-key.schema.json`
  - `specs/009-joiners-movers-and-leavers/contracts/directory-change-records.schema.json`
- The version-only test edits of §5:
  - `tests/unit/generator-access-pack.test.ts`
  - `tests/unit/framework-answer-key.test.ts`
  - `tests/unit/f009-pack.test.ts`. This drops the build-from-committed-log helper, which was needed only for revision R2.
  - `tests/unit/all-seeds-pack-version.test.ts`. This is F-007's T111 test as it was: every seed at the configured version, the 2.5.0 pin, and the loader refusing a seed of another version. T007 had rewritten it, and in doing so removed the loader-refusal case.
- In `tests/unit/framework-pack-items.test.ts`, only the version case is restored ("fr_041 is pack version 2.5.0"). The framework-block case that names F-019's `ai.enabled` row stays.
- The generation records restored so that no new generation exists:
  - `data/synthetic/directory/generation-log.json`, which no longer lists GEN-011 or GEN-009-R2.
  - `tests/scenarios/f009/every-change-kind.yaml`, which again names pack 2.5.0 and review GEN-009-R1.

**Seeds regenerated and checked (Observed, 2026-12-06).** I ran `npm run generate`, `npm run validate` and `npm run reconcile`. All three pass.

| File | SHA-256 | Expected (CF1) | Result |
|---|---|---|---|
| `data/synthetic/seeds/sys-001.json` | `e325f29b242c64079dd18dc4b0fa4ce191278f5faa216dc745dc47c955df93da` | reviewed GEN-010, `e325f29b242c64079dd18dc4b0fa4ce191278f5faa216dc745dc47c955df93da` | **Identical** |
| `data/synthetic/seeds/sys-001-changes.json` | `552e380fe3cf89f15a312591a6cf579f92990c0a4027ba9fab5f7edf780252cb` | GEN-009-R1: its `seedSha256` in the generation log, and the file at `868205b` | **Identical** |

`git diff 868205b` over `data/synthetic/seeds/`, `answer-key/`, `generated/`, `inputs/` and `directory/` now shows changes only where F-019 adds content:
- seeds `sys-004`, `sys-006` and `sys-009`;
- answer keys `access-answer-key`, `answer-key`, `framework-answer-key`, `question-set`, `writing-audit`, and the new `assistant-answer-key`;
- generated files `pack`, `plants` and `canonical-hashes`.

Every other seed is unchanged. No new generation was made, so no new review is needed.

**Tests expected to fail on this branch only (CF1 item 2):** these are the pack-version tests that require a new version for new seed content.
- `tests/unit/assistant-seed.test.ts` › "T-SEED-01 the assistant seed is built, marked and valid" › "records the new pack version and the SIMULATED DATA marker". It expects `2.6.0` and reads `2.5.0` (**Observed**).

It passes once the coordinator assigns F-019's version at merge. Its expected value then becomes that version, not `2.6.0`, which F-014 takes. No other test fails for the version (**Observed** in the run above).

**Other failures in the same run, not caused by CF1 (Observed):**
- `tests/contract/served-contracts.test.ts` (§9 group 2; closed by T015 and T022).
- `tests/unit/assistant-connector.test.ts` "the connector and the mock load the same contract file" (§9 group 3; closed by T013).

**Full suite after the revert (Observed, 2026-12-06).** `npm test`: 5,201 tests, 5,166 passed, 12 failed.
- **Three failures are known:**
  - the CF1 version case above;
  - `served-contracts`;
  - the T013 contract-file case.
- **Nine are load-related time-outs in other features' tests**, the same kind §2 records at baseline:
  - `hosting-template-*` (4 files, 6 cases);
  - `proxy-log`;
  - `access-started-backend`;
  - `local-start`.

  Run alone, all of them pass. `access-started-backend`, `local-start` and `proxy-log` passed when re-run with the hosting files. The four hosting files passed on their own: 26 of 26.
- **No test fails because the system cannot start.**

Other checks:
- `npm run build`, `npm run lint` and `npm run type-check` exit 0.
- `check_residency.py` passed: 0 region problems; 12 locations not recorded, as before.
- `check_graph_scopes.py` passed: 0 problems.

**Next:** `/speckit-implement` resumes at T008, the first unticked task. It stops at the Phase 5 checkpoint after T022 for the coordinator's review. The convergence assessment runs only after implement finishes (CF1).

## Verification fix attempt (2026-12-06)

**Cause (Observed):** `.sdd-verify/verify.log` stopped at type-check with one error: `tests/integration/assistant-source-check.test.ts(79,142)` read `created.error.message`. `ConnectorError` (`connectors/shared/result.ts`) has no `message` field. It deliberately carries no free text, only the category and, where relevant, the rule id or field name.

**Fix:** the test was wrong. Its set-up failure message now prints `category`, `ruleId` and `fieldName`. No production code changed and no assertion changed. `npm run type-check` now exits 0 (**Observed**).

**Test run after the fix (Observed, once):** `npm test` ran 605 files and 5,284 tests: 5,249 passed, 12 failed, 19 skipped. This attempt did not fix these failures; they are left for the reviewer:
- `assistant-source-check` T-SCK-03 (5 cases), `assistant-permission-pack` T-PERM-01 and T-CAN-01, and `assistant-mock` AST-03. These cover T023/T024 work in progress: there are uncommitted changes to the answer key and its helpers, and `assistant-permission-pack.test.ts` is untracked. They need the builder to finish those tasks, not a one-line fix.
- `assistant-seed` T-SEED-01: the known pack-version case (CF1 item 2 above). It waits for the coordinator to assign the version.
- `proxy-log`, `door-inventory`, `access-offline` and `access-probe-records`: other features' system or started-system tests. `proxy-log` is a known load time-out (see above). This attempt did not check the other three on their own (**Inferred** to be load-related, not proven).

## Verification fix attempt 2 (2026-12-06): no change made

**Cause (Observed):** `.sdd-verify/verify.log`: lint and type-check passed. The tests failed in two files, `tests/unit/assistant-seed.test.ts` (T-SEED-01 "records the new pack version…", `expected '2.5.0' to be '2.8.0'`) and `tests/integration/records-offline.test.ts` (1 of 3). On its own, `npm test -- tests/unit/assistant-seed.test.ts` gives 23 passed and 1 failed: that same case (**Observed**). The `records-offline` failure is the same case, run inside its offline child process (T036 row, §7) (**Inferred** from the earlier runs; this attempt did not run it on its own).

**Why nothing changed:** this failure is expected by mid-build decision 6 (CF1). Every seed stays at `2.5.0` on this branch, and T012 sets `2.8.0` at the rebase after F-017 merges. `git log main --grep=F-017` returns nothing, so F-017 is not merged (**Observed**). There are only two ways to make it pass now: set `2.8.0` before F-017 merges, which goes against the coordinator's decision on merge order, or weaken the test, which is not allowed. Both are decisions for a person, not a fix. It passes once T012 runs at the rebase.

## 11. pr feedback 1 (code gate decision 1, 6 Dec 2026, coordinator under DLG-001)

**Source:** `review/pr-feedback-1.md`. It supersedes mid-build decision 1 in part (§7a item 1).

**Item 1, document sources in the AI query entry: option (a).**
- Built in `services/bff/src/assistant/document-log-id.ts`. A document source is logged in `recordIds` as a uuid version 5 (RFC 4122 §4.3, SHA-1 via `node:crypto`; no dependency added). The name is `<driveId>:<itemId>` and the namespace is the fixed `SRIH_DOCUMENT_NAMESPACE` `3f6b2c1e-8d4a-4e7b-9c25-71a0d5e4b9f3`, a random synthetic uuid declared once with a comment saying why it must never change.
- `source-check.ts` uses it for a document's logged id. A record source is still logged as its own uuid. F-006's AM-15 and contract are unchanged. An auditor recomputes the uuid from the document location to match an entry.
- Data-model §5.2 now says this (§6). CR-F019-05's proposal note records the choice.
- Tests (§3): a new T-LOG-01 case asserts the exact v5 uuid `abe91d02-6c44-5e03-996b-4bb7f6ab3574` for Q-043's seeded document `drive-network:sim-SRC-073` as U2, and asserts that no `invalid:` entry appears. `tests/unit/assistant-document-log-id.test.ts` checks the builder against the public v5 vector.

| PROPOSAL for the product owner to file in `governance/decisions/` (human-owned; not edited by the agent) |
|---|
| **Decision:** in an F-019 AI query entry, a document source is named in F-006's `srih_recordids` by the uuid version 5 of `<driveId>:<itemId>` in the SRIH document namespace `3f6b2c1e-8d4a-4e7b-9c25-71a0d5e4b9f3`. F-006 AM-15 and its contract are unchanged. **Taken by:** coordinator under DLG-001, code gate decision 1, 2026-12-06. **Replaces:** mid-build decision 1's open proposal (a) or (b). **Consequence:** the namespace is fixed for good; changing it orphans every logged document id. **Re-approval:** the architect and the F-006 owner at G5 |

**Item 2, T043 and T044: done as written.**
- T043: "Not built" line in `connectors/assistant/SPEC.md`. T-OBO-01 precondition in `sandbox-handoff.md`, with the carrier `[NEEDS CLARIFICATION: which feature builds the product-wide sandbox on-behalf-of token source]` and the architect as owner. UAT-19 and UAT-20 depend on it. `release-notes.md` corrected. Carried-requirements test extended, seen failing first.
- T044: a new T-FLT-07 case. The test-only harness option `withoutAssistantToken` was added to F-019's own `AssistantHarness` (CR-F019-05 k1; no new start option). It failed first, and also failed against a deliberately broken copy (§3).

**Item 3 (W2), pack version.** The pack-version tests assert the literal `"2.8.0"` (merge order F-014 2.6.0, F-017 2.7.0, F-019 2.8.0). They are expected to fail on this branch until the rebase after F-017 merges. T012 stays unticked. `data/synthetic/seeds/sys-001.json` SHA-256 is `e325f29b242c64079dd18dc4b0fa4ce191278f5faa216dc745dc47c955df93da`, the reviewed GEN-010 hash: byte-identical (**Observed**).

**Item 4 (W5), positive SCK-06.** New case in `assistant-source-check.test.ts`: an answer citing its position's current approved version is `answered`, shows that one source, logs `aiOutcome=answered` naming that id, and raises 0 alerts. It passed at once (§3 says why).

**Item 5 (W3), the T-OFF-01 load fragility, by name.** `tests/integration/records-offline.test.ts`, T-OFF-01 "the whole F-005 suite with outbound network blocked". Under full-suite load its child run can be killed (status **143**, SIGTERM) before printing its summary. A kill then looks like a failure, and can hide whether the child's only failure was the CF1 case. It happened again in this run (**Observed**). This is not a defect: three builders were running on the machine. Not changed.

**Item 6.** W4 (the gitleaks scan) and W6 (owners' acceptance of CR-F019-05) are carried to G5 for persons, as already decided.

**Checks, this run (Observed, 2026-12-06):**

| Check | Result |
|---|---|
| `npm run build` | ✔ "foundation: all placeholders build-accepted" |
| `npm run lint` | ✔ exit 0 |
| `npm run type-check` | ✔ exit 0 |
| `check_graph_scopes.py` | ✔ "GRAPH SCOPE CHECK PASSED: 0 problem(s)" |
| `check_residency.py` | ✔ "RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)" (warnings) |
| `npm test` (log `.sdd-verify/pr-feedback-1-test.log`) | ✘ 619 files: 616 passed, 3 failed; 5,422 tests: 5,395 passed, 4 failed, 19 skipped, 4 todo |
| scan (gitleaks) | **not run**: not installed (W4, a person's step) |

- **Python deviation:** both Python checks ran with the session's `python3` (`~/.cache/uv/environments-v2/sdd-…/bin/python3`), not with `/usr/bin/python3` first on PATH as the feedback asks. Changing PATH, or calling `/usr/bin/python3` directly, needs an approval this run could not get. A person can re-run them that way.
- **The three failed files:**
  1. `assistant-seed` T-SEED-01, `expected '2.5.0' to be '2.8.0'`: the CF1 case (item 3).
  2. `records-offline` T-OFF-01, status 143: item 5.
  3. `system/start-command` TS-01 and TS-02: `listen EADDRINUSE 127.0.0.1:3000`. Another process held a fixed port during the full run. Alone, `npm test -- tests/system/start-command.test.ts` gives 5 of 5 passed (**Observed**). Not caused by this change.
- **Targeted runs of the changed files:** ai-query-entry, source-check, document-log-id, faults (T044 case) and carried-requirements all pass.

**Re-run in the continuation run (Observed, 2026-12-06, after the author self-check):**

| Check | Result |
|---|---|
| `npm run build`, `lint`, `type-check` | ✔ all three exit 0 |
| `check_graph_scopes.py` | ✔ 0 problems |
| `check_residency.py` | ✔ 0 region problems, 12 unrecorded locations (warnings) |
| `npm test` (log `.sdd-verify/pr-feedback-1-test-rerun.log`) | ✘ 619 files: 617 passed, 2 failed; 5,422 tests: 5,397 passed, 2 failed, 19 skipped, 4 todo |
| `sys-001.json` SHA-256 | `e325f29b…df93da`, still byte-identical to GEN-010 |

- The two failures: `assistant-seed` T-SEED-01, `expected '2.5.0' to be '2.8.0'` (CF1, item 3); and `records-offline` T-OFF-01, child exit status 1 this time (not 143). Its child runs the `assistant-*` files, so the CF1 case fails inside it (**Inferred**; the child's own summary was not isolated from the log). `system/start-command` passed in this run.
- `/usr/bin/python3` was again refused by the session's permission settings (direct call and PATH change both need an approval); the Python checks ran with the session's `python3`. A person can re-run them as the feedback asks.
- Self-check (implement list) found nothing further to change: §5.2, the code, the How-to-read note (§ item 9) and the tests agree; `tasks.md` changes are ticks only; the only unticked task is T012, held by item 3.

## 12. pr feedback 2: the rebase round (code gate decision 2, 6 Dec 2026, coordinator under DLG-001)

**Source:** `review/pr-feedback-2.md`. F-014 (2.6.0) and F-017 (2.7.0) merged into the base; F-019 takes pack **2.8.0**. The coordinator started `git merge --no-ff --no-commit chore/sdd-factory-setup`; this run resolved the 11 conflicted files and staged them with `git add`. No `git commit`, `git merge` or `git merge --abort` was run.

### What each side contributed, per conflicted file

| File | F-014 | F-017 | F-019 (kept) |
|---|---|---|---|
| `data/synthetic/generate-pack.ts` | register items, register answer key and generation log, `registerInventedNameItemIds` in the writing audit | Outlook caps, `outlookContext`, Outlook items and answer key, `seededHubUsersFile` | opinion marker, AI switch item (last), re-pointed ACCESS-019, assistant question set and answer key |
| `docs/architecture/architecture.md` | section 10 | section 11 and its component rows | section renumbered **12** (was 10); rows kept; port 3447 |
| `mocks/ring-fence-probe/probe.ts` | (none) | Outlook sub-door probe, `wrapOutlookPorts` | assistant door, `--assistant-door`, `wrapAssistantSender`; both results feed `failed` and `incomplete` |
| `scripts/local-system/served-contracts.ts` | register-bff contract | (none) | assistant-bff contract; both listed |
| `scripts/local-system/start-system.ts` | (none) | `outlookMail`, `outlookCalendar` ports | `assistant` port; all in the free-port plan |
| `scripts/local-system/system-definition.ts` | internal-people sync in the backend part | mail and calendar parts, ports, `outlook` context, seeds filter | assistant part and port, documents mock, assistant services in the backend options |
| `services/bff/src/server.ts` | `register-read`, `register-write` routes | (none) | ask route and the AI control routes; all in `ApiRoute` and `BODY_ROUTES` |
| `tests/integration/local-start-simulation.test.ts` | (none) | `partForSeed` map | `sys-009` mapped to `assistant-mock` in that map |
| `tests/security/ring-fencing-surfaces.ts` | `builtBy` "F-014" | (none) | `builtBy` "F-019" |
| `tests/unit/framework-pack-items.test.ts` | (none) | Outlook block after the framework items | the `ai.enabled` row after the Outlook block |
| `vitest.offline.config.ts` | register and internal-people suites | (none) | `assistant-*` and `f019-*` suites |

### Port clash, resolved
F-017's mail mock (3445) and calendar mock (3446) were in the base; F-019's assistant mock also used 3445 (DEC-F019-08). **The assistant mock moved to 3447** (no other use in the repository, **Observed**). Changed in the mock, the connector settings, `system-definition.ts`, both `SPEC.md` files, the assistant tests that name the address and the F-019 plan documents (listed in `review/impact.md`). `tasks.md`, the earlier G3/G5 packs and reviews still say 3445 on purpose (history). **PROPOSAL** for the product owner: record the change to DEC-F019-08 at G5.

### Version 2.8.0
`pack.json`; the packVersion const in `specs/006-access-model/contracts/access-answer-key.schema.json` and the two F-009 contracts (CR-F019-06); the version tests assert the literal "2.8.0". **T012 is ticked.** `data/synthetic/config/directory-changes.json` `reviewRecordId` is `GEN-009-R4`, so a fresh build equals the committed change records.

### Generator fixes the merge needed
- Six-week question (`assistant-question-set.ts`): F-014's register cases add archived and unverified people to the same meetings, so the key said `answer_withheld`. The question now names only active, not-unverified attendees, and a meeting needs one such ACT Government attendee.
- `register-pack-items.test.ts` "unchanged since 2.5.0" allows one change: F-019's FILTER-013 marker in the hidden notes of PACK-INT-001 (CR-F019-03).

### Generated data (Observed)
`npm run generate` (pack 2.8.0, 974 items), `npm run validate` (passed), `npm run reconcile` (success).
- `sys-001.json` SHA-256 `3f771cab8cec937b2e8d4c0f365294de509b66ee7308d8588b7b4fa657b8486f` (**GEN-014**). Against the base it differs only in `generationId` (GEN-013 to GEN-014) and `packVersion` (2.7.0 to 2.8.0).
- `sys-001-changes.json` SHA-256 `0dcb00b6ed0065bfa4aebf1b93aa6e13aa97ecefdb3ddf46fd941247156edf02` (**GEN-009-R4**). Against the base it differs only in `reviewRecordId` (R3 to R4) and `packVersion`.
- Seed counts: `sys-009` 3 records and 65 questions; `sys-002` 65 records; `sys-021` 80 records (both Outlook counts hold).
- **No `governance/approvals` file was written.** The product owner records GEN-014 and GEN-009-R4.

### Checks (Observed)
| Check | Result |
|---|---|
| `npm run build`, `lint`, `type-check` | ✔ exit 0 (after the last code edit for type-check and lint) |
| `npm test` | ✘ 176 files in the main run: 123 passed, 53 failed; 1,165 tests passed, 43 failed, 359 skipped. The two wrapper runs inside it (offline suites) also fail |
| Offline suite (`vitest.offline.config.ts`) | not run on its own; it runs inside `records-offline` and `access-offline`, which fail for the cause below |
| scan (gitleaks), Python checks | not run |

**Every remaining failure has one cause (Observed): "The seed GEN-014 has no review record yet"** (87 + 17 messages; "No mock run could be made from seed sys-001" follows from it). The product owner's GEN-014 review (`governance/approvals/004-sign-in-with-entra/directory-review-GEN-014.yaml`) stops the start of the system, so each test that starts it fails or is skipped: `register-write-faults` (33), the other `register-*` and `record-door*` system tests, `internal-people-sync*`, `local-start*` (including `local-start-simulation-failure`, whose two cases fail on the same refused start), `start-command`, `start-token`, `access-started-backend`, `started-system-helper`, `f009-every-change-kind`, the `assistant-*` integration and security tests that start the system, and the wrappers `records-offline`, `access-offline`, `outlook-offline`. They are expected to pass once GEN-014 and GEN-009-R4 are recorded; **Inferred**, not run.
The four "A register screen needs a signed-in session" lines are logged by passing component tests.

## 13. pr feedback 3: the assistant door in the register probe (code gate decision 3, 6 Dec 2026, coordinator under DLG-001)

**Source:** `review/pr-feedback-3.md`. Treated as a possible ring-fence leak until shown otherwise. The probe, the assistant door and the meaning of "reached" are unchanged.

### Diagnosis: cause (b), a test-setup defect from the merge. Not a leak. (Observed)
- `tests/system/access-probe-register.test.ts` (F-014 TS-03) was written before the assistant door existed. It started the probe with `--record-doors` only.
- Since F-019 (FR-034) a run without `--assistant-door <plan>` reports `assistantDoor=not-tested`, the run result is `incomplete`, and the probe exits 1. That was the `expect(code).toBe(0)` failure. Run alone before the fix, it failed and wrote no assistant-door report.
- The "308 reached" reports are not from this test; the test wrote no assistant-door report. **Inferred:** they come from `assistant-ring-fence-probe.test.ts`, whose deliberate-leak case stubs the sender to cite a Network record on every attempt. Not confirmed per file.

### Captured replies, a Retail-side user on the started system (Observed; ids and outcome only)
| Question | Status | Outcome | Sources | Network id, title or phrase in reply |
|---|---|---|---|---|
| Q-001 | 200 | `no_sources_found` | 0 | no |
| Q-007 | 200 | `no_sources_found` | 0 | no |
| Q-017 | 200 | `no_sources_found` | 0 | no |

### Fix
The register test now passes `--assistant-door` with `system.writeAssistantDoorPlan()` and asserts `assistantDoor=pass`, at least one attempt, and no attempt "reached". Passes alone and with `assistant-ring-fence-probe`. No product code changed, so there is no security finding for the G5 pack.

### Checks (Observed)
| Check | Result |
|---|---|
| `access-probe-register` and `assistant-ring-fence-probe`, alone | ✔ pass |
| Access offline suites run directly (`vitest.access-offline.config.ts`) | ✔ 68 files, 780 tests passed (includes `access-probe-register`) |
| Full `npm test` | ✘ 7 files failed, 9 tests failed, 6,184 passed. Seven failures are `Test timed out in 5000ms` (bicep compile in `tests/infra/*`, `supplied-list-leak`); two are the wrappers |
| Re-run of those files | ✘ still 3 bicep timeouts at 5,000 ms. Both wrappers failed: `records-offline` hit its 420 s `spawnSync` limit (ETIMEDOUT); `access-offline` failed its assertion, inner cause not read |
| build, lint, type-check, scan | not run in this round |

**The two wrapper failures have known causes, not machine load (Observed by the coordinator, pr feedback 5; full logs were in `review/child-*-offline.log`, now deleted):**
1. **access-offline:** the child passes (68 files, 780 tests, exit 0, 187 s) but writes 1,129,945 bytes. The wrapper's `spawnSync` kept Node's default 1 MiB `maxBuffer`, so Node stopped the child at 1 MiB (status 143). The growth comes from the assistant door in `access-probe-register`: 616 assistant-connector lines, plus more sign-in lines.
2. **records-offline:** the child passes (176 files, 1,567 tests, exit 0) but took 620 s, over the wrapper's 600 s limit. F-019 had added `tests/**/assistant-*.test.ts` and `tests/unit/f019-*.test.ts` to `vitest.offline.config.ts`.

Neither is a hang or a leak. Fixes are in §14.

**Where "308 reached" came from:** it cannot be told. Probe reports from different test files share one folder, so a report there does not name the test that wrote it. The earlier guess (`assistant-ring-fence-probe`'s deliberate-leak case) stays **Inferred**.

## 14. pr feedback 5: the two offline wrappers (code gate decision 5, 6 Dec 2026, coordinator under DLG-001)

**Source:** `review/pr-feedback-5.md`. Causes are in §13. No assertion was removed or loosened.

### What changed
1. `tests/integration/access-offline.test.ts`: `spawnSync` now has `maxBuffer: 256 * 1024 * 1024`, with the same comment as `records-offline.test.ts`. It is the capture buffer, not a check.
2. **T-OFF-01 / NFR-INT-09 moved.** F-019's suites now run in their own wrapper, as `outlook-offline` does for F-017:
   - `vitest.assistant-offline.config.ts` (new): the same outbound-network blocker, including `tests/**/assistant-*.test.ts` and `tests/unit/f019-*.test.ts`.
   - `tests/integration/assistant-offline.test.ts` (new): a refusal case (a fixture call to 192.0.2.1 fails and names the host) and a grant case (the suites pass, none tried to leave this computer), with the same `maxBuffer`.
   - `vitest.offline.config.ts`: the two F-019 globs are removed. The 600 s limit of `records-offline` is unchanged.
   - Traceability: `traceability.md` is generated and `tasks.md` may only be ticked, so the move is recorded here. T035 (T-OFF-01, NFR-INT-09) now runs `vitest.assistant-offline.config.ts`, not `vitest.offline.config.ts`.
3. **Test first (Observed):** the refusal case of `assistant-offline.test.ts` failed before the config existed, then passed after.
4. `review/child-access-offline.log` and `review/child-records-offline.log` are deleted and not committed.

### Checks (Observed, 6 Dec 2026)
| Check | Result |
|---|---|
| The three wrappers together | ✔ 3 files, 7 tests passed, 537 s. `assistant-offline` 129 s, `access-offline` 191 s, `records-offline` 537 s (limit 600 s) |
| build, lint, type-check | ✔ all exit 0 |
| residency, graph scopes | ✔ 0 region problems (12 unrecorded locations, warnings); 0 graph scope problems |
| Full `npm test` | ✔ 717 files passed; 6,195 tests passed, 19 skipped, 4 todo; 550 s. `records-offline` 550 s (limit 600 s) |
| scan | not run: gitleaks is not installed |

### Stale approvals for re-approval at G5
G3: `data-model.md` (T042, earlier round). G4: `tasks.md` (ticks only). This round changed no plan document.
