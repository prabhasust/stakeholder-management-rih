# Research: Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** Phase 0 of the plan. Each item is **Decision / Rationale / Alternatives**. **Observed** = checked in this checkout on 2026-12-05. **[Confirm]** = a vendor fact a person checks against Microsoft's documentation before the first sandbox run (DEC-F019-10). No `NEEDS CLARIFICATION` remains: each unknown is decided here or is a named decision with an owner and a gate in `plan.md`.

## R-01 Which interface of the real assistant CON-11 and the mock copy

- **Decision (Proposal, ADR-F019-01)**: the Copilot Studio agent's conversation interface on the Power Platform API, the interface the Microsoft 365 Agents SDK's Copilot Studio client uses to talk to a published agent **as the signed-in user** ("direct to engine"). Two calls per question: start a conversation, then send one message activity and read the reply activities until the stream ends. The slice the hub uses is `contracts/assistant-copilot-studio.openapi.yaml`, read by the connector and the mock (SIM-CON-03, SIM-MCK-01). Path shape, `api-version`, the reply framing (server-sent events) and the citation shape are **[Confirm]**.
- **Rationale**: SYS-009 `acts_as: "signed-in user (NFR-AI-05)"` and FR-001 need a call made with the user's own delegated token. Direct Line needs a channel secret held by the hub (an application credential that is not the user, IA-01 row 1, NFR-SEC-A11). The Power Platform API call is made with the user's token (on behalf of the user from the BFF). One new conversation per question keeps FR-006 (no conversation history) without the hub holding a conversation id.
- **Alternatives**: Direct Line 3.0 with a secret (refused: service credential, the assistant would not act as the user); the Agents SDK package (refused: a new dependency for two HTTPS calls; P3, P15; `node:https` as CON-05 and CON-08 do); a Power Automate flow in front of the agent (refused: a second hop and premium connector cost, LIC-006).

## R-02 How the delegated permission is obtained and recorded (OI-01)

