// Turns one vendor call into the rule it asks for and the reply the service would give (F-040). Who may call, the fault
// modes and the log are server.ts's; the rules themselves are rules.ts's and workflows.ts's.
import type { OperationId } from "./contract";
import { HELD_ASIDE_QUEUE_NAME, QUEUE_NAME, SUBSCRIPTION_NAME, TOPIC_NAME, type MessagingEntities, type SendTarget, type StoredMessage, type StoreName } from "./entities";
import { errorReply, type MockReply } from "./faults";
import { fieldsOfBody, type MessagingLogEntry } from "./request-log";
import { addFaultCopy, peekLock, removeLocked, sendMessage, unlockLocked } from "./rules";
import type { WorkflowRuns } from "./workflows";

export interface VendorCall {
  operationId: OperationId;
  /** The braced parts of the address, such as `entity` or `lockToken`. */
  values: Record<string, string>;
  headers: Readonly<Record<string, string | undefined>>;
  body: Buffer;
}

export interface OperationResult {
  reply: MockReply;
  /** For the request log (MSG-09). */
  outcome: string;
  messageId?: string;
  fields?: MessagingLogEntry["fields"];
}

export interface OperationState {
  entities: MessagingEntities;
  workflows: WorkflowRuns;
  fieldClasses: Readonly<Record<string, string>>;
  duplicateFault: boolean;
}

const PRINTABLE_ID = /^[\x20-\x7E]{1,128}$/;

const refused = (status: number, isWorkflow = false): OperationResult => ({ reply: errorReply(status, isWorkflow), outcome: String(status) });

function sendTargetOf(entity: string): SendTarget | undefined {
  if (entity === QUEUE_NAME) return "queue";
  if (entity === TOPIC_NAME) return "topic";
  return entity === HELD_ASIDE_QUEUE_NAME ? "held_aside_queue" : undefined;
}

/** The store a receive or settle address names; undefined is answered with 404 (MSG-06). */
function storeOf({ operationId, values }: VendorCall): StoreName | undefined {
  const deadLetter = operationId.includes("DeadLetter");
  if (values.subscription !== undefined) {
    if (values.topic !== TOPIC_NAME || values.subscription !== SUBSCRIPTION_NAME) return undefined;
    return deadLetter ? "subscription_dead_letter" : "subscription";
  }
  if (values.entity === QUEUE_NAME) return deadLetter ? "queue_dead_letter" : "queue";
  if (values.entity === HELD_ASIDE_QUEUE_NAME) return deadLetter ? "held_aside_dead_letter" : "held_aside_queue";
  return undefined;
}

/** The MessageId of the BrokerProperties header; `invalid` when the header or the id cannot be read. */
function sentMessageId(header: string | undefined): string | undefined | "invalid" {
  if (header === undefined) return undefined;
  let properties: unknown;
  try {
    properties = JSON.parse(header);
  } catch {
    return "invalid";
  }
  const messageId = (properties as { MessageId?: unknown } | null)?.MessageId;
  if (messageId === undefined) return undefined;
  return typeof messageId === "string" && PRINTABLE_ID.test(messageId) ? messageId : "invalid";
}

function send(state: OperationState, call: VendorCall): OperationResult {
  const target = sendTargetOf(call.values.entity);
  if (!target) return refused(404);
  const messageId = sentMessageId(call.headers.brokerproperties);
  if (messageId === "invalid") return refused(400);
  const contentType = call.headers["content-type"]?.startsWith("application/json") === false ? "application/octet-stream" : "application/json";
  // Like the service, the mock stores whatever bytes it is sent; it reads them only to name their fields in the log.
  const outcome = sendMessage(state.entities, target, {
    messageId, body: call.body, contentType,
    heldReason: call.headers["srih-held-reason"], originalMessageId: call.headers["srih-original-message-id"],
  });
  const idField = messageId === undefined ? [] : [{ name: "messageId", dataClass: state.fieldClasses.messageId }];
  return { reply: { status: 201 }, outcome, messageId, fields: [...idField, ...fieldsOfBody(call.body, state.fieldClasses)] };
}

function lockedReply(message: StoredMessage): MockReply {
  const properties = {
    MessageId: message.messageId,
    LockToken: message.lock?.token,
    LockedUntilUtc: new Date(message.lock?.until ?? 0).toUTCString(),
    DeliveryCount: message.deliveryCount,
    SequenceNumber: message.sequenceNumber,
    EnqueuedTimeUtc: message.enqueuedAt.toUTCString(),
    DeadLetterReason: message.deadLetterReason,
    ContentType: message.contentType,
  };
  const headers: Record<string, string> = { BrokerProperties: JSON.stringify(properties), "content-type": message.contentType };
  if (message.heldReason) headers["srih-held-reason"] = message.heldReason;
  if (message.originalMessageId) headers["srih-original-message-id"] = message.originalMessageId;
  return { status: 201, headers, body: message.body };
}

function receive(state: OperationState, call: VendorCall): OperationResult {
  const store = storeOf(call);
  if (!store) return refused(404);
  const message = peekLock(state.entities, store);
  if (!message) return { reply: { status: 204 }, outcome: "empty" };
  if (state.duplicateFault) addFaultCopy(state.entities, store, message);
  return { reply: lockedReply(message), outcome: "delivered", messageId: message.messageId };
}

function settle(state: OperationState, call: VendorCall): OperationResult {
  const store = storeOf(call);
  if (!store) return refused(404);
  const rule = call.operationId.startsWith("delete") ? removeLocked : unlockLocked;
  const outcome = rule(state.entities, store, call.values.messageId, call.values.lockToken);
  if (outcome === "lock_lost") return { ...refused(410), messageId: call.values.messageId };
  return { reply: { status: 200 }, outcome, messageId: call.values.messageId };
}

function startWorkflow(state: OperationState, call: VendorCall): OperationResult {
  const trackingId = call.headers["x-ms-client-tracking-id"];
  if (!trackingId) return refused(400, true);
  const fields = fieldsOfBody(call.body, state.fieldClasses);
  const started = state.workflows.trigger(call.values.workflowName, trackingId);
  if (started.status === 404) return { ...refused(404, true), messageId: trackingId, fields };
  const headers: Record<string, string> = { "x-ms-workflow-run-id": started.runReference };
  if (started.duplicate) headers["x-srih-duplicate"] = "true";
  return { reply: { status: 202, headers }, outcome: started.duplicate ? "duplicate" : "accepted", messageId: trackingId, fields };
}

export function performOperation(state: OperationState, call: VendorCall): OperationResult {
  if (call.operationId === "sendMessage") return send(state, call);
  if (call.operationId === "invokeWorkflowTrigger") return startWorkflow(state, call);
  return call.operationId.startsWith("peekLock") ? receive(state, call) : settle(state, call);
}
