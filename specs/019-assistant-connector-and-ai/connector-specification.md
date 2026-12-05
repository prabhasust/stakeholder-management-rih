# Connector specification (D11) — CON-11 Assistant

**Ready for review (G3).** Source: FR-001 to FR-017, FR-021 to FR-023; SIM-CON-01 to SIM-CON-10; CF-16; SIM §13. Labels as `plan.md`.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-11 "Copilot Studio" (SIM v1.5 §3.2) |
| Target | SYS-009 Copilot Studio assistant (catalogue 2.7.0, `kind: ai`, `status: baseline`) |
| Folder | `connectors/assistant/` (production code); mock `mocks/assistant/` (test-only) |
| Version | 1.0.0; copies the interface in `contracts/assistant-copilot-studio.openapi.yaml` 1.0.0 **[Confirm]** |
| Owner | Tech lead |

## 2. Pattern and port

BFF + connector (IA-01; catalogue `pattern: bff + connector`). Port `AssistantPort` 1.0.0 (`contracts/assistant-port.md`). The web app never calls the assistant (NFR-INT-06).

## 3. Operations

| Operation | What it does | Calls |
|---|---|---|
| `askQuestion` | One question as the user; one new conversation; reads the whole reply | `startConversation`, `askInConversation` |
| `health` | Reachability; sends no question | mock `GET /_srih/health`; sandbox: TLS and an unauthenticated 401 **[Confirm]** |
| `capabilities` | `["askQuestion", "health", "capabilities"]` | none |

No operation creates, changes or deletes a record, sends a message, or reaches any other system (FR-002, FS-ASK-06, FS-AIG-05).

## 4. Authentication and permissions

- Every call carries the signed-in user's delegated token: in sandbox, from the BFF's on-behalf-of exchange for the Power Platform API; in simulated mode, a mock JWT from the identity mock (FR-001, NFR-SEC-A11). The port refuses a `service` identity (`forbidden`) and makes no call without a user.
- Delegated permission: Power Platform API, invoke a Copilot Studio agent as the user **[Confirm name; proposed `CopilotStudio.Copilots.Invoke`]**. Not yet in the register (OI-01, DEC-F019-04). `CON11_PERMISSION_APPROVED=false` until a person approves it; sandbox and live refused until then (FR-023).
- The connector holds no secret, key or application permission, and never logs the token. The **on-behalf-of exchange is not the connector's**: in sandbox the BFF exchanges the user's hub token for a Power Platform API token using the BFF's confidential-client credential (F-004's `storeTokenFor` pattern). The controls for that exchange (audience, token cache lifetime and place, the credential) are threat S-03 in `threat-model.md`, checked by a person before the first sandbox run (DEC-F019-04, OI-01).

## 5. Data

| Direction | Fields | Classes |
|---|---|---|
| Out | question text; request id (`x-ms-client-request-id`) | question treated as `restricted` (A-05); id `general` |
| In | message text; citation URLs; event name | answer up to `restricted`; never `opinion` (SF1 OI-03) |

The F-002 filter (`filterDataClasses`) runs before every send with SYS-009's approved classes (`general`, `general-personal`, `sensitive`, `restricted`). No field is taken from a hub record (FR-015).

## 6. Limits and behaviour (all **Proposal**, DEC-F019-06)

| Item | Value |
|---|---|
| Attempt time limit | 20,000 ms (setting `CON11_ATTEMPT_TIMEOUT_MS`, 1,000 to 25,000; the slow-mode test uses 8,000) |
| Question budget | 28,000 ms |
| Retries | 1, only for `timeout`, `unavailable`, `throttled`, and only while budget remains; a new conversation each time |
| Back-off | 500 ms doubling, 20% jitter |
| Retry-After | honoured; when ≥ time left → `throttled` at once |
| Breaker | opens after 5 failed questions in a row, for 30,000 ms; while open → `unavailable` at once (BFF: `ai_unavailable`) |
| Request limit | simulation-only 1,000 per second; sandbox value set by a person (NFR-PERF-10 headroom F-036) |
| Input | question 1 to 2,000 characters; ≤ 50 citations; answer ≤ 20,000 characters |
| TLS | 1.2 or higher; https only |

## 7. Errors

| Vendor reply | Category | Retry? |
|---|---|---|
| 400 | `bad_data` | No |
| 401 (for example an expired on-behalf-of token) | `unauthorised`; the BFF answers `200 ai_unavailable` (data-model §1) | No |
| 403 (the user may not invoke the agent) | `forbidden`; the BFF answers `200 ai_unavailable` (data-model §1) | No |
| 404 (agent or conversation) | `unavailable` | Yes, once |
| 429 + Retry-After | `throttled` | Within budget |
| 500, 502, 503, 504, connection refused | `unavailable` | Yes, once |
| No complete reply in the attempt | `timeout` | Yes, once |
| Stream not parsable, no end event, or an activity that fails the contract | `bad_data` | No |
| The same message activity twice | de-duplicated by activity id (or identical text and citations); one answer | — |
| Message with no citation, or no message | `no_sources_found` (success) | — |
| Event `srih.writeRefused` | `write_refused` (success) | — |
| Any other activity, suggested action or card action | dropped; counted in the diagnostic | — |

## 8. Modes

| Mode | Address | Allowed when |
|---|---|---|
| simulated | `CON11_SIMULATED_URL` (`https://127.0.0.1:3445`) | always (the build's mode) |
| sandbox | `CON11_SANDBOX_URL` | a person sets it, and all of: processing location `Australia` (OI-02, FR-015), permission approved (OI-01, FR-023), AI spend cap in force (OI-05, FR-014, A-11). Each missing condition is named in the refusal |
| live | — | refused in every simulation environment (F-002 `selectConnectorMode`); never set by this feature |

Same code in every mode; only settings change (FR-014, IA-19).

## 9. Tests

Contract tests in simulated mode (sandbox by a person, IT-115); one test per fault type (down; slow, 10 s; throttled, 429; bad data; duplicate); data-class filter test; request-id test (FR-013). Detail: `test-strategy.md` T-CTR-01, T-FLT-01 to T-FLT-06, T-DCF-01, T-RID-01, T-MODE-01 to T-MODE-03.

## 10. What the simulation cannot prove

Answer content and quality (IT-38); the real assistant's permission trimming and column security in answers (IT-33, OI-04, NFR open item N2); resistance to injection (IT-37); processing location (NFR-AI-01, OI-02); the real citation and stream shapes (DEC-F019-10). Evidence for these comes only from the sandbox suite, run by a person (NFR-INT-11, CF-21), which A-11 holds back until a cap is in force (OI-09).

## 11. Operations

Payload-free diagnostic per call (operation, outcome, duration, retries, dropped-activity count, request id; never text or token). Health through `health()`. No run book entry beyond F-011's until hosted.

## 12. Certification checklist (for a person before live, NFR-INT-12)

Permission approved (OI-01); location recorded Australia (OI-02); cap in force (OI-05); vendor facts confirmed (DEC-F019-10); sandbox contract tests and the 50 × 4 permission pack passed; E09 review; NFR-AI-11 and NFR-AI-12 approvals.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
