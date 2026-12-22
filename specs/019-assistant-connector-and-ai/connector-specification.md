# Connector specification (D11) — CON-11 Assistant

**Ready for review (G3).** Source: FR-001 to FR-017, FR-021 to FR-023; SIM-CON-01 to SIM-CON-10; CF-16; SIM §13. Labels as `plan.md`.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-11 "Copilot Studio" (SIM v1.5 §3.2) |
| Target | SYS-009 Copilot Studio assistant (catalogue 2.7.0, `kind: ai`, `status: baseline`) |
| Folder | `connectors/assistant/` (production code); mock `mocks/assistant/` (test-only) |
| Version | 1.0.0; copies the interface in `contracts/assistant-copilot-studio.openapi.yaml` 1.1.0 **[Confirm]** |
| Owner | Tech lead |

## 2. Pattern and port

BFF + connector (IA-01; catalogue `pattern: bff + connector`). Port `AssistantPort` 1.0.0 (`contracts/assistant-port.md`). The web app never calls the assistant (NFR-INT-06).

## 3. Operations

| Operation | What it does | Calls |
|---|---|---|
| `askQuestion` | One question as the user; one new conversation; reads the whole reply | `startConversation`, `askInConversation` |
| `health` | Reachability; sends no question | mock `GET /_srih/health`; sandbox: TLS and an unauthenticated 401 **[Confirm]** |
| `proposeBriefingLines` | **Added by F-030 (CR-F030-01), port 1.4.0.** The ids of records the user may open, sent as one event `srih.briefingLinesRequest`; reads back one event `srih.briefingLines` of 0 to 8 lines (`contracts/assistant-briefing-lines.schema.json`; the operation is `specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md`). One call per pack, also for a meeting (DEC-F030-18). The connector does not judge citations; the BFF does | `startConversation`, `sendEventInConversation` |
| `capabilities` | `["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]` | none |

No operation creates, changes or deletes a record, sends a message, or reaches any other system (FR-002, FS-ASK-06, FS-AIG-05).

## 4. Authentication and permissions

- Every call carries the signed-in user's delegated token: in sandbox, from the BFF's on-behalf-of exchange for the Power Platform API; in simulated mode, a mock JWT from the identity mock (FR-001, NFR-SEC-A11). The port refuses a `service` identity (`forbidden`) and makes no call without a user.
- Delegated permission: Power Platform API, invoke a Copilot Studio agent as the user **[Confirm name; proposed `CopilotStudio.Copilots.Invoke`]**. Not yet in the register (OI-01, DEC-F019-04). `CON11_PERMISSION_APPROVED=false` until a person approves it; sandbox and live refused until then (FR-023).
- The connector holds no secret, key or application permission, and never logs the token. The **on-behalf-of exchange is not the connector's**: in sandbox the BFF exchanges the user's hub token for a Power Platform API token using the BFF's confidential-client credential (F-004's `storeTokenFor` pattern). The controls for that exchange (audience, token cache lifetime and place, the credential) are threat S-03 in `threat-model.md`, checked by a person before the first sandbox run (DEC-F019-04, OI-01).

## 5. Data

| Direction | Fields | Classes |
|---|---|---|
| Out | question text (`activity.text`); request id (`x-ms-client-request-id`); fixed values (`activity.type`, `textFormat`, `api-version`, agent name); the mock run header when the settings hold it | question `restricted` (A-05); every other field `general` |
| In | message text; citation name and URL; activity id, type and event name; error code | text, citation name and URL `restricted`; ids, types, names and error code `general`; never `opinion` (SF1 OI-03) |

**Where the classes come from (API-09, plan feedback 2 item 1).** Every field of `contracts/assistant-copilot-studio.openapi.yaml` carries `x-data-class`. `connectors/assistant/mapping.ts` builds the data-class map for the filter from those values when it loads the contract, as F-005's `connectors/record-store/mapping.ts` does (`buildMapping` reads `x-data-class`, **Observed** line 98). No class is written a second time in code; a field without `x-data-class` fails the load (T-DCF-01).

**Added by F-030 (CR-F030-01), `proposeBriefingLines`.** Out: the request id, `instructionsVersion` (added by the connector from `connectors/assistant/instructions/briefing-lines.md`), the subject kind and id, invitee ids for a meeting, the time frame, role ids and `candidateSources` (a table and an id each): all `general`. In: lines whose text is `restricted` (it is drawn from records) and citations that are a table and an id. The connector keeps nothing. **F-019 FR-015's rule, read for this operation, is "identifiers of records the user may open, never content" (security lead, CR-F030-01):** no name, title or text of a record is ever a field of the request.

