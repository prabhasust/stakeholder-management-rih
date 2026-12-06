// T030 (US6; FR-008, FR-009, FR-010, FR-013, FR-024; Story 6 scenarios 1 to 7, Story 3 scenario 7; SIM-CON-05,
// SIM-MCK-05, SIM-M365-02, NFR-INT-03, IT-40): the assistant's failures through the started system. What the caller
// sees for each fault comes from DEC-F019-06: a time-out, a throttle and bad data are problems; an assistant that is
// down or refuses the user's token is `200 ai_unavailable`, never the hub's own 401 or 403.
//   T-FLT-01 slow, attempt limit 8,000 ms → 504 timeout after the retry       T-FLT-02 throttled: 30 s at once, 1 s waited
//   T-FLT-03 bad_data → 502                    T-FLT-04 duplicate → one answer     T-FLT-05 down → the breaker opens and closes
//   T-FLT-06 down → health() unavailable       T-FLT-07 the assistant refuses the token → ai_unavailable
//   T-CTL-07 down → the record doors still answer   T-MCK-06 the scenario engine's fault.set reaches SYS-009
//   T-FLT-09 (started-system part) a 404 from the assistant → 200 ai_unavailable, not retried
// The breaker's 30,000 ms open period is passed through the clock the connector is given (TF1 item 8): no test waits
// for it. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { API_VERSION } from "../../connectors/assistant/conversation-client";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { createRequestContext } from "../../connectors/shared/request-context";
import type { AssistantTokenOptions } from "../../mocks/assistant/tokens";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import { aiQueryEntries, aiQueryEvents, askHub, captureOutput, mockCalls, recordDoorStatuses } from "../helpers/assistant-ask";
import { assistantSeedQuestions, expectedFor, U2 } from "../helpers/assistant-key";
import { sendRequest } from "../helpers/identity-mock-harness";
import { play } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
/** The longest one question may take, with its retry: the 28,000 ms budget and some room. */
const QUESTION_TIME_LIMIT = 40_000;
const BREAKER_OPEN_MILLISECONDS = 30_000;

/** A seed question the assistant answers for U2 with sources U2 may open. */
const answeredForU2 = () => assistantSeedQuestions().find((question) => question.questionKind === "known"
  && expectedFor(question.questionId, "T-PERM-01", U2).outcome === "answered") as AssistantQuestion;

/** Waits until `check` is true, up to `limitMilliseconds`; a slow mock logs a call only after its delay. */
async function waitFor(check: () => boolean, limitMilliseconds: number): Promise<void> {
  const until = Date.now() + limitMilliseconds;
  while (!check() && Date.now() < until) await new Promise((resolve) => setTimeout(resolve, 100));
}

/** The connector's diagnostic lines for one request, as the backend wrote them. */
function diagnosticsOf(lines: string[], requestId: string): Array<Record<string, unknown>> {
  return lines.join("").split("\n").filter((line) => line.includes("\"source\":\"assistant-connector\"")).map((line) => JSON.parse(line) as Record<string, unknown>)
    .filter((line) => line.requestIdentifier === requestId);
}

