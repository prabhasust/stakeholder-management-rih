// F-045 T020 (FR-003 to FR-016; contracts/policy-watch-bff.openapi.yaml): which request is which watch operation, and which door
// serves it. An operation with no door in `BUILT_POLICY_WATCH_DOORS` answers "not built" (501), so a half-built feature serves
// nothing by accident; each story adds its doors to the table as it builds them. No door deletes anything (FR-008).
import type { ConsultationPortalPort, PublicSourceCallContext } from "../../../../connectors/public-sources/port";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";
import { decideSuggestionDoor } from "./decide-suggestion";
import { getWatchItemDoor } from "./get-watch-item";
import { linkWatchItemDoor } from "./link-watch-item";
import { listLinkedWatchItemsDoor } from "./list-linked";
import { listWatchItemsDoor } from "./list-watch-items";
import { recordReceiptDoor } from "./record-receipt";
import { removeWatchLinkDoor } from "./remove-watch-link";

export type PolicyWatchOperation =
  | "listWatchItems" | "getWatchItem" | "decideSuggestion" | "linkWatchItem" | "removeWatchLink" | "recordReceipt" | "listLinkedWatchItems";

export interface PolicyWatchRoute {
  operation: PolicyWatchOperation;
  /** The path values as sent; each door checks its own against the contract's limits. */
  id?: string;
  linkId?: string;
  recordKind?: string;
  recordId?: string;
}

/** How the doors reach the portal (CON-16) to read a receipt: one port to try per credential (`FeedsRunSelector.portalCredentials`), and the source. */
export interface ReceiptPortalServices {
  ports: () => readonly ConsultationPortalPort[];
  context: PublicSourceCallContext;
}

export interface PolicyWatchDoorServices extends RegisterDoorServices {
  /** Without it no receipt can be read: a receipt shows its stored status with `receiptCheck: failed`, and recording one answers 503 (fail closed). */
  receiptPortal?: ReceiptPortalServices;
  /** Where the one payload-free line of a failed receipt check goes (T103). Without it, standard output, as the access diagnostics do. */
  writeDiagnosticLine?: (line: string) => void;
}
export type PolicyWatchDoorOutcome = RegisterDoorOutcome;
export type PolicyWatchDoorCall = Omit<RegisterDoorCall, "route"> & { route: PolicyWatchRoute };
export type PolicyWatchDoor = (services: PolicyWatchDoorServices, call: PolicyWatchDoorCall) => Promise<PolicyWatchDoorOutcome>;

export const BASE = "/api/v1/policy-watch";
const SEGMENT = "([^/]+)";

const ROUTES: ReadonlyArray<{ method: string; pattern: RegExp; operation: PolicyWatchOperation; names: Array<keyof PolicyWatchRoute> }> = [
  { method: "GET", pattern: /^\/items$/, operation: "listWatchItems", names: [] },
  { method: "GET", pattern: new RegExp(`^/items/${SEGMENT}$`), operation: "getWatchItem", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/items/${SEGMENT}/decisions$`), operation: "decideSuggestion", names: ["id"] },
  { method: "POST", pattern: new RegExp(`^/items/${SEGMENT}/links$`), operation: "linkWatchItem", names: ["id"] },
  { method: "DELETE", pattern: new RegExp(`^/items/${SEGMENT}/links/${SEGMENT}$`), operation: "removeWatchLink", names: ["id", "linkId"] },
  { method: "POST", pattern: new RegExp(`^/items/${SEGMENT}/receipts$`), operation: "recordReceipt", names: ["id"] },
  { method: "GET", pattern: new RegExp(`^/linked-to/${SEGMENT}/${SEGMENT}$`), operation: "listLinkedWatchItems", names: ["recordKind", "recordId"] },
];

/** The watch operation a request names, or undefined for any method and path the contract does not declare. */
export function policyWatchRouteOf(method: string | undefined, path: string): PolicyWatchRoute | undefined {
  if (method === undefined || !path.startsWith(`${BASE}/`)) return undefined;
  const rest = path.slice(BASE.length);
  for (const route of ROUTES) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(rest);
    if (!match) continue;
    const found: PolicyWatchRoute = { operation: route.operation };
    route.names.forEach((name, at) => { (found as unknown as Record<string, string>)[name] = match[at + 1]; });
    return found;
  }
  return undefined;
}

/** The three operations that read a body (4,000 characters at most); every other operation refuses one. */
export const policyWatchOperationTakesBody = (operation: PolicyWatchOperation): boolean =>
  operation === "decideSuggestion" || operation === "linkWatchItem" || operation === "recordReceipt";

/** The operations that change something: each needs an Idempotency-Key and is logged. */
export const policyWatchOperationIsWrite = (operation: PolicyWatchOperation): boolean =>
  policyWatchOperationTakesBody(operation) || operation === "removeWatchLink";

/** Filled in by the stories as each door is built. */
export const BUILT_POLICY_WATCH_DOORS: Partial<Record<PolicyWatchOperation, PolicyWatchDoor>> = {
  listWatchItems: listWatchItemsDoor,
  getWatchItem: getWatchItemDoor,
  decideSuggestion: decideSuggestionDoor,
  linkWatchItem: linkWatchItemDoor,
  removeWatchLink: removeWatchLinkDoor,
  recordReceipt: recordReceiptDoor,
  listLinkedWatchItems: listLinkedWatchItemsDoor,
};

export function servePolicyWatchDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<PolicyWatchDoorOutcome> {
  const door = BUILT_POLICY_WATCH_DOORS[call.route.operation];
  return door === undefined ? Promise.resolve({ kind: "not_built" }) : door(services, call);
}
