# Contract: `AssistantPort` 1.0.0 (in-process; CON-11)

**Ready for review (G3).** The only way hub code reaches the assistant (FR-001, FR-002). Implemented by `connectors/assistant/assistant-connector.ts`; created only by `createAssistantConnector(options)` in `connectors/assistant/index.ts`, the only place the mode is read. Types are in `data-model.md` §2. Errors are F-002's `ConnectorResult` (`connectors/shared/result.ts`).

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
| Reply with a message and ≥ 1 mapped citation | success `answer` |
| Reply with no message text, or a message with no citation | success `no_sources_found` |
| Reply with event `srih.writeRefused` | success `write_refused` |
| Retry-After ≥ time left in the 28,000 ms budget | failure `throttled` with `retryAfterMilliseconds`, at once |
| No complete reply inside the budget | failure `timeout` |
| Malformed stream or a reply that fails the contract | failure `bad_data` |
| 503, connection refused, after the retry | failure `unavailable` |
| 401 / 403 from the assistant | failure `unauthorised` / `forbidden` (no retry). The BFF maps both to `200 ai_unavailable` and the AI query entry records `ai_unavailable`; never a hub 401 or 403 (data-model §1; T-FLT-07) |

Health in simulated mode calls the mock's `GET /_srih/health`; in sandbox mode it only checks that the host answers TLS and a 401 to an unauthenticated `startConversation` **[Confirm]** (no question is sent).
