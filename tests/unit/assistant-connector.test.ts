// Assistant connector tests with a stub conversation client (F-019 T018; FR-001 to FR-003, FR-009, FR-012, FR-021,
// FR-022; connector specification §3, §7; contracts/assistant-port.md). The stub stands in for the assistant, so each
// test can hand the connector exactly the reply it is about and count the calls. One test uses a real HTTPS server on
// loopback to see the headers the conversation client sends (T-HDR-01 client part).
// Story 1 scenario 4 (FS-ASK-04: a service identity is refused, no call) and scenario 5 (FS-ASK-06: no write operation).
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createConversationClient, type ConversationAttempt, type ConversationClient, type ConversationResponse } from "../../connectors/assistant/conversation-client";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { VENDOR_CONTRACT_PATH } from "../../connectors/assistant/mapping";
import type { AssistantCallContext } from "../../connectors/assistant/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

const HUB = "https://127.0.0.1:4443";
const RECORD_ID = "5eed0003-0000-4000-8000-000000000101";
const SIMULATED = { CON11_MODE: "simulated", CON11_MOCK_RUN_CREDENTIAL: "MOCK-TOKEN-TEST-RUN" };

type Activity = Record<string, unknown>;

/** A server-sent event stream as the contract describes it: one `activity` event each, then `end`. */
function stream(...activities: Activity[]): string {
  return `${activities.map((activity) => `event: activity\ndata: ${JSON.stringify(activity)}\n\n`).join("")}event: end\ndata: {}\n\n`;
}
const message = (id: string, text: string, urls: string[] = []): Activity => ({
  id, type: "message", text, textFormat: "plain",
  entities: urls.map((url, index) => ({ "@type": "Claim", position: index + 1, appearance: { name: "Synthetic source", url } })),
});
const reply = (body: string, status = 200, headers: Record<string, string> = {}): ConversationResponse => ({ kind: "reply", status, headers, body });

/** A stub assistant: the conversation starts, then the ask call answers with `answer`. */
function stubClient(answer: ConversationResponse | (() => ConversationResponse)) {
  const calls: Array<{ operation: string; attempt: ConversationAttempt; questionText?: string }> = [];
  const client: ConversationClient = {
    async startConversation(attempt) {
      calls.push({ operation: "startConversation", attempt });
      return reply("event: end\ndata: {}\n\n", 200, { "x-ms-conversationid": "conversation-1" });
    },
    async askInConversation(attempt, _conversationId, questionText) {
      calls.push({ operation: "askInConversation", attempt, questionText });
      return typeof answer === "function" ? answer() : answer;
    },
  };
  return { client, calls };
}

function connectorWith(answer: ConversationResponse) {
  const stub = stubClient(answer);
  const diagnostics: Array<Record<string, unknown>> = [];
  const connector = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client, onDiagnostic: (entry) => diagnostics.push({ ...entry }) });
  return { connector, calls: stub.calls, diagnostics };
}

const asUser = (): AssistantCallContext => ({
  identity: { kind: "signed-in", reference: "0e5a1000-0000-5000-8000-ac15e6d010c5" },
  userToken: "test-only-user-token",
  requestContext: createRequestContext(),
});
const question = (questionText = "What does the hub hold on the joint working group?") => ({ questionText, requestIdentifier: "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" });

