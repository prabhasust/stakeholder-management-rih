// F-045: the shapes the watch doors and their route table share. They live apart from routes.ts so that a door never imports
// the file that imports it (no import cycle).
import type { ConsultationPortalPort, PublicSourceCallContext } from "../../../../connectors/public-sources/port";
import type { RegisterDoorCall, RegisterDoorOutcome, RegisterDoorServices } from "../api/register-door-call";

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