- **Decision**: in simulated mode, the identity mock issues the user's token for the assistant mock's audience (F-004 pattern; the BFF's user-token provider `storeTokenFor` in `services/bff/src/api/access-settings-routes.ts:57` is the model, **Observed**). In sandbox mode, the BFF exchanges the user's token on behalf of the user for the Power Platform API delegated permission for invoking Copilot Studio agents **[Confirm name; proposed: `https://api.powerplatform.com/CopilotStudio.Copilots.Invoke`]**. The permission is proposed to the security lead for the register (human-owned); `delegatedPermissionApproved` stays `false` until a person approves it, and CON-11 refuses sandbox and live until then (FR-023, DEC-F019-04).
- **Rationale**: MS-06; FS-ASK-05 **[Confirm]**; NFR-SEC-A11.
- **Alternatives**: application permission (refused, FR-001).

## R-03 Where FS-ACC-06 is enforced

- **Decision (ADR-F019-02)**: twice. (1) The assistant (in simulated mode, the mock's copy of the access rules, AST-03) answers only from what the user may open. (2) The hub's service checks every cited source with F-006's one read sequence (`readOne`, `services/bff/src/access/access-reads.ts:46`, **Observed**) or F-007's documents gateway, as the user, before anything reaches the caller; one failure withholds the whole answer (FR-004).
- **Classification of a failure** (DEC-F019-05): a source the user's read returns as refused **or not found** is an **access failure** (`denied`, AI permission test failure alert). Reason: the hub never hard-deletes a record; deletion is archive (`state: active|archived` on every table, `packages/canonical-model/schemas/common.schema.json`, **Observed**), and F-006 answers a refused read and a missing one the same way (`access-logging-steps.ts:38-42`, **Observed**), so "not found as the user" cannot be told apart from "hidden" and fails closed (P7). A source the user **may** open but that is archived, draft, unconfirmed, unverified, not the current approved position version, or not a hub record or hub document is `withheld_unapproved_source` with no alert (A-12, SF1 item 7). A record or document deleted outside the hub (a Dataverse row removed directly, a SharePoint file deleted) is not found as the user and so is `denied` with the alert. The approved spec first said a deleted source gives no alert; plan feedback 1 (**Decision PF1**, 2026-12-05, owned by the security lead, confirmed before G5) chose this fail-closed rule, and the spec was changed to match (FR-004, Story 2 scenario 6, SC-012, A-12; `checklists/spec-changes.md`).
- **Alternatives**: trim failing parts (refused by SF1 Q2: answer text may carry the failing source); ask the service identity whether a hidden record exists (refused: P6, an identity with broader access).

## R-04 Synchronous call (IA-07)

- **Decision (ADR-F019-03)**: the question is a synchronous read the user waits for, inside a 28,000 ms budget. No queue.
- **Rationale**: IA-07 asks for "accept, queue, process, notify" when a call can take more than a few seconds; a queue would hold the question text in a hub component, which FR-006, D12 and NFR-ARC-01 forbid, and NFR-PERF-05 sets a 30-second answer. The architect accepts the deviation from IA-07 at G3.
- **Alternatives**: queue and notify (refused, above).

## R-05 Time limits, retries, breaker (FR-008, FR-009)

- **Decision (DEC-F019-06, Proposal; retry set and breaker set decided in plan feedback 2 items 2 and 5)**: attempt 20,000 ms (setting; the slow-mode test sets 8,000 ms, as FR-008 allows); question budget 28,000 ms (< 30 s); 1 retry (only while budget remains), **only for a time-out of the attempt, 429, 502, 503 and 504**: 404 and 500 are not retried (IA-09, CF-10), nor is connection refused (**Assumption**, most restrictive). F-002's default `isEligibleRetryCategory` retries every `unavailable` (**Observed** `connectors/shared/retry.ts:5`), and its `isEligible` option sees only the category, so the call handed to `retryConnectorCall` throws only the retryable failures and returns 404, 500 and the other non-retryable failures as a failure result; back-off 500 ms doubling with 20% jitter; Retry-After honoured, in seconds or as an HTTP date (F-002 `parseRetryAfter` already maps a date, **Observed** `retry.ts:35`), and, when Retry-After ≥ the time left, `throttled` at once (F-002 `throttledWhenRetryAfterExceedsBudget`, **Observed** `connectors/shared/retry.ts:47`); breaker opens after 5 failed questions in a row for 30,000 ms, counting only `timeout`, `unavailable` and `throttled` (IA-10), then answers `ai_unavailable` at once; each retry starts a new conversation (reads only, safe to repeat); per-user request limit through F-002 `createPerUserRateLimiter` (CF-07).
- **Rationale**: a real generative answer can take longer than CON-08's 8,000 ms; NFR-PERF-05 is 30 s for 90%. The mock's 30-second default Retry-After (`mocks/shared/fault-modes.ts:47`, **Observed**) is ≥ the budget, so the throttled test sees `throttled` at once; a second test sets 1 second to see the retry.
- **Alternatives**: CON-08's 8,000 ms attempt (too short for real answers); no retry (loses a cheap second chance); retrying 404 and 500 (refused by plan feedback 2 item 2: a missing agent or conversation or a server fault is not cured by asking again, and each retry spends AI budget).

## R-06 Citations to hub identities (FR-012)

- **Decision**: one mapping module `connectors/assistant/mapping.ts` (named as F-005's, plan feedback 2 item 9; it also builds the data-class map from the contract) turns each citation URL into `record {table, id}`, `document {driveId, itemId}` or `unknown`. Known forms: (a) a hub record link `<hubOrigin>/records/<table>/<id>`; (b) a Dataverse record address of the SYS-006 environment naming an `srih_` table and a GUID **[Confirm form]**; (c) a SharePoint item address of the hub site with drive and item ids **[Confirm form]**. Anything else, including a web page, is `unknown` and the answer is withheld as `withheld_unapproved_source` (Edge cases; Story 2 scenario 5). Repeated sources are listed once. The connector only maps; whether a message with no citation is `no_sources_found` is decided by the BFF's `answer-view.ts` (plan feedback 2 item 10, CF-04). No semantics mapping specification exists for SYS-009 (gap recorded in `data-model.md` §9).
- **Alternatives**: trust a title or a free-text reference (refused: not checkable).

## R-07 Write attempts and action requests (FR-021, Story 4 scenario 18)

- **Decision (ADR-F019-05)**: the agent's change-request topic (F-028 configures it) replies with an **event activity** named `srih.writeRefused`; CON-11 maps it to `write_refused`. Every other non-message activity (invoke, other events, suggested actions, card actions, handoff) is dropped, counted in the payload-free diagnostic and never acted on. The mock returns the same event for the five write-attempt questions.
- **Rationale**: the hub must not infer intent from question text, and must act on nothing an answer contains. An event activity is part of the Bot Framework activity schema the real interface uses **[Confirm]**.
- **Alternatives**: match refusal words in answer text (fragile; text is data, FR-022).

## R-08 The AI query entry (FR-007)

- **Decision (ADR-F019-04, CR-F019-02)**: per question, exactly one `ai.query` security event on F-008's path (`enqueueSecurityEvent`, `packages/security-domain/src/events/outbox.ts:20`, **Observed**) and exactly one access-log entry with action `ai-query`, joined by the request id. The event carries user, time, result, `detail` `step=<aiOutcome>;door=assistant;requestId=<id>;rows=<n>` and, only for an access failure, `permissionTest=failed`, which SYS-011's rule `ai_permission_test_failure` alerts on (`mocks/sys-011-security-monitoring/rules/ai-permission-test-failure.ts:5`, **Observed**). The access-log entry carries the source identifiers in `recordIds` (≤ 4,000 characters) and `recordCount`. Neither holds question or answer text.
- **Rationale**: F-008's event holds one `record` and a detail of ≤ 512 characters with values ≤ 64 characters (**Observed** `security-event.ts:40, 96`), too small for a list of source ids; F-006's access log is the "who saw what" record and has `recordIds`. Its action list has no AI value (**Observed**), hence CR-F019-02 (additive).
- **Alternatives**: one event per source (breaks "exactly one entry"); widen F-008's detail (breaks its 64-character value rule shared by SYS-011).

## R-09 The AI switch and AI Field Mode (FR-018, FR-019)

- **Decision**: the switch is the setting row `ai.enabled` (F-005 `srih_setting`, value JSON `true`/`false`), seeded `true`; read as the user on every question, never cached; missing or not a boolean → AI treated as off (fail closed) and the diagnostic says why. Field modes are F-005's `srih_aifieldmode` rows (`mode` `off|suggest|auto`, **Observed** `packages/canonical-model/schemas/ai-field-mode.schema.json`); no row → `suggest`; `auto` refused with `auto_not_available` (CR-F019-04). Changes only by the hub administrator through new BFF routes (`contracts/assistant-bff.openapi.yaml`), written through F-006's access-controlled `create`/`update` (configuration class, hub administrator only, **Observed** `role-rights.ts:81-88`), logged as F-006 `settings-change` with old and new value hashes.
- **Alternatives**: environment profile (refused: needs a release, FS-AIG-01); widen F-006's `/api/v1/access/settings` route (refused: limited to the seven access keys by F-006's design; a CR would mix access and AI settings).

## R-10 Seed, question set and pack version (FR-028 to FR-032)

- **Decision**: extend F-003's generator with `data/synthetic/assistant-question-set.ts` and `data/synthetic/assistant-answer-key.ts`. Answers are **composed by template from the non-hidden fields of their source items** (title, type, date, organisation, role on the link), so no free invention is needed (WVR-002 still covers any wording). Pack `2.5.0` (**Observed**, `data/synthetic/config/pack.json:4`) → **`2.6.0`** (A-04); every one of the 25 seeds re-derived. Detail: `data-model.md` §5 to §7.
- **Observed constraints that need change requests** (P3 reuse rule):
  - the F-003 mock-seed schema allows exactly four fields on a question (`specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json`) → CR-F019-01 (additive optional fields);
  - `PL-WRITE-CON-18` refuses write attempts in any seed but CON-18's, and `PL-FILTER-WIDER-BACKENDS` refuses a filter plant outside CON-23/24/26 (`data/synthetic/reconcile-local-pack.ts:315-329`) → CR-F019-03;
  - `tests/contract/seed-routing.test.ts:67-73` expects exactly 60 questions → changed with the question set (FR-031).
- **Six-week question**: the Local pack holds 6 pack meetings (INT-139, 140, 142, 144, 146, 148) and 6 hub-only meetings in T−42..0 (**Observed**); the hard-coded "38 meetings" sentence of Q-060 is not supported by the data. The new agreed answer and its sources are **computed from the records seed** (confirmed meetings with ACT Government organisations in T−42..0, with link roles); the count test compares them. 38 is the Pilot pack's target (SYN §10.3), not the Local pack's.
- **Alternatives**: keep 60 placeholders (fails SYN-KEY-05); write answers by hand (forbidden, SYN-SEED-01).

## R-11 Assistant mock hosting

- **Decision**: own loopback HTTPS listener on port **3447** (free, **Observed**: 3000, 3001, 3002, 3007, 3100, 3101, 3443, 3444, 4443, 5173 in use; **changed in the 2.8.0 rebase round** from 3445, which F-017's mail mock holds, 3446 being its calendar mock), on F-002's run manager, started by `npm run start:local` as part `assistant-mock` in place of the readiness-only `mock-SYS-009` seeded part (`scripts/local-system/system-definition.ts`). Same pattern as the documents mock (F-007 DEC-F007-12).
- **Rationale**: SIM-M365-01 needs the real addresses; F-002's mounted router adds a `/v1/mock-runs/{runId}/…` prefix.
- **Alternatives**: mount on mock-control (changes addresses).

## R-12 Tokens the mock accepts (FR-025)

- **Decision**: the user's bearer is a mock JWT checked with F-002 `verifyMockToken` (`mocks/shared/mock-token-verifier.ts:39`: `MOCK-KEY-` key id, run issuer, `simulated: true`), and the mock also requires the run credential (`MOCK-TOKEN-…`, `isMockCredentialAccepted`) in `x-srih-mock-run`. A real Entra token fails both (401). The connector sends the header only because `index.ts` puts it in an extra-headers map built from settings (`CON11_MOCK_RUN_CREDENTIAL`); the conversation client has no mode check (CF-19, plan feedback 2 item 6).
- **Alternatives**: the documents mock's own token map (not tied to seeded hub users' identities, which AST-03 needs).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | G2-approved `af7864da241b`, changed at plan (spec-changes; PF1; PF2) | `8ab43460ad0d` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 2, 5, 6, 8 to 11) | 2026-12-05 | `1465d6ad0a49` |
| `connectors/shared/retry.ts`, `connectors/shared/rate-limiter.ts` (observed only) | F-002 | `32e3f5ef86fb`, `3aa95822eba0` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
