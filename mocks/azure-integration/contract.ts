// What the messaging mock takes from the one vendor contract file (F-040 FR-014, SIM-CON-03): its routes and the data
// class of each message field. The mock does not start when its code and the file differ (T-CTR-02).
import { loadOpenApiContract, type OpenApiDocument } from "../../connectors/shared/openapi-contract";

export const CONTRACT_PATH = "specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml";

/** The operations the mock's code answers. */
export const OPERATION_IDS = [
  "sendMessage", "peekLockFromQueue", "peekLockFromSubscription", "deleteLockedMessage", "unlockMessage",
  "deleteLockedSubscriptionMessage", "unlockSubscriptionMessage", "peekLockFromQueueDeadLetter", "unlockDeadLetterMessage",
  "peekLockFromSubscriptionDeadLetter", "unlockSubscriptionDeadLetterMessage", "invokeWorkflowTrigger",
] as const;
export type OperationId = (typeof OPERATION_IDS)[number];

/** The five fields of a message body; the workflow call adds `messageId`, which a send carries in BrokerProperties. */
const BODY_FIELDS = ["eventKind", "recordId", "eventTime", "scope", "sensitivity"];

export interface ContractRoute {
  operationId: OperationId;
  method: string;
  /** The address split at `/`; a part in braces matches any one part. */
  segments: string[];
}

export interface MockContract {
  version: string;
  copies: string;
  routes: ContractRoute[];
  fieldClasses: Record<string, string>;
}

type Schema = { properties?: Record<string, { "x-data-class"?: string; $ref?: string }> };

function routesOf(document: OpenApiDocument): ContractRoute[] {
  return Object.entries(document.paths).flatMap(([path, item]) =>
    Object.entries(item as Record<string, { operationId?: string }>)
      .filter(([, operation]) => operation.operationId !== undefined)
      .map(([method, operation]) => ({
        operationId: operation.operationId as OperationId,
        method: method.toUpperCase(),
        segments: path.split("/").slice(1),
      })));
}

function sameNames(found: readonly string[], expected: readonly string[]): boolean {
  return found.length === expected.length && expected.every((name) => found.includes(name));
}

function fieldClassesOf(document: OpenApiDocument): Record<string, string> {
  const schemas = document.components.schemas as Record<string, Schema & { "x-data-class"?: string }>;
  const properties = schemas.HubEventMessageWithId?.properties ?? {};
  const bodyNames = Object.keys(schemas.HubEventMessageBody?.properties ?? {});
  if (!sameNames(bodyNames, BODY_FIELDS) || !sameNames(Object.keys(properties), ["messageId", ...BODY_FIELDS])) {
    throw new Error("The contract's message fields are not the ones the messaging mock is written for.");
  }
  return Object.fromEntries(Object.entries(properties).map(([name, property]) => {
    const referred = property.$ref ? schemas[property.$ref.split("/").at(-1) as string] : undefined;
    return [name, property["x-data-class"] ?? referred?.["x-data-class"] ?? "unclassed"];
  }));
}

export function readMockContract(path: string = CONTRACT_PATH): MockContract {
  const contract = loadOpenApiContract(path);
  const routes = routesOf(contract.document);
  if (!sameNames(routes.map((route) => route.operationId), OPERATION_IDS)) {
    throw new Error("The contract's operations are not the ones the messaging mock answers.");
  }
  const info = contract.document.info as { "x-srih-copies"?: string };
  return { version: contract.version, copies: info["x-srih-copies"] ?? "", routes, fieldClasses: fieldClassesOf(contract.document) };
}

/** The route a call is for, with the values of the braced parts of its address. */
export function findRoute(contract: MockContract, method: string, pathname: string): { route: ContractRoute; values: Record<string, string> } | undefined {
  let parts: string[];
  try {
    parts = pathname.split("/").slice(1).map(decodeURIComponent);
  } catch {
    return undefined;
  }
  for (const route of contract.routes) {
    if (route.method !== method || route.segments.length !== parts.length) continue;
    const values: Record<string, string> = {};
    const matches = route.segments.every((segment, index) => {
      if (!segment.startsWith("{")) return segment === parts[index];
      values[segment.slice(1, -1)] = parts[index];
      return parts[index] !== "";
    });
    if (matches) return { route, values };
  }
  return undefined;
}
