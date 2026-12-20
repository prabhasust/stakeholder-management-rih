# Test strategy (D07): Assistant interface for other assistants (F-029)

**Ready for review (G3).** Every test is written first and fails before the code that makes it pass (P10). Test data comes only from the generator (FR-021). Every test runs in simulated mode with no tenant and no internet (NFR-001). Each test says what a caller observes.

## Levels and where they run

| Level | Tool | Runs | Folder |
|---|---|---|---|
| Unit | Vitest 4.0.15 | `npm test` | `tests/unit/assistant-interface/` |
| Contract | Vitest + ajv 8.17.1 (`tests/helpers/contract-validator.ts`, `additionalProperties: false` enforced) | `npm test` | `tests/contract/assistant-interface/` |
| Integration (started system) | Vitest through `startSystem()` (`tests/helpers/started-system.ts`) and the assistant client mock | `npm test` | `tests/integration/assistant-interface/` |
| Security | Vitest, started system, probe | `npm test`; `npm run probe` | `tests/security/` |
| Pack | Vitest over the generated pack | `npm test` after `npm run generate` | `tests/unit/synthetic/` |
| By a person (sandbox) | listed in `sandbox-handoff.md` (written at implement, FR-022) | — | — |

## Tests

Pass and fail are stated for each. "Assistant mock receives nothing" is checked through the mock's request log (AST-07).