describe("T030 the assistant's failures through the started system (US6)", () => {
  let system: StartedSystem;
  let asU2: string;
  // What the test seams read: the breaker's clock moves on by `clockOffset`; the mock's Retry-After; the token.
  let clockOffset = 0;
  let retryAfterSeconds = 30;
  let onThrottledReply: () => void = () => undefined;
  let tokenOptions: AssistantTokenOptions | undefined;
  /** True: the backend gets no assistant token for the user, as a failed on-behalf-of exchange gives (T044). */
  let withoutAssistantToken = false;

  beforeAll(async () => {
    system = await startSystem({
      write: () => undefined,
      assistantHarness: {
        connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: "8000" },
        clock: () => Date.now() + clockOffset,
        retryAfterSeconds: () => { onThrottledReply(); return retryAfterSeconds; },
        tokenOptions: () => tokenOptions,
        withoutAssistantToken: () => withoutAssistantToken,
      },
    });
    asU2 = await system.tokenFor(U2);
  }, START_TIME_LIMIT);

  /** Every test starts with the assistant well and the breaker closed: past any open period, then one success. */
  beforeEach(async () => {
    system.assistant.setFault("none");
    retryAfterSeconds = 30;
    onThrottledReply = () => undefined;
    tokenOptions = undefined;
    withoutAssistantToken = false;
    clockOffset += BREAKER_OPEN_MILLISECONDS + 1000;
    const healthy = await askHub(system, { token: asU2, body: { question: answeredForU2().question } });
    expect(healthy.json().outcome).toBe("answered");
  }, QUESTION_TIME_LIMIT);
  afterEach(() => { system?.assistant.setFault("none"); });
  afterAll(async () => { await system?.stop(); });

  const ask = (requestId = randomUUID()) => askHub(system, { token: asU2, body: { question: answeredForU2().question }, requestId });
  const conversationsSince = (before: number) => mockCalls(system).slice(before).filter((call) => call.operation === "startConversation");

  it("T-FLT-01 us6_s1 slow with an 8,000 ms attempt limit → 504 timeout after the retry, no partial answer, 2 conversations", async () => {
    system.assistant.setFault("slow");
    const before = mockCalls(system).length;
    const reply = await ask();
    expect(reply.status).toBe(504);
    expect(reply.json().type).toBe("urn:srih:problem:timeout");
    expect(reply.json()).not.toHaveProperty("answerText");
    expect(reply.json()).not.toHaveProperty("sources");
    // The mock logs a slow call when its 10,000 ms delay ends, after the connector has stopped waiting.
    await waitFor(() => conversationsSince(before).length >= 2, 12_000);
    expect(conversationsSince(before)).toHaveLength(2);
  }, QUESTION_TIME_LIMIT);

  it("T-FLT-02 us6_s2 throttled: Retry-After 30 s → 429 at once; 1 s → waits at least 1 s, then answers", async () => {
    system.assistant.setFault("throttled");
    let begun = Date.now();
    const atOnce = await ask();
    expect(atOnce.status).toBe(429);
    expect(atOnce.json().type).toBe("urn:srih:problem:throttled");
    expect(atOnce.headers["retry-after"]).toBe("30");
    expect(Date.now() - begun).toBeLessThan(3000);

    // The mock sends Retry-After 1 once, and is well again for the retry.
    retryAfterSeconds = 1;
    onThrottledReply = () => { system.assistant.setFault("none"); };
    begun = Date.now();
    const waited = await ask();
    expect(waited.status).toBe(200);
    expect(waited.json().outcome).toBe("answered");
    expect(Date.now() - begun).toBeGreaterThanOrEqual(1000);
  }, QUESTION_TIME_LIMIT);

  it("T-FLT-03 us6_s3 bad_data → 502 bad_data, and the entry says bad_data", async () => {
    system.assistant.setFault("bad_data");
    const requestId = randomUUID();
    const reply = await ask(requestId);
    expect(reply.status).toBe(502);
    expect(reply.json().type).toBe("urn:srih:problem:bad_data");
    const [entry] = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(entry.srih_detail).toBe("aiOutcome=bad_data");
  }, QUESTION_TIME_LIMIT);

  it("T-FLT-04 us6_s4 duplicate → one answer, the same as with no fault", async () => {
    const plain = (await ask()).json();
    system.assistant.setFault("duplicate");
    const duplicated = (await ask()).json();
    expect(duplicated.outcome).toBe("answered");
    expect(duplicated.answerText).toBe(plain.answerText);
    expect(duplicated.sources).toEqual(plain.sources);
  }, QUESTION_TIME_LIMIT);

  it("T-FLT-05 us6_s5 down: ai_unavailable after the retry; 5 open the breaker; then 0 calls; past the open period it answers", async () => {
    system.assistant.setFault("down");
    for (let question = 1; question <= 5; question += 1) {
      const before = mockCalls(system).length;
      const reply = await ask();
      expect(reply.status).toBe(200);
      expect(reply.json().outcome).toBe("ai_unavailable");
      expect(conversationsSince(before)).toHaveLength(2);
    }
    // Open: answered at once, nothing sent.
    let before = mockCalls(system).length;
    const begun = Date.now();
    const refused = await ask();
    expect(refused.json().outcome).toBe("ai_unavailable");
    expect(Date.now() - begun).toBeLessThan(1000);
    expect(mockCalls(system).length).toBe(before);

    // The mock is back, but the breaker stays open until its period has passed.
    system.assistant.setFault("none");
    expect((await ask()).json().outcome).toBe("ai_unavailable");
    expect(mockCalls(system).length).toBe(before);
    clockOffset += BREAKER_OPEN_MILLISECONDS;
    before = mockCalls(system).length;
    expect((await ask()).json().outcome).toBe("answered");
    expect(conversationsSince(before)).toHaveLength(1);
  }, QUESTION_TIME_LIMIT * 3);

  it("T-FLT-06 us6_s7 down → health() is unavailable and no question is sent", async () => {
    const connector = createAssistantConnector({
      variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: system.assistant.url, CON11_MOCK_RUN_CREDENTIAL: system.assistant.runCredential },
      trustedCertificatePem: system.assistant.certificatePem,
    });
    const healthOf = async () => {
      const result = await connector.health({ requestContext: createRequestContext() });
      return result.status === "success" ? result.value.status : "failure";
    };
    expect(await healthOf()).toBe("ok");
    system.assistant.setFault("down");
    const before = mockCalls(system).length;
    expect(await healthOf()).toBe("unavailable");
    expect(mockCalls(system).length).toBe(before);
  });

  it.each([
    ["expired (401)", { lifetimeSeconds: -60 }, "unauthorised"],
    ["without the invoke permission (403)", { withoutInvokePermission: true }, "forbidden"],
  ])("T-FLT-07 us6_s6 a token %s → 200 ai_unavailable, 1 call, no token in the diagnostic, record doors 200", async (_name, options, category) => {
    tokenOptions = options;
    const requestId = randomUUID();
    const before = mockCalls(system).length;
    const output = captureOutput();
    let reply;
    try {
      reply = await ask(requestId);
    } finally {
      output.stop();
    }
    expect(reply.status).toBe(200);
    expect(reply.json().outcome).toBe("ai_unavailable");
    expect(mockCalls(system).length - before).toBe(1);
    const [entry] = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(entry.srih_detail).toBe("aiOutcome=ai_unavailable");
    const diagnostics = diagnosticsOf(output.lines, requestId);
    expect(diagnostics.map((line) => line.outcome)).toEqual([category]);
    // A JWT starts "eyJ"; neither the hub's token nor the assistant's is written.
    expect(JSON.stringify(diagnostics)).not.toContain("eyJ");
    expect(await recordDoorStatuses(system, asU2)).toEqual([200, 200, 200]);
  }, QUESTION_TIME_LIMIT);

  // T044 (FR-010, FR-007; data-model §1, the `ai_unavailable` row; architecture S7): no assistant token for the user,
  // which is what a failed on-behalf-of exchange gives. Nothing is sent and the hub answers ai_unavailable.
  it("T-FLT-07 us6_s6 no assistant token for the user → 200 ai_unavailable, 0 calls, one text-free entry and event, record doors 200", async () => {
    withoutAssistantToken = true;
    const question = answeredForU2().question;
    const requestId = randomUUID();
    const before = mockCalls(system).length;
    const reply = await ask(requestId);
    expect(reply.status).toBe(200);
    expect(reply.json()).toEqual({ outcome: "ai_unavailable", requestId });
    expect(mockCalls(system).length - before).toBe(0);

    const entries = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(entries.map((row) => row.srih_detail)).toEqual(["aiOutcome=ai_unavailable"]);
    const events = (await aiQueryEvents(system)).filter((event) => event.record.id === requestId);
    expect(events.map((event) => event.detail)).toEqual([`step=ai_unavailable;door=assistant;requestId=${requestId};rows=0`]);
    const written = JSON.stringify([entries, events]);
    expect(written).not.toContain(question);
    expect(await recordDoorStatuses(system, asU2)).toEqual([200, 200, 200]);
  }, QUESTION_TIME_LIMIT);

  it("T-CTL-07 us3_s7 the assistant down → ai_unavailable, and the three record doors still answer", async () => {
    system.assistant.setFault("down");
    expect((await ask()).json().outcome).toBe("ai_unavailable");
    expect(await recordDoorStatuses(system, asU2)).toEqual([200, 200, 200]);
  }, QUESTION_TIME_LIMIT);

  it("T-MCK-06 the scenario engine's fault.set on SYS-009 applies to the next calls and shows in the log", async () => {
    const { run } = await play(system.simulation.environment, "sys-009-fault", { scenarioRoot: "tests/fixtures/f019", targetProfile: "local", timingMode: "step" });
    /** Starts a conversation on the engine's own SYS-009 run, as U2. */
    const startOnEngineRun = async (credential: string) => sendRequest(Buffer.from(system.assistant.certificatePem),
      `${system.assistant.url}/copilotstudio/dataverse-backed/authenticated/bots/srih_hubAssistant/conversations?api-version=${API_VERSION}`, {
        method: "POST",
        headers: { authorization: `Bearer ${system.assistant.tokenFor(U2)}`, "x-srih-mock-run": credential, "content-type": "application/json" },
        body: "{}",
      });

    await run.trigger();
    const engineRun = run.mockRuns().get("SYS-009");
    expect(engineRun).toBeDefined();
    const { runId, credential } = engineRun as { runId: string; credential: string };
    expect((await startOnEngineRun(credential)).status).toBe(503);
    const down = system.assistant.mock.statusView(runId);
    expect(down.faultMode).toBe("down");
    expect(down.requests.at(-1)).toMatchObject({ operation: "startConversation", outcome: "503", faultMode: "down" });

    await run.trigger();
    expect((await startOnEngineRun(credential)).status).toBe(200);
    expect(system.assistant.mock.statusView(runId).requests.at(-1)).toMatchObject({ outcome: "started", faultMode: "none" });
  }, QUESTION_TIME_LIMIT);
});

describe("T-FLT-09 started-system part: what the assistant cannot serve is not retried (DEC-F019-15)", () => {
  let system: StartedSystem;
  beforeAll(async () => {
    // An agent the mock does not publish: every conversation address is a 404.
    system = await startSystem({ write: () => undefined, assistantHarness: { connectorVariables: { CON11_AGENT_SCHEMA_NAME: "srih_otherAgent" } } });
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("a 404 → 200 ai_unavailable at once, with no back-off wait, and the entry says ai_unavailable", async () => {
    const requestId = randomUUID();
    const token = await system.tokenFor(U2);
    const begun = Date.now();
    const reply = await askHub(system, { token, body: { question: answeredForU2().question }, requestId });
    expect(reply.status).toBe(200);
    expect(reply.json().outcome).toBe("ai_unavailable");
    expect(Date.now() - begun).toBeLessThan(2000);
    const [entry] = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(entry.srih_detail).toBe("aiOutcome=ai_unavailable");
  }, QUESTION_TIME_LIMIT);
});
