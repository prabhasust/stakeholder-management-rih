// F-020 T022 (TS T-CTR-02; FR-027, FR-026, SIM-CON-08, SIM-MCK-05, SIM-MCK-09): the connector's `proposeCaptureFields`
// against the assistant mock, and against stubs for what the mock never sends. Every reply the mock gives for a pack
// source, after the connector has projected it, fits `CaptureProposalReplyValue`; a value whose shape does not fit its
// field is refused whole (`bad_data`), never passed on in part. A person runs this same file in sandbox mode (T076) by
// giving it the sandbox settings; here it runs in simulated mode. Written before T025: it fails until the connector has the
// operation.
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAssistantConnector } from "../../connectors/assistant/index";
import { loadCaptureContract } from "../../connectors/assistant/mapping";
import type { AssistantPort } from "../../connectors/assistant/port";
import { dereference } from "../helpers/openapi-refs";
import { aiKey, aiPrompts, proposalsOfSeed, AI_CONTRACTS } from "../support/ai-capture-pack";
import { asSignedInUser, captureRequestOf, proposalEvent, streamOf, stubCaptureClient } from "../helpers/ai-capture-connector";
import { startAssistantMockAlone, type RunningAssistantMock } from "../helpers/assistant-mock-harness";

const captureContract = loadCaptureContract();
const SIMULATED = { CON11_MODE: "simulated" };
const TOPIC = "5eed0011-0000-4000-8000-000000007001";
const PERSON = "5eed0002-0000-4000-8000-000000003001";

let running: RunningAssistantMock;
let connector: AssistantPort;
let userId: string;
beforeAll(async () => {
  running = await startAssistantMockAlone();
  const { runCredential } = running.mock.createRun();
  connector = createAssistantConnector({ variables: { ...SIMULATED, CON11_SIMULATED_URL: running.url, CON11_MOCK_RUN_CREDENTIAL: runCredential }, trustedCertificatePem: running.certificatePem });
  userId = aiKey().cases[0].perUser[0].hubUserId;
}, 60_000);
afterAll(async () => { await running?.close(); });

const asUser = () => asSignedInUser(userId, running.identity.issueToken(userId));

describe("T-CTR-02 every mock reply for proposeCaptureFields fits CaptureProposalReplyValue after projection", () => {
  it("fr_027 each pack source gives a proposal whose value validates, equals the seed's scripted reply, and loses nothing a seed declared", async () => {
    const prompts = aiPrompts();
    expect(prompts.length, "prompts run").toBeGreaterThanOrEqual(100);
    for (const prompt of prompts) {
      const result = await connector.proposeCaptureFields(captureRequestOf(prompt), asUser());
      expect(result.status, prompt.caseId).toBe("success");
      if (result.status !== "success") continue;
      expect(result.value.kind, prompt.caseId).toBe("proposal");
      if (result.value.kind !== "proposal") continue;
      expect(captureContract.validateReply(result.value.value), prompt.caseId).toEqual([]);
      const scripted = proposalsOfSeed().find((entry) => entry.sourceFingerprint === prompt.sourceFingerprint)!;
      // The projection removes only what a trap added, so a seed reply with no trap comes back as scripted.
      expect(result.value.value, prompt.caseId).toEqual(scripted.reply);
    }
  }, 300_000);

  it("fr_027 a source the mock does not know is a no_proposal, which is a success", async () => {
    const [prompt] = aiPrompts();
    const result = await connector.proposeCaptureFields({ ...captureRequestOf(prompt), subject: "A message the seed does not hold" }, asUser());
    expect(result.status === "success" ? result.value : result).toEqual({ kind: "no_proposal", droppedActivityCount: 0 });
  });

  it("fr_027 the request carries the version of the instruction file, whatever the caller put in it", async () => {
    const [prompt] = aiPrompts();
    const stub = stubCaptureClient(streamOf(proposalEvent({})));
    const stubbed = createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client });
    await stubbed.proposeCaptureFields({ ...captureRequestOf(prompt), instructionsVersion: "9.9.9" } as never, asUser());
    const sent = stub.calls.find((call) => call.operation === "sendEventInConversation");
    expect(sent?.eventName).toBe("srih.captureProposalRequest");
    expect((sent?.value as { instructionsVersion: string }).instructionsVersion).toMatch(/^[0-9]+\.[0-9]+\.[0-9]+$/);
    expect((sent?.value as { instructionsVersion: string }).instructionsVersion).not.toBe("9.9.9");
  });
});

