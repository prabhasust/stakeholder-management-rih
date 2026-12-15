// T033 (US7; FR-014, FR-015, FR-017; connector specification §5 and §8; CF-19): what the factory builds for each mode.
// The factory (connectors/assistant/index.ts) is the only place the mode is read; everything after it is the same code.
//   T-MODE-01       sandbox with all four conditions → the sandbox address, the same package, no mock header
//   T-HDR-01        factory part: the mock's run credential is sent on both calls in simulated mode, never in sandbox
//   T-DCF-01 (d)    simulated sends with no location set; a sandbox connector given another location sends nothing
// The factory's calls to `createConversationClient` are watched, so the test sees the address and headers it chose.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { ConversationClient, ConversationClientOptions } from "../../connectors/assistant/conversation-client";
import { AssistantConnector, createAssistantConnector } from "../../connectors/assistant/index";
import { loadVendorContract } from "../../connectors/assistant/mapping";
import type { AssistantCallContext } from "../../connectors/assistant/port";
import { readAssistantSettings } from "../../connectors/assistant/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createLocalCertificate } from "../../scripts/create-local-certificate";

// Every client the factory builds, with the options it chose (vi.mock is hoisted, so the list is too).
const built = vi.hoisted(() => [] as ConversationClientOptions[]);
vi.mock("../../connectors/assistant/conversation-client", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../connectors/assistant/conversation-client")>();
  return {
    ...original,
    createConversationClient: (options: ConversationClientOptions) => {
      built.push(options);
      return original.createConversationClient(options);
    },
  };
});

const SANDBOX_READY = {
  CON11_MODE: "sandbox",
  CON11_SANDBOX_URL: "https://sandbox.example.test",
  CON11_REQUEST_LIMIT: "10",
  CON11_PROCESSING_LOCATION: "Australia",
  CON11_CROSS_REGION_MOVEMENT_OFF: "true",
  CON11_PERMISSION_APPROVED: "true",
  CON11_SPEND_CAP_IN_FORCE: "true",
  CON11_LOG_WRITER_CONTROL_VERIFIED: "true",
  CON11_NFR_AI_12_APPROVED: "true",
};
const RUN_CREDENTIAL = "MOCK-TOKEN-TEST-RUN";
const HUB_RECORD = "https://127.0.0.1:4443/records/interaction/5eed0003-0000-4000-8000-000000000101";
const answerStream = `event: activity\ndata: ${JSON.stringify({
  id: "a1", type: "message", text: "SIMULATED DATA answer", textFormat: "plain",
  entities: [{ "@type": "Claim", position: 1, appearance: { name: "Synthetic source", url: HUB_RECORD } }],
})}\n\nevent: end\ndata: {}\n\n`;

const asUser = (): AssistantCallContext => ({
  identity: { kind: "signed-in", reference: "0e5a1000-0000-5000-8000-ac15e6d010c5" }, userToken: "test-only-user-token", requestContext: createRequestContext(),
});
const question = { questionText: "What does the hub hold on the joint working group?", requestIdentifier: "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" };

/** A stub assistant that answers every question and counts the conversations. */
function answeringStub() {
  let calls = 0;
  const client: ConversationClient = {
    async startConversation() { calls += 1; return { kind: "reply", status: 200, headers: { "x-ms-conversationid": "conversation-1" }, body: "event: end\ndata: {}\n\n" }; },
    async askInConversation() { calls += 1; return { kind: "reply", status: 200, headers: {}, body: answerStream }; },
  };
  return { client, calls: () => calls };
}

beforeEach(() => { built.length = 0; });

