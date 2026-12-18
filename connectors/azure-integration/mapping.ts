// The one place a hub message and the service's message are turned into each other (F-040 FR-014, FR-015;
// data-model §5). Field data classes come from the contract's `x-data-class`, so a field nobody classed cannot be
// sent. The contract is refused at load when its message fields are not exactly the hub's six.
import { loadOpenApiContract, type OpenApiContract } from "../shared/openapi-contract";
import type { HubEventMessage } from "./port";

export const MESSAGING_CONTRACT_PATH = "specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml";

const BODY_FIELDS = ["eventKind", "recordId", "eventTime", "scope", "sensitivity"] as const;
const MESSAGE_FIELDS = ["messageId", ...BODY_FIELDS] as const;
const HUB_MESSAGE_ID = /^MSG-[A-Z0-9-]{1,60}$/;

export interface MessagingContract {
  openApi: OpenApiContract;
  /** Field name to data class, for the six message fields. */
  fieldClasses: Record<string, string>;
}

type Schema = { $ref?: string; "x-data-class"?: string };

export function loadMessagingContract(path: string = MESSAGING_CONTRACT_PATH): MessagingContract {
  const openApi = loadOpenApiContract(path);
  // The queue body and the workflow body are two schemas of the same message, so both are checked.
  classesOf(openApi, "HubEventMessageBody", BODY_FIELDS);
  return { openApi, fieldClasses: classesOf(openApi, "HubEventMessageWithId", MESSAGE_FIELDS) };
}

function classesOf(openApi: OpenApiContract, schemaName: string, expectedFields: readonly string[]): Record<string, string> {
  const schemas = openApi.document.components.schemas;
  const properties = (schemas[schemaName]?.properties ?? {}) as Record<string, Schema>;
  if (Object.keys(properties).sort().join() !== [...expectedFields].sort().join()) {
    throw new Error(`The message fields of ${schemaName} in the contract are not the hub's: ${expectedFields.join(", ")}.`);
  }
  return Object.fromEntries(Object.entries(properties).map(([field, property]) => {
    const referenced = property.$ref ? (schemas[property.$ref.split("/").pop() as string] as Schema) : undefined;
    const dataClass = property["x-data-class"] ?? referenced?.["x-data-class"];
    if (!dataClass) throw new Error(`The contract gives ${schemaName}.${field} no data class, so it cannot be sent.`);
    return [field, dataClass];
  }));
}

/** The queue or topic body: the message id travels in the message's properties, not here. */
export function toMessageBody(message: HubEventMessage): Omit<HubEventMessage, "messageId"> {
  const { eventKind, recordId, eventTime, scope, sensitivity } = message;
  return { eventKind, recordId, eventTime, scope, sensitivity };
}

export function toBrokerProperties(message: HubEventMessage): { MessageId: string; ContentType: "application/json" } {
  return { MessageId: message.messageId, ContentType: "application/json" };
}

/** The hub message in a received message, or undefined when it is malformed (port contract, "Malformed messages"). */
export function fromService(contract: MessagingContract, body: Buffer, messageId: string | undefined): HubEventMessage | undefined {
  if (!messageId || !HUB_MESSAGE_ID.test(messageId)) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body.toString("utf8"));
  } catch {
    return undefined;
  }
  if (contract.openApi.validate("HubEventMessageBody", parsed).length > 0) return undefined;
  return { messageId, ...(parsed as Omit<HubEventMessage, "messageId">) };
}