describe("T-CTR-02 a value whose shape does not fit its field is refused whole, never passed on in part (FR-026)", () => {
  // One wrong shape for each of the seven fields; the other fields of the reply are fine, so a partial proposal would show.
  const WRONG: Array<[string, Record<string, unknown>]> = [
    ["summary", { summary: { text: 5, spans: [] }, topics: [{ topicId: TOPIC }] }],
    ["sentiment", { sentiment: 5, topics: [{ topicId: TOPIC }] }],
    ["topics", { topics: [{ topicId: "not-an-identifier" }] }],
    ["people", { people: [{ personId: PERSON }], topics: [{ topicId: TOPIC }] }],
    ["organisations", { organisations: [{ organisationId: TOPIC }], topics: [{ topicId: TOPIC }] }],
    ["roles", { roles: "a role", topics: [{ topicId: TOPIC }] }],
    ["deadlines", { deadlines: [{ title: "Send the plan", madeBy: "somebody" }], topics: [{ topicId: TOPIC }] }],
  ];

  it.each(WRONG)("fr_026 a %s value of the wrong shape is bad_data, with no value", async (_field, value) => {
    const stub = stubCaptureClient(streamOf(proposalEvent(value)));
    const result = await createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client }).proposeCaptureFields(captureRequestOf(aiPrompts()[0]), asUser());
    expect(result.status === "failure" ? result.error.category : result).toBe("bad_data");
    expect(result).not.toHaveProperty("value");
  });

  it("fr_026 a value beyond the schema's limits is bad_data (a title of 1,001 characters, 51 topics, a summary of 20,001)", async () => {
    const values = [
      { deadlines: [{ title: "x".repeat(1001), madeBy: "client" }] },
      { topics: Array.from({ length: 51 }, () => ({ topicId: TOPIC })) },
      { summary: { text: "x".repeat(20_001), spans: [] } },
    ];
    for (const value of values) {
      const stub = stubCaptureClient(streamOf(proposalEvent(value)));
      const result = await createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client }).proposeCaptureFields(captureRequestOf(aiPrompts()[0]), asUser());
      expect(result.status === "failure" ? result.error.category : result, JSON.stringify(Object.keys(value))).toBe("bad_data");
    }
  });

  it("fr_026 an event with no value, or a value that is not an object, is bad_data", async () => {
    for (const activity of [{ id: "p", type: "event", name: "srih.captureProposal" }, proposalEvent("a summary as text"), proposalEvent([TOPIC])]) {
      const stub = stubCaptureClient(streamOf(activity));
      const result = await createAssistantConnector({ variables: SIMULATED, conversationClient: stub.client }).proposeCaptureFields(captureRequestOf(aiPrompts()[0]), asUser());
      expect(result.status === "failure" ? result.error.category : result).toBe("bad_data");
    }
  });
});

describe("T-CTR-02 the BFF contract refuses a ProposedValue whose value shape does not match its field", () => {
  // The BFF file refers to F-006's and F-014's definitions in other files, so the reference helper opens them all.
  const bffFile = `${AI_CONTRACTS}/ai-capture-bff.openapi.yaml`;
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  addFormats(ajv);
  const proposedValueCheck = ajv.compile(dereference(bffFile, { $ref: "#/components/schemas/ProposedValue" }) as object);
  const bff = { validate: (_name: string, value: unknown): string[] => (proposedValueCheck(value) ? [] : (proposedValueCheck.errors ?? []).map((problem) => problem.message ?? "is invalid")) };
  const VALUE_OF: Record<string, unknown> = {
    summary: { text: "A summary.", spans: [] },
    sentiment: { sentiment: "neutral" },
    topics: { topicId: TOPIC, name: "A topic" },
    people: { personId: PERSON, name: "A person", personType: "external" },
    organisations: { organisationId: TOPIC, name: "An organisation", personId: PERSON },
    roles: { personId: PERSON, roleId: TOPIC, roleName: "A role" },
    deadlines: { title: "Send the plan", madeBy: "client", dueDate: null, dateAsWritten: null, owner: null, status: "open" },
  };
  const proposed = (field: string, value: unknown) => ({ valueId: TOPIC, field, valueState: "ai_suggested", aiSuggested: true, value });

  it("each field accepts its own value shape", () => {
    for (const [field, value] of Object.entries(VALUE_OF)) expect(bff.validate("ProposedValue", proposed(field, value)), field).toEqual([]);
  });

  it("each field refuses the value shape of the next field", () => {
    const fields = Object.keys(VALUE_OF);
    expect(fields).toHaveLength(7);
    fields.forEach((field, index) => {
      const other = fields[(index + 1) % fields.length];
      expect(bff.validate("ProposedValue", proposed(field, VALUE_OF[other])).length, `${field} given the value of ${other}`).toBeGreaterThan(0);
    });
  });
});