describe("T-MODE-01 sandbox with all four conditions (FR-014)", () => {
  it("uses the sandbox address, through the same package and client, with no extra header and no mock certificate", () => {
    const connector = createAssistantConnector({ variables: SANDBOX_READY, trustedCertificatePem: "not used in sandbox" });
    expect(connector).toBeInstanceOf(AssistantConnector);
    expect(built).toHaveLength(1);
    expect(built[0]).toMatchObject({ baseUrl: "https://sandbox.example.test", minTlsVersion: "TLSv1.2", extraHeaders: {} });
    expect(built[0].trustedCertificatePem).toBeUndefined();
  });

  it("uses the mock's address in simulated mode, through the same client", () => {
    createAssistantConnector({ variables: { CON11_MODE: "simulated" } });
    expect(built[0]).toMatchObject({ baseUrl: "https://127.0.0.1:3447", minTlsVersion: "TLSv1.2", extraHeaders: {} });
  });
});

describe("T-HDR-01 factory part: the mock's run credential (CF-19)", () => {
  let server: Server;
  let baseUrl: string;
  let certificatePem: string;
  const seen: Array<string | undefined> = [];

  beforeAll(async () => {
    const files = createLocalCertificate();
    certificatePem = readFileSync(files.certificatePath, "utf8");
    server = createServer({ key: readFileSync(files.keyPath), cert: certificatePem }, (request, response) => {
      seen.push(request.headers["x-srih-mock-run"] as string | undefined);
      request.resume();
      request.on("end", () => {
        const isStart = (request.url ?? "").split("?")[0].endsWith("/conversations");
        response.writeHead(200, { "content-type": "text/event-stream", ...(isStart ? { "x-ms-conversationid": "conversation-1" } : {}) });
        response.end(isStart ? "event: end\ndata: {}\n\n" : answerStream);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `https://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => { await new Promise((resolve) => server.close(resolve)); });

  it("simulated with CON11_MOCK_RUN_CREDENTIAL → both calls carry x-srih-mock-run", async () => {
    seen.length = 0;
    const connector = createAssistantConnector({
      variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: baseUrl, CON11_MOCK_RUN_CREDENTIAL: RUN_CREDENTIAL }, trustedCertificatePem: certificatePem,
    });
    const result = await connector.askQuestion(question, asUser());
    expect(result.status).toBe("success");
    expect(seen).toEqual([RUN_CREDENTIAL, RUN_CREDENTIAL]);
  });

  it("sandbox → the extra-headers map is empty", () => {
    createAssistantConnector({ variables: SANDBOX_READY });
    expect(built[0].extraHeaders).toEqual({});
  });

  it("sandbox with the credential set → refused when the connector is made", () => {
    expect(() => createAssistantConnector({ variables: { ...SANDBOX_READY, CON11_MOCK_RUN_CREDENTIAL: RUN_CREDENTIAL } })).toThrow(/CON11_MOCK_RUN_CREDENTIAL/);
    expect(built).toHaveLength(0);
  });
});

describe("T-DCF-01 (d) the location the filter is given (FR-015)", () => {
  it("simulated with CON11_PROCESSING_LOCATION unset → questions are sent (the filter is given Australia)", async () => {
    const stub = answeringStub();
    const connector = createAssistantConnector({ variables: { CON11_MODE: "simulated" }, conversationClient: stub.client });
    expect((await connector.askQuestion(question, asUser())).status).toBe("success");
    expect(stub.calls()).toBe(2);
  });

  it("a sandbox-built connector given another location by a test seam refuses every send, with 0 calls", async () => {
    const stub = answeringStub();
    // The seam: the sandbox settings with the location changed after they were read, as a misrecorded flag would be.
    const settings = { ...readAssistantSettings(SANDBOX_READY), processingLocation: "Elsewhere" };
    const connector = new AssistantConnector({
      settings, contract: loadVendorContract(), client: stub.client, extraHeaderNames: [],
      healthCheck: { method: "POST", path: "/", healthyStatus: 401 },
    });
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const result = await connector.askQuestion(question, asUser());
      expect(result.status === "failure" ? result.error.category : "success").toBe("forbidden");
    }
    expect(stub.calls()).toBe(0);
  });
});
