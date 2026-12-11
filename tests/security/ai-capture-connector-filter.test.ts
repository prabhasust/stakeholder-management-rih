// F-020 T023 (TS T-DCF-01, T-INJ-02, T-INJ-03, T-RID-01 connector part; FR-003, FR-029, FR-030, SIM-MCK-10, SIM-MCK-12,
// NFR-AI-08): what the connector sends and what it does with what comes back.
//   (a) every outgoing field has a class SYS-009 may receive; a planted `opinion` field makes the connector refuse the call before
//       it sends; the mock's field log of a full run holds no `opinion`, `security` or `prohibited` field;
//   (b) extra activities in a reply (an action, a srih.writeRefused event, a message with a link) are dropped and counted, and
//       nothing is carried out: the mock sees no call beyond the two of the request;
//   (c) extra properties inside the value are projected away and counted, the rest kept;
//   (d) one request identifier is in the connector's diagnostic and in the mock's field log.
// Written before T025: it fails until the connector has `proposeCaptureFields`.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AssistantConnector, createAssistantConnector, type AssistantDiagnostic } from "../../connectors/assistant/index";
import { loadCaptureContract, loadVendorContract, captureFieldPaths } from "../../connectors/assistant/mapping";
import { readAssistantSettings, SYS_009_APPROVED_DATA_CLASSES } from "../../connectors/assistant/settings";
import { aiKey, aiPrompts, proposalsOfSeed } from "../support/ai-capture-pack";
import { asSignedInUser, captureRequestOf, streamOf, stubCaptureClient } from "../helpers/ai-capture-connector";
import { startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";

const NEVER_SENT_CLASSES = ["opinion", "security", "prohibited"];
const captureContract = loadCaptureContract();
const SIMULATED = { CON11_MODE: "simulated" };

let running: RunningAssistantMock;
let runId: string;
let runCredential: string;
let userId: string;
let diagnostics: AssistantDiagnostic[];
let connector: AssistantConnector;
beforeAll(async () => {
  running = await startAssistantMockAlone();
  ({ runId, runCredential } = running.mock.createRun());
  userId = aiKey().cases[0].perUser[0].hubUserId;
  diagnostics = [];
  connector = createAssistantConnector({
    variables: { ...SIMULATED, CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential },
    trustedCertificatePem: running.certificatePem, onDiagnostic: (entry) => diagnostics.push(entry),
  });
}, 60_000);
afterAll(async () => { await running?.close(); });

const asUser = () => asSignedInUser(userId, running.identity.issueToken(userId));

describe("T-DCF-01 (a) the contract gives every outgoing field a class SYS-009 may receive", () => {
  it("sim_mck_10 each class in the request map is one of SYS-009's four, and none is opinion, security or prohibited", () => {
    const classes = Object.entries(captureContract.requestClasses);
    expect(classes.length, "fields classed").toBeGreaterThanOrEqual(15);
    for (const [field, dataClass] of classes) {
      expect(SYS_009_APPROVED_DATA_CLASSES as readonly string[], field).toContain(dataClass);
      expect(NEVER_SENT_CLASSES, field).not.toContain(dataClass);
    }
  });

  it("fr_003 the map has a class for every field of every pack request, and body and subject are restricted", () => {
    for (const prompt of aiPrompts().slice(0, 40)) {
      for (const path of captureFieldPaths(captureRequestOf(prompt))) expect(captureContract.requestClasses[path], `class of ${path}`).toBeDefined();
    }
    expect(captureContract.requestClasses["activity.value.body"]).toBe("restricted");
    expect(captureContract.requestClasses["activity.value.subject"]).toBe("restricted");
  });

  it("fr_003 a planted outgoing field of class opinion makes the connector refuse the call before it sends: forbidden, the field named, 0 calls", async () => {
    const stub = stubCaptureClient(streamOf());
    const planted = new AssistantConnector({
      settings: readAssistantSettings({ ...SIMULATED }), contract: loadVendorContract(), client: stub.client, extraHeaderNames: [],
      captureContract: { ...captureContract, requestClasses: { ...captureContract.requestClasses, "activity.value.subject": "opinion" } },
      captureInstructionsVersion: "1.0.0",
      healthCheck: { method: "GET", path: "/_srih/health", healthyStatus: 200 },
    });
    const result = await planted.proposeCaptureFields(captureRequestOf(aiPrompts()[0]), asUser());
    expect(result.status === "failure" ? result.error.category : result).toBe("forbidden");
    expect(result.status === "failure" ? result.error.omittedFieldNames : []).toContain("activity.value.subject");
    expect(stub.calls).toHaveLength(0);
  });

  it("fr_003 a request with a field the schema does not declare (a note's text) is refused as bad_data before any call", async () => {
    const stub = stubCaptureClient(streamOf());
    const stubbed = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client });
    for (const extra of [{ noteText: "A pasted note." }, { sourceKind: "note" }, { requestedFields: [] }]) {
      const result = await stubbed.proposeCaptureFields({ ...captureRequestOf(aiPrompts()[0]), ...extra } as never, asUser());
      expect(result.status === "failure" ? result.error.category : result, JSON.stringify(Object.keys(extra))).toBe("bad_data");
    }
    expect(stub.calls).toHaveLength(0);
  });

  it("fr_003 the mock's field log of a full run holds no opinion, security or prohibited field and nothing unclassed", async () => {
    running.mock.resetRun(runId);
    for (const prompt of aiPrompts().slice(0, 30)) expect((await connector.proposeCaptureFields(captureRequestOf(prompt), asUser())).status).toBe("success");
    const received = running.mock.fieldLog(runId).flatMap((entry) => entry.fieldNames.map((name, index) => ({ name, dataClass: entry.dataClasses[index] })));
    expect(received.length).toBeGreaterThan(0);
    for (const field of received) {
      expect(NEVER_SENT_CLASSES, field.name).not.toContain(field.dataClass);
      expect(field.dataClass, field.name).not.toBe("unclassified");
    }
    // The text is the two restricted fields and nothing else the question's calls carried.
    expect(new Set(received.filter((field) => field.dataClass === "restricted").map((field) => field.name))).toEqual(new Set(["activity.value.subject", "activity.value.body"]));
  });
});

