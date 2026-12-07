// T031 (US6; FR-009, FR-013; connector specification §6 and §7; DEC-F019-06, DEC-F019-15): CON-11's retry, breaker
// and request limit, with a stub conversation client so each test chooses exactly what the assistant answers.
//   T-FLT-08 only `timeout`, `unavailable` and `throttled` count towards the breaker (5 failures open it)
//   T-FLT-09 only time-outs, 429, 502, 503 and 504 are retried, once, in a new conversation
//   T-FLT-10 Retry-After as seconds or an HTTP date; a wait past the 28,000 ms budget is `throttled` at once
//   T-FLT-11 the per-user request limit: half of CON11_REQUEST_LIMIT per user, refused with 0 calls
// The started-system part of T-FLT-09 (a 404 through the backend gives 200 `ai_unavailable`) is in
// tests/integration/assistant-faults.test.ts, which already starts the system.
import { describe, expect, it } from "vitest";
import type { ConversationClient, ConversationResponse } from "../../connectors/assistant/conversation-client";
import { createAssistantConnector } from "../../connectors/assistant/index";
import type { AssistantCallContext } from "../../connectors/assistant/port";
import { createRequestContext } from "../../connectors/shared/request-context";

const HUB_RECORD = "https://127.0.0.1:4443/records/interaction/5eed0003-0000-4000-8000-000000000101";
const SIMULATED = { CON11_MODE: "simulated", CON11_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-TEST-RUN" };

/** One attempt's outcome: the stub answers, or the ask call comes back with this response. */
type Step = "answer" | ConversationResponse;

const answerStream = `event: activity\ndata: ${JSON.stringify({
  id: "a1", type: "message", text: "SIMULATED DATA answer", textFormat: "plain",
  entities: [{ "@type": "Claim", position: 1, appearance: { name: "Synthetic source", url: HUB_RECORD } }],
})}\n\nevent: end\ndata: {}\n\n`;

const status = (code: number, headers: Record<string, string> = {}): ConversationResponse => ({
  kind: "reply", status: code, headers, body: JSON.stringify({ error: { code: "Synthetic", message: "SIMULATED DATA" } }),
});

/**
 * A stub assistant that plays the steps in order, one per conversation: each start succeeds and the ask call gives
 * the step. It records when each conversation started, so a test can measure the wait between two attempts.
 */
function scriptedClient(steps: Step[]) {
  const started: number[] = [];
  let next = 0;
  const client: ConversationClient = {
    async startConversation() {
      started.push(Date.now());
      return { kind: "reply", status: 200, headers: { "x-ms-conversationid": `conversation-${started.length}` }, body: "event: end\ndata: {}\n\n" };
    },
    async askInConversation() {
      const step = steps[Math.min(next, steps.length - 1)];
      next += 1;
      return step === "answer" ? { kind: "reply", status: 200, headers: {}, body: answerStream } : step;
    },
  };
  return { client, started };
}

function connectorWith(steps: Step[], variables: Record<string, string> = {}) {
  const stub = scriptedClient(steps);
  const connector = createAssistantConnector({ variables: { ...SIMULATED, ...variables }, conversationClient: stub.client });
  return { connector, started: stub.started };
}

const asUser = (reference = "0e5a1000-0000-5000-8000-ac15e6d010c5"): AssistantCallContext => ({
  identity: { kind: "signed-in", reference }, userToken: "test-only-user-token", requestContext: createRequestContext(),
});
const question = { questionText: "What does the hub hold on the joint working group?", requestIdentifier: "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" };

const categoryOf = (result: Awaited<ReturnType<ReturnType<typeof createAssistantConnector>["askQuestion"]>>): string =>
  result.status === "success" ? "success" : result.error.category;

/**
 * A stub whose steps can be changed between questions: one connector (so one breaker) across many questions.
 * `failNext(step, times)` makes the next `times` conversations give `step`; otherwise the stub answers.
 */
function switchableClient() {
  let queued: Step[] = [];
  let conversations = 0;
  const client: ConversationClient = {
    async startConversation() {
      conversations += 1;
      return { kind: "reply", status: 200, headers: { "x-ms-conversationid": `conversation-${conversations}` }, body: "event: end\ndata: {}\n\n" };
    },
    async askInConversation() {
      const step = queued.shift() ?? "answer";
      return step === "answer" ? { kind: "reply", status: 200, headers: {}, body: answerStream } : step;
    },
  };
  return {
    client,
    conversations: () => conversations,
    queue: (steps: Step[]) => { queued = [...steps]; },
  };
}

describe("T-FLT-08 the breaker counts only timeout, unavailable and throttled (FR-009)", () => {
  it("5 bad_data then 5 unauthorised or forbidden leave it closed: the 11th question is sent", async () => {
    const stub = switchableClient();
    const connector = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client });
    const failures: Step[] = [status(400), status(400), status(400), status(400), status(400), status(401), status(403), status(401), status(403), status(401)];
    for (const failure of failures) {
      stub.queue([failure]);
      expect(categoryOf(await connector.askQuestion(question, asUser()))).not.toBe("success");
    }
    const before = stub.conversations();
    stub.queue([]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(stub.conversations()).toBe(before + 1);
  });

  it("4 unavailable, 1 success, then 4 timeout leave it closed: a success starts the count again", async () => {
    const stub = switchableClient();
    const connector = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client });
    for (let index = 0; index < 4; index += 1) {
      stub.queue([{ kind: "connection_failed" }]);
      expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("unavailable");
    }
    stub.queue([]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    for (let index = 0; index < 4; index += 1) {
      stub.queue([{ kind: "timeout" }, { kind: "timeout" }]);
      expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("timeout");
    }
    const before = stub.conversations();
    stub.queue([]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(stub.conversations()).toBe(before + 1);
  });

  it("5 mixed timeout, unavailable and throttled open it: the next question is unavailable with 0 calls", async () => {
    const stub = switchableClient();
    const connector = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client });
    const mixed: Step[][] = [
      [{ kind: "timeout" }, { kind: "timeout" }], [status(503), status(503)], [status(429), status(429)],
      [{ kind: "connection_failed" }], [status(504), status(504)],
    ];
    for (const steps of mixed) {
      stub.queue(steps);
      expect(["timeout", "unavailable", "throttled"]).toContain(categoryOf(await connector.askQuestion(question, asUser())));
    }
    const before = stub.conversations();
    stub.queue([]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("unavailable");
    expect(stub.conversations()).toBe(before);
  });
});