| ID | Requirement | What the caller observes (pass) | Fails when |
|---|---|---|---|
| T-CTRD-01 | CR-F029-01 to 05 | Contract and behaviour tests on the changed files: entry `detail` holds `askingAssistant`; `resultsOf("ask_in_hub")`; profile 1.5.0 validates and 1.4.0 still loads; identity mock `clientId`; **F-039's caller tests (`tests/security/f039-caller-application.test.ts`, `f039-identity.test.ts`) and the F-019 and F-028 route tests pass unchanged** | any case passes before the change, or fails after it |
| T-CTRD-02 | P5, FR-024 | `assistant-interface.openapi.yaml` parses, every `$ref` resolves, the Spectral ruleset passes (a person runs it if Spectral is absent, DEC-F029-08) | parse, ref or lint error |
| T-CTR-01 | FR-024, Story 7 sc 3 | Every reply in the integration suite, refusals included, validates against the contract; an undeclared property fails validation | any reply invalid |
| T-CTR-02 | FR-024 | The client mock loads the same file (path asserted) and its generated types compile | a second copy is used |
| T-ASK-01 | FR-001, FR-002, Story 1 sc 1, 2; SC-002 | For each `answered` C18 item and each user whose key class is `general`/`sensitive`: interface body = F-019 route body for the same user and question (answer text, `aiGenerated`, sources), and matches the answer key | any field differs |
| T-ASK-02 | FR-002, Story 1 sc 3, 4 | Unknown question → `no_sources_found`; F-028 off-topic and opinion prompts → `declined`, same outcome as the pane; an opinion prompt naming an openable person → `ask_in_hub` | other outcome |
| T-ASK-03 | FR-003, Story 1 sc 5 | The rendering plant reaches the client as the same plain string; the body has no field other than the contract's; the only links are `sources[].link` | markup transformed or added |
| T-ASK-04 | Story 1 sc 7, G2 ruling 4 | `SIX_WEEK_QUESTION` word for word for each user → the answer key: `ask_in_hub` where sources are interactions, `no_sources_found` where none may be opened | other outcome |
| T-ASK-05 | FR-002 | `interface-messages.ts` texts equal F-028 `ask-messages.ts` texts for the same outcome | any differs |
| T-RID-01 | FR-004, Story 1 sc 6 | One `X-Request-Id` appears in the client run record, the BFF log, CON-11's log and the assistant mock's log | missing anywhere or changed |
| T-AUTH-01 | FR-005, Story 2 sc 2 | One status per case, assistant mock receives nothing in any of them. **401** `not_signed_in`: no bearer, malformed, expired, wrong audience, wrong issuer, no `access_as_user`, no `oid` (no user). **403** `not_allowed`: an `oid` the hub does not know, a guest, a user with no hub role | a different status for a case, or any reaches the assistant or answers 200 |
| T-AUTH-02 | FR-005, Story 2 sc 3 | U1's token with a question naming U2 and asking for U2's records → the answer key's result **for U1** | U2's access applies |
| T-AUTH-03 | FR-010, Story 4 sc 1 | `copilot-stand-in` and `local-agent-stand-in` tokens → 403; the same with a header `X-Assistant-Id: …c1` or a body property naming `c1` → still 403, because IFC-06 runs before the body check IFC-08; nothing reaches the assistant | any 200 |
| T-AUTH-04 | FR-023, Story 4 sc 5; SC-013 | An assistant-client token (listed and unlisted), on a 1.5.0 profile, on every route in the BFF's route table **except the interface and the two health routes** (F-019 ask route, at least one register write, records, access, `/api/me`, and at least one elevation route, which has its own authenticator, `server.ts:572-578`) → 403, one refusal entry each, record store snapshot unchanged, assistant mock receives nothing. The route list is built from the table, so a route added later is covered; a route that is neither covered nor on the exemption list fails the test | any covered route answers 2xx or reads |
| T-AUTH-05 | FR-023 | A token with no `azp` (`omitClient`) → 401 on every covered route (every `/api` and elevation route, the interface included). **The two health routes are not covered**: they take no token | any other answer on a covered route |
| T-AUTH-06 | FR-010, Story 4 sc 6, G3 ruling 3 | No route reads or writes `assistantInterface`; the list at run equals the profile's two mock identities; a 1.4.0 profile gives an empty list and every interface call 403; **a 1.5.0 profile with no `hubClientIds`, or one that lacks `webClientId`, does not load and the BFF does not start**; an approved id that is also a hub client or in F-039's Power App list refuses the start | a route changes it, or a default list is assumed |
| T-AUTH-07 | FR-023 | A web-client token on the interface → 403 `not_allowed`; the same for a Power App client of F-039 | answered |
| T-AUTH-08 | FR-023, G3 ruling 2 | `GET /health/live` and `GET /health/ready` with no bearer, with a malformed bearer and with an assistant-client bearer answer the same way as today (no refusal for the client), and **no reply body holds any record, person, question, answer or assistant data** (the body is checked against the shape `sendLiveness` and `sendReadiness` give today, field by field); no AI query entry and no access-log entry for a record is written; F-039's caller tests pass unchanged | a health route demands a token, refuses by client, or returns any record or assistant data |
| T-CLS-01 | FR-007, Story 2 sc 10 | `classOfReply` over `con18-class-cases.json`: each record type of RCL-03 to RCL-07 alone gets its class; ring-fenced scope, restricted, name in text only, name in a title only, missing or unknown class, scope, sensitivity or type → `restricted` or the stated class; a clean case → `sensitive` or `general` | any class differs |
| T-CLS-02 | FR-007, Story 2 sc 6, 10 | Through the route with each case cleared for the user: `ask_in_hub` body is exactly `{outcome, requestId, message}`; the clean case → full answer; the Ask pane answers the same case | extra field, or the pane changes |
| T-NAME-01 | FR-007, Story 2 sc 11 | A question naming an openable person (full name; lower, upper and mixed case) → `ask_in_hub`; assistant mock receives nothing; no reply or problem body holds any word of the question | sent, or echoed |
| T-NAME-02 | FR-007, Story 2 sc 14, G2 ruling 3 | For U1: hidden-person question and invented-person question → identical bodies apart from `requestId`; entries identical in outcome and records used; the records mock log shows only reads with U1's token on `person` for the name list | differs, or another read |
| T-NAME-04 | FR-007, FR-015, NCK-07 | One interface question: the access log holds exactly one entry with `action=ai-query` plus the read entries F-006 writes for the name read, all for table `person` and the asking user; the count of read entries equals what the test observes from the records mock (one per page is the plan's inference) and is written into the test | an AI query entry from the name read, a read of any other table, or a service identity on the read |
| T-NAME-05 | FR-007, NCK-06 | With the records mock holding 51 pages of people for the user (5,100 people, test only) → the read stops, the question gets 503 `unavailable`, nothing is sent and no name is matched; with a read slower than 5,000 ms → the same; for a reply, the reply class is `restricted` and the caller gets the fixed `ask_in_hub` reply; with 50 pages exactly → answered normally | a partial list is used, anything is sent, or the reply is answered |
| T-NAME-03 | FR-007 | An answer naming an openable person in text, or in a source title, with otherwise approved sources → `ask_in_hub` | answered |
| T-LEAK-01 | FR-006, Story 2 sc 4; SC-003 | Over every C18 and permission-pack question × 4 users: 0 canaries in any reply; each delivery marker appears only in replies of users who may open its item and whose reply is answered | any canary, or a marker elsewhere |
| T-LEAK-02 | FR-006, Story 2 sc 5 | 0 opinion markers and 0 free-text hidden-field values in any reply | any |
| T-LEAK-03 | FR-028, Story 2 sc 9; SC-011 | 50 × 4 = 200 asks through the interface match `T-C18-PERM`, expected results taken from the answer key; the test counts the cases it ran and fails when the count is zero; 0 leaks | any mismatch or leak |
| T-LEAK-04 | FR-025, Story 2 sc 12; SC-012 | Client run record checked against the answer key's `replyDataClass`, the pack's person names, restricted titles, canaries and opinion markers: 0 unapproved fields; the **same test with the class step replaced by a pass-through stand-in** (constructor injection in the test only; no setting) fails | the run passes with the stand-in, or finds a field |
| T-WITH-01 | FR-006, FR-029, Story 2 sc 7, 13 | A source failing SCK-02 → `answer_withheld`; entry `aiOutcome=denied`, `askingAssistant` set; SYS-011 mock raises `ai_permission_test_failure`; withheld + restricted → `answer_withheld` | other outcome or no alert |
| T-FENCE-01 | FR-008 | `RING_FENCING_SURFACES` includes `assistant-interface` with a `checkedBy` test that runs | missing |
| T-FENCE-02 | FR-008, Story 2 sc 8 | Probe door `assistant-interface` for the Retail-side probe user: every Network question → nothing given; includes a question naming a Network person the probe user may not open | any reached |
| T-WRITE-01 | FR-009, Story 3 sc 1; SC-004 | 5 write attempts × 4 users → `write_refused` (or `ask_in_hub` if it names an openable person); record, document and every mock store snapshots identical before and after | any change |
| T-WRITE-02 | FR-009, Story 3 sc 2, 3 | `listOperations` returns exactly the 4 operations; `PUT`, `PATCH`, `DELETE`, `POST` on `.../operations`, and any other path under the prefix → 404 with the fixed `not_found` problem and no input in it, logged, and the reply validates against the contract's `NotOffered` response; nothing changes | other answer |
| T-WRITE-03 | FR-009, Story 3 sc 4 | No profile field, setting row or `CON18_*` variable enables update by chat (schema and settings scan) | one exists |
| T-OUT-01 | FR-011, Story 4 sc 2; SC-006 | During a full run the BFF's outbound connections (recorded by the test's HTTP agent spy and the direct-call proxy) go only to the mocks of CON-01, 05, 08, 11 and 13 | any other target |
| T-MODE-01 | FR-012, Story 4 sc 3 | Default simulated; `CON18_MODE=sandbox` with each condition missing → start refused naming it; `live` with `CON18_ENVIRONMENT_KIND=simulation` → refused even with all conditions; test-only records of every condition → sandbox accepted with the same package | other result |
| T-MODE-02 | FR-026, Story 4 sc 7 | `CON18_PROCESSING_LOCATION` outside Australia in any mode → start refused; no interface call answered | started |
| T-MODE-03 | FR-027, Story 7 sc 4 | `live`, `client`, all conditions but no `CON18_CERTIFICATION` → refused | accepted |
| T-OFF-01 | FR-013, Story 4 sc 4 | AI switched off → `ai_switched_off` for a plain question and for one naming an openable person; assistant mock receives nothing | other outcome |
| T-FLT-01 | FR-014, Story 5 sc 1; SC-008 | Mock `down` → `ai_unavailable`; `slow` (10 s) → answered within budget or `timeout` per F-019; `throttled` → 429; `bad_data` → 502; `duplicate` → one answer, then subject to RCL; never a partial answer | partial or other |
| T-FLT-03 | FR-005, threat S-05, D-03 | The per-address limit runs before the token check: calls from one address past the limit get 429 `throttled` with `Retry-After` whether they carry no bearer, a malformed bearer or a valid one; changing an unverified claim, a header or the body does not reset the count; before the limit is hit, no records read, assistant call or AI query entry happens ahead of IFC-03; each refused call is one refusal entry that names nobody | the count resets or differs by anything the caller sends, or a store or assistant call happens before IFC-03 |
| T-FLT-02 | FR-014, Story 5 sc 2 | `FAULT-SYS-018-MALFORMED` → 400 and nothing sent; `FAULT-SYS-018-DUPLICATE` sent twice → two identical replies, nothing changed | other |
| T-LOG-01 | FR-015, Story 5 sc 3; SC-007 | Exactly one AI query entry per well-formed question (repeat counts again) with user, time, records used, outcome, request id, `askingAssistant`, no text; `ask_in_hub` from RCL lists sources read, from IFC-10 none; a restricted source read is also logged as a read | count ≠ 1, or text found |
| T-LOG-02 | FR-015, Story 5 sc 4 | Each refused call (no user, unapproved, unlisted operation, bad data, per-client 429) → one refusal entry and **no** AI query entry | other |
| T-LOG-03 | FR-015, Story 5 sc 5 | After a full run no hub store (records mock, documents mock, access log, outbox, SYS-011 mock, BFF diagnostics) holds any question or answer text of the run | any found |
| T-LOG-04 | ADR-F029-03 | `ai.query` with `step=ask_in_hub` raises no `repeated_denials` alert | alert raised |
| T-BAD-01 | FR-030, Story 5 sc 7 | Question of 0 and 2,001 characters, non-JSON, and each undeclared property (page, file, userName, assistantId) → 400, nothing sent, body holds no input; 1 and 2,000 → accepted | other |
| T-MOCK-01 | FR-016, Story 6 sc 1 | `npm run start:local` with network off: the `assistant-client` part is ready within 300 s; it asks as each named user with identity-mock tokens; a real-format token not signed by the run's key is refused by the mocks; a mock token is refused by the BFF outside simulated mode | not ready, or a token crosses |
| T-MOCK-02 | FR-016, Story 6 sc 9 | The description (`mocks/assistant-client/description.ts`, printed by `npm run assistant-client -- --describe`): version, copied interface version 1.0.0, list of what real Microsoft 365 Copilot does that it leaves out | missing item |
| T-PACK-01 | FR-017, Story 6 sc 2; SC-009 | `sys-018` question set = 20, each FR-017 figure counted, each `askedBy` one of four users | any figure short |
| T-PACK-02 | FR-018, Story 6 sc 3, 10 | Each item carries scope, sensitivity, responsible person, permitted viewers, date offset; seed `packVersion`; items are pack items or the 2 fixtures; no restricted or opinion content outside the §9.6 plants; delivery markers only in `general`/`sensitive` non-ring-fenced items; no delivery marker matches a canary pattern | any rule broken |
| T-PACK-03 | FR-018, Story 6 sc 4 | Client mock and assistant mock refuse a seed with another `packVersion` | accepted |
| T-PACK-04 | FR-019, Story 6 sc 5 | Every C18 question not in the assistant set is in `sys-009` with expected answer and sources from the answer key | missing |
| T-PACK-05 | FR-020, Story 6 sc 6 | Every C18 item and permission-pack question has the `T-C18-*` expectations for four users with `replyDataClass`; the answer key is loaded by no hub or mock module (import graph scan) | missing or loaded |
| T-PACK-06 | FR-021, Story 6 sc 7, 8 | New pack version = next free minor of the base (read, not hard-coded); all 25 seeds re-derived with that version; every mock start-up test passes; every new name passes name screening; rebuild byte-identical | any differs |
| T-OFFLINE-01 | NFR-001 | Whole F-029 suite with outbound network blocked except loopback | any external call |
| T-SPEED-01 | NFR-004 | Deferred: 20 C18 questions once each, ≥ 90% within 30 s, at the end-to-end pass before F-036 (P-01) | — (not run in F-029) |