describe("T-OPS-01 the operations (FR-002)", () => {
  // Updated by F-020 (CR-F020-02): the port gains `proposeCaptureFields`, so there are four operations and no other.
  // Updated by F-030 (CR-F030-01): the port gains `proposeBriefingLines`, so there are five operations and no other.
  it("capabilities() is exactly askQuestion, proposeCaptureFields, proposeBriefingLines, health and capabilities", () => {
    const result = connectorWith(reply(stream())).connector.capabilities();
    expect(result.status === "success" ? result.value : undefined).toEqual(["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]);
  });
});

describe("T-ID-01 port part: only the signed-in user may ask (FR-001)", () => {
  it("returns forbidden for a service identity, with 0 calls to the assistant", async () => {
    const { connector, calls } = connectorWith(reply(stream(message("a1", "text", [`${HUB}/records/interaction/${RECORD_ID}`]))));
    const result = await connector.askQuestion(question(), { ...asUser(), identity: { kind: "service", reference: "hub-service" } });
    expect(result.status === "failure" ? result.error.category : "success").toBe("forbidden");
    expect(calls).toHaveLength(0);
  });

  it("refuses an empty question and one over 2,000 characters as bad_data on questionText, with 0 calls", async () => {
    for (const questionText of ["   ", "x".repeat(2001)]) {
      const { connector, calls } = connectorWith(reply(stream()));
      const result = await connector.askQuestion(question(questionText), asUser());
      expect(result.status === "failure" ? [result.error.category, result.error.fieldName] : "success").toEqual(["bad_data", "questionText"]);
      expect(calls).toHaveLength(0);
    }
  });

  it("asks as the user: both calls carry the user's token and the request id, and one new conversation is started", async () => {
    const { connector, calls } = connectorWith(reply(stream(message("a1", "text"))));
    await connector.askQuestion(question(), asUser());
    expect(calls.map((call) => call.operation)).toEqual(["startConversation", "askInConversation"]);
    for (const call of calls) expect(call.attempt).toEqual({ userToken: "test-only-user-token", requestIdentifier: question().requestIdentifier });
    expect(calls[1].questionText).toBe(question().questionText);
  });
});

describe("T-CTR-01 connector half: one contract file (SIM-CON-03)", () => {
  it("the connector and the mock load the same contract file", () => {
    const mockSource = readFileSync("mocks/assistant/server.ts", "utf8");
    expect(VENDOR_CONTRACT_PATH).toBe("specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml");
    expect(mockSource).toMatch(/VENDOR_CONTRACT_PATH|assistant-copilot-studio\.openapi\.yaml/);
  });

  it("a reply that does not fit the contract gives bad_data", async () => {
    const tooLong = { id: "a1", type: "message", text: "x".repeat(20_001) };
    for (const body of [stream(tooLong), stream({ id: "a2", text: "no type" }), "event: activity\ndata: {not json}\n\n", stream(message("a3", "text")).replace("event: end", "event: other")]) {
      const result = await connectorWith(reply(body)).connector.askQuestion(question(), asUser());
      expect(result.status === "failure" ? result.error.category : "success", body.slice(0, 60)).toBe("bad_data");
    }
  });
});

describe("T-ASK-03 (a) the connector maps the reply shape only", () => {
  it("a message with no citation is a message with 0 citations, never no_sources_found", async () => {
    const result = await connectorWith(reply(stream(message("a1", "An answer with no source.")))).connector.askQuestion(question(), asUser());
    expect(result.status === "success" ? result.value : result).toEqual({ kind: "message", answerText: "An answer with no source.", citations: [] });
  });

  it("a reply with no message activity is no_message", async () => {
    const result = await connectorWith(reply(stream({ id: "t1", type: "typing" }))).connector.askQuestion(question(), asUser());
    expect(result.status === "success" ? result.value : result).toEqual({ kind: "no_message" });
  });

  it("the srih.writeRefused event is write_refused", async () => {
    const result = await connectorWith(reply(stream({ id: "e1", type: "event", name: "srih.writeRefused" }))).connector.askQuestion(question(), asUser());
    expect(result.status === "success" ? result.value : result).toEqual({ kind: "write_refused" });
  });

  it("a citation that is not a hub address is kept as unknown, for the BFF to withhold", async () => {
    const result = await connectorWith(reply(stream(message("a1", "text", ["https://www.example.test/page"])))).connector.askQuestion(question(), asUser());
    expect(result.status === "success" && result.value.kind === "message" ? result.value.citations : result).toEqual([{ kind: "unknown" }]);
  });
});

describe("T-ASK-04 the same record cited twice is listed once", () => {
  it("de-duplicates the citations and the repeated message", async () => {
    const url = `${HUB}/records/interaction/${RECORD_ID}`;
    const result = await connectorWith(reply(stream(message("a1", "text", [url, url]), message("a1", "text", [url])))).connector.askQuestion(question(), asUser());
    expect(result.status === "success" ? result.value : result).toEqual({ kind: "message", answerText: "text", citations: [{ kind: "record", record: { table: "interaction", id: RECORD_ID } }] });
  });
});

describe("connector specification §7: vendor replies to categories", () => {
  it("maps 400, 401, 403, 404 and 500 to bad_data, unauthorised, forbidden, unavailable and unavailable", async () => {
    const expected: Array<[number, string]> = [[400, "bad_data"], [401, "unauthorised"], [403, "forbidden"], [404, "unavailable"], [500, "unavailable"]];
    for (const [status, category] of expected) {
      const result = await connectorWith(reply(JSON.stringify({ error: { code: "Synthetic" } }), status)).connector.askQuestion(question(), asUser());
      expect(result.status === "failure" ? result.error.category : "success", String(status)).toBe(category);
    }
  });

  it("maps a time-out to timeout and a refused connection to unavailable", async () => {
    expect((await connectorWith({ kind: "timeout" }).connector.askQuestion(question(), asUser()))).toMatchObject({ status: "failure", error: { category: "timeout" } });
    expect((await connectorWith({ kind: "connection_failed" }).connector.askQuestion(question(), asUser()))).toMatchObject({ status: "failure", error: { category: "unavailable" } });
  });

  it("writes one diagnostic per question with no text, token or address in it", async () => {
    const { connector, diagnostics } = connectorWith(reply(stream(message("a1", "Secret-looking answer text", [`${HUB}/records/interaction/${RECORD_ID}`]))));
    await connector.askQuestion(question(), asUser());
    expect(diagnostics).toHaveLength(1);
    const text = JSON.stringify(diagnostics);
    for (const forbidden of ["Secret-looking", "test-only-user-token", "127.0.0.1", "joint working group", "MOCK-TOKEN"]) expect(text).not.toContain(forbidden);
  });
});

describe("T-HDR-01 client part: the conversation client sends the extra headers it is given (CF-19)", () => {
  let server: Server;
  let baseUrl = "";
  const seen: Array<Record<string, string | string[] | undefined>> = [];
  const certificate = createLocalCertificate();

  beforeAll(async () => {
    server = createServer({ cert: readFileSync(certificate.certificatePath), key: readFileSync(certificate.keyPath), minVersion: "TLSv1.2" }, (request, response) => {
      seen.push(request.headers);
      request.resume();
      request.on("end", () => {
        response.writeHead(200, { "content-type": "text/event-stream", "x-ms-conversationid": "conversation-1" });
        response.end("event: end\ndata: {}\n\n");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("sends every header of the extra-headers map on both calls, beside the token and the request id", async () => {
    const client = createConversationClient({
      baseUrl, agentSchemaName: "srih_hubAssistant", attemptTimeoutMilliseconds: 5000, minTlsVersion: "TLSv1.2",
      trustedCertificatePem: readFileSync(certificate.certificatePath, "utf8"),
      extraHeaders: { "x-srih-mock-run": "MOCK-TOKEN-TEST-RUN", "x-srih-test-extra": "1" },
    });
    const attempt = { userToken: "test-only-user-token", requestIdentifier: question().requestIdentifier };
    await client.startConversation(attempt);
    await client.askInConversation(attempt, "conversation-1", "A question");
    expect(seen).toHaveLength(2);
    for (const headers of seen) {
      expect(headers["x-srih-mock-run"]).toBe("MOCK-TOKEN-TEST-RUN");
      expect(headers["x-srih-test-extra"]).toBe("1");
      expect(headers.authorization).toBe("Bearer test-only-user-token");
      expect(headers["x-ms-client-request-id"]).toBe(attempt.requestIdentifier);
    }
  });

  it("reads no mode and imports no settings module (source check)", () => {
    const source = readFileSync("connectors/assistant/conversation-client.ts", "utf8");
    expect(source).not.toMatch(/from\s+["']\.\/settings["']|from\s+["'][^"']*\/settings["']/);
    expect(source).not.toMatch(/\.mode\b|CON11_MODE|"simulated"|"sandbox"/);
  });

  it("refuses plain http", () => {
    expect(() => createConversationClient({ baseUrl: "http://127.0.0.1:3447", agentSchemaName: "srih_hubAssistant", attemptTimeoutMilliseconds: 5000, minTlsVersion: "TLSv1.2", extraHeaders: {} })).toThrow(/https/);
  });
});
