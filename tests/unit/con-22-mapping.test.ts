// The one mapping between a hub message and the service (F-040 FR-014, FR-015, FR-017).
// Tests: T-MAP-01, T-OUT-01, and the connector half of T-CTR-02.
import "../support/offline-setup";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fromService, loadMessagingContract, toBrokerProperties, toMessageBody } from "../../connectors/azure-integration/mapping";
import { CON22_CONTRACT_PATH } from "../helpers/con-22-contract-fields";
import { connectorFor, failureOf, hubMessage } from "../helpers/con-22-connector";
import { startMessagingHarness, type MessagingHarness } from "../helpers/con-22-harness";

const contract = loadMessagingContract();

function copyOfContract(change: (text: string) => string): string {
  const path = join(mkdtempSync(join(tmpdir(), "con22-contract-")), "contract.yaml");
  writeFileSync(path, change(readFileSync(CON22_CONTRACT_PATH, "utf8")));
  return path;
}

describe("t_map_01 hub to service and back", () => {
  it("loses no field", () => {
    const message = hubMessage({ sensitivity: "sensitive" });
    const body = toMessageBody(message);
    const properties = toBrokerProperties(message);
    expect(Object.keys(body)).toEqual(["eventKind", "recordId", "eventTime", "scope", "sensitivity"]);
    expect(fromService(contract, Buffer.from(JSON.stringify(body)), properties.MessageId)).toEqual(message);
  });

  it("has a class for every one of the six fields, from the contract", () => {
    expect(contract.fieldClasses).toEqual(Object.fromEntries(Object.keys(hubMessage()).map((name) => [name, "general"])));
  });

  it.each([
    ["a body that is not JSON", "{\"unfinished\": [1, 2", "MSG-A"],
    ["an undeclared property", JSON.stringify({ ...toMessageBody(hubMessage()), title: "x" }), "MSG-A"],
    ["a missing property", JSON.stringify({ eventKind: "risk_escalated" }), "MSG-A"],
    ["no message id", JSON.stringify(toMessageBody(hubMessage())), undefined],
    ["a message id that is not a hub identifier", JSON.stringify(toMessageBody(hubMessage())), "order-17"],
  ])("takes %s for no hub message", (_name, body, messageId) => {
    expect(fromService(contract, Buffer.from(body), messageId)).toBeUndefined();
  });
});

describe("t_ctr_02 and t_dcf_01 the connector's own reading of the contract", () => {
  it("refuses a copy with a field renamed", () => {
    const renamed = copyOfContract((text) => text.replaceAll(/\beventKind\b/g, "kindOfEvent"));
    expect(() => loadMessagingContract(renamed)).toThrow("message fields");
  });

  it("refuses a copy with a field that has no data class", () => {
    const unclassed = copyOfContract((text) => text.replace(/(description: "Hub identifier of the commitment, position or risk\."\r?\n)\s+x-data-class: general\r?\n/, "$1"));
    expect(() => loadMessagingContract(unclassed)).toThrow("recordId");
  });
});

describe("t_out_01 only the targets named in settings", () => {
  let harness: MessagingHarness;
  beforeAll(async () => { harness = await startMessagingHarness(); }, 60_000);
  afterAll(async () => { await harness?.close(); });

  it("refuses a source other than the queue and the subscription, with no call", async () => {
    const connector = connectorFor(harness);
    expect(failureOf(await connector.receive({ from: "held_aside_queue" as never }))).toBe("forbidden entity_not_in_settings");
    const settled = await connector.settle({
      source: "another-queue" as never, messageId: "MSG-A", sequenceNumber: 1,
      lockToken: "11111111-1111-4111-8111-111111111111", lockedUntil: new Date().toISOString(), settlement: "done",
    });
    expect(failureOf(settled)).toBe("forbidden entity_not_in_settings");
    expect(harness.mock.requestLog(harness.runId)).toEqual([]);
  });

  it("holds no address in its code but this computer and the two token audiences", () => {
    const folder = "connectors/azure-integration";
    const addresses = readdirSync(folder).filter((name) => name.endsWith(".ts"))
      .flatMap((name) => readFileSync(join(folder, name), "utf8").match(/https?:\/\/[^\s"'`)]+/g) ?? []);
    const allowed = ["https://127.0.0.1:3448", "https://servicebus.azure.net", "https://logic.azure.com"];
    expect(addresses.filter((address) => !allowed.includes(address))).toEqual([]);
  });
});