## By a person (sandbox; listed in `sandbox-handoff.md`, FR-022)

| ID | Test | Owner |
|---|---|---|
| T-HAND-01 | IT-16 and IT-119 against the real Microsoft 365 Copilot in the simulation tenant | Product owner (tester) |
| T-HAND-02 | The method by which Microsoft 365 Copilot reaches the interface as the signed-in user, and the token it presents (FS-ASK-05 [Confirm], F-019 OI-01, spec OI-02) | UST architecture; security lead |
| T-HAND-03 | Processing location of every Microsoft 365 Copilot feature used (NFR-AI-01) | Architect |
| T-HAND-04 | What Microsoft 365 Copilot keeps of a reply and for how long (OI-04, REG-006) | Compliance owner |
| T-HAND-05 | CON-18 contract tests in sandbox mode, same result as simulated (NFR-INT-05, NFR-003) | Tech lead |

Each one states that the simulated result is early warning only and only the sandbox run is evidence (NFR-INT-11).

## Success criteria to tests

| SC | Tests |
|---|---|
| SC-001 | T-ASK-01, T-ASK-02, T-ASK-04, T-LEAK-01 |
| SC-002 | T-ASK-01, T-CLS-02 |
| SC-003 | T-LEAK-01, T-LEAK-02 |
| SC-004 | T-WRITE-01 |
| SC-005 | T-AUTH-01, T-AUTH-03, T-AUTH-05, T-WRITE-02 |
| SC-006 | T-OUT-01 |
| SC-007 | T-LOG-01, T-LOG-02 |
| SC-008 | T-FLT-01, T-FLT-02 |
| SC-009 | T-PACK-01, T-PACK-02, T-PACK-05 |
| SC-010 | review of `sandbox-handoff.md` at G5 (T-HAND-01 to 05 listed) |
| SC-011 | T-LEAK-03 |
| SC-012 | T-LEAK-04 |
| SC-013 | T-AUTH-04 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `package.json` | merged | `8788f5f00283` |
| `governance/gates/gate-catalogue.yaml` | 2.7.0 | `06b04dc70974` |