describe("T-FLT-09 what is retried (FR-009, DEC-F019-15)", () => {
  it.each([
    ["404", status(404), "unavailable"], ["500", status(500), "unavailable"], ["400", status(400), "bad_data"],
    ["a refused connection", { kind: "connection_failed" } as ConversationResponse, "unavailable"],
  ])("%s → exactly 1 call and no back-off wait", async (_name, response, category) => {
    const { connector, started } = connectorWith([response]);
    const begun = Date.now();
    const result = await connector.askQuestion(question, asUser());
    expect(categoryOf(result)).toBe(category);
    expect(started).toHaveLength(1);
    expect(Date.now() - begun).toBeLessThan(400);
  });

  it.each([
    ["502", status(502), "unavailable"], ["503", status(503), "unavailable"], ["504", status(504), "unavailable"],
    ["an attempt time-out", { kind: "timeout" } as ConversationResponse, "timeout"],
  ])("%s → exactly 2 calls, the second in a new conversation after the back-off", async (_name, response, category) => {
    const { connector, started } = connectorWith([response, response]);
    const result = await connector.askQuestion(question, asUser());
    expect(categoryOf(result)).toBe(category);
    expect(started).toHaveLength(2);
    // 500 ms back-off with ±20% jitter.
    expect(started[1] - started[0]).toBeGreaterThanOrEqual(380);
    expect(result.retryCount).toBe(1);
  });

  it("a 502 then an answer → answered after one retry", async () => {
    const { connector, started } = connectorWith([status(502), "answer"]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(started).toHaveLength(2);
  });

  it("429 with Retry-After 1 → 2 calls, at least 1 s apart", async () => {
    const { connector, started } = connectorWith([status(429, { "retry-after": "1" }), "answer"]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(started).toHaveLength(2);
    expect(started[1] - started[0]).toBeGreaterThanOrEqual(990);
  });
});

describe("T-FLT-10 Retry-After as seconds or an HTTP date (FR-009)", () => {
  /** An HTTP date at least `seconds` ahead: rounded up to the next whole second, as the header carries no less. */
  const httpDateAhead = (seconds: number): string => new Date((Math.ceil(Date.now() / 1000) + seconds) * 1000).toUTCString();

  it("a date 2 s ahead → waits at least 2 s, then retries", async () => {
    const { connector, started } = connectorWith([status(429, { "retry-after": httpDateAhead(2) }), "answer"]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(started).toHaveLength(2);
    expect(started[1] - started[0]).toBeGreaterThanOrEqual(1990);
  });

  it("a date past the 28,000 ms budget → throttled at once, retryAfterMilliseconds about the gap", async () => {
    const { connector, started } = connectorWith([status(429, { "retry-after": httpDateAhead(60) })]);
    const begun = Date.now();
    const result = await connector.askQuestion(question, asUser());
    expect(result.status === "failure" ? result.error.category : "success").toBe("throttled");
    expect(started).toHaveLength(1);
    expect(Date.now() - begun).toBeLessThan(400);
    const gap = result.status === "failure" ? result.error.retryAfterMilliseconds ?? 0 : 0;
    expect(gap).toBeGreaterThan(58_000);
    expect(gap).toBeLessThanOrEqual(61_000);
  });

  it("30 seconds → throttled at once with 30,000 ms (the wait is longer than the budget)", async () => {
    const { connector, started } = connectorWith([status(429, { "retry-after": "30" })]);
    const result = await connector.askQuestion(question, asUser());
    expect(result).toMatchObject({ status: "failure", error: { category: "throttled", retryAfterMilliseconds: 30_000 } });
    expect(started).toHaveLength(1);
  });

  it("a value that is neither → the normal back-off", async () => {
    const { connector, started } = connectorWith([status(429, { "retry-after": "soon" }), "answer"]);
    expect(categoryOf(await connector.askQuestion(question, asUser()))).toBe("success");
    expect(started).toHaveLength(2);
    expect(started[1] - started[0]).toBeGreaterThanOrEqual(380);
    expect(started[1] - started[0]).toBeLessThan(990);
  });
});

describe("T-FLT-11 the per-user request limit (FR-013)", () => {
  it("CON11_REQUEST_LIMIT=4 per second: one user's 3rd question in the window is throttled with 0 calls; another user's is sent", async () => {
    const { connector, started } = connectorWith(["answer"], { CON11_REQUEST_LIMIT: "4" });
    expect(categoryOf(await connector.askQuestion(question, asUser("user-a")))).toBe("success");
    expect(categoryOf(await connector.askQuestion(question, asUser("user-a")))).toBe("success");
    const third = await connector.askQuestion(question, asUser("user-a"));
    expect(third).toMatchObject({ status: "failure", error: { category: "throttled" } });
    expect(third.status === "failure" ? third.error.retryAfterMilliseconds : undefined).toBeGreaterThan(0);
    expect(started).toHaveLength(2);
    expect(categoryOf(await connector.askQuestion(question, asUser("user-b")))).toBe("success");
    expect(started).toHaveLength(3);
  });
});
