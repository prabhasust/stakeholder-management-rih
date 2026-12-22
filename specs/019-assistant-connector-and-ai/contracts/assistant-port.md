# Contract: `AssistantPort` 1.4.0 (in-process; CON-11)

**Ready for review (G3).** The only way hub code reaches the assistant (FR-001, FR-002). Implemented by `connectors/assistant/assistant-connector.ts`; created only by `createAssistantConnector(options)` in `connectors/assistant/index.ts`, the only place the mode is read. Types are in `data-model.md` §2. Errors are F-002's `ConnectorResult` (`connectors/shared/result.ts`).

Version 1.4.0 (F-030, CR-F030-01): one new operation, `proposeBriefingLines(request, context)`, for the briefing pack. It sends **identifiers of records the user may open, never content** (F-030 ADR-F030-02, security lead), as the event `srih.briefingLinesRequest`, and reads back one `srih.briefingLines` event of 0 to 8 lines, each with 1 to 10 `{table, id}` citations. Same signed-in-only rule as `askQuestion`: a `service` identity is refused `forbidden` with no call. Failures use the case table of this contract unchanged (F-020's 1.3.0 delta, `proposeCaptureFields`, sits in `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md`). The operation's full text is `specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md`; its event values are `assistant-briefing-lines.schema.json` in this folder. `ASSISTANT_OPERATIONS` is now `["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]`.

Version 1.2.0 (F-028, CR-F028-02): `AssistantReply.kind` gains `declined` (no `answerText`, no `citations`). Precedence when one reply holds several signals (A-04): `srih.writeRefused` > `srih.declined` > `message` > `no_message`. `declined` is not a breaker failure.

Version 1.1.0 (plan feedback 2): the connector maps the vendor's reply shape only and no longer decides `no_sources_found` (item 10: `answer-view.ts` in the BFF decides it); 404 and 500 are not retried (item 2, IA-09); Retry-After in date form is accepted (item 11).

```ts
interface AssistantCallContext {
  identity: { kind: "signed-in"; reference: string }; // the asking user; "service" is refused as forbidden (FR-001)
  userToken: string;                                   // the user's delegated token; never logged
  requestContext: RequestContext;                      // F-002; requestIdentifier is sent as x-ms-client-request-id
}

interface AssistantPort {
  /** Ask one question as the user. One new conversation per call; nothing kept afterwards (FR-006). */
  askQuestion(question: AskQuestion, context: AssistantCallContext): Promise<ConnectorResult<AssistantReply>>;
  /** Reachability only: starts no conversation and sends no question (Story 6 scenario 7). */
  health(context: { requestContext: RequestContext }): Promise<ConnectorResult<{ status: "ok" | "unavailable"; mode: ConnectorMode }>>;
  /** ["askQuestion", "health", "capabilities"] and nothing else (FR-002). */
  capabilities(): ConnectorResult<readonly string[]>;
}
```

| Case | Result |
|---|---|
| No user, or `identity.kind` other than `signed-in` | failure `forbidden`; no call made |
| `questionText` empty or over 2,000 characters | failure `bad_data`, `fieldName: "questionText"`; no call made |
| Breaker open | failure `unavailable` at once; no call made |
| Reply with a message activity | success `message` with `answerText` (may be empty) and `citations` (0 to 167, CR-F016-10; each mapped by `mapping.ts`). The connector does not judge the message: the BFF's `answer-view.ts` turns a message with no text or no citation into `no_sources_found` (plan feedback 2 item 10) |
| Reply with no message activity and no `srih.writeRefused` or `srih.declined` event | success `no_message` (the BFF answers `no_sources_found`) |
| Reply with event `srih.writeRefused` | success `write_refused` |
| Reply with event `srih.declined` (and no `srih.writeRefused`) | success `declined`; any text in the stream is dropped (CR-F028-02). The connector maps the vendor shape only; it never reads the assistant's text to decide a decline |
| Retry-After (seconds, or an HTTP date mapped to the seconds left, F-002 `parseRetryAfter`) ≥ time left in the 28,000 ms budget | failure `throttled` with `retryAfterMilliseconds`, at once |
| No complete reply inside the budget | failure `timeout` |
| Malformed stream or a reply that fails the contract | failure `bad_data` |
| 502, 503 or 504, after the one retry | failure `unavailable` |
| 404 or 500 from the assistant | failure `unavailable` **at once, no retry** (IA-09, plan feedback 2 item 2): a missing agent or conversation, or a server fault, is not cured by asking again. The BFF answers `200 ai_unavailable` |
| Connection refused or reset | failure `unavailable`, no retry (**Assumption**, most restrictive, plan feedback 2 "anything else": only time-outs, 429, 502, 503 and 504 are retried) |
| 401 / 403 from the assistant | failure `unauthorised` / `forbidden` (no retry). The BFF maps both to `200 ai_unavailable` and the AI query entry records `ai_unavailable`; never a hub 401 or 403 (data-model §1; T-FLT-07) |

**Retry rule (IA-09, DEC-F019-06).** Retried once, while budget remains: a time-out of the attempt, 429, 502, 503 and 504. Nothing else is retried. 404 and 500 share the category `unavailable` with 502 to 504, and F-002's `retryConnectorCall` decides on the category alone (its `isEligible` option receives only the category, **Observed** `connectors/shared/retry.ts:80-82`). So `vendor-errors.ts` marks each vendor reply retryable or not, and the call the connector hands to `retryConnectorCall` **throws only the retryable failures**; it **returns** every other failure (404, 500, 400, 401, 403, connection refused, `bad_data`) as a failure result, so the retry loop never sees it. F-002 is used unchanged.

**Breaker rule (IA-10, plan feedback 2 item 5).** A question counts as a breaker failure only when it ends in `timeout`, `unavailable` or `throttled`. `bad_data`, `unauthorised`, `forbidden` and every success (`message`, `no_message`, `write_refused`, `declined`) do not count; a success sets the count back to zero.

Health in simulated mode calls the mock's `GET /_srih/health`; in sandbox mode it only checks that the host answers TLS and a 401 to an unauthenticated `startConversation` **[Confirm]** (no question is sent).