The F-002 filter (`filterDataClasses`) runs before every send with SYS-009's approved classes (`general`, `general-personal`, `sensitive`, `restricted`). No field is taken from a hub record (FR-015). **Location passed to the filter (plan feedback 2 item 3):** in simulated mode `index.ts` passes `"Australia"`, because the mock is on loopback on the same machine (as F-005 does for its mock); in sandbox it passes the value of `CON11_PROCESSING_LOCATION`, and anything other than `Australia` makes the filter refuse every send (and the factory refuses sandbox first, §8). See `data-model.md` §12.

## 6. Limits and behaviour (all **Proposal**, DEC-F019-06)

| Item | Value |
|---|---|
| Attempt time limit | 20,000 ms (setting `CON11_ATTEMPT_TIMEOUT_MS`, 1,000 to 25,000; the slow-mode test uses 8,000) |
| Question budget | 28,000 ms |
| Retries | 1, and only while budget remains; a new conversation each time. Retried: a time-out of the attempt, 429, 502, 503, 504. **Not retried**: 400, 401, 403, 404, 500, a malformed reply, connection refused or reset (IA-09, CF-10, plan feedback 2 item 2; connection refused is an **Assumption**, most restrictive). F-002's retry loop decides on the category alone and would retry every `unavailable`, so the call handed to it throws only the retryable failures and returns the others as a failure result (`assistant-port.md`, "Retry rule") |
| Back-off | 500 ms doubling, 20% jitter |
| Retry-After | honoured, in seconds or as an HTTP date mapped to the seconds left (F-002 `parseRetryAfter`, **Observed** `connectors/shared/retry.ts:35`; plan feedback 2 item 11); when ≥ time left → `throttled` at once |
| Breaker | opens after 5 failed questions in a row, for 30,000 ms; while open → `unavailable` at once (BFF: `ai_unavailable`). **Counts only** questions that end in `timeout`, `unavailable` or `throttled` (IA-10, plan feedback 2 item 5); `bad_data`, `unauthorised`, `forbidden` and successes do not count, and a success sets the count back to zero (T-FLT-08) |
| Request limit | F-002 `createPerUserRateLimiter` (**Observed** `connectors/shared/rate-limiter.ts:36`; 50% of the configured limit per user, CF-07, plan feedback 2 item 8), built in `index.ts` from setting `CON11_REQUEST_LIMIT`. Simulated value: 1,000 per second (simulation only). Sandbox value: set by a person from the vendor's published Copilot Studio limits **[Confirm]** before the first sandbox run, and recorded in the sandbox evidence (NFR-PERF-10 headroom, F-036). Over the limit → `throttled` with the wait, no call made |
| Input | question 1 to 2,000 characters; ≤ 167 citations (CR-F016-10); answer ≤ 20,000 characters |
| TLS | 1.2 or higher; https only |

## 7. Errors

