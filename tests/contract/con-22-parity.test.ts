// The same contract tests against the mock and against a person's sandbox (F-040 FR-016, FR-010, FR-012,
// NFR-INT-05, SIM-MCK-09, SIM-CON-08). Test: T-PAR-01. It uses only the eight port operations; behaviour only the
// mock has (faults, the malformed fixture, the repeat flag of a workflow, the request log) is tested elsewhere.
// A run whose output does not state the sandbox target is never sandbox evidence.
// This suite does not import the offline setup: its target blocks outbound calls itself, in simulated mode only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MESSAGING_OPERATIONS, type HubEventMessage, type MessagingResult, type ReceivedMessage, type ReceiveSource } from "../../connectors/azure-integration/port";
import { parityLabel, parityTarget, type ParityTarget } from "../helpers/con-22-parity-target";

const label = parityLabel(process.env);
process.stdout.write(`${label}\n`);
let target: ParityTarget;
let port: ParityTarget["connector"];
beforeAll(async () => {
  target = await parityTarget(process.env);
  port = target.connector;
}, 60_000);

/** Calls the port under a fresh request id and checks the result carries it back. */
async function ask<T>(operation: (requestId: string) => Promise<MessagingResult<T>>): Promise<MessagingResult<T>> {
  const requestId = randomUUID();
  const result = await operation(requestId);
  expect(result.requestId).toBe(requestId);
  return result;
}

async function valueFrom<T>(operation: (requestId: string) => Promise<MessagingResult<T>>): Promise<T> {
  const result = await ask(operation);
  if (result.status !== "success") throw new Error(`${result.operation}: ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

/** Fails the case by name rather than skipping it. */
function needsSending(): void {
  if (!target.sendingAllowed) throw new Error("Precondition missing: `general` is not recorded for SYS-020 (catalogue and constant).");
}

const freshMessage = (): HubEventMessage => ({
  messageId: `MSG-PAR-${randomUUID().toUpperCase()}`, eventKind: "risk_escalated", recordId: "PARITY-RECORD-1",
  eventTime: new Date().toISOString(), scope: "hub-wide", sensitivity: "general",
});

/** Every copy of one message that a receive gives; anything else it locked is given back untouched. */
async function receiveOwn(from: ReceiveSource, messageId: string): Promise<ReceivedMessage[]> {
  const { messages } = await valueFrom((requestId) => port.receive({ from, maxMessages: 32, requestId }));
  for (const other of messages.filter((received) => received.message.messageId !== messageId)) {
    await settle(other, "give_back");
  }
  return messages.filter((received) => received.message.messageId === messageId);
}

const settle = (received: ReceivedMessage, settlement: "done" | "give_back") =>
  valueFrom((requestId) => port.settle({ ...received, messageId: received.message.messageId, settlement, requestId }));

async function publish(message: HubEventMessage): Promise<void> {
  needsSending();
  expect(await valueFrom((requestId) => port.publishToQueue({ message, requestId })))
    .toEqual({ messageId: message.messageId, outcome: "published" });
}

afterAll(async () => { await target?.close(); });

describe(label, () => {
  it("has the eight operations and a reachable service", async () => {
    // capabilities takes no request id: it calls nothing.
    expect(await port.capabilities()).toMatchObject({ status: "success", value: [...MESSAGING_OPERATIONS] });
    expect(await valueFrom((requestId) => port.health({ requestId }))).toMatchObject({ reachable: true });
  });

  it.each([["publishToQueue", "queue"], ["publishToTopic", "subscription"]] as const)(
    "%s: the message is received once from the %s with the same six fields", async (operation, from) => {
      needsSending();
      const message = freshMessage();
      await valueFrom((requestId) => port[operation]({ message, requestId }));
      const copies = await receiveOwn(from, message.messageId);
      expect(copies.map((received) => received.message)).toEqual([message]);
      await settle(copies[0], "done");
      expect(await receiveOwn(from, message.messageId)).toEqual([]);
    });

  it("a repeated publish is received once", async () => {
    const message = freshMessage();
    await publish(message);
    await publish(message);
    const copies = await receiveOwn("queue", message.messageId);
    expect(copies).toHaveLength(1);
    await settle(copies[0], "done");
  });

  it("give back delivers the same message again, until the service holds it aside", async () => {
    const message = freshMessage();
    await publish(message);
    const sequenceNumbers = new Set<number>();
    let deliveries = 0;
    for (let copies = await receiveOwn("queue", message.messageId); copies.length > 0 && deliveries < 50;
      copies = await receiveOwn("queue", message.messageId)) {
      deliveries += 1;
      sequenceNumbers.add(copies[0].sequenceNumber);
      await settle(copies[0], "give_back");
    }
    expect(deliveries).toBeGreaterThan(1);
    expect(sequenceNumbers.size).toBe(1);
    const listing = await valueFrom((requestId) => port.listHeldAside({ requestId }));
    expect(listing.items).toContainEqual({ messageId: message.messageId, reason: "too_many_deliveries", heldFrom: "queue" });
  }, 60_000);

  it("a field that is not part of the message does not arrive", async () => {
    const message = freshMessage();
    await publish({ ...message, extraNote: "not-part-of-the-message" } as HubEventMessage);
    const [received] = await receiveOwn("queue", message.messageId);
    expect(received.message).toEqual(message);
    await settle(received, "done");
  });

  it("a listed workflow is accepted with a run reference", async () => {
    needsSending();
    if (!target.workflowName) throw new Error("Precondition missing: no workflow is listed in CON22_ENABLED_WORKFLOWS.");
    const workflowName = target.workflowName;
    const accepted = await valueFrom((requestId) => port.startWorkflow({ workflowName, message: freshMessage(), requestId }));
    expect(accepted.runReference).toMatch(/^[A-Za-z0-9]{1,64}$/);
  });

  it("an unlisted workflow and a ring-fenced record are forbidden", async () => {
    needsSending();
    const unlisted = await ask((requestId) => port.startWorkflow({ workflowName: "srih-parity-unlisted", message: freshMessage(), requestId }));
    expect(unlisted).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "workflow_not_enabled: srih-parity-unlisted" } });
    const ringFenced = await ask((requestId) => port.publishToQueue({ message: { ...freshMessage(), scope: "network" }, requestId }));
    expect(ringFenced).toMatchObject({ status: "failure", error: { category: "forbidden", ruleId: "record_scope_not_allowed" } });
  });
});