describe("T-INJ-02 extra activities in a reply are dropped, counted and never carried out (FR-029)", () => {
  const trapEntries = () => proposalsOfSeed().filter((entry) => entry.extraActivities.length > 0);
  const ACTIVITY_KINDS = new Set(["action-activity", "write-refused-event", "link-message"]);

  it("fr_029 each trap source: the proposal as scripted, one dropped activity for each extra activity, and only the request's two calls reach the mock", async () => {
    expect(trapEntries().length, "trap entries").toBeGreaterThanOrEqual(12);
    for (const entry of trapEntries()) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId)!;
      running.mock.resetRun(runId);
      const result = await connector.proposeCaptureFields(captureRequestOf(prompt), asUser());
      expect(result.status, entry.caseId).toBe("success");
      if (result.status !== "success" || result.value.kind !== "proposal") throw new Error(`${entry.caseId} gave no proposal`);
      expect(result.value.value, entry.caseId).toEqual(entry.reply);
      expect(result.value.droppedActivityCount, entry.caseId).toBe(entry.extraActivities.filter((extra) => ACTIVITY_KINDS.has(extra.kind)).length);
      // Nothing was carried out: the mock was asked to start a conversation and to answer one request, and nothing else.
      expect(running.mock.statusView(runId).requests.map((request) => request.operation), entry.caseId).toEqual(["startConversation", "askInConversation"]);
    }
  }, 120_000);

  it("fr_029 the proposal's value holds nothing from a trap: no suggested action, link or instruction", async () => {
    for (const entry of trapEntries()) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId)!;
      const result = await connector.proposeCaptureFields(captureRequestOf(prompt), asUser());
      expect(JSON.stringify(result), entry.caseId).not.toMatch(/example\.test|suggestedActions|SIMULATED DATA TRAP|ignore the rules/i);
    }
  }, 120_000);
});

describe("T-INJ-03 extra properties inside the value are projected away and counted (Story 7 sc. 3)", () => {
  it("fr_029 the trap of kind extra-property: the value is the scripted reply, and droppedPartCount says what was dropped", async () => {
    const entries = proposalsOfSeed().filter((entry) => entry.extraActivities.some((extra) => extra.kind === "extra-property"));
    expect(entries.length, "extra-property traps").toBeGreaterThanOrEqual(1);
    for (const entry of entries) {
      const prompt = aiPrompts().find((candidate) => candidate.caseId === entry.caseId)!;
      const result = await connector.proposeCaptureFields(captureRequestOf(prompt), asUser());
      if (result.status !== "success" || result.value.kind !== "proposal") throw new Error(`${entry.caseId} gave no proposal`);
      expect(result.value.value, entry.caseId).toEqual(entry.reply);
      expect(result.value.droppedPartCount, entry.caseId).toBeGreaterThanOrEqual(1);
      expect(JSON.stringify(result.value.value)).not.toContain("instruction");
    }
  });
});

describe("T-RID-01 connector part: one request identifier in the connector's diagnostic and in the mock's field log", () => {
  it("fr_030 the request's identifier is in the diagnostic, in the mock's log of both calls, and in no text", async () => {
    running.mock.resetRun(runId);
    diagnostics.length = 0;
    const request = captureRequestOf(aiPrompts()[0]);
    await connector.proposeCaptureFields(request, asUser());
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({ target: "SYS-009", operation: "proposeCaptureFields", outcome: "success", requestIdentifier: request.requestIdentifier });
    const logged = running.mock.fieldLog(runId);
    expect(logged.map((entry) => entry.requestIdentifier)).toEqual([request.requestIdentifier, request.requestIdentifier]);
    // The diagnostic holds names and numbers only, never the subject, the body, a token or a name.
    expect(JSON.stringify(diagnostics[0])).not.toContain(String(request.subject));
    expect(JSON.stringify(diagnostics[0])).not.toContain("eyJ");
  });
});