| Vendor reply | Category | Retry? |
|---|---|---|
| 400 | `bad_data` | No |
| 401 (for example an expired on-behalf-of token) | `unauthorised`; the BFF answers `200 ai_unavailable` (data-model §1) | No |
| 403 (the user may not invoke the agent) | `forbidden`; the BFF answers `200 ai_unavailable` (data-model §1) | No |
| 404 (agent or conversation) | `unavailable`; the BFF answers `200 ai_unavailable` | **No** (IA-09, plan feedback 2 item 2) |
| 429 + Retry-After (seconds or HTTP date) | `throttled` | Within budget |
| 500 | `unavailable` | **No** (IA-09, plan feedback 2 item 2) |
| 502, 503, 504 | `unavailable` | Yes, once |
| Connection refused or reset | `unavailable` | No (**Assumption**, most restrictive) |
| No complete reply in the attempt | `timeout` | Yes, once |
| Stream not parsable, no end event, or an activity that fails the contract | `bad_data` | No |
| The same message activity twice | de-duplicated by activity id (or identical text and citations); one message | — |
| A message activity | `message` (success): text and the citations `mapping.ts` maps, 0 to 167. The connector does not decide what a message with no citation means; the BFF's `answer-view.ts` answers `no_sources_found` for it (plan feedback 2 item 10, CF-04) | — |
| No message activity | `no_message` (success); the BFF answers `no_sources_found` | — |
| Event `srih.writeRefused` | `write_refused` (success) | — |
| Event `srih.declined` (F-028, CR-F028-02) | `declined` (success); the BFF answers `200 declined` and writes one AI query entry. Precedence: `srih.writeRefused` > `srih.declined` > message > no message. Text beside a decline event is dropped. A decline is a success for the breaker (not counted) | — |
| Event `srih.declined` twice (F-028, E12-M1) | one `declined` reply, so one AI query entry and one outbox event; the reader returns one reply kind for a whole stream | — |
| Event `srih.briefingLines` once, or twice and identical (F-030, `proposeBriefingLines`) | `lines` (success): 0 to 8 lines; the two identical events count as one | — |
| Event `srih.briefingLines` twice and differing (F-030) | `bad_data` for the whole reply, so no partial or mixed set is returned | No |
| No `srih.briefingLines` event (F-030) | `no_lines` (success); the BFF gives "From records" lines only | — |
| A projected `srih.briefingLines` value that fails the schema (F-030) | `bad_data` | No |
| Any other activity type (the contract's `type` is an open string, plan feedback 2 item 4), any other event, suggested action or card action | dropped by `reply-reader.ts`; counted in the diagnostic | — |

## 8. Modes

| Mode | Address | Allowed when |
|---|---|---|
| simulated | `CON11_SIMULATED_URL` (`https://127.0.0.1:3447`) | always (the build's mode) |
| sandbox | `CON11_SANDBOX_URL` | a person sets it, and all of: processing location `Australia` (OI-02, FR-015), **data movement across regions confirmed off** for the agent's environment (OI-02, MS-27, NFR-AI-01; plan feedback 2 item 12), permission approved (OI-01, FR-023), AI spend cap in force (OI-05, FR-014, A-11). Each missing condition is named in the refusal. Each flag is recorded in the sandbox evidence with the person who set it and the record entry it rests on (`data-model.md` §12; plan feedback 2 item 16) |
| live | — | refused in every simulation environment (F-002 `selectConnectorMode`); never set by this feature |

Same code in every mode; only settings change (FR-014, IA-19).

**Settings (T042; the full list is `data-model.md` §12).** `connectors/assistant/settings.ts` reads these and nothing else:

| Variable | Default | Sandbox rule | Source |
|---|---|---|---|
| `CON11_MODE` | `simulated` | `live` refused | this section |
| `CON11_SIMULATED_URL` | `https://127.0.0.1:3447` | not used | DEC-F019-08 |
| `CON11_SANDBOX_URL` | none | required | this section |
| `CON11_PROCESSING_LOCATION`, `CON11_CROSS_REGION_MOVEMENT_OFF`, `CON11_PERMISSION_APPROVED`, `CON11_SPEND_CAP_IN_FORCE` | not set | the four conditions above; each unmet one refuses sandbox | this section, `data-model.md` §12 |
| `CON11_ATTEMPT_TIMEOUT_MS` | 20,000 | 1,000 to 25,000 | §6 |
| `CON11_REQUEST_LIMIT` | 1,000 per second (simulation only) | required, from the vendor's limits **[Confirm]** | §6 |
| `CON11_MOCK_RUN_CREDENTIAL` | not set | refused if set | §5, CF-19 |
| `CON11_AGENT_SCHEMA_NAME` | `srih_hubAssistant` (the simulated agent) | the published agent's schema name, set by a person **[Confirm]**; letters, digits and underscores, up to 100 | **Assumption** (no approved source names the agent; plan P16: the agent name is a setting) |
| `CON11_HUB_ORIGIN`, `CON11_RECORD_STORE_ORIGIN`, `CON11_DOCUMENT_SITE_ORIGIN` | the local backend, records mock and documents mock on loopback | the simulation tenant's addresses **[Confirm]**, https only; one left unset matches no citation, so every answer citing that kind is withheld (fails closed) | `data-model.md` §9 (the citation forms `mapping.ts` reads) |

## 9. Tests

Contract tests in simulated mode (sandbox by a person, IT-115); one test per fault type (down; slow, 10 s; throttled, 429; bad data; duplicate); data-class filter test; request-id test (FR-013). Retry rule (T-FLT-09), breaker failure set (T-FLT-08), Retry-After date form (T-FLT-10), per-user request limit (T-FLT-11), extra headers from settings (T-HDR-01). Detail: `test-strategy.md` T-CTR-01, T-FLT-01 to T-FLT-11, T-HDR-01, T-DCF-01, T-RID-01, T-MODE-01 to T-MODE-03; by a person T-SBX-00, T-SBX-01, T-WRT-03. F-030 adds T-CTR-03 (the briefing contract and `proposeBriefingLines`), T-AI-09 and T-FLT-01 (the five fault modes on the new operation). F-028 adds T-DECL-02 (unit, the reply reader), T-DECL-06 (the `duplicate` fault on the declined path) and T-CTRD-01 (b) (the declined stream against the vendor contract 1.2.0).

## 10. What the simulation cannot prove

Answer content and quality (IT-38); the real assistant's permission trimming and column security in answers (IT-33, OI-04, NFR open item N2); resistance to injection (IT-37); processing location and cross-region data movement (NFR-AI-01, MS-27, OI-02); the real citation and stream shapes (DEC-F019-10); **answer text drawn from uncited content** (plan feedback 2 item 18; NFR-AI-05, FS-ACC-06): the hub's source check proves only that every *cited* source may be opened by the user, not that the text came only from those sources, so text the real agent drew from a source it did not cite passes the check; the mock cannot show this because its answers are built only from their cited parts; the platform-side tools and actions configured on the real agent (LLM06, threat A-08). Evidence for these comes only from the sandbox suite, run by a person (NFR-INT-11, CF-21), which A-11 holds back until a cap is in force (OI-09).

**Added by F-030 (CR-F030-01):** whether the real agent cites only the candidates it was offered and writes no opinion (T-HAND-01, T-HAND-04); whether a real trap changes its lines (T-HAND-02); whether the real agent needs a topic to answer the event `srih.briefingLinesRequest` (DEC-F030-12, **[Confirm]**); the real response time.

**Added by F-028 (CR-F028-02):** whether the real agent declines off-topic and opinion prompts, and declines every opinion prompt by the same event whatever person is named (T-HAND-06); whether the real agent answers an opinion prompt as a sourced answer instead of declining: the hub has no control of its own against that (threat model A-28-06, residual risk R-28-01); and the real agent's response timing for a decline (T-SPEED-01 measures the mock only).

## 11. Operations

Payload-free diagnostic per call (operation, outcome, duration, retries, dropped-activity count, request id; never text or token). Health through `health()`. No run book entry beyond F-011's until hosted.

## 12. Certification checklist (for a person before live, NFR-INT-12)

- Permission approved (OI-01).
- Location recorded Australia, and data movement across regions confirmed off for the agent's environment (OI-02, MS-27; plan feedback 2 item 12).
- Cap in force (OI-05).
- The agent has **no tools, actions or connectors**; its authored topics are exactly those of `assistant/hub-assistant.configuration.yaml` at the released version: the change-request topic (`srih.writeRefused`) and the two decline topics (`srih.declined`), none of which calls a tool, action or connector; the platform's system topics are only those the file lists, with escalation and hand-off to a person off; knowledge, excluded columns, web search, the model's general knowledge (`knowledge.modelGeneralKnowledge: false`), the model and its provider and processing location (`model`), cross-region and transcripts match the file (threat A-08, LLM06; plan feedback 2 item 13; F-028 T-HAND-07, T-HAND-08), checked in the agent's configuration.
- Each `CON11_*` flag recorded in the sandbox evidence with who set it and the record entry it rests on (plan feedback 2 item 16).
- Vendor facts confirmed (DEC-F019-10); the sandbox request limit set from the vendor's published limits.
- Sandbox contract tests and the 50 × 4 permission pack passed, with the permission-pack criteria including **answer text drawn from uncited content** (§10; a reviewer reads each sandbox answer against its cited sources and fails any claim no cited source supports, T-SBX-01); the five write-attempt questions refused with the sandbox Dataverse unchanged (T-WRT-03).
- T-OBO-01 passed (security lead).
- F-030: the briefing instruction file at the released version is loaded; the agent answers `srih.briefingLinesRequest` with one `srih.briefingLines` event and nothing else.
- E09 review; NFR-AI-11 and NFR-AI-12 approvals.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 1 to 13, 16, 18) | 2026-12-05 | `1465d6ad0a49` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E12-integration-connector-review.md` | 2026-12-05 | `ead73edf09d9` |
| `connectors/record-store/mapping.ts` (data-class map from the contract, observed only) | F-005 | `82cd5d722a3e` |
| `connectors/shared/retry.ts` (observed only) | F-002 | `32e3f5ef86fb` |
| `connectors/shared/rate-limiter.ts` (observed only) | F-002 | `3aa95822eba0` |
