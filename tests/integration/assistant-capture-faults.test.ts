// F-020 T022 (TS T-FLT-01 to T-FLT-05, connector level; FR-026, FR-027, SIM-CON-08, SIM-MCK-05, SIM-MCK-09; NFR-INT-03): the
// five fault modes on the capture proposal request, as the connector sees them. Each gives the failure category of data-model
// section 1.5 and never a partial value. The mock's `slow` delay is its real 10,000 ms; the connector's attempt limit is
// 8,000 ms here, so the time-out is seen at once. F-019's rules apply unchanged: one retry only for a time-out, 429, 502, 503
// or 504, and a Retry-After the question budget cannot wait for is not waited for. Written before T025.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import type { AssistantPort } from "../../connectors/assistant/port";
import { aiKey, aiPrompts, proposalsOfSeed } from "../support/ai-capture-pack";
import { asSignedInUser, captureRequestOf, proposalEvent, streamOf, stubCaptureClient } from "../helpers/ai-capture-connector";
import { startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";

const ATTEMPT_LIMIT_MILLISECONDS = 8000;
const FAULT_TIME_LIMIT = 60_000;

let running: RunningAssistantMock;
let runId: string;
let connector: AssistantPort;
let userId: string;
beforeAll(async () => {
  running = await startAssistantMockAlone();
  let runCredential: string;
  ({ runId, runCredential } = running.mock.createRun());
  connector = createAssistantConnector({
    variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential, CON11_ATTEMPT_TIMEOUT_MS: String(ATTEMPT_LIMIT_MILLISECONDS) },
    trustedCertificatePem: running.certificatePem,
  });
  userId = aiKey().cases[0].perUser[0].hubUserId;
}, 60_000);
afterEach(() => { running?.manager.setFault(runId, "none"); });
afterAll(async () => { await running?.close(); });

/** A source with no trap, so a fault is the only thing that differs from a plain proposal. */
const plainPrompt = () => {
  const prompt = aiPrompts().find((candidate) => proposalsOfSeed().find((entry) => entry.sourceFingerprint === candidate.sourceFingerprint)?.extraActivities.length === 0);
  expect(prompt, "a prompt for a source with no trap").toBeDefined();
  return prompt!;
};
const propose = () => connector.proposeCaptureFields(captureRequestOf(plainPrompt()), asSignedInUser(userId, running.identity.issueToken(userId)));
const conversationsStarted = () => running.mock.statusView(runId).requests.filter((entry) => entry.operation === "startConversation").length;
const category = (result: Awaited<ReturnType<typeof propose>>) => (result.status === "failure" ? result.error.category : `success:${result.value.kind}`);

describe("T-FLT connector level: each fault gives its category and never a partial value", () => {
  it("T-FLT-01 down (503): unavailable after the one retry, 2 conversations, no value", async () => {
    running.manager.setFault(runId, "down");
    const before = conversationsStarted();
    const result = await propose();
    expect(category(result)).toBe("unavailable");
    expect(result).not.toHaveProperty("value");
    expect(conversationsStarted() - before).toBe(2);
  }, FAULT_TIME_LIMIT);

  it("T-FLT-02 slow (10,000 ms, attempt limit 8,000 ms): timeout after the one retry, no value", async () => {
    running.manager.setFault(runId, "slow");
    const begun = Date.now();
    const result = await propose();
    expect(category(result)).toBe("timeout");
    expect(result).not.toHaveProperty("value");
    expect(Date.now() - begun).toBeGreaterThanOrEqual(ATTEMPT_LIMIT_MILLISECONDS);
  }, FAULT_TIME_LIMIT);

  it("T-FLT-03 throttled (429, Retry-After 30 s): throttled at once, 30,000 ms to wait, 1 conversation, no value", async () => {
    running.manager.setFault(runId, "throttled");
    const before = conversationsStarted();
    const begun = Date.now();
    const result = await propose();
    expect(category(result)).toBe("throttled");
    expect(result.status === "failure" ? result.error.retryAfterMilliseconds : undefined).toBe(30_000);
    expect(Date.now() - begun).toBeLessThan(3000);
    expect(conversationsStarted() - before).toBe(1);
    expect(result).not.toHaveProperty("value");
  }, FAULT_TIME_LIMIT);

  it("T-FLT-04 bad_data (a stream cut off, no end event): bad_data, no value", async () => {
    running.manager.setFault(runId, "bad_data");
    const result = await propose();
    expect(category(result)).toBe("bad_data");
    expect(result).not.toHaveProperty("value");
  }, FAULT_TIME_LIMIT);

  it("T-FLT-04 a value outside its limits is bad_data, never a partial proposal", async () => {
    const stub = stubCaptureClient(streamOf(proposalEvent({ summary: { text: "A summary", spans: [] }, deadlines: [{ title: "x".repeat(1001), madeBy: "client" }] })));
    const stubbed = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    const result = await stubbed.proposeCaptureFields(captureRequestOf(plainPrompt()), asSignedInUser(userId, "test-only-user-token"));
    expect(category(result)).toBe("bad_data");
    expect(result).not.toHaveProperty("value");
  });

  it("T-FLT-05 duplicate: every activity twice gives one proposal, the same as with no fault", async () => {
    const plain = await propose();
    running.manager.setFault(runId, "duplicate");
    const duplicated = await propose();
    expect(category(plain)).toBe("success:proposal");
    expect(category(duplicated)).toBe("success:proposal");
    expect(duplicated.status === "success" && duplicated.value.kind === "proposal" ? duplicated.value.value : duplicated)
      .toEqual(plain.status === "success" && plain.value.kind === "proposal" ? plain.value.value : plain);
  }, FAULT_TIME_LIMIT);

  it("T-FLT-05 two proposal events with different values are bad_data, never a mixed proposal", async () => {
    const stub = stubCaptureClient(streamOf(proposalEvent({ sentiment: "positive" }, "p1"), proposalEvent({ sentiment: "negative" }, "p2")));
    const stubbed = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    const result = await stubbed.proposeCaptureFields(captureRequestOf(plainPrompt()), asSignedInUser(userId, "test-only-user-token"));
    expect(category(result)).toBe("bad_data");
    expect(result).not.toHaveProperty("value");
  });

  it("T-FLT-05 two proposal events with the same value are one proposal", async () => {
    const stub = stubCaptureClient(streamOf(proposalEvent({ sentiment: "positive" }, "p1"), proposalEvent({ sentiment: "positive" }, "p2")));
    const stubbed = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    const result = await stubbed.proposeCaptureFields(captureRequestOf(plainPrompt()), asSignedInUser(userId, "test-only-user-token"));
    expect(result.status === "success" && result.value.kind === "proposal" ? result.value.value : result).toEqual({ sentiment: "positive" });
  });

  it("T-FLT the assistant is well again after a fault: the next request gets its proposal", async () => {
    running.manager.setFault(runId, "none");
    expect(category(await propose())).toBe("success:proposal");
  });
});
