// T033 (US7; FR-015; connector specification §5; T-DCF-01 (c)): what reaches the assistant is the question and fixed
// values only. CON-11 asks the assistant mock, and the mock's field log (AST-07) is read: every field it received,
// with the class the vendor contract gives it. No hub record field is ever sent; one added to a call is filtered and
// the question is not asked.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AssistantConnector, createAssistantConnector } from "../../connectors/assistant/index";
import { loadVendorContract } from "../../connectors/assistant/mapping";
import type { AssistantCallContext, AssistantPort } from "../../connectors/assistant/port";
import { readAssistantSettings } from "../../connectors/assistant/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";
import { U2 } from "../helpers/assistant-key";

const NEVER_SENT_CLASSES = ["opinion", "security", "prohibited"];
// The fields one question's two calls carry (connector specification §5, "Out"), by the mock's names for them.
const QUESTION_FIELDS = new Set([
  "agentSchemaName", "api-version", "x-ms-client-request-id", "x-srih-mock-run", "emitStartConversationEvent", "conversationId",
  "activity.type", "activity.text", "activity.textFormat",
]);

describe("T-DCF-01 (c) the assistant receives the question and fixed values only (FR-015)", () => {
  let running: RunningAssistantMock;
  let runId: string;
  let runCredential: string;
  let connector: AssistantPort;

  beforeAll(async () => {
    running = await startAssistantMockAlone();
    ({ runId, runCredential } = running.mock.createRun());
    connector = createAssistantConnector({
      variables: { CON11_MODE: "simulated", CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential },
      trustedCertificatePem: running.certificatePem,
    });
  });
  afterAll(async () => { await running?.close(); });

  const asU2 = (): AssistantCallContext => ({
    identity: { kind: "signed-in", reference: U2 }, userToken: running.identity.issueToken(U2), requestContext: createRequestContext(),
  });

  it("logs only the question's fields: the text is the one restricted field, and nothing is opinion, security or prohibited", async () => {
    const result = await connector.askQuestion({ questionText: "Which synthetic working group met last week?", requestIdentifier: "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" }, asU2());
    expect(result.status).toBe("success");
    const log = running.mock.fieldLog(runId);
    expect(log.map((entry) => entry.outcome)).toEqual(["startConversation:started", expect.stringMatching(/^askInConversation:/)]);
    const received = log.flatMap((entry) => entry.fieldNames.map((name, index) => ({ name, dataClass: entry.dataClasses[index] })));
    for (const field of received) {
      expect(QUESTION_FIELDS.has(field.name), `${field.name} is not one of the question's fields`).toBe(true);
      expect(NEVER_SENT_CLASSES, field.name).not.toContain(field.dataClass);
      expect(field.dataClass, field.name).not.toBe("unclassified");
    }
    const names = received.map((field) => field.name);
    for (const required of ["activity.type", "activity.text", "x-ms-client-request-id"]) expect(names).toContain(required);
    expect(received.filter((field) => field.dataClass === "restricted").map((field) => field.name)).toEqual(["activity.text"]);
  });

  it("a hub record field added to a call is filtered: the question is not asked (forbidden), the field is named, 0 calls", async () => {
    const before = running.mock.fieldLog(runId).length;
    // The seam: a part list that adds a record's field to every call, as a careless change might.
    const withRecordField = new AssistantConnector({
      settings: readAssistantSettings({ CON11_MODE: "simulated", CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential }),
      contract: loadVendorContract(),
      client: { startConversation: () => { throw new Error("no call may be made"); }, askInConversation: () => { throw new Error("no call may be made"); } },
      extraHeaderNames: ["srih_notes"],
      healthCheck: { method: "GET", path: "/_srih/health", healthyStatus: 200 },
    });
    const result = await withRecordField.askQuestion({ questionText: "Which synthetic working group met last week?", requestIdentifier: "7a1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b" }, asU2());
    expect(result.status === "failure" ? result.error.category : "success").toBe("forbidden");
    expect(result.status === "failure" ? result.error.omittedFieldNames : []).toContain("srih_notes");
    expect(running.mock.fieldLog(runId).length).toBe(before);
  });
});
