// Every refusal CON-22 makes before it uses the network (F-040 Story 6; FR-007, FR-008, FR-009, FR-010).
// Tests: T-KIND-01, T-SIZE-01, T-SCOPE-01, T-DCF-02, T-DCF-03. The mock's request log must stay empty.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { parse } from "yaml";
import { createMessagingConnector, createMessagingConnectorFromEnvironment } from "../../connectors/azure-integration";
import { SYS020_APPROVED_DATA_CLASSES } from "../../connectors/azure-integration/settings";
import type { HubEventMessage, MessagingPort } from "../../connectors/azure-integration/port";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";
import { connectorFor, connectorOptions, connectorWithDiagnostics, failureOf, hubMessage } from "../helpers/con-22-connector";

let harness: MessagingHarness;
beforeAll(async () => { harness = await startMessagingHarness(); }, 60_000);
afterAll(async () => { await harness?.close(); });

const sends = (connector: MessagingPort, message: HubEventMessage) => [
  connector.publishToQueue({ message }),
  connector.publishToTopic({ message }),
  connector.startWorkflow({ workflowName: "srih-sim-event-relay", message }),
];
const refusalsOf = async (connector: MessagingPort, message: HubEventMessage) =>
  (await Promise.all(sends(connector, message))).map(failureOf);
const expectNoCall = () => expect(harness.mock.requestLog(harness.runId)).toEqual([]);
const three = (refusal: string) => [refusal, refusal, refusal];

describe("t_kind_01 and t_size_01 a message that is not a hub message", () => {
  it.each(["review_overdue", "new_relationship_owner", ""])("refuses the event kind '%s'", async (eventKind) => {
    const refused = await refusalsOf(connectorFor(harness), hubMessage({ eventKind: eventKind as never }));
    expect(refused).toEqual(three("bad_data event_kind_not_allowed"));
    expectNoCall();
  });

  it.each([
    ["messageId", "order-1"], ["recordId", "has space"], ["eventTime", "yesterday"], ["scope", "everywhere"], ["sensitivity", "secret"],
  ])("refuses a bad %s, naming the field and not the value", async (field, value) => {
    const result = await connectorFor(harness).publishToQueue({ message: hubMessage({ [field]: value }) });
    expect(result).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: field } });
    expect(JSON.stringify(result)).not.toContain(value);
    expectNoCall();
  });

  it("refuses a body over CON22_MAX_MESSAGE_BYTES", async () => {
    const connector = connectorFor(harness, { variables: { CON22_MAX_MESSAGE_BYTES: "64" } });
    expect(await refusalsOf(connector, hubMessage())).toEqual(three("bad_data message_too_large"));
    expectNoCall();
  });
});

describe("t_scope_01 only hub-wide General or Sensitive records, even with the test-only class", () => {
  it.each([
    [{ scope: "network" }], [{ scope: "retail-facing" }], [{ scope: "network-and-retail-facing" }], [{ sensitivity: "restricted" }],
  ] as Array<[Partial<HubEventMessage>]>)("refuses %o", async (change) => {
    expect(await refusalsOf(connectorFor(harness), hubMessage(change))).toEqual(three("forbidden record_scope_not_allowed"));
    expectNoCall();
  });
});

describe("t_dcf_02 and t_dcf_03 the catalogue as it stands", () => {
  it("holds exactly the classes the catalogue records for SYS-020: none", () => {
    const catalogue = parse(readFileSync("governance/semantics/integration-catalogue.yaml", "utf8")) as unknown;
    const find = (node: unknown): { data_classes: string[] } | undefined => {
      if (node === null || typeof node !== "object") return undefined;
      if ((node as { id?: string }).id === "SYS-020") return node as { data_classes: string[] };
      for (const child of Object.values(node)) {
        const found = find(child);
        if (found) return found;
      }
      return undefined;
    };
    expect([...SYS020_APPROVED_DATA_CLASSES]).toEqual(find(catalogue)?.data_classes);
    expect(SYS020_APPROVED_DATA_CLASSES).toHaveLength(0);
  });

  it("refuses both publishes and the workflow call before any call, and writes why", async () => {
    const { connector, diagnostics } = connectorWithDiagnostics(harness, { testOnlyApprovedClasses: undefined });
    expect(await refusalsOf(connector, hubMessage())).toEqual(three("forbidden no_approved_data_class: SYS-020"));
    expectNoCall();
    expect(diagnostics.map((diagnostic) => `${diagnostic.target} ${diagnostic.outcome} ${diagnostic.reason}`))
      .toEqual(three("SYS-020 forbidden no_approved_data_class: SYS-020"));
  });

  it("takes the test-only classes in simulated mode only", () => {
    const sandbox = {
      CON22_MODE: "sandbox", CON22_SANDBOX_MESSAGING_URL: "https://a.servicebus.windows.net", CON22_SANDBOX_WORKFLOW_URL: "https://a.azurewebsites.net",
      CON22_PROCESSING_LOCATION: "australiaeast", CON22_PERMISSION_APPROVED: "true", CON22_LIMITS_APPROVED: "true",
      CON22_QUEUE: "q", CON22_TOPIC: "t", CON22_SUBSCRIPTION: "s", CON22_HELD_ASIDE_QUEUE: "h",
    };
    expect(() => createMessagingConnector({ variables: sandbox, tokenSource: async () => "t", testOnlyApprovedClasses: ["general"] })).toThrow("testOnlyApprovedClasses");
  });

  it("never takes them from the environment", async () => {
    const { variables, secrets, trustedCertificatePem } = connectorOptions(harness);
    const environment = { ...variables, testOnlyApprovedClasses: "general", CON22_TEST_ONLY_APPROVED_CLASSES: "general" };
    const connector = createMessagingConnectorFromEnvironment(environment, { secrets, trustedCertificatePem });
    expect(await refusalsOf(connector, hubMessage())).toEqual(three("forbidden no_approved_data_class: SYS-020"));
    expectNoCall();
  });
});
